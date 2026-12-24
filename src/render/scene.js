function render(t){
  ctx.save();
  ctx.scale(RENDER_SCALE*viewScale, RENDER_SCALE*viewScale);
  ctx.fillStyle = weather === 'storm' ? '#155a88' : '#1c6ea8';
  ctx.fillRect(0, 0, viewW(), viewH());
  drawWaves(t);
  drawWind(t);
  for(const c of crates) drawCrate(c, t);
  for(const o of islands) drawIsland(o, t);
  for(const p of wake){
    ctx.fillStyle = 'rgba(200,235,255,' + (p.life*0.9).toFixed(2) + ')';
    ctx.fillRect(Math.round(p.x-cam.x), Math.round(p.y-cam.y), 2, 1);
  }
  for(const s of ships) drawShip(s, t);
  for(const p of pirates) drawPirate(p, t);
  drawBossFx(t);
  drawTutorial(t);
  if(monster) drawMonster(monster, t);
  drawBoat(t);
  drawAutoNavWorld(t);
  drawBoarding(t);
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
  // 移动瞄准/射击后短暂显示；面板打开或停止操作后完全隐藏
  const touchAiming=mobileMode&&touchPts.size===1;
  const pointerVisible=mouse.inside&&!upOpen&&!gearOpen&&!loreOpen&&!techOpen&&(aimActiveT>0||touchAiming);
  const showReticle=pointerVisible&&(touchAiming||state.up.cannon>0&&aimFireT>0),firing=showReticle&&state.up.cannon>0,x=Math.round(mouse.x),y=Math.round(mouse.y);
  let lock=false;
  if(showReticle){
    const candidates=[];for(const p of pirates)if(p.hp>0)candidates.push(p);if(monster&&monster.state==='active')candidates.push(monster);
    for(const o of islands){for(const b of o.beasts)if(b.hp>0)candidates.push(b);if(o.boss&&o.boss.hp>0)candidates.push(o.boss)}
    for(const e of candidates)if(Math.hypot(e.x-mouse.wx,e.y-mouse.wy)<12&&Math.hypot(e.x-boat.x,e.y-boat.y)<=150){lock=true;break}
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
  if(weather === 'rain' || weather === 'storm') drawRain(t);
  const nightA = nightAlpha();
  if(nightA > 0){ // 夜幕（随时间渐变）
    ctx.fillStyle = 'rgba(8,12,40,' + nightA.toFixed(3) + ')';
    ctx.fillRect(0, 0, viewW(), viewH());
  }
  drawLightning();
  if(lightningFlash > 0){
    ctx.fillStyle = 'rgba(230,245,255,' + Math.min(0.55, lightningFlash*1.4).toFixed(2) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
  ctx.restore();
}

