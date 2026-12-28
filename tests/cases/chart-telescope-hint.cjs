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
    chartGoal.known=true;
  });
  await click('#expandMap');
  await tap(await run(()=>testChartPoint(chartGoal)));
  const timer=await run(()=>{
    check(!$('chartTip').hidden&&chart.selected===chartGoal&&getComputedStyle($('chartTip')).pointerEvents==='none','tip');
    return chartTipTimer;
  });
  await tap(await run(()=>testChartPoint(chartGoal)));
  if(timer!==await run(()=>chartTipTimer))throw Error('throttle');
  await click('#chartClose');
  await click('#expandMap');
  await run(()=>{
    check($('chartTip').hidden,'clear');
    chartChoose(null);chartChoose(chartHidden);
    check($('chartTip').hidden,'unknown');
    Object.assign(state.tech.researched,{telescope:true,telescope2:true,lowLight:true});
  });
  await tap(await run(()=>testChartPoint(chartGoal)));
  await run(()=>check(observation&&$('chartTip').hidden,'observe'));
};
