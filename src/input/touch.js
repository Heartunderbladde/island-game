// ================= v4.0 触屏模式、摇杆与双指手势 =================
const INPUT_MODE_KEY = 'island_input_mode';
const touchPts = new Map();
let touchStickId = null, multiGesture = false, pinchState = null, mobileAimAt = -99, mobileAimX = null, mobileAimY = null;
function detectTouchDevice(){
  try{
    const ua = navigator.userAgent || '';
    const mobileUA = /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua) ||
      (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    const mm = q => !!(window.matchMedia && window.matchMedia(q).matches);
    const coarse = mm('(pointer:coarse)'), noHover = mm('(hover:none)');
    return mobileUA || (coarse && noHover) || (coarse && (navigator.maxTouchPoints || 0) > 0 && Math.min(innerWidth, innerHeight) < 820);
  }catch(_){ return false; }
}
function initialMobileMode(){
  try{
    const saved = localStorage.getItem(INPUT_MODE_KEY);
    if(saved === 'touch') return true;
    if(saved === 'pc') return false;
  }catch(_){}
  return detectTouchDevice();
}
function resetTouchControls(){
  touchPts.clear(); multiGesture = false; pinchState = null;
  touchStickId = null; joyX = joyY = 0;
  const st = $('touchStick');
  if(st){ st.classList.remove('active'); $('stickKnob').style.transform = ''; }
}
function setMobileMode(on, persist=false){
  mobileMode = !!on;
  document.body.classList.toggle('mobile-ui', mobileMode);
  document.body.dataset.inputMode = mobileMode ? 'touch' : 'pc';
  $('btnInputMode').textContent = mobileMode ? '⌨ 键鼠' : '📱 触屏';
  $('btnInputMode').title = mobileMode ? '当前触屏界面，点击切换键鼠界面' : '当前键鼠界面，点击切换触屏界面';
  if(!mobileMode){ resetTouchControls(); closeMobileMenu(); $('mBackdrop').classList.remove('show'); }
  if(persist){ try{ localStorage.setItem(INPUT_MODE_KEY, mobileMode ? 'touch' : 'pc'); }catch(_){} }
  tutorialUiSig = '';
}
function toggleInputMode(){
  setMobileMode(!mobileMode, true);
  banner(mobileMode ? '📱 触屏模式：摇杆开船 · 点海面直接开炮 · 双指缩放' : '⌨ 键鼠模式：WASD 移动 · 鼠标瞄准 · 滚轮缩放');
  if(mobileMode) resetTouchControls();
  updateMobileHud();
}
$('btnInputMode').onclick = toggleInputMode;
window.addEventListener('touchstart', () => { if(!mobileMode) setMobileMode(true, false); }, {passive:true});

function updateStickFromEvent(e){
  const st = $('touchStick'), r = st.getBoundingClientRect();
  const cx = r.left + r.width/2, cy = r.top + r.height/2;
  const maxR = r.width * 0.31;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const len = Math.hypot(dx, dy);
  if(len > maxR){ dx = dx/len*maxR; dy = dy/len*maxR; }
  joyX = dx / maxR; joyY = dy / maxR;
  $('stickKnob').style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
  st.classList.add('active');
}
function resetStick(){
  touchStickId = null; joyX = joyY = 0;
  $('touchStick').classList.remove('active');
  $('stickKnob').style.transform = '';
}
$('touchStick').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); SFX.init();
  if(touchStickId !== null && touchStickId !== e.pointerId) return;
  if(!story.seen) return;
  touchStickId = e.pointerId;
  try{ $('touchStick').setPointerCapture(e.pointerId); }catch(_){}
  updateStickFromEvent(e);
});
$('touchStick').addEventListener('pointermove', e => {
  if(e.pointerId !== touchStickId) return;
  e.preventDefault(); updateStickFromEvent(e);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])
  $('touchStick').addEventListener(type, e => { if(e.pointerId === touchStickId) resetStick(); });

