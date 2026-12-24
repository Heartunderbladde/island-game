// Browser regression case: controls.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, shot, dock } = ctx;
  await run(() => {
    check(bossLairs.length === 2, "default sea guardians");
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
};
