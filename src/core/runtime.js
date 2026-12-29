'use strict';
// ================= 基础 =================
const VW = 480, VH = 270;
const RENDER_SCALE = 2, MAP_SCALE = 2, PERSON_SCALE = 1.3;
const WORLD_W = 16000, WORLD_H = 12000;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const mini = document.getElementById('minimap');
const mctx = mini.getContext('2d');
const $ = id => document.getElementById(id);
const cam = {x:0, y:0};
let viewScale = 1; // 滚轮缩放视野
function viewW(){ return VW / viewScale; }
function viewH(){ return VH / viewScale; }
function canvasFont(size, weight=600){
  return weight + ' ' + size + 'px "Microsoft YaHei UI","PingFang SC","Microsoft YaHei",sans-serif';
}
function worldLabel(text,x,y,color='#edf6ff',size=6){
  ctx.save();
  ctx.font=canvasFont(size);ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineJoin='round';
  ctx.lineWidth=2;ctx.strokeStyle='rgba(3,10,18,.92)';ctx.strokeText(text,x,y);
  ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.restore();
}
addEventListener('wheel', e => {
  if(e.target !== canvas) return; // UI 面板滚轮只滚动内容，不触发地图缩放
  const oldW = viewW(), oldH = viewH();
  const r = canvas.getBoundingClientRect();
  const hasPointer = Number.isFinite(e.clientX) && Number.isFinite(e.clientY) && r.width > 0 && r.height > 0;
  const nx = Math.max(0, Math.min(1, hasPointer ? (e.clientX-r.left)/r.width : mouse.x/oldW));
  const ny = Math.max(0, Math.min(1, hasPointer ? (e.clientY-r.top)/r.height : mouse.y/oldH));
  const focusX = cam.x + nx*oldW, focusY = cam.y + ny*oldH;
  const next = Math.max(0.5, Math.min(2.5, viewScale * (e.deltaY < 0 ? 1.15 : 1/1.15)));
  if(next === viewScale) return;
  viewScale = next;
  const newW = viewW(), newH = viewH();
  // 让指针下的世界坐标在缩放前后保持不动，镜头仍沿用现有的平移/回船机制
  const cf = camFocus();
  pan.x = focusX - nx*newW - (cf.x-newW/2);
  pan.y = focusY - ny*newH - (cf.y-newH/2);
  pan.x = Math.max(-400, Math.min(400, pan.x));
  pan.y = Math.max(-400, Math.min(400, pan.y));
  pan.lastT = performance.now()/1000;
  pan.zoomHoldT = 4;
  cam.x = Math.round(Math.max(0, Math.min(WORLD_W-newW, cf.x-newW/2+pan.x)));
  cam.y = Math.round(Math.max(0, Math.min(WORLD_H-newH, cf.y-newH/2+pan.y)));
  mouse.x = nx*newW; mouse.y = ny*newH;
  mouse.wx = mouse.x+cam.x; mouse.wy = mouse.y+cam.y;
}, {passive: true});

function rnd(a,b){ return a + Math.random()*(b-a); }
function ri(a,b){ return Math.floor(rnd(a, b+1)); }
function hash(x,y){
  let h = (x*374761393 + y*668265263) | 0;
  h = Math.imul(h ^ (h>>>13), 1274126177);
  return ((h ^ (h>>>16)) >>> 0) / 4294967296;
}
function angDiff(a,b){
  let d = b - a;
  while(d > Math.PI) d -= Math.PI*2;
  while(d < -Math.PI) d += Math.PI*2;
  return d;
}
// 把实体推出所有岛屿（船/海盗/海怪/货船都不能上岸）
// 极坐标有机海岸精确碰撞：陆地是 rIn<d<rOut 的环带，外沿推出海面、内沿推回潟湖；
// 湾口水道（rIn>=rOut 的扇区）无碰撞，船可以开进月牙湾/潟湖
function collideIslands(ent, margin){
  for(const o of landmasses){
    const ddx = ent.x - o.x, ddy = ent.y - o.y;
    if(Math.hypot(ddx, ddy) > o.R + margin + 2) continue;
    if(o.shape){pushOffMask(o,ent,margin);continue}
    for(let pass = 0; pass < 2; pass++){
      const dx = ent.x - o.x, dy = ent.y - o.y;
      const d = Math.hypot(dx, dy);
      const c = coastAt(o, Math.atan2(dy, dx));
      if(c.rIn >= c.rOut) continue; // 湾口水道：无陆地，自由通航
      const outLim = c.rOut + margin, inLim = Math.max(0, c.rIn - margin);
      if(d >= outLim) continue; // 外海
      if(c.rIn > 0 && d <= inLim) continue; // 内水（潟湖/湾）
      // 在陆地带内：推到较近的一侧水线
      const toOut = outLim - d, toIn = d - inLim;
      const nd = (c.rIn <= 0 || toOut <= toIn) ? outLim : inLim;
      if(d < 0.0001){ ent.x = o.x + nd; ent.y = o.y; }
      else { ent.x = o.x + dx/d*nd; ent.y = o.y + dy/d*nd; }
    }
  }
}
// 返回某点朝岛屿方向最近的真实岸边点（含月牙湾/潟湖内侧水线；margin 为负表示向岛内缩）
function islandShorePoint(o, x, y, margin){
  margin = margin || 0;
  if(o.shape) return maskShorePoint(o,x,y,margin);
  const inside = insideIsland(o, x, y);
  let best = null, bestD = Infinity;
  for(let i = 0; i < COAST_K; i++){
    const th = i/COAST_K*Math.PI*2;
    const c = coastAt(o, th);
    // 外岸：内侧为陆、外侧为海
    if(c.rOut + margin > c.rIn + 6 && c.rOut + margin > 4){
      const px = o.x + Math.cos(th)*(c.rOut + margin), py = o.y + Math.sin(th)*(c.rOut + margin);
      const dd = Math.hypot(px-x, py-y);
      if(dd < bestD){ bestD = dd; best = {x: px, y: py}; }
    }
    // 内岸：潟湖/湾内的水线（margin 为负时缩到陆上一侧）
    if(c.rIn > 8 && c.rOut - c.rIn > 10){
      const rr = c.rIn - margin;
      if(rr > 2){
        const px = o.x + Math.cos(th)*rr, py = o.y + Math.sin(th)*rr;
        const dd = Math.hypot(px-x, py-y);
        if(dd < bestD){ bestD = dd; best = {x: px, y: py}; }
      }
    }
  }
  if(!best) best = {x: o.x, y: o.y, dist: Math.hypot(x-o.x, y-o.y)};
  best.cx = o.x; best.cy = o.y; // 船/货船/码头都以岛屿中心计算朝外方向
  best.dist = bestD; best.inside = inside;
  return best;
}

