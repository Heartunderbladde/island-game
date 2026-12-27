module.exports=async({p,run,shot})=>{
  let navigated=false;
  p.on('framenavigated',()=>{navigated=true});
  const idx=await run(()=>{
    window.removedSave=false;
    const remove=Storage.prototype.removeItem;
    Storage.prototype.removeItem=function(k){
      if(k===SAVE_KEY)removedSave=true;
      return remove.call(this,k);
    };
    const home=startingIsland;
    const candidates=islands.filter(o=>o!==home&&!o.pirateBase&&!o.boss&&!o.guardian)
      .sort((a,b)=>Math.hypot(a.x-boat.x,a.y-boat.y)-Math.hypot(b.x-boat.x,b.y-boat.y));
    const a=candidates[0],b=candidates.at(-1);
    a.garrison=b.garrison=1;
    a.stock.wood=9;
    Object.assign(state.up,{hull:6,sail:7,cannon:8,tools:9,crew:8});
    state.tech.researched.carpentry=true;
    state.relics.charm=1;
    for(const k in state.res)state.res[k]=600;
    home.dock=true;home.dockPos=home.firePos;
    buildShip(home);
    check(ships.length===1,'cargo');
    syncGarrisonRoster();
    check(build(home,'house'),'closer building');
    state.equip[0]={weapon:makeGear('sword',2)};
    state.battleWounds[1]=23;
    addGear(makeGear('watergun',0));
    const kept=()=>JSON.stringify([state.res,state.tech,state.up.tools,state.up.crew,state.relics,state.equip,
      state.gear,state.battleWounds,ships[0].hp,home.buildings.length,a.garrison,b.garrison,a.stock.wood]);
    const before=kept();
    window.checkRevival=o=>{
      check(!over && !suppressSave && !removedSave && state.docked===o && nearIsl===o && o.known,'docked '+o.name);
      check(!insideIsland(o,boat.x,boat.y) && playerDockPoint(o) && captainControllable() &&
        insideIsland(o,captainUnit().x,captainUnit().y),'valid berth');
      check(boat.hp===20 && !boat.leak && state.up.hull===1 && state.up.sail===1 && state.up.cannon===1,'20 HP and levels');
      check(!autoNav && !boarding && !boatStatus.tether && !boatStatus.rootT && !boatStatus.slowT &&
        !bossShots.length && !bossZones.length && !bossRings.length && !bossVortexes.length &&
        !pballs.length && !cannonballs.length && !crewSlowT && !monster && !$('bigMap').open,'clean');
      const data=JSON.parse(localStorage.getItem(SAVE_KEY));
      check(data.hp===20 && data.up.cannon===1 && !data.leak && $('banner').innerText.includes(o.name),'saved and announced');
    };
    setAutoNavToIsland(islands.indexOf(a));
    spawnEventFleet(['brig']);
    const pirate=pirates.at(-1);
    Object.assign(pirate,{x:boat.x+80,y:boat.y,fireT:0});
    pirateT=99;
    updatePirates(.01);
    check(pballs.length && bossShots.length,'real pirate shot');
    startBoarding(pirate);
    Object.assign(boatStatus,{tether:{pirate,t:3},rootT:3,slowT:2});
    cannonballs.push({});bossZones.push({});bossRings.push({});bossVortexes.push({});
    boat.hp=1;
    updatePirates(1.2);
    checkRevival(a);
    const r=$('banner').getBoundingClientRect();
    check(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===$('banner'),'banner above dock');
    check(before===kept() && crew[1].battleWound,'progress, cargo and wounds');
    updateBoat(.99);check(boat.hp===20,'first second');
    updateBoat(.01);check(boat.hp===22,'dock repair resumes');
    return islands.indexOf(a);
  });
  await shot('ship-sink-revive');
  await run(()=>{
    undock();
    for(const o of islands)o.garrison=0;
    syncGarrisonRoster();
    state.up.cannon=0;
    openBigMap();
    boat.hp=.02;boat.leak=true;
    updateBoat(.05);
    checkRevival(startingIsland);
    undock();
    ships.length=0;startingIsland.dock=false;startingIsland.buildings=[];
    boat.hp=2;
    for(let i=0;i<3;i++)bossShots.push({x:boat.x,y:boat.y,dx:1,dy:0,speed:1,dmg:40,slowMul:.5});
    updateShots(.01);
    checkRevival(startingIsland);
    undock();
    spawnEventFleet(['brig']);
    startBoarding(pirates.at(-1));boat.hp=1;
    endBoarding(false);
    checkRevival(startingIsland);
  });
  await p.waitForTimeout(3150);
  if(navigated)throw Error('automatic reload');
  await p.evaluate(idx=>{
    check(!removedSave && !over && state.docked===startingIsland,'still playing');
    const data=JSON.parse(localStorage.getItem(SAVE_KEY));
    data.hp=0;data.up.cannon=0;data.isl[idx].garrison=1;delete data.isl[idx].known;
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  },idx);
  await p.reload();
  await p.evaluate(idx=>check(state.docked===islands[idx] && boat.hp>=20 && state.up.cannon===1 &&
    state.up.tools===9 && crewWeapon(captainUnit()).type==='sword','legacy garrison'),idx);
};
