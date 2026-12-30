// ================= 主循环 =================
let last = 0, saveT = 0, dockUiT = 0, upUiT = 0, gearUiT = 0, techUiT = 0;
function loop(ts){
  const t = ts/1000;
  let dt = Math.min(0.05, t - (last || t));
  last = t;
  SFX.media.update(dt);
  restoreGarrisonCamera();
  if($('bigMap').open && (over||boarding||caveRun||$('partyDialog').open))closeBigMap();
  if(observation){
    restoreObservationCamera();
    if(over||boarding||caveRun||!canObserveIsland())endObservation(false);
  }

  const cruisePaused=autoNavPanelPaused();
  scheduleGuides(cruisePaused||boarding||caveRun?0:dt);
  if(over){resetPenguinSail();sealVisit=null}
  if(over||caveRun||boarding){sealButton.hidden=true;sealButton.style.display="none"}
  if(over){
    if(monster?.submergeT) monster.submergeT=0;
    eventScene=null;
    document.body.classList.remove('event-scene');
    SFX.bossMusic(false);
    SFX.updateBgm(0.05);
    render(t);
    requestAnimationFrame(loop);
    return;
  }

  // 接舷只刷新独立战斗画布。洞穴探险由 updateCaveRun 驱动同一个战斗时钟。
  if($('partyDialog').open){ requestAnimationFrame(loop); return; }
  if(caveRun){
    SFX.updateBgm(dt);
    updateCaveRun(dt);drawCaveRun(t);
    requestAnimationFrame(loop);return;
  }
  if(boarding){
    SFX.updateBgm(dt);
    updateBoarding(dt); drawBoarding(t);
    requestAnimationFrame(loop); return;
  }
  // last 已逐帧更新，关闭最后一个面板时不会补算暂停时长。
  if(cruisePaused || (!autoNav && (gearOpen || $('garrisonPanel').open))){
    if(cruisePaused)updateAutoNavHud();
    requestAnimationFrame(loop);
    return;
  }

  findNear();
  if(state._dev){
    if(state._dev.infRes){
      for(const k of Object.keys(state.res)) state.res[k] = 99999;
    }
    if(state._dev.infAmmo && state.up.cannon > 0 && !evPaused()){
      cannonT = 0;
      devAutoFireT -= dt;
      if(devAutoFireT <= 0){
        devAutoFireT = 0.35;
        if(state._dev.aim || true) fireCannon();
      }
    }
  }
  // 相机移动时同步鼠标世界坐标
  mouse.wx = mouse.x + cam.x;
  mouse.wy = mouse.y + cam.y;
  // Boss 战音乐驱动
  SFX.bossMusic(state.docked && state.docked.boss && state.docked.boss.hp > 0
    ? (state.docked.boss.isFinal ? 'final' : 'normal') : false);
  SFX.updateBgm(dt);
  updateAutoNav(dt);
  updateBoat(dt);
  const newSea=markSeaTrail(boat);
  updateConstruction(dt);
  updateCrew(dt);
  updateTorch(dt);
  updateRally(dt);
  updateBeasts(dt);
  updateCampBases(dt);
  updateCannonballs(dt);
  updateShotFeedback(dt);
  tickKegBursts(dt);
  updatePirates(dt);
  updateMonster(dt);
  updateZones(dt);
  updateRings(dt);
  updateVortexes(dt);
  updateShots(dt);
  updateBoatStatus(dt);
  // 拖钩可能刚搭上跳板，本帧剩余世界逻辑也要停下。
  if(boarding){
    drawBoarding(t);
    requestAnimationFrame(loop); return;
  }
  crewSlowT = Math.max(0, crewSlowT - dt);
  fractureCd = Math.max(0, fractureCd - dt);
  updateCrates(dt);
  updateGarrison(dt);
  updateBuildings(dt);
  updateShips(dt);
  updateShipBalls(dt);
  updateWeather(dt);
  if(lightningBolt){
    lightningBolt.life -= dt;
    if(lightningBolt.life <= 0) lightningBolt = null;
  }
  updateTime(dt);
  updateSeal(dt);
  updateEvents(dt);
  updateTutorial(dt);
  updateGarrisonGuide(dt);
  updateLabGuide(dt);
  updateNextIslandGuide();
  updateStory();
  regen(dt);
  consume(dt);
  updatePopulation(dt);
  updateQuests();
  updateResearch(dt);
  checkGoal();
  updateCaveCooldowns(dt);
  for(let i=wake.length-1; i>=0; i--){
    wake[i].life -= dt;
    if(wake[i].life <= 0) wake.splice(i, 1);
  }
  for(let i=floaters.length-1; i>=0; i--){
    floaters[i].life -= dt;
    if(floaters[i].life <= 0){
      if(floaters[i].el) floaters[i].el.remove();
      floaters.splice(i, 1);
    }
  }
  syncFloaters();
  for(let i=flashes.length-1; i>=0; i--){
    flashes[i].life -= dt;
    if(flashes[i].life <= 0) flashes.splice(i, 1);
    else flashes[i].r += dt*20;
  }
  for(let i=traces.length-1; i>=0; i--){
    traces[i].life -= dt;
    if(traces[i].life <= 0) traces.splice(i, 1);
  }
  for(let i=particles.length-1; i>=0; i--){
    const p = particles[i];
    p.x += p.vx*dt; p.y += p.vy*dt;
    p.vx *= (1 - dt*1.5); p.vy *= (1 - dt*1.5);
    p.life -= dt;
    if(p.life <= 0) particles.splice(i, 1);
  }
  if(typeof lightningFlash !== 'undefined') lightningFlash = Math.max(0, lightningFlash - dt);

  // 拖动平移：松手超过1.2秒缓回船位；指针缩放后先保持4秒构图
  if(!observation)pan.zoomHoldT = Math.max(0, pan.zoomHoldT - dt);
  if(!observation && !pan.dragging && pan.zoomHoldT <= 0 && t - pan.lastT > 1.2){
    pan.x -= pan.x * Math.min(1, dt*3);
    pan.y -= pan.y * Math.min(1, dt*3);
  }
  // 渲染相机统一取整：岛体/建筑/树/资源点共享同一基准，消除 ±1px 抖动
  const cf = camFocus();
  cam.x = Math.round(Math.max(0, Math.min(WORLD_W-viewW(), cf.x - viewW()/2 + pan.x)));
  cam.y = Math.round(Math.max(0, Math.min(WORLD_H-viewH(), cf.y - viewH()/2 + pan.y)));
  updateEventScene(dt);
  document.body.classList.toggle('event-scene',!!eventScene);
  document.body.classList.toggle('captain-control', captainControllable());

  if(observation){
    if(boarding||over)endObservation(false);
    else focusObservation();
  }
  spreadIslandPeopleVisuals();
  focusGarrisonCamera();
  updateDolphins(dt);
  updateSeagulls(dt);
  render(t);
  drawMini();
  if($('bigMap').open && (newSea || t-chart.lastDraw>=.2))drawBigMap(t);
  syncRepairPrompts(t);
  updateHUD();
  updatePrompt();
  updateMobileHud();
  if(pinchState) pan.zoomHoldT = Math.max(pan.zoomHoldT, 0.5);

  dockInteractT = Math.max(0, dockInteractT - dt);
  dockUiT += dt;
  if(state.docked && dockUiT > 0.4 && dockInteractT <= 0){
    dockUiT = 0;
    updateDockPanel();
  }
  upUiT += dt;
  if(upOpen && upUiT > 0.5){ upUiT = 0; renderUpPanel(false); }
  gearUiT += dt;
  if(gearOpen && gearUiT > 0.5){ gearUiT = 0; renderGearPanel(false); }
  techUiT+=dt;if(techOpen&&techUiT>.25){techUiT=0;renderTechPanel(false)}
  intelT+=dt;if(intelOpen&&intelT>.5){intelT=0;renderIntelPanel(false)}

  saveT += dt;
  if(saveT > 5){ saveT = 0; save(); }

  requestAnimationFrame(loop);
}
addEventListener('beforeunload', () => { if(!caveRun)save(); });
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&sealVisit&&!caveRun)save();
});
// 真正离开页面才保留已成交的主船物资。往返缓存仍持有整局，背包从不写入存档。
addEventListener('pagehide', e => {
  if(!e.persisted && caveRun?.purchases.length && caveRun.phase!=='result')save();
});
requestAnimationFrame(loop);
