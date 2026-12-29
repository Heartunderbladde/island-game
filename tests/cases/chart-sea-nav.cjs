module.exports=async({p,run,width,dock})=>{
  const tap=([x,y])=>width===390?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  const click=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  const open=()=>click('#expandMap');
  await run(()=>{
    weather='sunny';weatherT=ev.nextT=999;
    Object.assign(boat,{x:100,y:100,vx:0,vy:0});
    window.seaPoint=(side=1)=>{
      const {left,top}=chartCanvas.getBoundingClientRect(),v=chartView();
      for(const u of [.22,.35,.15,.42])for(const f of [.26,.43,.61,.76]){
        const x=Math.round(left+(side>0?u:1-u)*v.w),y=Math.round(top+f*v.h);
        const wx=chart.x+(x-left-v.w/2)/v.scale,wy=chart.y+(y-top-v.h/2)/v.scale;
        if(chartIslandAt(x,y)||!pointBoatClear(wx,wy,120)||islands.some(o=>Math.hypot(o.x-wx,o.y-wy)<o.R+200))continue;
        window.expected={wx,wy,epsilon:1/v.scale,world:islands.length};
        return [x,y];
      }
      throw Error('no open sea');
    };
    window.checkSea=()=>{
      check(!$('bigMap').open && !observation && autoNav?.depart && !autoNav.isIsland &&
        autoNav.islIdx===-1 && autoNav.name==='目标海域' && autoNav.wps.length,'sea route and chart closed');
      const {wx,wy,epsilon,world}=expected;
      check(Math.hypot(autoNav.x-wx,autoNav.y-wy)<epsilon && islands.length===world,'world coordinates');
      check($('autoNavChip').textContent.includes('目标海域'),'HUD');
    };
  });
  await open();
  await click('#chartIn');
  const pt=await run(()=>seaPoint());
  await p.mouse.move(...pt);await p.mouse.down();
  await p.mouse.move(pt[0]+48,pt[1]+12,{steps:6});await p.mouse.up();
  await click('#chartScale');
  await run(()=>check($('bigMap').open&&chart.zoom===2&&chart.x!==WORLD_W/2&&!autoNav,'drag and UI never navigate'));
  await tap(await run(()=>seaPoint()));
  await run(()=>{checkSea();window.firstRoute=autoNav});
  await p.waitForFunction(()=>Math.hypot(boat.x-100,boat.y-100)>3);
  await open();await tap(await run(()=>seaPoint(-1)));
  await run(()=>{
    checkSea();check(autoNav!==firstRoute && autoNav.x!==firstRoute.x,'replace destination');
    openSection('tech');window.hold=[boat.x,boat.y,state.stats.time,autoNav];
  });
  await p.waitForFunction(()=>state.stats.time>hold[2]+.1);
  await run(()=>{
    check(techOpen && !autoNavPaused() && Math.hypot(boat.x-hold[0],boat.y-hold[1])>0 && hold[3]===autoNav,'blueprints keep sea route live');
    hold[2]=state.stats.time;
    mobileCloseModals();
  });
  await p.waitForFunction(()=>!autoNavPaused() && state.stats.time>hold[2]);
  await click('#autoNavChip');
  await run(()=>check(!autoNav,'chip cancels'));
  await open();
  await run(()=>{
    window.chartPoint=(label=false)=>{
      const r=chartCanvas.getBoundingClientRect(),v=chartView(),o=startingIsland;
      const b=chart.labels.find(b=>b.o===o);
      return [r.left+(label?b.x:v.X(o.x)),r.top+(label?b.y:v.Y(o.y))];
    };
  });
  await tap(await run(()=>chartPoint(true)));
  await run(()=>{
    check(chart.selected===startingIsland && !$('chartTip').hidden && $('bigMap').open && !autoNav,'island label and hint');
    Object.assign(state.tech.researched,{telescope:true,telescope2:true,lowLight:true});drawBigMap();
  });
  await tap(await run(()=>chartPoint()));
  await run(()=>check(observation?.island===startingIsland && !autoNav,'island observation'));
  await click('#scopeExit');
  await click('#chartClose');
  await dock();
  await open();await tap(await run(()=>seaPoint()));
  await run(()=>{checkSea();check(rally.active || !state.docked,'rally started')});
  await p.waitForFunction(()=>!state.docked && autoNav && !autoNavPaused() && Math.hypot(boat.vx,boat.vy)>1);
  if(width===390){
    const r=await p.locator('#touchStick').boundingBox();
    await p.mouse.move(r.x+r.width*.82,r.y+r.height/2);await p.mouse.down();
    await p.waitForFunction(()=>!autoNav);await p.mouse.up();
  }else await p.keyboard.press(width===1280?'w':'ArrowRight');
  await run(()=>check(!autoNav,'manual takeover'));
  await open();
  const near=await run(()=>{
    const pt=seaPoint();
    Object.assign(boat,{x:expected.wx-58,y:expected.wy,vx:0,vy:0});
    return pt;
  });
  await tap(near);
  await run(()=>{checkSea();window.arrival=autoNav});
  await p.waitForFunction(()=>!autoNav,null,{timeout:10000});
  await run(()=>{
    check(Math.hypot(boat.x-arrival.x,boat.y-arrival.y)<=arrival.arriveR &&
      !$('autoNavChip').offsetHeight && !state.docked,'arrived and stopped');
  });
};
