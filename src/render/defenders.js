function drawGarrison(o, t){
  if(!o.campPos)o.campPos=fixedCampPoint(o);
  const sp = o.campPos;
  const cx = Math.round(sp.x - cam.x);
  const cy = Math.round(sp.y - cam.y);
  if(cx < -30 || cx > viewW()+30 || cy < -30 || cy > viewH()+30) return;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ell(cx, cy+3, 13, 4);
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(cx-9, cy-17, 1, 19);
  ctx.fillStyle = '#ffd94a'; ctx.fillRect(cx-8, cy-17, 7, 4);
  ctx.fillStyle = '#d8b45a'; ctx.fillRect(cx-8, cy-13, 7, 1);
  // 小帐篷
  ctx.fillStyle = '#7a5230'; ctx.fillRect(cx-11, cy-5, 15, 6);
  ctx.fillStyle = '#a97646'; ctx.fillRect(cx-9, cy-7, 11, 3);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(cx-4, cy-3, 3, 3);
  worldLabel('驻守×' + o.garrison,cx,cy-20,'#ffe9a8',6);
}
function drawCampBuilding(b,t){
  const x=Math.round(b.x-cam.x), y=Math.round(b.y-cam.y);
  ctx.save(); ctx.translate(x,y); ctx.scale(.62,.62);
  if(b.ruined){
    ctx.fillStyle='#543f37'; ctx.fillRect(-11,-3,22,6);
    ctx.fillStyle='#867669'; ctx.fillRect(-9,-6,6,5); ctx.fillRect(2,-4,6,5);
  }else{
    drawBuilding(0,0,{forge:'smithy',depot:'house',still:'distillery'}[b.type],t,1);
    ctx.fillStyle='#261e21';ctx.fillRect(-8,-43,2,24);ctx.fillRect(-6,-43,17,11);
    ctx.fillStyle='#eadcc4';ctx.fillRect(-1,-41,7,5);ctx.fillRect(0,-36,5,2);
    ctx.fillStyle='#261e21';ctx.fillRect(0,-39,2,2);ctx.fillRect(3,-39,2,2);
  }
  ctx.restore();
  if(!b.ruined){
    drawHitFlash(b,x,y,12);
    ctx.fillStyle='#281b1e';ctx.fillRect(x-12,y+4,24,3);
    ctx.fillStyle='#ff8f8f';ctx.fillRect(x-11,y+5,Math.ceil(22*b.hp/b.maxHp),1);
    worldLabel(CAMP_BUILD_TYPES[b.type].name+' '+b.stock,x,y-29,'#ffe5a0',6);
  }
}
function drawRaider(b, t){
  if(b.hp <= 0) return;
  const x = Math.round(b.x-cam.x), y = Math.round(b.y-cam.y);
  drawHitFlash(b,x,y,8);
  const step = Math.floor(t*8+b.seed)%2, slash = b.atkT > 0.72, g = b.growth || 0;
  ctx.save();ctx.translate(x,y);ctx.scale(PERSON_SCALE*(1+0.15*g),PERSON_SCALE*(1+0.15*g));ctx.translate(-x,-y);
  ctx.fillStyle='rgba(0,0,0,0.25)';ell(x,y+1,4,1.5);
  ctx.fillStyle='#242b38';ctx.fillRect(x-2,y-2,2,3+step);ctx.fillRect(x+1,y-2,2,4-step);
  ctx.fillStyle='#a93632';ctx.fillRect(x-3,y-8,6,6);ctx.fillStyle='#d5c6a8';ctx.fillRect(x-1,y-8,2,3);
  ctx.fillStyle='#efbd8b';ctx.fillRect(x-2,y-12,4,4);
  ctx.fillStyle='#171a24';ctx.fillRect(x-4,y-14,8,2);ctx.fillRect(x-3,y-15,6,1);
  ctx.fillStyle='#e8e0d0';ctx.fillRect(x-1,y-14,2,1);
  ctx.fillStyle='#c8d0d8';
  if(slash){ctx.fillRect(x+3,y-13,1,8);ctx.fillRect(x+2,y-14,3,1)}
  else {ctx.fillRect(x+3,y-8,1,6);ctx.fillRect(x+2,y-3,3,1)}
  ctx.fillStyle='#d8b45a';ctx.fillRect(x+2,y-5,3,1);
  ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(x-7,y-20,14,3);
  ctx.fillStyle='#e04040';ctx.fillRect(x-6,y-20,Math.max(1,Math.round(12*b.hp/b.maxHp)),1);
  worldLabel('☠',x,y-22,'#ff8f8f',7);
  if(g>0.35){ctx.fillStyle='#ffd76a';ctx.fillRect(x-4,y-8,2,1);ctx.fillRect(x+2,y-8,2,1)}
  if(g>0.65){ctx.fillStyle='#171a24';ctx.fillRect(x-5,y-16,2,3);ctx.fillRect(x+3,y-17,2,4)}
  ctx.restore();
}
function drawBeast(b, t){
  if(b.hp <= 0) return;
  const x = Math.round(b.x - cam.x), y = Math.round(b.y - cam.y);
  drawHitFlash(b,x,y,b.isBoss?14:7);
  const boss = !!b.isBoss, finalB = !!b.isFinal;
  const growth = boss ? 0 : (b.growth || 0);
  const seed = b.seed || 0;
  if(finalB){
    ctx.save();
    ctx.globalAlpha = 0.18 + 0.06*Math.sin(t*3);
    ctx.fillStyle = '#b05ae0'; ell(x, y, 24, 17);
    ctx.globalAlpha = 0.10;
    ell(x, y, 34, 24);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ell(x, y + (boss ? 4 : 2), finalB ? 17 : boss ? 11 : 5*(1+0.25*growth), finalB ? 6 : boss ? 4 : 2*(1+0.25*growth));
  ctx.save();
  ctx.translate(x, y);
  if(boss) ctx.scale(finalB ? 3.0 : 2.0, finalB ? 3.0 : 2.0);
  else ctx.scale(1+0.25*growth,1+0.25*growth);
  if(b.flip < 0) ctx.scale(-1, 1);
  const bob = Math.round(Math.sin(t*(boss ? 3 : 6+2*growth) + seed)*0.5);
  if(!boss){
    const kind = Math.floor(seed) % 3;
    if(kind === 0){ // 野猪
      ctx.fillStyle = '#5d3620'; ctx.fillRect(-5, -4+bob, 8, 5);
      ctx.fillStyle = '#8a5534'; ctx.fillRect(-4, -5+bob, 6, 2);
      ctx.fillStyle = '#6a3d26'; ctx.fillRect(2, -4+bob, 4, 4);
      ctx.fillStyle = '#9a6240'; ctx.fillRect(2, -4+bob, 3, 1);
      ctx.fillStyle = '#6a3d26'; ctx.fillRect(2, -6+bob, 2, 2);
      ctx.fillStyle = '#f0e0c8'; ctx.fillRect(5, -2+bob, 2, 1);
      ctx.fillStyle = b.aggro ? '#ff4a4a' : '#20150e'; ctx.fillRect(4, -3+bob, 1, 1);
      ctx.fillStyle = '#3e2a1a'; ctx.fillRect(-4, -1+bob, 1, 2); ctx.fillRect(0, -1+bob, 1, 2);
      ctx.fillStyle = '#3e2a1a'; ctx.fillRect(-6, -3+bob, 1, 1);
    } else if(kind === 1){ // 灰狼
      ctx.fillStyle = '#505660'; ctx.fillRect(-5, -4+bob, 8, 4);
      ctx.fillStyle = '#737a86'; ctx.fillRect(-4, -5+bob, 6, 2);
      ctx.fillStyle = '#606773'; ctx.fillRect(2, -4+bob, 4, 4);
      ctx.fillStyle = '#606773'; ctx.fillRect(2, -6+bob, 1, 2); ctx.fillRect(4, -6+bob, 1, 2);
      ctx.fillStyle = b.aggro ? '#ffe15a' : '#d8d0b0'; ctx.fillRect(4, -3+bob, 1, 1);
      ctx.fillStyle = '#2e3238'; ctx.fillRect(-4, -1+bob, 1, 2); ctx.fillRect(1, -1+bob, 1, 2);
      ctx.fillStyle = '#737a86'; ctx.fillRect(-7, -3+bob, 2, 2); ctx.fillRect(-8, -4+bob, 1, 2);
    } else { // 巨蜥
      ctx.fillStyle = '#4a6d35'; ctx.fillRect(-5, -4+bob, 8, 4);
      ctx.fillStyle = '#6c904a'; ctx.fillRect(-4, -5+bob, 6, 2);
      ctx.fillStyle = '#7fa755'; ctx.fillRect(-3, -6+bob, 1, 1); ctx.fillRect(0, -6+bob, 1, 1);
      ctx.fillStyle = '#3d5c2b'; ctx.fillRect(2, -4+bob, 4, 4);
      ctx.fillStyle = b.aggro ? '#ff5a4a' : '#e8d86a'; ctx.fillRect(4, -3+bob, 1, 1);
      ctx.fillStyle = '#2f4722'; ctx.fillRect(-4, -1+bob, 1, 2); ctx.fillRect(1, -1+bob, 1, 2);
      ctx.fillStyle = '#2f4722'; ctx.fillRect(-7, -2+bob, 2, 1);
    }
    if(growth > 0.20){
      ctx.fillStyle='#f0e0c8';ctx.fillRect(5,-1+bob,3,1);ctx.fillRect(6,-3+bob,2,1);
    }
    if(growth > 0.45){
      ctx.fillStyle='#d8d0b0';ctx.fillRect(2,-9+bob,1,3);ctx.fillRect(5,-8+bob,1,3);
      ctx.fillStyle='#8a4a3a';ctx.fillRect(-4,-6+bob,5,1);
    }
    if(growth > 0.70){
      ctx.fillStyle='#c8c0a8';ctx.fillRect(-4,-8+bob,1,3);ctx.fillRect(-1,-8+bob,1,3);
      ctx.fillStyle='#7a2f2f';ctx.fillRect(-6,-5+bob,2,2);
    }
  } else {
    // 巨兽 / 深渊之主
    if(finalB){
      ctx.fillStyle = '#2a1436';
      ctx.fillRect(-11, -2+bob, 4, 2); ctx.fillRect(-13, 0+bob, 4, 2); ctx.fillRect(-11, 2+bob, 3, 2);
      ctx.fillRect(7, -1+bob, 4, 2); ctx.fillRect(9, 1+bob, 4, 2); ctx.fillRect(8, 3+bob, 3, 2);
    }
    ctx.fillStyle = finalB ? '#3a1b4a' : '#5a1f2e'; ctx.fillRect(-6, -4+bob, 12, 7);
    ctx.fillStyle = finalB ? '#5a2e72' : '#7a2f3f'; ctx.fillRect(-5, -6+bob, 10, 3);
    ctx.fillStyle = finalB ? '#281238' : '#421522'; ctx.fillRect(-6, 1+bob, 12, 2);
    ctx.fillStyle = finalB ? '#6a3d86' : '#9a4a58'; ctx.fillRect(2, -7+bob, 5, 5);
    ctx.fillStyle = '#e8d8b0'; ctx.fillRect(2, -9+bob, 1, 3); ctx.fillRect(5, -9+bob, 1, 3);
    ctx.fillStyle = finalB ? '#ff6a8a' : '#ff3a3a'; ctx.fillRect(4, -6+bob, 2, 1);
    ctx.fillStyle = '#f0e0c8'; ctx.fillRect(6, -4+bob, 2, 1); ctx.fillRect(5, -2+bob, 2, 1);
    ctx.fillStyle = finalB ? '#2a1436' : '#3a1018'; ctx.fillRect(-5, 3+bob, 2, 2); ctx.fillRect(3, 3+bob, 2, 2);
    ctx.fillStyle = finalB ? '#c07bff' : '#b04a5a';
    ctx.fillRect(-4, -3+bob, 1, 1); ctx.fillRect(-1, -5+bob, 1, 1); ctx.fillRect(1, -3+bob, 1, 1);
    if(finalB){
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(-3, -11+bob, 6, 1);
      ctx.fillRect(-3, -13+bob, 1, 2); ctx.fillRect(-1, -14+bob, 1, 3);
      ctx.fillRect(1, -14+bob, 1, 3); ctx.fillRect(3, -13+bob, 1, 2);
      ctx.fillStyle = '#ff7a9a'; ctx.fillRect(-2, -7+bob, 1, 1); ctx.fillRect(0, -8+bob, 1, 1);
      ctx.fillStyle = 'rgba(200,120,255,0.55)';
      ctx.fillRect(-9, -10+bob+Math.round(Math.sin(t*4)*1), 2, 2);
      ctx.fillRect(6, -11+bob+Math.round(Math.cos(t*4)*1), 2, 2);
    } else if(b.aggro){
      ctx.fillStyle = '#ff5a4a'; ctx.fillRect(0, -12+bob, 1, 2); ctx.fillRect(0, -9+bob, 1, 1);
    }
  }
  ctx.restore();
  // 血条与名字
  const maxH = b.maxHp || (boss ? 80 : 4);
  const w = finalB ? 40 : boss ? 26 : 10+4*growth;
  const barY = Math.round(y - (finalB ? 48 : boss ? 31 : 16+4*growth));
  if(boss)worldLabel(finalB?'深渊之主 · 阶段'+(b.phase||1):'巨兽',x,barY-3,finalB?'#e2b4ff':'#ffe9a8',7);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(Math.round(x-w/2)-1, barY-1, w+2, 4);
  ctx.fillStyle = '#5a1a1a'; ctx.fillRect(Math.round(x-w/2), barY, w, 2);
  ctx.fillStyle = finalB ? '#c27bff' : '#e04040';
  ctx.fillRect(Math.round(x-w/2), barY, Math.max(1, Math.round(w*b.hp/maxH)), 2);
  if(b.aggro && !boss){
    ctx.fillStyle = '#ff5a4a'; ctx.font = canvasFont(7,700); ctx.textAlign = 'center';
    ctx.fillText('!', x, barY - 3);
  }
}
