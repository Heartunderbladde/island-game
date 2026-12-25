// Browser regression case: production.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, dock } = ctx;
  await dock();
  await run(() => {
    const o=state.docked;
    check(BUILDINGS.ranch.name==="捕鱼场" && BUILDINGS.ranch.interval===10 &&
      BUILDINGS.ranch.res==="food" && BUILDINGS.ranch.unlock===5,"fishery balance");
    for(const island of islands){
      check(island.buildSites.map(s=>s.type).join()===desiredSiteTypes(island).join(),"site mix");
      for(const s of island.buildSites.filter(s=>s.type==="ranch")){
        const dir=fishingDirection(island,s);
        check(dir && insideIsland(island,s.x,s.y) &&
          !insideIsland(island,s.x+dir.x*NET_CAST_DISTANCE,s.y+dir.y*NET_CAST_DISTANCE),"water reach");
      }
    }
    o.beasts=[];
    weather="sunny";weatherT=999;
    state.up.crew=30;
    state.tech.researched.fieldKitchen=state.tech.researched.rainCapture=true;
    for (const k in state.res) state.res[k]=3000;
    const types=["ranch","lumber","quarry","distillery","fiberworks","kitchen","collector"];
    for(const type of types) check(build(o,type),"build "+type);
    updateConstruction(2.1);
    o.garrison=types.length;
    syncGarrisonRoster();
    updateGWorkers(o,0.05);
    const people=o.garrisonCrew;
    check(people.some(w=>!w.working),'walk before work');
    for(let j=0;j<1600&&!people.every(atProductionPost);j++)updateGWorkers(o,.05);
    check(people.every(w=>atProductionPost(w)&&insideIsland(o,w.x,w.y)) &&
      new Set(people.map(w=>w.post)).size===types.length,"distinct staffed posts");
    for(const w of people){
      cam.x=w.x-180;cam.y=w.y-115;
      for(const t of [0.2,0.6,1.2,2.1,2.6]) drawGWorker(w,t);
    }
    const food=o.stock.food, foodRes=state.res.food, woodRes=state.res.wood;
    const waterRes=state.res.water, fiberRes=state.res.fiber;
    for(const type of ['distillery','collector']){
      check(BUILDINGS[type].interval===7 && buildingRecipeLine(type,1).includes('7.0s') &&
        buildingRecipeLine(type,2).includes('3.5s'),'water cycle '+type);
    }
    updateBuildings(6.99);
    check(state.res.water===waterRes && state.res.fiber===fiberRes,'no early water');
    updateBuildings(.01);
    check(o.stock.food===food,"kitchen does not output into island stock");
    check(state.res.food===foodRes+6 && state.res.wood===woodRes-2,"both recipes use wood at seven seconds");
    check(state.res.water===waterRes+8 && state.res.fiber===fiberRes-1,"two water producers at seven seconds");
    updateBuildings(3.001);
    check(o.stock.food===food && state.res.food===foodRes+8,"fishery food at ten seconds");
    check(state.res.water===waterRes+8 && state.res.fiber===fiberRes+1,"fiberworks at eight seconds, no extra water");
    const original=people[0].post;
    people[0].st="fight"; updateGWorkers(o,0.05);
    check(!people[0].post && !atProductionPost(people[0]),"stop during combat");
    people[0].st="work"; updateGWorkers(o,0.05);
    check(people[0].post===original,"resume work");
    people.length=1;o.garrison=1;people[0].t=0;
    updateGWorkers(o,0.05);
    check(people[0].post!==original && !people[0].working,"rotate with limited staff");
    for(let i=0;i<1200&&!people[0].working;i++) updateGWorkers(o,0.05);
    check(atProductionPost(people[0]),"walk to next post");
    const old=people[0].post;
    old.hp=0;old.ruined=true;updateGWorkers(o,0.05);
    check(people[0].post!==old,"leave ruins");
    o.garrison=0;syncGarrisonRoster();const before=o.stock.food;updateBuildings(50);
    check(!people.length && before===o.stock.food,"withdrawal stops production");
    // Recreate two inland farms on one island, including a damaged building and a ruin.
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    const record=d.isl[islands.indexOf(o)];
    const a=record.sites.find(s=>s.type==="ranch"), b=record.sites.find(s=>s.type==="quarry");
    Object.assign(a,fixedCampPoint(o));
    b.type="ranch";
    record.buildings=[{type:"ranch",pos:{x:b.x,y:b.y},level:3,hp:97},
      {type:"ranch",pos:{x:a.x,y:a.y},level:2,hp:0,ruined:true}];
    d.goal="upgrade:ranch:3";d.res.wood=1;d.up.crew=5;
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  const coords=await run(() => {
    const o=startingIsland, [first,second]=o.buildings;
    check(first.level===3 && first.hp===97 && second.ruined && second.level===2,"old levels and durability");
    check(goalInfo(goal)?.name.includes("捕鱼场"),"old goal migrated");
    check(slotTypeCounts(o).free.ranch===0 && o.buildings.every(b=>fishingDirection(o,b.pos)) &&
      Math.hypot(first.pos.x-second.pos.x,first.pos.y-second.pos.y)>30,"two shoreline slots");
    save();
    return JSON.stringify(o.buildings.map(b=>b.pos));
  });
  await p.reload();
  const saved=await run(()=>JSON.stringify(startingIsland.buildings.map(b=>b.pos)));
  if(coords!==saved) throw Error("fisheries moved after reload");
};