function pinchMetrics(){
  const pts = Array.from(touchPts.values()).slice(0, 2);
  if(pts.length < 2) return null;
  const dx = pts[1].x - pts[0].x, dy = pts[1].y - pts[0].y;
  const r = canvas.getBoundingClientRect();
  return {dist: Math.max(8, Math.hypot(dx, dy)), cx: (pts[0].x + pts[1].x)/2, cy: (pts[0].y + pts[1].y)/2,
    nx: r.width ? ((pts[0].x + pts[1].x)/2 - r.left) / r.width : 0.5,
    ny: r.height ? ((pts[0].y + pts[1].y)/2 - r.top) / r.height : 0.5};
}
function startPinch(){
  const m = pinchMetrics(); if(!m) return;
  pinchState = {d0: m.dist, scale0: viewScale, wx: cam.x + m.nx*viewW(), wy: cam.y + m.ny*viewH(), nx: m.nx, ny: m.ny};
  for(const p of touchPts.values()) p.moved = true;
  mouse.inside = false; aimActiveT = 0;
}
function applyPinch(){
  const m = pinchMetrics();
  if(!m || !pinchState) return;
  viewScale = Math.max(0.5, Math.min(2.5, pinchState.scale0 * m.dist / pinchState.d0));
  const newW = viewW(), newH = viewH();
  const cf = camFocus();
  pan.x = pinchState.wx - m.nx*newW - (cf.x - newW/2);
  pan.y = pinchState.wy - m.ny*newH - (cf.y - newH/2);
  pan.x = Math.max(-400, Math.min(400, pan.x));
  pan.y = Math.max(-400, Math.min(400, pan.y));
  pan.lastT = performance.now()/1000;
  pan.zoomHoldT = 4;
  cam.x = Math.round(Math.max(0, Math.min(WORLD_W-newW, cf.x-newW/2+pan.x)));
  cam.y = Math.round(Math.max(0, Math.min(WORLD_H-newH, cf.y-newH/2+pan.y)));
  aimActiveT = 0;
}
canvas.addEventListener('touchstart', e => {
  e.preventDefault(); SFX.init(); closeMobileMenu();
  if(!mobileMode) setMobileMode(true, false);
  const now = performance.now();
  for(const t of e.changedTouches){
    touchPts.set(t.identifier, {x:t.clientX, y:t.clientY, sx:t.clientX, sy:t.clientY, t:now, moved:false});
    if(touchPts.size < 2) updateMouseFromClient(t.clientX, t.clientY, true);
  }
  if(touchPts.size >= 2){ multiGesture = true; startPinch(); }
  else { mobileAimAt = now/1000; mobileAimX = mouse.wx; mobileAimY = mouse.wy; }
}, {passive:false});
canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  for(const t of e.changedTouches){
    const p = touchPts.get(t.identifier); if(!p) continue;
    p.x = t.clientX; p.y = t.clientY;
    if(Math.hypot(p.x-p.sx, p.y-p.sy) > 12) p.moved = true;
  }
  if(touchPts.size >= 2){ if(!multiGesture){ multiGesture = true; startPinch(); } else applyPinch(); }
  else if(touchPts.size === 1){
    const p = touchPts.values().next().value;
    updateMouseFromClient(p.x, p.y, true); mobileAimAt = performance.now()/1000;
    mobileAimX = mouse.wx; mobileAimY = mouse.wy;
  }
}, {passive:false});
function endCanvasTouches(e, cancelled=false){
  e.preventDefault();
  const now = performance.now(), ended = Array.from(e.changedTouches);
  const singleBefore = touchPts.size === 1 && !multiGesture;
  let tap = null;
  if(singleBefore){
    const t0 = ended[0], p = touchPts.get(t0.identifier);
    if(p && !p.moved && now - p.t <= 450 && Math.hypot(t0.clientX-p.sx, t0.clientY-p.sy) <= 20) tap = {x:t0.clientX, y:t0.clientY};
  }
  for(const t of ended) touchPts.delete(t.identifier);
  if(touchPts.size >= 2) startPinch();
  else if(touchPts.size === 1){
    pinchState = null;
    const p = touchPts.values().next().value;
    updateMouseFromClient(p.x, p.y, true);
  } else {
    pinchState = null;
    mouse.inside = false;
    if(!cancelled && !multiGesture) tap && handleTouchTap(tap.x, tap.y);
    if(touchPts.size === 0) multiGesture = false;
  }
}
function moveBuildingPointer(x,y,confirm){
  updateMouseFromClient(x,y,false);
  const point=buildingMove.point={x:Math.round(mouse.wx),y:Math.round(mouse.wy)};
  if(confirm)placeMovedBuilding(point);
}
canvas.addEventListener('pointermove',e=>{
  if(buildingMove && e.isPrimary)moveBuildingPointer(e.clientX,e.clientY,false);
});
canvas.addEventListener('pointerdown',e=>{
  if(!buildingMove || e.pointerType==='touch' || e.button!==0)return;
  e.preventDefault();e.stopImmediatePropagation();
  moveBuildingPointer(e.clientX,e.clientY,true);
},true);
function handleTouchTap(x, y){
  if(buildingMove)return moveBuildingPointer(x,y,true);
  if(boarding || captainNameModalOpen || upOpen || gearOpen || techOpen || loreOpen || intelOpen) return;
  updateMouseFromClient(x, y, false);
  if(!mobileModalOpen() && castLasso(true)) return;
  const site=buildSiteHitAt(mouse.x,mouse.y);
  if(site){ handleBuildSiteClick(site.o,site.s); return; }
  if(mobileModalOpen()) return;
  const prompt = repairPromptAt(mouse.x, mouse.y);
  if(prompt){ repairBuilding(prompt.o, prompt.b); syncRepairPrompts(performance.now()/1000); return; }
  if(captainOnIsland()){ if(captainControllable()) captainAttack(); return; }
  if(!state.up.cannon) return;
  aimActiveT = 0.45; aimFireT = 0.45; mobileAimAt = performance.now()/1000;
  fireCannon();
}
canvas.addEventListener('touchend', e => endCanvasTouches(e, false), {passive:false});
canvas.addEventListener('touchcancel', e => endCanvasTouches(e, true), {passive:false});
canvas.addEventListener('contextmenu', e => e.preventDefault());

