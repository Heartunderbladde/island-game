module.exports=async({run,p})=>{
  const verifyStart=()=> {
    const t=startingIsland.shape;
    check(!startingIsland.cave && !startingIsland.cavePos && !startingIsland.guardian &&
      !startingIsland.caveExplored && startingIsland.caveCd===0 &&
      !startingIsland.scenery.some(q=>q.role==='cave'||q.role==='guardian'),'no starting cave or progress');
    check(t.land.every((v,k)=>v||t.sea[k]),'no inland water');
    const area=t.main.reduce((a,v)=>a+v,0);
    check(t.shore.length**2/area<22 && area/t.radius**2>1.15,'compact coast without deep bays');
    check(t.startScore===Math.min(...ISLAND_ART.shapes.map(s=>s.startScore)),'simplest camp island');
    check(Object.values(startingIsland.max).filter(v=>v>0).length===5,'full starting resources');
    for(const q of [startingIsland.jetty.landing,startingIsland.campPos,startingIsland.firePos])
      check(t.main[islandPixel(startingIsland,q.x,q.y)],'safe landing and camp');
  };
  await run(verifyStart);
  await run(()=>{
    const seed=mapSeed,random=Math.random;
    // 放大前种子 1 的实测外接半径，保留原索引以独立验证尺寸和要塞。
    const radii=[198.965,336.424,260.676,464.826,344.285,371.797,372.867,256,
      515.945,392.906,256,234.017,344.581,311.237,256,384];
    const verify=(arr,count=16)=>{
      const natural=arr.filter(o=>o.shape);
      check(arr.length===count && natural.length===count-4 && arr.filter(o=>o.fortScale).length===4,'island count');
      for(const [i,o] of arr.entries()){
        check(arr.slice(0,i).every(q=>Math.hypot(q.x-o.x,q.y-o.y)>q.R+o.R),'separate islands');
        if(o.shape){
          check(!maskContact(o,WORLD_W/2,WORLD_H/2,20),'spawn clearance');
          check(!maskContact(o,WORLD_W/2,WORLD_H/2,48),'48 units of open water at spawn');
          check(!maskPlayerBerth(o,WORLD_W/2,WORLD_H/2,26),'start outside docking range');
          check(Math.abs(o.R/o.baseRadius-1.3*1.2)<1e-6,'natural islands grow another 20%');
        }
        if(o.ring || mapSeed!==1 || count!==16) continue;
        if(!o.shape){
          check(o.R===radii[i] && o.fortScale===radii[i]/512,'original fortress');
          continue;
        }
        // 以上一版的实际半径为基线，采样同一 mask，比较可走面积与横纵跨度。
        const previous=radii[i]*1.3;
        const measure=island=>{
          const s=previous/90;
          let area=0,left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
          for(let y=-120;y<=120;y++)for(let x=-120;x<=120;x++){
            if(!island.shape.main[islandPixel(island,island.x+x*s,island.y+y*s)])continue;
            area++;left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
          }
          return [right-left,bottom-top,area];
        };
        const old=measure({...o,islandScale:previous/o.shape.radius}),now=measure(o);
        check(now.every((n,j)=>Math.abs(n/old[j]-(j===2?1.44:1.2))<.04),'mask dimensions and area');
        check(Math.abs(o.baseRadius-radii[i])<.001,'original resource radius');
      }
      check(new Set(natural.map(o=>o.shape)).size===8,'all shapes');
      const distance=o=>Math.hypot(o.x-WORLD_W/2,o.y-WORLD_H/2);
      const first=arr.reduce((a,b)=>distance(a)<distance(b)?a:b);
      check(first.shape===startingIsland.shape && Object.values(first.max).every(v=>v>0),'nearest start');
      check(!first.cave && !first.guardian && first.cavePos===null && !first.caveExplored && first.caveCd===0,'safe start');
      check(natural.filter(o=>o.guardian).length===2,'both guardians away from start');
      for(const [i,o] of natural.entries()){
        const t=o.shape;
        check(t!==natural[i-1]?.shape && Math.abs(o.R-t.radius*o.islandScale)<.01,'scale and variety');
        check(!o.guardian || t.slots.cave,'guardian template');
        if(!o.scenery) layoutNaturalIsland(o,['lumber','quarry','distillery','ranch']);
        if(o.guardian){
          const entrances=o.scenery.filter(q=>q.role==='guardian'||q.role==='cave');
          check(o.cave && entrances.length===2 && entrances.every(q=>t.main[islandPixel(o,q.x,q.y)] &&
            Math.hypot(q.x-o.jetty.landing.x,q.y-o.jetty.landing.y)>=q.r+21),'two reachable entrances');
        }
        check(maskBankDirection(o,o.portSite) && o.buildSites.filter(s=>s.type==='ranch')
          .every(s=>fishingDirection(o,s)),'dock and fishing bank '+t.id);
        const fires=o.scenery.filter(q=>q.role==='camp');
        check(fires.length===1 && fires[0].id==='landmark_campfire_camp' &&
          fires[0].x===o.firePos.x && fires[0].y===o.firePos.y,'one campfire');
        check(o.scenery.every(q=>['camp','dock','guardian','cave','node','trees','rocks','foliage','shore'].includes(q.role)),'no decorative landmarks');
        const biome=ISLAND_ART.scatter[t.biome];
        for(const [role,key] of [['rocks','rock_count'],['foliage','foliage_count'],['shore','shore_count']]){
          check(o.scenery.filter(q=>q.role===role).length<=Math.round(biome[key]*Math.min(.85,.32+o.baseRadius/850)/2),'sparse '+role);
        }
        check(campfireSeats(o).filter(p=>Math.hypot(p.x-o.firePos.x,p.y-o.firePos.y)<34).length===10,'first ring '+t.id);
        const {raw,edge,landing}=o.jetty;
        check(insideIsland(o,landing.x,landing.y) && Math.hypot(edge.x-raw.x,edge.y-raw.y)<24*o.islandScale,'dock anchor '+t.id);
        const sp=islandShorePoint(o,o.x,o.y,10);
        check(!maskContact(o,sp.x,sp.y,10) && Math.hypot(sp.x-edge.x,sp.y-edge.y)<26,'berth');
        for(let j=0;j<8;j++){
          const dx=Math.cos(j*Math.PI/4),dy=Math.sin(j*Math.PI/4);
          let d=Infinity,point;
          for(const k of t.shore){
            const q=islandCellPoint(o,k),dist=-dx*q.x-dy*q.y;
            if(dist<d){d=dist;point=q}
          }
          const x=point.x+dx*18,y=point.y+dy*18;
          if(maskContact(o,x,y,10)) continue;
          const berth=maskPlayerBerth(o,x,y,26);
          check(berth && !maskContact(o,berth.x,berth.y,10) && t.main[islandPixel(o,berth.cx,berth.cy)],'outer '+t.id+' '+j+' '+o.islandScale);
        }
        for(const k of Object.keys(o.max)){
          const base=Math.max(3,Math.min(8,Math.round(o.baseRadius/120)));
          check(o.nodes.filter(n=>n.kind===k).length===(o.max[k]?base+Number(k==='wood'):0),'node count '+k);
        }
        for(const q of [...o.scenery,...o.buildSites,...o.beasts,o.portSite]){
          check(t.main[islandPixel(o,q.x,q.y)],'in main component '+t.id+' '+q.role);
        }
        for(const [j,q] of o.scenery.entries()){
          check(!j || q.y>=o.scenery[j-1].y,'depth order');
          if(q.role==='dock') continue;
          check(o.buildSites.every(s=>Math.hypot(s.x-q.x,s.y-q.y)>q.r+7),'site clearance');
          check(o.scenery.slice(0,j).every(r=>r.role==='dock'||Math.hypot(r.x-q.x,r.y-q.y)>=r.r+q.r-.01),'prop clearance '+t.id+' '+q.role);
        }
        check(o.trees.length && o.trees.every(tr=>insideIsland(o,o.x+tr.dx,o.y+tr.dy)),'wood trees');
        const k=t.cells[0],point=islandCellPoint(o,k);
        check(maskContact(o,point.x,point.y,10),'land blocks ship');
        pushOffMask(o,point,10);
        check(!maskContact(o,point.x,point.y,10),'pushed to sea');
      }
      return natural.map(o=>o.shape.id).join();
    };
    try{
      verify(islands);
      const signatures=[];
      for(mapSeed of [1,8273,1]){
        Math.random=seededRandom(mapSeed);
        signatures.push(verify(makeIslands()));
      }
      check(signatures[0]===signatures[2] && signatures[1]!==signatures[0],'seed');
      Math.random=seededRandom(mapSeed);
      verify(makeIslands(17),17);
      // 此种子包含放大后第三圈岸格超过 13 的大岛，同时覆盖斜向停泊。
      mapSeed=26;Math.random=seededRandom(mapSeed);
      verify(makeIslands());
    }finally{mapSeed=seed;Math.random=random}
    for(const o of islands.filter(o=>o.shape)){
      const p=o.jetty.landing;
      check(!pointBoatClear(p.x,p.y,10),'navigation');
      Object.assign(boat,islandShorePoint(o,o.x,o.y,16));
      findNear();
      check(nearIsl===o,'near jetty');
      toggleDock();
      if(o===startingIsland){
        chooseCaveParty(o);
        check(!$('worldCave')?.getClientRects().length && !$('partyDialog').open,'no exploration entry');
      }
      check(state.docked===o && crewLanding(o).x===p.x && crewLanding(o).y===p.y &&
        crew.every(c=>insideIsland(o,c.x,c.y)),'actual landing');
      undock();
    }
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY)),old=d.isl[islands.indexOf(startingIsland)];
    old.buildings=[{type:'lumber',level:3,pos:{x:1,y:1}}];
    old.garrison=1;old.dock=true;old.dockPos={x:0,y:0};old.caveExplored=true;
    old.cave=true;old.cavePos={x:1,y:1};old.caveCd=120;
    // 用同一地图种子的旧版索引构造无版本 17 岛档，不能向 v2 人为追加一岛。
    delete d.mapVersion;
    let legacy;
    try{Math.random=seededRandom(mapSeed);legacy=makeIslands(17)}finally{Math.random=random}
    d.isl=legacy.map(o=>({}));
    d.isl[0]=old;
    const other=legacy.findIndex(o=>o.shape && o.cave);
    check(other>=0,'ordinary cave survives');
    d.isl[other].caveCd=90;
    old.sites.forEach(s=>s.x=s.y=1);
    Object.assign(d.isl[16],{stock:{wood:27},caveExplored:true});
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await run(verifyStart);
  await run(()=>{
    const o=startingIsland,b=o.buildings[0];
    check(b.level===3 && o.garrison===1 && !o.caveExplored && o.buildSites.some(s=>slotBuilding(o,s)===b),'migrated binding');
    check(islands.some(i=>i!==o && i.cave && i.cavePos && i.caveCd>0),'other cave cooldown restored');
    check([...o.buildSites,o.dockPos,b.pos].every(q=>insideIsland(o,q.x,q.y)),'migrated coordinates');
    check(islands.length===17 && islands[16].stock.wood===27 && islands[16].caveExplored,'legacy seventeenth island');
  });
};
