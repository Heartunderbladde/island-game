module.exports=async({p,run,width})=>{
  const id=await run(()=>{
    check(houseLimit({})===3&&houseLimit({ring:2})===3,'legacy and inner');
    for(const k in state.res)state.res[k]=900;
    nearIsl=startingIsland;
    toggleDock();
    mobileCloseModals();
    dockSection='island';toggleDockPanel();updateDockPanel(true);
    return islands.indexOf(startingIsland);
  });
  const button=p.locator('#dockPanel [data-b="house"]');
  if(width===390)await button.tap();else await button.click();
  const cap=await run(()=>{
    const a=startingIsland;
    check(a.buildings.length===1,'button builds');
    const full=(o,n)=>{
      while(o.buildings.length<n)check(build(o,'house'),'build up to '+n);
      check(o.buildings.at(-1).construction,'construction counts');
      o.buildings[0].ruined=true;o.buildings[0].hp=0;
      const before=JSON.stringify(state.res);
      check(!build(o,'house')&&o.buildings.length===n&&before===JSON.stringify(state.res),'no excess charge');
      check($('banner').textContent.includes('已达上限'),'explanation');
      updateDockPanel(true);
      const b=document.querySelector('[data-b="house"]');
      check(b.disabled&&b.title.includes(n+'/'+n)&&b.closest('.compactCard').textContent.includes(n+'/'+n),'full UI');
    };
    full(a,3);
    undock();
    nearIsl=islands.find(o=>o.ring>=3&&!o.pirateBase);
    toggleDock();
    full(state.docked,4);
    a.buildings.push(ensureBuildingState({type:'house',level:2,t:0,pos:buildingPlot(a)}));
    save();
    return housingCap();
  });
  await p.reload();
  await p.evaluate(({id,cap})=>{
    const a=islands[id];
    check(a.buildings.length===4&&housingCap()===cap&&!build(a,'house'),'over-limit legacy housing retained');
    check(houseQuota(a).label==='房屋 4/3','shows actual excess');
  },{id,cap});
};
