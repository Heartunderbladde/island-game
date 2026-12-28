function drawIsland(o, t){
  if(o===state.docked || o===caveActionIsland)updateCaveActions();
  const x = Math.round(o.x - cam.x), y = Math.round(o.y - cam.y);
  if(x < -o.R-60 || y < -o.R-60 || x > viewW()+o.R+60 || y > viewH()+o.R+60) return;
  if(o.fortScale){
    drawFortress(o,x,y,t);
  }else drawNaturalIsland(o,x,y,t);
  drawIslandOccupants(o,t);
}
for(const art of [...ISLAND_ART.shapes,...Object.values(ISLAND_ART.sprites)]){
  art.img=new Image();
  art.img.src=art.src;
}
// 每种模板只裁一次。外海、湾口、内湖和卫星礁都用同一张碰撞掩码。
const naturalCoasts=new WeakMap();
function naturalCoast(shape){
  if(naturalCoasts.has(shape))return naturalCoasts.get(shape);
  const {w,h,rows,img,land,depth,sea}=shape,pad=6;
  const layer=()=>{
    const c=document.createElement('canvas');
    c.width=w+pad*2;c.height=h+pad*2;
    return c.getContext('2d');
  };
  const ground=layer(),water=layer(),foam=[];
  for(let y=0;y<h;y++)for(const [a,b] of rows[y])ground.fillRect(a+pad,y+pad,b-a,1);
  ground.globalCompositeOperation='source-in';
  ground.drawImage(img,pad,pad,w,h);
  const stride=w+pad*2,distance=new Uint8Array(stride*(h+pad*2));
  for(let k=0;k<land.length;k++){
    if(depth[k]!==1)continue;
    const x=k%w+pad,y=Math.floor(k/w)+pad;
    for(let j=-pad;j<=pad;j++)for(let i=-pad;i<=pad;i++){
      const d=Math.round(Math.sqrt(i*i+j*j)),idx=(y+j)*stride+x+i;
      if(d&&d<=pad&&(!distance[idx]||distance[idx]>d))distance[idx]=d;
    }
  }
  for(let k=0;k<distance.length;k++){
    const d=distance[k];if(!d)continue;
    const x=k%stride,y=Math.floor(k/stride),u=x-pad,v=y-pad;
    const index=u>=0&&u<w&&v>=0&&v<h?v*w+u:-1;
    if(land[index])continue;
    water.globalAlpha=(pad+1-d)/(pad+1);
    water.fillStyle=seaWaterColor(d<=2?1:2,{cloud:0,night:0});
    water.fillRect(x,y,1,1);
    if(d===1&&hash(u,v)<.42){
      let dx=0,dy=0;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        if(u+i>=0 && u+i<w && land[(v+j)*w+u+i]){dx+=i;dy+=j}
      }
      const len=Math.hypot(dx,dy)||1;
      foam.push({x,y,dx:dx/len,dy:dy/len,phase:u*.49+v*.38,open:index<0||sea[index]});
    }
  }
  const result={ground:ground.canvas,water:water.canvas,pad,foam};
  naturalCoasts.set(shape,result);
  return result;
}
function tideLevel(){
  return .5-.5*Math.cos((dayTime-.385)*Math.PI*2);
}
function drawNaturalCoast(o,t,light){
  const {ground,water,foam}=naturalCoast(o.shape),s=o.islandScale;
  const x=o.x-cam.x-ground.width*s/2,y=o.y-cam.y-ground.height*s/2;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha=1-.32*light.cloud-.23*light.night;
  ctx.drawImage(water,x,y,water.width*s,water.height*s);
  ctx.globalAlpha=1;
  ctx.drawImage(ground,x,y,ground.width*s,ground.height*s);
  const tide=tideLevel(),size=Math.max(1,Math.round(s)),white=seaWaterColor(3,light);
  for(const f of foam){
    const px=x+f.x*s,py=y+f.y*s;
    if(px<-s-4||py<-s-4||px>viewW()+4||py>viewH()+4)continue;
    const crest=.5+.5*Math.sin(t*1.8+f.phase),reach=2*tide+crest;
    ctx.globalAlpha=.25-.13*tide;
    ctx.fillStyle='#427d86';
    ctx.fillRect(Math.round(px+2*f.dx),Math.round(py+2*f.dy),size,size);
    ctx.globalAlpha=(.26+.55*crest)*(f.open?1:.5);
    ctx.fillStyle=light.cloud && crest>.8?'#d3f7ff':white;
    ctx.fillRect(Math.round(px+reach*f.dx),Math.round(py+reach*f.dy),size,1);
  }
  ctx.globalAlpha=1;
  if(light.cloud){
    ctx.fillStyle='#c7edff';
    for(let i=0;i<o.shape.main.length;i+=613){
      if(!o.shape.main[i])continue;
      const p=islandCellPoint(o,i),gx=Math.round(p.x-cam.x),gy=Math.round(p.y-cam.y);
      if(gx<0||gy<0||gx>viewW()||gy>viewH())continue;
      ctx.globalAlpha=light.cloud*(.23+.09*Math.sin(t*3+i)+.5*light.flash);
      ctx.fillRect(gx-4,gy,8,1);ctx.fillRect(gx-1,gy+2,4,1);
    }
  }
  ctx.restore();
}
function drawNaturalIsland(o,x,y,t){
  const {img}=o.shape;
  ensureBuildSites(o);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  if(img.naturalWidth)drawNaturalCoast(o,t,frameLight||sceneDaylight());
  const lair=guardianLandscape(o);
  if(lair)drawGuardianShore(o,lair,x,y,t);
  for(const q of o.scenery){
    if(q.node){
      if(o.res[q.node.kind]>0) drawResourceNode(q.node,t);
      continue;
    }
    if(!q.id){drawTree(q.tree,o.x,o.y,t);continue}
    const sealed=q.role==='guardian' && state.trophies[o.guardian.id];
    const a=ISLAND_ART.sprites[sealed?'landmark_cave_sealed':q.id];
    if(!a.img.naturalWidth) continue;
    const frame=a.frames>1?Math.floor(t*a.fps)%a.frames:0;
    const dock=q.role==='dock',sc=dock ? .78:o.propScale;
    const dw=Math.round(a.w*sc),dh=Math.round(a.h*sc);
    const px=Math.round(q.x-cam.x-dw/2),py=Math.round(q.y-cam.y-dh*(dock ? .5:.86));
    ctx.drawImage(a.img,frame*a.w,0,a.w,a.h,px,py,dw,dh);
    if(q.role==='guardian' && lair)drawGuardianArch(o,lair.snake);
  }
  ctx.restore();
}
function drawIslandOccupants(o,t){
  if(o.guardian && (o!==caveActionIsland || $('worldGuardian').hidden)){
    const gx=Math.round(o.guardianGate.x-cam.x),gy=Math.round(o.guardianGate.y-cam.y);
    worldLabel(state.trophies[o.guardian.id]?'已封印':o.guardian.name+o.guardian.stars,gx,gy-Math.round(45*o.propScale)-5,'#8fd3ff',7);
  }
  if(!o.shape && o.cave){
    const cx = Math.round(o.cavePos.x - cam.x), cy = Math.round(o.cavePos.y - cam.y);
    ctx.fillStyle = '#5a4a38'; ctx.fillRect(cx-7, cy-5, 14, 9);
    ctx.fillStyle = '#3e3328'; ctx.fillRect(cx-5, cy-4, 10, 8);
    ctx.fillStyle = '#100d0a'; ctx.fillRect(cx-3, cy-2, 7, 6);
    ctx.fillStyle = '#6a5a48'; ctx.fillRect(cx-7, cy-5, 4, 2); ctx.fillRect(cx+4, cy-5, 3, 2);
    ctx.fillStyle = 'rgba(255,217,74,0.8)';
    if(Math.sin(t*2.7 + cx) > 0.55) ctx.fillRect(cx-1, cy+1, 1, 1);
  }
  ensureBuildSites(o);
  if(!o.pirateBase) for(const s of o.buildSites){ if(!slotBuilding(o, s)) drawBuildSite(o, s, t); }
  const raidThreat = o.beasts.some(b => b.isRaider && b.hp > 0);
  for(const bd of o.buildings){
    ensureBuildingState(bd);
    const bx = Math.round(bd.pos.x - cam.x), by = Math.round(bd.pos.y-cam.y);
    if(bd.ruined) drawRuinedBuilding(bx,by,bd,t);
    else if(bd.construction) drawWorksite(o,bd,bx,by,t);
    else {
      const def=BUILDINGS[bd.type];
      const staffed=o.garrisonCrew?.some(w=>w.post===bd && atProductionPost(w));
      const running=staffed && (!def?.inputs || !recipeMissing(def,o).length);
      drawBuilding(bx,by,bd.type,t,bd.level||1,!!running,bd.type==='ranch'?fishingDirection(o,bd.pos):null);
    }
    if(bd.flashT > 0 && !bd.ruined){
      ctx.save();ctx.globalAlpha=Math.min(.55,bd.flashT*3);ctx.fillStyle='#ff493d';ell(bx,by-7,22,16);ctx.restore();
    }
    if(!bd.ruined && (bd.hp < bd.maxHp || raidThreat)) drawBuildingHealth(bx,by,bd);
    if(bd.type==='laboratory') drawLabProgress(bx,by,bd);
    const blv = bd.level || 1;
    for(let li=0;li<blv;li++){ctx.fillStyle=bd.ruined?'#8b8174':'#ffd94a';ctx.fillRect(bx-7+li*4,by+12,3,2)}
    if(!bd.ruined && blv >= 2 && bd.type!=='laboratory' && !BUILDINGS[bd.type]?.interval){
      const sy = Math.round(Math.sin(t*2 + bd.pos.x)*1);
      ctx.fillStyle = 'rgba(220,220,230,0.55)';
      ctx.fillRect(bx+6,by-23-sy,2,2);ctx.fillRect(bx+8,by-28-sy,3,3);
    }
    if(!bd.ruined && blv >= 4 && bd.type!=='house' && bd.type!=='laboratory'){
      ctx.strokeStyle = 'rgba(255,217,74,'+(0.4+0.3*Math.sin(t*3)).toFixed(2)+')';
      ctx.strokeRect(bx-27,by-32,54,45);
    }
  }
  if(o.smithy && o.smithyPos) drawBuilding(Math.round(o.smithyPos.x-cam.x), Math.round(o.smithyPos.y-cam.y), 'smithy', t);
  if(o.armory && o.armoryPos) drawBuilding(Math.round(o.armoryPos.x-cam.x), Math.round(o.armoryPos.y-cam.y), 'armory', t);
  if(o.dock) drawDock(o, t);

  for(const b of o.beasts){ if(b.isRaider || b.isCampPirate) drawRaider(b,t); else drawBeast(b,t); }
  if(o.boss) drawBeast(o.boss, t);
  if(o.garrison > 0) drawGarrison(o);
  // 建筑画完再画驻守者，避免屋顶和工作台挡住手上的动作。
  for(const w of o.garrisonCrew||[]){
    if(insideIsland(o,w._visX??w.x,w._visY??w.y)) drawGWorker(w,t);
  }
  for(const job of constructionJobs) if(job.o===o) drawBuilder(job);
  if(buildingMove?.o===o)drawBuildingMovePreview(buildingMove,t);
  for(const pk of pickups){
    if(pk.isl !== o) continue;
    const px = Math.round(pk.x - cam.x), py = Math.round(pk.y - cam.y);
    if(px < -20 || px > viewW()+20 || py < -20 || py > viewH()+20) continue;
    const bob = Math.round(Math.sin(t*2.5 + (pk.phase || 0)) * 1);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ell(px, py+3, 5, 2);
    if(pk.kind === 'meat'){
      ctx.fillStyle = '#e05a4a'; ctx.fillRect(px-2, py-2+bob, 5, 3);
      ctx.fillStyle = '#ff8a6a'; ctx.fillRect(px-1, py-2+bob, 2, 1);
      ctx.fillStyle = '#f0e0c8'; ctx.fillRect(px+2, py-3+bob, 1, 1);
    } else if(pk.kind === 'relic'){
      ctx.save();
      ctx.globalAlpha = 0.18 + 0.08*Math.sin(t*4);
      ctx.fillStyle = '#d8b4fe'; ell(px, py-2+bob, 7, 7);
      ctx.restore();
      ctx.fillStyle = '#d8b4fe'; ctx.fillRect(px-1, py-4+bob, 3, 5);
      ctx.fillStyle = '#8a5ad1'; ctx.fillRect(px, py-3+bob, 1, 3);
      ctx.fillStyle = '#fff2ff'; ctx.fillRect(px-1, py-4+bob, 1, 1);
    } else if(pk.kind === 'gear' && pk.gear){
      drawGearSprite(px, py-1, pk.gear, t);
    } else {
      ctx.fillStyle = '#ffd94a'; ctx.fillRect(px-2, py-2+bob, 5, 4);
      ctx.fillStyle = '#fff2b0'; ctx.fillRect(px-2, py-3+bob, 5, 1);
      ctx.fillStyle = '#8a6a1a'; ctx.fillRect(px, py-1+bob, 1, 2);
    }
  }
}

