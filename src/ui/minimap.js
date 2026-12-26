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
  for(const o of islands){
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
mini.addEventListener('pointerdown', e => {
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault(); e.stopPropagation(); clearMiniAim(); SFX.init();
  if(!story.seen) return;
  if(tutorial.active){
    banner('🎓 新手教程期间请先用方向键/摇杆航行，完成教程后可点小地图一键前往');
    return;
  }
  const p = miniWorldFromEvent(e);
  miniHover = { x: p.wx, y: p.wy, isl: findMiniIslandAt(p.wx, p.wy, 18, p.rectW, p.spanW) };
  // 海面点击不再交给导航二次吸附，否则会选中未开图的岛。
  if(islands.some(o=>!o.known && Math.hypot(o.x-p.wx,o.y-p.wy)<=o.R))return;
  setAutoNavDestination(p.wx,p.wy,0,miniHover.isl || false);
});
$('autoNavChip').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); });
$('autoNavChip').onclick = e => { e.stopPropagation(); cancelAutoNav(false); };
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
  for(const o of islands){
    if(!o.known)continue;
    const [x,y,inside]=P(o.x,o.y,!!o.boss);if(!inside&&!o.boss)continue;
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

