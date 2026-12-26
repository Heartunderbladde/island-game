// ================= 黑帆海盗根据地（开局固定预置 4 座，登陆即迎战） =================
const CAMP_BUILD_TYPES = {
  still: {name: '海盗私酒坊', res: 'food', interval: 9, hp: 28, color: '#d88c4a', desc: '酿私酒与口粮'},
  forge: {name: '黑帆军械坊', res: 'stone', interval: 11, hp: 36, color: '#9fb2c8', desc: '打造铁器与石料'},
  depot: {name: '海盗赃物仓', res: 'wood', interval: 8, hp: 30, color: '#c9a45a', desc: '囤积掠夺木料'}
};
function makeCampGuardObject(x, y, hp, seed){
  const b={isCampPirate: true, x, y, tx: x, ty: y, homeX: x, homeY: y,
    wt: (seed % 20) * 0.12, cool: 0, atkT: 0,
    aggro: false, provokeT: 0, flip: seed % 2 ? -1 : 1, seed: seed % 10, flashT: 0};
  setCampStrength(b,0,hp==null ? undefined : Math.max(1,Math.round(hp)));
  return b;
}
function setupPirateStrongholds(arr){
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  let near0 = arr[0];
  for(const o of arr) if(Math.hypot(o.x - cx, o.y - cy) < Math.hypot(near0.x - cx, near0.y - cy)) near0 = o;
  const cands = arr.filter(o => !o.boss && o !== near0 && (o.ring ||
    (Math.hypot(o.x - cx, o.y - cy) >= 1500 && Math.hypot(o.x - cx, o.y - cy) <= 9200)));
  const lrng = seededRandom((mapSeed ^ 0x6a09e667) >>> 0);
  const lr = (a, b) => a + (b - a) * lrng(), lri = (a, b) => Math.floor(lr(a, b + 1));
  const landPt = (o, minDHome, maxDHome) => {
    for(let t = 0; t < 40; t++){
      const a = lr(0, Math.PI * 2), r = lr(minDHome, maxDHome);
      const x = (o.campCenter ? o.campCenter.x : o.x) + Math.cos(a) * r, y = (o.campCenter ? o.campCenter.y : o.y) + Math.sin(a) * r;
      if(insideIsland(o, x, y)) return {x, y};
    }
    return {x: o.campCenter ? o.campCenter.x : o.x, y: o.campCenter ? o.campCenter.y : o.y};
  };
  const chosen = [], angles = [-2.35, -0.75, 0.75, 2.35];
  const angDiff = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  for(const [index,targetA] of angles.entries()){
    let best = null, bestScore = Infinity;
    for(const o of cands){
      if(chosen.includes(o) || (o.ring && o.ring!==[1,2,2,3][index])) continue;
      const a = Math.atan2(o.y - cy, o.x - cx);
      const s = angDiff(a, targetA) * 1000 + Math.hypot(o.x - cx, o.y - cy) * 0.02;
      if(s < bestScore){ bestScore = s; best = o; }
    }
    if(best) chosen.push(best);
  }
  const themes=shuffledForts();
  for(const o of chosen){
    o.originalBeasts = o.beasts;
    o.pirateBase = true;
    o.fort=themes.shift();
    o.name='黑帆寨·'+o.fort.title+' · '+o.name;
    o.campChestDone = false;
    o.beasts = []; o.deferredBeasts = [];
    o.campCenter = {x: o.x, y: o.y};
    if(!insideIsland(o, o.campCenter.x, o.campCenter.y)){
      const lp = sampleOnLocal(o, lrng);
      o.campCenter = lp;
    }
    o.campBuildings = [];
    const types = ['still', 'forge', 'depot'];
    for(const t of types){
      let pt = landPt(o, 14, 55);
      for(let tries = 0; tries < 20; tries++){
        if(o.campBuildings.every(b => Math.hypot(b.x - pt.x, b.y - pt.y) >= 26)) break;
        pt = landPt(o, 14, 60);
      }
      const def = CAMP_BUILD_TYPES[t];
      o.campBuildings.push({isCampBuilding: true, type: t, x: pt.x, y: pt.y, hp: def.hp, maxHp: def.hp, ruined: false, prodT: lr(0, 3), stock: 0, seed: lr(0, 10), flashT: 0});
    }
    o.campGuardSpots = [];
    const gn = lri(3, 4);
    for(let g = 0; g < gn; g++){
      const gp = landPt(o, 12, 48);
      o.campGuardSpots.push(gp);
      o.beasts.push(makeCampGuardObject(gp.x, gp.y, null, lri(0, 999)));
    }
    // 旧版已有聚落可能在读档阶段取消据点，保留其原始海岸。
    o.originalTerrain={R:o.R,coast:o.coast,carve:o.carve,lagoon:o.lagoon,trees:o.trees,nodes:o.nodes,cavePos:o.cavePos};
    o.coast={rOut:[],rIn:[]};
    o.trees=[];o.nodes=[];
    if(o.cavePos) o.cavePos={...o.cavePos};
    // 要塞模板原有大小两档。新地图从同一档起放大，塔与后续增援按最终格距定位。
    if(o.ring)o.R=384;
    setupFortress(o);
    if(o.ring>1)scaleRingFort(o);
    o.campRank=0;
    for(const b of o.beasts) setCampStrength(b,0,undefined,o);
    addCampTowers(o);
  }
}
function scaleRingFort(o){
  const factor=1+.1*(o.ring-1);
  o.R*=factor;
  o.fortScale*=factor;
  // 渔场与泊位按极坐标岸线寻岸，必须和格子碰撞同步缩放。
  for(const radii of [o.coast.rOut,o.coast.rIn]){
    for(let k=0;k<radii.length;k++)radii[k]*=factor;
  }
  // 从模板原坐标直接投影，避免浮点二次缩放使建筑与交互锚点分离。
  const t=o.fort,center=fortTilePoint(o,t.center);
  Object.assign(o.campCenter,center);Object.assign(o.campPos,center);
  const ids={still:'pirate_tavern',forge:'black_sail_armory',depot:'pirate_loot_warehouse'};
  for(const b of o.campBuildings){
    const p=t.placements.find(p=>p.id===ids[b.type]);
    Object.assign(b,fortWorld(o,p.x,p.y));
  }
  for(const [i,b] of o.beasts.entries()){
    const {x,y}=fortTilePoint(o,t.guards[i]);
    Object.assign(o.campGuardSpots[i],{x,y});
    Object.assign(b,{x,y,tx:x,ty:y,homeX:x,homeY:y});
  }
  for(const q of o.treasure)Object.assign(q,fortWorld(o,q.u,q.v));
  if(o.cavePos){
    o.cavePos.x=o.x+(o.cavePos.x-o.x)*factor;
    o.cavePos.y=o.y+(o.cavePos.y-o.y)*factor;
  }
}
function sampleOnLocal(o, lrng){
  for(let i = 0; i < 60; i++){
    const a = lrng() * Math.PI * 2, r = Math.sqrt(lrng()) * (o.R || 100) * 0.8;
    const x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r;
    if(insideIsland(o, x, y)) return {x, y};
  }
  return fixedCampPoint(o);
}


