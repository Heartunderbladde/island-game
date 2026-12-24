// Browser regression case: maintenance.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { run, dock } = ctx;
  await dock();
  await run(()=>{
    const o=state.docked;
    o.beasts=[];o.boss=null;
    for(const k in o.res) o.res[k]=0;
    for(const k in state.res) state.res[k]=900;
    state.up.crew=15;
    check(build(o,"house") && build(o,"lumber"),"build repair targets");
    const [home,mill]=o.buildings;
    const step=()=>updateGarrison(.05);
    const until=(fn,why)=>{
      for(let i=0;i<1800 && !fn();i++) step();
      check(fn(),why);
    };
    const job=()=>garrisonSummary(o).job;
    damageBuilding(o,home,80);
    Object.assign(state.res,{wood:2,stone:2,fiber:1});
    o.stock.wood=3;
    o.garrison=2;step();updateDockPanel(true);
    check(!job() && $("dockPanel").textContent.includes("还缺纤维 1"),"report missing material");
    state.res.fiber++;
    until(()=>job()?.phase==="carry","fetch at camp");
    check(o.garrisonCrew.filter(g=>g.repair).length===1 && o.garrisonCrew[1].repair && atProductionPost(o.garrisonCrew[0]),"spare sentry repairs");
    check(state.res.wood===2 && o.stock.wood===3 && home.hp===80,"no early charges");
    until(()=>job()?.phase==="fix","transport materials");
    check(Math.hypot(o.garrisonCrew[1].x-home.pos.x,o.garrisonCrew[1].y-home.pos.y)<23,"onsite work");
    state.res.fiber=0;
    until(()=>!job(),"resources spent elsewhere");
    check(o.stock.wood+state.res.wood===5 && state.res.stone===2 && home.hp===80,"all or nothing");
    state.res.fiber=2;state.docked=null;
    until(()=>home.hp===home.maxHp,"retry after resupply while away");
    check(!state.res.wood&&!o.stock.wood&&!state.res.stone&&!state.res.fiber,"split stock / hull charge once");
    o.garrison=1;step();
    Object.assign(state.res,{wood:100,stone:100,fiber:100});
    damageBuilding(o,mill,1);
    until(()=>job()?.phase==="fix","production worker steps in");
    check(!availableGarrisonWorkers(o).length,"single worker leaves post");
    const raid={x:o.campPos.x,y:o.campPos.y,isRaider:true,hp:500};
    o.beasts=[raid];step();
    check(!job() && o.garrisonCrew[0].target===raid && state.res.wood===100,"raid cancels repair without loss");
    raid.hp=0;
    until(()=>mill.hp===mill.maxHp && atProductionPost(o.garrisonCrew[0]),"repair then resume work");
    check(state.res.wood===99 && state.res.stone===99,"one point damage");
    damageBuilding(o,home,160);
    until(()=>!!job(),"ruin job");
    check(repairBuilding(o,home),"manual repair while fetching");
    step();check(!job() && state.res.wood===90,"manual charge once");
    mill.level=2;ensureBuildingState(mill);
    damageBuilding(o,mill,500);
    damageBuilding(o,home,1);
    until(()=>job()?.phase==="carry","ruin first");
    check(job().building===mill,"lowest durability first");
    o.garrison=0;step();
    check(mill.ruined && !job() && state.res.wood===90,"cancel on withdrawal");
    o.garrison=2;
    until(()=>!mill.ruined && home.hp===home.maxHp,"queue repairs");
    check(mill.level===2 && mill.hp===240 && state.res.wood===44 && state.res.stone===72 &&
      state.res.fiber===95,"leveled ruin and light damage costs");
    const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
    check(saved.isl[islands.indexOf(o)].buildings[1].hp===240 && saved.res.wood===44,"repairs saved");
  });
};
