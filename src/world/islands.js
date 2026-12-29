function makeIsland(x, y, r, type, name){
  const o = {x, y, name, type, lobes: [], carve: null, lagoon: null, coast: null,
             trees: [], deco: [], beasts: [], max: null, res: null,
             garrison: 0, stock: {wood:0,stone:0,fiber:0,food:0,water:0},
             prodT: 0, cave: false, cavePos: null, caveCd: 0, caveExplored: false, buildings: [],
             known:false, dock: false, boss: null,
             smithy: false, smithyPos: null, armory: false, armoryPos: null,
             nodes: [], patches: [], ground: []};
  if(type === 'round'){
    o.lobes.push({dx: 0, dy: 0, rx: r, ry: r});
  } else if(type === 'ellipse'){
    o.lobes.push({dx: 0, dy: 0, rx: r, ry: r*rnd(0.6, 0.8)});
  } else if(type === 'blob'){
    o.lobes.push({dx: -r*0.5, dy: rnd(-4,4), rx: r*0.7, ry: r*0.7});
    o.lobes.push({dx: r*0.45, dy: rnd(-4,4), rx: r*0.55, ry: r*0.55});
  } else if(type === 'crescent'){
    o.lobes.push({dx: 0, dy: 0, rx: r, ry: r});
    o.carve = {dx: r*0.45, dy: -r*0.15, r: r*0.68};
  } else {
    o.lobes.push({dx: 0, dy: 0, rx: r, ry: r});
    o.lagoon = {dx: 0, dy: 0, r: r*0.45};
  }
  o.R = Math.max.apply(null, o.lobes.map(l => Math.hypot(l.dx, l.dy) + Math.max(l.rx, l.ry)));
  const area = Math.PI * r * r;
  // 面积约为旧版 1/4（半径减半）后的内容密度：按面积比例，保底下调避免秃岛
  const tn = Math.min(260, Math.max(14, Math.round(area / 9000)));
  for(let i=0;i<tn;i++){ const p = sampleOn(o, 8);
    o.trees.push({dx: p.x-x, dy: p.y-y, kind: ri(0, 2), s: rnd(0.85, 1.25)}); }
  const dn = Math.min(140, Math.max(10, Math.round(area / 18000)));
  for(let i=0;i<dn;i++){ const p = sampleOn(o, 6);
    o.deco.push({dx: p.x-x, dy: p.y-y, kind: Math.random()<0.5?'rock':'bush'}); }
  // 地表细节：草簇、花、沙砾、小贝壳等，让大岛不再是一块纯色
  const pn = Math.min(2400, Math.max(120, Math.round(area / 1300)));
  const kindWheel = [0,0,0,1,1,2,2,3,4,4,4,5,5,5,5];
  for(let i=0;i<pn;i++){
    const p = sampleOn(o, 3);
    o.patches.push({x:p.x, y:p.y, kind:kindWheel[ri(0, kindWheel.length-1)], seed:rnd(0,10)});
  }
  // 大块草地色斑，打破成片纯色
  const gn = Math.min(220, Math.max(14, Math.round(area / 20000)));
  for(let i=0;i<gn;i++){
    const p = sampleOn(o, 20);
    o.ground.push({x:p.x, y:p.y, rx:rnd(18, 68), ry:rnd(12, 44), tone:ri(0, 2)});
  }
  const bn = Math.max(2, Math.round(area / 150000)); // 野兽按面积缩放
  for(let i=0;i<bn;i++){
    const p = sampleOn(o, 10);
    o.beasts.push({x: p.x, y: p.y, tx: p.x, ty: p.y, hp: 4, wt: 0, cool: 0, atkT: 0,
                   respawnT: 0, aggro: false, flip: 1, seed: Math.random()*10});
  }
  if(Math.random() < 0.55){
    o.cave = true;
    o.cavePos = sampleOn(o, 7);
  }
  o.max = {
    wood:  ri(200, 420),
    stone: Math.random()<0.75 ? ri(120, 280) : 0,
    fiber: Math.random()<0.85 ? ri(110, 260) : 0,
    food:  ri(140, 300),
    water: ri(140, 300)
  };
  o.res = Object.assign({}, o.max);
  return o;
}

