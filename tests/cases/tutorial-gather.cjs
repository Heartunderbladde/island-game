// Browser regression case: tutorial-gather.
// Extracted from the former single-file harness; keep checks in this file.
async function playFromDock({p,run,shot,width},beforeTour){
  await run(() => {
    nearIsl = state.docked;
    updateTutorial(0.01);
    check(
      tutorial.step === 2 && $("tutorialStep").textContent === "3/8" &&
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
    Object.assign(mouse,{wx:tutorialBuoy.x,wy:tutorialBuoy.y});
    fireCannon();
    for(let i=0;i<32 && tutorialBuoy;i++)updateCannonballs(.05);
    check(!tutorialBuoy && tutorial.active && tutorial.step===7,"tour after cannon hit");
    updateTutorial(0);
    check($("tutorialStep").textContent==="8/8" && $("tutorialText").innerText.includes("航海日志"),"shortcuts");
  });
  if(beforeTour)await beforeTour();
  if(width===390)await p.locator("#mMenuBtn").tap();
  else await p.keyboard.press("Tab");
  await p.waitForFunction(()=>tutorial.done && !$("help").offsetHeight);
  await run(()=>check($("mMenuPanel").offsetHeight && !captainNameModalOpen,"see all cards"));
  await p.keyboard.press("Tab");
  await p.waitForFunction(()=>captainNameModalOpen);
}
module.exports = async (ctx) => {
  const {p,run}=ctx;
  await ctx.dock();
  await playFromDock(ctx);
  await run(()=>{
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
    check(tutorial.skipped && !$('help').offsetHeight && !document.querySelector('.tutorialFocus'), "skip clears help and focus");
  });
};
module.exports.setup = "tutorial";
module.exports.playFromDock = playFromDock;
