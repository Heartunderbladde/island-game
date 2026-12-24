// Browser regression case: farm.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, shot, dock } = ctx;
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
};
