// 每格只写一次。两张海图复用同一张透明底图，不把航线或岛屿轮廓烘进存档。
const trailCanvas=document.createElement('canvas');
trailCanvas.width=TRAIL_COLS;trailCanvas.height=TRAIL_ROWS;
const trailCtx=trailCanvas.getContext('2d');
trailCtx.fillStyle='#529fc8';
function markSeaTrail({x,y},radius=450){
  let changed=false;
  const left=Math.max(0,Math.floor((x-radius)/TRAIL_CELL)),right=Math.min(TRAIL_COLS-1,Math.floor((x+radius)/TRAIL_CELL));
  const top=Math.max(0,Math.floor((y-radius)/TRAIL_CELL)),bottom=Math.min(TRAIL_ROWS-1,Math.floor((y+radius)/TRAIL_CELL));
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    const n=j*TRAIL_COLS+i,bit=1<<(n&7);
    if(seaTrail[n>>3]&bit)continue;
    const wx=(i+.5)*TRAIL_CELL,wy=(j+.5)*TRAIL_CELL;
    if((wx-x)**2+(wy-y)**2>radius**2)continue;
    if(landmasses.some(o=>insideIsland(o,wx,wy)))continue;
    seaTrail[n>>3]|=bit;
    trailCtx.fillRect(i,j,1,1);
    changed=true;
  }
  return changed;
}
function restoreSeaTrail(encoded){
  seaTrail.fill(0);
  trailCtx.clearRect(0,0,TRAIL_COLS,TRAIL_ROWS);
  let bytes;
  if(typeof encoded==='string' && encoded.length===4*Math.ceil(seaTrail.length/3)){
    try{bytes=atob(encoded)}catch{} // 损坏的轨迹不影响其它存档字段
  }
  if(bytes?.length===seaTrail.length){
    for(let i=0;i<bytes.length;i++)seaTrail[i]=bytes.charCodeAt(i);
    for(let n=0;n<TRAIL_COLS*TRAIL_ROWS;n++){
      if(seaTrail[n>>3]&(1<<(n&7)))trailCtx.fillRect(n%TRAIL_COLS,Math.floor(n/TRAIL_COLS),1,1);
    }
  }else{
    for(const o of islands)if(o.known)markSeaTrail(o,o.R+200);
  }
  markSeaTrail(boat);
}
function drawSeaTrail(c,x,y,sx,sy){
  c.save();c.imageSmoothingEnabled=false;
  c.drawImage(trailCanvas,x,y,TRAIL_COLS*TRAIL_CELL*sx,TRAIL_ROWS*TRAIL_CELL*sy);
  c.restore();
}
let miniFollow = false;
$('mapMode').onclick=()=>{miniFollow=!miniFollow;$('mapMode').textContent=miniFollow?'全图':'跟随';};
function miniView(){
  const mw=mini.width/MAP_SCALE,mh=mini.height/MAP_SCALE,spanW=miniFollow?2400:WORLD_W,spanH=miniFollow?1800:WORLD_H;
  const left=miniFollow?Math.max(0,Math.min(WORLD_W-spanW,boat.x-spanW/2)):0;
  const top=miniFollow?Math.max(0,Math.min(WORLD_H-spanH,boat.y-spanH/2)):0;
  return {mw,mh,spanW,spanH,left,top,sx:mw/spanW,sy:mh/spanH};
}
const MINI_DEFAULT_TITLE = '一键前往：点击小地图上的岛屿图标即可自动航行到该岛（点海面去附近海域；点提示条或按方向键取消）';
let miniHover = null;
function clearMiniAim(){
  mouse.inside = false; aimActiveT = 0; aimFireT = 0;
  if(pan.dragging) pan.dragging = false;
}
function miniWorldFromEvent(e){
  const r = mini.getBoundingClientRect(), mv = miniView();
  const fx = Math.max(0, Math.min(1, (e.clientX - r.left)/(r.width || 1)));
  const fy = Math.max(0, Math.min(1, (e.clientY - r.top)/(r.height || 1)));
  return { wx: mv.left + fx*mv.spanW, wy: mv.top + fy*mv.spanH, rectW: r.width || 1, spanW: mv.spanW };
}
function findMiniIslandAt(wx, wy, maxCssPx, rectW, spanW){
  const tolW = (maxCssPx / Math.max(1, rectW)) * spanW;
  let best = null, bestD = Infinity;
  for(const o of landmasses){
    if(!o.known)continue;
    const d = Math.hypot(o.x - wx, o.y - wy);
    if(d <= Math.max((o.R || 80)*1.1, tolW) && d < bestD){ bestD = d; best = o; }
  }
  return best;
}
mini.title = MINI_DEFAULT_TITLE;
mini.addEventListener('pointerenter', clearMiniAim);
mini.addEventListener('pointermove', e => {
  clearMiniAim();
  const p = miniWorldFromEvent(e);
  miniHover = { x: p.wx, y: p.wy, isl: e.pointerType === 'touch' ? null : findMiniIslandAt(p.wx, p.wy, 18, p.rectW, p.spanW) };
  mini.title = miniHover && miniHover.isl ? ('点击自动前往「' + miniHover.isl.name + '」') : MINI_DEFAULT_TITLE;
});
mini.addEventListener('pointerleave', () => { miniHover = null; mini.title = MINI_DEFAULT_TITLE; });
function canUseMap(){
  return story.seen&&!over&&!boarding&&!caveRun&&!observation&&!captainNameModalOpen&&
    !$('partyDialog').open&&!$('garrisonPanel').open&&!$('bigMap').open;
}
function navigateFromMini(e){
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  if(!canUseMap())return;
  // 详情对话框和触屏遮罩会接收地图区域的指针。只转交遮罩上的点击，保留卡片本身的操作。
  if(e.target!==mini){
    const inside=el=>{
      const r=el.getBoundingClientRect();
      return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;
    };
    if(e.target!==e.currentTarget||!inside(mini)||e.target===$('cardInfo')&&inside(e.target))return;
  }
  e.preventDefault(); e.stopPropagation(); clearMiniAim(); SFX.init();
  const p = miniWorldFromEvent(e);
  miniHover = { x: p.wx, y: p.wy, isl: findMiniIslandAt(p.wx, p.wy, 18, p.rectW, p.spanW) };
  // 海面点击不再交给导航二次吸附，否则会选中未开图的岛。
  if(islands.some(o=>!o.known && Math.hypot(o.x-p.wx,o.y-p.wy)<=o.R))return;
  setAutoNavDestination(p.wx,p.wy,0,miniHover.isl || false,true);
}
for(const el of [mini,$('cardInfo'),$('mBackdrop')])el.addEventListener('pointerdown',navigateFromMini);
$('autoNavChip').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); });
$('autoNavChip').onclick = e => { e.stopPropagation(); cancelAutoNav(false); };
// 海图范围外将指针放在边缘；图内以黄铜色圈出下一岛。
function markNextIsland(c,x,y,w,h,r){
  const px=Math.max(r,Math.min(w-r,x)),py=Math.max(r,Math.min(h-r,y));
  c.save();c.translate(px,py);
  c.strokeStyle='#ffe5a0';c.fillStyle='#ffe5a0';c.lineWidth=1.8;
  c.beginPath();
  if(px===x && py===y){
    c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }else{
    c.rotate(Math.atan2(y-py,x-px));c.moveTo(r,0);c.lineTo(-r,r*.8);c.lineTo(-r,-r*.8);c.fill();
  }
  c.restore();
}
function drawMini(){
  const v=miniView(),mw=v.mw,mh=v.mh,left=v.left,top=v.top,sx=v.sx,sy=v.sy;
  mctx.setTransform(MAP_SCALE,0,0,MAP_SCALE,0,0);
  const P=(x,y,edge)=>{let px=(x-left)*sx,py=(y-top)*sy,inside=px>=0&&px<=mw&&py>=0&&py<=mh;if(edge){px=Math.max(4,Math.min(mw-4,px));py=Math.max(4,Math.min(mh-4,py))}return[px,py,inside]};
  const diamond=(x,y,col,sealed)=>{
    mctx.fillStyle=sealed?'#9fe08a':col;
    mctx.beginPath();mctx.moveTo(x,y-4);mctx.lineTo(x+4,y);mctx.lineTo(x,y+4);mctx.lineTo(x-4,y);mctx.closePath();mctx.fill();
    mctx.fillStyle='#071626';
    if(sealed){
      mctx.font='bold 7px sans-serif';mctx.textAlign='center';mctx.fillText('✓',x,y+2);
    }else mctx.fillRect(x-1,y-1,2,2);
  };
  const crown=(x,y)=>{mctx.fillStyle='#fff';mctx.fillRect(x-4,y-4,8,8);mctx.fillStyle='#d83949';mctx.fillRect(x-3,y-2,6,5);mctx.fillRect(x-3,y-4,1,2);mctx.fillRect(x-1,y-4,1,2);mctx.fillRect(x+2,y-4,1,2);mctx.fillStyle='#fff';mctx.fillRect(x-2,y,1,1);mctx.fillRect(x+1,y,1,1)};
  mctx.fillStyle='#123c5e';mctx.fillRect(0,0,mw,mh);
  drawSeaTrail(mctx,-left*sx,-top*sy,sx,sy);
  for(const o of landmasses){
    if(!o.known)continue;
    const [x,y,inside]=P(o.x,o.y,!!o.boss);if(!inside&&!o.boss)continue;
    if(o.antarctica){
      mctx.save();mctx.font=canvasFont(7,700);mctx.textAlign='center';
      mctx.fillStyle='#c6fbff';mctx.fillRect(x-2,y-2,4,4);
      mctx.fillText('南极',Math.max(8,Math.min(mw-8,x)),y-4);mctx.restore();continue;
    }
    if(o.guardian){diamond(x,y,'#8fd3ff',state.trophies[o.guardian.id]);continue}
    if(o.boss){crown(x,y);continue}
    if(o.pirateBase&&!o.campChestDone){mctx.fillStyle='#ff8f8f';mctx.fillRect(x-2,y-3,4,3);mctx.fillRect(x-2,y,1,3);continue}
    mctx.fillStyle=o.garrison>0?'#ffd94a':'#4fae52';mctx.fillRect(x-1.5,y-1.5,3,3);
    if(o.dock){mctx.fillStyle='#8fd3ff';mctx.fillRect(x-1,y-3,2,1)}
  }
  mctx.fillStyle='#e0b84a';for(const c of crates){const[x,y,inside]=P(c.x,c.y);if(inside)mctx.fillRect(x-1.5,y-1.5,3,3)}
  for(const p of pirates){const[x,y,inside]=P(p.x,p.y);if(!inside)continue;mctx.fillStyle='#e04040';mctx.beginPath();mctx.arc(x,y,2,0,Math.PI*2);mctx.fill()}
  mctx.fillStyle='#5ee0c0';for(const s of ships){const[x,y,inside]=P(s.x,s.y);if(inside)mctx.fillRect(x-1,y-1,2,2)}
  if(monster){const[x,y,inside]=P(monster.x,monster.y);if(inside){mctx.fillStyle=monster.boss?'#ffd94a':'#b45ae0';mctx.fillRect(x-2,y-2,4,4)}}
  if(tutorialBuoy){const[x,y,inside]=P(tutorialBuoy.x,tutorialBuoy.y);if(inside){mctx.fillStyle='#ffe5a0';mctx.fillRect(x-2,y-2,4,4)}}
  const[cx,cy]=P(cam.x,cam.y),[cw]=P(cam.x+viewW(),cam.y),[,ch]=P(cam.x,cam.y+viewH());mctx.strokeStyle='rgba(255,255,255,.35)';mctx.strokeRect(cx,cy,cw-cx,ch-cy);
  const[x,y]=P(boat.x,boat.y);mctx.strokeStyle='rgba(255,229,160,.7)';mctx.beginPath();mctx.arc(x,y,6+Math.sin(state.stats.time*4),0,Math.PI*2);mctx.stroke();
  mctx.save();mctx.translate(x,y);mctx.rotate(boat.angle+Math.PI/2);mctx.fillStyle='#fff';mctx.strokeStyle='#071626';mctx.lineWidth=1;mctx.beginPath();mctx.moveTo(0,-4);mctx.lineTo(2.5,3.5);mctx.lineTo(0,2);mctx.lineTo(-2.5,3.5);mctx.closePath();mctx.fill();mctx.stroke();mctx.restore();
  mctx.save();mctx.font=canvasFont(8,700);mctx.textAlign='left';mctx.lineWidth=2;mctx.strokeStyle='rgba(3,10,18,.92)';mctx.strokeText('你',x+7,y-6);mctx.fillStyle='#ffe5a0';mctx.fillText('你',x+7,y-6);mctx.restore();
  if(captainOnIsland()){ const cc = captainUnit(), [mx,my] = P(cc.x,cc.y); mctx.fillStyle='#ffd76a'; mctx.beginPath(); mctx.arc(mx,my,2.5,0,Math.PI*2); mctx.fill(); }
  if(autoNav){
    mctx.save();mctx.strokeStyle='rgba(255,217,122,.75)';mctx.lineWidth=1;mctx.setLineDash([3,2]);mctx.beginPath();
    const startPt=P(boat.x,boat.y);mctx.moveTo(startPt[0],startPt[1]);
    for(let i=autoNav.wpIdx;i<autoNav.wps.length;i++){const p=P(autoNav.wps[i].x,autoNav.wps[i].y);mctx.lineTo(p[0],p[1]);}
    mctx.stroke();mctx.setLineDash([]);
    const[gpx,gpy]=P(autoNav.x,autoNav.y,true);mctx.strokeStyle='#ffd94a';mctx.lineWidth=1.5;mctx.beginPath();mctx.arc(gpx,gpy,4.5,0,Math.PI*2);mctx.stroke();
    mctx.fillStyle='#ffd94a';mctx.fillRect(Math.round(gpx),Math.round(gpy)-11,1,7);mctx.fillRect(Math.round(gpx)+1,Math.round(gpy)-11,4,3);
    mctx.restore();
  }
  const next=nextIslandTarget();
  if(next?.known&&autoNav?.islIdx!==state.nextIslandGuide.target){
    const [gx,gy]=P(next.x,next.y);
    markNextIsland(mctx,gx,gy,mw,mh,5);
  }
  if(miniHover){
    mctx.save();
    const cssToMap=mw/Math.max(1,mini.getBoundingClientRect().width),ringR=6.5*cssToMap;
    const[hx,hy]=miniHover.isl?P(miniHover.isl.x,miniHover.isl.y,false):P(miniHover.x,miniHover.y,false);
    mctx.strokeStyle=miniHover.isl?'#ffe57a':'rgba(255,229,122,.8)';mctx.lineWidth=1.6*cssToMap;
    mctx.beginPath();mctx.arc(hx,hy,ringR,0,Math.PI*2);mctx.stroke();
    if(miniHover.isl){
      const label=miniHover.isl.guardian ? miniHover.isl.guardian.name+'洞' : miniHover.isl.name.replace(/^[^\s]+\s/,'');
      mctx.font=canvasFont(11*cssToMap,700);mctx.textAlign='center';
      const lx=Math.max(mctx.measureText(label).width/2+4*cssToMap,Math.min(mw-mctx.measureText(label).width/2-4*cssToMap,hx));
      const ly=hy-ringR-4*cssToMap>18*cssToMap?hy-ringR-4*cssToMap:hy+ringR+11*cssToMap;
      mctx.lineWidth=3*cssToMap;mctx.strokeStyle='rgba(3,10,18,.95)';mctx.strokeText(label,lx,ly);
      mctx.fillStyle='#ffe57a';mctx.fillText(label,lx,ly);
    }
    mctx.restore();
  }
}

