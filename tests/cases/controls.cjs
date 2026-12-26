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
  await p.keyboard.press("m");
  await run(() => check(ev.active && $("bigMap").open, "M preserves event choices"));
  await p.keyboard.press("m");
  await run(() => {
    ev.active = null;
    refreshEventPanel(true);
    cannonT = 0;
  });
  await p.keyboard.press("Space");
  await p.waitForFunction(() => cannonballs.length > 0 || cannonT > 0);
  await run(() => {
    check(cannonballs.length > 0 || cannonT > 0, "fire");
    toggleGearPanel();
    window.pauseTime = state.stats.time;
  });
  await p.waitForTimeout(100);
  await p.keyboard.press("m");
  await run(() => check(pauseTime === state.stats.time && $("bigMap").open, "gear stays paused under map"));
  await p.keyboard.press("m");
  await run(() => {
    toggleGearPanel();
    const dock = startingIsland;
    check(
      setAutoNavDestination(dock.x, dock.y, 0, dock) !== false,
      "nav",
    );
    cancelAutoNav(true);
  });
  await dock();
  await p.keyboard.down("w");
  await p.keyboard.press("m");
  await run(() => check(state.docked && $("bigMap").open && !keys.KeyW && !keys.KeyM, "M clears held input at dock"));
  await p.keyboard.up("w");
  await p.keyboard.press("Escape");
  await p.keyboard.down("w");
  await run(() => check(!$("bigMap").open && keys.KeyW, "Esc restores controls after M"));
  await p.keyboard.up("w");

  await run(() => openCaptainNameModal());
  await p.locator("#captainNameInput").fill("");
  await p.keyboard.press("m");
  await run(() => {
    check(captainNameModalOpen && $("captainNameInput").value === "m" && !$("bigMap").open, "type m in name");
    closeCaptainNameModal(false);
  });
  for (const id of ["partyDialog", "garrisonPanel"]) {
    await p.evaluate(id => $(id).showModal(), id);
    await p.keyboard.press("m");
    await p.evaluate(id => {
      check($(id).open && !$("bigMap").open, "M leaves " + id + " open");
      $(id).close();
    }, id);
  }
  await run(() => {
    const blocked = label => {
      document.dispatchEvent(new KeyboardEvent("keydown", {code:"KeyM", bubbles:true, cancelable:true}));
      check(!$("bigMap").open && !keys.KeyM, label);
    };
    story.seen=false; blocked("prologue"); story.seen=true;
    caveRun={}; blocked("cave"); caveRun=null;
    boarding={}; blocked("boarding"); boarding=null;
    over=true; blocked("game over"); over=false;
    const a=state.docked;
    for(const k in state.res)state.res[k]=1000;
    build(a,"house");
    for(let i=0;i<600;i++){updateCrew(.1);updateConstruction(.1)}
    beginBuildingMove(a,a.buildings.at(-1));
    check(buildingMove, "move setup");
  });
  await p.keyboard.press("m");
  await run(() => check(!buildingMove && $("bigMap").open && !$("cancelBuildingMove"), "M cancels move"));
  await p.keyboard.press("Escape");
  await run(() => check(!$("bigMap").open && $("dockPanel").offsetHeight, "Esc returns to dock panel"));
};