// 塔和枪手共用一条耐久，战斗坐标固定在塔脚，射击和人物绘制从塔台起算。
function setCampStrength(b,g,hp,o){
  const factor=o?.ring===1 ? .85 : o?.ring===3 ? 1.2 : 1;
  b.growth=g;
  b.maxHp=Math.round(factor*(b.tower ? 34+Math.round(38*g) : 24+Math.round(26*g)));
  b.raiderDmg=Math.round(factor*(b.tower ? 4+Math.round(5*g) : 5+Math.round(6*g)));
  b.raidSpeed=28+5*g;
  b.hp=b.lastCampHp=Math.min(b.maxHp,hp??b.maxHp);
  if(b.tower){
    b.ranged=true; b.range=120+Math.round(40*g);
    b.shotInterval=2.4-.8*g;
  }
}
function addCampTowers(o,saved){
  for(const p of o.fort.placements.filter(p=>p.id==='watchtower_beacon')){
    const hp=saved?.[p.role];
    if(hp===0) continue;
    const {x,y}=fortWorld(o,p.x,p.y);
    const b=makeCampGuardObject(x,y,1,p.x);
    b.tower=p.role;
    b.platformHeight=Math.round(50*o.fortScale);
    b.atkT=.65;
    setCampStrength(b,o.campRank,hp,o);
    o.beasts.push(b);
  }
}
function scaleCampDefenses(o,g){
  if(o.campChestDone || o.campEngaged || g<=o.campRank) return;
  // 开战前随进度增援；战斗和读档不补回伤亡。
  for(const [i,point] of o.fort.reserves.entries()){
    const threshold=[.33,.67][i];
    if(o.campRank>=threshold || g<threshold) continue;
    const spot=fortTilePoint(o,point);
    o.campGuardSpots.push(spot);
    o.beasts.push(makeCampGuardObject(spot.x,spot.y,1,point[0]*FORT_TILE));
  }
  o.campRank=g;
  for(const b of o.beasts) if(b.isCampPirate && b.hp>0) setCampStrength(b,g,undefined,o);
}

// 占领后移出敌方设施列表，船长和炮弹都不再锁定它。存档仍按原三座设施的顺序写入。
function campStructures(o){
  if(!o.capturedForge) return o.campBuildings;
  const all=o.campBuildings.slice();
  all.splice(1,0,o.capturedForge);
  return all;
}
function takeCampForge(o){
  if(!o?.pirateBase || !o.campChestDone || o.capturedForge || o.beasts.some(b=>b.isCampPirate && b.hp>0)) return false;
  const index=o.campBuildings.findIndex(b=>b.type==='forge' && b.hp>0 && !b.ruined);
  if(index<0) return false;
  o.capturedForge=o.campBuildings.splice(index,1)[0];
  return true;
}
