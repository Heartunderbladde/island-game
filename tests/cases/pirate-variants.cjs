module.exports=async({p,run})=>{
  await p.evaluate(()=>Promise.all(Object.values(FORT_ASSETS).map(a=>a.img.decode())));
  const order=await run(()=>{
    const forts=islands.filter(o=>o.pirateBase);
    const distinct=get=>new Set(forts.map(o=>JSON.stringify(get(o)))).size===4;
    check(forts.length===4 && distinct(o=>o.fort.id) && distinct(o=>o.fort.terrain),'four silhouettes');
    check(distinct(o=>o.fort.guards) && distinct(o=>o.fort.reserves) &&
      distinct(o=>o.fort.placements.filter(p=>p.id==='watchtower_beacon')) &&
      distinct(o=>o.fort.layers.water_entity),'theme-specific positions');
    const backgrounds=new Set();
    const random=Math.random;
    try{
      Math.random=()=>{throw Error('theme assignment consumed map RNG')};
      check(shuffledForts().map(f=>f.id).join()===shuffledForts().map(f=>f.id).join(),'independent deterministic assignment');
    }finally{Math.random=random}
    for(const o of forts){
      check(o.name.includes(o.fort.title) && !o.nodes.length && !o.trees.length,'fort rules');
      const towers=o.beasts.filter(b=>b.tower);
      check(towers.map(b=>b.tower).join()==='beacon_west,beacon_east','tower keys');
      check(o.campBuildings.map(b=>b.type).join()==='still,forge,depot','facility slots');
      const sp=islandShorePoint(o,o.x+o.R+60,o.y,14);
      Object.assign(boat,{x:sp.x,y:sp.y});
      findNear();check(nearIsl===o,'reachable dock '+o.fort.id);
      toggleDock();
      const landing=crewLanding(o);
      check(insideIsland(o,landing.x,landing.y) && insideIsland(o,captainUnit().x,captainUnit().y),'landing');
      for(const q of [o.campCenter,...o.campBuildings,...o.beasts,...o.treasure,
        ...[...o.fort.rewards,...o.fort.reserves].map(p=>fortTilePoint(o,p))]){
        check(insideIsland(o,q.x,q.y) && fortLandRoute(o,landing,q.x,q.y),'reachable '+o.fort.id);
      }
      check(o.treasure.length===6,'treasure sites');
      for(let i=0;i<3;i++){
        const t=(i+.1)/FORT_ASSETS.tile_water_deep.fps,frame=fortBackground(o,t);
        check(fortBackground(o,t)===frame && !backgrounds.has(frame),'isolated cached layer');
        backgrounds.add(frame);
      }
      const q=spawnCrate(sp.x,sp.y,0);
      check(castLasso() && activeLasso.box===q,'lasso available at berth');
      updateCrates(2);
      check(!crates.includes(q) && !activeLasso,'lasso paid');
      undock();
    }
    const [a,b,c,d]=forts;
    scaleCampDefenses(a,.8);
    a.campEngaged=true;
    a.beasts.find(g=>!g.tower).hp=7;
    a.beasts.find(g=>g.tower==='beacon_west').hp=8;
    a.beasts.find(g=>g.tower==='beacon_east').hp=0;
    b.campBuildings[0].hp=0;b.campBuildings[0].ruined=true;
    b.campBuildings[2].stock=14;b.campBuildings[2].hp=12;
    c.beasts=[];c.campChestDone=true;
    check(takeCampForge(c),'capture');
    d.treasure[0].left--;
    d.treasure[0].loot.wood--;d.res.wood--;
    save();
    return {ids:forts.map(o=>o.fort.id),left:d.treasure[0].left};
  });
  await p.reload();
  await p.evaluate(({ids,left})=>{
    const forts=islands.filter(o=>o.pirateBase);
    const [a,b,c,d]=forts;
    check(forts.every((o,i)=>o.fort.id===ids[i]),'stable theme order');
    check(a.campRank===.8 && a.beasts[0].hp===7 && a.beasts.filter(g=>g.tower).length===1 &&
      a.beasts.find(g=>g.tower==='beacon_west').hp===8,'guard and tower hp');
    check(b.campBuildings[0].ruined && b.campBuildings[2].hp===12 && b.campBuildings[2].stock===14,'facilities');
    check(c.capturedForge && !c.beasts.length && c.campChestDone && !checkStrongholdClear(c),'captured');
    check(d.treasure[0].left===left,'per chest balance');
    const data=JSON.parse(localStorage.getItem(SAVE_KEY));
    for(const o of forts){
      const r=data.isl[islands.indexOf(o)];
      delete r.campLoot;
      r.dock=true;r.dockPos={x:0,y:0};
      r.buildings=[{type:'house',level:2,pos:{x:0,y:0}}];
    }
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  },order);
  await p.reload();
  await p.evaluate(ids=>{
    for(const [i,o] of islands.filter(o=>o.pirateBase).entries()){
      check(o.fort.id===ids[i] && o.buildings[0].level===2,'legacy role');
      check([o.dockPos,o.buildings[0].pos,...o.treasure].every(q=>insideIsland(o,q.x,q.y)),'legacy relocation');
      check(o.treasure.reduce((n,q)=>n+q.left,0)===Object.values(o.res).reduce((a,b)=>a+b,0),'legacy balance');
    }
  },order.ids);
  // 早期地图在原 16 座岛前插入起始岛。用该生成顺序构造无主题字段的旧档，
  // 确认四座要塞的血量和第 17 座的库存都留在原索引。
  const indices=await run(()=>{
    const data=JSON.parse(localStorage.getItem(SAVE_KEY)),random=Math.random;
    let legacy;
    try{Math.random=seededRandom(mapSeed);legacy=makeIslands(17)}
    finally{Math.random=random}
    const indices=[];
    data.isl=legacy.map((o,i)=>{
      const r={res:o.res,stock:{wood:i+1}};
      if(o.pirateBase){
        indices.push(i);
        r.campB=[[18,0,3],[28,0,4],[22,0,7]];
        r.campG=[9,6];
        r.campDefense={rank:0,engaged:true,towers:{beacon_west:11,beacon_east:0}};
      }
      return r;
    });
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));
    return indices;
  });
  await p.reload();
  await p.evaluate(indices=>{
    check(islands.length===17 && islands[16].stock.wood===17,'legacy last island retained');
    check(indices.length===4 && indices.every(i=>{
      const o=islands[i];
      return o.pirateBase && o.campBuildings[1].hp===28 && o.beasts.map(b=>b.hp).join()==='9,6,11' &&
        o.beasts[2].tower==='beacon_west' && !o.nodes.length;
    }),'legacy index and defense');
  },indices);
};
