// Browser regression case: camp.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, shot } = ctx;
  await run(() => {
    const bases = islands.filter((o) => o.pirateBase);
    check(
      bases.length === 4 && !tutorialTargetIsland().pirateBase,
      "placement",
    );
    const o = bases[0];
    nearIsl = o;
    boat.x = o.x + o.R + 20;
    boat.y = o.y;
    toggleDock();
    updateCampBases(12);
    check(
      o.campBuildings.every((b) => b.stock > 0),
      "production",
    );
    const c = captainUnit(),
      g = o.beasts[0];
    const hp = c.hp;
    updateCrew(0.15);
    updateBeasts(0.05);
    check(g.aggro && g.target, "aggro");
    c.x = g.x;
    c.y = g.y;
    g.atkT = 0;
    updateBeasts(0.05);
    check(c.hp < hp, "strike");
    const sailor = crew[1];
    Object.assign(sailor, { x: g.x, y: g.y, delay: 0, st: "shore" });
    c.aboard = true;
    g.atkT = 0;
    updateBeasts(0.05);
    check(sailor.st === "fight" && g.target === sailor, "fight");
    c.aboard = false;
    cam.x = c.x - 240;
    cam.y = c.y - 135;
    render(1);
    updateDockPanel(true);
  });
  await shot("camp");
  await run(() => {
    const o = state.docked,
      b = o.campBuildings[0],
      c = captainUnit();
    for (const g of o.beasts) {
      g.hp = 0;
      beastDeath(o, g);
    }
    check(o.campChestDone && !checkStrongholdClear(o), "clear once");
    Object.assign(c, {
      x: b.x,
      y: b.y,
      hp: 20,
      aboard: false,
      atkT: 0,
    });
    mouse.inside = false;
    captainAttack();
    check(b.hp < b.maxHp, "captain");
    const before = crates.length;
    damageCampBuilding(o, b, 100, c);
    check(b.ruined && crates.length === before + 1, "demolition");
    const target = o.campBuildings[1],
      hp = target.hp;
    state.up.cannon = 1;
    cannonballs.push({
      x: target.x,
      y: target.y,
      dx: 1,
      dy: 0,
      speed: 0,
      traveled: 0,
      range: 200,
    });
    updateCannonballs(0.01);
    check(target.hp < hp, "camp cannon");
    save();
  });
  await p.reload();
  await run(() => {
    const o = islands.find((i) => i.pirateBase);
    check(
      o.campChestDone && o.campBuildings[0].ruined && !o.beasts.length,
      "load",
    );
  });
};
