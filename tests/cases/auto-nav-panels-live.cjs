module.exports=async({p,run,width,dock})=>{
  const click=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  await run(()=>{
    state.tech.researched.telescope=true;
    Object.assign(boat,{x:100,y:100,vx:0,vy:0});
    weather='sunny';weatherT=90;ev.nextT=120;
    state.battleWounds[1]=55;
    check(setAutoNavDestination(1000,100,0,false,true),'start sea cruise');
    window.route=autoNav;
  });
  await p.waitForFunction(()=>boat.x>102);
  const live=name=>p.evaluate(async name=>{
    const wp=route.wps[route.wpIdx],distance=()=>Math.hypot(wp.x-boat.x,wp.y-boat.y);
    const d=distance(),t=state.stats.time,clock=dayTime,w=weatherT,e=ev.nextT,left=state.battleWounds[1];
    const food=eatAcc,water=drinkAcc;
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
    check(autoNav===route && !autoNavPaused() && distance()<d,name+' sailing');
    check(state.stats.time>t && dayTime!==clock && weatherT<w && ev.nextT<e,name+' world timers '+[t,state.stats.time,clock,dayTime,w,weatherT,e,ev.nextT,food,eatAcc,water,drinkAcc]);
    check(state.battleWounds[1]<left && food!==eatAcc && water!==drinkAcc,name+' crew and supplies');
  },name);
  const normalFrame=()=>run(async()=>{
    const x=boat.x,t=state.stats.time;
    await new Promise(requestAnimationFrame);
    const dt=state.stats.time-t;
    check(dt>0 && dt<=.050001 && boat.x>x,'one normal frame after close');
  });
  for(const [name,key] of [['gear','g'],['up','u'],['tech','t'],['lore','l'],['intel',null]]){
    if(!key){await click('#mMenuBtn');await click('#btnIntel')}
    else if(width===390){
      await click('#mMenuBtn');
      await click('[data-mmenu="'+name+'"]');
    }else await p.keyboard.press(key);
    await p.locator('#'+name+'Panel').waitFor({state:'visible',timeout:3000});
    await live(name);
    if(name==='up'){
      await p.locator('#upPanel [data-card-info]').first().click();
      await click('#cardInfoFlip');await live('up detail');
      await click('#cardInfoClose');await live('up still open');
    }
    if(width===390)await click('#'+name+'Panel .closeX');
    else await p.keyboard.press('Escape');
    await normalFrame();
  }
  await p.keyboard.press('Tab');
  await run(()=>check($('mMenuPanel').classList.contains('open'),'Tab menu'));
  await live('Tab');await click('#mMenuBtn');await normalFrame();
  // 守军页仅停靠可开，保留航线，集结期间也能继续看蓝图。
  await dock();
  const dockLive=()=>run(async()=>{
    const t=state.stats.time;
    await new Promise(requestAnimationFrame);
    check(autoNav===route && state.docked && state.stats.time>t,'docked world runs with queued route');
  });
  await run(()=>{closePanels();openSection('guard');openGarrisonPanel();check($('garrisonPanel').open,'garrison opened')});
  await dockLive();
  await click('#garrisonPanel .closeX');await dockLive();
  await run(()=>{openSection('island');check(dockSection==='island','building tab')});
  await dockLive();
  await run(()=>{toggleDock(false);check(rally.active,'rally started');openSection('tech')});
  await p.waitForFunction(()=>!state.docked && autoNav===route && !autoNavPaused() && Math.hypot(boat.vx,boat.vy)>1);
};
