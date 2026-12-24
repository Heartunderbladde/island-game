// Browser regression case: crew-land.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, dock } = ctx;
  await run(() => {
    state.up.crew = 8;
  });
  await dock();
  await p.waitForTimeout(80);
  await run(() => {
    const o = state.docked;
    check(crew.length === 8, "crew count");
    spreadIslandPeopleVisuals();
    for (const c of crew) {
      check(insideIsland(o, c.x, c.y), "crew logical off land " + c.idx);
      check(
        insideIsland(o, c._visX ?? c.x, c._visY ?? c.y),
        "crew drawn off land " + c.idx,
      );
    }
  });
};
