const { chromium } = require("playwright-core");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const file = pathToFileURL(
  path.resolve(process.env.GAME_FILE || "index.html"),
).href;
const tests = [
  "camp",
  "farm",
  "bgm",
  "cannon12",
  "tutorial-gather",
  "gather-goals",
  "startres",
  "buildingsort",
  "cave",
  "journal",
  "roster",
  "orders",
  "preview",
  "controls",
  "migration",
];
(async () => {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    headless: true,
    args: ["--mute-audio", "--disable-background-networking"],
  });
  try {
    for (const test of process.argv.length > 2
      ? process.argv.slice(2)
      : tests) {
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
        await p.addInitScript(() => {
          if (!localStorage.getItem("island-boat-map-seed-v1"))
            localStorage.setItem("island-boat-map-seed-v1", "123456");
          localStorage.setItem(
            "island-boat-audio",
            JSON.stringify({ music: false, sfx: false }),
          );
          window.check = (x, m) => {
            if (!x) throw new Error(m || "check failed");
          };
        });
        if (process.env.GAME_FILE) {
          await p.context().setOffline(true);
          p.on("request", (req) => {
            if (!req.isNavigationRequest() && !req.url().startsWith("data:"))
              errors.push("external dependency " + req.url().slice(0, 100));
          });
        }
        await p.goto(file);
        const run = (fn) => p.evaluate(fn);
        const shot = async (n) => {
          if (process.env.CAPTURE) {
            await p.screenshot({
              path: path.resolve("ui-audit", n + "-" + width + ".png"),
            });
          }
        };
        if (errors.length) throw Error(errors.join("\n"));
        if (test === "tutorial-gather") await run(() => closePrologue());
        else if (!["startres"].includes(test))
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
        if (!tests.includes(test)) throw Error("Unknown test: " + test);
        if (test === "migration") {
          const index = await run(() => {
            save();
            const d = JSON.parse(localStorage.getItem(SAVE_KEY));
            d.up.cannon = 5;
            d.up.crew = 40;
            d.ev.piratePeaceUntil = 23;
            delete d.questsDone;
            delete d.tutorial;
            delete d.labGuide;
            for (const i of d.isl) {
              delete i.campB;
              delete i.campG;
              delete i.sites;
              delete i.caveExplored;
            }
            const j = islands.findIndex((o) => o.pirateBase);
            d.isl[j].garrison = 1;
            d.isl[j].buildings = [
              { type: "ranch", level: 3, pos: fixedCampPoint(islands[j]) },
            ];
            suppressSave = true;
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
            return j;
          });
          await p.reload();
          await p.evaluate((j) => {
            const o = islands[j];
            check(
              !o.pirateBase &&
                !o.beasts.some((g) => g.isCampPirate) &&
                o.garrison === 1,
              "old port",
            );
            check(
              o.buildings[0].type === "ranch" && o.buildings[0].level === 3,
              "farm retained",
            );
            check(
              !tutorial.active &&
                ev.piratePeaceUntil === 23 &&
                state.up.cannon === 5 &&
                ev.claims[40],
              "legacy progress",
            );
            check(
              !state.stats.guardKills && islands.every((i) => !i.caveExplored),
              "no invented kills",
            );
            check(
              islands.every((i) => i.buildSites.length >= 3),
              "retrofit",
            );
            save();
          }, index);
        }
        if (test === "controls") {
          await run(() => {
            check(bossLairs.length === 4, "default bosses");
            check(BOSS_LEASH_RADIUS === 620, "leash");
            state.up.cannon = 12;
            updateHUD();
            render(1);
          });
          await shot("controls-hud");
          await run(() => {
            const e = EVENTS.drifter;
            ev.active = { ...e, ...e.make(), left: 35, id: "drifter" };
            refreshEventPanel(true);
            check(
              document.querySelectorAll("#eventPanel .evChoice").length > 0,
              "event",
            );
          });
          await shot("controls-event");
          await run(() => {
            ev.active = null;
            refreshEventPanel(true);
            keys.Space = true;
            cannonT = 0;
          });
          await p.waitForTimeout(140);
          await run(() => {
            keys.Space = false;
            check(cannonballs.length > 0 || cannonT > 0, "fire");
            toggleGearPanel();
            window.pauseTime = state.stats.time;
          });
          await p.waitForTimeout(100);
          await run(() => {
            check(pauseTime === state.stats.time, "pause");
            toggleGearPanel();
            const dock = startingIsland;
            check(
              setAutoNavDestination(dock.x, dock.y, 0, dock) !== false,
              "nav",
            );
            cancelAutoNav(true);
          });
        }
        if (test === "camp") {
          await run(() => {
            const bases = islands.filter((o) => o.pirateBase);
            check(
              bases.length === 4 && !tutorialTargetIsland().pirateBase,
              "placement",
            );
            const o = bases[0];
            nearIsl = o;
            boat.x = o.x + o.R + 20;
            boat.y = o.y;
            toggleDock();
            updateCampBases(12);
            check(
              o.campBuildings.every((b) => b.stock > 0),
              "production",
            );
            const c = captainUnit(),
              g = o.beasts[0];
            const hp = c.hp;
            updateCrew(0.15);
            updateBeasts(0.05);
            check(g.aggro && g.target, "aggro");
            c.x = g.x;
            c.y = g.y;
            g.atkT = 0;
            updateBeasts(0.05);
            check(c.hp < hp, "strike");
            const sailor = crew[1];
            Object.assign(sailor, { x: g.x, y: g.y, delay: 0, st: "shore" });
            c.aboard = true;
            g.atkT = 0;
            updateBeasts(0.05);
            check(sailor.st === "fight" && g.target === sailor, "fight");
            c.aboard = false;
            cam.x = c.x - 240;
            cam.y = c.y - 135;
            render(1);
            updateDockPanel(true);
          });
          await shot("camp");
          await run(() => {
            const o = state.docked,
              b = o.campBuildings[0],
              c = captainUnit();
            for (const g of o.beasts) {
              g.hp = 0;
              beastDeath(o, g);
            }
            check(o.campChestDone && !checkStrongholdClear(o), "clear once");
            Object.assign(c, {
              x: b.x,
              y: b.y,
              hp: 20,
              aboard: false,
              atkT: 0,
            });
            mouse.inside = false;
            captainAttack();
            check(b.hp < b.maxHp, "captain");
            const before = crates.length;
            damageCampBuilding(o, b, 100, c);
            check(b.ruined && crates.length === before + 1, "demolition");
            const target = o.campBuildings[1],
              hp = target.hp;
            state.up.cannon = 1;
            cannonballs.push({
              x: target.x,
              y: target.y,
              dx: 1,
              dy: 0,
              speed: 0,
              traveled: 0,
              range: 200,
            });
            updateCannonballs(0.01);
            check(target.hp < hp, "camp cannon");
            save();
          });
          await p.reload();
          await run(() => {
            const o = islands.find((i) => i.pirateBase);
            check(
              o.campChestDone && o.campBuildings[0].ruined && !o.beasts.length,
              "load",
            );
          });
        }
        if (test === "farm") {
          await dock();
          await run(() => {
            const o = state.docked;
            check(
              o === startingIsland &&
                RESOURCE_SLOT_TYPES.every(
                  (k) => slotTypeCounts(o).free[k] === 1,
                ),
              "starter",
            );
            check(
              islands.every((i) =>
                i.buildSites.every((s) => insideIsland(i, s.x, s.y)),
              ),
              "land",
            );
            state.up.crew = 20;
            for (const k in state.res) state.res[k] = 900;
            const s = o.buildSites[0];
            cam.x = s.x - 240;
            cam.y = s.y - 135;
            check(buildSiteHitAt(240, 110).s === s, "dot");
            check(handleBuildSiteClick(o, s), "build");
            const w = state.res.wood;
            check(!build(o, s.type) && w === state.res.wood, "limit");
            save();
            render(1);
            updateDockPanel(true);
          });
          await shot("sites");
          await p.reload();
          await run(() => {
            check(slotTypeCounts(startingIsland).free.lumber === 0, "load");
          });
        }
        if (test === "bgm") {
          await dock();
          await run(() => {
            const o = state.docked,
              g = crew[1],
              b = { hp: 4, aggro: true };
            o.beasts = [b];
            Object.assign(g, { st: "fight", target: b });
            check(
              !isBgmCombat() && !combatProximity() && !combatThreat(),
              "beast",
            );
            b.isRaider = true;
            check(
              isBgmCombat() && combatProximity() && combatThreat(),
              "pirate",
            );
            b.isRaider = false;
            b.isCampPirate = true;
            check(isBgmCombat(), "camp");
            g.st = "wait";
            b.aggro = false;
            check(!isBgmCombat(), "idle");
            o.garrisonCrew = [
              { hp: 10, st: "fight", target: { hp: 5, isRaider: true } },
            ];
            check(isBgmCombat(), "garrison");
            o.garrisonCrew = [];
          });
        }
        if (test === "cannon12") {
          await run(() => {
            buy("cannon");
            check(!state.up.cannon, "cost");
            for (const k in state.res) state.res[k] = 50000;
            buy("cannon");
            buy("cannon");
            toggleUpPanel();
            $("upPanel")
              .querySelector("[data-upitem=cannon]")
              .scrollIntoView({ block: "center" });
          });
          await shot("cannon-lock");
          await run(() => {
            let cargo;
            for (let i = 1; i <= 12; i++) {
              state.up.cannon = i - 1;
              const t = CANNON_TECH[Math.floor((i - 1) / 2)];
              if (t) {
                delete state.tech.researched[t];
                buy("cannon");
                check(state.up.cannon === i - 1, "gate " + i);
                renderUpPanel(true);
                check($("upPanel").innerText.includes(TECHS[t].name), "reason");
                state.tech.researched[t] = true;
              }
              const w = state.res.wood;
              buy("cannon");
              check(
                state.up.cannon === i &&
                  cannonDmg() === Math.ceil(i / 2) &&
                  cannonCd() ===
                    [
                      0, 1.6, 1, 0.7, 0.55, 0.45, 0.42, 0.4, 0.38, 0.36, 0.34,
                      0.32, 0.3,
                    ][i],
                "curve " + i,
              );
              check(
                w - state.res.wood ===
                  [
                    0, 20, 40, 75, 120, 190, 280, 400, 560, 760, 1020, 1360,
                    1800,
                  ][i],
                "cost",
              );
              if (i === 5) cargo = [shipCannonDmg(), shipMaxHp()];
              if (i > 5)
                check(
                  cargo[0] === shipCannonDmg() && cargo[1] === shipMaxHp(),
                  "cargo",
                );
            }
            buy("cannon");
            check(state.up.cannon === 12, "max");
            toggleUpPanel();
            state.items = { medkit: 1, keg: 1, fixkit: 1 };
            toggleGearPanel();
          });
          await shot("gear-items");
          for (const k of ["medkit", "keg", "fixkit"]) {
            const b = p.locator("[data-discard=" + k + "]");
            await b.click({ timeout: 2500 });
            if (!(await b.isDisabled())) throw Error("discard " + k);
          }
          await p.reload();
          await run(() => {
            check(
              !itemCount() && state.up.cannon === 12 && addItem("keg"),
              "reload",
            );
            state.up.cannon = 5;
            state.tech.researched = {};
            save();
          });
          await p.reload();
          await run(() => {
            buy("cannon");
            check(state.up.cannon === 5, "legacy");
          });
        }
        if (test === "tutorial-gather") {
          await dock();
          await run(() => {
            nearIsl = state.docked;
            updateTutorial(0.01);
            check(
              tutorial.step === 2 && $("tutorialStep").textContent === "3/7" &&
                document.querySelector("[data-b=house].tutorialFocus:enabled"),
              "build a house with initial inventory",
            );
            const stone = state.res.stone;
            state.res.stone = 25;
            buy("cannon");
            check(!state.up.cannon, "premature");
            state.res.stone = stone;
          });
          await p.waitForTimeout(60);
          await run(() => {
            if (mobileMode) {
              const t = $("tutorialPanel").getBoundingClientRect(),
                d = $("dockPanel").getBoundingClientRect();
              check(
                t.bottom <= d.top || t.right <= d.left,
                "mobile tutorial overlap",
              );
            }
          });
          await shot("gather-house");
          await p.locator("[data-b=house]").click();
          await run(() => {
            updateTutorial(0.01);
            check(
              tutorial.step === 3 &&
                housingCap() === 6 && state.res.wood === 2 && state.res.stone === 4 &&
                document.querySelector(".row.pick[data-k=wood].tutorialFocus"),
              "house first, wood second",
            );
            gainRes("wood", 3);
            updateTutorial(0.01);
            check($("tutorialProgress").textContent.includes("0/3"), "ignore rewards");
            pay({ wood: 3 });
            // Run the real gathering and delivery loop without waiting for wall time.
            window.gatherUntil = (ready) => {
              for (let i = 0; i < 6000 && !ready(); i++) {
                updateCrew(0.05);
                updateTutorial(0.05);
                updatePopulation(0.05);
                checkGoal();
              }
              check(ready(), "crew did not deliver: " + JSON.stringify(state.res));
            };
          });
          await shot("gather-wood");
          await p.locator(".row.pick[data-k=wood]").click();
          await run(() => {
            gatherUntil(() => tutorial.step === 4);
            check(tutorial.gathered.wood === 3 && tutorial.gathered.stone === 0 &&
              document.querySelector(".row.pick[data-k=stone].tutorialFocus"), "stone");
          });
          await shot("gather-stone");
          await p.locator(".row.pick[data-k=stone]").click();
          await run(() => {
            gatherUntil(() => tutorial.step === 5);
            check(tutorial.gathered.stone === 3 && $("tutorialText").textContent.includes("目标"), "goal lesson");
          });
          if (width === 390) {
            await p.locator("#dockClose").tap();
            await p.locator("#mMenuBtn").tap();
            await p.locator('[data-mmenu="up"]').tap();
          } else await p.keyboard.press("u");
          await p.waitForSelector('#upPanel [data-g=cannon].tutorialFocus');
          await shot("cannon-target");
          await p.locator("#upPanel [data-g=cannon]").click();
          await run(() => {
            check(goal === "cannon" && !state.up.cannon &&
              document.querySelector("#upPanel .goalHint").textContent.includes("自动采集"), "auto gather hint");
            check(document.querySelectorAll(".pick.goalRow").length === 2, "wood and stone selected");
            gatherUntil(() => !goal);
            check(canAfford(upCost("cannon")) && !state.up.cannon, "gather without spending");
            updateTutorial(0.01);
            check(document.querySelector("#upPanel [data-k=cannon].tutorialFocus:enabled"), "install focus");
          });
          await shot("cannon-ready");
          const install = p.locator("#upPanel [data-k=cannon]");
          await install.click({ trial: true });
          // Measure in a single tick so a concurrent crew delivery can't mask the cost.
          await install.evaluate((button) => {
            const { wood, stone } = state.res;
            button.click();
            check(wood - state.res.wood === 20 && stone - state.res.stone === 25, "wrong cannon cost");
          });
          await run(() => {
            updateTutorial(0.01);
            check(tutorial.step === 6 && !upOpen && state.up.cannon === 1, "installed");
            undock();
            updateTutorial(0.01);
            check(
              hitTutorialBuoy(tutorialBuoy.x, tutorialBuoy.y) &&
                captainNameModalOpen,
              "finish",
            );
            suppressSave = true;
            let d = JSON.parse(localStorage.getItem(SAVE_KEY));
            d.tutorial = { version: 2, step: 3, done: false };
            d.up.cannon = 0;
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
          });
          await p.reload();
          await run(() => {
            check(tutorial.step === 5, "v2");
            const d = JSON.parse(localStorage.getItem(SAVE_KEY));
            d.tutorial = { version: 3, step: 3 };
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
            load();
            updateTutorial(0);
            check(tutorial.step === 4, "v3 keep completed wood after building");
            deliverGathered({carry:{k:"stone",n:2}});
            save();
          });
          await p.reload();
          await run(() => {
            check(tutorial.step === 4 && tutorial.gathered.stone === 2, "restore partial collection");
            boardRallyCrew({carry:{k:"stone",n:1},hp:1});
            updateTutorial(0);
            check(tutorial.step === 5, "last load delivered on rally");
            finishTutorial(true);
            check(tutorial.skipped, "skip");
          });
        }
        if (test === "gather-goals") {
          await dock();
          await run(() => {
            const o = state.docked;
            build(o, "house");
            updatePopulation(30);
            check(crewCount() === 3, "new resident");
            const house = () => document.querySelector('.goalBtn[data-g="build:house"]');
            house().click();
            check(goal === "build:house" && house().getAttribute("aria-pressed") === "true", "house goal");
            check(document.querySelectorAll(".pick.goalRow").length === 3, "three house materials");
            check(crew[1].pick !== crew[2].pick, "split work");
            const wood = o.res.wood;
            o.res.wood = 0;
            check(pickRes(o) === "stone", "skip unavailable wood");
            prio.stone = "ban";
            check(pickRes(o) === "fiber", "respect ban");
            o.res.wood = wood;
            house().click();
            check(!goal && prio.stone === "ban", "cancel retains manual settings");
            prio.stone = "normal";
            updateDockPanel(true);
            check(document.querySelector('[data-up="0"]').disabled, "research required");
            document.querySelector('.goalBtn[data-g="upgrade:house:1"]').click();
            check(goalInfo(goal).cost.wood === 36, "use upgrade price");
          });
          await p.reload();
          await dock();
          await run(() => {
            check(goal === "upgrade:house:1", "restore building goal");
            Object.assign(state.res, {wood:36,stone:12,fiber:16});
            checkGoal();
            check(!goal && state.docked.buildings[0].level === 1, "wait for manual upgrade");
            check(document.querySelector('[data-up="0"]').disabled, "materials cannot bypass research");
            state.tech.researched.carpentry = true;
            updateDockPanel(true);
            document.querySelector('[data-up="0"]').click();
            check(state.docked.buildings[0].level === 2 && !state.res.wood, "pay exactly once");
            toggleGoal("build:house");
            toggleGoal("cannon");
            check(goal === "cannon" && document.querySelectorAll(".pick.goalRow").length === 2, "switch goal");
            document.querySelector(".goalSummary button").click();
            check(!goal, "cancel from island summary");
          });
        }
        if (test === "startres") {
          await run(() => {
            check(Object.values(state.res).join() === "20,10,10,50,50", "new");
            state.res.food = 7;
            state.res.water = 9;
            save();
          });
          await p.reload();
          await run(() => {
            check(state.res.food === 7 && state.res.water === 9, "existing");
            suppressSave = true;
            localStorage.removeItem(SAVE_KEY);
            localStorage.removeItem(MAP_SEED_KEY);
          });
          await p.reload();
          await run(() =>
            check(state.res.food === 50 && state.res.water === 50, "restart"),
          );
        }
        if (test === "buildingsort") {
          await dock();
          await run(() => {
            const o = state.docked;
            state.tech.researched.carpentry = true;
            for (const k of Object.keys(state.res)) state.res[k] = 5000;
            o.buildings = [
              ["ranch", 1],
              ["house", 1],
              ["clinic", 1],
              ["house", 3],
              ["house", 2],
              ["house", 1],
            ].map(([type, level], i) =>
              ensureBuildingState({
                type,
                level,
                pos: { x: o.x - i, y: o.y },
                ruined: i === 4,
              }),
            );
            updateDockPanel(true);
            const q = (s) => Array.from($("dockPanel").querySelectorAll(s));
            check(
              q("[data-group]")
                .map((x) => x.dataset.group)
                .join() === "house,ranch,clinic",
              "groups",
            );
            check(
              q("[data-dem],[data-repair]")
                .map((b) => b.dataset.dem ?? b.dataset.repair)
                .join() === "3,4,5,1,0,2",
              "sort",
            );
            q("[data-group]")[0].scrollIntoView();
          });
          await shot("building-groups");
          await run(() => {
            const bs = state.docked.buildings,
              click = (s) => $("dockPanel").querySelector(s).click();
            click('[data-repair="4"]');
            check(!bs[4].ruined, "repair");
            click('[data-up="5"]');
            check(bs[5].level === 2 && bs[1].level === 1, "upgrade");
            crew[1].hp = 1;
            click('[data-heal="2"]');
            check(crew[1].hp > 1, "heal");
            window.confirm = () => true;
            click('[data-dem="0"]');
            check(bs.length === 5 && bs[0].type === "house", "demolish");
          });
        }
        if (test === "cave") {
          await run(() => {
            const o = islands.find((i) => i.cave);
            nearIsl = o;
            boat.x = o.x + o.R + 30;
            boat.y = o.y;
            toggleDock();
            const c = crew[1];
            o.beasts = [];
            exploreCave();
            exploreCave();
            check(
              c.st === "explore" &&
                crew.filter((a) => a.st === "explore").length === 1,
              "explorer",
            );
            const loot = () =>
              JSON.stringify([
                state.res,
                state.gear,
                state.shipGear,
                state.relics,
                state.items,
              ]);
            const before = loot();
            const random = Math.random;
            Math.random = () => 0.85;
            finishExplore(c, o);
            Math.random = random;
            check(
              c.hp === 4 &&
                !o.caveExplored &&
                o.caveCd === 120 &&
                before === loot() &&
                $("btnCave").disabled,
              "fail",
            );
            $("btnCave").scrollIntoView({ block: "center" });
          });
          await shot("cave-retry");
          await run(() => {
            const o = state.docked,
              c = crew[1];
            state.docked = null;
            updateCaveCooldowns(119);
            check(o.caveCd > 0 && o.caveCd <= 1, "off");
            updateCaveCooldowns(1);
            state.docked = o;
            c.hp = 22;
            exploreCave();
            check(c.st === "explore", "retry");
            const random = Math.random;
            let first = true;
            Math.random = () => (first ? ((first = false), 0.849) : 0.65);
            finishExplore(c, o);
            Math.random = random;
            check(
              o.caveExplored &&
                !o.caveCd &&
                $("btnCave").disabled &&
                $("btnCave").textContent === "已探索" &&
                itemCount() === 1,
              "success",
            );
            exploreCave();
            check(c.st !== "explore", "once");
            $("btnCave").scrollIntoView({ block: "center" });
          });
          await shot("cave-done");
          await p.reload();
          await run(() => {
            const o = islands.find((i) => i.cave);
            check(o.caveExplored, "reload");
            state.tech.researched.telescope = true;
            toggleIntelPanel();
            check($("intelPanel").innerText.includes("已探索"), "intel");
          });
        }
        if (test === "journal") {
          await run(() => {
            state.up.crew = 10;
            const w = state.res.wood;
            updateQuests();
            updateLabGuide();
            check(
              state.questsDone === 1 &&
                state.res.wood === w + 15 &&
                state.labGuide.unlocked,
              "population",
            );
            toggleLore();
          });
          await shot("quest-chain");
          await run(() => {
            for (const k in state.res) state.res[k] = 500;
            const o = islands[0];
            build(o, "laboratory");
            updateQuests();
            check(state.questsDone === 2, "lab");
            state.up.crew = 20;
            state.trophies.leviathan = true;
            updateQuests();
            check(state.questsDone === 3, "order");
            for (const id of ["serpent", "kraken", "crab"]) {
              state.trophies[id] = true;
              updateQuests();
            }
            check(state.questsDone === 7, "keys");
            beastDeath(o, { isRaider: true, x: o.x, y: o.y });
            updateQuests();
            check(state.questsDone === 7, "raider");
            const camp = islands.find((i) => i.pirateBase);
            beastDeath(camp, camp.beasts[0]);
            updateQuests();
            check(state.questsDone === 8, "guard");
            const lair = islands.find((i) => i.boss);
            beastDeath(lair, lair.boss);
            updateQuests();
            check(
              state.questsDone === 9 &&
                state.journal.entries.filter((e) => e.type === "quest")
                  .length === 9,
              "boss",
            );
            const w = state.res.wood;
            updateQuests();
            check(state.res.wood === w, "double");
            save();
          });
          await shot("quest-done");
          await p.reload();
          await run(() => {
            updateQuests();
            check(
              state.questsDone === 9 &&
                state.journal.entries.filter((e) => e.type === "quest")
                  .length === 9,
              "restore",
            );
            const d = JSON.parse(localStorage.getItem(SAVE_KEY));
            d.ev.piratePeaceUntil = 19;
            delete d.questsDone;
            delete d.stats.guardKills;
            delete d.stats.islandBossKills;
            d.journal.entries = [];
            d.finalWon = true;
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
            suppressSave = true;
          });
          await p.reload();
          await run(() => {
            updateQuests();
            check(
              state.questsDone === 9 &&
                ev.piratePeaceUntil === 19 &&
                state.finalWon,
              "legacy",
            );
          });
        }
        if (test === "roster") {
          await run(() => {
            state.up.crew = 12;
            islands[0].garrison = 2;
            ships.push({ crew: 1, name: "星河", a: islands[1], b: islands[2] });
            syncGarrisonRoster();
            state.tech.researched.tactics = true;
            addGear(makeGear("sword", 4));
            toggleGearPanel();
            check(
              $("crewRoster").children.length === 12 &&
                document.querySelector("[data-eqsel]").options.length === 12,
              "full",
            );
            check(
              $("crewRoster").innerText.includes("驻守") &&
                $("crewRoster").innerText.includes("货船"),
              "assigned",
            );
            const sel = document.querySelector("[data-eqsel]");
            sel.value = "8";
            document.querySelector("[data-equip]").click();
            check(
              crewWeapon({ idx: 8 }) && availableFighters()[0].idx === 8,
              "rank",
            );
            const a = makeGear("armor", 4);
            addGear(a);
            equipGear(a, 9);
            check(crewArmor(islands[0].garrisonCrew[0]) === a, "garrison");
            $("crewRoster").children[8].scrollIntoView({ block: "center" });
            check(
              $("gearPanel").scrollWidth <= $("gearPanel").clientWidth + 1,
              "overflow",
            );
          });
          await shot("crew-all");
          await run(() => {
            toggleGearPanel();
            ships.length = 0;
            startBoarding({ hp: 20, kind: { id: "sloop" } });
            check(
              boarding.ours.length === 5 &&
                boarding.ours.some((f) => f.c.idx === 8),
              "top",
            );
            boarding = null;
            save();
          });
          await p.reload();
          await run(() => {
            check(crewWeapon({ idx: 8 }), "equipment saved");
          });
        }
        if (test === "orders") {
          await run(() => {
            state.up.crew = 6;
            viewScale = 1.8;
            spawnPirate();
            startBoarding(pirates.at(-1));
            boarding.intro = 0;
            drawBoarding(0);
          });
          const point = async (i) => {
            const { x, y } = await p.evaluate((i) => {
              const r = $("battleCanvas").getBoundingClientRect(),
                e = boarding.enemies[i];
              return {
                x: r.left + ((15 + e.x) * r.width) / 270,
                y: r.top + ((43 + e.y - 7) * r.height) / 142,
              };
            }, i);
            if (width === 390) await p.touchscreen.tap(x, y);
            else await p.mouse.click(x, y);
          };
          await point(1);
          await point(2);
          await point(0);
          await run(() => {
            const b = boarding;
            check(
              b.orders.length === 3 &&
                b.ours.every((f) => f.target === b.enemies[1]),
              "priority",
            );
            drawBoarding(0);
          });
          await shot("orders");
          await point(2);
          await run(() => {
            const b = boarding;
            check(b.orders.length === 2, "cancel");
            b.enemies[1].hp = 0;
            updateBoarding(0.01);
            check(
              b.orders.length === 1 &&
                b.ours.every((f) => f.target === b.enemies[0]),
              "next",
            );
            drawBoarding(0);
          });
          await p.locator("#clearOrders").click({ timeout: 2500 });
          await run(() => {
            check(!boarding.orders.length, "clear");
            updateBoarding(0.01);
            check(
              boarding.ours.every((f) => f.target?.hp > 0),
              "auto",
            );
            endBoarding(true);
            drawBoarding(0);
            check($("battleView").hidden, "close");
          });
        }
        if (test === "preview") {
          if (!(await run(() => BOSS_PREVIEW)))
            await p.goto(file + "?bossPreview=1");
          await run(() => {
            check(
              BOSS_PREVIEW &&
                SAVE_KEY === "island-boss-preview" &&
                bossLairs.length === 2,
              "isolated",
            );
            check(!spawnSeaBoss("crab") && !spawnSeaBoss("serpent"), "no sea");
            check(
              islands.filter((i) => i.guardian && !i.cave).length === 2,
              "gates",
            );
            closePrologue();
            tutorial.active = false;
            tutorial.done = true;
            state.up.crew = 8;
            const o = islands.find((i) => i.guardian?.id === "serpent");
            o.beasts = [];
            nearIsl = o;
            boat.x = o.x + o.R + 30;
            boat.y = o.y;
            toggleDock();
            $("btnGuardian").click();
            check($("partyDialog").open, "select");
            const boxes = $("partyList").querySelectorAll("input");
            check(boxes.length === 8 && boxes[5].disabled, "limit");
            boxes[2].click();
            boxes[6].click();
            check(boxes[6].checked, "swap");
          });
          await run(() => {
            const r = $("partyDialog").getBoundingClientRect();
            check(
              r.top > 0 &&
                r.bottom <= innerHeight &&
                Math.abs(r.x + r.width / 2 - innerWidth / 2) < 2,
              "dialog fit",
            );
          });
          await shot("cave-party");
          await run(() => {
            $("partyFight").click();
            check(
              boarding.ours.length === 5 && boarding.ours[2].c.idx === 3,
              "five",
            );
            boarding.intro = 0;
            issueOrder(boarding, boarding.enemies[1]);
            updateBoarding(0.05);
            check(
              boarding.ours.every((x) => x.target.guardian),
              "focus",
            );
            drawBoarding(0);
          });
          await shot("cave-guard");
          await run(() => {
            const o = state.docked;
            const drive = () => {
              for (let i = 0; i < 1100 && boarding; i++) updateBoarding(0.05);
              check(!boarding, "finish");
            };
            boarding.ours.forEach((f) => (f.hp = 0));
            drive();
            check(!state.trophies.serpent && crewSlowT > 0, "lose");
            for (let i = 0; i < 5; i++)
              state.equip[i] = {
                weapon: makeGear("musket", 4),
                armor: makeGear("armor", 4),
              };
            state.up.tools = 12;
            $("btnGuardian").click();
            $("partyFight").click();
            drive();
            check(state.trophies.serpent && $("btnGuardian").disabled, "win");
            chooseGuardianParty(o);
            check(!$("partyDialog").open, "seal");
            undock();
            const crab = islands.find((i) => i.guardian?.id === "crab");
            nearIsl = crab;
            boat.x = crab.x + crab.R + 30;
            boat.y = crab.y;
            toggleDock();
            $("btnGuardian").click();
            const boxes = $("partyList").querySelectorAll("input");
            for (let i = 1; i < 5; i++) boxes[i].click();
            $("partyFight").click();
            check(boarding.ours.length === 1, "solo");
            endBoarding(false);
            $("btnGuardian").click();
            $("partyFight").click();
            drive();
            check(trophyCount() === 2, "crab");
            state.tech.researched.arkAnalysis = true;
            for (const l of bossLairs) grantGuardianTrophy(l, boat.x, boat.y);
            check(
              trophyCount() === 4 && islands.some((i) => i.boss?.isFinal),
              "final",
            );
            save();
          });
          await p.reload();
          await run(() =>
            check(
              trophyCount() === 4 && islands.some((i) => i.boss?.isFinal),
              "persist",
            ),
          );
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
