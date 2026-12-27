module.exports=async({p,width,run,dock,shot})=>{
  const tap=id=>width===390?p.locator(id).tap():p.locator(id).click();
  const go=async()=>{
    await tap('#nextIslandGo');
    await p.waitForFunction(()=>!state.docked&&autoNav&&!autoNavPaused()&&Math.hypot(boat.vx,boat.vy)>1);
  };
  for(const version of [2,1]){
    await dock();
    await p.evaluate(version=>{
      check(savedMap.version===version,'map version');
      state.garrisonGuide.done=true;
      for(const k in state.docked.res)state.docked.res[k]=0;
      updateNextIslandGuide();
      check(nextIslandTarget()?.known,'guide');
    },version);
    await go();
    if(version===1){
      await p.keyboard.down('w');
      await run(()=>{
        const y=boat.y;
        for(let i=0;i<10;i++)updateBoat(.05);
        check(!autoNav&&boat.y!==y&&nextIslandTarget(),'manual takeover');
        save();
      });
      await p.keyboard.up('w');await p.reload();
      await run(()=>{dayTime=.93;check(nextIslandTarget()?.known,'saved route')});
      await go();
    }
    // 保留真实自动舵、物理和停靠判定，分批推进海上路程，最后一帧由主循环完成。
    await run(async()=>{
      const o=nextIslandTarget(),nav=autoNav,draw=ctx.drawImage;
      check(islands[nav.islIdx]===o&&nav.name===o.name,'route target');
      window.destination=o;
      window.shoreVisible=false;
      ctx.drawImage=function(img,...args){
        draw.call(this,img,...args);
        if(autoNav||img!==naturalCoasts.get(o.shape)?.ground)return;
        const [x,y,w,h]=args,s=o.islandScale;
        if(Math.abs(x+w/2-(o.x-cam.x))>1||Math.abs(y+h/2-(o.y-cam.y))>1)return;
        const pixels=img.getContext('2d').getImageData(Math.ceil(-x/s),Math.ceil(-y/s),
          Math.floor(viewW()/s),Math.floor(viewH()/s)).data;
        window.shoreVisible=pixels.some((v,i)=>i%4===3&&v>200);
      };
      // 模拟靠岸时拖动/缩放留下的偏移。岛图即使发出了 drawImage 也可能全在屏外。
      Object.assign(pan,{y:400,dragging:true});
      for(let i=0;autoNav&&i<3200;i++){
        findNear();
        if(nearIsl===o)break;
        updateAutoNav(.05);updateBoat(.05);
        if(i%80===79)await new Promise(requestAnimationFrame);
      }
      check(nearIsl===o,'approached real coast');
      await new Promise(requestAnimationFrame);
      check(!autoNav&&!state.docked&&nearIsl===o,'arrived at dockable beach');
      check(!garrisonView&&!observation&&o.shape.img.naturalWidth&&window.shoreVisible,
        'land in viewport '+JSON.stringify({name:o.name,cam,pan,viewScale,boat,goal:[nav.x,nav.y]}));
      check(Math.hypot(cam.x+viewW()/2-boat.x,cam.y+viewH()/2-boat.y)<1,'camera follows ship');
      ctx.drawImage=draw;
    });
    await shot('arrival-v'+version);
    if(width===390)await tap('#mDock');else await p.keyboard.press('e');
    await run(()=>check(state.docked===destination,'dock without respawn'));
    if(version===2){
      await run(()=>{
        save();
        const d=JSON.parse(localStorage.getItem(SAVE_KEY));
        delete d.mapVersion;delete d.nextIslandGuide;
        d.isl=Array.from({length:16},()=>({}));
        d.pos=[WORLD_W/2,WORLD_H/2];
        suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
      });
      await p.reload();
    }
  }
};
module.exports.seed=4;
