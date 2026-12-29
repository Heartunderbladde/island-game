// ================= 地图种子（让岛屿布局跨刷新保持稳定） =================
// Legacy preview links keep their own seed and save. Gameplay is shared.
const BOSS_PREVIEW = new URLSearchParams(location.search).get('bossPreview')==='1' ||
  document.documentElement.hasAttribute('data-boss-preview');
// dev 外挂用独立存档键：作弊数据不会污染正常存档
const DEV_MODE = /[?&]dev=1/.test(location.search);
const SAVE_KEY = BOSS_PREVIEW ? (DEV_MODE?'island-boss-preview-dev':'island-boss-preview') : DEV_MODE ? 'island-boat-save-dev' : 'island-boat-save-v5';
if(DEV_MODE && /[?&]cleardata=1/.test(location.search)){
  try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
}
const MAP_SEED_KEY = BOSS_PREVIEW ? 'island-boss-preview-map' : 'island-boat-map-seed-v1';
const REAL_RANDOM = Math.random;
let mapSeed = 0;
try{
  mapSeed = parseInt(localStorage.getItem(MAP_SEED_KEY) || '', 10);
  if(!mapSeed){
    mapSeed = ((Date.now() ^ Math.floor(REAL_RANDOM()*0xffffffff)) >>> 0) || 1;
    localStorage.setItem(MAP_SEED_KEY, String(mapSeed));
  }
}catch(e){ mapSeed = 987654321; }
function seededRandom(seed){
  let a = seed >>> 0;
  return function(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ================= 岛屿生成 =================
const NAMES = ['椰风岛','翡翠礁','白沙洲','碎星岛','青苔屿','落日岛','鱼骨礁','风铃屿',
               '珊瑚岛','迷雾岛','金沙滩','龟背岛','幽灵屿','龙脊岛','沉船湾','秘境岛'];
const ISLAND_TYPES = ['round','ellipse','blob','crescent','atoll'];

// ================= 有机海岸（v3.8） =================
// 岛形用极坐标海岸线表示：o.coast = {rOut[], rIn[], hasInner}
// 陆地 = rIn < d < rOut 的环带；实心岛 rIn=0；月牙湾/环礁有开口水道（rIn>=rOut 的扇区）
// 海岸在岛屿中心确定后生成（独立确定性流），不改变 makeIslands 的 rnd 消费序列，
// 因此旧地图种子的岛中心/布局完全不变；落在水里的地表内容会被移回陆地
const COAST_K = 96; // 更细的海岸线采样
function buildCoast(o, idx){
  const K = COAST_K;
  const rOut = new Array(K), rIn = new Array(K);
  const rng = seededRandom(((mapSeed ^ Math.imul(idx+1, 0x9e3779b9)) >>> 0) || 1);
  // 谐波噪声：2~5 阶正弦叠加出自然不规则的海岸线
  function makeNoise(amp){
    const hs = [];
    for(let h = 2; h <= 5; h++) hs.push({h, a: amp*(0.55 + rng()*0.45)/Math.pow(h, 0.9), p: rng()*Math.PI*2});
    return th => hs.reduce((s, x) => s + x.a*Math.sin(x.h*th + x.p), 0);
  }
  const nOut = makeNoise(o.type === 'round' ? 0.06 : o.type === 'ellipse' ? 0.15 : 0.11); // 椭圆噪声更大，长条/半岛感
  const nIn = makeNoise(0.07);
  // 解析求射线与各瓣叶椭圆的并集外沿
  function lobeExit(th){
    const ux = Math.cos(th), uy = Math.sin(th);
    let best = 0;
    for(const lb of o.lobes){
      const A = (ux*ux)/(lb.rx*lb.rx) + (uy*uy)/(lb.ry*lb.ry);
      const B = -2*((ux*lb.dx)/(lb.rx*lb.rx) + (uy*lb.dy)/(lb.ry*lb.ry));
      const C = (lb.dx*lb.dx)/(lb.rx*lb.rx) + (lb.dy*lb.dy)/(lb.ry*lb.ry) - 1;
      const disc = B*B - 4*A*C;
      if(disc <= 0 || A === 0) continue;
      const t = (-B + Math.sqrt(disc))/(2*A);
      if(t > best) best = t;
    }
    return best;
  }
  // 射线与挖空圆的交点区间（月牙湾的水域）
  function carveSpan(th){
    if(!o.carve) return null;
    const ux = Math.cos(th), uy = Math.sin(th);
    const dot = ux*o.carve.dx + uy*o.carve.dy;
    const c2 = o.carve.dx*o.carve.dx + o.carve.dy*o.carve.dy - o.carve.r*o.carve.r;
    const disc = dot*dot - c2;
    if(disc <= 0) return null;
    const sq = Math.sqrt(disc);
    return [dot - sq, dot + sq];
  }
  // 环礁开口水道：确定性扇区，湾口宽 ~48°
  const mouthAng = o.lagoon ? rng()*Math.PI*2 : 0;
  const mouthHalf = 0.42;
  for(let i = 0; i < K; i++){
    const th = i/K*Math.PI*2;
    let ro = lobeExit(th), ri2 = 0, water = false;
    if(o.carve){
      const sp = carveSpan(th);
      if(sp){
        const t1 = sp[0], t2 = sp[1];
        if(t1 > 6 && t1 < ro) ro = t1;           // 湾底外沿（陆地到湾边为止）
        else if(t1 <= 6 && t2 > 6){
          if(t2 >= ro){ water = true; }           // 湾口水道：无陆地
          else ri2 = t2;                          // 湾内侧水线
        }
      }
    } else if(o.lagoon){
      ri2 = o.lagoon.r;
      // 开口扇区：角距离小于半宽 → 水道（无陆地）
      let da = Math.abs(((th - mouthAng) % (Math.PI*2) + Math.PI*3) % (Math.PI*2) - Math.PI);
      if(da < mouthHalf) water = true;
    }
    // 有机扰动（保留最小环带/通道，不封死湾口）
    ro = Math.max(10, ro*(1 + nOut(th)));
    if(water){ rOut[i] = ro; rIn[i] = ro; continue; } // 水道标记在噪声之后生效
    if(ri2 > 0){
      ri2 = Math.max(6, ri2*(1 + nIn(th)));
      if(ri2 > ro - 14) ri2 = Math.max(0, ro - 14);
    }
    rOut[i] = ro; rIn[i] = ri2;
  }
  let hasInner = false, R = 0;
  for(let i = 0; i < K; i++){ if(rIn[i] > 6) hasInner = true; if(rOut[i] > R) R = rOut[i]; }
  o.coast = {rOut, rIn, hasInner};
  o.R = R;
}
// 角度插值查海岸半径
function coastAt(o, ang){
  const c = o.coast;
  let f = ((ang % (Math.PI*2)) + Math.PI*2) % (Math.PI*2) / (Math.PI*2) * COAST_K;
  const i0 = Math.floor(f) % COAST_K, i1 = (i0 + 1) % COAST_K, t = f - Math.floor(f);
  return {rOut: c.rOut[i0]*(1-t) + c.rOut[i1]*t, rIn: c.rIn[i0]*(1-t) + c.rIn[i1]*t};
}
// 生成海岸并把落水的地表内容移回陆地
function organicizeIsland(o, idx){
  buildCoast(o, idx);
  const fixAbs = p => {
    if(insideIsland(o, p.x, p.y)) return;
    const q = sampleOn(o, 10);
    p.x = q.x; p.y = q.y;
  };
  for(const tr of o.trees){
    if(!insideIsland(o, o.x+tr.dx, o.y+tr.dy)){
      const q = sampleOn(o, 8);
      tr.dx = q.x - o.x; tr.dy = q.y - o.y;
    }
  }
  for(const dc of o.deco){
    if(!insideIsland(o, o.x+dc.dx, o.y+dc.dy)){
      const q = sampleOn(o, 6);
      dc.dx = q.x - o.x; dc.dy = q.y - o.y;
    }
  }
  o.patches.forEach(fixAbs);
  o.ground.forEach(fixAbs);
  o.nodes.forEach(fixAbs);
  for(const b of o.beasts){
    if(!insideIsland(o, b.x, b.y)){
      const q = sampleOn(o, 10);
      b.x = q.x; b.y = q.y;
    }
    b.tx = b.x; b.ty = b.y;
  }
  if(o.cavePos && !insideIsland(o, o.cavePos.x, o.cavePos.y)) o.cavePos = sampleOn(o, 7);
}
// 判断点是否在岛上
function insideIsland(o, x, y){
  if(o.shape) return !!o.shape.land[islandPixel(o,x,y)];
  if(o.fortScale){
    const {tx,ty}=fortCell(o,x,y);
    return !!o.fort.grid[ty]?.[tx];
  }
  if(o.coast){
    const dx = x - o.x, dy = y - o.y;
    const d = Math.hypot(dx, dy);
    if(d > o.R) return false;
    const c = coastAt(o, Math.atan2(dy, dx));
    return d <= c.rOut - 4 && (o.antarctica || d >= c.rIn + 4);
  }
  // 建造期（海岸生成前）退回瓣叶判定
  let inLobe = false;
  for(const lb of o.lobes){
    const nx = (x - (o.x+lb.dx)) / Math.max(1, lb.rx-5);
    const ny = (y - (o.y+lb.dy)) / Math.max(1, lb.ry-5);
    if(nx*nx + ny*ny <= 1){ inLobe = true; break; }
  }
  if(!inLobe) return false;
  if(o.carve && Math.hypot(x-(o.x+o.carve.dx), y-(o.y+o.carve.dy)) < Math.max(0, o.carve.r-4)) return false;
  if(o.lagoon && Math.hypot(x-o.x, y-o.y) < Math.max(0, o.lagoon.r-4)) return false;
  return true;
}
function sampleOn(o, inset, fortRng){
  if(o.shape) return maskLandPoint(o,inset);
  if(o.fortScale){
    const cells=o.fort.cells;
    const c=cells[fortRng ? Math.floor(fortRng()*cells.length) : ri(0,cells.length-1)];
    return fortWorld(o,c.x,c.y);
  }
  for(let i=0;i<10&&o.lobes.length;i++){
    const lb = o.lobes[ri(0, o.lobes.length-1)];
    const a = rnd(0, Math.PI*2), d = Math.sqrt(Math.random());
    const px = Math.cos(a)*d*Math.max(3, lb.rx-inset);
    const py = Math.sin(a)*d*Math.max(3, lb.ry-inset);
    const p = {x: o.x+lb.dx+px, y: o.y+lb.dy+py};
    if(o.carve && Math.hypot(p.x-(o.x+o.carve.dx), p.y-(o.y+o.carve.dy)) < o.carve.r+4) continue;
    if(o.lagoon && Math.hypot(p.x-o.x, p.y-o.y) < o.lagoon.r+4) continue;
    if(o.coast && !insideIsland(o, p.x, p.y)) continue;
    return p;
  }
  // 兜底必须仍落在真实陆地，不能把环礁中心的内水当作陆地
  if(o.coast){
    for(let i = 0; i < COAST_K*2; i++){
      const th = i/(COAST_K*2)*Math.PI*2, c = coastAt(o, th);
      for(let j = 0; j <= 12; j++){
        const d = c.rIn + 4.1 + Math.max(0, c.rOut-c.rIn-8.2)*j/12;
        const p = {x: o.x + Math.cos(th)*d, y: o.y + Math.sin(th)*d};
        if(insideIsland(o, p.x, p.y)) return p;
      }
    }
  }
  for(const lb of o.lobes){
    const p = {x:o.x+lb.dx,y:o.y+lb.dy};
    if(insideIsland(o,p.x,p.y)) return p;
  }
  return {x: o.x, y: o.y};
}
function moveOnLand(o, e, nx, ny){
  if(o.shape){
    const dx=nx-e.x,dy=ny-e.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/o.islandScale));
    let moved=false;
    for(let i=0;i<n;i++){
      const x=e.x+dx/n,y=e.y+dy/n;
      if(insideIsland(o,x,y)){e.x=x;e.y=y}
      else if(dx && insideIsland(o,x,e.y)) e.x=x;
      else if(dy && insideIsland(o,e.x,y)) e.y=y;
      else break;
      moved=true;
    }
    return moved;
  }
  if(insideIsland(o,nx,ny)){e.x=nx;e.y=ny;return true}
  if(insideIsland(o,nx,e.y)){e.x=nx;return true}
  if(insideIsland(o,e.x,ny)){e.y=ny;return true}
  if(!insideIsland(o,e.x,e.y)){const p=sampleOn(o,8);e.x=p.x;e.y=p.y;e.tx=p.x;e.ty=p.y}
  return false;
}
function fixedCampPoint(o, obstacles=[]){
  if(o.shape) return o.campPos || maskLandPoint(o,18);
  let fallback;
  for(let i=0;i<COAST_K;i++){
    const th=i/COAST_K*Math.PI*2,c=coastAt(o,th),d=c.rIn+4.1+Math.max(0,c.rOut-c.rIn-8.2)*0.35;
    const p={x:o.x+Math.cos(th)*d,y:o.y+Math.sin(th)*d};
    if(!insideIsland(o,p.x,p.y)) continue;
    if(!fallback) fallback=p;
    if(obstacles.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>=30)) return p;
  }
  return fallback || sampleOn(o,8);
}
function crewLanding(o){
  if(o.shape){
    const q=o.landingPos;
    if(q && o.shape.main[islandPixel(o,q.x,q.y)] && Math.hypot(q.x-boat.x,q.y-boat.y)<30) return q;
    const berth=maskPlayerBerth(o,boat.x,boat.y);
    return o.landingPos={...(berth?.landing || o.jetty.landing)};
  }
  if(o.landingPos&&insideIsland(o,o.landingPos.x,o.landingPos.y))return o.landingPos;
  const p=o.fortScale ? fortNearest(o,boat.x,boat.y) : islandShorePoint(o,boat.x,boat.y,-8);
  o.landingPos=insideIsland(o,p.x,p.y)?{x:p.x,y:p.y}:fixedCampPoint(o);
  return o.landingPos;
}
// 在靠近船的岸边取点（小人从沙滩上下船干活）
function shorePointNear(o){
  if(o.shape) return {...o.jetty.landing};
  const base = Math.atan2(boat.y-o.y, boat.x-o.x);
  let best = null, bestD = 1e9;
  for(let i=0;i<12;i++){
    const a = base + rnd(-1.2, 1.2);
    const d = rnd(Math.max(8, o.R*0.35), Math.max(12, o.R-8));
    const p = {x: o.x + Math.cos(a)*d, y: o.y + Math.sin(a)*d};
    if(!insideIsland(o, p.x, p.y)) continue;
    if(o.carve && Math.hypot(p.x-(o.x+o.carve.dx), p.y-(o.y+o.carve.dy)) < o.carve.r+4) continue;
    if(o.lagoon && Math.hypot(p.x-o.x, p.y-o.y) < o.lagoon.r+4) continue;
    const bd = Math.hypot(p.x-boat.x, p.y-boat.y);
    if(bd < bestD){ bestD = bd; best = p; }
  }
  if(best) return best;
  // 兜底：岸边正对船的方向
  const fb = {x: o.x + Math.cos(base)*Math.max(6, o.R-20), y: o.y + Math.sin(base)*Math.max(6, o.R-20)};
  return insideIsland(o, fb.x, fb.y) ? fb : sampleOn(o, 12);
}

