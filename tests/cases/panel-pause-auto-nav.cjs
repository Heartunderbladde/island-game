module.exports=async({run,dock})=>{
  await run(async()=>{
    Object.assign(boat,{x:100,y:100,vx:0,vy:0});
    check(setAutoNavDestination(1000,100,0,false,true),'start cruise');
    const route=autoNav;
    openCaptainNameModal();
    const clock=state.stats.time,x=boat.x;
    await new Promise(requestAnimationFrame);
    check(autoNavPaused() && clock===state.stats.time && boat.x===x,'name dialog still blocks');
    closeCaptainNameModal(false);
    toggleGearPanel();
    await new Promise(requestAnimationFrame);
    check(autoNav===route && !autoNavPaused() && boat.x>x && state.stats.time>clock,'browse gear underway');
    cancelAutoNav(true);
    const stopped=state.stats.time;
    await new Promise(requestAnimationFrame);
    check(state.stats.time===stopped,'cancel restores gear pause');
    toggleGearPanel();
    for(const toggle of [toggleGearPanel,toggleUpPanel,toggleTechPanel,toggleLore,toggleIntelPanel]){
      toggle();
      const t=state.stats.time;
      await new Promise(requestAnimationFrame);
      check(toggle===toggleGearPanel ? state.stats.time===t : state.stats.time>t,'manual panel policy '+toggle.name);
      toggle();
    }
  });
  await dock();
  await run(async()=>{
    closePanels();openSection('guard');openGarrisonPanel();
    const t=state.stats.time;
    await new Promise(requestAnimationFrame);
    check($('garrisonPanel').open && state.stats.time===t,'manual garrison pause');
  });
};
