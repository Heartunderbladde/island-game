module.exports=async({p,run,width,dock,shot})=>{
  await dock();
  await run(()=>{
    const c=captainUnit(),other=crew[1],before=[crewCount(),state.stats.crewLost,other.hp,other.x,other.y,other.st];
    c.x=state.docked.x;c.y=state.docked.y;
    jetsHitCrew({x:c.x,y:c.y,r:.1},1000);
    check(c.hp===0 && c.aboard && c.x===boat.x && !captainAttack() &&
      !availableFighters().some(f=>!f.idx),'on board, no combat');
    check(before.join()===[crewCount(),state.stats.crewLost,other.hp,other.x,other.y,other.st].join(),'no loss');
    updateCrew(5);
    const armor=makeGear('armor',3);
    addGear(armor);equipGear(armor,0);
    state.items.medkit=1;useMedkit();
    check(c.hp===crewMaxHp(c)/2 && !captainControllable(),'linear after armor and kit');
    updateHUD();
    check(!$('captainRest').hidden && $('captainRest').querySelector('i').style.width==='50%' &&
      $('captainRestText').innerText.includes('5 秒'),'rest bar');
    if($('dockPanel').style.display==='block')toggleDockPanel();
  });
  await shot('captain-rest');
  await run(()=>{
    updateCrew(captainRestLeft-.05);
    check(!captainReadyToLand() && !captainControllable(),'not early');
    updateCrew(.05);
    updateHUD();updateMobileHud();
    const c=captainUnit();
    check(c.hp===crewMaxHp(c) && captainReadyToLand() && !captainControllable() &&
      $('captainRestText').innerText.includes(mobileMode?'下船':'按 E 下船'),'ready');
    window.second=crew[1];
    second.delay=3;
    window.beforeE=[second.x,second.y,second.st];
  });
  if(width===390)await p.locator('#mDock').tap({timeout:3000});
  else await p.keyboard.press('e');
  await run(()=>{
    const c=captainUnit();
    check(!rally.active && captainControllable() && insideIsland(state.docked,c.x,c.y) && $('captainRest').hidden,'solo');
    check(crew[1]===second && beforeE.join()===[second.x,second.y,second.st].join(),'no recall');
    second.delay=0;
    Object.assign(second,{x:state.docked.x,y:state.docked.y});
  });
  await p.keyboard.press('e');
  await run(()=>{
    check(rally.active || !state.docked,'ordinary rally');
    if(state.docked)undock();
    nearIsl=startingIsland;toggleDock();
    const c=captainUnit();
    jetsHitCrew({x:c.x,y:c.y,r:.1},1000);
    updateCrew(2);
    toggleDock();
    check(rally.active && !captainControllable(),'injured E rallies');
    undock();updateCrew(2);
    nearIsl=startingIsland;toggleDock();
    check(captainUnit().aboard && Math.abs(captainUnit().hp/crewMaxHp(captainUnit())-.4)<.001,'redock');
    save();
  });
  await p.reload();
  await run(()=>check(captainRestLeft>0 && captainRestLeft<=6,'save timer'));
};
