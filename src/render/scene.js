let frameLight=null;
// 同一投影中的像素条只填充一次，防止半透明颜色重复叠加。
function castDayShadow(x,y,width,height){
  if(!frameLight?.direct || x<-64 || y<-64 || x>viewW()+64 || y>viewH()+64)return;
  const {direct,shadowX,shadowY}=frameLight;
  const dx=height*shadowX,dy=height*shadowY;
  const steps=Math.ceil(Math.max(Math.abs(dx),dy)),depth=Math.max(2,Math.round(width*.32));
  ctx.save();
  ctx.fillStyle='#071626';
  ctx.globalAlpha*=direct*.32;
  ctx.beginPath();
  for(let i=0;i<=steps;i++){
    const u=i/steps,w=Math.round(width*(u<.2?.68:u>.8?.78:1));
    ctx.rect(Math.round(x+dx*u-w/2),Math.round(y+dy*u),w,depth);
  }
  ctx.fill();
  ctx.restore();
}
function islandDaylight(o){
  if(!frameLight.direct || Math.abs(o.x-cam.x-viewW()/2)>o.R+viewW()/2+60 ||
     Math.abs(o.y-cam.y-viewH()/2)>o.R+viewH()/2+60)return;
  const {sunX,direct,highlight}=frameLight;
  // 只描主岛朝向光源的外海岸格，保留内湖、沙滩和礁石原色。
  if(o.shape){
    const {shore,sea,w}=o.shape,s=Math.max(1,Math.round(o.islandScale));
    ctx.save();
    ctx.fillStyle=highlight;
    for(const k of shore){
      const facing=(sea[k+1]-sea[k-1])*sunX+(sea[k-w]-sea[k+w])*(1-.7*Math.abs(sunX));
      if(facing<=0)continue;
      const p=islandCellPoint(o,k),x=Math.round(p.x-cam.x),y=Math.round(p.y-cam.y);
      if(x<-s || x>viewW()+s || y<-s || y>viewH()+s)continue;
      ctx.globalAlpha=direct*Math.min(.8,.65*facing);
      if(sea[k-w])ctx.fillRect(x-(s>>1),y-(s>>1),s,1);
      if(sea[k+1] || sea[k-1])ctx.fillRect(x+(sea[k+1]?1:-1)*(s>>1),y-(s>>1),1,s);
    }
    ctx.restore();
    for(const q of o.scenery||[])if(q.role==='trees')castDayShadow(q.x-cam.x,q.y-cam.y,7,12);
  }
  for(const b of o.buildings)if(b.pos && !b.ruined)castDayShadow(b.pos.x-cam.x,b.pos.y-cam.y,22,24);
  for(const p of [o.smithyPos,o.armoryPos,o.dockPos])if(p)castDayShadow(p.x-cam.x,p.y-cam.y,19,20);
  for(const b of o.campBuildings||[])if(b.hp>0)castDayShadow(b.x-cam.x,b.y-cam.y+3,22,24);
}
function drawCloudLight(t,cloud){
  // 云隙的冷光缓慢扫过水面与陆地，远处的水汽稍亮。
  const w=viewW(),h=viewH(),drift=.13*Math.sin(t*.22+cam.y*.003);
  const veil=ctx.createLinearGradient(0,0,w*.045,h);
  veil.addColorStop(0,'rgba(182,220,239,.29)');
  veil.addColorStop(.3+drift,'rgba(57,108,148,.14)');
  veil.addColorStop(.55+drift,'rgba(152,211,240,.19)');
  veil.addColorStop(.88+drift*.6,'rgba(8,36,69,.23)');
  veil.addColorStop(1,'rgba(96,152,185,.13)');
  ctx.save();ctx.globalAlpha=cloud;ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);ctx.restore();
}
function drawAmbientLight(light,t){
  const {dawn,dusk,night,cloud,clear}=light;
  const tint=(rgb,alpha)=>{
    if(alpha<=0)return;
    ctx.fillStyle='rgba('+rgb+','+alpha+')';
    ctx.fillRect(0,0,viewW(),viewH());
  };
  tint('255,174,83',dawn*.24*clear);
  tint('255,111,46',dusk*.28*clear);
  if(cloud)drawCloudLight(t,cloud);
  tint('6,20,49',night*.43+cloud*.085);
  if(!night)return;
  // 火堆与窗口用几层低透明度的像素暖色，夜幕下仍看得清。
  function lamplight(p,r){
    const x=Math.round(p.x-cam.x),y=Math.round(p.y-cam.y)-4;
    if(x<-r || y<-r || x>viewW()+r || y>viewH()+r)return;
    ctx.fillStyle='rgba(255,160,49,'+night*.105+')';
    for(let i=r;i>=3;i-=Math.ceil(r/3)){
      const h=Math.round(i*.6);
      for(let j=-h;j<=h;j++){
        const w=Math.round(i*Math.sqrt(1-j*j/(h*h)));
        ctx.fillRect(x-w,y+j,2*w+1,1);
      }
    }
    if(cloud){
      const halo=ctx.createRadialGradient(x,y,0,x,y,r*1.9);
      halo.addColorStop(0,'rgba(255,188,91,'+night*cloud*.19+')');
      halo.addColorStop(1,'rgba(255,155,64,0)');
      ctx.fillStyle=halo;ctx.fillRect(x-2*r,y-2*r,4*r,4*r);
      ctx.fillStyle='#ffbb67';
      for(let i=0;i<6;i++){
        ctx.globalAlpha=night*cloud*(.32-i*.045);
        ctx.fillRect(x-4+Math.round(2*Math.sin(t*3+i*5)),y+8+i*2,9-i,1);
      }
      ctx.globalAlpha=1;
    }
  }
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  if(cloud)lamplight(boat,9);
  for(const o of islands){
    if(o.firePos)lamplight(o.firePos,16);
    for(const b of o.buildings)if(b.pos && !b.ruined)lamplight(b.pos,7);
  }
  ctx.restore();
}
function render(t){
  ctx.save();
  ctx.scale(RENDER_SCALE*viewScale, RENDER_SCALE*viewScale);
  const impact=kegImpact();
  if(impact)ctx.translate(Math.round(1.6*impact*Math.cos(impact*19)),Math.round(impact*Math.sin(impact*25)));
  focusSeal();
  frameLight=sceneDaylight();
  frameLight.flash=Math.min(1,Math.max(0,lightningFlash)/.35)**2;
  drawDaylitSea(t,frameLight);
  drawDolphins();
  drawWind(t);
  drawNextIslandRoute();
  for(const o of islands){drawIsland(o,t);islandDaylight(o)}
  updateCaveActions();
  drawAntarctica(t);
  for(const c of crates) drawCrate(c, t);
  for(const p of wake)drawMainWake(p);
  for(const s of ships){castDayShadow(s.x-cam.x,s.y-cam.y,17,19);drawShip(s,t)}
  for(const p of pirates){castDayShadow(p.x-cam.x,p.y-cam.y,19,22);drawPirate(p,t)}
  drawBossFx(t);
  drawTutorial(t);
  if(monster) drawMonster(monster, t);
  castDayShadow(boat.x-cam.x,boat.y-cam.y,16,21);
  drawBoat(t);
  if(monster?.submergeT && monster.submergeT<=LEVIATHAN_SUBMERGE.warn)drawSubmergeWarning(monster);
  for(const z of bossZones)if(z.grabTarget)drawGrabArms(z);
  drawPenguinLeap();
  drawEventScene();
  if(frameLight.cloud)drawWetHull(t,frameLight);
  drawAutoNavWorld(t);
  if(nearIsl && !state.docked){
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.25*Math.sin(t*3)).toFixed(2) + ')';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(Math.round(boat.x-cam.x), Math.round(boat.y-cam.y), 20, 0, Math.PI*2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawRallyDust(t);
  if(state.docked) for(const c of crew) drawCrew(c, t);
  drawRallyFlag(t);
  drawSeal(t);
  drawCannonBursts();
  drawKegBursts();
  if(state.docked) drawCaptainLasso();
  // 移动瞄准/射击后短暂显示；面板打开或停止操作后完全隐藏
  const touchAiming=mobileMode&&touchPts.size===1;
  const pointerVisible=mouse.inside&&!upOpen&&!gearOpen&&!loreOpen&&!techOpen&&(aimActiveT>0||touchAiming);
  const showReticle=pointerVisible&&(touchAiming||state.up.cannon>0&&aimFireT>0),firing=showReticle&&state.up.cannon>0,x=Math.round(mouse.x),y=Math.round(mouse.y);
  let lock=false;
  if(showReticle){
    const candidates=[];for(const p of pirates)if(p.hp>0)candidates.push(p);if(seaMonsterTargetable(monster))candidates.push(monster);
    for(const o of islands){for(const b of o.beasts)if(b.hp>0)candidates.push(b);if(o.boss&&o.boss.hp>0)candidates.push(o.boss)}
    for(const e of candidates){
      const onBody=e.isBoss||e.isMonster?monsterInSight(e,mouse.wx,mouse.wy):Math.hypot(e.x-mouse.wx,e.y-mouse.wy)<12;
      if(onBody&&Math.hypot(e.x-boat.x,e.y-boat.y)<=150){lock=true;break}
    }
  }
  if(pointerVisible&&!touchAiming){ctx.fillStyle='#050505';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill()}
  if(showReticle){
    const out=Math.hypot(mouse.wx-boat.x,mouse.wy-boat.y)>150,col=lock?'#ff6a5e':out?'#a8b2ba':'#ffe5a0';
    ctx.lineWidth=1.5;ctx.strokeStyle=col;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke();
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){ctx.beginPath();ctx.moveTo(x+Math.cos(a)*6,y+Math.sin(a)*6);ctx.lineTo(x+Math.cos(a)*10,y+Math.sin(a)*10);ctx.stroke()}
    if(cannonT>0){ctx.strokeStyle='#8fd3ff';ctx.beginPath();ctx.arc(x,y,11,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-cannonT/cannonCd()));ctx.stroke()}
    const ah=$('aimHud');ah.style.display='block';ah.style.left=(mouse.x*viewScale/VW*100).toFixed(2)+'%';ah.style.top=(mouse.y*viewScale/VH*100).toFixed(2)+'%';
    ah.style.transform=(mouse.x>viewW()-100?'translate(calc(-100% - 12px),':'translate(14px,')+(mouse.y>viewH()-45?'calc(-100% - 12px))':'14px)');
    ah.textContent=(cannonT>0?'炮击冷却 '+cannonT.toFixed(1)+' 秒':out?'超出射程':lock?'目标锁定':'炮击就绪')+' · '+(mobileMode?'触屏开炮':'左键/空格 长按连射');
  }else $('aimHud').style.display='none';
  if(mouse.inside&&!upOpen&&!gearOpen&&!loreOpen&&!techOpen&&hitMarkerT>0){ctx.strokeStyle='#fff';ctx.lineWidth=2;for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(x-7,y-7*s);ctx.lineTo(x+7,y+7*s);ctx.stroke()}ctx.lineWidth=1}
  // 弹道与炮弹
  for(const tr of traces){
    if(tr.water){paintWaterJet(ctx,tr.x1-cam.x,tr.y1-cam.y,tr.x2-cam.x,tr.y2-cam.y,tr);continue}
    ctx.save();
    ctx.globalAlpha = Math.min(1, tr.life*10);
    ctx.strokeStyle = tr.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(tr.x1-cam.x), Math.round(tr.y1-cam.y));
    ctx.lineTo(Math.round(tr.x2-cam.x), Math.round(tr.y2-cam.y));
    ctx.stroke();
    ctx.restore();
  }
  for(const ball of cannonballs){
    ctx.fillStyle = '#22222a';
    ctx.fillRect(Math.round(ball.x-cam.x)-1, Math.round(ball.y-cam.y)-1, 2, 2);
    ctx.fillStyle = 'rgba(255,230,160,0.7)';
    ctx.fillRect(Math.round(ball.x-cam.x)-3, Math.round(ball.y-cam.y), 2, 1);
  }
  for(const ball of pballs){
    ctx.fillStyle = '#6a1a1a';
    ctx.fillRect(Math.round(ball.x-cam.x)-1, Math.round(ball.y-cam.y)-1, 2, 2);
    ctx.fillStyle = 'rgba(255,100,80,0.55)';
    ctx.fillRect(Math.round(ball.x-cam.x)-2, Math.round(ball.y-cam.y), 1, 1);
  }
  for(const ball of shipballs){
    ctx.fillStyle = '#ffe0a0';
    ctx.fillRect(Math.round(ball.x-cam.x)-1, Math.round(ball.y-cam.y)-1, 3, 3);
    ctx.fillStyle = 'rgba(255,190,80,0.5)';
    ctx.fillRect(Math.round(ball.x-cam.x)-3, Math.round(ball.y-cam.y), 2, 1);
  }
  // 装备/碰撞粒子
  for(const p of particles){
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life*1.6));
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x-cam.x), Math.round(p.y-cam.y), p.size, p.size);
    ctx.restore();
  }
  for(const f of flashes){
    ctx.strokeStyle = 'rgba(' + f.color + ',' + Math.min(1, f.life*2).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(Math.round(f.x-cam.x), Math.round(f.y-cam.y), f.r, 0, Math.PI*2); ctx.stroke();
  }
  drawSeagulls();
  drawAmbientLight(frameLight,t);
  if(frameLight.cloud)drawRain(t,frameLight);
  if(frameLight.flash)drawStormFlash(frameLight.flash);
  frameLight=null;
  drawLightning();
  if(impact>.45){
    ctx.fillStyle='rgba(255,250,220,'+((impact-.45)*.32)+')';
    ctx.fillRect(-2,-2,viewW()+4,viewH()+4);
  }
  ctx.restore();
  drawBoarding(t);
}

