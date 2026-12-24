const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const root = path.resolve(__dirname, "..");
const file = pathToFileURL(
  path.resolve(root, process.env.GAME_FILE || "index.html"),
).href;
const casesDir = path.join(__dirname, "cases");
const caseNames = fs
  .readdirSync(casesDir)
  .filter((name) => name.endsWith(".cjs") && !name.startsWith("_"))
  .map((name) => name.slice(0, -4))
  .sort();
const cases = {};
for (const name of caseNames) {
  const testCase = require(path.join(casesDir, name + ".cjs"));
  if (typeof testCase !== "function")
    throw Error("Test case must export an async function: " + name);
  cases[name] = testCase;
}
const requested = process.argv.length > 2 ? process.argv.slice(2) : caseNames;
for (const name of requested) {
  if (!cases[name])
    throw Error("Unknown test: " + name + "\nAvailable: " + caseNames.join(", "));
}

(async () => {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    headless: true,
    args: ["--mute-audio", "--disable-background-networking"],
  });
  try {
    for (const test of requested) {
      const testCase = cases[test];
      for (const [width, height] of [
        [1280, 720],
        [2048, 1152],
        [390, 844],
      ]) {
        const p = await browser.newPage({
          viewport: { width, height },
          isMobile: width === 390,
          hasTouch: width === 390,
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.stack));
        p.on("console", (c) => {
          if (c.type() === "error") errors.push(c.text());
        });
        await p.addInitScript(
          (seed) => {
            if (!localStorage.getItem("island-boat-map-seed-v1"))
              localStorage.setItem("island-boat-map-seed-v1", seed);
            if (!localStorage.getItem("island-boss-preview-map"))
              localStorage.setItem("island-boss-preview-map", "123456");
            localStorage.setItem(
              "island-boat-audio",
              JSON.stringify({ music: false, sfx: false }),
            );
            window.check = (x, m) => {
              if (!x) throw new Error(m || "check failed");
            };
          },
          String(testCase.seed || "123456"),
        );
        if (process.env.GAME_FILE) {
          await p.context().setOffline(true);
          p.on("request", (req) => {
            if (!req.isNavigationRequest() && !req.url().startsWith("data:"))
              errors.push("external dependency " + req.url().slice(0, 100));
          });
        }
        await p.goto(file);
        const run = (fn) => p.evaluate(fn);
        const pointAtEnemy = async (i) => {
          const { x, y } = await p.evaluate((i) => {
            const r = $("battleCanvas").getBoundingClientRect(), e = boarding.enemies[i];
            return {
              x: r.left + ((15 + e.x) * r.width) / 270,
              y: r.top + ((43 + e.y - 8) * r.height) / 142,
            };
          }, i);
          if (width === 390) await p.touchscreen.tap(x, y);
          else await p.mouse.click(x, y);
        };
        const shot = async (n) => {
          if (process.env.CAPTURE) {
            await p.screenshot({
              path: path.resolve(root, "ui-audit", n + "-" + width + ".png"),
            });
          }
        };
        if (errors.length) throw Error(errors.join("\n"));
        if (testCase.setup === "tutorial") await run(() => closePrologue());
        else if (testCase.setup !== "none")
          await run(() => {
            closePrologue();
            tutorial.active = false;
            tutorial.done = true;
            updateTutorialUI();
          });
        const dock = () =>
          run(() => {
            nearIsl = tutorialTargetIsland();
            boat.x = nearIsl.x + nearIsl.R + 30;
            boat.y = nearIsl.y;
            toggleDock();
          });
        try {
          await testCase({
            p,
            errors,
            run,
            pointAtEnemy,
            shot,
            dock,
            width,
            height,
            test,
            file,
            browser,
            path,
          });
        } catch (e) {
          e.message = test + " " + width + "x" + height + ": " + e.message;
          throw e;
        }
        await p.waitForTimeout(120);
        if (errors.length) throw Error(errors.join("\n"));
        console.log(test, width, "OK");
        await p.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
