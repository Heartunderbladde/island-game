module.exports=async({p,width,run})=>{
  const click=s=>width===390?p.tap(s):p.click(s);
  async function inspect(){
    await run(()=>{
      Object.assign(state.tech.researched,{telescope:true,lowLight:true,telescope2:true});
      const a=antarctica;
      check(landmasses.includes(a)&&!islands.includes(a)&&!pointBoatClear(a.x,a.y,12),'physical land');
      check(!findMiniIslandAt(a.x,a.y,1,mini.width,WORLD_W),'mini hit');
      const texts=[],fill=mctx.fillText;
      mctx.fillText=function(t,...rest){texts.push(t);fill.call(this,t,...rest)};
      try{drawMini()}finally{mctx.fillText=fill}
      check(!texts.join('').includes('南极')&&!mini.title.includes('南极'),'mini hidden');
      check(!setAutoNavToIsland(landmasses.indexOf(a))&&!setAutoNavDestination(a.x,a.y,0,a,true)&&!autoNav,'no destination');
      toggleIntelPanel();
      check(intelOpen&&!$('intelPanel').textContent.includes('南极')&&
        $('intelPanel').querySelectorAll('[data-intelgo]').length===islands.length&&!startObservation(landmasses.indexOf(a)),'scope hidden');
    });
    await click('#intelClose');
    await click('#expandMap');
    const [x,y]=await run(()=>{
      const r=chartCanvas.getBoundingClientRect(),v=chartView();
      const x=r.left+v.X(antarctica.x),y=r.top+v.Y(antarctica.y);
      check($('bigMap').open&&!chartIslandAt(x,y)&&!chart.labels.some(b=>b.o===antarctica),'hidden chart');
      check(chart.labels.some(b=>b.o===startingIsland)&&!$('bigMap').textContent.includes('南极'),'normal labels');
      return [x,y];
    });
    await p.mouse.move(x,y);
    await run(()=>check($('chartBuildings').hidden&&!chart.selected,'no hover'));
    if(width===390)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
    await run(()=>{
      check(!autoNav&&!observation&&!chart.selected&&!$('autoNavChip').textContent.includes('南极'),'no selection');
      if($('bigMap').open)closeBigMap();
    });
  }
  await inspect();
  await run(()=>{
    boat.x=antarctica.x;boat.y=antarctica.y-123;findNear();toggleDock();hideBanner();
    check(state.docked===antarctica,'world landing');
    antarctica.known=true;
  });
  await inspect();
  await click('#worldIceCave');
  await run(()=>check(caveRun?.ice,'world cave'));
  await click('[data-cave=back]');
  await run(()=>save());
  await p.reload();
  await inspect();
};
