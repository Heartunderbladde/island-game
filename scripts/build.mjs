// No bundler or network access required. Preserve classic-script initialization order.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { Script } from "node:vm";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8").replace(/\r\n/g, "\n");
const source = (p) => read("src/" + p);
const args = process.argv.slice(2);
if (args.some((a) => !["--check", "--offline", "--preview"].includes(a)))
  throw Error(
    "Usage: node scripts/build.mjs [--offline] [--preview] [--check]",
  );
const preview = args.includes("--preview");
const offline = preview || args.includes("--offline");
const files = source("scripts.txt")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"));
const seen = new Set(files);
if (seen.size !== files.length) throw Error("Duplicate file in scripts.txt");
function checkFiles(dir = "") {
  for (const entry of readdirSync(join(root, "src", dir), {
    withFileTypes: true,
  })) {
    const file = dir + entry.name;
    if (entry.isDirectory()) checkFiles(file + "/");
    else if (file.endsWith(".js") && !seen.has(file))
      throw Error("Missing from scripts.txt: " + file);
  }
}
checkFiles();
// Optional slots use paths relative to the project, e.g. audio/rain/sea.ogg.
// Resolve missing files before the browser can request them.
function mediaSlots() {
  const slots = JSON.parse(source("audio/media.json"));
  const types = { mp3: "mpeg", ogg: "ogg", wav: "wav", m4a: "mp4", webm: "webm" };
  for (const key of ["rainAmbience", "rainImpact", "seagull", "waves", "ukulele"]) {
    const urls = [];
    for (const path of new Set(slots[key])) {
      if (!/^audio\/(?:[^\\/:]+\/)*[^\\/:]+\.(mp3|ogg|wav|m4a|webm)$/i.test(path) ||
          path.split("/").some(part => /^\.+$/.test(part))) continue;
      const file = join(root, path);
      const stat = statSync(file, { throwIfNoEntry: false });
      if (!stat?.isFile() || !stat.size) continue;
      const type = types[path.split(".").pop().toLowerCase()];
      urls.push(offline
        ? "data:audio/" + type + ";base64," + readFileSync(file).toString("base64")
        : path.split("/").map(encodeURIComponent).join("/"));
    }
    slots[key] = urls;
  }
  return JSON.stringify(slots);
}
const js = files
  .map((file) => {
    if (!/^[\w-]+\/[\w-]+\.js$/.test(file))
      throw Error("Invalid module: " + file);
    let code = source(file);
    if (file === "audio/media.js") code = code.replace("/* @media */{}", mediaSlots);
    new Script(code, { filename: file });
    return code.endsWith("\n") ? code : code + "\n";
  })
  .join("");
new Script(js, { filename: "index.html" });
const css = source("styles.css");
if (/<\/script\b/i.test(js) || /<\/style\b/i.test(css))
  throw Error("Unexpected inline closing tag");
let html = source("index.template.html");
for (const [marker, contents] of [
  ["/* @styles */\n", css],
  ["/* @game */\n", js],
]) {
  if (html.split(marker).length !== 2)
    throw Error("Missing or duplicate slot: " + marker);
  html = html.replace(marker, () => contents);
}
if (offline) {
  // Use only the two credited, local tracks. The daily track is its own offline fallback.
  for (const name of ["daily", "combat"]) {
    const track = "audio/mondstadt-" + name + ".mp3";
    if (!html.includes("'" + track + "'"))
      throw Error("Missing local track reference: " + track);
    const bytes = readFileSync(join(root, track));
    html = html.replaceAll(
      "'" + track + "'",
      () => "'data:audio/mpeg;base64," + bytes.toString("base64") + "'",
    );
  }
  html = html.replace(
    "this.devAudio.src = 'audio/dev-bgm.mp3'; this.devAudio.load();",
    "this.devAudio.load();",
  );
}
if (preview)
  html = html
    .replace('<html lang="zh-CN">', '<html lang="zh-CN" data-boss-preview>')
    .replace(
      "<title>海岛小船</title>",
      "<title>海岛小船 · 守卫洞穴预览</title>",
    );
const target = preview
  ? "dist/island-game-boss-preview.html"
  : offline
    ? "dist/island-game.html"
    : "index.html";
if (args.includes("--check")) {
  if (read(target) !== html)
    throw Error(target + " differs from sources. Rebuild before committing.");
} else {
  if (offline) mkdirSync(join(root, "dist"), { recursive: true });
  writeFileSync(join(root, target), html);
}
console.log(target, files.length, "modules,", Buffer.byteLength(html), "bytes");
