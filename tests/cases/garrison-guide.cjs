module.exports = async ({p, run, dock, shot, width}) => {
  await dock();
  // 停靠面板会随生产刷新，交由 locator 在滚动和触碰时重新定位按钮。
  const press=selector=>width===390 ? p.locator(selector).tap() : p.locator(selector).click();
  await run(()=>{
    const o=state.docked;
    o.beasts=[]; o.boss=null;
    updateBeasts=()=>{}; // Keep respawns from turning the workers into combatants.
    for(const k in state.res)state.res[k]=500;
    check(build(o,'house'),'build housing');
    updateConstruction(2.1);
    for(let i=0;i<100 && crewCount()<5;i++)updatePopulation(1);
    check(crewCount()===5 && tutorial.active,'five before tutorial ends '+crewCount());
    updateGarrisonGuide(.01);
    check(!$('garrisonGuidePanel').offsetWidth,'wait for tutorial');
    finishTutorial(true);
    closeCaptainNameModal(false);
    syncMainCrewRoster();
    updateDockPanel();
    updateGarrisonGuide(.01);
    check($('garrisonGuidePanel').innerText.includes('捕鱼场'),'build prompt');
    if(mobileMode)check($('garrisonGuidePanel').getBoundingClientRect().bottom<=$('dockPanel').getBoundingClientRect().top,'no overlap');
    window.checkView=patrol=>{
      const v=garrisonView,w=v?.person,b=v?.post?.pos || w;
      check(v && o.garrisonCrew.includes(w) && (patrol ? w.patrol && !v.post : atProductionPost(w) && w.post===v.post),'real target');
      check(Math.abs(cam.x+viewW()/2-(w.x+b.x)/2)<=1 && Math.abs(cam.y+viewH()/2-(w.y+b.y)/2)<=1,'camera center');
      check($('garrisonGuidePanel').innerText.includes(patrol?'船员正在巡逻守卫':'船员们正在生产'),'view caption');
      check(getComputedStyle($('dockPanel')).visibility==='hidden' && !observation,'unobstructed');
    };
    window.walkToWork=()=>{
      for(let i=0;i<1600 && !o.garrisonCrew.every(atProductionPost);i++)updateGWorkers(o,.05);
    };
  });
  await shot('garrison-build');
  await press('[data-b=ranch]');
  await run(()=>{updateConstruction(2.1);updateDockPanel();check(state.docked.buildings.some(b=>b.type==='ranch' && isProductionPost(b)),'fishery')});
  await press('[data-b=distillery]');
  await run(()=>{updateConstruction(2.1);updateDockPanel();check(state.docked.buildings.filter(isProductionPost).length===2,'both jobs')});
  await press('#btnGarr');
  await run(()=>{
    walkToWork();
    updateGarrisonGuide(.01);
    check(state.docked.garrisonCrew.filter(atProductionPost).length===1 && !garrisonView &&
      $('garrisonGuideText').innerText.includes('1/2'),'one of two '+$('garrisonGuidePanel').innerText+garrisonSummary(state.docked).text);
  });
  await shot('garrison-staff');
  await press('#btnGarr');
  await run(()=>{
    walkToWork();
    check(state.docked.garrisonCrew.filter(atProductionPost).length===2,'both staffed');
    window.beforeTime=state.stats.time;
  });
  await p.waitForFunction(()=>garrisonView?.home);
  await run(()=>{checkView(false);check(state.stats.time>beforeTime,'world advances')});
  await shot('garrison-production');
  await run(()=>{
    const {home,scale}=garrisonView;
    updateGarrisonGuide(3.1);
    check(!garrisonView && cam.x===home.x && cam.y===home.y && viewScale===scale,'restored');
    check($('garrisonGuideText').innerText.includes('巡逻'),'extra crew hint');
    window.addEventListener('click',()=>{
      const guard=state.docked.garrisonCrew.at(-1);
      updateGarrisonGuide(0);
      window.waitedForGuard=guard.patrol && !guard.patrolPoint && !garrisonView;
    },{once:true});
  });
  await press('#btnGarr');
  await p.waitForFunction(()=>garrisonView?.home && !garrisonView.post);
  await run(()=>{
    check(waitedForGuard,'wait for actual patrol');
    checkView(true);
    window.guardStart={x:garrisonView.person.x,y:garrisonView.person.y};
  });
  await shot('garrison-patrol');
  await p.waitForFunction(()=>garrisonView && Math.hypot(garrisonView.person.x-guardStart.x,garrisonView.person.y-guardStart.y)>2);
  await run(()=>{
    checkView(true);
    updateGarrisonGuide(3.1);
    updateGarrisonGuide(.1);
    check(state.garrisonGuide.done && !state.garrisonGuide.skipped && !$('garrisonGuidePanel').offsetWidth && captainControllable(),'finished once');
    const o=state.docked;
    withdrawGarrison(); withdrawGarrison();
    o.buildings=o.buildings.filter(b=>b.type!=='distillery');
    state.garrisonGuide={started:false,productionSeen:false,done:false,skipped:false};
    walkToWork();
  });
  await p.waitForFunction(()=>garrisonView?.home);
  await run(()=>{checkView(false);window.oldZoom=garrisonView.scale; save()});
  await press('#garrisonGuideSkip');
  await run(()=>{
    check(!garrisonView && viewScale===oldZoom && state.garrisonGuide.skipped && captainControllable(),'skip restores');
    check(JSON.parse(localStorage.getItem(SAVE_KEY)).garrisonGuide.skipped,'skip saved');
    state.up.crew=10;
    state.garrisonGuide.done=state.garrisonGuide.skipped=false;
    updateLabGuide();
    check(!$('labGuidePanel').offsetWidth,'no concurrent lab');
    finishGarrisonGuide(true);
    updateLabGuide();
    check($('labGuidePanel').offsetWidth,'lab resumes');
    state.garrisonGuide={started:false,productionSeen:false,done:false,skipped:false};
    updateGarrisonGuide(.01);
    updateLabGuide();
    check(!$('garrisonGuidePanel').offsetWidth && $('labGuidePanel').offsetWidth,'active lab stays visible');
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete d.garrisonGuide;
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await run(()=>check(state.garrisonGuide.done && !garrisonView && !$('garrisonGuidePanel').offsetWidth,'legacy save'));
};
module.exports.setup='tutorial';
