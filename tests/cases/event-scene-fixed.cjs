module.exports=async({p,run,width})=>{
  await run(()=>{
    Object.assign(state.res,{food:200,water:200,wood:200,stone:200,fiber:200});
    Object.assign(boat,{x:200,y:100,vx:0,vy:0});
    weather='sunny';weatherT=90;
    window.startFixed=id=>{
      const pick=pickEventIn,family=pickFamily;
      try{pickFamily=()=>EVENTS[id].family;pickEventIn=()=>id;triggerEvent()}
      finally{pickEventIn=pick;pickFamily=family}
      const s=eventScene;
      check(s?.id===id && dolphinLaneClear(s.x,s.y) && Math.hypot(boat.x-s.x,boat.y-s.y)>=81,'water berth');
      window.anchor={x:s.x,y:s.y,start:boat.x};
    };
    window.checkFixed=()=>{
      const s=eventScene;
      check(s.x===anchor.x && s.y===anchor.y && s.travel>=0 && s.travel<=36,'fixed position');
      // 同一帧改变船位时，实际画出的交易物、救援绳和人物都应保持原位。
      const draw=()=>{
        const rect=ctx.fillRect,translate=ctx.translate,ops=[];
        ctx.fillRect=(...a)=>ops.push(a);
        ctx.translate=(...a)=>{ops.push(a);translate.apply(ctx,a)};
        try{drawEventScene()}finally{ctx.fillRect=rect;ctx.translate=translate}
        check(ops.length>10,'actors drawn');
        return JSON.stringify(ops);
      };
      const before=draw(),x=boat.x,y=boat.y;
      try{boat.x+=670;boat.y+=320;check(draw()===before,'local actor paths')}
      finally{boat.x=x;boat.y=y}
    };
  });
  for(const id of ['trader','drifter','stranded']){
    await p.evaluate(id=>startFixed(id),id);
    await p.keyboard.down('d');
    await p.waitForFunction(()=>boat.x>anchor.start+15 && eventScene?.age>.25);
    await run(()=>{checkFixed();window.approach=eventScene.travel});
    await p.waitForFunction(()=>eventScene?.age>1.3 && boat.x>anchor.start+50);
    await p.keyboard.up('d');
    await run(()=>{
      checkFixed();
      check(boat.x>anchor.start+50 && eventScene.travel===0,'boat sailed away');
      check(eventScene.kind==='stranded' || approach>0,'approach inside scene');
    });
    if(id==='stranded'){
      await run(()=>{ev.active.left=.01;updateEvents(.05);check(eventScene.action==='leave','timeout')});
    }else{
      const button=p.locator('.evChoice[data-i="0"]');
      if(width===390)await button.tap();else await button.click();
      await run(()=>{
        check(!ev.active && ['trade','rescue'].includes(eventScene.action),'action');
        updateEventScene(.45);checkFixed();updateEventScene(.9);checkFixed();
      });
    }
    await run(()=>{updateEventScene(4);check(!eventScene && !ev.active,'scene cleared')});
  }
};
