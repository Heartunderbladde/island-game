module.exports=async({p,run,width})=>{
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    state.up.crew=15;state.res.food=0;
    window.arrive=()=>{
      updateSeal(.01);
      check(state.seal.delay>=14.99&&state.seal.delay<=25,'delay');
      updateSeal(26);
      check(sealVisit.x<cam.x,'outside');
      for(let i=0;i<160;i++)updateSeal(.05);
      check(sealVisit.phase==='wait','arrived');
    };
    arrive();
    pirates.push({});updateSeal(.1);pirates.pop();
    check(!sealVisit,'dive');
    arrive();
    check(interactSeal()&&!state.seal.fed&&!state.res.food,'insufficient');
    state.res.food=150;
    window.beforeDock=state.docked;
    window.measureFeed=(target,event)=>{
      let food;
      target.addEventListener(event,()=>food=state.res.food,true);
      target.addEventListener(event,()=>window.paid=food-state.res.food);
    };
    measureFeed(window,'keydown');
  });
  await p.keyboard.press('e');
  await run(()=>{
    check(paid===20&&state.seal.fed===1&&state.docked===beforeDock,'E priority');
    state.res.food=130;updateSeal(2);
    state.up.crew=20;
    const o=startingIsland;
    o.beasts=[];o.boss=null;
    Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
    findNear();toggleDock();
    const c=captainUnit();
    Object.assign(c,{aboard:false,hidden:false});
    arrive();
    check(sealVisit.anchor===c,'shore');
    Object.assign(c,{x:sealVisit.x,y:sealVisit.y});
    check(interactSeal()&&state.res.food===90,'second');
    updateSeal(2);
    state.up.crew=25;
    arrive();
    Object.assign(c,{x:sealVisit.x,y:sealVisit.y});
    measureFeed(sealButton,'click');
    check(!randomRelicAvailable('seal'),'exclusive');
  });
  const b=p.locator('#sealAction');
  if(width===390)await b.tap();else await b.click();
  await run(()=>check(paid===60&&state.relics.seal===1,'third'));
  await p.reload();
  await run(()=>check(state.seal.fed===3&&state.relics.seal===1,'reload'));
};
