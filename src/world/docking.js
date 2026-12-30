// ================= 停靠 =================
let nearIsl = null;
function findNear(){
  nearIsl = null;
  let best = null, bd = Infinity;
  for(const o of landmasses){
    const distance=Math.hypot(o.x-boat.x,o.y-boat.y);
    if(distance<=o.R+180)o.known=true;
    if(distance>o.R+60)continue;
    // 只有贴近真实沙滩边才能泊船
    const sp = o.shape ? maskPlayerBerth(o,boat.x,boat.y,26) : islandShorePoint(o,boat.x,boat.y,12);
    if(!sp) continue;
    if((!o.shape && sp.inside) || sp.dist < 26){
      if(sp.dist < bd){ bd = sp.dist; best = o; }
    }
  }
  nearIsl = best;
}
function toggleDockPanel(){
  if(!state.docked) return;
  const panel = $('dockPanel'), show = panel.style.display !== 'block';
  panel.style.display = show ? 'block' : 'none';
  dockInteractT = 3;
  if(show) updateDockPanel(true);
  updateHUD();
  updatePrompt();
}
// 新手指引与实际停靠共用同一水面落点，固定栈桥仍用于货船等航线。
function playerDockPoint(o){
  return o.shape ? maskPlayerBerth(o,boat.x,boat.y) : islandShorePoint(o,boat.x,boat.y,10);
}
function toggleDock(allowCaptainLanding=true){
  if(state.docked){
    if(allowCaptainLanding && captainReadyToLand()){
      const c=captainUnit();
      captainRestLeft=null;
      initCaptainAshore(c,state.docked);
      c.hp=crewMaxHp(c);
      updateHUD();updatePrompt();updateMobileHud();
      return;
    }
    if(crew.some(c => c.st === 'explore')){ banner('🕳 有船员还在洞穴里，等他们回来才能起航！'); return; }
    startRally(); return;
  }
  if(!nearIsl) return;
  const o = nearIsl;
  const sp=playerDockPoint(o);
  if(!sp) return;
  dockMainBoat(o,sp);
}
function dockMainBoat(o,sp,reviving=false){
  resetPenguinSail();
  resetRallyFx();
  dockRepairT=0;
  nearIsl=o;
  const lp=sp.landing || islandShorePoint(o,boat.x,boat.y,-8);
  o.landingPos={x:lp.x,y:lp.y};
  boat.x = sp.x; boat.y = sp.y; // 贴住真实沙滩边停泊
  boat.vx = boat.vy = 0;
  boat.angle = Math.atan2(sp.y-sp.cy, sp.x-sp.cx);
  state.docked = o;
  rememberGuideIsland(o);
  const visits=journalDay().visits;
  if(!visits.includes(o.name))visits.push(o.name);
  o.known=true;
  if(monster && (!monster.target || monster.target === boat)){
    monster = null; clearBossFx(); banner('🐙 海怪潜回了深海');
  } else if(monster){
    banner('⚠ 海怪还在袭击货船！随时可能传来失事消息');
  }
  SFX.play('dock');
  if(!reviving)reclaimStock(o);
  spawnCrew();
  $('dockPanel').style.display = o.antarctica?'none':'block';
  updateDockPanel(true);
}
function revivalBerth(){
  // 旧档的驻守和建筑会在读档时恢复开图状态。
  const distance=o=>Math.hypot(o.x-boat.x,o.y-boat.y);
  const known=islands.filter(o=>o.known).sort((a,b)=>distance(a)-distance(b));
  const garrison=known.filter(o=>o.garrison>0);
  const built=known.filter(o=>o.buildings.length || o.dock || o.smithy || o.armory || o.capturedForge);
  for(const o of [...garrison,...built,startingIsland]){
    const jetty=islandShorePoint(o,boat.x,boat.y,10);
    const sp=o.shape?maskPlayerBerth(o,jetty.x,jetty.y):jetty;
    if(sp && !insideIsland(o,sp.x,sp.y))return {o,sp};
  }
  return {o:startingIsland,sp:islandShorePoint(startingIsland,boat.x,boat.y,14)};
}
function undock(){
  dockRepairT=0;
  rally.active = false;
  state.pendingRest=savedCrewRest();
  state.docked = null;
  if(captainRestLeft===0)captainRestLeft=null;
  crew.length = 0;
  cannonballs.length = 0;
  SFX.play('dock');
  $('dockPanel').style.display = 'none';
  save();
}

