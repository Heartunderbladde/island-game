function drawIsland(o, t){
  const x = Math.round(o.x - cam.x), y = Math.round(o.y - cam.y);
  if(x < -o.R-60 || y < -o.R-60 || x > viewW()+o.R+60 || y > viewH()+o.R+60) return;
  if(o.fortScale){
    drawFortress(o,x,y,t);
    for(const n of o.nodes) if(o.res[n.kind]>0) drawResourceNode(n,t);
  }else drawNaturalIsland(o,x,y,t);
  drawIslandOccupants(o,t);
}
function drawNaturalIsland(o,x,y,t){
  const K = COAST_K;
  // 沿外沿/内沿描多边形（加性径向偏移近似等宽色带）
  function bandPath(off, inner){
    ctx.beginPath();
    const arr = inner ? o.coast.rIn : o.coast.rOut;
    for(let i = 0; i <= K; i++){
      const th = (i % K)/K*Math.PI*2;
      const rr = Math.max(0, arr[i % K] + off);
      const px = Math.round(x + Math.cos(th)*rr), py = Math.round(y + Math.sin(th)*rr);
      if(i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  // 深水阴影 / 浅水带
  ctx.fillStyle = 'rgba(5,48,88,0.32)'; bandPath(22); ctx.fill();
  ctx.fillStyle = '#3d9fcd'; bandPath(15); ctx.fill();
  ctx.fillStyle = '#58b6e0'; bandPath(8); ctx.fill();
  // 动态浪花（沿外沿）
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  for(let i = 0; i < 12; i++){
    if(Math.sin(t*2 + i*1.7) <= 0.1) continue;
    const th = (i/12*Math.PI*2 + t*0.35) % (Math.PI*2);
    const c = coastAt(o, th);
    ctx.fillRect(Math.round(x + Math.cos(th)*(c.rOut+11)), Math.round(y + Math.sin(th)*(c.rOut+11)), 2, 1);
    if(i % 3 === 0) ctx.fillRect(Math.round(x + Math.cos(th)*(c.rOut+14)), Math.round(y + Math.sin(th)*(c.rOut+14)), 1, 1);
  }
  // 沙滩与草地，多一层过渡色；blob/atoll 加岩石层（礁岩感）
  ctx.fillStyle = '#ecd797'; bandPath(4); ctx.fill();
  ctx.fillStyle = '#d8bd74'; bandPath(1); ctx.fill();
  if(o.type === 'blob' || o.type === 'atoll'){ ctx.fillStyle = '#8f8f7e'; bandPath(-2); ctx.fill(); }
  ctx.fillStyle = '#4fae52'; bandPath(-4); ctx.fill();
  ctx.fillStyle = '#3f9647'; bandPath(-15); ctx.fill();
  // 内水（月牙湾/潟湖）：把 rIn 内侧填回海水，形成可通航的湾/湖
  if(o.coast.hasInner){
    ctx.fillStyle = '#3d9fcd'; bandPath(4, true); ctx.fill();
    ctx.fillStyle = '#2a86b8'; bandPath(0, true); ctx.fill();
    // 内岸浪花
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    for(let i = 0; i < 6; i++){
      if(Math.sin(t*2 + i*2.3) <= 0.2) continue;
      const th = (i/6*Math.PI*2 - t*0.3) % (Math.PI*2);
      const c = coastAt(o, th);
      if(c.rIn <= 6) continue;
      ctx.fillRect(Math.round(x + Math.cos(th)*(c.rIn+2)), Math.round(y + Math.sin(th)*(c.rIn+2)), 3, 1);
    }
  }
  // 地表纹理（裁剪到草地范围内，避免色斑溢到海水和沙滩）
  ctx.save();
  ctx.beginPath();
  for(let i = 0; i <= K; i++){
    const th = (i % K)/K*Math.PI*2;
    const rr = Math.max(4, o.coast.rOut[i % K] - 4);
    const px = Math.round(x + Math.cos(th)*rr), py = Math.round(y + Math.sin(th)*rr);
    if(i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if(o.coast.hasInner){
    for(let i = K; i >= 0; i--){
      const th = (i % K)/K*Math.PI*2;
      const rr = Math.max(1, o.coast.rIn[i % K] + 2);
      const px = Math.round(x + Math.cos(th)*rr), py = Math.round(y + Math.sin(th)*rr);
      ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.clip('evenodd');
  for(const g of o.ground){
    const gx = Math.round(g.x - cam.x), gy = Math.round(g.y - cam.y);
    if(gx < -90 || gx > viewW()+90 || gy < -70 || gy > viewH()+70) continue;
    const col = g.tone === 0 ? 'rgba(42,115,50,0.22)'
      : g.tone === 1 ? 'rgba(110,190,80,0.14)' : 'rgba(150,170,70,0.11)';
    ctx.fillStyle = col;
    ell(gx, gy, g.rx, g.ry);
    ell(gx + Math.round(g.rx*0.35), gy - Math.round(g.ry*0.28), g.rx*0.68, g.ry*0.72);
    ell(gx - Math.round(g.rx*0.3), gy + Math.round(g.ry*0.3), g.rx*0.52, g.ry*0.58);
  }
  for(const p of o.patches) drawPatch(p, t);
  ctx.restore();
  // 树、资源点、装饰
  for(const tr of o.trees) drawTree(tr, o.x, o.y, t);
  for(const n of o.nodes) if(o.res[n.kind] > 0) drawResourceNode(n, t);
  // 复用种子生成的装饰点，不消耗地图随机数。花在人物和建筑下层。
  let blooms=0;
  for(const dc of o.deco){
    const dx = Math.round(x+dc.dx), dy = Math.round(y+dc.dy);
    const flower=dc.kind!=='rock' && blooms++%2===0;
    if(dx < -8 || dx > viewW()+8 || dy < -8 || dy > viewH()+14) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ell(dx, dy+2, 3, 1.5);
    if(flower){
      const tile=(Math.round(o.x+o.y)+(blooms>>1))%2 ? portArt.blue : portArt.amber;
      ctx.drawImage(tile,dx-4,dy+2-tile.height/4,tile.width/4,tile.height/4);
    } else if(dc.kind === 'rock'){
      ctx.fillStyle = '#7f8288'; ctx.fillRect(dx-2, dy-2, 5, 3);
      ctx.fillStyle = '#b0b4ba'; ctx.fillRect(dx-1, dy-2, 3, 1);
      ctx.fillStyle = '#5a5e64'; ctx.fillRect(dx-2, dy, 5, 1);
    } else {
      ctx.fillStyle = '#245f2d'; ctx.fillRect(dx-2, dy-2, 5, 3);
      ctx.fillStyle = '#3f9647'; ctx.fillRect(dx-1, dy-3, 3, 2);
      ctx.fillStyle = '#e05a4a'; ctx.fillRect(dx, dy-2, 1, 1); ctx.fillRect(dx+2, dy-1, 1, 1);
    }
  }
}
function drawIslandOccupants(o,t){
  if(o.guardian){
    const gx=Math.round(o.guardianGate.x-cam.x),gy=Math.round(o.guardianGate.y-cam.y);
    ctx.fillStyle='#516777';ell(gx,gy,13,10);
    ctx.fillStyle='#071626';ell(gx,gy+2,8,8);
    ctx.fillStyle='#8fd3ff';ctx.fillRect(gx-2,gy-10,4,4);
    worldLabel(state.trophies[o.guardian.id]?'已封印':o.guardian.name+o.guardian.stars,gx,gy-15,'#8fd3ff',7);
  }
  if(o.cave){
    const cx = Math.round(o.cavePos.x - cam.x), cy = Math.round(o.cavePos.y - cam.y);
    ctx.fillStyle = '#5a4a38'; ctx.fillRect(cx-7, cy-5, 14, 9);
    ctx.fillStyle = '#3e3328'; ctx.fillRect(cx-5, cy-4, 10, 8);
    ctx.fillStyle = '#100d0a'; ctx.fillRect(cx-3, cy-2, 7, 6);
    ctx.fillStyle = '#6a5a48'; ctx.fillRect(cx-7, cy-5, 4, 2); ctx.fillRect(cx+4, cy-5, 3, 2);
    ctx.fillStyle = 'rgba(255,217,74,0.8)';
    if(Math.sin(t*2.7 + cx) > 0.55) ctx.fillRect(cx-1, cy+1, 1, 1);
  }
  ensureBuildSites(o);
  for(const s of o.buildSites){ if(!slotBuilding(o, s)) drawBuildSite(o, s, t); }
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
    const blv = bd.level || 1;
    for(let li=0;li<blv;li++){ctx.fillStyle=bd.ruined?'#8b8174':'#ffd94a';ctx.fillRect(bx-7+li*4,by+12,3,2)}
    if(!bd.ruined && blv >= 2 && !BUILDINGS[bd.type]?.interval){
      const sy = Math.round(Math.sin(t*2 + bd.pos.x)*1);
      ctx.fillStyle = 'rgba(220,220,230,0.55)';
      ctx.fillRect(bx+6,by-23-sy,2,2);ctx.fillRect(bx+8,by-28-sy,3,3);
    }
    if(!bd.ruined && blv >= 4 && bd.type!=='house'){
      ctx.strokeStyle = 'rgba(255,217,74,'+(0.4+0.3*Math.sin(t*3)).toFixed(2)+')';
      ctx.strokeRect(bx-27,by-32,54,45);
    }
  }
  if(o.smithy && o.smithyPos) drawBuilding(Math.round(o.smithyPos.x-cam.x), Math.round(o.smithyPos.y-cam.y), 'smithy', t);
  if(o.armory && o.armoryPos) drawBuilding(Math.round(o.armoryPos.x-cam.x), Math.round(o.armoryPos.y-cam.y), 'armory', t);
  if(o.dock) drawDock(o, t);

  for(const b of o.beasts){ if(b.isRaider || b.isCampPirate) drawRaider(b,t); else drawBeast(b,t); }
  if(o.boss) drawBeast(o.boss, t);
  if(o.garrison > 0) drawGarrison(o, t);
  // 建筑画完再画驻守者，避免屋顶和工作台挡住手上的动作。
  for(const w of o.garrisonCrew||[]){
    if(insideIsland(o,w._visX??w.x,w._visY??w.y)) drawGWorker(w,t);
  }
  for(const job of constructionJobs) if(job.o===o) drawBuilder(job);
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
