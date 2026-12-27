module.exports=async ({run,p})=>{
  await run(()=>{
    const [o,base]=islands.filter(i=>i.pirateBase);
    const initial=base.beasts.filter(w=>!w.tower).length;
    check(initial===3 || initial===4,'initial guard count '+initial);
    for(const [g,hp,dmg,towerHp,shot,range,cd,extra] of [
      [0,24,5,34,4,120,2.4,0],[.5,37,8,53,7,140,2,1],[1,50,11,72,9,160,1.6,2]
    ]){
      scaleCampDefenses(base,g);
      const guards=base.beasts.filter(w=>!w.tower), towers=base.beasts.filter(w=>w.tower);
      check(guards.length===initial+extra && towers.length===2,'unchanged defenders '+g);
      check(guards.every(w=>w.maxHp===hp && w.hp===hp && w.raiderDmg===dmg && w.raidSpeed===28+5*g),'guards '+g);
      check(towers.every(w=>w.maxHp===towerHp && w.hp===towerHp && w.raiderDmg===shot &&
        w.range===range && Math.abs(w.shotInterval-cd)<1e-6),'towers '+g);
      const ship=pirateGrowthStats({tier:1,hp:20,dmg:4,speed:40,size:10},g);
      check(ship.hp===Math.round((20+34*g)*1.18) && ship.dmg===4*(1+.85*g) && ship.armor===12*g,'normal ship '+g);
    }
    base.campEngaged=true;
    base.beasts[0].hp=7;
    base.beasts.find(w=>w.tower).hp=8;
    state.up.crew=8;
    for(let i=0;i<8;i++)state.equip[i]={weapon:makeGear('musket',2),armor:makeGear('armor',2)};
    nearIsl=o;boat.x=o.x+o.R+20;boat.y=o.y;toggleDock();
    for(let i=0;i<1800 && !o.campChestDone;i++){
      updateCrew(.05);
      updateBeasts(.05);
    }
    check(o.campChestDone && !checkStrongholdClear(o),'crew cleared all defenders once');
    const c=captainUnit(),b=o.campBuildings.find(b=>b.type==='depot');
    Object.assign(c,{x:b.x-6,y:b.y+2,delay:0,aboard:false});
    Object.assign(mouse,{inside:true,wx:b.x,wy:b.y});
    const wood=state.res.wood;
    keys.Space=true;
    for(let i=0;i<12 && !b.ruined;i++)updateCaptainAshore(c,o,2);
    keys.Space=false;
    check(b.ruined && state.res.wood>=wood+7,'destroyed depot and received loot');
    save();
  });
  await p.reload();
  await run(()=>{
    const [o,base]=islands.filter(i=>i.pirateBase);
    const tower=base.beasts.find(w=>w.tower);
    check(o.campChestDone && !o.beasts.some(w=>w.hp>0),'no respawn');
    check(base.beasts[0].hp===7 && base.beasts[0].maxHp===50 && tower.hp===8 && tower.maxHp===72,'preserved wounds');
  });
};
