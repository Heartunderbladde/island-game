module.exports=async({p,run,width,shot})=>{
  const click=i=>width===390?p.locator('.evChoice[data-i="'+i+'"]').tap():p.locator('.evChoice[data-i="'+i+'"]').click();
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    Object.assign(state.res,{food:200,water:200,wood:200,stone:200,fiber:200});
    Object.assign(pan,{x:11,y:-7,zoomHoldT:100});
    ev.nextT=100;
    window.startEncounter=id=>{
      const pick=pickEventIn,family=pickFamily;
      try{pickFamily=()=>EVENTS[id].family;pickEventIn=()=>id;triggerEvent()}finally{pickEventIn=pick;pickFamily=family}
      check(eventScene?.id===id && dolphinLaneClear(eventScene.x,eventScene.y),'water berth '+id);
    };
    window.eventCameraHome=()=>{
      const c=camFocus();
      return cam.x===Math.round(c.x-viewW()/2+pan.x) && cam.y===Math.round(c.y-viewH()/2+pan.y);
    };
    window.eventCounts=[ships.length,pirates.length].join();
  });
  for(const id of ['trader','drifter']){
    for(const accept of [true,false]){
      await p.evaluate(id=>startEncounter(id),id);
      await p.waitForFunction(()=>eventScene?.age>=1.3);
      const i=await p.evaluate(accept=>{
        const panel=$('eventPanel'),r=panel.getBoundingClientRect(),s=eventScene;
        const v=$('game').getBoundingClientRect();
        const x=v.left+(s.x-cam.x)*v.width/viewW(),y=v.top+(s.y-cam.y)*v.height/viewH();
        check(r.width && r.right<=innerWidth && r.right>innerWidth*.95 && r.left>0 && r.bottom<=innerHeight &&
          panel.querySelector('.evLeft') && ev.active.left<ev.active.timeLimit,'right panel and countdown');
        check(s.focus>.95 && (x<r.left || y<r.top),'focus outside card');
        check(y>v.top && y<v.bottom && x<v.right && x>v.left && !eventCameraHome(),'in camera');
        window.sceneStart=[s.x,s.y];
        save();
        const d=JSON.parse(localStorage.getItem(SAVE_KEY));
        check(!d.ev.active && !d.eventScene,'no transient scene saved');
        return accept?0:ev.active.defaultChoice;
      },accept);
      if(accept)await shot('encounter-'+id);
      await click(i);
      await p.evaluate(({id,accept})=>{
        check(!ev.active && !$('eventPanel').offsetWidth && eventScene?.action===(accept?
          (id==='trader'?'trade':'rescue'):'leave'),'choice resolved once');
        check([ships.length,pirates.length].join()===eventCounts,'no combat spawn');
        check(pan.x===11 && pan.y===-7,'pan preserved');
      },{id,accept});
      if(accept){
        await p.waitForFunction(()=>eventScene?.time>=1);
        await shot('action-'+id);
        await run(()=>check(eventScene.focus>.8 && !eventCameraHome(),'second focus'));
      }else{
        await p.waitForFunction(()=>eventScene?.time>=.65);
        await run(()=>check(eventScene.x===sceneStart[0] && eventScene.y===sceneStart[1] && eventScene.travel>2,'actors leave fixed berth'));
      }
      await p.waitForFunction(()=>!eventScene && eventCameraHome());
    }
  }
  await run(()=>{
    startEncounter('trader');ev.active.left=.01;updateEvents(.05);
    check(!ev.active && eventScene.action==='leave','timeout departs');
    updateEventScene(2);check(!eventScene,'timeout cleared');
    for(const id of ['oldSalt','stranded','merchant','bottle','monsterTracks','fleet']){
      startEncounter(id);updateEventScene(.3);drawEventScene();closeEventCard();
      check(!eventScene && !ev.active,'closed '+id);
    }
    startEncounter('fishing');drawEventScene();
    check(!ev.active && !$('eventPanel').offsetHeight,'automatic shoal without card');
    updateEventScene(4);check(!eventScene,'auto cleared');
    startEncounter('tribute');
    check(!pirates.length,'preview only');
    evChoice(0);evChoice(0);
    check(pirates.length===1 && pirates[0].event && !eventScene,'one real fleet');
  });
  await p.reload();
  await run(()=>check(!ev.active&&!eventScene,'reload clean'));
};
