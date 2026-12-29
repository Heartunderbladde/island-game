// ================= 船只移动 =================
const wake = [];
let wakeT = 0, devAutoFireT = 0;
// ================= 小地图自动航行（A* 网格寻路 + 现有船体物理） =================
const NAV_CELL = 200, NAV_COLS = Math.ceil(WORLD_W / NAV_CELL), NAV_ROWS = Math.ceil(WORLD_H / NAV_CELL);
function pointBoatClear(x, y, margin){
  margin = margin === undefined ? 14 : margin;
  if(x < 16 || y < 16 || x > WORLD_W - 16 || y > WORLD_H - 16) return false;
  for(const o of landmasses){
    const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
    if(d > (o.R || 200) + margin + 2) continue;
    if(o.shape){if(maskContact(o,x,y,margin)) return false;continue}
    const c = coastAt(o, Math.atan2(dy, dx));
    if(c.rIn >= c.rOut) continue;
    const outLim = c.rOut + margin, inLim = Math.max(0, c.rIn - margin);
    if(d >= outLim) continue;
    if(c.rIn > 0 && d <= inLim) continue;
    return false;
  }
  return true;
}
function lineBoatClear(x0, y0, x1, y1, margin){
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 14));
  for(let s = 0; s <= n; s++){
    const f = s / n;
    if(!pointBoatClear(x0 + (x1 - x0)*f, y0 + (y1 - y0)*f, margin)) return false;
  }
  return true;
}
function ensureNavGrid(){
  if(navGrid) return;
  navGrid = new Uint8Array(NAV_COLS * NAV_ROWS);
  for(let r = 0; r < NAV_ROWS; r++) for(let c = 0; c < NAV_COLS; c++)
    navGrid[r*NAV_COLS + c] = pointBoatClear(c*NAV_CELL + NAV_CELL/2, r*NAV_CELL + NAV_CELL/2, 22) ? 1 : 0;
}
function nearestNavCell(gx, gy){
  gx = Math.max(0, Math.min(NAV_COLS - 1, gx)); gy = Math.max(0, Math.min(NAV_ROWS - 1, gy));
  if(navGrid[gy*NAV_COLS + gx]) return gy*NAV_COLS + gx;
  for(let r = 1; r <= 12; r++) for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){
    if(Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
    const x = gx + dx, y = gy + dy;
    if(x >= 0 && y >= 0 && x < NAV_COLS && y < NAV_ROWS && navGrid[y*NAV_COLS + x]) return y*NAV_COLS + x;
  }
  return -1;
}
function computeNavWaypoints(sx, sy, tx, ty){
  ensureNavGrid();
  const start = nearestNavCell(Math.floor(sx/NAV_CELL), Math.floor(sy/NAV_CELL));
  const goal = nearestNavCell(Math.floor(tx/NAV_CELL), Math.floor(ty/NAV_CELL));
  let raw = [];
  if(start >= 0 && goal >= 0){
    const N = NAV_COLS * NAV_ROWS, gArr = new Float32Array(N).fill(1e12), fArr = new Float32Array(N).fill(1e12);
    const came = new Int32Array(N).fill(-1), closed = new Uint8Array(N), open = [];
    const pushHeap = id => {
      open.push(id); let i = open.length - 1;
      while(i > 0){ const p = (i - 1) >> 1; if(fArr[open[p]] <= fArr[open[i]]) break; const t = open[p]; open[p] = open[i]; open[i] = t; i = p; }
    };
    const popHeap = () => {
      const top = open[0], last = open.pop();
      if(open.length){ open[0] = last; let i = 0; for(;;){ let l = i*2 + 1, r = l + 1, m = i; if(l < open.length && fArr[open[l]] < fArr[open[m]]) m = l; if(r < open.length && fArr[open[r]] < fArr[open[m]]) m = r; if(m === i) break; const t = open[m]; open[m] = open[i]; open[i] = t; i = m; } }
      return top;
    };
    const gxG = goal % NAV_COLS, gyG = Math.floor(goal / NAV_COLS);
    const heur = id => Math.hypot((id % NAV_COLS) - gxG, Math.floor(id / NAV_COLS) - gyG);
    gArr[start] = 0; fArr[start] = heur(start); pushHeap(start);
    let bestNode = start, bestH = heur(start), found = false, iter = 0;
    const dirs = [[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]];
    while(open.length && iter++ < N*4){
      const cur = popHeap();
      if(closed[cur]) continue;
      closed[cur] = 1;
      if(cur === goal){ found = true; bestNode = goal; break; }
      const cx = cur % NAV_COLS, cy = Math.floor(cur / NAV_COLS), hh = heur(cur);
      if(hh < bestH){ bestH = hh; bestNode = cur; }
      for(const [dx, dy, cost] of dirs){
        const nx = cx + dx, ny = cy + dy;
        if(nx < 0 || ny < 0 || nx >= NAV_COLS || ny >= NAV_ROWS) continue;
        const ni = ny*NAV_COLS + nx;
        if(!navGrid[ni] || closed[ni]) continue;
        if(dx && dy && (!navGrid[cy*NAV_COLS + nx] || !navGrid[ny*NAV_COLS + cx])) continue;
        const ng = gArr[cur] + cost;
        if(ng < gArr[ni]){
          if(!lineBoatClear((cx+.5)*NAV_CELL,(cy+.5)*NAV_CELL,(nx+.5)*NAV_CELL,(ny+.5)*NAV_CELL,14)) continue; gArr[ni] = ng; fArr[ni] = ng + heur(ni); came[ni] = cur; pushHeap(ni); }
      }
    }
    const endNode = found ? goal : bestNode;
    for(let n = endNode; n !== -1; n = came[n]){
      raw.push({x: (n % NAV_COLS)*NAV_CELL + NAV_CELL/2, y: Math.floor(n / NAV_COLS)*NAV_CELL + NAV_CELL/2});
      if(n === start) break;
    }
    raw.reverse();
  }
  const rawEnd = raw.length ? raw[raw.length - 1] : null;
  if(pointBoatClear(tx, ty, 14)){
    if(!rawEnd || Math.hypot(rawEnd.x - tx, rawEnd.y - ty) > 20) raw.push({x: tx, y: ty});
    else { raw[raw.length - 1] = {x: tx, y: ty}; }
  }
  if(!raw.length) raw.push({x: tx, y: ty});
  const wps = []; let anchor = {x: sx, y: sy}, idx = 0;
  while(idx < raw.length){
    let far = idx;
    for(let j = Math.min(raw.length - 1, idx + 10); j > idx; j--){
      if(lineBoatClear(anchor.x, anchor.y, raw[j].x, raw[j].y, 14)){ far = j; break; }
    }
    wps.push(raw[far]); anchor = raw[far]; idx = far + 1;
  }
  return wps;
}
// 巡航期间可浏览管理面板，只有命名弹窗在此阻断。选队和洞穴由主循环处理。
function autoNavPanelPaused(){
  return !!autoNav && captainNameModalOpen;
}
function autoNavPaused(){
  return !!(state.docked || boarding || over || !story.seen ||
    autoNavPanelPaused() ||
    (!autoNav?.depart && (tutorial.active || state.labGuide?.active)));
}
function resolveAutoNavTarget(wx, wy, snapWorldPx, fixedIsland){
  // 冰架只参与世界碰撞和绕行。落在冰上的点击不生成靠岸航线。
  if(fixedIsland?.antarctica||(!fixedIsland&&insideIsland(antarctica,wx,wy)))return null;
  let targetIsl = fixedIsland || null;
  if(!targetIsl && fixedIsland!==false){
    let bestD = Infinity;
    for(const o of islands){
      const d = Math.hypot(wx - o.x, wy - o.y), tol = Math.max(o.R || 100, snapWorldPx || 0);
      if(d <= tol && d < bestD){ bestD = d; targetIsl = o; }
    }
  }
  if(targetIsl){
    let tx = null, ty = null;
    for(const m of [22, 30, 38, 48, 60, 72]){
      const sp = islandShorePoint(targetIsl, boat.x, boat.y, m);
      if(pointBoatClear(sp.x, sp.y, 12)){ tx = sp.x; ty = sp.y; break; }
    }
    if(tx === null){
      let bestD = Infinity;
      for(let i = 0; i < 24; i++){
        const a = i/24*Math.PI*2, sx = targetIsl.x + Math.cos(a)*1000, sy = targetIsl.y + Math.sin(a)*1000;
        for(const m of [24, 36, 52, 70]){
          const sp = islandShorePoint(targetIsl, sx, sy, m);
          if(pointBoatClear(sp.x, sp.y, 12)){
            const d = Math.hypot(sp.x - boat.x, sp.y - boat.y);
            if(d < bestD){ bestD = d; tx = sp.x; ty = sp.y; }
            break;
          }
        }
      }
    }
    if(tx === null){ tx = targetIsl.x + (targetIsl.R || 120) + 40; ty = targetIsl.y; }
    return {x: tx, y: ty, name: targetIsl.name, isIsland: true, arriveR: targetIsl.shape ? 12 : 30, islIdx: landmasses.indexOf(targetIsl)};
  }
  let tx = Math.max(24, Math.min(WORLD_W - 24, wx)), ty = Math.max(24, Math.min(WORLD_H - 24, wy));
  if(!pointBoatClear(tx, ty, 14)){
    let found = false;
    for(let r = 40; r <= 640 && !found; r += 40){
      for(let a = 0; a < 16; a++){
        const x = tx + Math.cos(a/16*Math.PI*2)*r, y = ty + Math.sin(a/16*Math.PI*2)*r;
        if(pointBoatClear(x, y, 14)){ tx = x; ty = y; found = true; break; }
      }
    }
  }
  return {x: tx, y: ty, name: '目标海域', isIsland: false, arriveR: 20, islIdx: -1};
}
function setAutoNavDestination(wx, wy, snapWorldPx, fixedIsland, depart=false){
  if(!story.seen) return false;
  const t = resolveAutoNavTarget(wx, wy, snapWorldPx, fixedIsland);
  if(!t)return false;
  if(depart){
    if(!canUseMap())return false;
    if($('cardInfo').open)$('cardInfo').close();
    if(buildingMove)endBuildingMove(false);
    closeMobileMenu();
    if(mobileModalOpen())mobileCloseModals();
    clearManualControls();
    if(fixedIsland && fixedIsland===state.docked){banner('已停靠在目的地');return false;}
  }else if(tutorial.active){ banner('🎓 新手教程期间请先用方向键/摇杆航行，完成教程后可点小地图自动航行'); return false; }
  if(autoNavArrived(t,Math.hypot(t.x-boat.x,t.y-boat.y))){
    cancelAutoNav(true); banner('已在目的地附近'); return false;
  }
  if(depart && state.docked && !rally.active){
    toggleDock(false);
    // 起航被拒绝时保留停靠流程给出的原因，不再创建暂停航线。
    if(state.docked && !rally.active)return false;
  }
  const wps = computeNavWaypoints(boat.x, boat.y, t.x, t.y);
  autoNav = Object.assign({}, t, {depart, wps, wpIdx: 0, stuckT: 0, bestD: Math.hypot(t.x - boat.x, t.y - boat.y), repaths: 0});
  updateAutoNavHud();
  SFX.play('open');
  if(rally.active) banner('⚓ 船员集结中，登船后自动前往「'+t.name+'」');
  else if(state.docked) banner('⚓ 已设定航线 → 「' + t.name + '」：按 E 正常起航后自动前往（点提示条可取消）');
  else if(autoNavPaused()) banner('🧭 已设定航线 → 「' + t.name + '」，关闭当前界面后自动继续（点提示条可取消）');
  else banner('🧭 自动航行 → 「' + t.name + '」（WASD/方向键/摇杆立即接管，点提示条可取消）');
  return true;
}
function setAutoNavToIsland(idx){
  const o = islands[idx];
  if(!o) return false;
  return setAutoNavDestination(o.x, o.y, 0, o);
}
function cancelAutoNav(silent){
  if(!autoNav) return;
  autoNav = null;
  updateAutoNavHud();
  if(!silent) banner('已取消自动航行');
}
function autoNavArrived(target,distance){
  const o=landmasses[target.islIdx];
  // 天然岛的固定栈桥可能在背面。沿用 findNear 的真实海岸判定，停船后即可按 E。
  const arrived=o?.shape||o?.antarctica ? nearIsl===o : distance<=target.arriveR;
  if(arrived && o)Object.assign(pan,{x:0,y:0,dragging:false,zoomHoldT:0});
  return arrived;
}
function updateAutoNav(dt){
  if(!autoNav) return;
  // 钩索会把主船拉离原航线。保留玩家尚未取消的目的地，脱离后从当前位置重新规划。
  if(boatStatus.tether || (boarding && !boarding.cave && !boarding.caveRun)){
    if(Math.hypot(joyX,joyY)>.12){cancelAutoNav(true);return}
    autoNav.replanAfterCombat=true;
    updateAutoNavHud();
    return;
  }
  if(autoNavPaused()){ updateAutoNavHud(); return; }
  if(autoNav.replanAfterCombat){
    const {x,y}=autoNav;
    Object.assign(autoNav,{replanAfterCombat:false,wps:computeNavWaypoints(boat.x,boat.y,x,y),
      wpIdx:0,stuckT:0,repaths:0,bestD:Math.hypot(x-boat.x,y-boat.y)});
  }
  if(autoNav.wpIdx < autoNav.wps.length - 1){
    const wp = autoNav.wps[autoNav.wpIdx];
    if(Math.hypot(wp.x - boat.x, wp.y - boat.y) < 38) autoNav.wpIdx++;
  }
  const d = Math.hypot(autoNav.x - boat.x, autoNav.y - boat.y);
  if(autoNavArrived(autoNav,d)){
    const nm = autoNav.name, isI = autoNav.isIsland;
    autoNav = null;
    if(isI)boat.vx=boat.vy=0;
    else {boat.vx *= 0.25; boat.vy *= 0.25;}
    updateAutoNavHud();
    banner(isI ? '⚓ 已到达「' + nm + '」附近 · 可靠近后按 E 停靠' : '🧭 已到达目的地海域，自动航行结束');
    SFX.play('dock');
    return;
  }
  if(d < autoNav.bestD - 8){ autoNav.bestD = d; autoNav.stuckT = 0; }
  else autoNav.stuckT += dt;
  if(autoNav.stuckT > 4){
    if(autoNav.repaths >= 3){
      const nm = autoNav.name;
      autoNav = null; boat.vx = 0; boat.vy = 0;
      updateAutoNavHud();
      banner('🧭 前方水道受阻，已停止自动航行（手动方向键/摇杆可接管）');
      return;
    }
    autoNav.repaths++; autoNav.stuckT = 0;
    autoNav.wps = computeNavWaypoints(boat.x, boat.y, autoNav.x, autoNav.y);
    autoNav.wpIdx = 0;
  }
  updateAutoNavHud();
}
function updateAutoNavHud(){
  const chip = $('autoNavChip');
  if(!chip) return;
  if(!autoNav){ chip.style.display = 'none'; return; }
  chip.style.display = 'block';
  const dist = Math.hypot(autoNav.x - boat.x, autoNav.y - boat.y);
  let txt;
  if(rally.active) txt = '⚓ 集结登船中 → '+autoNav.name+'（点此取消航线）';
  else if(state.docked) txt = '⏸ 航线已设 → ' + autoNav.name + ' · 按 E 起航后自动前往（点此取消）';
  else if(autoNavPaused()) txt = '⏸ 自动航行暂停 → ' + autoNav.name + '（点此取消）';
  else txt = '🧭 自动航行 → ' + autoNav.name + ' · 距离 ' + Math.round(dist) + '（点此取消）';
  if(chip.textContent !== txt) chip.textContent = txt;
  if(mobileMode){
    chip.style.right = 'auto'; chip.style.left = '6px';
    const hr = $('hud').getBoundingClientRect(), tp = $('tutorialPanel');
    let top = hr.bottom + 5;
    if(tp && tp.style.display === 'block'){ const tr = tp.getBoundingClientRect(); if(tr.height > 0) top = Math.max(top, tr.bottom + 5); }
    const lg = $('labGuidePanel');
    if(lg && lg.style.display === 'block'){ const lr = lg.getBoundingClientRect(); if(lr.height > 0) top = Math.max(top, lr.bottom + 5); }
    chip.style.top = Math.round(top) + 'px';
  } else {
    const mr = $('mapWrap').getBoundingClientRect();
    chip.style.left = 'auto'; chip.style.right = Math.max(8, Math.round(window.innerWidth - mr.right)) + 'px';
    chip.style.top = Math.round(mr.bottom + 6) + 'px';
  }
}
function drawAutoNavWorld(t){
  if(!autoNav) return;
  const wp = autoNav.wps[autoNav.wpIdx] || autoNav;
  const x = Math.round(autoNav.x - cam.x), y = Math.round(autoNav.y - cam.y);
  const nx = Math.round(wp.x - cam.x), ny = Math.round(wp.y - cam.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,122,0.4)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(Math.round(boat.x - cam.x), Math.round(boat.y - cam.y)); ctx.lineTo(nx, ny); ctx.stroke();
  ctx.setLineDash([]); ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, 10 + Math.sin(t*5)*2, 0, Math.PI*2); ctx.stroke();
  ctx.fillStyle = '#ffd94a'; ctx.fillRect(x, y - 18, 1, 12); ctx.fillRect(x + 1, y - 18, 6, 4);
  ctx.restore();
}
function mainWakeStrength(speed){
  return Math.min(1,Math.max(0,(speed-6)/65));
}
function emitMainWake(speed,dt){
  const strength=mainWakeStrength(speed);
  if(!strength){wakeT=0;return;}
  wakeT-=dt;
  if(wakeT>0)return;
  wakeT=.09;
  // 使用当前船尾而非船心，航向保留在水面采样点上，转向时旧浪不跟转。
  const {L,W}=boatHullDims(state.up.hull);
  const angle=boat.angle,{stern}=mainShipWaterline(L,W);
  wake.push({
    x:boat.x-Math.cos(angle)*stern,y:boat.y-Math.sin(angle)*stern,
    angle,width:W,strength,life:.7
  });
}
// 仅用于主船的驱动速度。货船、炮弹和追击者仍读取原巡航速度。
let penguinSailTime=0,penguinLeap=null;
function resetPenguinSail(){
  penguinSailTime=0;
  penguinLeap=null;
}
function penguinSpeedMul(){
  const u=Math.min(1,penguinSailTime/10);
  return 1+.3*u*u*(3-2*u);
}
function penguinInCombat(){
  return boarding||boatStatus.tether||boatStatus.rootT>0||
    (monster?.state==='active'&&(!monster.target||monster.target===boat))||
    pirates.some(p=>!p.retreat&&(p.target===boat||p.targetIsBoat||Math.hypot(p.x-boat.x,p.y-boat.y)<250));
}
function updatePenguinSail(dt,driving){
  if(!state.relics.penguin||over||state.docked||caveRun||penguinInCombat()||
     Math.hypot(boat.vx,boat.vy)<.5){
    resetPenguinSail();
    return;
  }
  if(penguinLeap){
    penguinLeap.age+=dt;
    if(penguinLeap.age>=1.2)penguinLeap=null;
  }
  if(!driving)return;
  const before=penguinSailTime;
  penguinSailTime+=dt;
  if(penguinSailTime<10||sealMotion.matches)return;
  // 首次满速和每四秒只触发一次。岸边没有足够水面时跳过。
  const beat=Math.floor((penguinSailTime-10)/4);
  if(before>=10+beat*4)return;
  const a=Math.atan2(boat.vy,boat.vx);
  for(const side of (beat%2?[1,-1]:[-1,1])){
    const dx=side*64,dy=Math.cos(a)*side*24;
    if(!pointBoatClear(boat.x+dx,boat.y+dy,26))continue;
    penguinLeap={age:0,dx,dy,a};
    break;
  }
}
function updateBoat(dt){
  updateDockRepair(dt);
  if(state.docked||boarding){resetPenguinSail();return}
  let ix = 0, iy = 0;
  if(keys.KeyW || keys.ArrowUp)    iy -= 1;
  if(keys.KeyS || keys.ArrowDown)  iy += 1;
  if(keys.KeyA || keys.ArrowLeft)  ix -= 1;
  if(keys.KeyD || keys.ArrowRight) ix += 1;
  if(ix === 0 && iy === 0 && (Math.abs(joyX) > 0.12 || Math.abs(joyY) > 0.12)){ ix = joyX; iy = joyY; }
  const manualInput = Math.abs(ix) > 0.01 || Math.abs(iy) > 0.01;
  if(manualInput){ if(autoNav) cancelAutoNav(true); }
  else if(autoNav && !autoNavPaused()){
    const wp = autoNav.wps[autoNav.wpIdx] || autoNav;
    const dx = wp.x - boat.x, dy = wp.y - boat.y, dl = Math.hypot(dx, dy);
    if(dl > 0.5){ ix = dx/dl; iy = dy/dl; }
  }
  const l = Math.hypot(ix, iy) || 1;
  if(l > 1){ ix /= l; iy /= l; }
  const hasHeadingInput = Math.abs(ix) > 0.01 || Math.abs(iy) > 0.01;
  updatePenguinSail(dt,hasHeadingInput);
  const startX=boat.x,startY=boat.y;
  const sp = maxSpeed() * penguinSpeedMul() * windSpeedMul(hasHeadingInput ? ix : boat.vx, hasHeadingInput ? iy : boat.vy);
  const k = Math.min(1, dt*2.5);
  boat.vx += (ix*sp - boat.vx) * k;
  boat.vy += (iy*sp - boat.vy) * k;
  boat.x += boat.vx * dt;
  boat.y += boat.vy * dt;
  boat.x = Math.max(14, Math.min(WORLD_W-14, boat.x));
  boat.y = Math.max(14, Math.min(WORLD_H-14, boat.y));
  // 岛屿碰撞：不能开上陆地
  collideIslands(boat, 10);
  if(penguinSailTime && Math.hypot(boat.x-startX,boat.y-startY)<dt*.5)resetPenguinSail();
  const s = Math.hypot(boat.vx, boat.vy);
  const heading = hasHeadingInput ? Math.atan2(iy, ix) : (s > 4 ? Math.atan2(boat.vy, boat.vx) : null);
  if(!Number.isFinite(boat.angle)) boat.angle = heading === null ? 0 : heading;
  if(heading !== null){
    boat.angle += angDiff(boat.angle, heading) * Math.min(1, dt*12);
    boat.angle = angDiff(0, boat.angle);
  }
  emitMainWake(s,dt);
  // 漏水：持续掉耐久，扣到 0 正常沉船（不再 1 点保底）
  if(boat.leak){
    boat.hp -= dt*0.6;
    if(boat.hp <= 0){ boat.hp = 0; breach(); }
  }
}

