// Browser regression case: gather-goals.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, dock } = ctx;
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
};
