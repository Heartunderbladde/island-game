// Browser regression case: shared-20 population milestones and click-to-dismiss banners.
module.exports = async (ctx) => {
  const { p, run, width } = ctx;
  await run(() => {
    // Reset any banner/toast left over from boot so this test is deterministic.
    toastQ.length = 0; toastBusy = false; bannerLockUntil = 0; hideBanner();
    ev.claims = { ranchDistillery: true, lumber: true, quarry: true };
    state.up.crew = 20;
    for (const k of Object.keys(state.res)) state.res[k] = 0;

    check(MILESTONES.filter(m => m.crew === 20).map(m => m.id).join(",") === "fiberworks,rainCapture",
      "both 20-pop milestones present");
    const rain = MILESTONES.find(m => m.id === "rainCapture");
    check(rain && !rain.events, "rain milestone does not announce the 25-pop fleet event early");

    checkMilestones();
    check(ev.claims.fiberworks === true && ev.claims.rainCapture === true,
      "both 20-pop milestones claimed");
    check(state.res.wood === 50 && state.res.stone === 80 && state.res.fiber === 50 &&
      state.res.water === 25 && state.res.food === 0, "both 20-pop milestone gifts granted");
    checkMilestones();
    check(state.res.wood === 50 && state.res.stone === 80 && state.res.fiber === 50 &&
      state.res.water === 25, "milestone gifts are not duplicated");
    toastQ.length = 0; // keep only the first milestone banner for the click test
    check($("banner").style.display === "block" && $("banner").textContent.includes("人口 20 达成"),
      "milestone banner visible");
  });

  if (width === 390) await p.touchscreen.tap(195, 420);
  else await p.mouse.click(640, 360);
  await run(() => {
    check($("banner").classList.contains("fading") || $("banner").style.display === "none",
      "screen click starts banner fade");
  });
  await p.waitForTimeout(400);
  await run(() => {
    check($("banner").style.display === "none", "banner hidden after fade");
  });

  // Legacy saves keyed claims by population number; the 25 entry must now map to rainCapture at 20.
  await run(() => {
    save();
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    d.up.crew = 20;
    d.res = { wood: 0, stone: 0, fiber: 0, food: 0, water: 0 };
    d.ev.claims = { 5: true, 10: true, 15: true, 20: true, 25: true };
    suppressSave = true;
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
  });
  await p.reload();
  await run(() => {
    check(ev.claims.fiberworks === true && ev.claims.rainCapture === true,
      "numeric claims migrated to milestone ids");
    check(!("20" in ev.claims) && !("25" in ev.claims), "legacy numeric claim keys cleaned up");
    check(state.res.wood === 0 && state.res.stone === 0 && state.res.fiber === 0 &&
      state.res.water === 0, "migrated claims do not re-grant milestone gifts");
  });
};
