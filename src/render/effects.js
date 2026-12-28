// ================= 漂浮文字 / 闪光 =================
const floaters = [];
const flashes = [];
const traces = [];
const particles = [];
function floatResources(x,y,amounts,color){
  if(Object.keys(amounts).length) floatText(x,y,'',color,amounts);
}
function floatText(x, y, text, color, amounts){
  const f = {x, y, text, amounts, color: color || '#fff', life: 2.6, maxLife: 2.6, el: null};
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
      if(f.amounts){
        f.el.classList.add('resourceFloat');
        f.el.setAttribute('aria-hidden','true');
        for(const [key,n] of Object.entries(f.amounts)){
          const chip=document.createElement('span');
          chip.innerHTML=portArt[key==='fiber'?'leaf':key];
          chip.append((n>=0?'+':'')+n);
          f.el.append(chip);
        }
      }else f.el.textContent = f.text;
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

// 一次爆炸只存一个起点。碎片按序号和寿命推算轨迹，不占用掉落/战斗的随机流。
const cannonBursts=[];
const cannonDebris={
  muzzle:['#fff1b2','#ff903e'],water:['#cbfaff','#6abcf0'],
  hull:['#d38943','#ffde91'],stone:['#b3b3ac','#efe2c3'],
  hide:['#f7ae72','#deb069'],sea:['#5bc4ce','#ccf6dd']
};
let cannonKickAngle=0;
function cannonBurst(kind,x,y,{angle=0,strong=false,lethal=false}={}){
  if(cannonBursts.length>=20)cannonBursts.shift();
  const duration=lethal ? .52 : kind==='muzzle' ? .32 : .42;
  cannonBursts.push({kind,x,y,angle,strong,lethal,age:0,duration});
}
function cannonMuzzle(a){
  // 船体近似矩形，船首比舷侧多伸出几格。只沿射线移动火光起点。
  const {L,W}=boatHullDims(state.up.hull),local=a-(boat.angle||0);
  const c=Math.cos(local),s=Math.sin(local);
  const {bow,stern,edge}=mainShipWaterline(L,W);
  const r=1/Math.max(Math.abs(c)/(c>0?bow:stern-1),Math.abs(s)/edge);
  cannonKickAngle=a;
  cannonBurst('muzzle',boat.x+Math.cos(a)*r,boat.y+Math.sin(a)*r,{angle:a});
}
function tickCannonBursts(dt){
  for(let i=cannonBursts.length-1;i>=0;i--){
    const e=cannonBursts[i];
    if((e.age+=dt)>=e.duration)cannonBursts.splice(i,1);
  }
}
function drawCannonBursts(){
  if(!cannonBursts.length)return;
  const px=tideBrush(ctx,false);
  for(const e of cannonBursts){
    const x=Math.round(e.x-cam.x),y=Math.round(e.y-cam.y);
    if(x<-40||y<-40||x>viewW()+40||y>viewH()+40)continue;
    const f=e.age/e.duration,fade=1-f,water=e.kind==='water',muzzle=e.kind==='muzzle';
    const scale=e.lethal?1.46:e.strong?1.24:1;
    ctx.save();ctx.translate(x,y);
    const [dark,light]=cannonDebris[e.kind];
    // 扁平水纹，命中则为间断冲击环。炮焰沿弹道喷出。
    if(!muzzle){
      const r=(3+Math.sqrt(f)*14)*scale;
      ctx.globalAlpha=.82*fade;
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        px(water?light:'#ffdc96',Math.cos(a)*r,Math.sin(a)*r*(water ? .38 : .83),2,1);
        if(water&&f>.25)px(dark,Math.cos(a)*r*.64,Math.sin(a)*r*.22,2);
      }
    }
    if(!water){
      ctx.globalAlpha=.54*fade;
      for(let i=0;i<4;i++){
        const a=muzzle?e.angle+(i-1.5)*.43:i*1.85;
        const sx=Math.cos(a)*(4+9*f),sy=Math.sin(a)*(4+7*f)-7*f;
        const w=2+Math.floor(f*3);
        const smoke=i%2?'#646572':'#cbc3b0';
        px(smoke,sx-w,sy-w+1,w*2,w*2-2);
        px(smoke,sx-w+1,sy-w,w*2-2,w*2);
        px('#f3dfbf',sx-w+1,sy-w,w,1);
      }
    }
    ctx.globalAlpha=Math.min(1,fade*1.8);
    const n=e.lethal?18:e.strong?14:muzzle?8:11;
    for(let i=0;i<n;i++){
      const a=muzzle?e.angle+(i%5-2)*.26:water?-2.8+i*.24:i*2.4;
      const d=(4+i%3+Math.sqrt(f)*(8+i%5*2))*scale;
      const dx=Math.cos(a)*d,dy=Math.sin(a)*d+f*f*(water?14:7);
      if(i%3===1){
        if(e.kind==='hull')px('#b27041',dx,dy,4,1);
        if(e.kind==='stone')px('#837772',dx,dy,3,3);
        if(e.kind==='sea')px('#96f1eb',dx,dy-4,1,5);
        if(e.kind==='hide')px('#d96d44',dx,dy+2,2,2);
      }
      px(i%2?light:dark,dx,dy,i%3?2:1,water?3:2);
      if(!water&&i%3===0)px('#ff963f',dx*.8,dy*.8,2);
    }
    if(f<.38){
      const size=Math.ceil((1-f/.38)*4*scale);
      if(muzzle){
        // 沿弹道逐格收窄，斜射也保持像素边缘。
        const dx=Math.cos(e.angle),dy=Math.sin(e.angle);
        for(let i=size*3;i>=0;i--){
          const w=1+Math.floor((size*3-i)/4);
          px('#f87d2c',dx*i-w,dy*i-w,w*2,w*2);
        }
        for(const side of [-1,1]){
          px('#ffa336',size*(dx-dy*side)-1,size*(dy+dx*side)-1,3,3);
        }
        for(let i=size*2;i>=0;i--)px(i>size?'#ffd561':'#fff9db',dx*i-1,dy*i-1,3,3);
      }else{
        const rim=water?'#94deff':'#f87d2c',core=water?'#e2feff':'#ffd561';
        px(rim,-size-2,-1,size*2+4,3);
        px(rim,-1,-size-2,3,size+2+(water?1:size));
        px(core,-size,-2,size*2,4);
        px(core,-2,-size,4,water?size:size*2);
        px('#fff9db',-1,-2,2,4);
        px('#fff9db',-2,-1,4,2);
      }
    }
    ctx.restore();
  }
}
