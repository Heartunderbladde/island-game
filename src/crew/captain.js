// ================= 船员 =================
const crew = [];
// 离岸时 crew 会清空，计时独立于岛上的人物。null 为正常，0 为已恢复待下船。
const CAPTAIN_REST_SECONDS=10;
let captainRestLeft=null;
function captainReadyToLand(){
  return captainRestLeft===0 && !rally.active && !!captainUnit()?.aboard;
}
function updateCaptainRest(dt){
  if(captainRestLeft===null)return;
  captainRestLeft=Math.max(0,captainRestLeft-dt);
  if(captainRestLeft<1e-8)captainRestLeft=0;
  const c=captainUnit();
  if(!c){
    if(!captainRestLeft)captainRestLeft=null;
    return;
  }
  c.hp=crewMaxHp(c)*(1-captainRestLeft/CAPTAIN_REST_SECONDS);
  c.x=boat.x;c.y=boat.y;c.aboard=true;c.hidden=true;c.st='aboard';
}
// ================= 船长上岸：玩家 WASD/摇杆控制移动、左键/触摸武器攻击、不采集、E 集结回船 =================
function captainUnit(){
  if(!state.docked) return null;
  return crew.find(c => c && c.isCaptain) || null;
}
function captainOnIsland(){
  if(!state.docked) return false;
  const c = captainUnit();
  return !!(c && !c.aboard && !c.rallyBoarded && !c.hidden);
}
function captainControllable(){
  if(!captainOnIsland() || rally.active) return false;
  const c = captainUnit();
  return c.st !== 'lasso' && c.st !== 'rally' && c.hp > 0 && !['down','injured','rest'].includes(c.st);
}
function camFocus(){
  if(state.docked?.antarctica){
    const p=captainOnIsland()?captainUnit():boat;
    return {x:(p.x+antarctica.x)/2,y:(p.y+antarctica.y)/2};
  }
  if(captainOnIsland()){ const c = captainUnit(); return {x: c.x, y: c.y}; }
  return {x: boat.x, y: boat.y};
}
function captainSpawnPoint(o, lp){
  if(!o) return {x: lp.x, y: lp.y};
  const baseAng = Math.atan2(o.y - lp.y, o.x - lp.x);
  let fallback = null, bestOpen = -1;
  const offsets = [0, 6, 12, 18, 26, 34, 42];
  for(const dist of offsets){
    for(const da of [0, 0.45, -0.45, 0.9, -0.9]){
      const a = baseAng + da;
      const x = lp.x + Math.cos(a)*dist, y = lp.y + Math.sin(a)*dist;
      if(!insideIsland(o, x, y)) continue;
      let open = 0;
      for(let k=0;k<8;k++){ const ka = k*Math.PI/4; if(insideIsland(o, x + Math.cos(ka)*9, y + Math.sin(ka)*9)) open++; }
      if(open > bestOpen){ bestOpen = open; fallback = {x, y}; }
      if(open >= 7) return {x, y}; // 选开阔上岸点，避开窄岸条
    }
  }
  return fallback || {x: lp.x, y: lp.y};
}
function initCaptainAshore(c, o){
  captainPauses.delete(c);
  const lp = o ? crewLanding(o) : {x: boat.x, y: boat.y};
  const sp = captainSpawnPoint(o, lp);
  c.isCaptain = true; c.aboard = false; c.rallyBoarded = false;
  c.swing = c.punch = null;
  c.x = sp.x; c.y = sp.y; c.tx = sp.x; c.ty = sp.y;
  c.carry = null; c.pick = null; c.pk = null; c.target = null; c.hidden = false;
  c.delay = 0.1; c.st = 'shore'; c.atkT = 0; c.aimAngle = boat.angle || 0; c.faceDir = 1; c.walking = false;
  c.reachedLanding = true; c.crossing = false; c.route = null; c.stuckT = 0;
}
function captainTargets(o){
  const list = o.beasts.filter(b => b && b.hp > 0);
  if(o.boss && o.boss.hp > 0) list.push(o.boss);
  for(const b of o.campBuildings || []) if(b.hp > 0) list.push(b);
  return list;
}
// 一次攻击只结算一次，动画不重复扣血。
const CAPTAIN_SWING = {duration:0.26, halfAngle:1.2, extraReach:17};
function inCaptainSwing(s,b){
  const dx=b.x-s.x,dy=b.y-s.y;
  return Math.hypot(dx,dy)<=s.reach && Math.abs(angDiff(s.ang,Math.atan2(dy,dx)))<=CAPTAIN_SWING.halfAngle;
}
const CAPTAIN_PUNCH_DURATION=.25;
function captainAttack(){
  if(!captainControllable()) return false;
  const c = captainUnit();
  if((c.atkT || 0) > 0) return false;
  const pause=captainPauses.get(c);
  if(pause){pause.elapsed=0;pause.action=null;}
  const o = state.docked, w = crewWeapon(c);
  let tx = mouse.wx, ty = mouse.wy;
  if(!mouse.inside || !Number.isFinite(tx) || !Number.isFinite(ty)){
    // 键盘/手柄未指鼠标时：优先朝范围内最近敌人或移动朝向攻击
    let nb = null, bd = Infinity;
    for(const b of captainTargets(o)){ const d = Math.hypot(b.x - c.x, b.y - c.y); if(d < bd){ bd = d; nb = b; } }
    if(nb){ tx = nb.x; ty = nb.y; }
    else { tx = c.x + Math.cos(c.aimAngle || 0)*40; ty = c.y + Math.sin(c.aimAngle || 0)*40; }
  }
  const originY=c.y-2, ang = Math.atan2(ty-originY,tx-c.x);
  c.swing = c.punch = null;
  c.aimAngle = ang; c.faceDir = Math.cos(ang) >= 0 ? 1 : -1;
  const targets = captainTargets(o);
  if(isRangedWeapon(w)){
    const range = w.range || 72, cd = crewAtkCd(c);
    c.atkT = cd;
    const cosA = Math.cos(ang), sinA = Math.sin(ang);
    let best = null, bestProj = Infinity;
    for(const b of targets){
      const dx = b.x - c.x, dy = b.y - (c.y - 2);
      const proj = dx*cosA + dy*sinA, perp = Math.abs(dx*sinA - dy*cosA);
      if(proj >= -4 && proj <= range + 4 && perp <= 11 && proj < bestProj){ best = b; bestProj = proj; }
    }
    if(!best){
      for(const b of targets){
        const d = Math.hypot(b.x - c.x, b.y - c.y), da = Math.abs(angDiff(ang, Math.atan2(b.y - (c.y - 2), b.x - c.x)));
        if(d <= range + 4 && da <= 0.38){ if(!best || da < best._aimDa){ best = b; best._aimDa = da; } }
      }
    }
    const endX = best ? best.x : c.x + cosA * range, endY = best ? best.y : (c.y - 2) + sinA * range;
    if(w.type==='watergun'){
      watergunShot(c,endX,endY,!!best);
    }else{
      const col = RARITIES[w.rarity].color;
      traces.push({x1:c.x + cosA*5, y1:c.y - 3 + sinA*5, x2:endX, y2:endY, life:0.14, color:col});
      markMusketShot(c,traces.at(-1),cosA,sinA);
      flashes.push({x:c.x + cosA*8, y:c.y - 3 + sinA*8, r:4, life:0.12, color:'255,220,120'});
      SFX.play('hit');
    }
    if(best){
      if(best.isCampBuilding){ damageCampBuilding(o, best, crewAtk(c), c); return true; }
      crewHitEnemy(best, crewAtk(c), w, c);
      if(w.type!=='watergun')flashes.push({x:best.x, y:best.y, r:4, life:0.2, color:'255,220,120'});
      if(best.hp <= 0) beastDeath(o, best);
    }
    return true;
  }
  // 近战武器或空手近战
  const bare = !w, sword = w?.type==='sword';
  const reach = sword ? (w.range || 6) + CAPTAIN_SWING.extraReach : bare ? 21 : 18, cd = w ? w.cd : 0.45;
  c.atkT = cd;
  const raw = w ? crewAtk(c) : Math.max(2, crewDmg());
  const col = w ? RARITIES[w.rarity].color : '#f0e0b8';
  if(sword){
    // 结算后船长可以继续移动，刀光仍留在本次命中的世界坐标。
    c.swing = {age:0, x:c.x, y:originY, ang, reach, color:col, direction:c.faceDir};
  }else{
    if(bare)c.punch={age:0,direction:c.faceDir};
    const ex = c.x + Math.cos(ang)*reach*0.85, ey = (c.y - 2) + Math.sin(ang)*reach*0.85;
    traces.push({x1:c.x + Math.cos(ang)*3, y1:(c.y - 3) + Math.sin(ang)*3, x2:ex, y2:ey, life:0.14, color:col});
  }
  if(bare && !c._bareTip){ c._bareTip = true; floatText(c.x, c.y - 18, '空手近战（装备长剑/火枪更强）', '#d8e4f0'); }
  let hitAny = false;
  for(const b of targets){
    if(sword){
      if(!inCaptainSwing(c.swing,b))continue;
    }else{
      const d=Math.hypot(b.x-c.x,b.y-c.y);
      if(d>reach || (d>8 && Math.abs(angDiff(ang,Math.atan2(b.y-originY,b.x-c.x)))>1.15))continue;
    }
    hitAny = true;
    if(b.isCampBuilding){ damageCampBuilding(o, b, raw, c); continue; }
    crewHitEnemy(b, raw, w, c);
    flashes.push({x:b.x, y:b.y, r:4, life:0.2, color:'255,220,120'});
    if(b.hp <= 0) beastDeath(o, b);
  }
  if(hitAny) SFX.play('hit');
  else if(bare) SFX.play('punchMiss');
  return true;
}
function captainStep(o, c, nx, ny){
  const dx = nx - c.x, dy = ny - c.y;
  if(!dx && !dy) return;
  const tryMove = (mx, my) => {
    if(insideIsland(o, c.x + mx, c.y + my)){ c.x += mx; c.y += my; return true; }
    return false;
  };
  // 分成两个半步做纯目标点判定滑动：贴岸/转角自动沿可走方向滑移，绝不瞬移到非陆地
  for(let s=0;s<2;s++){
    const px = dx*0.5, py = dy*0.5;
    if(tryMove(px, py)) continue;
    if(tryMove(px*0.6, py)) continue;
    if(tryMove(px, py*0.6)) continue;
    if(tryMove(px, 0)) continue;
    if(tryMove(0, py)) continue;
    if(tryMove(px*0.5, 0)) continue;
    tryMove(0, py*0.5);
  }
}
// 仅推进上岸待机的视觉时钟，不把动作写进人物或存档。
const captainPauses=new WeakMap();
function captainCanPause(c,o,m){
  if(!o || c.st!=='shore' || c.walking || c.swing || c.punch || c.atkT>0 ||
     !captainControllable() || c.x!==m.x || c.y!==m.y || c.hp<m.hp)return false;
  const nearby=b=>b && b.hp>0 && (b.aggro || b.provokeT>0 || b.isRaider || b.isCampPirate || b.isBoss) &&
    Math.hypot(b.x-c.x,b.y-c.y)<90;
  return !o.beasts.some(nearby) && !nearby(o.boss);
}
function advanceCaptainPause(c,o,dt){
  let m=captainPauses.get(c);
  if(!m){
    m={x:c.x,y:c.y,hp:c.hp,elapsed:0,next:'pipe',action:null};
    captainPauses.set(c,m);
  }
  if(!captainCanPause(c,o,m)){
    m.elapsed=0;m.action=null;
  }else{
    m.elapsed+=dt;
    if(m.elapsed>=8){
      m.elapsed=0;m.action=null;
    }else if(!m.action && m.elapsed>=3){
      m.action=m.next;
      m.next=m.next==='pipe'?'ukulele':'pipe';
    }
  }
  m.hp=c.hp;m.x=c.x;m.y=c.y;
}
function captainPausePose(c){
  const m=captainPauses.get(c);
  if(!m?.action)return null;
  // 战斗结算可能在本帧船长更新之后，绘制前也检查一次。
  if(!captainCanPause(c,state.docked,m)){
    m.elapsed=0;m.action=null;
    return null;
  }
  return {action:m.action,age:m.elapsed-3};
}
function updateCaptainAshore(c, o, dt){
  if(c.st!=='shore' || c.hp<=0)captainPauses.delete(c);
  if(c.punch && ((c.punch.age+=dt)>=CAPTAIN_PUNCH_DURATION || !captainControllable() || crewWeapon(c))) c.punch=null;
  if(c.swing && ((c.swing.age+=dt)>=CAPTAIN_SWING.duration || !captainControllable() || crewWeapon(c)?.type!=='sword')) c.swing=null;
  c.carry = null; c.pick = null; c.pk = null; c.target = null; // 不采集也不自动追敌
  c.atkT = Math.max(0, (c.atkT || 0) - dt);
  if(activeLasso?.c===c){
    if(validLasso(activeLasso)) return;
    releaseLasso();
  }
  if(c.hp <= 0){ killCrewInCombat(c, null); return; }
  if(c.st === 'down' || c.st === 'injured' || c.st === 'rest'){
    c.t -= dt; c.hp = Math.min(crewMaxHp(c), c.hp + dt*3);
    if(c.t <= 0){ c.hp = Math.max(c.hp, crewMaxHp(c)*0.55); c.st = 'shore'; }
    return;
  }
  if(c.delay > 0) c.delay -= dt;
  let ix = 0, iy = 0;
  if(keys.KeyW || keys.ArrowUp) iy -= 1;
  if(keys.KeyS || keys.ArrowDown) iy += 1;
  if(keys.KeyA || keys.ArrowLeft) ix -= 1;
  if(keys.KeyD || keys.ArrowRight) ix += 1;
  if(ix === 0 && iy === 0 && (Math.abs(joyX) > 0.12 || Math.abs(joyY) > 0.12)){ ix = joyX; iy = joyY; }
  const il = Math.hypot(ix, iy);
  if(il > 1){ ix /= il; iy /= il; }
  c.st = 'shore';
  c.walking = false;
  if(il > 0.01){
    c.walking = true;
    c.aimAngle = Math.atan2(iy, ix);
    if(Math.abs(ix) > 0.15) c.faceDir = ix > 0 ? 1 : -1;
    const sp = crewSpd() * 1.25;
    captainStep(o, c, c.x + ix*sp*dt, c.y + iy*sp*dt);
  }
  // 掉落物仅贴身走过时顺手拾取，绝不改变位置/控制权
  const pk = nearestPickup(c, 7);
  if(pk) collectPickup(pk);
  if(captainControllable() && (mouseLeftHeld || keys.Space)) captainAttack();
  advanceCaptainPause(c,o,dt);
}
