// 白像素全都挡船。行区间保留孔洞和卫星礁，陆上工作只取与栈桥相连的主岛。
function prepareIslandMask(t){
  const {w,h,spans}=t, size=w*h;
  const land=new Uint8Array(size), rows=Array.from({length:h},()=>[]);
  let radius=0;
  for(let i=0;i<spans.length;i+=2){
    const k=spans[i], x=k%w, y=Math.floor(k/w), end=x+spans[i+1];
    land.fill(1,k,k+spans[i+1]);
    rows[y].push([x,end]);
    radius=Math.max(radius,Math.hypot(Math.max(w/2-x,end-w/2),Math.abs(y-h/2)+1));
  }
  const depth=new Uint8Array(size), queue=new Int32Array(size);
  let n=0;
  for(let i=0;i<size;i++) if(!land[i]) queue[n++]=i;
  const sides=[1,-1,w,-w], around=[...sides,w+1,w-1,1-w,-1-w];
  for(let i=0;i<n;i++){
    const k=queue[i];
    for(const d of around){
      if(land[k+d] && !depth[k+d]){depth[k+d]=depth[k]+1;queue[n++]=k+d}
    }
  }
  function flood(start){
    const seen=new Uint8Array(size);
    seen[start]=1;queue[0]=start;n=1;
    for(let i=0;i<n;i++){
      const k=queue[i];
      for(const d of sides) if(!seen[k+d] && land[k+d]===land[start]){
        seen[k+d]=1;queue[n++]=k+d;
      }
    }
    return seen;
  }
  const sea=flood(0);
  const hasLake=land.some((v,k)=>!v && !sea[k]);
  const [dx,dy]=t.dock;
  let closest=Infinity,anchor;
  for(let k=0;k<size;k++) if(land[k] && sides.some(d=>sea[k+d])){
    const dist=(k%w+.5-dx)**2+(Math.floor(k/w)+.5-dy)**2;
    if(dist<closest){closest=dist;anchor=k}
  }
  const main=flood(anchor), cells=[], shore=[], innerShore=[];
  for(let i=0;i<n;i++){
    const k=queue[i];
    if(depth[k]===1 && sides.some(d=>sea[k+d])) shore.push(k);
    if(depth[k]===2) innerShore.push(k);
    if(depth[k]>=3 && k%2===0 && Math.floor(k/w)%2===0) cells.push(k);
  }
  shore.sort((a,b)=>Math.atan2(Math.floor(a/w)-h/2,a%w-w/2)-Math.atan2(Math.floor(b/w)-h/2,b%w-w/2));
  // 同面积下，深湾、细长岬角都会增加外岸长度。初始岛还需要营火位。
  const startScore=hasLake || !t.slots.camp ? Infinity : shore.length**2/n;
  Object.assign(t,{rows,land,main,depth,sea,anchor,radius,cells,shore,innerShore,startScore});
}
for(const t of ISLAND_ART.shapes) prepareIslandMask(t);

