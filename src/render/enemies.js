// 以原图像素画成长部件，缓存每种船的四档外观和受击剪影。
const pirateShipSprites = new Map();
function pirateShipSprite(id, growth){
  const level = growth > .75 ? 3 : growth > .5 ? 2 : growth > .25 ? 1 : 0;
  const key = id + level;
  if(pirateShipSprites.has(key)) return pirateShipSprites.get(key);
  const large = id === 'galleon', img = large ? pirateGalleonImage : pirateSloopImage;
  if(!img.naturalWidth) return;
  const hullY = large ? 77 : 50, waterY = large ? 92 : 58;
  const ship = document.createElement('canvas');
  ship.width = img.naturalWidth;
  ship.height = img.naturalHeight;
  const c = ship.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(img,0,0);
  if(id === 'brig'){
    // 战船沿用单桅船，增加艉旗、铜护舷和炮口包边。
    c.fillStyle='#1b1520'; c.fillRect(13,24,3,14); c.fillRect(3,24,12,7);
    c.fillStyle='#ce9428'; c.fillRect(4,25,10,5); c.fillRect(12,45,50,2);
    c.fillStyle='#a82c30'; c.fillRect(4,26,7,3);
    c.fillStyle='#f4c84a';
    for(const x of [24,36,48]) c.fillRect(x-1,48,7,2);
  }
  if(level >= 1){
    const x = large ? 62 : 39;
    c.fillStyle='#7a1e24'; c.fillRect(x-16,6,16,7);
    c.fillStyle='#d44a44'; c.fillRect(x-16,6,16,3);
    c.fillStyle='#f4c84a'; c.fillRect(x-5,6,3,7);
  }
  if(level >= 2){
    const y = large ? 82 : 53, step = large ? 15 : 10;
    for(let i=-2; i<=2; i++){
      const x = ship.width/2 + i*step - Math.floor(step/2);
      c.fillStyle='#4c5262'; c.fillRect(x,y,step-1,large?6:4);
      c.fillStyle='#a6b0c2'; c.fillRect(x,y,step-1,2);
    }
  }
  if(level >= 3){
    const x = large ? 84 : 55, y = large ? 4 : 6;
    c.fillStyle='#a82c30'; c.fillRect(x,y,12,5); c.fillRect(x+8,y+4,8,3);
    c.fillStyle='#f4c84a'; c.fillRect(x,y,3,5);
    c.fillStyle='#a6b0c2'; c.fillRect(ship.width-14,hullY-7,4,8);
  }
  const flash = document.createElement('canvas');
  flash.width = ship.width;
  flash.height = ship.height;
  const f = flash.getContext('2d');
  f.drawImage(ship,0,0);
  f.globalCompositeOperation='source-in';
  f.fillStyle='#fff'; f.fillRect(0,0,ship.width,ship.height);
  const sprite = {ship,flash,hullY,waterY};
  pirateShipSprites.set(key,sprite);
  return sprite;
}
function drawPirate(p, t){
  const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y + Math.sin(t*2 + p.seed)*0.6);
  const k = p.kind || PIRATE_KINDS[0];
  const size = p.size || k.size || 1, growth = p.growth || 0;
  const sprite = pirateShipSprite(k.id,growth);
  if(!sprite) return;
  const {ship,flash,hullY,waterY} = sprite;
  const scale = 32*size / ship.width, angle = p.angle || 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x,y);
  // 船身中心即命中点。向西时翻转船的局部纵轴，转过半圈后帆仍朝上。
  ctx.rotate(angle);
  ctx.scale(scale,Math.cos(angle)<0 ? -scale : scale);
  ctx.translate(-ship.width/2,-hullY);
  ctx.fillStyle = 'rgba(6,30,53,.3)';
  ell(ship.width/2,waterY+4,ship.width*.46,ship.width*.11);
  ctx.drawImage(ship,0,0);
  if(p.flashT > 0){
    ctx.globalAlpha = Math.min(.65,p.flashT*3);
    ctx.drawImage(flash,0,0);
    ctx.globalAlpha = 1;
  }
  if(Math.sin(t*3 + p.seed) > .2){
    ctx.fillStyle = 'rgba(200,235,255,.8)';
    ctx.fillRect(2,waterY,6,3);
    ctx.fillRect(ship.width-9,waterY-2,6,3);
  }
  ctx.restore();
  // 按桅顶回转半径留出血条和护甲条位置，转向时标签不跳动。
  const barY = Math.round(y - 21*size - (p.maxArmor ? 9 : 5));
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