const rally = {active: false, flagShow: false, flagT: 0, textT: 0, fadeT: 1.2, t: 0, x: 0, y: 0, boarded: 0, total: 0};
const rallyDust = [];
function resetRallyFx(){
  rally.active = false; rally.flagShow = false; rally.flagT = 0; rally.textT = 0; rally.fadeT = 1.2; rally.t = 0; rally.boarded = 0; rally.total = 0;
  rallyDust.length = 0;
}
function initRallyCrew(c, o){
  c.st = 'rally'; c.target = null; c.pk = null; c.t = 0; c.delay = 0;
  c.route = null; c.crossing = false; c.reachedLanding = false;
  c.rallyDustT = 0; c.rallyNoProg = 0; c.rallyInit = true;
  const lp = crewLanding(o);
  if(c.aboard || Math.hypot(c.x - lp.x, c.y - lp.y) < 12){ c.reachedLanding = true; }
}
function boardRallyCrew(c){
  if(c.rallyBoarded) return;
  deliverGathered(c);
  c.rallyBoarded = true; c.aboard = true; c.st = 'aboard'; c.target = null; c.pk = null; c.hidden = false;
  c.route = null; c.crossing = false;
  if(c.isCaptain && c.hp <= 0) c.hp = 1;
  rally.boarded++;
}
function spawnRallyDust(c){
  if(rallyDust.length >= 140) rallyDust.shift();
  rallyDust.push({x: c.x + rnd(-1.5, 1.5), y: c.y + rnd(0, 1.5), vx: rnd(-5, 5), vy: rnd(-4, 2), r: rnd(1.2, 2.1), life: 0.46, maxLife: 0.46});
}
function startRally(){
  if(rally.active) return;
  const o = state.docked;
  if(!o) return;
  for(const c of crew){ c.rallyInit = false; c.rallyBoarded = false; }
  const lp = crewLanding(o);
  rally.active = true; rally.flagShow = true; rally.flagT = 0; rally.textT = 0; rally.fadeT = 1.2; rally.t = 0;
  rally.x = lp.x; rally.y = lp.y; rally.boarded = 0; rally.total = 0;
  for(const c of crew){
    c.rallyRest=naturalRestSnapshot(c);
    if(c.aboard || c.delay > 0 || !insideIsland(o, c.x, c.y)){ if(!c.aboard) boardRallyCrew(c); }
    else if(c.st !== 'explore') initRallyCrew(c, o);
  }
  closePanels();
  $('dockPanel').style.display = 'none';
  dockInteractT = 3;
  SFX.rallyHorn();
  rally.total = rally.boarded + crew.filter(c => !c.rallyBoarded && !c.aboard && c.st !== 'explore').length;
  updateMobileHud();
}
function updateRally(dt){
  if(rally.flagShow){
    rally.flagT += dt; rally.textT += dt;
    if(!rally.active){ rally.fadeT -= dt; if(rally.fadeT <= 0){ rally.fadeT = 0; rally.flagShow = false; } }
  }
  for(let i = rallyDust.length - 1; i >= 0; i--){
    const d = rallyDust[i]; d.life -= dt;
    if(d.life <= 0){ rallyDust.splice(i, 1); continue; }
    d.x += d.vx*dt; d.y += d.vy*dt; d.r += dt*4.5;
  }
  if(!rally.active || !state.docked) return;
  const o = state.docked, lp = crewLanding(o), baseSp = crewSpd() * 3.5;
  for(const c of crew){
    if(c.rallyBoarded || c.aboard || c.st === 'explore') continue;
    if(c.st !== 'rally') initRallyCrew(c, o);
    const sp = baseSp * (c.hp < crewMaxHp(c)*0.5 ? 0.9 : 1), x0 = c.x, y0 = c.y;
    if(c.reachedLanding || Math.hypot(c.x - lp.x, c.y - lp.y) < 9){
      c.reachedLanding = true;
      moveTo(c, boat.x, boat.y, sp, dt);
    } else if(moveTo(c, lp.x, lp.y, sp, dt, o)){
      c.reachedLanding = true;
    }
    const moved = Math.hypot(c.x - x0, c.y - y0);
    if(moved < sp*dt*0.18){
      c.rallyNoProg += dt;
      if(c.rallyNoProg > 0.65){ c.route = null; c.crossing = true; c.rallyNoProg = 0; }
    } else c.rallyNoProg = 0;
    if(moved > 0.04){
      c.rallyDustT -= dt;
      if(c.rallyDustT <= 0){ c.rallyDustT = 0.055; spawnRallyDust(c); }
    }
    if(Math.hypot(c.x - boat.x, c.y - boat.y) <= 12) boardRallyCrew(c);
  }
  rally.t += dt;
  const pending = crew.filter(c => !c.rallyBoarded && !c.aboard && c.st !== 'explore');
  rally.total = rally.boarded + pending.length;
  if(rally.t > 4.5) for(const c of pending.slice()) boardRallyCrew(c);
  const left = crew.filter(c => !c.rallyBoarded && !c.aboard && c.st !== 'explore').length;
  if(left === 0 && rally.t >= 0.32){ rally.active = false; undock(); }
}
function drawRallyDust(t){
  if(!rally.flagShow && !rallyDust.length) return;
  for(const d of rallyDust){
    const a = Math.max(0, d.life / d.maxLife);
    const x = Math.round(d.x - cam.x), y = Math.round(d.y - cam.y);
    ctx.save();
    ctx.fillStyle = 'rgba(214,217,220,' + (a*0.55).toFixed(3) + ')';
    ctx.strokeStyle = 'rgba(170,176,182,' + (a*0.4).toFixed(3) + ')';
    ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(x, y, d.r, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if(rally.flagShow){
    const fx = Math.round(rally.x - cam.x), fy = Math.round(rally.y - cam.y);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,217,122,' + (0.32*Math.min(1, rally.flagT*2)).toFixed(3) + ')';
    ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(fx, fy, 11 + Math.sin(t*5)*1.5, 0, Math.PI*2); ctx.stroke();
    ctx.restore();
  }
}
function drawRallyFlag(t){
  if(!rally.flagShow) return;
  const a = rally.active ? 1 : Math.max(0, Math.min(1, rally.fadeT / 0.9));
  const fx = Math.round(rally.x - cam.x), fy = Math.round(rally.y - cam.y);
  const ease = 1 - Math.pow(1 - Math.min(1, rally.flagT/0.34), 3), h = 26 * ease;
  const unfurl = Math.max(0, Math.min(1, (rally.flagT - 0.08)/0.34)), fw = 12 * unfurl;
  const wave = Math.round(Math.sin(t*14)*1.2);
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ell(fx, fy+1, 5, 2);
  ctx.fillStyle = '#6b4a2c'; ctx.fillRect(fx-2, fy-2, 5, 3);
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(fx-1, Math.round(fy - h), 2, Math.round(h));
  ctx.fillStyle = '#ffe08a'; ctx.fillRect(fx-1, Math.round(fy - h)-2, 2, 2);
  if(fw > 1){
    ctx.beginPath();
    ctx.moveTo(fx+1, fy-h+2); ctx.lineTo(fx+1+fw, fy-h+1+wave); ctx.lineTo(fx+1+fw*0.78, fy-h+4.5+wave*0.5);
    ctx.lineTo(fx+1+fw, fy-h+8+wave); ctx.lineTo(fx+1, fy-h+9); ctx.closePath();
    ctx.fillStyle = '#d64545'; ctx.fill(); ctx.strokeStyle = '#5b1f1f'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(fx+2, Math.round(fy-h)+3, Math.max(1, Math.round(fw*0.7)), 1);
  }
  ctx.restore();
  if(rally.textT < 1.6){
    const tp = rally.textT / 1.6, ta = tp < 0.72 ? 1 : 1 - (tp - 0.72)/0.28;
    const size = Math.round(11 + 3 * Math.max(0, Math.sin(Math.min(1, rally.textT/0.28)*Math.PI)));
    ctx.save(); ctx.globalAlpha = Math.max(0, ta);
    worldLabel('集结', fx + 3, fy - h - 7 - tp*9, '#ffe08a', size);
    ctx.restore();
  }
}
function reclaimStock(o){
  if(state.docked!==o) return;
  // 食物并入共享库存时一并结转零头，凑满整份只从待收取的岛粮中扣一次。
  if(o.stock.food>=1 && o.healFoodRemainder){
    const total=(state.healFoodRemainder||0)+o.healFoodRemainder;
    const spent=Math.min(o.stock.food,Math.floor(total+1e-9));
    o.stock.food-=spent;
    state.healFoodRemainder=Math.max(0,total-spent);
    o.healFoodRemainder=0;
  }
  const got = Object.keys(o.stock).filter(k => o.stock[k] > 0);
  if(!got.length) return;
  const parts = got.map(k => RES_CN[k] + '+' + o.stock[k]);
  got.forEach(k => { gainRes(k, o.stock[k]); o.stock[k] = 0; });
  updateHUD();
  banner('⛺ 收回物资：' + parts.join(' '));
}