function islandPixel(o,x,y){
  const {w,h}=o.shape;
  const u=Math.floor((x-o.x)/o.islandScale+w/2),v=Math.floor((y-o.y)/o.islandScale+h/2);
  return u>=0 && u<w && v>=0 && v<h ? v*w+u : -1;
}
function islandCoversPlot(o,x,y,rx,ry){
  if(o.shape){
    const {w,main}=o.shape;
    const a=islandPixel(o,x-rx,y-ry),b=islandPixel(o,x+rx,y+ry);
    if(a<0 || b<0)return false;
    // 包含内部每一个掩码格，避免跨越狭湾、湖或卫星礁。
    for(let row=a;row<=b;row+=w){
      for(let i=row;i<=row+b%w-a%w;i++)if(!main[i])return false;
    }
    return true;
  }
  // 要塞使用独立的地块碰撞，逐世界像素覆盖边界和内部。
  for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++){
    if(!insideIsland(o,x+i,y+j))return false;
  }
  return !!workLandRoute(o,o.campPos||o.campCenter,{x,y});
}
function islandWorld(o,u,v){
  return {x:o.x+(u-o.shape.w/2)*o.islandScale,y:o.y+(v-o.shape.h/2)*o.islandScale};
}
function islandCellPoint(o,k){
  return islandWorld(o,k%o.shape.w+.5,Math.floor(k/o.shape.w)+.5);
}
function maskLandPoint(o,inset,rng=Math.random){
  const {cells,depth}=o.shape;
  let best=cells[0];
  for(let i=0;i<50;i++){
    const k=cells[Math.floor(rng()*cells.length)];
    if(depth[k]>depth[best]) best=k;
    if(depth[k]*o.islandScale>=inset) return islandCellPoint(o,k);
  }
  return islandCellPoint(o,best);
}
// 圆形船体与每行陆地矩形求最近点，避免只查中心或外圈采样漏掉狭岸。
function maskContact(o,x,y,margin){
  const {rows,w,h}=o.shape,s=o.islandScale,u=(x-o.x)/s+w/2,v=(y-o.y)/s+h/2,r=margin/s;
  let best=r*r,hit=null;
  for(let j=Math.max(0,Math.floor(v-r));j<=Math.min(h-1,Math.floor(v+r));j++){
    const dy=v-Math.max(j,Math.min(j+1,v));
    for(const [l,b] of rows[j]){
      const dx=u-Math.max(l,Math.min(b,u)),d=dx*dx+dy*dy;
      if(!d) return {dx:0,dy:0};
      if(d<best){best=d;hit={dx:dx*s,dy:dy*s}}
    }
  }
  return hit;
}
function pushOffMask(o,ent,margin){
  const {x,y}=ent;
  let hit=maskContact(o,x,y,margin);
  if(!hit) return;
  for(let pass=0;pass<5;pass++){
    const d=Math.hypot(hit.dx,hit.dy);
    if(!d) break;
    const f=(margin+.05)/d-1;
    ent.x+=hit.dx*f;ent.y+=hit.dy*f;
    hit=maskContact(o,ent.x,ent.y,margin);
    if(!hit) return;
  }
  // 深陷陆地的旧档或窄湾死角，沿最近的外海岸搜索有足够净空的水面。
  let best=Infinity,point;
  for(const k of o.shape.shore){
    const p=islandCellPoint(o,k),d=(p.x-x)**2+(p.y-y)**2;
    if(d<best){best=d;point=p}
  }
  for(let r=margin+2;r<o.R*2+margin+20;r+=Math.max(4,margin/2)){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,px=point.x+r*Math.cos(a),py=point.y+r*Math.sin(a);
      if(!maskContact(o,px,py,margin)){ent.x=px;ent.y=py;return}
    }
  }
}
function maskDock(o){
  const t=o.shape, raw=islandWorld(o,...t.dock), edge=islandCellPoint(o,t.anchor);
  let best=Infinity,landing,dir;
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,x=Math.cos(a),y=Math.sin(a);
    const p={x:edge.x-x*10,y:edge.y-y*10};
    const depth=t.depth[islandPixel(o,p.x,p.y)];
    if(!depth || maskContact(o,edge.x+x*18,edge.y+y*18,12)) continue;
    const score=(edge.x+x*8-raw.x)**2+(edge.y+y*8-raw.y)**2-depth*12;
    if(score<best){best=score;landing=p;dir={x,y}}
  }
  return {raw,edge,landing,dir};
}
function maskShorePoint(o,x,y,margin){
  const {edge,dir,landing}=o.jetty;
  const p=margin<0 ? {...landing} : {x:edge.x+dir.x*(margin+3),y:edge.y+dir.y*(margin+3)};
  if(margin>=0) pushOffMask(o,p,margin);
  return {...p,cx:landing.x,cy:landing.y,dist:Math.hypot(p.x-x,p.y-y),inside:insideIsland(o,x,y)};
}
function maskOpenSea(o,x,y){
  const k=islandPixel(o,x,y);
  return k<0 || !!o.shape.sea[k];
}
// 只有玩家在栈桥旁优先使用栈桥。
function maskPlayerBerth(o,x,y,range=Infinity){
  if(!maskOpenSea(o,x,y)) return null;
  const jetty=maskShorePoint(o,x,y,10);
  if(jetty.dist<=8 && maskOpenSea(o,jetty.x,jetty.y))
    return {...jetty,landing:o.jetty.landing,dir:o.jetty.dir};
  return maskCoastBerth(o,x,y,range,10);
}
// shore 是主岛与外海相邻的岸格，不含内湖和卫星礁。
function maskCoastBerth(o,x,y,range,margin,reachable){
  const t=o.shape;
  // 放大后大岛单格的半对角线可能超过 3，斜向停泊也要给船体留足半径。
  const offset=margin+Math.max(3,Math.SQRT1_2*o.islandScale+.1);
  const candidates=[],limit=(range+offset)**2;
  for(const k of t.shore){
    const edge=islandCellPoint(o,k),d=(edge.x-x)**2+(edge.y-y)**2;
    if(d<limit) candidates.push({edge,d});
  }
  candidates.sort((a,b)=>a.d-b.d);
  for(const {edge,d} of candidates){
    const len=Math.sqrt(d),dx=(x-edge.x)/len,dy=(y-edge.y)/len;
    // 优先沿来船方向贴岸。窄湾中若外移会碰到对岸，保留已有的安全净空。
    const p={x:edge.x+dx*offset,y:edge.y+dy*offset};
    if(maskContact(o,p.x,p.y,margin)){
      if(len>offset+1 || maskContact(o,x,y,margin)) continue;
      p.x=x;p.y=y;
    }
    if(!maskOpenSea(o,p.x,p.y) || (reachable && !reachable(p))) continue;
    const dist=Math.hypot(x-p.x,y-p.y);
    if(dist>=range) continue;
    let landing=edge;
    for(let inset=1;inset<=10;inset++){
      const q={x:edge.x-dx*inset,y:edge.y-dy*inset};
      if(!t.main[islandPixel(o,q.x,q.y)]) break;
      landing=q;
    }
    return {...p,landing,cx:landing.x,cy:landing.y,dir:{x:dx,y:dy},dist};
  }
  return null;
}
function maskBankDirection(o,p){
  const depth=o.shape.depth[islandPixel(o,p.x,p.y)]*o.islandScale;
  if(depth<5 || depth>15) return null;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,x=Math.cos(a),y=Math.sin(a);
    if(!maskContact(o,p.x+x*NET_CAST_DISTANCE,p.y+y*NET_CAST_DISTANCE,9)) return {x,y};
  }
  return null;
}
function maskBank(o,obstacles){
  // 大岛的第三圈岸格可能已超过 13 个世界单位，改在第二圈找码头和捕鱼场。
  const {depth}=o.shape;
  const cells=3*o.islandScale>13 ? o.shape.innerShore : o.shape.cells;
  let best=null,score=-Infinity;
  for(let i=0;i<cells.length;i+=3){
    const k=cells[i],inset=depth[k]*o.islandScale;
    if(inset<7 || inset>13) continue;
    const p=islandCellPoint(o,k);
    const value=Math.min(85,...obstacles.map(q=>Math.hypot(q.x-p.x,q.y-p.y)))-Math.abs(inset-FISH_BANK_INSET);
    if(value>score && maskBankDirection(o,p)){score=value;best=p}
  }
  return best;
}
