// ================= 黑帆海盗根据地（开局固定预置 4 座，登陆即迎战） =================
const CAMP_BUILD_TYPES = {
  still: {name: '海盗私酒坊', res: 'food', interval: 9, hp: 28, color: '#d88c4a', desc: '酿私酒与口粮'},
  forge: {name: '黑帆军械坊', res: 'stone', interval: 11, hp: 36, color: '#9fb2c8', desc: '打造铁器与石料'},
  depot: {name: '海盗赃物仓', res: 'wood', interval: 8, hp: 30, color: '#c9a45a', desc: '囤积掠夺木料'}
};
function makeCampGuardObject(x, y, hp, seed){
  return {isCampPirate: true, x, y, tx: x, ty: y, homeX: x, homeY: y,
    hp: Math.max(1, Math.round(hp)), maxHp: 14, wt: (seed % 20) * 0.12, cool: 0, atkT: 0,
    aggro: false, provokeT: 0, flip: seed % 2 ? -1 : 1, seed: seed % 10, raiderDmg: 4, raidSpeed: 28, growth: 0, flashT: 0};
}
function setupPirateStrongholds(arr){
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  let near0 = arr[0];
  for(const o of arr) if(Math.hypot(o.x - cx, o.y - cy) < Math.hypot(near0.x - cx, near0.y - cy)) near0 = o;
  const cands = arr.filter(o => !o.boss && o !== near0 && Math.hypot(o.x - cx, o.y - cy) >= 1500 && Math.hypot(o.x - cx, o.y - cy) <= 9200);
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
  for(const targetA of angles){
    let best = null, bestScore = Infinity;
    for(const o of cands){
      if(chosen.indexOf(o) >= 0) continue;
      const a = Math.atan2(o.y - cy, o.x - cx);
      const s = angDiff(a, targetA) * 1000 + Math.hypot(o.x - cx, o.y - cy) * 0.02;
      if(s < bestScore){ bestScore = s; best = o; }
    }
    if(best) chosen.push(best);
  }
  for(const o of chosen){
    o.originalBeasts = o.beasts;
    o.pirateBase = true;
    o.name = '黑帆寨·' + o.name;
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
      o.beasts.push(makeCampGuardObject(gp.x, gp.y, 14, lri(0, 999)));
    }
    setupFortress(o);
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

