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
    state.up.crew = 5;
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
    const distant=fortWorld(o,784,400);
    const cargo={k:'wood',n:2};
    for(const [i,st] of ['gather','wait','boat'].entries()){
      Object.assign(crew[i+2],distant,{st,delay:0,t:.01,pick:'wood',carry:i===2?cargo:null});
    }
    const wood=o.res.wood, guardHp=g.hp;
    sailor.atkT=0;
    for(let i=0;i<4;i++) updateCrew(.05);
    check(crew.slice(1).every(w=>w.st==='fight' && w.target?.isCampPirate),'all sailors alerted');
    check(g.hp<guardHp && o.res.wood===wood && crew[4].carry===cargo,'fight without gathering or losing cargo');
    Object.assign(c,crewLanding(o),{aboard:false});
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
    updateCrew(.05);
    check(crew.slice(1).every(w=>w.st!=='fight') && crew[4].st==='boat' && crew[4].carry?.n===2,'resume work and delivery');
    const rewards=crates.filter(r=>r.shore===o);
    check(rewards.map(r=>r.tier).join()==='1,2','two shore rewards');
    for(const r of rewards){
      check(insideIsland(o,r.x,r.y) && !r.vx && !r.vy && landRoute(o,c,r.x,r.y),'reachable pier');
      check(Math.hypot(r.x-boat.x,r.y-boat.y)>12,'ship stays away');
    }
    const [first,last]=rewards, beforeStone=state.res.stone;
    Object.assign(c,{x:first.x-14,y:first.y,route:null});
    for(let i=0;i<5;i++){
      moveTo(c,first.x,first.y,32,.05,o);
      updateCrates(.05);
    }
    check(!crates.includes(first) && state.res.stone>=beforeStone+first.loot.stone,'captain collects loot');
    check(crates.includes(last),'second chest remains');
    Object.assign(crew[1],{x:last.x,y:last.y,aboard:false,delay:0});
    updateCrates(.05);
    check(!crates.includes(last),'crew collects loot');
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
    check(b.ruined && !crates.at(-1).shore && crates.length === before + 1, "demolition");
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
