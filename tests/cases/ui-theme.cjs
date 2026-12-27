module.exports=async({p,dock,run,width,shot})=>{
  const tap=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  await dock();
  if(process.env.CAPTURE)await p.waitForFunction(()=>$('banner').offsetHeight===0);
  await run(()=>{
    const o=state.docked;
    state.up.crew=8;
    o.garrison=1;
    o.buildings=[0,1].map(i=>ensureBuildingState({type:'house',level:1,pos:{x:o.x-i,y:o.y}}));
    Object.assign(o.res,{wood:205,stone:74,fiber:85,food:200,water:159});
    Object.assign(o.max,{wood:270,stone:173,fiber:132,food:230,water:295});
    state.housing.growthT=18;
    prio.wood='top';prio.stone='ban';
    updateLabGuide();$('labGuideSkip').click();$('garrisonGuideSkip').click();
    Object.assign(state.res,{wood:128,stone:96,fiber:72,food:84,water:63});
    updateHUD();updateDockPanel(true);
    window.checkFrame=id=>{
      const el=$(id),rect=el.getBoundingClientRect(),style=getComputedStyle(el);
      check(rect.width>0&&rect.x>=0&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1,'visible '+id);
      check(el.scrollWidth<=el.clientWidth,'width '+id);
      check(style.backgroundImage.includes('repeating-radial-gradient')&&parseFloat(style.borderWidth)>=5,'wood '+id);
      const close=el.querySelector('.closeX');
      if(close){
        const r=close.getBoundingClientRect();
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        check(hit===close,'close reachable '+id+' hit '+hit?.tagName+'#'+hit?.id+' at '+r.y);
      }
    };
    checkFrame('dockPanel');
    const hud=$('hud'),panel=$('dockPanel'),summary=$('housingHud');
    check(getComputedStyle(hud).backgroundImage==='none' && hud.scrollWidth<=hud.clientWidth,'transparent HUD');
    if(!mobileMode)check(hud.getBoundingClientRect().bottom<panel.getBoundingClientRect().top,'HUD above dock');
    check(hud.querySelectorAll('.hudRow').length===1 && !$('btnUp').offsetHeight,'shortcuts collapsed');
    const {cost,reason,progress}=populationStatus();
    check($('housingState').textContent===reason&&reason==='增长中','housing status');
    check([...summary.querySelectorAll('.birthCost b')].map(x=>x.textContent).join()===cost.food+','+cost.water,'birth costs');
    check(summary.querySelector('.bar i').style.width===(progress*100).toFixed(0)+'%','birth progress');
    const info=summary.querySelector('[data-card-info="housing"]');
    check(info.offsetWidth>=(mobileMode?32:30)&&summary.scrollWidth<=summary.clientWidth,'compact housing');
    for(const bar of document.querySelectorAll('#dockPanel .resourceBox .bar i,#housingHud .bar i')){
      check(getComputedStyle(bar).backgroundImage==='none','continuous fill');
    }
  });
  await shot('theme-island');
  await tap('#dockClose');
  await tap('#housingHud [data-card-info="housing"]');
  await p.waitForFunction(()=>$('cardInfo').dataset.face==='back');
  await run(()=>checkFrame('cardInfo'));
  await p.waitForFunction(()=>!$('cardInfoSides').getAnimations().length);
  await shot('theme-detail');
  await tap('#cardInfoClose');
  await p.keyboard.press('b');
  await p.locator('#dockPanel [data-b="house"]').evaluate(el=>el.scrollIntoView({block:'center'}));
  await p.locator('#dockClose').click({trial:true});
  await run(()=>{
    check($('dockPanel').scrollTop>0,'scrolled to construction cards');
    checkFrame('dockPanel');
  });
  await shot('theme-build');
  await tap('#dockClose');
  await run(()=>check(!$('dockPanel').offsetHeight,'close dock after scrolling'));
  for(const [btn,panel] of [['Up','up'],['Tech','tech'],['Gear','gear'],['Lore','lore']]){
    await tap('#mMenuBtn');
    await run(()=>{checkFrame('mMenuPanel');check($('btnUp').offsetHeight>=30,'management shortcuts')});
    await tap('#btn'+btn);
    await p.evaluate(id=>checkFrame(id),panel+'Panel');
    await shot('theme-'+panel);
    await p.keyboard.press('Escape');
  }
  await tap('#mMenuBtn');
  await run(()=>{
    state.tech.researched.telescope=true;
    updateHUD();
    check($('btnIntel').offsetWidth>0,'intel available');
    checkFrame('mMenuPanel');
  });
  await tap('#btnIntel');
  await run(()=>{
    checkFrame('intelPanel');
    check(!$('mMenuPanel').offsetHeight,'intel replaces shortcuts');
  });
  await shot('theme-intel');
};
