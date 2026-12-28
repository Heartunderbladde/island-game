module.exports=async({p,run,width,shot})=>{
  const click=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  const tap=([x,y])=>width===390?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    window.guideGoal=islands.find(o=>o.ring===4&&!o.boss);
    guideGoal.known=true;
    state.docked=startingIsland;
    window.guidePoint=o=>{
      const r=chartCanvas.getBoundingClientRect(),v=chartView();
      return [r.left+v.X(o.x),r.top+v.Y(o.y)];
    };
  });
  await click('#expandMap');
  for(const xy of await run(()=>[guidePoint(startingIsland),guidePoint(islands.find(o=>o.guardian))])){
    await tap(xy);
    await run(()=>check($('bigMap').open && $('chartTip').hidden && !autoNav,'current or unknown island'));
  }
  await tap(await run(()=>guidePoint({x:WORLD_W*.06,y:WORLD_H*.06})));
  await run(()=>{
    check(!$('bigMap').open && $('chartTip').hidden && autoNav?.islIdx===-1 && autoNav.depart,'sea starts cruise without guide');
    cancelAutoNav(true);
  });
  await p.waitForFunction(()=>!state.docked);
  await click('#expandMap');
  const select=async()=>tap(await run(()=>guidePoint(guideGoal)));
  await select();
  const through=await run(()=>{
    const el=$('chartTip'),head=el.querySelector('.tutorialHead'),r=el.getBoundingClientRect();
    const c=chartCanvas.getBoundingClientRect(),size=e=>parseFloat(getComputedStyle(e).fontSize);
    check(chart.selected===guideGoal&&r.top>c.top&&r.bottom<c.top+c.height*.5&&r.left>0&&r.right<innerWidth,'upper map');
    check(size(el)>=16&&size(head)>size(el)&&head.querySelector('span').textContent.includes('🔭')&&
      el.textContent.includes('获得2级望远镜后可远程查看岛屿情况')&&el.scrollWidth<=el.clientWidth,'guide hierarchy');
    const x=r.left+20,y=r.bottom-15;
    check(document.elementFromPoint(x,y)===chartCanvas,'pass through');
    return [x,y];
  });
  await shot('telescope-guide');
  await click('#chartIn');
  await p.mouse.move(...through);await p.mouse.down();
  await p.mouse.move(through[0]+32,through[1]+10,{steps:4});await p.mouse.up();
  await run(()=>check(chart.zoom===2&&!$('chartTip').hidden&&chart.selected===guideGoal,'zoom and drag'));
  await click('#chartTipClose');
  await click('#chartReset');
  await select();
  await run(()=>check($('chartTip').hidden&&chart.selected===guideGoal&&chartTipReadyAt>performance.now(),'dismiss and cooldown'));
  await click('#chartClose');await click('#expandMap');await select();
  await run(()=>{
    check(!$('chartTip').hidden,'new session');
    Object.assign(state.tech.researched,{telescope:true,telescope2:true,lowLight:true});
    drawBigMap();
    check($('chartTip').hidden&&!chartTipTimer,'research clears guide');
  });
  await select();
  await run(()=>check(observation?.island===guideGoal&&$('chartTip').hidden,'observe'));
};
