// ================= 漂浮文字 / 闪光 =================
const floaters = [];
const flashes = [];
const traces = [];
const particles = [];
function floatText(x, y, text, color){
  const f = {x, y, text, color: color || '#fff', life: 2.6, maxLife: 2.6, el: null};
  floaters.push(f);
  if(floaters.length > 10){
    const old = floaters.shift();
    if(old && old.el) old.el.remove();
  }
}
// 把 canvas 小字同步为 DOM 浮字（世界坐标 → 屏幕）
function syncFloaters(){
  const layer = document.getElementById('floatLayer');
  if(!layer || !document.createElement) return;
  const scale = layer.clientWidth / VW;
  for(const f of floaters){
    if(!f.el){
      f.el = document.createElement('div');
      f.el.className = 'floatTxt';
      f.el.style.color = f.color;
      f.el.textContent = f.text;
      layer.appendChild(f.el);
    }
    const sx = (f.x - cam.x) * viewScale * scale;
    const sy = (f.y - cam.y) * viewScale * scale;
    const prog = 1 - f.life / f.maxLife;
    f.el.style.left = sx.toFixed(1) + 'px';
    f.el.style.top = (sy - prog*30).toFixed(1) + 'px';
    f.el.style.opacity = Math.min(1, f.life / (f.maxLife*0.35)).toFixed(2);
  }
}
function sparkBurst(x, y, color, n){
  n = n || 12;
  for(let i=0;i<n;i++){
    const a = rnd(0, Math.PI*2), sp = rnd(10, 42);
    particles.push({x:x, y:y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp,
      life:rnd(0.35, 0.9), maxLife:1, color:color || '#ffd94a', size:ri(1,2)});
  }
}
// 建造/升级合成动画（绿金粒子爆发 + 上升音阶）
function buildBurst(x, y){
  sparkBurst(x, y, '#6fce62', 16);
  sparkBurst(x, y, '#ffd94a', 8);
  SFX.play('buildup');
}

