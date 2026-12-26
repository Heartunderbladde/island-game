// Browser regression case: migration.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run } = ctx;
  // 先加载真实旧地图，再按旧岛索引设置港口与航线。
  await run(()=>{
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete d.mapVersion;
    d.isl=Array.from({length:16},()=>({}));
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  const index = await run(() => {
    save();
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    d.up.cannon = 5;
    d.up.crew = 40;
    d.ev.piratePeaceUntil = 23;
    delete d.questsDone;
    delete d.tutorial;
    delete d.labGuide;
    for (const i of d.isl) {
      delete i.campB;
      delete i.campG;
      delete i.sites;
      delete i.caveExplored;
    }
    const j = islands.findIndex((o) => o.pirateBase);
    d.isl[j].garrison = 1;
    d.isl[j].dock = true;
    d.isl[j].stock = { stone: 17 };
    d.ships = [{
      a: j, b: (j+1)%islands.length, x: 510, y: 530, cargo: { stone: 9 },
      res1: 'stone', res2: 'wood', leg: 'toB', state: 'sail',
    }];
    d.isl[j].buildings = [
      { type: "ranch", level: 3, pos: fixedCampPoint(islands[j]) },
    ];
    suppressSave = true;
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    return j;
  });
  await p.reload();
  await p.evaluate((j) => {
    check(!Object.keys(state.battleWounds).length,"old save has no battle wounds");
    const o = islands[j];
    check(o.stock.stone===17 && o.stock.water===0 && !o.stock.wood,'legacy partial island stock');
    const s=ships[0];
    check(s.home===o && s.a===o && s.b===islands[(j+1)%islands.length] && !s.captain &&
      s.cargo.stone===9 && s.crew===1 && s.leg==='toB','legacy route with cargo');
    check(
      !o.pirateBase &&
        !o.beasts.some((g) => g.isCampPirate) &&
        o.garrison === 1,
      "old port",
    );
    check(
      o.buildings[0].type === "ranch" && o.buildings[0].level === 3 &&
        fishingDirection(o, o.buildings[0].pos),
      "legacy farm retained at water",
    );
    check(
      !tutorial.active &&
        ev.piratePeaceUntil === 23 &&
        state.up.cannon === 5 &&
        ev.claims.armory,
      "legacy progress",
    );
    check(
      !state.stats.guardKills && islands.every((i) => !i.caveExplored),
      "no invented kills",
    );
    check(
      islands.every((i) => i.buildSites.length >= 3),
      "retrofit",
    );
    save();
  }, index);
};
