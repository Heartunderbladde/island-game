function drawCrate(c, t){
  if(c.marked){
    ctx.strokeStyle = 'rgba(255,215,74,' + (0.5 + 0.35*Math.sin(t*4)).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(Math.round(c.x - cam.x), Math.round(c.y - cam.y + Math.sin(t*2 + c.seed)), 7, 0, Math.PI*2); ctx.stroke();
  }
  const x = Math.round(c.x - cam.x), y = Math.round(c.y - cam.y + Math.sin(t*2 + c.seed));
  const tier = c.tier || 0;
  const bob = Math.round(Math.sin(t*2.4 + c.seed));
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ell(x, y+4, 7, 2);
  const glowCol = ['#c9d4df','#6fb7ff','#ffcf5a'][tier];
  if(tier >= 1){
    ctx.save();
    ctx.globalAlpha = 0.12 + 0.05*Math.sin(t*3 + c.seed);
    ctx.fillStyle = glowCol; ell(x, y + bob, 10 + tier*2, 8 + tier);
    ctx.restore();
  }
  if(tier === 0){
    ctx.fillStyle = '#5a3f1e'; ctx.fillRect(x-4, y-2+bob, 9, 6);
    ctx.fillStyle = '#8b6436'; ctx.fillRect(x-3, y-1+bob, 7, 4);
    ctx.fillStyle = '#b08550'; ctx.fillRect(x-3, y-1+bob, 7, 1);
    ctx.fillStyle = '#4a341a'; ctx.fillRect(x-4, y+1+bob, 9, 1); ctx.fillRect(x-1, y-2+bob, 1, 6);
    ctx.fillStyle = '#d8b45a'; ctx.fillRect(x, y+bob, 1, 2);
  } else if(tier === 1){
    ctx.fillStyle = '#2f3d4a'; ctx.fillRect(x-5, y-2+bob, 11, 6);
    ctx.fillStyle = '#4a6070'; ctx.fillRect(x-4, y-1+bob, 9, 4);
    ctx.fillStyle = '#8fb8d8'; ctx.fillRect(x-4, y-1+bob, 9, 1);
    ctx.fillStyle = '#1c2a34'; ctx.fillRect(x-5, y+1+bob, 11, 1); ctx.fillRect(x-2, y-3+bob, 5, 1);
    ctx.fillStyle = '#9fd0ff'; ctx.fillRect(x-4, y-2+bob, 1, 6); ctx.fillRect(x+4, y-2+bob, 1, 6);
    ctx.fillStyle = '#ffd94a'; ctx.fillRect(x, y+bob, 2, 2);
  } else {
    ctx.fillStyle = '#2a1e2a'; ctx.fillRect(x-6, y-3+bob, 13, 8);
    ctx.fillStyle = '#4a2e3a'; ctx.fillRect(x-5, y-2+bob, 11, 6);
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x-5, y-2+bob, 11, 1);
    ctx.fillStyle = '#ffcf5a';
    ctx.fillRect(x-6, y-2+bob, 1, 7); ctx.fillRect(x+6, y-2+bob, 1, 7);
    ctx.fillRect(x-5, y+1+bob, 11, 1); ctx.fillRect(x-3, y-5+bob, 7, 2);
    ctx.fillStyle = '#fff2b0'; ctx.fillRect(x-5, y-2+bob, 3, 1);
    ctx.fillStyle = '#c27bff'; ctx.fillRect(x-1, y-1+bob, 3, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y+bob, 1, 1);
    if(Math.sin(t*5 + c.seed) > 0.2){
      ctx.fillStyle = '#fff6c8';
      ctx.fillRect(x-8 + (Math.floor(t*4)%3), y-7+bob, 1, 1);
      ctx.fillRect(x+7 - (Math.floor(t*3)%3), y-4+bob, 1, 1);
    }
  }
  // 箱内装备的稀有度提示
  if(c.gear){
    const r = RARITIES[c.gear.rarity] || RARITIES[0];
    ctx.fillStyle = r.color; ctx.fillRect(x-1, y-8+bob, 3, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y-8+bob, 1, 1);
  }
}
