// ================= 渲染 =================
function ell(x, y, rx, ry){
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI*2); ctx.fill();
}
function drawDaylitSea(t,light){
  const w=viewW(),h=viewH(),{sunX,dawn,dusk,direct,cloud,night}=light;
  ctx.fillStyle='#1c6ea8';
  ctx.fillRect(0,0,w,h);
  if(cloud || night){
    ctx.fillStyle='rgba(12,41,69,'+Math.min(.7,cloud*.48+night*.38)+')';
    ctx.fillRect(0,0,w,h);
  }
  // 低角度时，迎光一侧的水面出现窄而断续的反光带，不画天空或日盘。
  const warm=dawn+dusk,axis=w*(.5+.32*sunX),width=w*(light.moon?.16:.23);
  if(direct>0){
    const band=ctx.createLinearGradient(axis-width,0,axis+width,0);
    const color=light.reflection;
    band.addColorStop(0,'rgba('+color+',0)');
    band.addColorStop(.5,'rgba('+color+','+direct*(light.moon?.29:.08+.2*warm)+')');
    band.addColorStop(1,'rgba('+color+',0)');
    ctx.fillStyle=band;ctx.fillRect(0,0,w,h);
  }
  drawWaves(t,light,axis,width);
}
function drawWaves(t,light,axis,width){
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
      const glint=light.direct*Math.max(0,1-Math.abs(x-axis)/width);
      ctx.fillStyle='rgba(157,201,220,.26)';
      ctx.fillRect(x, y, 3, 1);
      if(light.direct){
        ctx.globalAlpha=light.direct;
        ctx.fillStyle=light.moon?'#a7d6ef':h<.12?'#7fd4f5':h<.34?'#4ba9dc':'#2f88bc';
        ctx.fillRect(x,y,3,1);
        ctx.globalAlpha=1;
      }
      if(glint>0 && phase>.1){
        ctx.fillStyle=light.highlight;
        ctx.globalAlpha=glint*(.45+phase*.55);
        ctx.fillRect(x-1,y,3+Math.round(5*glint),1);
        if(phase>.55)ctx.fillRect(x+Math.round(light.sunX*2),y-2,2,1);
        ctx.globalAlpha=1;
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
