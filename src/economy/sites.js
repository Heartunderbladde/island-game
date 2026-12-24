// ================= 生产资源点槽位（伐木场/石材厂/蒸馏厂/农场建在橙色光点资源点上） =================
const startingIsland = islands.reduce((a,b) => Math.hypot(a.x-WORLD_W/2,a.y-WORLD_H/2) <
  Math.hypot(b.x-WORLD_W/2,b.y-WORLD_H/2) ? a : b);
const RESOURCE_SLOT_TYPES = ['lumber', 'quarry', 'distillery', 'ranch'];
function initAllBuildSites(){ for(const o of islands) ensureBuildSites(o); }
function isSlotBuildType(type){ return RESOURCE_SLOT_TYPES.indexOf(type) >= 0; }
function slotTypeCounts(o){
  ensureBuildSites(o);
  const total = {}, free = {};
  for(const k of RESOURCE_SLOT_TYPES){ total[k] = 0; free[k] = 0; }
  for(const s of o.buildSites){
    total[s.type] = (total[s.type] || 0) + 1;
    if(!slotBuilding(o, s)) free[s.type] = (free[s.type] || 0) + 1;
  }
  return {total, free};
}
function slotBuilding(o, s){
  for(const b of o.buildings){
    if(b && b.type === s.type && b.pos && Math.hypot(b.pos.x - s.x, b.pos.y - s.y) < 6) return b;
  }
  return null;
}
function buildSiteRng(seed){
  let s = (seed >>> 0) || 1234567;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function desiredSiteTypes(o){
  const idx = Math.max(0, islands.indexOf(o));
  if(o === startingIsland) return ['lumber', 'quarry', 'distillery', 'ranch'];
  const rng = buildSiteRng(Math.round(o.x * 7 + o.y * 13) + idx * 977);
  const base = RESOURCE_SLOT_TYPES.slice();
  for(let i = base.length - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); const tmp = base[i]; base[i] = base[j]; base[j] = tmp; }
  const count = 3 + Math.floor(rng() * 3);
  const out = base.slice(0, Math.min(count, 4));
  while(out.length < count) out.push(base[Math.floor(rng() * 4)]);
  return out;
}
function ensureBuildSites(o){
  if(o.sitesReady) return o.buildSites;
  o.sitesReady = true;
  if(Array.isArray(o.buildSites) && o.buildSites.length === desiredSiteTypes(o).length &&
     o.buildSites.every(s => s && isSlotBuildType(s.type) && Number.isFinite(s.x) && Number.isFinite(s.y) && insideIsland(o, s.x, s.y))) return o.buildSites;
  const types = desiredSiteTypes(o), usedB = new Set(), sites = [];
  const fixedObstacles = [...(o.campBuildings || [])];
  if(o.cavePos) fixedObstacles.push(o.cavePos);
  if(o.guardianGate) fixedObstacles.push(o.guardianGate);
  if(o.smithyPos) fixedObstacles.push(o.smithyPos);
  if(o.armoryPos) fixedObstacles.push(o.armoryPos);
  if(o.dockPos) fixedObstacles.push(o.dockPos);
  const distMin = (p, arr, lim) => arr.every(q => Math.hypot(p.x - q.x, p.y - q.y) >= lim);
  for(const type of types){
    let pt = null;
    // 优先对齐已有同类型建筑位置（旧档建筑直接落在资源点上，不丢建筑也不重复画光点）
    for(const b of o.buildings){
      if(usedB.has(b) || b.type !== type || !b.pos || !insideIsland(o, b.pos.x, b.pos.y)) continue;

      pt = {x: b.pos.x, y: b.pos.y}; usedB.add(b); break;
    }
    if(!pt){
      let fallback = null, clearance = -1;
      for(let attempt = 0; attempt < 160; attempt++){
        const c = sampleOn(o, 24);
        const d = Math.min(100, ...[...fixedObstacles,...sites,...o.buildings.map(b=>b.pos).filter(Boolean)].map(q=>Math.hypot(q.x-c.x,q.y-c.y)));
        if(d>clearance){ fallback=c; clearance=d; }
        const relax = attempt >= 90;
        if(!distMin(c, sites, relax ? 40 : 50)) { continue; }
        if(!distMin(c, o.buildings.map(b => b.pos).filter(Boolean), relax ? 36 : 44)){ continue; }
        if(!distMin(c, fixedObstacles, 30)){ continue; }
        const nearTree = o.trees.some(tr => Math.hypot(c.x - (o.x + tr.dx), c.y - (o.y + tr.dy)) < (relax ? 8 : 13));
        const nearNode = (o.nodes || []).some(n => Math.hypot(c.x - n.x, c.y - n.y) < (relax ? 9 : 14));
        if(!nearTree && !nearNode){ pt = c; break; }
      }
      pt = pt || fallback || sampleOn(o, 20);
    }
    sites.push({type, x: pt.x, y: pt.y});
  }
  o.buildSites = sites;
  return sites;
}
function handleBuildSiteClick(o, s){
  if(!o || !s) return false;
  const def = BUILDINGS[s.type];
  if(slotBuilding(o, s)){ banner('⚙ 这个资源点已经有' + def.name + '了'); return false; }
  if(state.docked !== o){
    banner('⛵ 先靠近「' + o.name + '」按 E 停靠，再在这个橙色资源点建' + def.name);
    return false;
  }
  return build(o, s.type, s);
}
function buildSiteHitAt(mx, my){
  for(const o of islands){
    if(!o.buildSites || state.docked!==o || rally.active) continue;
    for(const s of o.buildSites){
      if(slotBuilding(o, s)) continue;
      const px = s.x - cam.x, py = s.y - cam.y;
      if(Math.abs(mx - px) <= 10 && Math.abs(my - py + 25) <= 10) return {o, s};
    }
  }
  return null;
}
function drawBuildSite(o, s, t){
  const px = Math.round(s.x - cam.x), py = Math.round(s.y - cam.y);
  if(px < -30 || px > viewW() + 30 || py < -40 || py > viewH() + 20) return;
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; ell(px, py + 3, 11, 3);
  if(s.type === 'lumber'){
    drawTree({dx: 0, dy: 0, kind: 2, s: 1.35}, s.x, s.y, t);
  } else if(s.type === 'quarry'){
    ctx.fillStyle = '#646870'; ctx.fillRect(px-9, py-3, 8, 6); ctx.fillRect(px+1, py-5, 8, 8); ctx.fillRect(px-2, py-1, 9, 4);
    ctx.fillStyle = '#9a9ea6'; ctx.fillRect(px-8, py-3, 5, 3); ctx.fillRect(px+3, py-5, 4, 3);
    ctx.fillStyle = '#d0d3d8'; ctx.fillRect(px-7, py-3, 2, 1); ctx.fillRect(px+4, py-5, 2, 1);
    ctx.fillStyle = '#4a4e56'; ctx.fillRect(px-9, py+2, 8, 1); ctx.fillRect(px+1, py+2, 8, 1);
  } else if(s.type === 'distillery'){
    ctx.fillStyle = '#6f5b3a'; ell(px, py+1, 11, 6);
    ctx.fillStyle = '#3a9fd0'; ell(px, py, 9, 4.5);
    ctx.fillStyle = '#7fd4f5'; ctx.fillRect(px-5, py-1, 5, 2);
    ctx.fillStyle = '#c4f0ff'; ctx.fillRect(px+1 + Math.round(Math.sin(t*3)*2), py+1, 3, 1);
    ctx.fillStyle = '#9a7040'; ctx.fillRect(px-3, py-8, 2, 5); ctx.fillRect(px+2, py-7, 2, 4);
  } else {
    // 农场资源点：耕地垄与嫩苗
    ctx.fillStyle = '#6e4a2a'; ctx.fillRect(px-11, py-4, 22, 8);
    for(let r = 0; r < 3; r++){
      ctx.fillStyle = '#8a6038'; ctx.fillRect(px-10, py-3+r*3, 20, 1);
      for(let c = 0; c < 5; c++){
        ctx.fillStyle = c % 2 ? '#4fae52' : '#6fd46a';
        ctx.fillRect(px - 9 + c*4, py - 5 + r*3, 2, 2);
      }
    }
  }
  // 统一的橙色小光点/小光标（悬浮在资源点上方，呼吸发光）
  const pulse = 0.5 + 0.5*Math.sin(t*4 + s.x*0.07), gx = px, gy = py - 25 - Math.round(pulse);
  ctx.save();
  ctx.globalAlpha = 0.22 + 0.22*pulse; ctx.fillStyle = '#ff8c1a'; ell(gx, gy, 7 + pulse*2, 7 + pulse*2);
  ctx.restore();
  ctx.fillStyle = '#ff9a1f'; ell(gx, gy, 3, 3);
  ctx.fillStyle = '#ffe6b3'; ctx.fillRect(gx - 1, gy - 1, 2, 2);
  ctx.fillStyle = '#ff8c1a'; ctx.fillRect(gx - 1, gy + 4, 3, 1); ctx.fillRect(gx, gy + 5, 1, 1);
  if(mouse.inside && Math.abs(mouse.x - px) < 20 && Math.abs(mouse.y - (py - 10)) < 26){
    worldLabel(BUILDINGS[s.type].name + '资源点' + (state.docked === o ? ' · 点我建造' : ' · 停靠后可建'), px, gy - 10, '#ffb347', 6.5);
  }
}
function build(o, type, slotOpt){
  const def = BUILDINGS[type];
  if(!def) return false;
  if(crewCount() < def.unlock){ banner('🏠 需要 ' + def.unlock + ' 人口解锁' + def.name); return false; }
  if(def.tech&&!hasTech(def.tech)){banner('⚗ 需要先研究：'+TECHS[def.tech].name);return false}
  let pos = null;
  if(isSlotBuildType(type)){
    ensureBuildSites(o);
    const freeOfType = o.buildSites.filter(s => s.type === type && !slotBuilding(o, s));
    let slot = slotOpt || freeOfType[0] || null;
    if(slot && !freeOfType.includes(slot)) slot = null;
    if(!slot){
      banner('⛔ 「' + o.name + '」的' + def.name + '资源点已用完（本岛限 ' + o.buildSites.filter(s => s.type === type).length + ' 个；橙色光点处才可建，可去其它岛找）');
      return false;
    }
    pos = {x: slot.x, y: slot.y};
  }
  if(!canAfford(def.cost)){
    if(isSlotBuildType(type)) banner('🪵 材料不足，暂不能建造' + def.name);
    return false;
  }
  pay(def.cost,'build:'+type);
  const nb = ensureBuildingState({type: type, t: 0, pos: pos || buildingPlot(o)});
  o.buildings.push(nb);
  SFX.play('build');
  buildBurst(nb.pos.x, nb.pos.y);
  save(); updateDockPanel(); updateHUD();
  return true;
}
function buildDock(o){
  if(crewCount() < 35){ banner('⚓ 需要 35 人口解锁船坞'); return; }
  if(o.dock || !canAfford(DOCK_COST)) return;
  pay(DOCK_COST,'build:dock');
  o.dock = true;
  const dp = islandShorePoint(o, boat.x, boat.y, -5);
  o.dockPos = {x:dp.x,y:dp.y};
  SFX.play('build');
  buildBurst(o.x, o.y);
  save(); updateDockPanel(); updateHUD();
  banner('⚓ 船坞建成！可以造货船跑航线了');
}
function updateBuildings(dt){
  for(const o of islands){
    for(const b of o.buildings){
      ensureBuildingState(b);
      b.flashT = Math.max(0,b.flashT-dt);
    }
    if(!o.buildings.length || availableGarrisonWorkers(o).length<=0) continue;
    const beastsAlive = o.beasts.some(b => b.hp > 0) || (o.boss && o.boss.hp > 0);
    const slow = (beastsAlive ? 2 : 1) * weatherWorkMul();
    for(const b of o.buildings){
      if(!buildingIsActive(b) || !BUILDINGS[b.type].interval)continue;
      b.t += dt;
      const iv = BUILDINGS[b.type].interval * slow / (b.level || 1);
      if(b.t >= iv){ b.t = 0; o.stock[BUILDINGS[b.type].res]++; }
    }
  }
}