function closeMobileMenu(){
  const mp = $('mMenuPanel');
  if(mp) mp.classList.remove('open');
  $('mMenuBtn').setAttribute('aria-expanded', 'false');
}
function mobileModalOpen(){
  return !!(upOpen || gearOpen || techOpen || loreOpen || intelOpen || $('garrisonPanel').open || $('dockPanel').style.display === 'block');
}
function mobileCloseModals(){
  $('garrisonPanel').close();
  upOpen = false; gearOpen = false; techOpen = false; loreOpen = false; intelOpen = false;
  for(const id of ['upPanel','gearPanel','techPanel','lorePanel','intelPanel']) $(id).style.display = 'none';
  $('dockPanel').style.display = 'none';
  dockInteractT = 3;
  refreshEventPanel(true); tutorialUiSig = ''; updateMobileHud();
}
function mobilePanelAction(kind){
  if(!mobileMode || !story.seen) return;
  SFX.init(); closeMobileMenu();
  if(kind === 'up'){ const was = upOpen; mobileCloseModals(); if(!was) toggleUpPanel(); }
  else if(kind === 'gear'){ const was = gearOpen; mobileCloseModals(); if(!was) toggleGearPanel(); }
  else if(kind === 'tech'){ const was = techOpen; mobileCloseModals(); if(!was) toggleTechPanel(); }
  else if(kind === 'lore'){ const was = loreOpen; mobileCloseModals(); if(!was) toggleLore(); }
  else if(kind === 'island'){ if(state.docked){ const was = $('dockPanel').style.display === 'block'; mobileCloseModals(); if(!was) toggleDockPanel(); } }
  else if(kind === 'intel'){ const was = intelOpen; mobileCloseModals(); if(!was) toggleIntelPanel(); }
  refreshEventPanel(true); tutorialUiSig = ''; updateMobileHud();
}
$('mMenuBtn').onclick = e => {
  e.stopPropagation();
  if(mobileModalOpen() || !story.seen) return;
  const open = !$('mMenuPanel').classList.contains('open');
  $('mMenuPanel').classList.toggle('open', open);
  $('mMenuBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
};
$('mMenuPanel').addEventListener('click', e => {
  const b = e.target.closest('button[data-mmenu]');
  if(!b) return;
  const k = b.dataset.mmenu;
  closeMobileMenu();
  if(k === 'close') return;
  if(k === 'guide'){ banner('左下摇杆开船 · 装好船炮后直接点海面，点哪往哪打 · 双指捏合缩放 · 靠近岛会出现「停靠」'); return; }
  mobilePanelAction(k);
});
$('mBackdrop').addEventListener('click', () => { mobileCloseModals(); });
$('mDock').onclick = () => {
  if(!mobileMode || !story.seen) return;
  SFX.init(); resetStick(); mobileCloseModals();
  if(!state.docked && !nearIsl) return;
  toggleDock(); refreshEventPanel(true); updateMobileHud();
};
$('mIsland').onclick = () => mobilePanelAction('island');
$('mMed').onclick = () => { closeMobileMenu(); useMedkit(); updateMobileHud(); };
$('mKeg').onclick = () => { closeMobileMenu(); useKeg(); updateMobileHud(); };
$('mFix').onclick = () => { closeMobileMenu(); useFixkit(); updateMobileHud(); };
$('mTorch').onclick = () => { closeMobileMenu(); $('btnTorch').onclick(); updateMobileHud(); };
$('mAudio').onclick = () => { $('btnAudio').onclick(); setTxt($('mAudio'), '音频 '+$('btnAudio').textContent); };
$('mInput').onclick = () => { closeMobileMenu(); toggleInputMode(); };
function setTxt(el, text){ if(el && el.textContent !== text) el.textContent = text; }
function syncMobileCloseX(){
  for(const id of ['dockPanel','upPanel','gearPanel','techPanel','lorePanel','intelPanel']){
    const p = $(id), x = p.querySelector('.closeX');
    if(!x) continue;
    if(!mobileMode){
      if(x.dataset.mobileFixed){
        x.style.position = ''; x.style.left = ''; x.style.top = ''; x.style.right = ''; x.style.float = ''; x.style.margin = '';
        delete x.dataset.mobileFixed;
      }
      continue;
    }
    if(p.style.display !== 'block') continue;
    const lx = Math.round(p.clientWidth - 44) + 'px', ty = Math.round(p.scrollTop + 8) + 'px';
    x.style.position = 'absolute'; x.style.float = 'none'; x.style.margin = '0'; x.style.right = 'auto';
    if(x.style.left !== lx) x.style.left = lx;
    if(x.style.top !== ty) x.style.top = ty;
    x.dataset.mobileFixed = '1';
  }
}
function updateMobileHud(){
  syncMobileCloseX();
  if(!mobileMode) return;
  const modal = mobileModalOpen();
  $('mBackdrop').classList.toggle('show', modal && story.seen);
  if(modal || !story.seen) closeMobileMenu();
  const showContext = story.seen && !modal && (state.docked || !!nearIsl);
  $('mDock').style.display = showContext ? 'block' : 'none';
  $('mIsland').style.display = showContext && !!state.docked && !rally.active ? 'block' : 'none';
  setTxt($('mDock'), captainReadyToLand()?'下船':state.docked ? (rally.active ? '登船中' : '起航') : '停靠');
  const islandOpen = !!state.docked && $('dockPanel').style.display === 'block';
  $('mIsland').setAttribute('aria-pressed', islandOpen ? 'true' : 'false');
  setTxt($('mMed'), '药包×'+state.items.medkit); $('mMed').disabled = state.items.medkit <= 0;
  setTxt($('mKeg'), '炸药×'+state.items.keg); $('mKeg').disabled = state.items.keg <= 0;
  const repair=hullRepairQuote();
  setTxt($('mFix'),state.items.fixkit?'修理×'+state.items.fixkit:!repair.needed?'船体完好':repair.wood?'修船 '+repair.wood+'木':'修船缺木');
  $('mFix').disabled = !repair.needed || (!state.items.fixkit && !repair.wood);
  setTxt($('mTorch'), '火把:'+(state.torchMode ? '开' : '关'));
  setTxt($('mAudio'), '音频 '+$('btnAudio').textContent);
}
setMobileMode(initialMobileMode(), false);

let hitMarkerT = 0;
function updateShotFeedback(dt){
  hitMarkerT=Math.max(0,hitMarkerT-dt);aimActiveT=Math.max(0,aimActiveT-dt);aimFireT=Math.max(0,aimFireT-dt);
  const tick=e=>{if(e){e.flashT=Math.max(0,(e.flashT||0)-dt);e.hpFlashT=Math.max(0,(e.hpFlashT||0)-dt)}};
  pirates.forEach(tick);tick(monster);for(const o of islands){o.beasts.forEach(tick);tick(o.boss)}
}
function drawHitFlash(e,x,y,r){if(e&&e.flashT>0){ctx.save();ctx.globalAlpha=Math.min(0.65,e.flashT*3);ctx.fillStyle='#fff';ell(x,y-3,r,r*0.7);ctx.restore()}}
function cannonHitFeedback(hit,dealt,x,y){
  const kind=hit.isPirate?'hull':hit.isMonster?'sea':'hide';
  cannonBurst(kind,x,y,{strong:hit.boss||hit.isBoss,lethal:hit.hp<=0});
  hitMarkerT=0.28;hit.flashT=0.22;hit.hpFlashT=1.2;
  flashes.push({x,y,r:8,life:0.35,color:'255,230,150'});
  sparkBurst(x,y,'#ffd94a',8);
  SFX.play('hit');
}
