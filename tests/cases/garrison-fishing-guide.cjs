module.exports=async({dock,p,width,run})=>{
  const mobile=width===390;
  const press=selector=>mobile?p.locator(selector).tap():p.locator(selector).click();
  const hint=async(selector,...words)=>{
    if(selector)await p.locator(selector+'.garrisonFocus').waitFor({state:'visible',timeout:3000});
    await p.evaluate(({selector,words})=>{
      const panel=$('garrisonGuidePanel'),text=$('garrisonGuideText').innerText;
      check(panel.offsetWidth && words.every(w=>text.includes(w)) &&
        !/岛屿(按钮|面板)|捕渔场|btnIsland/.test(text),'current hint '+text+' turn '+guideTurn());
      const r=panel.getBoundingClientRect();
      check(r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight && panel.scrollWidth<=panel.clientWidth+1,'hint fits '+text);
      if(mobileMode && $('dockPanel').offsetWidth)
        check(r.bottom<=$('dockPanel').getBoundingClientRect().top,'clear of actions '+text);
      const focus=document.querySelectorAll('.garrisonFocus');
      if(!selector)return check(!focus.length,'no action while waiting');
      const el=focus[0];
      check(focus.length===1 && el.matches(selector+':enabled'),'action matches '+selector);
      const b=el.getBoundingClientRect();
      check(el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),'reachable '+selector);
    },{selector,words});
  };
  const menu=async(key,name)=>{
    await press('#mMenuBtn');
    const button='[aria-keyshortcuts="'+key+'"].garrisonFocus';
    await p.locator(button).waitFor({state:'visible',timeout:3000});
    await p.locator(button).evaluate((el,name)=>{
      check(el.innerText.includes(name) && el.getAnimations().some(a=>a.animationName==='guideRim') &&
        !$('garrisonGuidePanel').offsetHeight && !document.querySelector('#dockPanel .garrisonFocus'),'only menu entry');
    },name);
    await press(button);
  };
  const clear=()=>run(()=>{
    check(!$('garrisonGuidePanel').offsetWidth && !document.querySelector('.garrisonFocus') &&
      !document.getAnimations().some(a=>a.animationName==='guideRim'),'no stale outline or animation');
  });

  await run(()=>{
    state.up.crew=5;
    for(let i=0;i<12 && ['title','section'].includes(guideTurn());i++)scheduleGuides(10);
    for(const k in state.res)state.res[k]=200;
    state.garrisonGuide={started:true,productionSeen:false,done:false,skipped:false};
    updateGarrisonGuide(0);
  });
  await hint(null,'停靠','Tab','建筑','B','捕鱼场');
  await dock();
  if(mobile)await p.setViewportSize({width:280,height:640});
  await run(()=>{
    const o=state.docked;
    o.beasts=[];o.boss=null;
    updateDockPanel(true);updateGarrisonGuide(0);
    window.sites=o.buildSites;
    o.buildSites=[];
    updateGarrisonGuide(0);
  });
  await hint(null,'没有空闲','换岛');
  await press('#dockClose');
  await hint(null,'换岛');
  await run(()=>{
    state.docked.buildSites=sites;
    updateDockPanel(true);updateGarrisonGuide(0);
  });
  await hint('#mMenuBtn','Tab','功能栏','建筑','B','捕鱼场');
  await menu('B','建筑');
  const build='[data-b="ranch"]';
  await hint(build,'建筑','B','捕鱼场','建造');
  // 让浏览器自己推进动画，轮廓应随时间变化，按钮的命中区域保持不动。
  await run(()=>{
    const el=document.querySelector('[data-b=ranch].garrisonFocus');
    const style=getComputedStyle(el);
    check(style.animationName==='guideRim' && style.animationIterationCount==='infinite','continuous rim');
    window.rimStart={color:style.outlineColor,rect:el.getBoundingClientRect()};
  });
  await p.waitForFunction(()=>{
    const el=document.querySelector('[data-b=ranch].garrisonFocus');
    if(!el || getComputedStyle(el).outlineColor===rimStart.color)return false;
    const b=el.getBoundingClientRect();
    check(['x','y','width','height'].every(k=>b[k]===rimStart.rect[k]),'animated rim does not move button');
    return true;
  },null,{timeout:3000});
  await p.emulateMedia({reducedMotion:'reduce'});
  await run(()=>{
    const s=getComputedStyle(document.querySelector('[data-b=ranch].garrisonFocus'));
    check(s.animationName==='none' && s.outlineStyle==='solid' && parseFloat(s.outlineWidth)>=2,'static reduced motion');
  });
  await p.emulateMedia({reducedMotion:'no-preference'});
  await press(build);
  await run(()=>updateGarrisonGuide(0));
  await hint(null,'正在建造','捕鱼场','驻守','H');
  await run(()=>{
    updateConstruction(2.1);updateDockPanel(true);updateGarrisonGuide(0);
    check(state.docked.buildings.some(b=>b.type==='ranch' && isProductionPost(b)),'built fishery');
  });
  await hint(mobile?'#dockClose':'#mMenuBtn','Tab','驻守','H','留1人驻守');
  if(mobile){
    await press('#dockClose');
    await hint('#mMenuBtn','Tab','驻守','H');
  }
  await menu('H','驻守');
  await hint('#btnGarr','0/1','驻守','H','留1人驻守');
  await press('#btnGarr');
  await run(()=>updateGarrisonGuide(0));
  await hint(null,'等待','生产岗位');
  await run(()=>{
    const o=state.docked;
    for(let i=0;i<1600 && !atProductionPost(o.garrisonCrew[0]);i++)updateGWorkers(o,.05);
    updateGarrisonGuide(0);
  });
  await hint(null,'正在生产','捕鱼场');
  await run(()=>updateGarrisonGuide(3.1));
  await hint('#btnGarr','巡逻','留1人驻守','撤回1人','驻守管理');
  await press('#btnGarrison');
  await p.waitForFunction(()=>$('garrisonPanel').open && !$('garrisonGuidePanel').offsetWidth);
  await clear();
  await press('#garrisonPanel .closeX');
  await hint('#btnGarr','巡逻');
  await press('#btnGarrOut');
  await run(()=>{updateGarrisonGuide(0);check(!state.docked.garrison,'withdrawn')});
  await hint('#btnGarr','0/1','留1人驻守');
  await press('#garrisonGuideSkip');
  await clear();
};
