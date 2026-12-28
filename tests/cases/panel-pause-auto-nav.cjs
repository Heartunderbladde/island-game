module.exports=async({p,run,width,dock})=>{
  const click=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  await run(()=>{
    state.tech.researched.telescope=true;
    Object.assign(boat,{x:100,y:100,vx:0,vy:0});
    weather='sunny';weatherT=90;ev.nextT=120;
    state.battleWounds[1]=55;
    check(setAutoNavDestination(1000,100,0,false,true),'start sea cruise');
    window.route=autoNav;
    window.snapshotCruise=()=>JSON.stringify([state.stats.time,day,dayTime,state.res,eatAcc,drinkAcc,
      weather,weatherT,ev.nextT,state.battleWounds[1],boat.x,boat.y,boat.vx,boat.vy,boat.angle,autoNav,saveT,rally.t]);
    window.frozen=()=>{check(autoNav===route && autoNavPaused(),'paused on same route');return snapshotCruise()};
  });
  await p.waitForFunction(()=>boat.x>102);
  const freeze=async name=>{
    const before=await run(()=>frozen());
    await p.waitForTimeout(170);
    const after=await run(()=>frozen());
    if(before!==after)throw Error(name+' advanced during pause '+before+' -> '+after);
  };
  const resume=async()=>{
    await run(async()=>{
      const x=boat.x,t=state.stats.time,left=state.battleWounds[1];
      check(autoNav===route && !autoNavPaused(),'route resumed');
      await new Promise(requestAnimationFrame);
      const dt=state.stats.time-t;
      check(dt>0 && dt<=.050001 && boat.x>x && state.battleWounds[1]<left,'one normal frame after close');
    });
  };
  for(const [name,key] of [['gear','g'],['up','u'],['tech','t'],['lore','l'],['intel',null]]){
    if(!key){await click('#mMenuBtn');await click('#btnIntel')}
    else if(width===390){
      await click('#mMenuBtn');
      await click('[data-mmenu="'+name+'"]');
    }else await p.keyboard.press(key);
    await p.locator('#'+name+'Panel').waitFor({state:'visible',timeout:3000});
    await freeze(name);
    if(name==='up'){
      await p.locator('#upPanel [data-card-info]').first().click();
      await click('#cardInfoFlip');await freeze('up detail');
      await click('#cardInfoClose');await freeze('up still open');
    }
    if(width===390)await click('#'+name+'Panel .closeX');
    else await p.keyboard.press('Escape');
    await resume();
  }
  await click('#mMenuBtn');await freeze('menu');await click('#mMenuBtn');await resume();
  // 驻守管理仅停靠可开。检查排队的航线及起航集结都能恢复。
  await dock();
  await run(()=>{closePanels();openSection('guard');openGarrisonPanel();check($('garrisonPanel').open,'garrison opened')});
  await freeze('garrison');
  await click('#garrisonPanel .closeX');
  await freeze('guard');
  await run(()=>{openSection('island');check(dockSection==='island','building tab')});
  await freeze('island');
  await run(()=>{toggleDock(false);check(rally.active,'rally started');openSection('tech')});
  await freeze('rally');
  await run(()=>mobileCloseModals());
  await p.waitForFunction(()=>!state.docked && autoNav===route && !autoNavPaused() && Math.hypot(boat.vx,boat.vy)>1);
  await run(async()=>{
    cancelAutoNav(true);
    for(const toggle of [toggleGearPanel,toggleUpPanel,toggleTechPanel,toggleLore,toggleIntelPanel]){
      toggle();
      const t=state.stats.time;
      await new Promise(requestAnimationFrame);
      check(toggle===toggleGearPanel ? state.stats.time===t : state.stats.time>t,'manual panel policy '+toggle.name);
      toggle();
    }
  });
};
