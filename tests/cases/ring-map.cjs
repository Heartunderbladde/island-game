module.exports=async({p,run,width})=>{
  const newSeed=async seed=>{
    await p.evaluate(seed=>{
      suppressSave=true;localStorage.removeItem(SAVE_KEY);
      localStorage.setItem(MAP_SEED_KEY,String(seed));
    },seed);
    await p.reload();
  };
  const inspect=seed=>{
    check(mapSeed===seed && savedMap.version===2 && islands.length===16,'v2 seed '+seed+' got '+mapSeed);
    const d=o=>Math.hypot(o.x-startingIsland.x,o.y-startingIsland.y);
    const range=[[0,2100],[3400,3700],[4900,5450],[6450,6900]];
    check(startingIsland===islands[0] && startingIsland.known && !startingIsland.cave &&
      startingIsland.buildSites.length===4 && !nearIsl,'tutorial');
    const base=beastGrowthStats();
    for(const [j,[lo,hi]] of range.entries()){
      const ring=j+1,group=islands.filter(o=>d(o)>=lo && d(o)<=hi);
      check(group.length===[4,5,5,2][j] && group.every(o=>o.ring===ring),'distance '+ring);
      check(group.filter(o=>o.pirateBase).length===[1,2,1,0][j],'camps '+ring);
      for(const o of group){
        check(Math.min(o.x,o.y,WORLD_W-o.x,WORLD_H-o.y)>o.R+150,'boundary');
        check(islands.every(q=>q===o||Math.hypot(o.x-q.x,o.y-q.y)>o.R+q.R+699),'waterway');
        if(o===startingIsland)continue;
        check(o.buildSites.length>=Math.min(5,ring+1) && o.buildSites.length<=Math.min(5,ring+2),'capacity');
        for(const s of o.buildSites)check(insideIsland(o,s.x,s.y) && (s.type!=='ranch'||fishingDirection(o,s)),'land and nets');
        if(o.pirateBase){
          const factor=[.85,1,1.2][j];
          check(Math.abs(o.R-384*(1+j*.1))<.001 && o.R===o.fortScale*512,'fort footprint');
          check(o.treasure.every(q=>insideIsland(o,q.x,q.y)) && o.campBuildings.every(q=>insideIsland(o,q.x,q.y)),'fort placement');
          check([3,4].includes(o.campGuardSpots.length) && o.beasts.filter(b=>!b.tower).length===o.campGuardSpots.length,'guard roster');
          for(const b of o.beasts){
            check(b.maxHp===Math.round(factor*(b.tower?34:24)) && b.raiderDmg===Math.round(factor*(b.tower?4:5)),'guard strength');
          }
        }else{
          const radius=o.R/(1+.1*j);
          check(radius>=275*1.56-.01 && radius<=298*1.56 && Math.abs(o.islandScale*o.shape.radius-o.R)<.01,'scaled shore');
          const edge=o.shape.shore.map(k=>islandCellPoint(o,k)).sort((a,b)=>b.x-a.x)[0];
          const sp=maskPlayerBerth(o,edge.x+20,edge.y,26);
          check(sp && !maskContact(o,sp.x,sp.y,10) && insideIsland(o,sp.cx,sp.cy),'scaled berth');
          const stats=islandBeastStats(o);
          check(stats.hp===Math.round(base.hp*(1+j*.12)) && Math.abs(stats.dmg-base.dmg*(1+j*.12))<.001,'beast stats');
          if(o.guardian)check(o.cave && o.guardianGate && Math.hypot(o.guardianGate.x-o.cavePos.x,o.guardianGate.y-o.cavePos.y)>36,'two entrances');
        }
      }
    }
    check(islands.find(o=>o.guardian?.id==='serpent').ring===2 &&
      islands.find(o=>o.guardian?.id==='crab').ring===3 && islands.find(o=>o.boss).ring===4,'guardians');
    check(bossLairs.length===2 && bossLairs.every(l=>d(l)>=4900&&d(l)<=5450&&
      islands.every(o=>Math.hypot(o.x-l.x,o.y-l.y)>o.R+1100)),'sea domains');
    const target=islands.find(o=>o.ring===4&&!o.boss);
    const goal=resolveAutoNavTarget(target.x,target.y,0,target);
    check(pointBoatClear(goal.x,goal.y,10) && computeNavWaypoints(boat.x,boat.y,goal.x,goal.y).length,'navigation');
    return JSON.stringify([islands.map(o=>[o.x,o.y,o.R,o.name,o.buildSites]),bossLairs.map(l=>[l.x,l.y])]);
  };
  const signatures=[];
  for(const seed of [1,8273,26,1]){
    await newSeed(seed);
    signatures.push(await p.evaluate(inspect,seed));
  }
  if(signatures[0]!==signatures[3]||new Set(signatures).size!==3)throw Error('replay');
  await run(()=>{
    for(const o of islands.filter(o=>o.pirateBase)){
      const count=o.campGuardSpots.length;
      scaleCampDefenses(o,1);
      const f=[.85,1,1.2][o.ring-1];
      check(o.beasts.filter(b=>!b.tower).length===count+2 &&
        o.beasts.every(b=>b.maxHp===Math.round((b.tower?72:50)*f)),'reserves');
      o.campEngaged=true;o.beasts[0].hp-=5;
    }
    save();check(JSON.parse(localStorage.getItem(SAVE_KEY)).mapVersion===2,'saved v2');
  });
  await p.reload();
  await run(()=>{
    for(const o of islands.filter(o=>o.pirateBase)){
      check(o.campEngaged && o.beasts[0].hp===o.beasts[0].maxHp-5,'wounds survive');
    }
  });
  for(const n of [16,17]){
    await p.evaluate(n=>{
      save();
      const d=JSON.parse(localStorage.getItem(SAVE_KEY));
      delete d.mapVersion;
      d.isl=Array.from({length:n},()=>({}));
      d.isl[n-1].stock={wood:23};d.isl[1].garrison=1;
      suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
    },n);
    await p.reload();
    const verifyLegacy=n=>{
      check(islands.length===n && islands.at(-1).stock.wood===23 && islands[1].garrison===1,'legacy assets');
      const signature=islands.map(o=>[o.x|0,o.y|0,o.R|0].join('/')).join();
      const expected=['7642/5981/310','9779/1027/524','6142/9028/406','2028/5025/725','12724/6520/537',
        '9473/8738/580','2049/8345/581','10694/2111/256','8096/10562/804','3478/7502/612',
        '10815/9830/256','13708/5666/365','8925/4236/537','6032/10843/485','4257/10302/256','3806/2541/384'];
      if(n===17){expected[7]='10694/2111/520';expected.push('12147/2956/256')}
      check(signature===expected.join(),'legacy coordinates and sizes');
      check(islands[6].boss && islands[4].guardian.id==='crab' && islands[13].guardian.id==='serpent' &&
        islands.map((o,i)=>o.pirateBase?i:null).filter(i=>i!==null).join()===(n===16?'7,10,14,15':'10,14,15,16'),'legacy roles');
      check(islands.every(o=>!o.ring && o.buildSites.length>=3 && islandBeastStats(o).dmg===beastGrowthStats().dmg &&
        (!o.pirateBase || o.beasts.every(b=>b.maxHp===(b.tower?34:24)))),'legacy progression');
      save();check(JSON.parse(localStorage.getItem(SAVE_KEY)).mapVersion===1,'stamp legacy');
    };
    await p.evaluate(verifyLegacy,n);
    await p.reload();await p.evaluate(verifyLegacy,n);
  }
  await run(()=>{if(!story.seen)closePrologue();tutorial.active=false;toggleUpPanel()});
  p.once('dialog',d=>d.accept());
  await Promise.all([p.waitForEvent('load'),width===390?p.locator('#btnReset').tap():p.locator('#btnReset').click()]);
  await run(()=>check(savedMap.version===2 && mapSeed!==1 && islands.length===16 && islands.every(o=>o.ring),'reset'));
};