function drawBuildingMovePreview({o,b,point,hints},t){
  const problem=relocationProblem(o,b,point),{rx,ry}=buildingFootprint(b);
  const x=Math.round(point.x-cam.x),y=Math.round(point.y-cam.y);
  ctx.save();
  ctx.fillStyle='#9fe08a';ctx.globalAlpha=.65;
  const step=2*o.islandScale;
  for(const p of hints)ctx.fillRect(p.x-cam.x-step/2,p.y-cam.y-step/2,step,step);
  ctx.globalAlpha=.6;
  drawBuilding(x,y,b.type||b,t,b.level||1,false);
  ctx.globalAlpha=1;
  ctx.fillStyle=problem?'rgba(213,55,55,.35)':'rgba(91,209,116,.35)';
  ctx.fillRect(x-rx,y-ry,rx*2,ry*2);
  ctx.lineWidth=2;ctx.strokeStyle=problem?'#ff8f8f':'#9fe08a';
  ctx.strokeRect(x-rx,y-ry,rx*2,ry*2);
  worldLabel(problem||'✓ 可放置',x,y+ry+13,ctx.strokeStyle,8);
  ctx.restore();
}
// 岛图不参与摆位。缓存随布局数组失效，避开全部可交互位置，保留原地图随机流。
const guardianLandscapes=new WeakMap();
function guardianLandscape(o){
  const id=o.guardian?.id;
  if(id!=='serpent'&&id!=='crab')return null;
  const old=guardianLandscapes.get(o);
  if(old?.props===o.scenery && old.id===id && old.buildings===o.buildings.length)return old;
  const snake=id==='serpent',t=o.shape;
  const occupied=[...o.scenery,...o.buildSites,...o.buildings.map(b=>b.pos),o.campPos,
    o.portSite,o.smithyPos,o.armoryPos,o.jetty.landing,{...o.firePos,r:39}].filter(Boolean);
  let landmark,best=-Infinity;
  for(let i=0;i<t.cells.length;i+=Math.max(1,Math.floor(t.cells.length/600))){
    const k=t.cells[i],p=islandCellPoint(o,k);
    let room=t.depth[k]*o.islandScale;
    for(const q of occupied){
      room=Math.min(room,Math.hypot(p.x-q.x,p.y-q.y)-(q.r||28));
      if(room<=best)break;
    }
    if(room>best){best=room;landmark={...p,r:Math.min(60,Math.floor(room))}}
  }
  const coast=document.createElement('canvas');
  coast.width=t.w;coast.height=t.h;
  const g=coast.getContext('2d');
  // 守卫地貌只着色陆地，海岸共用实时浅滩。
  for(let k=0;k<t.main.length;k++)if(t.main[k]){
    g.fillStyle=t.depth[k]<4?(snake?'#086155':'#ac3b21'):(snake?'#136453':'#b34d33');
    g.fillRect(k%t.w,Math.floor(k/t.w),1,1);
  }
  const reefs=[];
  for(let i=0;i<t.shore.length && reefs.length<6;i++){
    const p=islandCellPoint(o,t.shore[i]);
    if(occupied.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>(q.r||25)+18) &&
      reefs.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>o.R*.65))reefs.push(p);
  }
  const result={id,snake,landmark,coast,reefs,props:o.scenery,buildings:o.buildings.length};
  guardianLandscapes.set(o,result);
  return result;
}
function paintLairRelic(c,snake){
  const px=tideBrush(c,false);
  if(snake){
    // 盘骨的下弧、节状脊椎和从两侧合拢的肋骨。
    for(let i=0;i<23;i++){
      const a=-.8+i*.24,x=16*Math.cos(a),y=9*Math.sin(a);
      px('#17373f',x-3,y-3,7,7);px('#84ae97',x-2,y-3,5,5);
      px('#e0f2be',x-2,y-3,4,2);
      if(i%2)continue;
      for(let j=0;j<5;j++){
        const dx=x-Math.cos(a)*j*j*.23;
        px('#193e3c',dx-2,y-j*2-3,4,3);px('#daedbf',dx-1,y-j*2-3,2,3);
      }
    }
    px('#19343a',6,0,14,12);px('#c5dfb5',7,-1,12,11);px('#edffdb',9,0,8,2);
    for(const x of [8,15]){
      px('#164644',x,3,4,4);px('#8ed78b',x+1,4,2);
      px('#fff5ce',x,9,3,5);px('#fff5ce',x+1,14,1,2);
    }
  }else{
    // 断螯沉入潮池，一长一短的钳尖与锯齿内缘。
    for(let j=0;j<3;j++){
      px('#49212b',-18+j*5,4-j*3,10,12);px('#ae4026',-17+j*5,5-j*3,8,9);
      px('#ffaf63',-16+j*5,5-j*3,6,2);
    }
    px('#391f2b',-10,-7,23,19);px('#973028',-9,-6,21,16);
    px('#e15b2d',-7,-8,17,12);px('#ffb455',-5,-8,13,2);
    for(let j=0;j<6;j++){
      px('#451f2b',-9+j*2,-7-j*2,9,5);
      px('#fa7439',-8+j*2,-7-j*2,7,4);px('#ffd599',-7+j*2,-7-j*2,4);
      px('#4f2530',8+j,3-j*2,7,5);px('#cd492a',9+j,3-j*2,5,4);
      if(j%2)px('#ffefb7',7+j,4-j*2,3,2);
    }
    px('#ffe9af',5,-18,6,3);px('#ffe9af',14,-9,4,3);
    px('#ff9962',-4,-3,6,3);px('#ffb667',-6,1,3,2);
  }
}
function drawGuardianShore(o,theme,x,y,t){
  const {snake,landmark:p,coast,reefs}=theme,s=o.islandScale;
  const px=tideBrush(ctx,false);
  ctx.save();ctx.globalAlpha=.34;
  ctx.drawImage(coast,x-coast.width*s/2,y-coast.height*s/2,coast.width*s,coast.height*s);
  ctx.restore();
  for(const q of reefs){
    const rx=q.x-cam.x,ry=q.y-cam.y;
    px(snake?'#7be2b6':'#ffa25d',rx-12,ry,22,2);
    for(let j=0;j<3;j++){
      const dx=rx-8+j*7,h=j===1?14:8;
      px(snake?'#175158':'#6a2730',dx-2,ry-h,5,h);
      px(snake?'#c9edbd':'#eb7743',dx-1,ry-h,3,h-2);
      px(snake?'#f1ffd9':'#ffce74',dx,ry-h-2,2,4);
    }
    px('#fff3ce',rx-6+Math.sin(t)*4,ry+4,8);
  }
  if(!p||p.r<10)return;
  ctx.save();ctx.translate(Math.round(p.x-cam.x),Math.round(p.y-cam.y));
  ctx.scale(p.r/25,p.r/25);
  ctx.fillStyle=snake?'#163e3b':'#6b322e';ell(0,3,22,15);
  ctx.fillStyle=snake?'#309977':'#3b6875';ell(0,4,20,13);
  ctx.fillStyle=snake?'#62d893':'#ffac62';ell(0,6,15,8);
  paintLairRelic(ctx,snake);
  for(let i=0;i<6;i++)px(snake?'#afffe0':'#ffdb92',i*7-18,12-(t*6+i*7)%28,2,2);
  ctx.restore();
}
function drawGuardianArch(o,snake){
  const px=tideBrush(ctx,false);
  ctx.save();ctx.translate(Math.round(o.guardianGate.x-cam.x),Math.round(o.guardianGate.y-cam.y));
  ctx.scale(o.propScale,o.propScale);
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(sign,1);
    for(let j=0;j<6;j++){
      const x=2+j*3,y=-39+Math.floor(j*j*.7);
      px(snake?'#153d38':'#59212c',x-4,y,9,9);
      px(snake?'#54947e':'#cc492d',x-3,y+1,7,6);
      px(snake?'#cdffc1':'#ffbb68',x-3,y+1,6,2);
      if(!snake)px('#ffbc68',x,y-4,2,6);
    }
    if(snake){
      px('#efffd1',9,-27,4,10);px('#d2efb6',10,-17,2,5);
      px('#e3f57f',3,-34,3,2);
    }else{
      px('#82272a',14,-20,8,16);px('#ef6c38',15,-19,5,12);px('#ffcf79',13,-23,4,7);
    }
    ctx.restore();
  }
  ctx.restore();
}
