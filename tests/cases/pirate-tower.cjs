module.exports=async ({p,run,shot})=>{
  await run(()=>{
    const [o,low,high]=islands.filter(o=>o.pirateBase);
    const lowGuard=low.beasts[0],lowTower=low.beasts.find(b=>b.tower);
    const oldDay=day,oldCrew=state.up.crew;
    day=90; state.up.crew=40;
    const growth=threatGrowth();
    day=oldDay;state.up.crew=oldCrew;
    scaleCampDefenses(high,growth);
    const highTower=high.beasts.find(b=>b.tower);
    check(high.beasts.length>low.beasts.length && high.beasts[0].maxHp>lowGuard.maxHp &&
      high.beasts[0].raiderDmg>lowGuard.raiderDmg && highTower.range>lowTower.range,'progression');
    nearIsl=o;boat.x=o.x+o.R+20;boat.y=o.y;toggleDock();
    const [west,east]=o.beasts.filter(b=>b.tower);
    const c=captainUnit(),hp=c.hp;
    Object.assign(c,{x:west.x+40,y:west.y-12,aboard:false,delay:0});
    west.atkT=0;
    updateCampPirateGuard(o,west,[c],.05);
    check(c.hp<hp && musketPose(west).phase==='fire' && west.x===west.homeX,'tower fires');
    const after=c.hp;
    updateCampPirateGuard(o,west,[c],.05);
    check(c.hp===after && west.atkT>1,'cooldown');
    cam.x=west.x-viewW()/2;cam.y=west.y-viewH()/2;
    render(1);
    state.up.cannon=1;
    cannonballs.push({x:west.x,y:west.y,dx:1,dy:0,speed:0,traveled:0,range:200});
    updateCannonballs(.01);updateCampBases(.01);
    check(west.hp<west.maxHp && o.beasts.every(b=>b.aggro),'cannon alerts whole garrison');
    for(const b of o.beasts) if(!b.tower){b.hp=0;beastDeath(o,b)}
    check(!checkStrongholdClear(o) && !o.campChestDone,'tower blocks clear');
    Object.assign(c,{x:east.x,y:east.y,atkT:0});
    mouse.inside=false;
    east.hp=1;captainAttack();
    check(east.hp<=0 && !o.campChestDone,'captain destroys east tower');
    west.hp=8;
    save();
  });
  await shot('pirate-tower');
  await p.reload();
  await run(()=>{
    const o=islands.find(o=>o.pirateBase), west=o.beasts[0];
    check(o.beasts.length===1 && west.tower==='beacon_west' && west.hp===8,'tower hp saved');
    west.hp=0;beastDeath(o,west);
    check(o.campChestDone && !checkStrongholdClear(o) && crates.filter(c=>c.shore===o).length===2,'last tower pays once');
    save();
  });
  await p.addInitScript(()=>{
    const key='island-boat-save-v5', data=JSON.parse(localStorage.getItem(key));
    for(const r of data.isl) delete r.campDefense;
    localStorage.setItem(key,JSON.stringify(data));
  });
  await p.reload();
  await run(()=>{
    const [clear,active]=islands.filter(o=>o.pirateBase);
    check(clear.campChestDone && !clear.beasts.length && !checkStrongholdClear(clear),'legacy clear');
    check(active.beasts.filter(b=>b.tower).length===2,'legacy towers');
  });
};
