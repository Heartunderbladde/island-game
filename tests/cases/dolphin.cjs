module.exports=async({run,dock,shot})=>{
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.done=true;tutorial.active=false;updateTutorialUI();
    window.testPod=()=>{
      const rand=seededRandom(116);
      const snapshot=()=>JSON.stringify([boat,state.res,pirates.length,monster?.hp,crates.length,pickups.length,
        cannonballs.length,ships.length,crew.length,islands.map(o=>o.beasts.length)]);
      const before=snapshot();
      save();const saved=localStorage.getItem(SAVE_KEY);
      drawMini();const map=mini.toDataURL();
      dolphinWait=.1;
      updateDolphins(.05,rand);
      check(!dolphins.length,'cooldown');
      updateDolphins(.06,rand);
      check(dolphins.length>=1&&dolphins.length<=2&&dolphinWait>=20&&dolphinWait<=50,'one pod '+!!state.docked);
      const d=dolphins[0];
      for(const q of dolphins){
        check(q.x-cam.x>=50&&q.x-cam.x<=viewW()-50&&q.y-cam.y>=40&&q.y-cam.y<=viewH()-12,'onscreen');
        for(let x=q.x-47;x<=q.x+47;x+=2)for(let y=q.y-39;y<=q.y+8;y+=2){
          for(const o of islands){
            if(Math.abs(x-o.x)>o.R||Math.abs(y-o.y)>o.R)continue;
            const k=o.shape?islandPixel(o,x,y):-1;
            check(!insideIsland(o,x,y)&&(k<0||o.shape.sea[k]),'open water');
          }
        }
      }
      check(!dolphinLaneClear(boat.x,boat.y),'avoid hull');
      updateDolphins(.18,rand);
      const stamp=()=>{
        ctx.save();ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
        drawDolphins();
        const pixels=ctx.getImageData(d.x-cam.x-50,d.y-cam.y-40,100,52).data;
        ctx.restore();
        let body=0,foam=0,sx=0,sy=0;
        for(let i=0;i<pixels.length;i+=4){
          if(!pixels[i+3])continue;
          if(pixels[i+3]===255){body++;sx+=(i/4)%100;sy+=Math.floor(i/400)}
          else if(pixels[i]>150)foam++;
        }
        return {body,foam,x:sx/body,y:sy/body};
      };
      const up=stamp();updateDolphins(.36,rand);const top=stamp();
      check(up.foam>0&&up.body>30&&top.body>100&&top.y<up.y-6&&top.x*d.dir>up.x*d.dir,'arc and launch');
      drawMini();save();
      check(mini.toDataURL()===map&&localStorage.getItem(SAVE_KEY)===saved,'map and save untouched');
      weather='rain';dayTime=.9;updateCloudCover(2);render(5);
      updateDolphins(.63,rand);
      const entry=stamp();check(entry.foam>0&&entry.body===0,'reentry splash');
      updateDolphins(1,rand);
      check(!dolphins.length&&dolphinWait>0&&stamp().foam===0,'clean finish');
      check(snapshot()===before,'no gameplay mutations');
      weather='sunny';dayTime=.38;updateCloudCover(2);
    };
    Object.assign(boat,{x:600,y:600,vx:14,vy:3});
    updateBoat(.05);
    cam.x=Math.round(boat.x-viewW()/2);cam.y=Math.round(boat.y-viewH()/2);
    testPod();
    Object.assign(boat,{x:WORLD_W/2,y:WORLD_H/2,vx:0,vy:0});
  });
  await dock();
  await run(()=>{
    // 窄屏停靠面板会挡住大部分海面，收起后船仍处于停泊状态。
    $('dockClose').click();
    const o=state.docked,edge=o.jetty.edge;
    check(!dolphinLaneClear(edge.x,edge.y)&&!dolphinLaneClear(o.firePos.x,o.firePos.y),'avoid jetty and land');
    const lake=islands.find(i=>i.shape?.sea.some((v,k)=>!v&&!i.shape.land[k]));
    if(lake){
      const p=islandCellPoint(lake,lake.shape.sea.findIndex((v,k)=>!v&&!lake.shape.land[k]));
      check(!dolphinLaneClear(p.x,p.y),'inland water');
    }
    viewScale=.85;
    cam.x=Math.round(edge.x+o.jetty.dir.x*85-viewW()/2);
    cam.y=Math.round(edge.y+o.jetty.dir.y*85-viewH()/2);
    testPod();
    dolphinWait=0;updateDolphins(.01,seededRandom(116));updateDolphins(.46);render(7);
  });
  await shot('dolphin');
  await run(()=>{
    undock();updateDolphins(2);
    check(!dolphins.length,'departure cleanup');
  });
};
