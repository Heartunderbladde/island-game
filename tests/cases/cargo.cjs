module.exports=async({dock,run,p,width,shot})=>{
  await dock();
  await run(()=>{
    const a=state.docked;
    a.beasts=[];a.boss=null;
    state.up.crew=36;
    for(const k in state.res)state.res[k]=1000;
    buildShip(a);
    check(!ships.length,'requires dock');
    buildDock(a);buildShip(a);
    check(ships.length===1 && ships[0].home===a,'new ship');
    updateDockPanel(true);
  });
  const select=async(key,value)=>p.locator('#dockPanel [data-ship'+key+'="0"]').selectOption(value);
  const dest=await run(()=>String(islands.findIndex(o=>o!==state.docked)));
  await select('dest',dest);
  await select('r1','stone');
  await select('r2','fiber');
  await run(()=>{
    updateDockPanel(true);
    const panel=$('dockPanel');
    check(panel.querySelector('[data-shipr1]').value==='stone' && panel.querySelector('[data-shipr2]').value==='fiber','separate dropdowns');
    check(panel.scrollWidth<=panel.clientWidth+1,'cargo controls fit');
    panel.scrollTop=panel.scrollHeight;
  });
  await shot('cargo-route');
  const launch=p.locator('#dockPanel [data-route="0"]');
  if(width===390)await launch.tap();else await launch.click();
  await run(()=>{
    const s=ships[0],a=s.a,b=s.b;
    check(s.state==='sail' && s.res1==='stone' && s.res2==='fiber' && !s.captain,'route launched');
    undock();a.stock.stone=204;b.stock.fiber=100;
    const total=JSON.stringify(state.res);
    const until=fn=>{
      for(let i=0;i<6500&&!fn();i++){
        const x=s.x,y=s.y;
        updateCargoRoute(s,.1);
        check(Math.hypot(s.x-x,s.y-y)<12,'no teleport');
        check(islands.every(o=>!insideIsland(o,s.x,s.y)),'cargo boat stays at sea');
      }
      check(fn(),'route not completed');
    };
    until(()=>s.cargo.stone===100);
    check(a.stock.stone===104 && !b.stock.stone,'loaded once');
    until(()=>s.cargo.fiber===100);
    check(b.stock.stone===100 && !b.stock.fiber,'outbound delivery');
    until(()=>a.stock.fiber===100);
    check(JSON.stringify(state.res)===total && s.cargo.stone===100,'reverse delivery, reload');
    clearRoute(s);
    check(s.state==='return' && s.cargo.stone===100,'recall keeps freight');
    until(()=>s.state==='idle');
    check(a.stock.stone===104 && !s.cargo.stone,'unload after returning to port');
    a.stock.stone=0;a.stock.fiber=0;
    b.stock.stone=0;b.stock.wood=60;b.stock.water=40;
    check(toggleIntelPanel(),'remote dispatch without telescope');
    check(!$('intelPanel').querySelector('.intelCard'),'no free telescope');
    const src=$('intelPanel').querySelector('[data-shipsrc]');
    src.value=String(islands.indexOf(b));src.dispatchEvent(new Event('change',{bubbles:true}));
    const dest=$('intelPanel').querySelector('[data-shipdest]');
    dest.value='captain';dest.dispatchEvent(new Event('change',{bubbles:true}));
    const goods=$('intelPanel').querySelector('[data-shipr1]');
    goods.value='all';goods.dispatchEvent(new Event('change',{bubbles:true}));
    $('intelPanel').querySelector('[data-route]').click();closeIntelPanel();
    check(s.captain && s.a===b && s.home===a,'remote island pickup');
    until(()=>s.cargo.wood===60);
    check(s.leg==='toB' && !b.stock.wood && s.cargo.water===40 && JSON.stringify(state.res)===total,'no early handoff');
    save();
  });
  await p.reload();
  await run(()=>{
    const s=ships[0],a=s.a;
    check(s.captain && s.home!==a && s.leg==='toB' && s.cargo.wood===60,'resume at sea');
    const wood=state.res.wood,water=state.res.water;
    boat.x=WORLD_W/2;boat.y=WORLD_H/2;
    for(let n=0;n<6500 && s.leg==='toB';n++){
      if(n===100){boat.x=500;boat.y=500}
      if(n>100 && n<300)boat.y+=2;
      updateCargoRoute(s,.1);
    }
    check(s.leg==='toA' && Math.hypot(boat.x-s.x,boat.y-s.y)<=28 && state.res.wood===wood+60 && state.res.water===water+40,'meet moving boat');
    a.stock.stone=100;
    for(let n=0;n<6500 && !s.cargo.stone;n++)updateCargoRoute(s,.1);
    check(s.cargo.stone===100,'next trip');
    updateCargoRoute(s,2);updateCargoRoute(s,.1);
    nearIsl=s.home;toggleDock();
    const stone=state.res.stone;
    for(let n=0;n<6500 && s.leg==='toB';n++)updateCargoRoute(s,.1);
    check(state.res.stone===stone+100 && !s.cargo.stone && islandShorePoint(s.home,s.x,s.y,20).dist<3,'handoff at captain island');
    updateCargoRoute(s,.1);
    check(state.res.stone===stone+100,'no repeat delivery');
  });
};
