// ================= 渲染 =================
function ell(x, y, rx, ry){
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI*2); ctx.fill();
}
function drawWaves(t){
  const gs = 20;
  const gx0 = Math.floor(cam.x/gs), gy0 = Math.floor(cam.y/gs);
  for(let gy = gy0; gy <= gy0 + Math.ceil(viewH()/gs) + 1; gy++){
    for(let gx = gx0; gx <= gx0 + Math.ceil(viewW()/gs) + 1; gx++){
      const h = hash(gx, gy);
      if(h > 0.64) continue;
      const phase = Math.sin(t*1.55 + h*12 + gy*0.39);
      if(phase < -0.2) continue;
      const wx = gx*gs + h*gs*0.9, wy = gy*gs + ((h*9) % 1)*gs;
      const x = Math.round(wx-cam.x), y = Math.round(wy-cam.y);
      if(x < -4 || x > viewW()+4 || y < -3 || y > viewH()+3) continue;
      if(h > 0.5){
        ctx.fillStyle = 'rgba(20,84,128,0.45)';
        ctx.fillRect(x, y, 4, 1);
        continue;
      }
      ctx.fillStyle = h < 0.12 ? '#7fd4f5' : h < 0.34 ? '#4ba9dc' : '#2f88bc';
      ctx.fillRect(x, y, 3, 1);
      if(h < 0.12 && phase > 0.45){
        ctx.fillRect(x+1, y-1, 2, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x+2, y-2, 1, 1);
      }
    }
  }
}
function drawWind(t){
  if(!isWindy()) return;
  const w = windVector(), W = viewW(), H = viewH();
  ctx.strokeStyle = 'rgba(210,240,250,0.34)'; ctx.lineWidth = 1;
  for(let i=0;i<38;i++){
    const speed = 42 + hash(i*17,3)*35;
    const bx = hash(i*31,7)*W, by = hash(i*47,11)*H;
    const x = ((bx+w.x*t*speed)%W+W)%W, y = ((by+w.y*t*speed)%H+H)%H;
    const len = 5 + Math.floor(hash(i*13,19)*7);
    ctx.beginPath();ctx.moveTo(Math.round(x),Math.round(y));
    ctx.lineTo(Math.round(x-w.x*len),Math.round(y-w.y*len));ctx.stroke();
  }
}
function drawRain(t){
  const storm = weather === 'storm';
  const n = storm ? 95 : 56;
  const slant = storm ? -2 : -1;
  ctx.fillStyle = 'rgba(195,225,252,' + (storm ? 0.55 : 0.42) + ')';
  for(let i=0;i<n;i++){
    const h = hash(i*17, Math.floor(t*11));
    const h2 = hash(i*31, Math.floor(t*11)+5);
    const x = Math.round(h*viewW()), y = Math.round(h2*viewH());
    const len = storm ? 7 : 4;
    ctx.fillRect(x, y, 1, len);
    ctx.fillRect(x+slant, y+len, 1, Math.max(1, len-2));
  }
  // 雨点在水面上的小水花
  ctx.fillStyle = 'rgba(225,245,255,' + (storm ? 0.5 : 0.32) + ')';
  for(let i=0;i<16;i++){
    const h = hash(i*23, Math.floor(t*7)+3);
    const h2 = hash(i*41, Math.floor(t*7)+11);
    const x = Math.round(h*viewW()), y = Math.round(h2*viewH());
    ctx.fillRect(x, y, 2, 1);
    ctx.fillRect(x-1, y-1, 1, 1);
    ctx.fillRect(x+2, y-1, 1, 1);
  }
  if(storm){
    ctx.fillStyle = 'rgba(10,20,40,0.18)';
    ctx.fillRect(0, 0, viewW(), viewH());
  }
}
function drawLightning(){
  if(!lightningBolt || lightningBolt.life <= 0) return;
  const tx = lightningBolt.x - cam.x, ty = lightningBolt.y - cam.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(236,250,255,0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let px = tx + rnd(-28, 28), py = -3;
  ctx.moveTo(px, py);
  const segs = 7;
  for(let i=1;i<=segs;i++){
    py = ty * i / segs;
    px = tx + Math.sin(i*1.8 + lightningBolt.seed)*rnd(1, 9);
    ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tx + Math.sin(lightningBolt.seed)*6, ty*0.5);
  ctx.lineTo(tx + Math.sin(lightningBolt.seed)*6 + rnd(-12,12), ty*0.5 + rnd(8,22));
  ctx.lineTo(tx + Math.sin(lightningBolt.seed)*6 + rnd(-16,16), ty*0.5 + rnd(16,34));
  ctx.stroke();
  ctx.restore();
}