function addResourceNodes(o){
  o.nodes = [];
  if(o.pirateBase) return;
  for(const k of Object.keys(o.max)){
    if(o.max[k] <= 0) continue;
    const base = Math.max(3, Math.min(8, Math.round(o.R/120)));
    const n = k === 'wood' ? base + 1 : base;
    for(let i=0;i<n;i++){
      const p = sampleOn(o, 18);
      o.nodes.push({x:p.x, y:p.y, kind:k, phase:rnd(0,10), s:rnd(0.85,1.25)});
    }
  }
}
// v2 先用最终外接半径预留水道，再生成岛上内容。独立随机流使补选落点不影响资源。
function ringMapPlan(seed){
  const rng=seededRandom(seed^0x4e415554),range=(a,b)=>a+(b-a)*rng();
  const sites=[],lairs=[],tau=Math.PI*2;
  const r=range(165,195),angle=range(0,tau),d=r*1.56+range(85,130);
  const start={ring:1,x:WORLD_W/2+Math.cos(angle)*d,y:WORLD_H/2+Math.sin(angle)*d,
    r,baseRadius:r,R:r*1.56};
  sites.push(start);
  function position(ring,angle,inner,outer,R){
    for(let i=0;i<512;i++){
      const a=angle+range(-1,1)*(i<24 ? .21 : i<80 ? .55 : Math.PI),dist=range(inner,outer);
      const x=start.x+Math.cos(a)*dist,y=start.y+Math.sin(a)*dist;
      if(Math.min(x,WORLD_W-x,y,WORLD_H-y)<R+180)continue;
      if(sites.some(q=>Math.hypot(x-q.x,y-q.y)<R+q.R+700))continue;
      if(lairs.some(q=>Math.hypot(x-q.x,y-q.y)<R+1200))continue;
      return {x,y,ring};
    }
    throw Error('海图没有可用水道：环 '+ring);
  }
  for(const [ring,count,inner,outer] of [[1,3,1880,2060],[2,5,3440,3670],[3,5,4950,5400],[4,2,6500,6850]]){
    const angle=ring===4?range(-.6,.6):range(0,tau);
    for(let i=0;i<count;i++){
      // 原始面积决定林木与兽群数量，模板岸线在基础尺寸上逐环放大。
      const r=range(200,425),baseRadius=(275+(r-200)*.1)*(1+(ring-1)*.1),R=baseRadius*1.56;
      sites.push({...position(ring,angle+i*tau/count,inner,outer,R),r,baseRadius,R});
    }
    if(ring===3){
      for(const a of [angle+tau*.1,angle+tau*.7])lairs.push(position(3,a,inner,outer,700));
    }
  }
  return {sites,lairs};
}
function makeRingIslands(plan){
  const arr=plan.sites.map(({x,y,r,ring,baseRadius},i)=>{
    const o=makeIsland(x,y,r,ISLAND_TYPES[i%ISLAND_TYPES.length],NAMES[i%NAMES.length]);
    organicizeIsland(o,i);
    Object.assign(o,{ring,baseRadius,R:baseRadius});
    return o;
  });
  return finishIslands(arr);
}
// v1 保持原始随机流、索引和岛屿分配。
function makeIslands(legacyCount=16){
  const arr = [];
  let guard = 0;
  while(arr.length < 16 && guard++ < 9000){
    const x = rnd(1000, WORLD_W-1000), y = rnd(1000, WORLD_H-1000), r = rnd(200, 425); // 半径减半 ≈ 面积 1/4
    if(Math.hypot(x-WORLD_W/2, y-WORLD_H/2) < 1600) continue;
    if(arr.some(o => Math.hypot(o.x-x, o.y-y) < o.R + r*1.2 + 700)) continue;
    const type = ISLAND_TYPES[arr.length % ISLAND_TYPES.length];
    arr.push(makeIsland(x, y, r, type, NAMES[arr.length % NAMES.length]));
  }
  // 保证首个岛离出生点近（岸边距离 ≤500，绝对不超 1000）
  {
    const cx = WORLD_W/2, cy = WORLD_H/2;
    const shore = Math.min.apply(null, arr.map(o => Math.hypot(o.x-cx, o.y-cy) - o.R));
    if(shore > 500){
      let placed = false;
      for(let ai = 0; ai < 24 && !placed; ai++){
        const a = rnd(0, Math.PI*2);
        const r = rnd(160, 200);
        const d = r + rnd(80, 200); // 岸边距离 80~200，开局十几秒可达
        const x = cx + Math.cos(a)*d, y = cy + Math.sin(a)*d;
        if(arr.some(o => Math.hypot(o.x-x, o.y-y) < o.R + r + 200)) continue;
        const type = ISLAND_TYPES[arr.length % ISLAND_TYPES.length];
        arr.unshift(makeIsland(x, y, r, type, NAMES[arr.length % NAMES.length]));
        placed = true;
      }
      if(!placed){
        // 兜底：把最近的岛平移到出生点附近（相对坐标生成内容不受影响）
        let n0 = arr[0];
        for(const o of arr) if(Math.hypot(o.x-cx, o.y-cy) < Math.hypot(n0.x-cx, n0.y-cy)) n0 = o;
        const a = Math.atan2(n0.y-cy, n0.x-cx);
        n0.x = cx + Math.cos(a)*(n0.R + 150);
        n0.y = cy + Math.sin(a)*(n0.R + 150);
      }
    }
  }
  // 仅为兼容旧地图，重放旧版半径计算和随机流（节点数量、要塞大小、初始资源）。
  // 模板落位后不再保留自然岛的极坐标岸线。
  arr.forEach((o, i) => organicizeIsland(o, i));
  // 旧版 unshift 起始岛后会留下第 17 项。只在新地图截断，旧档保留全部索引。
  arr.length=Math.min(arr.length,legacyCount);
  return finishIslands(arr);
}
function finishIslands(arr){
  // 最远的岛变成 Boss 岛
  let far = arr[0];
  for(const o of arr) if(Math.hypot(o.x-WORLD_W/2, o.y-WORLD_H/2) > Math.hypot(far.x-WORLD_W/2, far.y-WORLD_H/2)) far = o;
  far.name = '👑 巨兽岛';
  far.beasts = [];
  far.cave = false;
  const bp = sampleOn(far, 12);
  far.boss = {x: bp.x, y: bp.y, tx: bp.x, ty: bp.y, hp: 80, maxHp: 80, wt: 0, cool: 0,
              atkT: 0, respawnT: 0, aggro: false, flip: 1, seed: 0, isBoss: true,
              slamT: 4};
  // 离出生点最近的岛必定五种资源全有
  let near0 = arr[0];
  for(const o of arr) if(Math.hypot(o.x-WORLD_W/2, o.y-WORLD_H/2) < Math.hypot(near0.x-WORLD_W/2, near0.y-WORLD_H/2)) near0 = o;
  // 保留生成时的随机序列，在分配守卫和模板之前清掉初始岛洞口。
  Object.assign(near0,{known:true,cave:false,cavePos:null,caveCd:0,caveExplored:false});
  Object.keys(near0.max).forEach(k => { if(near0.max[k] <= 0) near0.max[k] = ri(150, 260); });
  near0.res = Object.assign({}, near0.max);
  setupPirateStrongholds(arr);
  for(const o of arr) addResourceNodes(o);
  setupGuardianCaves(arr,near0);
  assignIslandShapes(arr,near0,far);
  return arr;
}
// 必须在生成之前选定版本，未标版本的存档继续走原生成器。
const savedMap=(()=>{
  try{
    const data=JSON.parse(localStorage.getItem(SAVE_KEY));
    // v2 只生成 16 岛。即便补写过版本号，17 岛档也必须完整重放，不能截掉最后一岛。
    if(data?.isl?.length===17)return {version:1,count:17};
    if(data && data.mapVersion!==2)return {version:1,count:16};
  }catch(e){}
  return {version:2};
})();
const ringPlan=savedMap.version===2 ? ringMapPlan(mapSeed) : null;
let islands;
try{
  Math.random = seededRandom(mapSeed);
  islands = ringPlan ? makeRingIslands(ringPlan) : makeIslands(savedMap.count);
}finally{
  Math.random = REAL_RANDOM;
}
// islands 只保存原版岛索引（旧档凭长度区分 16 / 17 岛）。巢穴校正后才追加特殊陆块。
const landmasses=islands.slice();
