function drawPatch(p, t){
  const px = Math.round(p.x - cam.x), py = Math.round(p.y - cam.y);
  if(px < -4 || px > viewW()+4 || py < -4 || py > viewH()+4) return;
  const seed = p.seed || 0;
  if(p.kind === 0){ // 小草
    ctx.fillStyle = seed > 6 ? '#83d377' : '#5cb65b';
    ctx.fillRect(px, py, 2, 1);
    if(seed > 6) ctx.fillRect(px+1, py-1, 1, 1);
  } else if(p.kind === 1){ // 花
    ctx.fillStyle = '#357d3a'; ctx.fillRect(px, py, 1, 2);
    ctx.fillStyle = ['#fff3c8','#ffd35a','#ff9aa8'][Math.floor(seed) % 3];
    ctx.fillRect(px-1, py-1, 2, 1);
    ctx.fillStyle = '#fffbe8'; ctx.fillRect(px, py-1, 1, 1);
  } else if(p.kind === 2){ // 泥土/沙砾
    ctx.fillStyle = seed > 5 ? '#a98d55' : '#b99e65';
    ctx.fillRect(px, py, 2, 1);
    ctx.fillStyle = '#8c7344'; ctx.fillRect(px+1, py+1, 1, 1);
  } else if(p.kind === 3){ // 贝壳/小石
    ctx.fillStyle = '#fff1d6'; ctx.fillRect(px, py, 2, 1);
    ctx.fillStyle = '#d6b88a'; ctx.fillRect(px+1, py+1, 1, 1);
  } else if(p.kind === 4){ // 草丛
    ctx.fillStyle = '#2f7d3c'; ctx.fillRect(px-1, py-1, 3, 2);
    ctx.fillStyle = '#3f9647'; ctx.fillRect(px-1, py-1, 3, 1);
    ctx.fillStyle = '#69c267'; ctx.fillRect(px, py-2, 1, 1);
  } else { // 高草
    ctx.fillStyle = '#52ad55';
    ctx.fillRect(px, py, 1, 3); ctx.fillRect(px+2, py-1, 1, 4); ctx.fillRect(px+4, py, 1, 3);
    ctx.fillStyle = '#7bd86d'; ctx.fillRect(px+1, py-1, 1, 2); ctx.fillRect(px+3, py-2, 1, 1);
  }
}
function drawTree(tr, ox, oy, t){
  const tx = Math.round(ox + tr.dx - cam.x), ty = Math.round(oy + tr.dy - cam.y);
  if(tx < -10 || tx > viewW()+10 || ty < -12 || ty > viewH()+10) return;
  const sc = tr.s || 1;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ell(tx, ty+3, 4*sc, 2*sc);
  if(tr.kind === 0){ // 椰子树
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(tx, ty-3, 2, 6);
    ctx.fillStyle = '#8a6238'; ctx.fillRect(tx, ty-3, 1, 4);
    ctx.fillStyle = '#2e8b3d'; ctx.fillRect(tx-6, ty-5, 5, 2); ctx.fillRect(tx+2, ty-5, 5, 2);
    ctx.fillStyle = '#4ebf5b'; ctx.fillRect(tx-5, ty-7, 4, 2); ctx.fillRect(tx+2, ty-7, 4, 2);
    ctx.fillRect(tx-2, ty-8, 5, 2);
    ctx.fillStyle = '#7bd86d'; ctx.fillRect(tx-4, ty-7, 2, 1); ctx.fillRect(tx+3, ty-7, 2, 1);
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(tx-1, ty-5, 1, 1); ctx.fillRect(tx+2, ty-6, 1, 1);
  } else if(tr.kind === 1){ // 松树
    ctx.fillStyle = '#5a3c22'; ctx.fillRect(tx, ty-2, 2, 5);
    ctx.fillStyle = '#1f6d3a'; ctx.fillRect(tx-3, ty-4, 7, 3);
    ctx.fillStyle = '#2e8b3d'; ctx.fillRect(tx-2, ty-6, 5, 3);
    ctx.fillStyle = '#3da34b'; ctx.fillRect(tx-1, ty-8, 3, 2);
    ctx.fillStyle = '#6bd36f'; ctx.fillRect(tx, ty-9, 1, 2);
    ctx.fillStyle = '#5a8a4a'; ctx.fillRect(tx-3, ty-2, 2, 1);
  } else { // 阔叶树
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(tx, ty-2, 2, 6);
    ctx.fillStyle = '#245f2d'; ctx.fillRect(tx-4, ty-6, 8, 5);
    ctx.fillStyle = '#2e8b3d'; ctx.fillRect(tx-3, ty-8, 6, 4);
    ctx.fillStyle = '#52b85a'; ctx.fillRect(tx-2, ty-7, 4, 3);
    ctx.fillStyle = '#7bd86d'; ctx.fillRect(tx-1, ty-8, 2, 2);
    ctx.fillStyle = '#3f8a40'; ctx.fillRect(tx-5, ty-4, 2, 2); ctx.fillRect(tx+3, ty-4, 2, 1);
  }
}
function drawResourceNode(n, t){
  const px = Math.round(n.x - cam.x), py = Math.round(n.y - cam.y);
  if(px < -10 || px > viewW()+10 || py < -10 || py > viewH()+10) return;
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ell(px, py+3, 7, 2);
  if(n.kind === 'wood'){
    drawTree({dx: 0, dy: 0, kind: (Math.floor(n.phase || 0) % 2 === 0 ? 2 : 1), s: (n.s || 1) * 1.12}, n.x, n.y, t);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(px + 3, py - 10, 1, 1);
  } else if(n.kind === 'stone'){
    ctx.fillStyle = '#646870'; ctx.fillRect(px-6, py-2, 5, 4); ctx.fillRect(px+1, py-3, 5, 5);
    ctx.fillStyle = '#9a9ea6'; ctx.fillRect(px-5, py-2, 3, 2); ctx.fillRect(px+2, py-3, 3, 2);
    ctx.fillStyle = '#c2c6cc'; ctx.fillRect(px-4, py-2, 1, 1); ctx.fillRect(px+3, py-3, 1, 1);
    ctx.fillStyle = '#4a4e56'; ctx.fillRect(px-6, py+1, 5, 1); ctx.fillRect(px+1, py+1, 5, 1);
  } else if(n.kind === 'fiber'){
    for(let i=0;i<4;i++){
      const sx = px - 5 + i*3, h = 6 + (i%2);
      ctx.fillStyle = i%2 ? '#4fae52' : '#3d9548';
      ctx.fillRect(sx, py-h+1, 1, h);
      ctx.fillStyle = '#d8e8a0'; ctx.fillRect(sx, py-h, 2, 2);
      ctx.fillStyle = '#7bd86d'; ctx.fillRect(sx+1, py-h+3, 1, 1);
    }
  } else if(n.kind === 'food'){
    ctx.fillStyle = '#1f5f2a'; ctx.fillRect(px-5, py-3, 10, 5);
    ctx.fillStyle = '#2e8b3d'; ctx.fillRect(px-4, py-5, 8, 4);
    ctx.fillStyle = '#52b85a'; ctx.fillRect(px-3, py-6, 6, 2);
    ctx.fillStyle = '#e05a4a'; ctx.fillRect(px-4, py-3, 2, 2); ctx.fillRect(px+1, py-4, 2, 2); ctx.fillRect(px+3, py-1, 2, 2);
    ctx.fillStyle = '#ffd0b0'; ctx.fillRect(px-4, py-3, 1, 1); ctx.fillRect(px+1, py-4, 1, 1);
  } else { // water
    ctx.fillStyle = '#6f5b3a'; ell(px, py+1, 8, 4);
    ctx.fillStyle = '#3a9fd0'; ell(px, py, 6, 3);
    ctx.fillStyle = '#7fd4f5'; ctx.fillRect(px-3, py-1, 3, 1);
    if(Math.sin(t*3 + n.phase) > 0) ctx.fillRect(px+2, py, 2, 1);
    ctx.fillStyle = '#4fae52'; ctx.fillRect(px-6, py-1, 1, 3); ctx.fillRect(px+5, py-1, 1, 2);
  }
  if(Math.sin(t*2.4 + n.phase) > 0.86){
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(px + (n.kind === 'wood' ? -2 : 4), py - 8, 1, 1);
  }
}
function drawGearSprite(px, py, g, t){
  const r = RARITIES[g.rarity];
  const bob = Math.round(Math.sin(t*3 + px*0.13) * 1);
  if(r.glow){
    ctx.save();
    ctx.globalAlpha = 0.14 + 0.06*Math.sin(t*4 + px*0.2);
    ctx.fillStyle = r.color; ell(px, py + bob, 9, 9);
    ctx.globalAlpha = 0.28;
    ell(px, py + bob, 5, 5);
    ctx.restore();
  }
  if(g.type === 'sword'){
    ctx.fillStyle = r.color; ctx.fillRect(px-1, py-8+bob, 3, 7);
    ctx.fillStyle = '#f4fbff'; ctx.fillRect(px, py-8+bob, 1, 6);
    ctx.fillStyle = '#d8b45a'; ctx.fillRect(px-3, py-1+bob, 7, 1);
    ctx.fillStyle = '#6a4320'; ctx.fillRect(px, py+bob, 1, 2);
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(px-1, py+2+bob, 3, 1);
  } else if(g.type === 'watergun'){
    ctx.save();ctx.translate(px-6,py-2+bob);paintWatergun(ctx,false);ctx.restore();
  } else if(g.type === 'musket'){
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(px-7, py-2+bob, 8, 3);
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(px-6, py-2+bob, 5, 1);
    ctx.fillStyle = '#2f333b'; ctx.fillRect(px, py-4+bob, 8, 2);
    ctx.fillStyle = '#aab0b8'; ctx.fillRect(px+1, py-4+bob, 6, 1);
    ctx.fillStyle = '#d8b45a'; ctx.fillRect(px-2, py-1+bob, 2, 1);
  } else {
    ctx.fillStyle = r.color; ctx.fillRect(px-4, py-6+bob, 8, 5);
    ctx.fillRect(px-3, py-1+bob, 6, 2); ctx.fillRect(px-2, py+1+bob, 4, 1);
    ctx.fillStyle = '#dbe8f4'; ctx.fillRect(px-2, py-5+bob, 4, 2);
    ctx.fillStyle = '#2a3a5a'; ctx.fillRect(px-1, py-2+bob, 2, 2);
    ctx.fillStyle = '#d8b45a'; ctx.fillRect(px-4, py-6+bob, 8, 1);
  }
  if(r.glow >= 2){
    ctx.fillStyle = '#fff6c8';
    const ph = Math.floor(t*7 + px);
    ctx.fillRect(px - 7 + (ph % 4), py - 7 + bob + (ph % 3), 1, 1);
    ctx.fillRect(px + 5 - (ph % 3), py - 4 + bob, 1, 1);
  }
}
