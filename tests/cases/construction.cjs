module.exports=async({run,dock,p,width,shot})=>{
  await dock();
  await run(()=>{
    const o=state.docked;
    o.beasts=[];o.boss=null;
    state.up.crew=10;
    for(const k in state.res)state.res[k]=1000;
    updateDockPanel(true);
    // 手动推进施工时钟，避免截图、慢机器或触屏点击改变测试相位。
    window.realBuildTick=updateConstruction;updateConstruction=()=>{};
  });
  const click=async selector=>{
    const button=p.locator('#dockPanel '+selector);
    if(width===390)await button.tap();else await button.click();
  };
  await click('[data-b=lumber]');
  await run(()=>{
    const b=state.docked.buildings[0],job=b.construction;
    check(job && job.worker && !job.worker.isCaptain,'borrow a real sailor');
    const {x,y}=job;
    realBuildTick(.45);
    check(!job.hits && Math.hypot(x-job.x,y-job.y)>1,'walk before swinging');
    realBuildTick(.82);
    check(job.hits===1 && !job.route.length && insideIsland(state.docked,job.x,job.y),'first hit');
  });
  await p.waitForTimeout(100);
  await shot('build-first-hit');
  await run(()=>{
    const b=state.docked.buildings[0];
    realBuildTick(.51);check(b.construction.hits===2,'second hit');
    realBuildTick(.32);
    check(!b.construction && !crew.some(c=>c.buildJob),'release builder');
  });
  await click('[data-up="0"]');
  await run(()=>{
    const b=state.docked.buildings[0];
    check(b.level===2 && b.construction?.age===0,'upgrade animation');
    realBuildTick(1.79);check(b.construction.hits===2,'two upgrade hits');
    realBuildTick(.3);
    check(!constructionJobs.size && !b.construction,'finished upgrade');
    updateConstruction=realBuildTick;
    syncMainCrewRoster();
    const o=state.docked,c=crew.at(-1),{x,y}=c;
    leaveGarrison();updateGWorkers(o,.05);
    const g=o.garrisonCrew[0];
    check(g.post===b && !g.working && Math.hypot(g.x-x,g.y-y)<=1.31,'start at sailor');
    const wood=state.res.wood;
    updateBuildings(10);check(state.res.wood===wood,'no output in transit');
    for(let i=0;i<1400&&!g.working;i++){
      const {x,y}=g;
      updateGWorkers(o,.05);
      check(Math.hypot(g.x-x,g.y-y)<=1.301 && insideIsland(o,g.x,g.y),'walk on land');
    }
    check(atProductionPost(g),'start production after arrival');
    weather='sunny';updateBuildings(4.01);
    check(state.res.wood===wood+2,'level two yield');
  });
};
