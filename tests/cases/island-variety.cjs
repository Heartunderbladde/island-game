module.exports=async({run,p})=>{
  const verifyStart=()=> {
    const t=startingIsland.shape;
    check(t.land.every((v,k)=>v||t.sea[k]),'no inland water');
    const area=t.main.reduce((a,v)=>a+v,0);
    check(t.shore.length**2/area<22 && area/t.radius**2>1.15,'compact coast without deep bays');
    check(t.startScore===Math.min(...ISLAND_ART.shapes.map(s=>s.startScore)),'simplest camp island');
    check(Object.values(startingIsland.max).filter(v=>v>0).length===5,'full starting resources');
    for(const q of [startingIsland.jetty.landing,startingIsland.campPos])
      check(t.main[islandPixel(startingIsland,q.x,q.y)],'safe landing and camp');
  };
  await run(verifyStart);
  await run(()=>{
    const seed=mapSeed,random=Math.random;
    const verify=arr=>{
      const natural=arr.filter(o=>o.shape);
      check(arr.length===16 && natural.length===12 && arr.filter(o=>o.fortScale).length===4,'island count');
      check(new Set(natural.map(o=>o.shape)).size===8,'all shapes');
      const distance=o=>Math.hypot(o.x-WORLD_W/2,o.y-WORLD_H/2);
      const first=arr.reduce((a,b)=>distance(a)<distance(b)?a:b);
      check(first.shape===startingIsland.shape && Object.values(first.max).every(v=>v>0),'nearest start');
      for(const [i,o] of natural.entries()){
        const t=o.shape;
        check(t!==natural[i-1]?.shape && Math.abs(o.R-t.radius*o.islandScale)<.01,'scale and variety');
        check(!o.guardian || t.slots.cave,'guardian template');
        if(!o.scenery) layoutNaturalIsland(o,['lumber','quarry','distillery','ranch']);
        const fires=o.scenery.filter(q=>q.role==='camp');
        check(fires.length===1 && fires[0].id==='landmark_campfire_camp' &&
          fires[0].x===o.firePos.x && fires[0].y===o.firePos.y,'one campfire');
        check(o.scenery.every(q=>['camp','dock','guardian','cave','node','trees','rocks','foliage','shore'].includes(q.role)),'no decorative landmarks');
        const biome=ISLAND_ART.scatter[t.biome];
        for(const [role,key] of [['rocks','rock_count'],['foliage','foliage_count'],['shore','shore_count']]){
          check(o.scenery.filter(q=>q.role===role).length<=Math.round(biome[key]*Math.min(.85,.32+o.R/850)/2),'sparse '+role);
        }
        check(campfireSeats(o).filter(p=>Math.hypot(p.x-o.firePos.x,p.y-o.firePos.y)<34).length===10,'first ring '+t.id);
        const {raw,edge,landing}=o.jetty;
        check(insideIsland(o,landing.x,landing.y) && Math.hypot(edge.x-raw.x,edge.y-raw.y)<24*o.islandScale,'dock anchor '+t.id);
        const sp=islandShorePoint(o,o.x,o.y,10);
        check(!maskContact(o,sp.x,sp.y,10) && Math.hypot(sp.x-edge.x,sp.y-edge.y)<26,'berth');
        for(const k of Object.keys(o.max)){
          const base=Math.max(3,Math.min(8,Math.round(o.R/120)));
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
    }finally{mapSeed=seed;Math.random=random}
    for(const o of islands.filter(o=>o.shape)){
      const p=o.jetty.landing;
      check(!pointBoatClear(p.x,p.y,10),'navigation');
      Object.assign(boat,islandShorePoint(o,o.x,o.y,16));
      findNear();
      check(nearIsl===o,'near jetty');
      toggleDock();
      check(state.docked===o && crewLanding(o).x===p.x && crewLanding(o).y===p.y &&
        crew.every(c=>insideIsland(o,c.x,c.y)),'actual landing');
      undock();
    }
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY)),old=d.isl[islands.indexOf(startingIsland)];
    old.buildings=[{type:'lumber',level:3,pos:{x:1,y:1}}];
    old.garrison=1;old.dock=true;old.dockPos={x:0,y:0};old.caveExplored=true;
    old.sites.forEach(s=>s.x=s.y=1);
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await run(verifyStart);
  await run(()=>{
    const o=startingIsland,b=o.buildings[0];
    check(b.level===3 && o.garrison===1 && o.caveExplored && o.buildSites.some(s=>slotBuilding(o,s)===b),'migrated binding');
    check([...o.buildSites,o.dockPos,b.pos].every(q=>insideIsland(o,q.x,q.y)),'migrated coordinates');
  });
};
