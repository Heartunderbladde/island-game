// Browser regression case: patrol.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { run, dock } = ctx;
  await dock();
  await ctx.p.keyboard.press('h');
  await run(()=>{
    const o=state.docked;
    o.beasts=[];o.boss=null;o.deferredBeasts=[];
    state.up.crew=28;
    for(const k in state.res) state.res[k]=2000;
    for(const type of ["ranch","lumber","quarry","distillery","house","laboratory"])
      check(build(o,type),"build "+type);
    updateConstruction(2.1);o.garrison=5;updateGarrison(.05);
    for(let i=0;i<1600&&o.garrisonCrew.filter(atProductionPost).length<4;i++)updateGarrison(.05);
    const count=()=>o.garrisonCrew.filter(g=>g.patrol).length;
    check(count()===1 && o.garrisonCrew.filter(atProductionPost).length===4,"4 posts + 1 guard");
    leaveGarrison();updateGarrison(.05);
    const guards=o.garrisonCrew.filter(g=>g.patrol);
    check(guards.length===2 && availableGarrisonWorkers(o).length===4,"4 posts + 2 guards");
    updateDockPanel(true);
    $("dockPanel").querySelector('[data-card-info="garrison"]').click();
    check($("cardInfoBody").textContent.includes("生产 4 · 巡逻 2") &&
      islandIntelInfo(o,0).dutyText.includes("巡逻 2") &&
      crewAssignments().filter(v=>v.includes("巡逻")).length===2,"duty labels");
    $("cardInfo").close();
    const coords=guards.map(g=>[g.x,g.y]);
    for(let i=0;i<45;i++) updateGarrison(.05);
    check(guards.every((g,i)=>Math.hypot(g.x-coords[i][0],g.y-coords[i][1])>10 && !g.post),"moving patrol");
    check(build(o,"fiberworks"),"new post");updateGarrison(.05);
    check(count()===1 && availableGarrisonWorkers(o).length===5,"new post takes guard");
    withdrawGarrison();updateGarrison(.05);
    check(!count(),"withdraw spare guard");
    // Leave a single sentry on an island without production or a docked ship.
    state.docked=null;o.buildings=[];o.garrison=1;updateGarrison(.05);
    const g=o.garrisonCrew[0];
    const far=o.buildSites.reduce((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)>Math.hypot(b.x-g.x,b.y-g.y)?a:b);
    check(g.patrol && Math.hypot(far.x-g.x,far.y-g.y)>100,"beyond local defense range");
    const enemy=()=>({x:far.x,y:far.y,tx:far.x,ty:far.y,hp:1,maxHp:beastGrowthStats().hp,
      wt:200,cool:0,atkT:50,raidSpeed:16});
    const beast=enemy();
    o.beasts=[beast];updateGarrison(.05);
    check(g.target===beast && g.st==="fight","hunt distant beast");
    const pirate={...enemy(),isRaider:true};
    o.beasts.push(pirate);updateGarrison(.05);
    check(g.target===pirate,"interrupt hunt for landing party");
    for(let i=0;i<1200 && (beast.hp>0||pirate.hp>0);i++){updateBeasts(.05);updateGarrison(.05)}
    check(beast.hp<=0 && pirate.hp<=0 && beast.respawnT>0,"patrol kills both off ship");
    for(let i=0;i<80;i++) updateGarrison(.05);
    check(garrisonDuty(g)==="巡逻","back on patrol");
    const camp={...enemy(),isCampPirate:true};
    o.beasts=[camp];updateGarrison(.05);
    check(g.target===camp || camp.hp<=0,"engage camp pirates");
    for(const island of islands){
      const start=island.campPos || fixedCampPoint(island);
      const sentry={x:start.x,y:start.y,patrolAngle:0};
      let walked=0;
      for(let i=0;i<1000;i++){
        const {x,y}=sentry;
        patrolIsland(island,sentry,.05);
        const distance=Math.hypot(x-sentry.x,y-sentry.y);
        check(distance<=1.301 && insideIsland(island,sentry.x,sentry.y),"patrol on land "+island.name);
        walked+=distance;
      }
      check(walked>500,"patrol keeps moving "+island.name);
    }
  });
};
