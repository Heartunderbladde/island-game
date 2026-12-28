// Browser regression case: guardian-legacy.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run } = ctx;
  // Seed 75 has only one eligible island without an exploration cave.
  const index = await run(() => {
    const o = islands.find((i) => i.guardian?.id === "crab");
    check(mapSeed === 75 && o.cave, "ordinary cave retained");
    state.up.crew = 15;
    state.questsDone = 5;
    state.tech.researched.arkAnalysis = true;
    state.trophies = { serpent: true, kraken: true, leviathan: true, crab: false };
    o.caveExplored = true;
    o.buildings.push({ type: "house", level: 1, pos: o.guardianGate });
    save();
    return islands.indexOf(o);
  });
  await p.reload();
  await p.evaluate((index) => {
    const o = islands[index];
    const g = o.guardianGate;
    check(
      o.guardian.id === "crab" && o.caveExplored && o.buildings.length === 1 &&
        [o.cavePos, o.buildings[0].pos].every((p) => Math.hypot(g.x-p.x, g.y-p.y) >= 30),
      "old island and distinct entrances",
    );
    check(
      trophyCount() === 3 && !islands.some((i) => i.boss?.isFinal) &&
        state.questsDone === 5 && !spawnRoamingBoss(true) && !EVENTS.monsterTracks.avail(),
      "missing cave key cannot be obtained at sea or counted toward final",
    );
    nearIsl = islands.find((i) => i.guardian?.id === "serpent");
    toggleDock();
    check($("worldGuardian").disabled, "old sea victory seals cave");
    chooseGuardianParty(state.docked);
    check(!$("partyDialog").open && !crates.length, "no replay or backpay");
    undock();
    startingIsland.garrison = 2;
    ships.push({ a: startingIsland, crew: 1, name: "星河", hp: 60 });
    state.equip[11] = { weapon: makeGear("musket", 4) };
    nearIsl = o;
    toggleDock();
    check($("worldCave").disabled && !$("worldGuardian").disabled, "independent progress");
    crew[1].st = "injured";
    crew[2].st = "down";
    crew[3].st = "explore";
    crew[4].hidden = true;
    chooseGuardianParty(state.docked);
    const eligible = Array.from($("partyList").querySelectorAll("input"), (i) => +i.value);
    check(eligible.join() === "11,0,5,6,7,8,9,10", "rank available crew only");
    $("partyCancel").click();
    check(!boarding && !$("partyDialog").open, "cancel");
    chooseGuardianParty(state.docked);
    $("partyFight").click();
    endBoarding(true);
    ships.length = 0;
    check(
      o.caveExplored && $("worldCave").disabled && $("worldGuardian").disabled &&
        trophyCount() === 4 && state.questsDone === 7 &&
        islands.some((i) => i.boss?.isFinal) && crates.length === 2,
      "last cave key completes old voyage",
    );
  }, index);
};
module.exports.seed = "75";
