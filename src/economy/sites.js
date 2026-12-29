// ================= 生产资源点槽位（伐木场/石材厂/蒸馏厂/捕鱼场） =================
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
  const count = o.ring ? Math.min(5,o.ring+1+Math.floor(rng()*2)) : 3+Math.floor(rng()*3);
  const out = base.slice(0, Math.min(count, 4));
  while(out.length < count) out.push(base[Math.floor(rng() * 4)]);
  return supplyIslandSites(o,out);
}
// 锚点在真实岸线内侧，撒网方向指向外海或潟湖。岸上留足站位，网心必须落在水中。
const FISH_BANK_INSET=11, NET_CAST_DISTANCE=30;
function fishingDirection(o,p){
  if(!p || !insideIsland(o,p.x,p.y)) return null;
  if(o.shape) return maskBankDirection(o,p);
  const dx=p.x-o.x,dy=p.y-o.y,r=Math.hypot(dx,dy),c=coastAt(o,Math.atan2(dy,dx));
  const side=Math.abs(c.rOut-r-FISH_BANK_INSET)<0.1 ? 1 :
    c.rIn>36 && Math.abs(r-c.rIn-FISH_BANK_INSET)<0.1 ? -1 : 0;
  if(!side || !r) return null;
  const x=side*dx/r,y=side*dy/r;
  if(insideIsland(o,p.x+x*NET_CAST_DISTANCE,p.y+y*NET_CAST_DISTANCE)) return null;
  return {x,y};
}
function fishingBank(o,obstacles){
  if(o.shape) return maskBank(o,obstacles);
  let best=null,score=-Infinity;
  for(let i=0;i<COAST_K;i++){
    const a=2*Math.PI*i/COAST_K,c=coastAt(o,a);
    if(c.rOut-c.rIn<20) continue;
    for(const side of c.rIn>36 ? [-1,1] : [1]){
      const r=side===1 ? c.rOut-FISH_BANK_INSET : c.rIn+FISH_BANK_INSET;
      const p={x:o.x+Math.cos(a)*r,y:o.y+Math.sin(a)*r},dir=fishingDirection(o,p);
      if(!dir) continue;
      // 同时检查网的两侧，优先平缓、开阔的湾岸。
      const clear=[-8,8].every(d=>!insideIsland(o,p.x+dir.x*29-dir.y*d,p.y+dir.y*29+dir.x*d));
      let distance=85;
      for(const q of obstacles) distance=Math.min(distance,Math.hypot(p.x-q.x,p.y-q.y));
      const value=distance+(side<0?8:0)+(clear?14:0)+Math.abs(dir.x)*10+dir.y*5;
      if(value>score){ score=value; best=p; }
    }
  }
  return best;
}
function positionFisheries(o){
  const sites=o.buildSites.filter(s=>s.type==='ranch');
  const buildings=o.buildings.filter(b=>b.type==='ranch');
  if(!sites.length && !buildings.length) return;
  const occupied=[...o.buildSites.filter(s=>s.type!=='ranch'),
    ...o.buildings.filter(b=>b.type!=='ranch').map(b=>b.pos),...(o.campBuildings||[]),
    o.cavePos,o.dockPos,o.guardianGate,o.armoryPos,o.smithyPos].filter(Boolean);
  // 按旧坐标配对，避免同岛两个捕鱼场读档后交换等级或错占空槽。
  const pairs=buildings.map(b=>{
    const i=sites.findIndex(s=>slotBuilding(o,s)===b);
    return {b,s:i>=0?sites.splice(i,1)[0]:null};
  });
  for(const pair of pairs) if(!pair.s) pair.s=sites.shift();
  for(const {b,s} of pairs.concat(sites.map(s=>({s})))){
    const source=b?.pos || s;
    const p=fishingDirection(o,source) ? source : fishingBank(o,occupied);
    if(!p) throw new Error('找不到可用的捕鱼岸线：'+o.name);
    if(s){ s.x=p.x; s.y=p.y; }
    if(b) b.pos={x:p.x,y:p.y};
    occupied.push(p);
  }
}
// ?????????????????????????
function needsIslandSupplies(o,first){
  return o.shape && o!==startingIsland && !o.pirateBase && !o.guardian && !o.boss && !o.fort &&
    (o.ring===1 || o===first);
}
function supplyIslandSites(o,types,first=nearestExplorableIsland(startingIsland)){
  if(!needsIslandSupplies(o,first))return types;
  const saved=(o.buildSites||[]).filter(s=>isSlotBuildType(s.type));
  const out=saved.length?saved.map(s=>s.type):types.slice();
  const required=o===first?['ranch','distillery','quarry']:['ranch','distillery'];
  for(const type of required){
    if(out.includes(type))continue;
    // ?????????????????????????
    const index=saved.length?-1:out.findIndex(t=>!required.includes(t));
    if(index<0)out.push(type);
    else out[index]=type;
  }
  return out;
}
function supplyIslandNodes(o,first=nearestExplorableIsland(startingIsland)){
  if(!needsIslandSupplies(o,first))return;
  for(const kind of o===first?['food','water','fiber','stone']:['food','water']){
    if(!(o.max[kind]>0)){
      o.max[kind]=150;
      if(!o.buildSites?.length && !(o.res[kind]>0))o.res[kind]=o.max[kind];
    }
    if(!o.nodes.some(n=>n.kind===kind)){
      const count=Math.max(3,Math.min(8,Math.round(o.baseRadius/120)));
      for(let i=0;i<count;i++)o.nodes.push({kind,x:o.x,y:o.y,phase:o.nodes.length,s:1});
    }
  }
}
function ensureBuildSites(o){
  if(o.antarctica||o.sitesReady) return o.buildSites;
  o.sitesReady = true;
  if(o.shape){
    supplyIslandNodes(o);
    return layoutNaturalIsland(o,desiredSiteTypes(o));
  }
  if(Array.isArray(o.buildSites) && o.buildSites.length === desiredSiteTypes(o).length &&
     o.buildSites.every(s => s && isSlotBuildType(s.type) && Number.isFinite(s.x) && Number.isFinite(s.y) && insideIsland(o, s.x, s.y))){
    positionFisheries(o);
    return o.buildSites;
  }
  const types = desiredSiteTypes(o), usedB = new Set(), sites = [];
  const fortRng=o.ring ? buildSiteRng(mapSeed^Math.round(o.x*7+o.y*13)) : null;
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
    if(!pt && type==='ranch') pt=fishingBank(o,[...fixedObstacles,...sites,...o.buildings.map(b=>b.pos).filter(Boolean)]);
    if(!pt){
      let fallback = null, clearance = -1;
      for(let attempt = 0; attempt < 160; attempt++){
        const c = sampleOn(o, 24, fortRng);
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
  positionFisheries(o);
  return sites;
}
function handleBuildSiteClick(o, s){
  if(!o || o.pirateBase || !s) return false;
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
    if(o.pirateBase || !o.buildSites || state.docked!==o || rally.active) continue;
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
    const dir=fishingDirection(o,s);
    ctx.fillStyle='#65472d'; ctx.fillRect(px-2,py-10,2,14);
    ctx.fillStyle='#f5edce'; ctx.fillRect(px,py-10,9,6);
    drawSilverFish(px+4,py-7,1);
    if(dir) drawFishShoal(px+dir.x*NET_CAST_DISTANCE,py+dir.y*NET_CAST_DISTANCE,t);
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
  if(o.antarctica)return false;
  const def = BUILDINGS[type];
  if(!def) return false;
  if(type==='house'){
    const {reason}=houseQuota(o);
    if(reason){banner(reason);return false}
  }
  if(crewCount() < def.unlock && !productionBlueprintKnown(def)){ banner('🏠 需要 ' + def.unlock + ' 人口解锁' + def.name); return false; }
  if(def.tech&&!hasTech(def.tech)){banner('⚗ 需要先研究：'+TECHS[def.tech].name);return false}
  let pos = null;
  if(isSlotBuildType(type)){
    if(o.pirateBase) return false;
    ensureBuildSites(o);
    const freeOfType = o.buildSites.filter(s => s.type === type && !slotBuilding(o, s));
    let slot = slotOpt || freeOfType[0] || null;
    if(slot && !freeOfType.includes(slot)) slot = null;
    if(!slot || (type==='ranch' && !fishingDirection(o,slot))){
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
  startConstruction(o,nb);
  save(); updateDockPanel(); updateHUD();
  return true;
}
function buildDock(o){
  if(o.antarctica)return;
  if(crewCount() < 35){ banner('⚓ 需要 35 人口解锁船坞'); return; }
  if(o.dock || !canAfford(DOCK_COST)) return;
  pay(DOCK_COST,'build:dock');
  o.dock = true;
  const dp = o.shape ? o.portSite : islandShorePoint(o, boat.x, boat.y, -5);
  o.dockPos = {x:dp.x,y:dp.y};
  SFX.play('build');
  buildBurst(o.x, o.y);
  save(); updateDockPanel(); updateHUD();
  banner('⚓ 船坞建成！可以造货船跑航线了');
}
function buildingTimeScale(o){
  const beastsAlive=o.beasts.some(b=>b.hp>0)||o.boss?.hp>0;
  return (beastsAlive?2:1)*weatherWorkMul();
}
function updateBuildings(dt){
  for(const o of islands){
    for(const b of o.buildings){
      ensureBuildingState(b);
      b.flashT = Math.max(0,b.flashT-dt);
    }
    if(!o.buildings.length || !o.garrison) continue;
    const slow=buildingTimeScale(o);
    // 每人只操作已走到的工位。轮岗或缺料保留进度，不预扣原料。
    for(const w of o.garrisonCrew||[]){
      if(!atProductionPost(w) || !o.buildings.includes(w.post)) continue;
      const b=w.post, def=BUILDINGS[b.type], iv=def.interval * slow / b.level;
      if(def.item && itemProductionBlock(o,b))continue;
      b.t+=dt;
      if(b.t>=iv) b.t=produceBuilding(o,b.type) ? 0 : iv;
    }
  }
}

