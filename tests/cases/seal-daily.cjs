module.exports=async({p,run,width})=>{
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    day=2;dayTime=.06;
    state.relics.seal=1;state.seal=sealProgress({},state.relics);
    updateSeal(26);check(!sealVisit,'wrong window');
    dayTime=.65;updateSeal(26);updateSeal(6);updateSeal(.05);
    check(sealNear(),'sunset');
    pirateT=0;ev.nextT=0;
    const peace=ev.piratePeaceUntil;
    updatePirates(1);updateEvents(1);
    check(!pirates.length&&!ev.active&&ev.nextT===0&&peace===ev.piratePeaceUntil,'paused');
    pirateT=90;ev.nextT=90;
    window.initialScale=viewScale;
  });
  const b=p.locator('#sealAction');
  if(width===390)await b.tap();else await b.click();
  await run(()=>{
    check(sealVisit.phase==='pet'&&interactSeal(),'pet priority');
    sealVisit.age=.8;
    ctx.save();const before=ctx.getTransform().a;focusSeal();
    check(ctx.getTransform().a>before,'zoom');ctx.restore();
    const food=state.res.food;
    updateSeal(2);updateSeal(2);updateSeal(26);
    check(!sealVisit&&state.res.food===food+30&&initialScale===viewScale,'one reward');
  });
  await p.reload();
  await run(()=>{
    updateSeal(26);check(!sealVisit&&state.seal.rewardDay===day,'reload');
    dayTime=.999;updateTime(1);dayTime=.06;
    updateSeal(26);updateSeal(6);updateSeal(.05);
    check(sealNear()&&interactSeal(),'dawn');
    const food=state.res.food;updateSeal(2);
    check(state.res.food===food+30,'new day');
  });
};
