module.exports=async({p,width,run,shot})=>{
  const click=s=>width===390?p.tap(s):p.click(s);
  const point=([x,y])=>width===390?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  // Chrome snapshots before P4 (4e6a55f). Include the positions after lair collision correction.
  const checkMap=expected=>{
    const data=JSON.stringify([mapSeed,savedMap.version,islands.map(o=>[o.x,o.y,o.R,o.name,o.ring,o.guardian?.id,!!o.pirateBase]),bossLairs.map(l=>[l.x,l.y])]);
    let hash=0;
    for(let i=0;i<data.length;i++)hash=(Math.imul(hash,31)+data.charCodeAt(i))>>>0;
    check(hash===expected,'unchanged island indices and lair positions '+hash);
    const a=antarctica,dist=o=>Math.hypot(o.x-a.x,o.y-a.y)-a.R;
    check(landmasses.at(-1)===a&&a.known&&a.y>WORLD_H-450,'known southern shelf');
    check(islands.every(o=>dist(o)>=o.R+700)&&bossLairs.every(l=>dist(l)>=1200),'open water');
    check(!a.beasts.length&&!a.nodes.length&&!a.trees.length&&!a.buildSites.length&&!a.guardian&&!a.cave&&
      !Object.values(a.res).some(Boolean)&&!Object.values(a.max).some(Boolean),'no ordinary content');
  };
  await p.evaluate(checkMap,2487841430);
  await p.keyboard.press('m');
  await point(await run(()=>{
    const r=chartCanvas.getBoundingClientRect(),v=chartView();
    return [r.left+v.X(antarctica.x),r.top+v.Y(antarctica.y)];
  }));
  await run(()=>{
    check(autoNav?.name==='南极','chart selects Antarctica');
    for(let i=0;i<6000&&autoNav;i++){findNear();updateAutoNav(.05);updateBoat(.05)}
    findNear();
    check(!autoNav&&nearIsl===antarctica&&!insideIsland(antarctica,boat.x,boat.y),'cruise reaches shore');
    hideBanner();
  });
  await p.keyboard.press('e');
  await run(()=>{
    const o=antarctica;
    check(state.docked===o&&!build(o,'house')&&!build(o,'lumber'),'special landing');
    leaveGarrison();buildDock(o);buildWorkshop(o,'smithy');triggerEvent();
    check(!o.garrison&&!o.dock&&!o.smithy&&!o.buildings.length&&!ev.active,'protected');
    check(!$('dockPanel').querySelector('[data-b],#btnGarr'),'no construction UI');
    check(!randomRelicAvailable('penguin')&&!iceCaveCleared(),'exclusive reward');
    window.npc=JSON.stringify(o.penguin);
  });
  await p.waitForSelector('#worldPenguin:visible');
  await shot('south');
  await click('#worldPenguin');
  await run(()=>check($('banner').textContent.includes('冰洞里似乎有发光的东西')&&!state.relics.penguin,'hint'));
  await click('#worldIceCave');
  await click('[data-cave=retry]');
  await run(()=>check(caveRun.ice&&caveRun.floor===1&&!boarding&&!state.auroraCrystal,'retry'));
  await click('[data-cave=back]');
  await click('#worldIceCave');
  await click('[data-cave=advance]');
  await run(()=>check(caveRun.floor===2&&$('caveRoom').textContent==='冻湖','lake'));
  await click('[data-cave=advance]');
  await shot('aurora');
  await run(()=>check(caveRun.floor===3&&!iceCaveCleared()&&JSON.stringify(antarctica.penguin)===npc,'hall'));
  await click('[data-cave=advance]');
  await run(()=>check(state.auroraCrystal&&!state.relics.penguin,'crystal only'));
  await click('[data-cave=return]');
  await p.reload();
  const redock=()=>run(()=>{
    findNear();toggleDock();
    check(state.docked===antarctica&&$('worldIceCave').disabled,'taken');
    enterIceCave();check(!caveRun,'cannot farm');
  });
  await redock();
  await run(()=>check(state.auroraCrystal&&$('worldPenguin').textContent==='赠送极光冰晶','gift ready'));
  await click('#worldPenguin');
  await click('#worldPenguin');
  await p.reload();
  await redock();
  await run(()=>{
    check(!state.auroraCrystal&&state.relics.penguin===1&&RELICS.penguin.name==='企鹅企鹅企鹅鹅鹅','one gift persisted');
    check(setAutoNavDestination(boat.x,boat.y-600,0,false,true)&&rally.active,'departure');
    updateRally(5);check(!state.docked&&autoNav,'departed');
  });
  for(const [n,hash] of [[16,27679750],[17,342466843]]){
    await p.evaluate(n=>{
      save();suppressSave=true;
      const d=JSON.parse(localStorage.getItem(SAVE_KEY));
      delete d.mapVersion;delete d.auroraCrystal;delete d.relics.penguin;
      d.isl=Array.from({length:n},()=>({}));d.isl[n-1].stock={wood:23};
      localStorage.setItem(MAP_SEED_KEY,'1');localStorage.setItem(SAVE_KEY,JSON.stringify(d));
    },n);
    await p.reload();
    await p.evaluate(checkMap,hash);
    await run(()=>check(antarctica.x!==WORLD_W/2&&!iceCaveCleared()&&islands.at(-1).stock.wood===23,'legacy fallback'));
  }
};
