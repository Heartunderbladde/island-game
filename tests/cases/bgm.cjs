// Browser regression case: bgm.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { run, dock } = ctx;
  await dock();
  await run(() => {
    const o = state.docked,
      g = crew[1],
      b = { hp: 4, aggro: true };
    o.beasts = [b];
    Object.assign(g, { st: "fight", target: b });
    check(
      !isBgmCombat() && !combatProximity() && !combatThreat(),
      "beast",
    );
    b.isRaider = true;
    check(
      isBgmCombat() && combatProximity() && combatThreat(),
      "pirate",
    );
    b.isRaider = false;
    b.isCampPirate = true;
    check(isBgmCombat(), "camp");
    g.st = "wait";
    b.aggro = false;
    check(!isBgmCombat(), "idle");
    o.garrisonCrew = [
      { hp: 10, st: "fight", target: { hp: 5, isRaider: true } },
    ];
    check(isBgmCombat(), "garrison");
    o.garrisonCrew = [];
  });
};
