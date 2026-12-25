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
    for(const base of bases){
      check(!base.nodes.length && !base.trees.length && base.treasure.length===6,'treasure replaces nodes');
      check(base.treasure.every(q=>insideIsland(base,q.x,q.y) && fortLandRoute(base,base.campCenter,q.x,q.y)),'reachable chests');
    }
    const o = bases[0];
    state.up.crew = 5;
    nearIsl = o;
    boat.x = o.x + o.R + 20;
    boat.y = o.y;
    toggleDock();
    check(!$('dockPanel').querySelector('.pick,[data-b=lumber]') && !pickRes(o),'no harvesting UI or priority');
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
    nearIsl=o;
    boat.x=o.x+o.R+20;boat.y=o.y;
    toggleDock();
    Object.assign(state.res,{wood:200,stone:200,fiber:200});
    updateDockPanel(true);
    check($('captureForge') && !o.capturedForge,'legacy cleared forge available');
  });
  const press=async selector=>{
    const button=p.locator(selector);
    if(p.viewportSize().width!==390) return button.click({timeout:3500});
    await button.scrollIntoViewIfNeeded({timeout:3500});
    const {x,y,width,height}=await button.boundingBox();
    const session=await p.context().newCDPSession(p);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await session.detach();
  };
  await press('#captureForge');
  await run(()=>{
    const o=state.docked, forge=o.capturedForge;
    check(forge && !o.campBuildings.includes(forge) && !damageCampBuilding(o,forge,100),'friendly forge');
    check($('dockPanel').scrollWidth<=$('dockPanel').clientWidth+1,'panel width');
  });
  await shot('pirate-armory');
  await press('[data-pirate-forge=hook]');
  await press('[data-pirate-forge=gun]');
  await press('[data-pirate-forge=hook]');
  await run(()=>{
    check(state.res.wood===158 && state.res.stone===154 && state.res.fiber===176,'repeat recipe costs');
    const hooks=state.gear.filter(g=>g.name==='海盗弯钩'), gun=state.gear.find(g=>g.name==='粗制海盗火枪');
    check(hooks.length===2 && gun && hooks[0].id!==hooks[1].id,'crafted weapons');
    for(const g of [hooks[0],gun]){
      const standard=makeGear(g.type,0);
      check(g.rarity===0 && g.atk<standard.atk && g.range<standard.range && g.cd>standard.cd &&
        g.icon!==standard.icon && !GEAR_TYPES[g.type].names.flat().includes(g.name),'below ordinary and exclusive');
    }
    equipGear(hooks[0],0);equipGear(gun,1);
    check(crewWeapon(captainUnit())===hooks[0] && crewWeapon(crew[1])===gun,'equip both');
    state.res.stone=0;updateDockPanel(true);
    check(document.querySelector('[data-pirate-forge]').disabled,'shortage');
    state.res.stone=100;
    while(state.gear.length<GEAR_CAP) addGear(makeGear('armor',0));
    updateDockPanel(true);
    check($('dockPanel').innerText.includes('武器折算为木材+12'),'full warning');
    const wood=state.res.wood;
    forgePirateWeapon(state.docked,'gun');
    check(state.res.wood===wood-18+12 && state.gear.length===GEAR_CAP,'normal overflow');
    save();
  });
  await p.reload();
  await run(()=>{
    const [o,other]=islands.filter(i=>i.pirateBase);
    check(o.capturedForge?.type==='forge' && o.campChestDone && !checkStrongholdClear(o),'owned after reload');
    check(crewWeapon({idx:0})?.name==='海盗弯钩' && crewWeapon({idx:1})?.name==='粗制海盗火枪','equipment saved');
    state.docked=other;
    captureCampForge(other);
    check(!other.capturedForge,'defended');
    damageCampBuilding(other,other.campBuildings.find(b=>b.type==='forge'),100);
    for(const b of other.beasts){ b.hp=0; beastDeath(other,b); }
    updateDockPanel(true);
    check($('dockPanel').textContent.includes('已毁，无法占领') && !$('captureForge'),'ruined status');
    const before=state.res.stone;
    captureCampForge(other);forgePirateWeapon(other,'hook');
    check(!other.capturedForge && state.res.stone===before,'ruined forge blocks crafting');
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY)),old=d.isl[islands.indexOf(o)];
    delete old.campLoot;
    old.res={wood:6,stone:6,fiber:6,food:6,water:6};
    old.garrison=1;d.up.crew=6;
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await run(()=>{
    const o=islands.find(i=>i.pirateBase);
    const sum=obj=>Object.values(obj).reduce((a,b)=>a+b,0);
    check(!o.nodes.length && o.treasure.every(q=>q.left===5),'legacy value divided without inflation');
    nearIsl=o;boat.x=o.x+o.R+25;boat.y=o.y;toggleDock();
    const start=sum(state.res);
    let dug=false,stationed=false;
    for(let i=0;i<3200;i++){
      updateCrew(.05);updateGarrison(.05);
      const workers=crew.slice(1).concat(o.garrisonCrew);
      check(workers.every(w=>w.st!=='gather' && !w.pick) && !captainUnit().treasure,'no resource workers');
      dug ||= crew.slice(1).some(w=>w.digging && sailorPose(w,i*.05).key==='dig');
      stationed ||= o.garrisonCrew.some(w=>w.digging);
      if(!sum(o.res)) break;
    }
    regen(10);
    for(let i=0;i<100;i++){updateCrew(.05);updateGarrison(.05)}
    check(dug && stationed && !sum(o.res) && sum(state.res)-start===30,'crew and garrison search exact inventory');
    check(o.treasure.every(q=>!q.left) && crew.slice(1).every(w=>w.st==='wait') && !checkStrongholdClear(o),'depleted and clear once');
    save();
  });
  await p.reload();
  await run(()=>{
    const o=islands.find(i=>i.pirateBase);
    check(o.treasure.every(q=>!q.left) && !o.nodes.length && o.campChestDone,'empty after reload');
  });
};
