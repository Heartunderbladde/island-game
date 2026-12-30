// ================= 输入 =================
const keys = {};
let mouseLeftHeld = false;
let mobileMode = false, joyX = 0, joyY = 0;
let upOpen = false, upSig = '';
let gearOpen = false, gearSig = '';
function isEditableInputTarget(t){
  if(!t || !t.tagName) return false;
  const tag = String(t.tagName).toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable === true;
}
function clearManualControls(){
  for(const k of Object.keys(keys)) delete keys[k];
  joyX = 0; joyY = 0; mouseLeftHeld = false;
  if(typeof mouse !== 'undefined') mouse.leftHeld = false;
  if(typeof resetTouchControls === 'function') resetTouchControls();
}
function resetInputState(){
  clearManualControls();
  boat.vx = 0; boat.vy = 0;
}
function isMapShortcut(e){
  return e.code==='KeyM' && !e.isComposing && !e.ctrlKey && !e.altKey && !e.metaKey &&
    !e.defaultPrevented && !isEditableInputTarget(e.target);
}
addEventListener('keydown', e => {
  if($('bigMap').open){
    e.stopImmediatePropagation();
    if(e.code==='Escape'||isMapShortcut(e)){e.preventDefault();if(!e.repeat)closeBigMap()}
    else if(e.target===$('chartCanvas'))chartKey(e);
    else if(!['Tab','Enter'].includes(e.code))e.preventDefault();
    return;
  }
  if(!observation){
    if(isMapShortcut(e) && !e.repeat){
      openBigMap();
      if($('bigMap').open){e.preventDefault();e.stopImmediatePropagation()}
    }
    return;
  }
  e.stopImmediatePropagation();
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)endObservation()}
  else if(!['Tab','Enter'].includes(e.code))e.preventDefault();
},true);
addEventListener('keydown', e => {
  if($('partyDialog').open) return;
  if(buildingMove && e.code==='Escape'){
    e.preventDefault();if(!e.repeat)endBuildingMove(true);
    return;
  }
  if(caveRun || boarding){
    // 保留手动接管意图，接舷期间航路本身仍保持冻结。
    if(autoNav && boarding && !boarding.cave && !caveRun &&
       ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
      boarding.cancelRoute=true;
    }
    if(e.code==='Digit1'){e.preventDefault();if(!e.repeat && (caveRun || boarding.cave))useMedkit()}
    if(e.code==='Escape') e.preventDefault();
    return;
  }
  if(captainNameModalOpen){
    if(e.code === 'Escape'){ e.preventDefault(); closeCaptainNameModal(false); }
    return;
  }
  if(isEditableInputTarget(e.target)){
    const tag = e.target && e.target.tagName ? String(e.target.tagName).toUpperCase() : '';
    if(tag === 'SELECT' && ['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
      try{ e.target.blur(); }catch(_){} // 下拉框聚焦时按 WASD 字母：移焦并照常移动角色/船
    } else return;
  }
  if(e.code==='KeyM')return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) cancelAutoNav(true);
  if(!e.altKey && !e.ctrlKey && !e.metaKey && story.seen && !over && !boarding){
    const section = sectionKeys[e.code];
    if(section || e.code==='Tab' || (e.code==='Escape' && $('mMenuPanel').classList.contains('open'))){
      e.preventDefault();
      if(!e.repeat){
        if(section) openSection(section);
        else if(e.code==='Tab') toggleFunctionBar();
        else closeMobileMenu();
      }
      return;
    }
  }
  if(!e.repeat){
    if(e.code === 'KeyF') castLasso();
    if(e.code === 'KeyE') toggleDock();
    if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyR'||e.code==='KeyQ')) interactSeal(e.code==='KeyQ');
  }
  if(e.code === 'Escape'){ e.preventDefault(); if(!e.repeat) closeTopLayerByEsc(); }
  if(e.code === 'Space'){ if(!captainOnIsland()) fireCannon(); }
  if(e.code === 'Digit1') useMedkit();
  if(e.code === 'Digit2') useKeg();
  if(e.code === 'Digit3' && !e.repeat) useFixkit();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => resetInputState());
addEventListener('pagehide', () => resetInputState());
document.addEventListener('visibilitychange', () => { if(document.hidden) resetInputState(); });
const sectionKeys = {};
for(const button of document.querySelectorAll('.mMenuGrid button')){
  sectionKeys['Key'+button.getAttribute('aria-keyshortcuts')]=button.dataset.mmenu;
  drawSectionArt(button);
}
$('btnIntel').onclick = e => { e.stopPropagation(); openSection('intel'); };

// 音频三态：全开 → 仅音效 → 全关（本地记忆，不进存档）
const AUDIO_MODES = [
  {sfx: true, music: true, icon: '🔊', txt: '🔊 音频全开'},
  {sfx: true, music: false, icon: '🔈', txt: '🔈 仅音效（音乐关）'},
  {sfx: false, music: false, icon: '🔇', txt: '🔇 全部静音'}
];
function syncAudioBtn(){
  const i = !SFX.pref.sfx ? 2 : (SFX.pref.music ? 0 : 1);
  $('btnAudio').textContent = AUDIO_MODES[i].icon+' 音频';
}
$('btnAudio').onclick = () => {
  const cur = !SFX.pref.sfx ? 2 : (SFX.pref.music ? 0 : 1);
  const m = AUDIO_MODES[(cur + 1) % AUDIO_MODES.length];
  SFX.init();
  SFX.setSfx(m.sfx); SFX.setMusic(m.music);
  syncAudioBtn();
  banner(m.txt);
};
syncAudioBtn();

// 交互宽限：用户点按/改选下拉后 3 秒内暂停面板重绘，选择不再被打断
let dockInteractT = 0;
$('dockPanel').addEventListener('pointerdown', () => dockInteractT = 3);
$('dockPanel').addEventListener('change', () => dockInteractT = 3);
// 停靠面板统一事件委托：按钮点击经父级派发，周期重绘也不会丢
$('dockPanel').addEventListener('click', e => {
  const pickRow = e.target.closest('.row.pick');
  if(pickRow){
    const k = pickRow.dataset.k;
    if(prio[k] === 'normal'){
      Object.keys(prio).forEach(j => prio[j] = prio[j] === 'top' ? 'normal' : prio[j]);
      prio[k] = 'top';
    } else if(prio[k] === 'top') prio[k] = 'ban';
    else prio[k] = 'normal';
    refreshGatherers();
    save();
    updateDockPanel(true);
    return;
  }
  const btn = e.target.closest('button');
  if(!btn || btn.disabled) return;
  if(btn.id === 'dockClose'){ closeSingleEscPanel($('dockPanel')); return; }
  const o = state.docked;
  if(!o) return;
  const d = btn.dataset;
  if(d.move!==undefined)return beginBuildingMove(o,o.buildings[+d.move]||d.move);
  if(d.g) return toggleGoal(d.g);
  if(d.repair !== undefined) return repairBuilding(o,o.buildings[+d.repair]);
  if(d.b) return build(o, d.b);
  if(d.up !== undefined) return upgradeBuilding(o, +d.up);
  if(d.dem !== undefined) return demolishBuilding(o, +d.dem);
  if(d.scrap !== undefined) return scrapShip(+d.scrap);
  if(d.dockDem !== undefined) return demolishDock(o);
  if(d.ws) return buildWorkshop(o, d.ws);
  if(d.wsDem !== undefined) return demolishWorkshop(o, d.wsDem);
  if(d.heal!==undefined)return healAtClinic(o);
  if(d.forge){
    const pr = d.forge.split(':');
    return forgeGear(o, pr[0] === 'musket' ? 'armory' : 'smithy', pr[0], +pr[1]);
  }
  if(btn.id === 'btnGarr') return leaveGarrison();
  if(btn.id === 'btnGarrOut') return withdrawGarrison();
  if(btn.id === 'btnDock') return buildDock(o);
  if(btn.id === 'btnShip') return buildShip(o);
});
$('dockPanel').addEventListener('keydown', e => {
  if((e.code === 'Enter' || e.code === 'Space') && e.target.classList.contains('row')){
    e.preventDefault(); e.stopPropagation(); e.target.click();
  }
});
$('itMed').onclick = () => useMedkit();
$('itKeg').onclick = () => useKeg();
$('itFix').onclick = () => useFixkit();
