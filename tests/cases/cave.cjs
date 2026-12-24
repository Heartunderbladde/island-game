// Browser regression case: cave.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, shot } = ctx;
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
};
