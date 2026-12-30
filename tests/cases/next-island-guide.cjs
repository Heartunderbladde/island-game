module.exports=async({p,width,dock,run,shot})=>{
  const tap=s=>width===390?p.locator(s).tap():p.locator(s).click();
  await dock();
  await run(()=>{
    const o=state.docked;
    for(const k of Object.keys(o.res))o.res[k]=0;
    tutorial.active=true;
    updateNextIslandGuide();
    check(!nextIslandTarget(),'tutorial defers');
    Object.assign(tutorial,{done:true,active:false});
    state.garrisonGuide.done=true;
    o.res.water=1;updateNextIslandGuide();
    check(!nextIslandTarget(),'water remains');
    const sorted=islands.filter(a=>a!==o).sort((a,b)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(b.x-o.x,b.y-o.y));
    const ordinary=sorted.filter(a=>!a.pirateBase&&!a.boss&&!a.guardian&&!a.fort);
    const flags=['pirateBase','guardian','boss'];
    flags.forEach((key,i)=>ordinary[i][key]={});
    const goal=ordinary[3];
    goal.known=false;
    const revealed=islands.filter(a=>a.known);
    o.res.water=0;
    try{
      updateNextIslandGuide();
      check(nextIslandTarget()===goal && goal.known&&!autoNav,'skip specials and wait');
      check(islands.every(a=>!a.known||a===goal||revealed.includes(a)),'only target revealed');
    }finally{flags.forEach((key,i)=>ordinary[i][key]=null)}
    Object.assign(o.res,{wood:10});
    window.expectedIndex=islands.indexOf(goal);
  });
  await p.waitForSelector('#nextIslandGo:visible');
  const idx=await run(()=>{
    const o=nextIslandTarget();
    check(o===islands[expectedIndex]&&$('nextIslandLabel').innerText.includes(o.name),'stable on refill');
    const r=nextIslandPanel.getBoundingClientRect(),dock=$('dockPanel').getBoundingClientRect();
    check(r.left>=0&&r.right<=innerWidth&&(r.bottom<=dock.top||r.left>=dock.right),'panel clear '+JSON.stringify([r,dock]));
    const dash=ctx.setLineDash,marker=markNextIsland;
    let dashed=false;
    window.markers=[];
    ctx.setLineDash=function(a){dashed||=a.length===2;dash.call(this,a)};
    markNextIsland=(c,x,y,...args)=>{markers.push([c===mctx,x,y]);marker(c,x,y,...args)};
    drawNextIslandRoute();drawMini();ctx.setLineDash=dash;
    const v=miniView();
    check(dashed&&nextIslandRoute.goal===o&&nextIslandRoute.points.length,'dashed course');
    check(markers.some(([mini,x,y])=>mini&&x===(o.x-v.left)*v.sx&&y===(o.y-v.top)*v.sy),'mini marker');
    return expectedIndex;
  });
  await shot('next-island');
  await p.keyboard.press('m');
  await run(()=>{
    const o=nextIslandTarget(),v=chartView();
    check($('bigMap').open&&markers.some(([mini,x,y])=>!mini&&x===v.X(o.x)&&y===v.Y(o.y)),'chart marker');
  });
  await tap('#chartClose');
  await tap('#nextIslandGo');
  await p.waitForFunction(()=>!state.docked&&autoNav&&!autoNavPaused()&&Math.hypot(boat.vx,boat.vy)>1,null,{timeout:15000});
  await run(()=>{
    check(autoNav.islIdx===expectedIndex,'navigate to guide');
    const dash=ctx.setLineDash;let drawn=false;
    ctx.setLineDash=()=>{drawn=true};drawNextIslandRoute();ctx.setLineDash=dash;
    check(!drawn,'single route');
  });
  await p.keyboard.press('w');
  await run(()=>{check(!autoNav&&nextIslandTarget(),'takeover keeps guide');save()});
  await p.reload();
  await p.waitForSelector('#nextIslandManual:visible');
  await tap('#nextIslandManual');
  await p.evaluate(idx=>{
    const o=islands[idx];
    check(!autoNav&&nextIslandTarget()===o&&o.known,'manual after reload');
    Object.assign(boat,islandShorePoint(o,o.x+o.R+30,o.y,18));
    nearIsl=o;toggleDock();
    check(state.docked===o,'dock target');
  },idx);
  await p.waitForFunction(()=>!nextIslandTarget());
  await run(()=>{
    const o=state.docked;
    for(const k in o.res)o.res[k]=0;
  });
  await tap('#nextIslandClose');
  await run(()=>{
    updateNextIslandGuide();
    check(!nextIslandTarget()&&state.nextIslandGuide.seen.length===3,'two legs include the dismissed destination');
    save();
    const data=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete data.nextIslandGuide;suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  });
  await p.reload();
  await run(()=>check(!nextIslandTarget()&&!state.nextIslandGuide.seen.length,'legacy'));
};
