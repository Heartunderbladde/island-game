module.exports=async({p,width,dock,run,shot})=>{
  await dock();
  await run(()=>{
    state.garrisonGuide.done=true;
    for(const k in state.docked.res)state.docked.res[k]=0;
    updateNextIslandGuide();
    check(nextIslandTarget()?.known,'next island');
    const c=chartCtx,fill=c.fill,arc=c.arc;
    c.fill=function(...args){
      if(this.fillStyle==='#edf6ff'&&!args.length)window.shipDraw=this.getTransform();
      return fill.apply(this,args);
    };
    c.arc=function(...args){
      if(this.strokeStyle==='#ffe5a0')window.ringDraw=this.getTransform();
      return arc.apply(this,args);
    };
    window.checkPlayer=()=>{
      const v=chartView(),d=Math.max(2,devicePixelRatio),m=window.shipDraw;
      const x=Math.max(11,Math.min(v.w-11,v.X(boat.x))),y=Math.max(11,Math.min(v.h-11,v.Y(boat.y)));
      check(m&&Math.hypot(m.e/d-x,m.f/d-y)<.01,'player position');
      check(Math.hypot(m.a/d-Math.cos(boat.angle),m.b/d-Math.sin(boat.angle))<.01,'heading');
      check(chart.labels.every(q=>Math.abs(q.x-x)>=q.a+10||Math.abs(q.y-y)>=q.b+10),'names clear');
    };
  });
  await p.keyboard.press('m');
  const [x,y]=await run(()=>{
    check($('bigMap').open,'map opens');checkPlayer();
    const o=nextIslandTarget(),v=chartView(),r=chartCanvas.getBoundingClientRect(),d=Math.max(2,devicePixelRatio);
    check(window.ringDraw&&Math.hypot(ringDraw.e/d-v.X(o.x),ringDraw.f/d-v.Y(o.y))<.01,'target ring');
    return [r.left+v.X(o.x),r.top+v.Y(o.y)];
  });
  await shot('big-map-player');
  if(width===390)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
  await run(()=>{
    check(chart.selected===nextIslandTarget(),'select island');
    state.docked=null;
    Object.assign(boat,{x:chart.selected.x+120,y:chart.selected.y+120,angle:1.2,vx:0,vy:0});
    window.shipDraw=null;
  });
  await p.waitForFunction(()=>window.shipDraw);
  await run(()=>checkPlayer());
  for(let i=2;i<=4;i++){
    await p.locator('#chartIn').click();
    await p.evaluate(i=>{check(chart.zoom===i,'zoom');checkPlayer()},i);
  }
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+19,y-14);await p.mouse.up();
  await run(()=>{
    checkPlayer();
    const v=chartView();
    boat.x=chart.x-(v.w/2-1)/v.scale;drawBigMap();checkPlayer();
  });
};
