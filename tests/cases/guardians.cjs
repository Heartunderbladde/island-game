// Browser regression case: guardians, preview.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, pointAtEnemy, shot, width, height, test, file } = ctx;
  if (test === "preview" && !(await run(() => BOSS_PREVIEW)))
    await p.goto(file + "?bossPreview=1");
  await p.evaluate((preview) => {
    check(
      BOSS_PREVIEW === preview &&
        SAVE_KEY === (preview ? "island-boss-preview" : "island-boat-save-v5") &&
        MAP_SEED_KEY === (preview ? "island-boss-preview-map" : "island-boat-map-seed-v1"),
      "save and seed isolation",
    );
    check(bossLairs.map((l) => l.type.id).join() === "kraken,leviathan", "sea roster");
    check(!spawnSeaBoss("crab") && !spawnSeaBoss("serpent"), "no sea");
    for (const t of MONSTER_TYPES.filter((t) => t.caveTarget)) spawnMonster(boat, t);
    check(!monster, "no forced cave guardian at sea");
    const gates = islands.filter((i) => i.guardian);
    check(
      gates.length === 2 && gates.every((o) =>
        o.cave && insideIsland(o,o.cavePos.x,o.cavePos.y) && !o.boss && !o.pirateBase && o !== startingIsland &&
        insideIsland(o, o.guardianGate.x, o.guardianGate.y) &&
        voyageQuests[o.guardian.id === "crab" ? 5 : 3].hint.includes(o.name)),
      "gates",
    );
    closePrologue();
    tutorial.active = false;
    tutorial.done = true;
    updateTutorialUI();
    state.up.crew = 8;
  }, test === "preview");
  const click = require('../cave-actions.cjs').caveClick(p,width);
  for (const id of ["crab", "serpent"]) {
    const { x, y } = await p.evaluate((id) => {
      const o = islands.find((i) => i.guardian?.id === id);
      Object.assign(boat,{x:o.x+o.R+120,y:o.y});
      findNear();
      const r = mini.getBoundingClientRect();
      return { x: r.x + r.width * o.x / WORLD_W, y: r.y + r.height * o.y / WORLD_H };
    }, id);
    if (width === 390) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
    await p.evaluate((id) => {
      check(islands[autoNav?.islIdx]?.guardian?.id === id, "navigate to " + id);
      cancelAutoNav(true);
    }, id);
  }
  await run(() => {
    const o = islands.find((i) => i.guardian?.id === "serpent");
    o.beasts = [];
    const shore = islandShorePoint(o, o.x + o.R + 30, o.y, 18);
    boat.x = shore.x;
    boat.y = shore.y;
    boat.vx = boat.vy = 0;
    findNear();
    check(nearIsl === o, "guardian shore");
    updateMobileHud();
  });
  if (width === 390) await click("#mDock");
  else await p.keyboard.press("e");
  await click("#worldGuardian");
  await run(() => {
    check($("partyDialog").open, "select");
    window.pauseTime = state.stats.time;
    const boxes = $("partyList").querySelectorAll("input");
    check(boxes.length === 8 && boxes[5].disabled, "limit");
    boxes[2].click();
    boxes[6].click();
    check(boxes[6].checked, "swap");
  });
  await p.waitForTimeout(100);
  await run(() => {
    check(pauseTime === state.stats.time, "selection pauses world");
    const r = $("partyDialog").getBoundingClientRect();
    check(
      r.top > 0 &&
        r.bottom <= innerHeight &&
        Math.abs(r.x + r.width / 2 - innerWidth / 2) < 2,
      "dialog fit",
    );
  });
  await shot("cave-party");
  await click("#partyFight");
  await run(() => {
    check(
      boarding.ours.length === 5 && boarding.ours[2].c.idx === 3 &&
        boarding.enemies.length === 3 && boarding.enemies.filter(e=>e.offspring==='serpent').length===2 && $("wrap").inert,
      "five",
    );
    boarding.intro = 0;
  });
  await pointAtEnemy(1);
  await p.keyboard.press("e");
  await run(() => {
    check(pauseTime === state.stats.time && !rally.active, "battle pauses world");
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
    const assets = () => JSON.stringify([
      state.res, state.equip, state.items, state.stats.crewLost, crewCount(),
      crew.map((c) => c.hp), boat.hp, boat.leak, state.trophies, crates.length,
    ]);
    const before = assets();
    boarding.ours.forEach((f) => (f.hp = 0));
    const random=Math.random;
    Math.random=()=>.75;
    try{drive()}finally{Math.random=random}
    check(crew.filter(c=>c.battleWound).length===4 && availableFighters().length===4,"four survivors recovering");
    check(
      assets() === before && crewSlowT === 10 && !o.caveCd &&
        !o.caveExplored && !$("worldGuardian").disabled && !$("wrap").inert &&
        state.docked === o && $("dockPanel").style.display === "block",
      "wounds and temporary slowdown preserve assets",
    );
    updateCrew(60);
    for (let i = 0; i < 5; i++)
      state.equip[i] = {
        weapon: makeGear("musket", 4),
        armor: makeGear("armor", 4),
      };
    state.up.tools = 12;
    chooseGuardianParty(state.docked);
    $("partyFight").click();
    drive();
    check(
      state.trophies.serpent && $("worldGuardian").disabled &&
        crates.length === 2 && crates.every((c) => c.tier === 2) &&
        state.journal.entries.some((e) => e.key === "trophy-serpent" && e.text.includes("海蛇毒牙")),
      "serpent win",
    );
    chooseGuardianParty(o);
    grantGuardianTrophy({ type: o.guardian }, boat.x, boat.y);
    check(!$("partyDialog").open && crates.length === 2, "seal");
    undock();
    const crab = islands.find((i) => i.guardian?.id === "crab");
    nearIsl = crab;
    boat.x = crab.x + crab.R + 30;
    boat.y = crab.y;
    toggleDock();
    chooseGuardianParty(state.docked);
    const boxes = $("partyList").querySelectorAll("input");
    for (let i = 0; i < 5; i++) boxes[i].click();
    check($("partyFight").disabled, "empty team");
    // Equipment rolls change the power ranking, so choose by crew ID.
    Array.from(boxes).find((box) => box.value !== "0").click();
    $("partyFight").click();
    check(boarding.ours.length === 1 && boarding.ours[0].c.idx !== 0, "solo without captain");
    const preTimeout = assets();
    crewSlowT = 0;
    boarding.intro = 0;
    boarding.t = 44.99;
    boarding.enemies.forEach((e) => (e.hp = 1));
    drive();
    check(assets() === preTimeout && crewSlowT === 10, "timeout even when ahead");
    chooseGuardianParty(state.docked);
    $("partyFight").click();
    drive();
    check(trophyCount() === 2 && crates.length === 4, "crab");
    for (const l of bossLairs) {
      check(spawnSeaBoss(l.type.id), "challenge at sea");
      killMonster();
      check(!spawnSeaBoss(l.type.id), "sea lair sealed");
    }
    check(trophyCount() === 4 && !islands.some((i) => i.boss?.isFinal), "need research");
    state.tech.active = "arkAnalysis";
    startingIsland.buildings.push(ensureBuildingState({ type: "laboratory", level: 1, pos: fixedCampPoint(startingIsland) }));
    updateResearch(TECHS.arkAnalysis.time);
    check(
      trophyCount() === 4 && islands.some((i) => i.boss?.isFinal),
      "final",
    );
    save();
  });
  await p.reload();
  await run(() =>
    check(
      trophyCount() === 4 && islands.some((i) => i.boss?.isFinal) &&
        state.journal.entries.filter((e) => e.type === "trophy").length === 4,
      "persist",
    ),
  );
};
