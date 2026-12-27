module.exports=async({p,run,dock,width,shot})=>{
  await run(()=>{
    state.res.wood=20;state.items.fixkit=2;
    damageBoat(8,'海盗',1);
    check(boat.leak,'real damage');
    addEventListener('keydown',e=>{if(e.code==='Digit3')window.beforePatch=boat.hp},true);
  });
  await p.keyboard.press('3');
  await run(()=>{
    check(!boat.leak && boat.hp===beforePatch && state.items.fixkit===1 && state.res.wood===20,'3 only patches');
    damageBoat(1,'海盗',1);
    addEventListener('click',()=>{window.beforePatch=boat.hp},true);
    updateHUD();updateMobileHud();
  });
  if(width===390){
    await p.locator('#mMenuBtn').tap();
    await p.locator('#itFix').tap();
  }else{
    await p.keyboard.press('Tab');
    await p.locator('#itFix').click();
  }
  await p.keyboard.press('Escape');
  await run(()=>{
    check(!boat.leak && boat.hp===beforePatch && !state.items.fixkit,'HUD patch');
    nearIsl=startingIsland;
    updateBoat(2);
    check(boat.hp===beforePatch && state.res.wood===20,'near is not docked');
  });
  await dock();
  await run(()=>{
    if($('dockPanel').style.display==='block')toggleDockPanel();
    const max=maxHp();
    boat.hp=max-5;state.res.wood=0;state.items.fixkit=1;
    updateBoat(4);
    check(boat.hp===max-5 && state.items.fixkit===1,'no wood');
    state.res.wood=8;
    updateBoat(.99);
    check(boat.hp===max-5 && state.res.wood===8,'wait');
    updateBoat(.01);
    check(boat.hp===max-3 && state.res.wood===7,'1s');
    updateBoat(2);updateBoat(5);
    check(boat.hp===max && state.res.wood===5 && state.items.fixkit===1,'clamp then stop');
    boat.hp=max-6;updateBoat(.9);undock();updateBoat(1);
    check(boat.hp===max-6 && state.res.wood===5,'stop at sea');
    toggleUpPanel();
    check($('btnWoodRepair').disabled && $('upPanel').innerText.includes('每秒 1 木材恢复 2 耐久'),'card');
  });
  await shot('hull-repair-dock');
  await p.reload();
  await run(()=>check(boat.hp===maxHp()-6 && !boat.leak,'saved'));
};
