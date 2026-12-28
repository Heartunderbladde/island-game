module.exports=async({p,run,width,shot})=>{
  const click=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  const tap=([x,y])=>width===390?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    window.chartGoal=islands.find(o=>o.ring===4&&!o.boss);
    window.chartHidden=islands.find(o=>o.guardian);
    window.testChartPoint=o=>{
      const r=chartCanvas.getBoundingClientRect(),v=chartView();
      return [r.left+v.X(o.x),r.top+v.Y(o.y)];
    };
    state.up.crew=8;state.up.cannon=2;
    startingIsland.dock=true;
    for(const k in state.res)state.res[k]=800;
    buildShip(startingIsland);
    check(setRoute(ships[0],islands.indexOf(chartGoal),'wood','none'),'cargo setup');
    check(setAutoNavToIsland(islands.indexOf(chartGoal)),'auto setup');
    window.chartTime=state.stats.time;
  });
  await p.keyboard.down('m');
  await p.keyboard.down('m');
  await p.keyboard.up('m');
  await run(()=>{
    check($('bigMap').open && !state.docked && autoNav && !autoNavPaused(),'M opens once under repeat at sea');
    check(chart.zoom===1 && chart.x===WORLD_W/2 && chart.y===WORLD_H/2 && !chart.selected,'M centers map');
    chartCanvas.focus();
  });
  await p.keyboard.down('m');
  await p.keyboard.down('m');
  await p.keyboard.up('m');
  await run(()=>check(!$('bigMap').open && !keys.KeyM && autoNav && !cannonT,'M closes once on canvas'));
  await click('#expandMap');
  await p.waitForTimeout(180);
  const hidden=await run(()=>{
    check($('bigMap').open && !observation && state.stats.time>chartTime && autoNav && !autoNavPaused(),'map live');
    const r=$('bigMap').getBoundingClientRect();
    check(r.width>mini.getBoundingClientRect().width*2 && r.top>0 && r.bottom<innerHeight && r.right<=innerWidth,'fits');
    const c=chartCtx,labels=[],strokes=[],paths=[];
    const text=c.fillText,stroke=c.stroke,fill=c.fill;
    try{
      c.fillText=function(s,...rest){labels.push(String(s));return text.call(this,s,...rest)};
      c.stroke=function(...args){strokes.push(this.strokeStyle);return stroke.apply(this,args)};
      c.fill=function(...args){if(args[0] instanceof Path2D)paths.push(args[0]);return fill.apply(this,args)};
      drawBigMap();
      check(labels.includes(startingIsland.name) && labels.includes(chartGoal.name) &&
        !labels.some(s=>s.includes(chartHidden.guardian.name)) &&
        paths.length===2 && paths.includes(chartMask(chartGoal)),'known silhouettes and names only');
      check(strokes.includes('#5ee0c0')&&strokes.includes('#ffe5a0')&&
        $('chartLegend').textContent.includes('货船航线')&&$('chartLegend').textContent.includes('自动航行'),'route legend');
      chartGoal.known=false;strokes.length=0;paths.length=0;
      drawBigMap();
      check(!strokes.includes('#5ee0c0')&&!strokes.includes('#ffe5a0') && paths.length===1,'no hidden endpoint');
      chartGoal.known=true;
      const lair=bossLairs[0],oldX=lair.x;
      drawBigMap();
      const before=chartCanvas.toDataURL();
      lair.x+=700;startingIsland.garrison=2;
      drawBigMap();
      check(chartCanvas.toDataURL()===before,'no lair or garrison icons');
      lair.x=oldX;startingIsland.garrison=0;
    }finally{c.fillText=text;c.stroke=stroke;c.fill=fill}
    return testChartPoint(chartHidden);
  });
  await tap(hidden);
  await run(()=>check(!chart.selected&&!observation&&!chartHidden.known,'ignore unknown'));
  await tap(await run(()=>testChartPoint(chartGoal)));
  await p.keyboard.press('w');await p.keyboard.press('Space');await p.keyboard.press('e');
  await run(()=>{
    check(!observation && chart.selected===chartGoal && $('chartInfo').textContent.includes(chartGoal.name) &&
      !$('chartTip').hidden && $('chartTip').textContent.includes('2级望远镜') && !state.docked && autoNav && !cannonT,'select and lock');
    Object.assign(state.tech.researched,{telescope:true,telescope2:true});
    check(!startObservation(islands.indexOf(chartGoal)),'need low light');
    state.tech.researched.lowLight=true;
    check(!startObservation(islands.indexOf(chartHidden)),'cannot observe hidden');
    window.chartCamera=viewScale;
  });
  await shot('big-map');
  await click('#chartIn');
  await run(()=>check(chart.zoom===2 && chartView().scale>chartCanvas.getBoundingClientRect().width/WORLD_W,'zoom'));
  await tap(await run(()=>testChartPoint(chartGoal)));
  await p.waitForFunction(()=>observation?.island===chartGoal && Math.abs(cam.x+viewW()/2-chartGoal.x)<2);
  await p.keyboard.press('m');
  await run(()=>{
    check(!$('bigMap').open && observation && $('scopeView').open && $('scopeExit').textContent==='返回海图','M leaves scope alone');
    window.obsTime=state.stats.time;
  });
  await p.keyboard.press('w');await p.waitForTimeout(140);
  await click('#scopeExit');
  await run(()=>check(!observation && $('bigMap').open && !intelOpen && viewScale===chartCamera &&
    chart.zoom===2 && state.stats.time>obsTime && autoNav,'return to live chart'));
  await click('#chartReset');await click('#chartClose');
  await run(()=>check(!$('bigMap').open && !observation && chart.zoom===1,'close'));
  await click('#expandMap');
  await tap(await run(()=>testChartPoint(chartGoal)));
  await p.keyboard.press('Escape');
  await run(()=>check(!observation && $('bigMap').open,'escape observation'));
  await p.keyboard.press('Escape');
  await p.keyboard.press('w');
  const miniPoint=await run(()=>{
    check(!$('bigMap').open && !autoNav,'escape and manual control');
    const r=mini.getBoundingClientRect();
    return [r.left+r.width*chartGoal.x/WORLD_W,r.top+r.height*chartGoal.y/WORLD_H];
  });
  await tap(miniPoint);
  await run(()=>{
    check(islands[autoNav?.islIdx]===chartGoal && !$('bigMap').open,'mini navigation');
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete d.mapVersion;
    d.ships=[];d.isl=Array.from({length:17},()=>({}));d.isl[16].garrison=1;
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();await click('#expandMap');
  await run(()=>check($('bigMap').open && islands.length===17 &&
    chart.labels.some(b=>b.o===islands[16]) && chart.labels.every(b=>b.o.known),'legacy chart'));
};
