function drawZone(z, t){
  const x = Math.round(z.x - cam.x), y = Math.round(z.y - cam.y);
  if(x < -z.r-40 || y < -z.r-40 || x > viewW()+z.r+40 || y > viewH()+z.r+40) return;
  const blink = z.t > 0 ? (0.35 + 0.25*Math.sin(t*10)) : 0.8;
  ctx.strokeStyle = 'rgba(' + (z.color || '255,240,160') + ',' + blink.toFixed(2) + ')';
  ctx.setLineDash(z.t > 0 ? [4, 3] : []);
  if(z.type === 'line'){
    const len = z.len || 500, w = (z.w || 90)/2;
    const px = Math.cos(z.a), py = Math.sin(z.a);
    const nx = -py, ny = px;
    ctx.beginPath();
    ctx.moveTo(x + nx*w, y + ny*w);
    ctx.lineTo(x + px*len + nx*w, y + py*len + ny*w);
    ctx.lineTo(x + px*len - nx*w, y + py*len - ny*w);
    ctx.lineTo(x - nx*w, y - ny*w);
    ctx.closePath();
    ctx.stroke();
    if(z.t <= 0){ ctx.fillStyle = 'rgba(' + (z.color || '255,240,160') + ',0.25)'; ctx.fill(); }
  } else {
    ctx.beginPath();
    ctx.arc(x, y, z.r, 0, Math.PI*2);
    ctx.stroke();
    if(z.t <= 0){ ctx.fillStyle = 'rgba(' + (z.color || '255,240,160') + ',0.22)'; ctx.fill(); }
  }
  ctx.setLineDash([]);
}
function drawBossFx(t){
  if(visibleColossus?.hp<=0){
    sinkMonster(visibleColossus,true);
    visibleColossus=null;
  }
  drawMonsterFalls(t);
  for(const z of bossZones) drawZone(z, t);
  for(const r of bossRings){
    const x = Math.round(r.x - cam.x), y = Math.round(r.y - cam.y);
    ctx.strokeStyle = 'rgba(' + (r.color || '255,240,160') + ',0.85)';
    ctx.beginPath(); ctx.arc(x, y, r.r, 0, Math.PI*2); ctx.stroke();
  }
  for(const v of bossVortexes){
    const x = Math.round(v.x - cam.x), y = Math.round(v.y - cam.y);
    ctx.strokeStyle = 'rgba(120,180,255,0.7)';
    ctx.beginPath(); ctx.arc(x, y, v.r, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = 'rgba(120,180,255,0.16)'; ctx.fill();
  }
  ctx.fillStyle = '#2a2a3a';
  for(const p of bossShots){
    ctx.fillRect(Math.round(p.x - cam.x) - 1, Math.round(p.y - cam.y) - 1, 3, 3);
  }
  // Boss 风暴遮罩（不触发闪电、不改天气）
  if(bossStormT > 0){
    ctx.fillStyle = 'rgba(20,32,60,0.25)';
    ctx.fillRect(0, 0, viewW(), viewH());
    ctx.fillStyle = 'rgba(180,210,240,0.5)';
    for(let i = 0; i < 40; i++){
      const h = hash(i*13, Math.floor(t*8));
      const h2 = hash(i*29, Math.floor(t*8)+7);
      ctx.fillRect(Math.round(h*viewW()), Math.round(h2*viewH()), 1, 4);
    }
  }
}
function clearBossFx(){
  monsterFalls.length=0;
  bossZones.length = 0;
  bossRings.length = 0;
  bossVortexes.length = 0;
  bossShots.length = 0;
  bossStormT = 0;
  boatStatus.slowT = 0; boatStatus.slowMul = 1;
  boatStatus.rootT = 0; boatStatus.rootImmT = 0;
}

