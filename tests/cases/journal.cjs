// Browser regression case: journal.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, shot } = ctx;
  await run(() => {
    state.up.crew = 10;
    const w = state.res.wood;
    updateQuests();
    updateLabGuide();
    check(
      state.questsDone === 1 &&
        state.res.wood === w + 15 &&
        state.labGuide.unlocked,
      "population",
    );
    toggleLore();
  });
  await shot("quest-chain");
  await run(() => {
    for (const k in state.res) state.res[k] = 500;
    const o = islands[0];
    build(o, "laboratory");
    updateQuests();
    check(state.questsDone === 2, "lab");
    state.up.crew = 20;
    state.trophies.leviathan = true;
    updateQuests();
    check(state.questsDone === 3, "order");
    for (const id of ["serpent", "kraken", "crab"]) {
      state.trophies[id] = true;
      updateQuests();
    }
    check(state.questsDone === 7, "keys");
    beastDeath(o, { isRaider: true, x: o.x, y: o.y });
    updateQuests();
    check(state.questsDone === 7, "raider");
    const camp = islands.find((i) => i.pirateBase);
    beastDeath(camp, camp.beasts[0]);
    updateQuests();
    check(state.questsDone === 8, "guard");
    const lair = islands.find((i) => i.boss);
    beastDeath(lair, lair.boss);
    updateQuests();
    check(
      state.questsDone === 9 &&
        state.journal.entries.filter((e) => e.type === "quest")
          .length === 9,
      "boss",
    );
    const w = state.res.wood;
    updateQuests();
    check(state.res.wood === w, "double");
    save();
  });
  await shot("quest-done");
  await p.reload();
  await run(() => {
    updateQuests();
    check(
      state.questsDone === 9 &&
        state.journal.entries.filter((e) => e.type === "quest")
          .length === 9,
      "restore",
    );
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    d.ev.piratePeaceUntil = 19;
    delete d.questsDone;
    delete d.stats.guardKills;
    delete d.stats.islandBossKills;
    d.journal.entries = [];
    d.finalWon = true;
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    suppressSave = true;
  });
  await p.reload();
  await run(() => {
    updateQuests();
    check(
      state.questsDone === 9 &&
        ev.piratePeaceUntil === 19 &&
        state.finalWon,
      "legacy",
    );
  });
};
