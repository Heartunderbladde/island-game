function drawPirate(p, t){
  const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y + Math.sin(t*2 + p.seed)*0.6);
  drawHitFlash(p,x,y,12);
  const k = p.kind || PIRATE_KINDS[0];
  const size = p.size || k.size || 1, growth = p.growth || 0;
  ctx.save();
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#061e35';
  ell(x, y + 5*size, 9*size, 4*size);
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.angle);
  ctx.scale(size, size);
  // 船体
  ctx.fillStyle = '#0b0b12'; ctx.fillRect(-9, -3, 18, 7); ctx.fillRect(-10, -2, 20, 4); ctx.fillRect(9, -2, 2, 4);
  ctx.fillStyle = '#242434'; ctx.fillRect(-8, -2, 15, 5);
  ctx.fillStyle = '#38384c'; ctx.fillRect(-7, -1, 13, 3);
  ctx.fillStyle = '#12121a'; ctx.fillRect(-7, 2, 14, 1);
  // 黑帆与骷髅
  ctx.fillStyle = '#2a2a36'; ctx.fillRect(-1, -12, 2, 13);
  ctx.fillStyle = '#111119'; ctx.fillRect(-4, -10, 8, 7);
  ctx.fillStyle = '#454558'; ctx.fillRect(-4, -10, 8, 1);
  ctx.fillStyle = '#e6e6ea';
  ctx.fillRect(-1, -8, 2, 2);
  ctx.fillRect(-2, -7, 1, 1); ctx.fillRect(1, -7, 1, 1);
  ctx.fillRect(-1, -6, 2, 1);
  // 红旗
  ctx.fillStyle = '#b52e2e'; ctx.fillRect(-1, -15, 4, 2);
  ctx.fillStyle = '#111119'; ctx.fillRect(1, -14, 1, 1);
  // 侧炮
  ctx.fillStyle = '#111119'; ctx.fillRect(-6, 3, 3, 2); ctx.fillRect(2, 3, 4, 2);
  ctx.fillStyle = '#7a7a84'; ctx.fillRect(-6, 3, 3, 1); ctx.fillRect(2, 3, 4, 1);
  if(growth > 0.25){
    ctx.fillStyle='#7f2430';ctx.fillRect(-4,-9,8,2);ctx.fillStyle='#ffd76a';ctx.fillRect(-1,-8,2,1);
  }
  if(growth > 0.50){
    ctx.fillStyle='#6d7480';ctx.fillRect(-8,-2,3,2);ctx.fillRect(3,-2,4,2);ctx.fillStyle='#b8c0c8';ctx.fillRect(-8,-2,3,1);
  }
  if(growth > 0.75){
    ctx.fillStyle='#c8c0a8';ctx.fillRect(-9,-5,1,3);ctx.fillRect(7,-5,1,3);
    ctx.fillStyle='#b52e2e';ctx.fillRect(-1,-18,5,2);
  }
  // 舷侧水花
  if(Math.sin(t*3 + p.seed) > 0.2){
    ctx.fillStyle = 'rgba(200,235,255,0.65)';
    ctx.fillRect(-9, 4, 2, 1); ctx.fillRect(7, 4, 2, 1);
  }
  ctx.restore();
  const barY = Math.round(y - 15*size - 7);
  const w = 18 + size*5;
  worldLabel(k.name + (growth > 0.55 ? ' · 精锐' : ''),x,barY-3,'#ffb0b0',6);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(Math.round(x-w/2)-1, barY-1, w+2, 4);
  ctx.fillStyle = '#5a1a1a'; ctx.fillRect(Math.round(x-w/2), barY, w, 2);
  ctx.fillStyle = '#e04040';
  ctx.fillRect(Math.round(x-w/2), barY, Math.max(1, Math.round(w * Math.max(0, p.hp) / Math.max(1, p.maxHp || k.hp))), 2);
  if(p.maxArmor){ctx.fillStyle='#172f42';ctx.fillRect(Math.round(x-w/2),barY+4,w,2);ctx.fillStyle='#8fd3ff';ctx.fillRect(Math.round(x-w/2),barY+4,Math.round(w*Math.max(0,p.armor||0)/p.maxArmor),2)}
}
function drawMonster(m, t){
  const x = Math.round(m.x - cam.x), y = Math.round(m.y - cam.y);
  drawHitFlash(m,x,y,15);
  const id = m.type ? m.type.id : 'kraken';
  const col = m.type ? m.type.color : '#2a6a4a';
  const light = '#8fe0c8';
  if(m.state === 'warn'){
    ctx.fillStyle = 'rgba(8,34,54,0.62)';
    ell(x, y, 14, 6);
    ctx.fillStyle = 'rgba(160,225,255,0.28)';
    ell(x, y, 9, 3);
    ctx.fillStyle = col;
    ctx.fillRect(x-2, y-8, 4, 5); ctx.fillRect(x-4, y-7, 2, 3); ctx.fillRect(x+2, y-6, 2, 2);
    ctx.fillStyle = 'rgba(200,240,255,0.5)';
    ctx.fillRect(x-1, y-5, 1, 2);
    ctx.font = canvasFont(9,700); ctx.textAlign = 'center'; ctx.fillStyle = '#ffd94a';
    ctx.fillText('!', x, y-13);
    return;
  }
  // 水面阴影
  ctx.fillStyle = 'rgba(4,34,62,0.38)';
  ell(x, y+5, 14, 5);
  ctx.fillStyle = 'rgba(120,220,255,0.22)';
  ell(x, y+4, 10, 3);
  if(id === 'kraken'){
    for(let i=0;i<5;i++){
      const a = t*1.5 + m.seed + i*1.25;
      const tx = x + Math.round(Math.cos(a)*10), ty = y + Math.round(Math.sin(a)*5) + 2;
      ctx.fillStyle = col; ctx.fillRect(tx-1, ty-3, 3, 6);
      ctx.fillStyle = light; ctx.fillRect(tx-1, ty-3, 1, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(tx+1, ty-1, 1, 2);
    }
    ctx.fillStyle = '#1f5140'; ell(x, y-2, 7, 5);
    ctx.fillStyle = col; ell(x-1, y-4, 6, 4);
    ctx.fillStyle = light; ctx.fillRect(x-4, y-5, 3, 2);
    ctx.fillStyle = '#ffd94a'; ctx.fillRect(x-3, y-3, 2, 1); ctx.fillRect(x+2, y-3, 2, 1);
    ctx.fillStyle = '#f0e0c8'; ctx.fillRect(x-1, y, 3, 1);
    ctx.fillStyle = '#a060ff'; ctx.fillRect(x-5, y+1, 1, 1); ctx.fillRect(x+4, y+1, 1, 1);
  } else if(id === 'leviathan'){
    for(let i=0;i<4;i++){
      const bx = x - 13 + i*7, by = y - 2 + Math.round(Math.sin(t*2.4 + m.seed + i*0.9)*2);
      ctx.fillStyle = i%2 ? col : '#2e4a72'; ell(bx, by, 6, 3);
      ctx.fillStyle = light; ctx.fillRect(bx-3, by-2, 3, 1);
      ctx.fillStyle = '#1e3352'; ctx.fillRect(bx-2, by+1, 4, 1);
    }
    ctx.fillStyle = '#2e4a72'; ell(x+10, y-4, 6, 4);
    ctx.fillStyle = col; ell(x+11, y-5, 4, 3);
    ctx.fillStyle = '#f0e0c8'; ctx.fillRect(x+11, y-9, 1, 3); ctx.fillRect(x+14, y-9, 1, 3);
    ctx.fillStyle = '#ffd94a'; ctx.fillRect(x+12, y-5, 2, 1);
    ctx.fillStyle = '#d8f4ff'; ctx.fillRect(x+7, y-8, 1, 2);
    ctx.fillStyle = '#5a8ad0'; ctx.fillRect(x+5, y+2, 2, 2); ctx.fillRect(x+11, y+2, 2, 2);
  } else if(id === 'serpent'){
    for(let i=0;i<4;i++){
      const bx = x - 10 + i*6, by = y - 1 - (i%2)*3 + Math.round(Math.sin(t*3 + m.seed + i)*1);
      ctx.fillStyle = col; ell(bx, by, 4, 2);
      ctx.fillStyle = '#2e2a5a'; ctx.fillRect(bx-2, by+1, 4, 1);
      ctx.fillStyle = light; ctx.fillRect(bx-2, by-2, 2, 1);
    }
    ctx.fillStyle = '#4a3a7a'; ell(x+10, y-4, 5, 3);
    ctx.fillStyle = col; ell(x+11, y-5, 4, 2);
    ctx.fillStyle = '#ffd94a'; ctx.fillRect(x+12, y-5, 1, 1);
    ctx.fillStyle = '#b0f0e6'; ctx.fillRect(x+8, y-7, 1, 3); ctx.fillRect(x+10, y-8, 1, 2);
    ctx.fillStyle = '#d8f4ff'; ctx.fillRect(x+5, y+2, 2, 2);
  } else if(id === 'shark'){
    ctx.fillStyle = '#38586a'; ell(x-2, y-2, 10, 3);
    ctx.fillStyle = col; ell(x+5, y-3, 6, 3);
    ctx.fillStyle = '#c0d8df'; ctx.fillRect(x-6, y, 12, 1);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x-1, y-4); ctx.lineTo(x-5, y-10); ctx.lineTo(x+3, y-4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x-10, y-2); ctx.lineTo(x-16, y-7); ctx.lineTo(x-14, y+3); ctx.fill();
    ctx.fillStyle = '#f4e8c8'; ctx.fillRect(x+9, y-4, 1, 1);
  } else if(id === 'eel'){
    for(let i=0;i<5;i++){
      const ex = x-12+i*5, ey = y-2+Math.round(Math.sin(t*4+m.seed+i)*2);
      ctx.fillStyle = i%2 ? col : '#59663d'; ell(ex, ey, 4, 2);
    }
    ctx.fillStyle = '#dce8a8'; ctx.fillRect(x+10, y-4, 1, 1);
    ctx.fillStyle = '#394525'; ctx.fillRect(x+12, y-1, 4, 1);
  } else {
    // 远古巨蟹
    for(let i=0;i<3;i++){
      ctx.fillStyle = '#6a3a24';
      ctx.fillRect(x-11, y-1+i*2, 4, 1); ctx.fillRect(x+7, y-1+i*2, 4, 1);
      ctx.fillRect(x-5, y+3, 1, 2); ctx.fillRect(x+4, y+3, 1, 2);
    }
    ctx.fillStyle = '#7a452a'; ell(x, y-1, 8, 5);
    ctx.fillStyle = col; ell(x, y-3, 7, 4);
    ctx.fillStyle = light; ctx.fillRect(x-4, y-5, 3, 2);
    ctx.fillStyle = '#6a3a24'; ctx.fillRect(x-13, y-3, 4, 3); ctx.fillRect(x+9, y-3, 4, 3);
    ctx.fillStyle = '#ffd94a'; ctx.fillRect(x-13, y-2, 2, 1); ctx.fillRect(x+11, y-2, 2, 1);
    ctx.fillStyle = '#1e1e2a'; ctx.fillRect(x-3, y-7, 1, 2); ctx.fillRect(x+2, y-7, 1, 2);
    ctx.fillStyle = '#ffd94a'; ctx.fillRect(x-3, y-8, 1, 1); ctx.fillRect(x+2, y-8, 1, 1);
  }
  // 水花
  if(Math.sin(t*2.8 + m.seed) > 0.3){
    ctx.fillStyle = 'rgba(220,245,255,0.65)';
    ctx.fillRect(x-13, y+5, 3, 1); ctx.fillRect(x+10, y+4, 2, 1);
  }
  // 血条与名字
  const w = m.boss ? 38 : 26, barY = Math.round(y - 20);
  const bossStateTag = m.boss && m.state === 'leash' ? ' · 返回领地' : (m.boss && m.state === 'idle' && m.hp < m.maxHp ? ' · 回血中' : '');
  worldLabel((m.boss?'☠ ':'')+(m.type?m.type.name:'海怪')+bossStateTag,x,barY-3,m.boss?'#ffd94a':'#c8f0e0',m.boss?7:6);
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(Math.round(x-w/2)-1, barY-1, w+2, 4);
  ctx.fillStyle = '#5a1a1a'; ctx.fillRect(Math.round(x-w/2), barY, w, 2);
  ctx.fillStyle = '#5ee05a';
  ctx.fillRect(Math.round(x-w/2), barY, Math.max(1, Math.round(w*m.hp/(m.maxHp || 14))), 2);
}
// 驻守小人：简化版劳作小人（走腿/俯身挥手）
