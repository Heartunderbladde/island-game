module.exports=async({p,run,width,dock})=>{
  await dock();
  const go=()=>width===390?p.locator('#nextIslandGo').tap():p.locator('#nextIslandGo').click();
  const id=await run(()=>{
    const o=state.docked;
    for(const k in o.res)o.res[k]=0;
    updateNextIslandGuide();
    check(nextIslandTarget(),'new guide');
    return state.nextIslandGuide.target;
  });
  await go();
  await p.waitForFunction(()=>!state.docked && autoNav);
  const board=()=>run(()=>{
    spawnEventFleet(['brig']);
    const pirate=pirates.at(-1);
    Object.assign(pirate,{x:boat.x+35,y:boat.y,fireT:99});
    boatStatus.tether={pirate,t:2};
    Object.assign(autoNav,{stuckT:3.99,repaths:3});
    updateAutoNav(.05);
    check(autoNav,'hook must not exhaust retries');
    updateBoatStatus(.01);
    check(boarding?.p===pirate,'hook to boarding');
    updateNextIslandGuide();
    check(nextIslandTarget() && nextIslandPanel.hidden,'pause');
  });
  await board();
  await run(()=>{
    state.up.crew=10;
    queueBoardingEnd(true);
    updateBoarding(2);
    updateAutoNav(.01);
    updateBoat(.05);
    updateLabGuide();
    updateNextIslandGuide();
    check(!boarding && !nextIslandPanel.hidden && autoNav?.repaths===0 && !autoNavPaused() &&
      Math.hypot(boat.vx,boat.vy)>0,'win resume with other guides pending');
  });
  await board();
  await p.keyboard.press('w');
  await run(()=>{
    const hp=boat.hp;
    queueBoardingEnd(false);
    updateBoarding(2);
    updateNextIslandGuide();
    drawNextIslandRoute();
    check(boat.hp<hp && !autoNav && !nextIslandPanel.hidden && !$('nextIslandGo').disabled &&
      nextIslandRoute?.goal===nextIslandTarget(),'loss after manual takeover');
    save();
  });
  await p.reload();
  await go();
  await p.evaluate(id=>check(autoNav?.islIdx===id && nextIslandTarget()===islands[id],'resume after reload'),id);
};