// 海图只保留视窗与选择。岛屿、航线与观测权限每次从游戏中读取。
const chartCanvas=$('chartCanvas'),chartCtx=chartCanvas.getContext('2d');
const chart={zoom:1,x:WORLD_W/2,y:WORLD_H/2,selected:null,labels:[],drag:null,lastDraw:0};
const chartMasks=new WeakMap();
function openBigMap(restore=false){
  if(!canUseMap())return;
  if($('cardInfo').open)$('cardInfoClose').click();
  if(buildingMove)endBuildingMove(true);
  clearManualControls();clearMiniAim();closeMobileMenu();
  if(!restore)Object.assign(chart,{zoom:1,x:WORLD_W/2,y:WORLD_H/2,selected:null});
  chart.drag=null;
  $('bigMap').showModal();
  drawBigMap();
}
function closeBigMap(){
  clearChartTip();
  chartTipReadyAt=0;
  hideChartBuildings();
  chart.drag=null;
  $('bigMap').close();
  clearManualControls();clearMiniAim();
}
$('expandMap').onclick=()=>openBigMap();
$('chartClose').onclick=closeBigMap;
$('bigMap').oncancel=e=>{e.preventDefault();closeBigMap()};

function chartView(){
  const {width:w,height:h}=chartCanvas.getBoundingClientRect();
  const scale=w*chart.zoom/WORLD_W;
  const clamp=(n,size)=>Math.max(size/(2*chart.zoom),Math.min(n,size-size/(2*chart.zoom)));
  chart.x=clamp(chart.x,WORLD_W);chart.y=clamp(chart.y,WORLD_H);
  return {w,h,scale,X:x=>w/2+(x-chart.x)*scale,Y:y=>h/2+(y-chart.y)*scale};
}
// 一次性从真实陆地行区间生成剪影。要塞只取地形格，隐藏设施和单位。
function chartMask(o){
  const t=o.shape||o.fort;
  if(chartMasks.has(t))return chartMasks.get(t);
  const path=new Path2D();
  if(o.shape){
    t.rows.forEach((row,y)=>{
      for(const [a,b] of row)path.rect(a-t.w/2,y-t.h/2,b-a,1);
    });
  }else{
    t.grid.forEach((row,y)=>row.forEach((land,x)=>{
      if(land)path.rect(x*FORT_TILE-t.width_px/2,y*FORT_TILE-t.height_px/2,FORT_TILE,FORT_TILE);
    }));
  }
  chartMasks.set(t,path);
  return path;
}
function chartRoutes(){
  const routes=[];
  for(const s of ships){
    if(s.state!=='sail'||!s.a?.known)continue;
    const dest=s.captain?(state.docked||boat):s.b;
    if(dest===boat||dest?.known)routes.push({cargo:true,points:[s.a,dest]});
  }
  if(autoNav && (autoNav.islIdx===-1 || landmasses[autoNav.islIdx]?.known)){
    routes.push({cargo:false,points:[boat,...autoNav.wps.slice(autoNav.wpIdx),autoNav]});
  }
  return routes;
}
function chartGrid(c,{w,h,X,Y,scale}){
  c.fillStyle='#0d2a42';c.fillRect(0,0,Math.ceil(w),Math.ceil(h));
  drawSeaTrail(c,X(0),Y(0),scale,scale);
  c.font=(w<520?'10':'12')+'px monospace';
  c.textAlign='center';c.textBaseline='middle';
  // 世界坐标刻度可与航海日志互查，不标出巢穴。
  for(const vertical of [true,false]){
    const size=vertical?WORLD_W:WORLD_H;
    for(let i=0;i<=size;i+=500){
      const a=Math.round(vertical?X(i):Y(i))+.5,major=i%2000===0;
      if(a<0||a>(vertical?w:h))continue;
      c.strokeStyle=major?'#214663':'#5482a5';c.lineWidth=1;c.beginPath();
      for(const edge of [0,1]){
        const end=vertical?h:w,len=major?end:4;
        const p=end*edge,q=p+(edge?-len:len);
        if(vertical){c.moveTo(a,p);c.lineTo(a,q)}else{c.moveTo(p,a);c.lineTo(q,a)}
      }
      c.stroke();
      if(major&&a>30&&a<(vertical?w:h)-22){
        c.fillStyle='#8eafc7';c.fillText(i,vertical?a:18,vertical?12:a);
      }
    }
  }
  c.save();c.translate(w-21,31);c.fillStyle='#ffe5a0';
  c.font='bold 12px sans-serif';c.fillText('N',0,-17);
  c.beginPath();c.moveTo(0,-9);c.lineTo(6,9);c.lineTo(0,5);c.lineTo(-6,9);c.fill();
  c.restore();
}
function drawChartPlayer(c,{w,h,X,Y}){
  const px=X(boat.x),py=Y(boat.y);
  if(px<0||px>w||py<0||py>h)return;
  const x=Math.max(11,Math.min(w-11,px)),y=Math.max(11,Math.min(h-11,py));
  c.save();c.translate(x,y);c.rotate(boat.angle);
  c.beginPath();c.moveTo(10,0);c.lineTo(-7,6);c.lineTo(-4,0);c.lineTo(-7,-6);c.closePath();
  c.fillStyle='#edf6ff';c.fill();
  c.lineWidth=2;c.lineJoin='round';c.strokeStyle='#071626';c.stroke();
  c.restore();
  return {x,y,a:11,b:11};
}
function drawBigMap(t=performance.now()/1000){
  if(!$('bigMap').open)return;
  const v=chartView(),{w,h,X,Y,scale}=v,c=chartCtx;
  const ratio=Math.max(2,devicePixelRatio);
  if(chartCanvas.width!==Math.round(w*ratio)||chartCanvas.height!==Math.round(h*ratio)){
    chartCanvas.width=Math.round(w*ratio);chartCanvas.height=Math.round(h*ratio);
  }
  c.setTransform(ratio,0,0,ratio,0,0);
  chartGrid(c,v);
  for(const {cargo,points} of chartRoutes()){
    c.strokeStyle=cargo?'#5ee0c0':'#ffe5a0';c.lineWidth=2;
    c.setLineDash(cargo?[]:[7,5]);c.beginPath();
    for(const p of points)c.lineTo(X(p.x),Y(p.y));
    c.stroke();
  }
  c.setLineDash([]);
  const known=islands.filter(o=>o.known);
  const visible=[];
  for(const o of [...known,antarctica]){
    const x=X(o.x),y=Y(o.y),r=o.R*scale;
    if(x+r<0||x-r>w||y+r<0||y-r>h)continue;
    if(o.antarctica){
      c.save();c.translate(x,y);c.scale(scale,scale);traceIceShelf(c);
      c.lineWidth=2/scale;c.strokeStyle='#b7f8ff';c.stroke();c.fillStyle='#73c7de';c.fill();c.restore();
      visible.push({o,x,y,r});continue;
    }
    const path=chartMask(o),k=scale*(o.islandScale||o.fortScale);
    c.save();c.translate(x,y);c.scale(k,k);
    c.lineWidth=2.5/k;c.strokeStyle=o===chart.selected?'#ffe5a0':'#a6dbc8';
    c.lineJoin='round';c.stroke(path);
    c.fillStyle=o===chart.selected?'#ae8245':'#327974';c.fill(path);
    c.restore();
    if(x>=0&&x<=w&&y>=0&&y<=h)visible.push({o,x,y,r});
  }
  const player=drawChartPlayer(c,v);
  const next=nextIslandTarget();
  if(next?.known)markNextIsland(c,X(next.x),Y(next.y),w,h,Math.max(8,next.R*scale+3));
  chartNames(c,visible,w,h,player);
  $('chartCount').textContent=known.length+' / '+islands.length+' 岛';
  $('chartScale').textContent=chart.zoom+'×';
  $('chartOut').disabled=chart.zoom===1;
  $('chartIn').disabled=chart.zoom===4;
  if(canObserveIsland())clearChartTip();
  const hint=(canObserveIsland()?'点岛实时观测':'放大后可拖动')+' · 点海面巡航';
  const o=chart.selected;
  const text=o?.antarctica?'南极 · 确认后自动前往':o?.known?o.name+' · X '+Math.round(o.x)+'  Y '+Math.round(o.y)+' · '+hint:
    (next?'下一岛 · '+next.name+' · '+hint:'点岛查看坐标 · '+hint);
  if($('chartInfo').textContent!==text)$('chartInfo').textContent=text;
  chart.lastDraw=t;
  if(chart.hover)showChartBuildings(chart.hover);
}
function chartNames(c,visible,w,h,player){
  const font=w<520?12:w<850?13:15;
  c.font=canvasFont(font,700);c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=3;c.lineJoin='round';c.strokeStyle='#071626';
  const boxes=visible.map(({x,y,r})=>({x,y,a:r*.8,b:r*.8}));
  if(player)boxes.push(player);
  chart.labels=[];
  for(const {o,x,y,r} of visible){
    const name=o.name.replace(/^👑 /,'');
    const lines=w<520?name.split(' · '):[name];
    const a=Math.max(...lines.map(s=>c.measureText(s).width))/2+3,b=(font+2)*lines.length/2+1;
    const dx=r+a+3,dy=r+b+3;
    let box;
    for(const [u,v] of [[0,dy],[0,-dy],[dx,0],[-dx,0],[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy]]){
      const cx=Math.max(a+2,Math.min(w-a-2,x+u)),cy=Math.max(b+2,Math.min(h-b-2,y+v));
      const overlap=boxes.reduce((sum,q)=>sum+Math.max(0,a+q.a-Math.abs(q.x-cx))*Math.max(0,b+q.b-Math.abs(q.y-cy)),0);
      if(!box||overlap<box.overlap)box={x:cx,y:cy,a,b,o,overlap};
      if(!overlap)break;
    }
    chart.labels.push(box);boxes.push(box);
    c.fillStyle=o===chart.selected?'#ffe5a0':'#edf6ff';
    lines.forEach((line,i)=>{
      const ly=box.y+(i-(lines.length-1)/2)*(font+2);
      c.strokeText(line,box.x,ly);c.fillText(line,box.x,ly);
    });
  }
}
function chartZoom(n,clientX,clientY){
  hideChartBuildings();
  const before=chartView(),r=chartCanvas.getBoundingClientRect();
  chart.zoom=Math.min(4,Math.max(1,n));
  if(clientX!=null){
    const diff=1/before.scale-WORLD_W/(r.width*chart.zoom);
    chart.x+=(clientX-r.left-r.width/2)*diff;
    chart.y+=(clientY-r.top-r.height/2)*diff;
  }else if(chart.selected){
    chart.x=chart.selected.x;chart.y=chart.selected.y;
  }
  drawBigMap();
}
$('chartIn').onclick=()=>chartZoom(chart.zoom+1);
$('chartOut').onclick=()=>chartZoom(chart.zoom-1);
$('chartReset').onclick=()=>chartZoom(1);
chartCanvas.addEventListener('wheel',e=>{
  e.preventDefault();e.stopPropagation();
  chartZoom(chart.zoom-Math.sign(e.deltaY),e.clientX,e.clientY);
},{passive:false});
let chartTipTimer,chartTipReadyAt=0;
function clearChartTip(){
  if(!chartTipTimer)return;
  clearTimeout(chartTipTimer);
  chartTipTimer=null;
  $('chartTip').hidden=true;
  chartTipReadyAt=performance.now()+3000;
}
$('chartTipClose').onclick=clearChartTip;
function chartChoose(o){
  if(o?.antarctica){
    closeBigMap();
    setAutoNavDestination(o.x,o.y,0,o,true);
    return;
  }
  if(!o?.known||o===state.docked||canObserveIsland())clearChartTip();
  else if(!chartTipTimer&&performance.now()>=chartTipReadyAt){
    $('chartTip').hidden=false;
    chartTipTimer=setTimeout(clearChartTip,5000);
  }
  chart.selected=o?.known?o:null;
  if(!chart.selected||!startObservation(islands.indexOf(o)))drawBigMap();
}
function chartKey(e){
  const list=landmasses.filter(o=>o.known);
  if(e.code.startsWith('Arrow')){
    e.preventDefault();
    const step=['ArrowRight','ArrowDown'].includes(e.code)?1:-1;
    const idx=chart.selected?list.indexOf(chart.selected)+step:0;
    chart.selected=list[(idx+list.length)%list.length];chartZoom(chart.zoom);
  }else if(e.code==='Enter'||e.code==='Space'){
    e.preventDefault();if(!e.repeat)chartChoose(chart.selected);
  }
}
// 海图在 pointerup 关闭。阻止触屏随后合成的点击落到下层航线取消条等控件。
chartCanvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
chartCanvas.onpointerdown=e=>{
  if(chart.drag){chart.drag.moved=true;return}
  if(e.button!==0 || !e.isPrimary)return;
  const overTip=[$('chartTip'),$('chartBuildings')].some(el=>{
    if(el.hidden)return false;
    const r=el.getBoundingClientRect();
    return e.clientX>=r.left && e.clientX<r.right && e.clientY>=r.top && e.clientY<r.bottom;
  });
  hideChartBuildings();
  chartCanvas.setPointerCapture(e.pointerId);
  chart.drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:chart.x,cy:chart.y,overTip};
};
chartCanvas.onpointermove=e=>{
  const d=chart.drag;
  if(!d){
    if(e.pointerType==='mouse'&&!e.buttons)showChartBuildings({x:e.clientX,y:e.clientY});
    return;
  }
  if(e.pointerId!==d.id)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.moved&&Math.hypot(dx,dy)<5)return;
  d.moved=true;
  const {scale}=chartView();
  chart.x=d.cx-dx/scale;chart.y=d.cy-dy/scale;
  drawBigMap();
};
chartCanvas.onpointercancel=chartCanvas.onlostpointercapture=e=>{
  if(chart.drag?.id===e.pointerId)chart.drag=null;
};
chartCanvas.onpointerup=e=>{
  const d=chart.drag;
  if(!d||d.id!==e.pointerId)return;
  chart.drag=null;
  if(d.moved || Math.hypot(e.clientX-d.x,e.clientY-d.y)>=5)return;
  const o=chartIslandAt(e.clientX,e.clientY);
  if(o)return chartChoose(o);
  if(d.overTip || chartIslandAt(d.x,d.y))return;
  const rect=chartCanvas.getBoundingClientRect(),{w,h,scale}=chartView();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  if(x<0 || y<0 || x>=w || y>=h)return;
  const wx=chart.x+(x-w/2)/scale,wy=chart.y+(y-h/2)/scale;
  // 和小地图一致，未开图岛的中心（包括环礁内水面）也不作为海域目标。
  if(islands.some(i=>!i.known && Math.hypot(i.x-wx,i.y-wy)<=i.R))return chartChoose(null);
  // 起航入口会校验海图已关闭，且 fixedIsland=false 禁止二次吸附。
  closeBigMap();
  setAutoNavDestination(wx,wy,0,false,true);
};
function chartIslandAt(clientX,clientY){
  const rect=chartCanvas.getBoundingClientRect(),{X,Y,scale}=chartView();
  const x=clientX-rect.left,y=clientY-rect.top;
  let hit=null,best=Infinity;
  for(const o of landmasses){
    if(!o.known)continue;
    const distance=Math.hypot(X(o.x)-x,Y(o.y)-y);
    if(distance<best&&distance<=Math.max(14,o.R*scale)){hit=o;best=distance}
  }
  return hit||chart.labels.find(b=>Math.abs(x-b.x)<=b.a&&Math.abs(y-b.y)<=b.b)?.o;
}
function hideChartBuildings(){
  chart.hover=null;
  $('chartBuildings').hidden=true;
}
function showChartBuildings(point){
  const o=chartIslandAt(point.x,point.y);
  if(!o?.known)return hideChartBuildings();
  const counts=new Map();
  for(const b of o.buildings){
    const def=BUILDINGS[b.type];
    if(!def)continue;
    const name=def.name+' Lv'+(b.level||1)+(b.ruined?'（损毁）':'');
    counts.set(name,(counts.get(name)||0)+1);
  }
  const rows=Array.from(counts,([name,n])=>name+(n>1?' ×'+n:''));
  if(o.dock)rows.push('船坞');
  if(o.smithy)rows.push('铁匠铺');
  if(o.armory)rows.push('武器铺');
  if(o.capturedForge)rows.push('已占领军械坊');
  if(!rows.length)return hideChartBuildings();
  if(o.garrison)rows.push('驻守 '+o.garrison+' 人');
  chart.hover=point;
  const tip=$('chartBuildings'),rect=chartCanvas.getBoundingClientRect();
  const text=[o.name,...rows].join('\n');
  if(tip.textContent!==text)tip.textContent=text;
  tip.classList.toggle('dense',(rows.length+1)*20+16>rect.height);
  tip.hidden=false;
  const x=point.x-rect.left,y=point.y-rect.top,w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=chartCanvas.offsetLeft+Math.max(0,x+w+14<=rect.width?x+14:x-w-14)+'px';
  tip.style.top=chartCanvas.offsetTop+Math.max(0,Math.min(y+12,rect.height-h))+'px';
}
chartCanvas.onpointerleave=hideChartBuildings;
window.addEventListener('resize',()=>{hideChartBuildings();drawBigMap()});

