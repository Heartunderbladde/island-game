// ================= 船炮 / 海盗 / 海怪 =================
const cannonballs = [];
const pballs = [];
const pirates = [];
const FIRST_PIRATE_DELAY = 300; // 开局至少 5 分钟才出现首个自然海盗
let cannonT = 0, pirateT = FIRST_PIRATE_DELAY, lastFireT = 0, aimActiveT = 0, aimFireT = 0;
const FIRST_MONSTER_DELAY = 300; // 开局至少 5 分钟才出现首个自然海怪
let monster = null, monsterT = FIRST_MONSTER_DELAY;
const mouse = {x: VW/2, y: VH/2, wx: WORLD_W/2, wy: WORLD_H/2, inside: false, leftHeld: false};
const repairPromptHits = [], repairPromptEls = new Map();
function updateMouseFromClient(clientX, clientY, activateAim=true){
  const r = canvas.getBoundingClientRect();
  if(!r.width || !r.height) return;
  mouse.inside = true;
  mouse.x = (clientX - r.left) * viewW() / r.width;
  mouse.y = (clientY - r.top) * viewH() / r.height;
  mouse.wx = mouse.x + cam.x;
  mouse.wy = mouse.y + cam.y;
  if(activateAim) aimActiveT = 0.45;
}
canvas.addEventListener('mousemove', e => updateMouseFromClient(e.clientX, e.clientY));
canvas.addEventListener('mouseleave',()=>{mouse.inside=false});
// 鼠标拖动平移视角（右键/中键拖动，松手后缓回船位）
const pan = {x: 0, y: 0, dragging: false, lastT: 0, zoomHoldT: 0};
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('mousedown', e => {
  if(boarding) return;
  if(e.button === 0){
    updateMouseFromClient(e.clientX,e.clientY,true);
    if(castLasso(true)) return;
    const prompt=repairPromptAt(mouse.x,mouse.y);
    if(prompt){
      e.preventDefault();e.stopPropagation();repairBuilding(prompt.o,prompt.b);syncRepairPrompts(performance.now()/1000);return;
    }
    const site=buildSiteHitAt(mouse.x,mouse.y);
    if(site){ handleBuildSiteClick(site.o,site.s); return; }
    if(captainOnIsland()){
      if(captainControllable()){ mouseLeftHeld = true; captainAttack(); }
    } else {
      // 甲板/海面：按住左键持续开炮；船长登岛时左键只控制船长
      mouse.leftHeld = true;
      aimActiveT=0.45;aimFireT=0.45;fireCannon();
    }
  }else { pan.dragging = true; pan.zoomHoldT = 0; pan.lastT = performance.now()/1000; }
});
addEventListener('mousemove', e => {
  if(!pan.dragging) return;
  if(Math.abs(e.movementX) + Math.abs(e.movementY) >= 2) tutorial.panTried = true;
  pan.x -= e.movementX / viewScale;
  pan.y -= e.movementY / viewScale;
  const m = 400;
  pan.x = Math.max(-m, Math.min(m, pan.x));
  pan.y = Math.max(-m, Math.min(m, pan.y));
  pan.lastT = performance.now()/1000;
});
addEventListener('mouseup', e => {
  pan.dragging = false;
  if(!e || e.button === 0){ mouseLeftHeld = false; mouse.leftHeld = false; }
});
function updateAutoFire(){
  if(!(mouse.leftHeld || keys.Space) || !story.seen || over || boarding) return;
  // 登岛后左键/空格属于船长操控，不应再触发船炮连射
  if(captainOnIsland()) return;
  if(captainNameModalOpen) return;
  if(upOpen || gearOpen || loreOpen || techOpen || intelOpen || (mobileMode && mobileModalOpen())) return;
  fireCannon(); // fireCannon 内部按 cannonCd() 判定冷却，等价完美手速连点
}
function fireCannon(){
  if(observation || !state.up.cannon || cannonT > 0 || boarding) return;
  aimActiveT=0.45;aimFireT=0.45;
  // 手动瞄准：朝鼠标指针方向发射（dev 模式下可自动锁定最近敌人）
  let tx = mouse.wx, ty = mouse.wy;
  if(state._dev && (state._dev.aim || state._dev.infAmmo)){
    let best = 1e9, foe = null;
    const cands = [];
    for(const o of islands){
      for(const b of o.beasts) if(b.hp>0)cands.push(b);
      if(o.boss&&o.boss.hp>0)cands.push(o.boss);
    }
    for(const p of pirates) if(p.hp > 0) cands.push(p);
    if(monster && monster.state === 'active') cands.push(monster);
    for(const f of cands){
      const d = Math.hypot(f.x-boat.x, f.y-boat.y);
      if(d < best){ best = d; foe = f; }
    }
    if(foe){ tx = foe.x; ty = foe.y; }
  }
  const a = Math.atan2(ty - boat.y, tx - boat.x);
  cannonT = cannonCd();
  lastFireT = 0.12;
  cannonballs.push({x: boat.x, y: boat.y, dx: Math.cos(a), dy: Math.sin(a),
                    speed: ordinaryCannonSpeed(110), traveled: 0, range: 150});
  cannonMuzzle(a);
  SFX.play('cannon');
}

