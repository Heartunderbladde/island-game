module.exports=async({run,p,shot,width})=>{
  const click=async selector=>{
    const el=p.locator(selector);
    if(width===390)await el.tap();else await el.click();
  };
  await run(()=>{
    state.up.crew=40;
    for(const k in state.res)state.res[k]=3000;
    check(build(startingIsland,'laboratory'),'lab');
    updateConstruction(3);save();
    const data=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete data.tech.researched.lowLight;delete data.tech.researched.telescope2;
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  });
  await p.reload();
  await run(()=>{
    tutorial.active=false;story.seen=true;
    state.up.crew=40;state.up.cannon=2;
    check(!hasTech('lowLight')&&!hasTech('telescope2')&&!startObservation(0),'old save');
    const order=blueprintList().map(r=>r.id);
    check(order.indexOf('telescope')<order.indexOf('lowLight')&&order.indexOf('lowLight')<order.indexOf('telescope2'),'order');
    toggleTechPanel();
    const low=document.querySelector('[data-research="lowLight"]');
    check(low.disabled&&low.title.includes('潮汐望远镜'),'level one required');
  });
  await click('[data-research="telescope"]');
  await run(()=>{
    check(state.tech.active==='telescope','start first');updateResearch(31);
    const b=document.querySelector('[data-research="telescope2"]');
    check(b.disabled&&b.title.includes('需先研究「低光眼镜」'),'missing prerequisite');
    check(!startResearch('telescope2'),'no bypass');
    toggleTechPanel();toggleIntelPanel();
    check(!document.querySelector('[data-observe]')&&!startObservation(0),'level one only');
    closeIntelPanel();toggleTechPanel();
  });
  for(const id of ['lowLight','telescope2']){
    await click('[data-research="'+id+'"]');
    await p.evaluate(id=>{
      check(state.tech.active===id,'start '+id);
      updateResearch(40);check(hasTech(id),'complete '+id);
    },id);
  }
  const idx=await run(()=>{
    toggleTechPanel();
    const o=startingIsland;o.beasts=[];o.garrison=1;
    check(build(o,'quarry'),'worker target');
    updateConstruction(3);syncGarrisonRoster();updateGWorkers(o,.01);
    dayTime=.84;weather='sunny';weatherT=999;
    window.scopeStart={x:boat.x,y:boat.y,hp:boat.hp,scale:viewScale};
    toggleIntelPanel();
    check(document.querySelectorAll('[data-observe]').length===islands.length,'every island');
    return islands.indexOf(o);
  });
  const observe='[data-observe="'+idx+'"]';
  await click(observe);
  await p.waitForFunction(()=>!!canvas.style.filter,null,{timeout:3000});
  await run(()=>{
    const o=startingIsland,w=o.garrisonCrew[0];
    check(!intelOpen&&$('scopeView').open&&$('scopeName').textContent.includes(o.name),'view');
    check(Math.abs(cam.x+viewW()/2-o.x)<=1&&Math.abs(cam.y+viewH()/2-o.y)<=1,'center');
    check(getComputedStyle(canvas).filter.includes('brightness'),'low light');
    window.firstWorker=[w.x,w.y,w.t,dayTime];
  });
  await shot('telescope-view');
  await p.keyboard.down('w');await p.keyboard.press('Space');await p.keyboard.press('e');
  const r=await p.locator('#game').boundingBox();
  if(width===390)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  else await p.mouse.click(r.x+r.width/2,r.y+r.height/2);
  await p.waitForTimeout(220);await p.keyboard.up('w');
  await run(()=>{
    const w=startingIsland.garrisonCrew[0],s=scopeStart;
    check(dayTime>firstWorker[3]&&[w.x,w.y,w.t].some((v,i)=>v!==firstWorker[i]),'live worker');
    check(boat.x===s.x&&boat.y===s.y&&boat.hp===s.hp&&!cannonT&&!state.docked&&!autoNav,'locked');
  });
  await click('#scopeZoom');
  await click('#scopeExit');
  await run(()=>{
    check(!observation&&intelOpen&&!canvas.style.filter&&viewScale===scopeStart.scale,'restore');
    check(Math.abs(cam.x+viewW()/2-boat.x)<2,'ship camera');
  });
  await click(observe);
  await p.keyboard.press('Escape');
  await run(()=>check(!observation&&intelOpen,'escape'));
  await p.keyboard.press('Escape');
  await p.keyboard.press('Space');
  await run(()=>check(!intelOpen&&cannonT>0,'controls restored'));
};
