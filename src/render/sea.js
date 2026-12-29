// ================= 渲染 =================
function ell(x, y, rx, ry){
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI*2); ctx.fill();
}
// 离岸由内向外降低浅水覆盖率，透出底下同一片海与反光。
function seaWaterColor(layer,light){
  if(layer===0)return '#1c6ea8';
  const diffuse=light.cloud+light.night*.65;
  if(layer===1)return 'rgba(91,205,192,'+(.65-.24*diffuse)+')';
  if(layer===2)return 'rgba(57,177,189,'+(.48-.16*diffuse)+')';
  return 'rgba(191,245,236,'+(.74-.29*diffuse)+')';
}
function drawSeaPatches(t){
  // 世界格仅用来播种。跨格的阶梯色块随相同水流缓移。
  const x0=Math.floor(cam.x/96)-1,y0=Math.floor(cam.y/54)-1;
  for(let j=y0;j<=y0+Math.ceil(viewH()/54)+2;j++)
    for(let i=x0;i<=x0+Math.ceil(viewW()/96)+2;i++){
      const h=hash(i+37,j-13),phase=h*26+t*.16;
      const x=Math.round(i*96+h*85+9*Math.sin(phase)-cam.x);
      const y=Math.round(j*54+hash(i,j)*48+4*Math.cos(phase)-cam.y);
      ctx.fillStyle=h<.45?'rgba(5,51,96,.085)':'rgba(77,180,198,.065)';
      for(let k=-4;k<=4;k++){
        const span=Math.round((56-2.7*k*k)*(.7+.6*h));
        ctx.fillRect(x-span+Math.round(k*5+6*Math.sin(phase+k)),y+k*4,span*2,4);
      }
    }
}
function drawDaylitSea(t,light){
  const w=viewW(),h=viewH(),{sunX,dawn,dusk,direct,cloud,night}=light;
  ctx.fillStyle=seaWaterColor(0,light);
  ctx.fillRect(0,0,w,h);
  drawSeaPatches(t);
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
  updateRainImpacts(t);
  if(cloud)drawRainRipples(t,light);
}
function drawWaves(t,light,axis,width){
  const gs = 20;
  const gx0 = Math.floor(cam.x/gs)-1, gy0 = Math.floor(cam.y/gs)-1;
  for(let gy = gy0; gy <= gy0 + Math.ceil(viewH()/gs) + 1; gy++){
    for(let gx = gx0; gx <= gx0 + Math.ceil(viewW()/gs) + 1; gx++){
      const h = hash(gx, gy);
      if(h > 0.64) continue;
      const phase = Math.sin(t*1.55 + h*12 + gy*0.39);
      if(phase < -.35) continue;
      const wx = gx*gs + h*gs*0.9, wy = gy*gs + ((h*9) % 1)*gs;
      const x = Math.round(wx-cam.x+phase*1.6), y = Math.round(wy-cam.y);
      if(x < -12 || x > viewW()+12 || y < -3 || y > viewH()+3) continue;
      const fade=Math.min(1,(phase+.35)*1.6);
      ctx.globalAlpha=fade;
      if(h > 0.5){
        ctx.fillStyle = 'rgba(20,84,128,0.45)';
        ctx.fillRect(x, y, 4, 1);
        ctx.globalAlpha=1;continue;
      }
      const glint=light.direct*Math.max(0,1-Math.abs(x-axis)/width);
      ctx.fillStyle='rgba(157,201,220,.26)';
      ctx.fillRect(x, y, 3, 1);
      if(h<.28){
        ctx.fillRect(x-4,y+1,4,1);ctx.fillRect(x+3,y-1,2+Math.round(10*h),1);
        if(phase>.6)ctx.fillRect(x+5,y+2,2,1);
      }
      ctx.globalAlpha=1;
      if(light.direct){
        ctx.globalAlpha=light.direct*fade;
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
      if(light.cloud && phase>.34){
        ctx.fillStyle='#c4edff';
        ctx.globalAlpha=light.cloud*(phase-.34)*(.38+.94*(light.flash||0));
        ctx.fillRect(x-2,y,5,1);ctx.fillRect(x+3,y+1,2,1);
        ctx.globalAlpha=1;
      }
    }
  }
}
// 海豚只存在于海面绘制层。独立随机流不会消耗遭遇、天气或战斗的随机数。
const dolphinRandom=seededRandom(Date.now()>>>0);
const dolphins=[];
let dolphinWait=20+30*dolphinRandom();
const DOLPHIN_AIR=1.08, DOLPHIN_LIFE=DOLPHIN_AIR+.52;
function dolphinLaneClear(x,y){
  // 包含整个抛物线、尾鳍和落水水花。内湖和海湾中的陆格都不算外海。
  if(x<50||x>WORLD_W-50||y<40||y>WORLD_H-12)return false;
  const near=p=>p && Math.abs(p.x-x)<72 && p.y>y-60 && p.y<y+38;
  if(near(boat)||ships.some(near)||pirates.some(near))return false;
  for(const o of landmasses){
    if(near(o.jetty?.edge)||near(o.dockPos))return false;
    if(Math.hypot(x-o.x,y-o.y)>o.R+66)continue;
    if(!o.shape)return false;
    const step=o.islandScale*.9;
    for(let j=y-40;j<=y+12;j+=step)for(let i=x-50;i<=x+50;i+=step){
      const k=islandPixel(o,i,j);
      if(k>=0&&!o.shape.sea[k])return false;
    }
  }
  return true;
}
function dolphinSpot(random){
  const focus=camFocus(),w=viewW(),h=viewH();
  const left=Math.max(cam.x+51,focus.x-205),right=Math.min(cam.x+w-51,focus.x+205);
  const top=Math.max(cam.y+41,focus.y-116),bottom=Math.min(cam.y+h-13,focus.y+132);
  if(left>=right||top>=bottom)return null;
  const r=ctx.canvas.getBoundingClientRect();
  const visible=(x,y)=>document.elementFromPoint(r.left+(x-cam.x)*r.width/w,r.top+(y-cam.y)*r.height/h)===ctx.canvas;
  for(let i=0;i<64;i++){
    const x=Math.round(left+random()*(right-left)),y=Math.round(top+random()*(bottom-top));
    if(dolphins.some(d=>Math.abs(d.x-x)<90&&Math.abs(d.y-y)<46))continue;
    if(!visible(x,y-24)||!visible(x-32,y)||!visible(x+32,y)||!dolphinLaneClear(x,y))continue;
    return {x,y};
  }
  return null;
}
function updateDolphins(dt,random=dolphinRandom){
  for(let i=dolphins.length-1;i>=0;i--){
    const d=dolphins[i];
    d.age+=dt;
    if(d.age>=DOLPHIN_LIFE)dolphins.splice(i,1);
  }
  dolphinWait=Math.max(0,dolphinWait-dt);
  if(dolphinWait||dolphins.length||!story.seen||observation||$('bigMap').open)return;
  const count=random()<.35?2:1,dir=random()<.5?1:-1;
  for(let i=0;i<count;i++){
    const spot=dolphinSpot(random);
    if(!spot)break;
    dolphins.push({...spot,dir,age:-i*.28});
  }
  dolphinWait=dolphins.length?20+30*random():4;
}
// 透明像素母版。按速度方向生成九个姿态，尾柄在起跳和入水时反向摆动。
const dolphinFrames=(()=>{
  const rows=[
    '..........kkk',
    '...........kbkk',
    '...........kbbbk',
    '.........kkkbbbhkkkk',
    '.......kkbbbhhhhhhhbkk',
    'kk....kbbhhhhsssssssbk',
    '.kk..kbhhsssssssssksskkk',
    '..kksbhssssssssssskhssshkkk',
    '...kbssssswwwwwwwwwwwwwwkk',
    '..kkbwwwwwwbbbswwwwwkkkk',
    '.kk.kkk.kkkksbbkkk',
    'kk..........ksbk',
    '.............kbk',
    '..............kk'
  ];
  const palette={k:'#092e49',b:'#285e87',s:'#569ac2',h:'#9be1f2',w:'#def6ed'};
  return Array.from({length:9},(_,i)=>{
    const frame=document.createElement('canvas');
    frame.width=frame.height=32;
    const c=frame.getContext('2d'),u=i/8;
    const angle=Math.atan2((2*u-1)*98,64),cs=Math.cos(angle),sn=Math.sin(angle);
    for(let y=-16;y<16;y++)for(let x=-16;x<16;x++){
      const a=Math.round(x*cs+y*sn)+13;
      const flex=Math.max(0,8-a)*.42*Math.cos(u*Math.PI*2);
      const b=Math.round(y*cs-x*sn-flex)+7;
      const color=palette[rows[b]?.[a]];
      if(color){c.fillStyle=color;c.fillRect(x+16,y+16,1,1)}
    }
    return frame;
  });
})();
function dolphinSplash(x,age){
  const p=age/.52;
  if(p<0||p>=1)return;
  ctx.save();ctx.translate(x,0);
  ctx.globalAlpha=(1-p)*.86;ctx.fillStyle='#b7f6fa';
  const r=Math.round(5+10*p);
  for(const side of [-1,1]){
    ctx.fillRect(side*r-2,0,5,1);ctx.fillRect(side*(r-3)-2,1,4,1);
    ctx.fillRect(side*(r-5)-2,-1,5,1);
    for(let i=0;i<4;i++){
      const a=Math.min(1,p*(1.4+i*.22));
      ctx.fillRect(Math.round(side*(1+a*(6+i*2))),Math.round(-a*(1-a)*(39-i*8)),2,2);
    }
  }
  ctx.fillStyle='#fff';ctx.fillRect(-4,2,8,1);ctx.restore();
}
function drawDolphins(){
  for(const d of dolphins){
    if(d.age<0)continue;
    const u=Math.min(1,d.age/DOLPHIN_AIR),x=Math.round(64*u-32);
    const y=Math.round(11-140*u*(1-u));
    ctx.save();ctx.translate(Math.round(d.x-cam.x),Math.round(d.y-cam.y));
    ctx.scale(d.dir,1);
    if(u<1){
      ctx.fillStyle='rgba(5,43,74,.35)';ell(x,2,9,2);
      const frame=dolphinFrames[Math.round(8*u)],h=Math.min(32,16-y);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(frame,0,0,32,h,x-16,y-16,32,h);
    }
    dolphinSplash(-30,d.age);
    dolphinSplash(30,d.age-DOLPHIN_AIR+.09);
    ctx.restore();
  }
}
function drawWindCurrents(t){
  if(!isWindy())return;
  const w=windVector(),W=viewW()+16,H=viewH()+16;
  ctx.save();
  ctx.strokeStyle='#c3f4ff';ctx.lineWidth=1;
  for(let i=0;i<44;i++){
    const drift=t*(6+hash(i,71)*6);
    const x=((hash(i,73)*W+w.x*drift-cam.x)%W+W)%W-8;
    const y=((hash(i,79)*H+w.y*drift-cam.y)%H+H)%H-8;
    ctx.globalAlpha=.19+.08*Math.sin(t*2+i);
    ctx.beginPath();
    ctx.moveTo(x-4*w.y,y+4*w.x);
    ctx.quadraticCurveTo(x+4*w.x,y+4*w.y,x+4*w.y,y-4*w.x);
    ctx.stroke();
  }
  ctx.restore();
}
function drawWind(t){
  drawWindCurrents(t);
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
// 仅在落点产生时检查附近的外海掩膜，给整个水花和岸边泡沫留出余量。
const rainImpacts=[],rainRandom=seededRandom(Date.now()>>>0);
const RAIN_LIMIT=88;
let rainLastTime=null,rainBudget=0;
function rainOpenWater(x,y,nearby){
  if(x<10||y<10||x>WORLD_W-10||y>WORLD_H-10)return false;
  const near=(p,r)=>p&&Math.abs(x-p.x)<r&&Math.abs(y-p.y)<r;
  for(const o of nearby){
    if(near(o.jetty?.edge,36)||near(o.jetty?.raw,30)||near(o.dockPos,42))return false;
    if(!near(o,o.R+32))continue;
    if(!o.shape||o.buildings.some(b=>near(b.pos,40))||
       near(o.smithyPos,36)||near(o.armoryPos,36))return false;
    const s=o.islandScale,pad=10+6*s;
    for(let j=y-pad;j<=y+pad;j+=s)for(let i=x-pad;i<=x+pad;i+=s){
      const k=islandPixel(o,i,j);
      if(k>=0&&!o.shape.sea[k])return false;
    }
  }
  return true;
}
function updateRainImpacts(t,random=rainRandom){
  if(!overcastWeather()){
    rainImpacts.length=0;rainBudget=0;rainLastTime=null;
    return;
  }
  const w=viewW(),h=viewH(),storm=weather==='storm'||bossStormT>0;
  const limit=mobileMode?64:RAIN_LIMIT;
  const first=rainLastTime===null||t<rainLastTime||t-rainLastTime>1;
  const dt=first?0:t-rainLastTime;
  rainLastTime=t;
  if(first){rainImpacts.length=0;rainBudget=0}
  let kept=0;
  for(const d of rainImpacts){
    d.age+=dt;
    if(d.age<d.life&&d.x>=cam.x&&d.x<cam.x+w&&d.y>=cam.y&&d.y<cam.y+h&&kept<limit)
      rainImpacts[kept++]=d;
  }
  rainImpacts.length=kept;
  // 首帧错开相位，后续按时间分配尝试次数。陆地占比大时自然减少，绝不重试找海。
  rainBudget+=(storm?1:.6)*limit*(first?1:dt/.48);
  const attempts=Math.floor(rainBudget);
  rainBudget-=attempts;
  if(!attempts||kept===limit)return;
  const nearby=landmasses.filter(o=>Math.abs(o.x-cam.x-w/2)<w/2+o.R+90&&
    Math.abs(o.y-cam.y-h/2)<h/2+o.R+90);
  for(let i=0;i<attempts&&rainImpacts.length<limit;i++){
    const x=cam.x+random()*w,y=cam.y+random()*h;
    if(!rainOpenWater(x,y,nearby))continue;
    const life=.4+random()*.16;
    rainImpacts.push({x,y,life,age:first?random()*life:0,size:(storm?6:4)+random()*2});
  }
  if(rainImpacts.length>kept)SFX.rainImpact?.(storm);
}
// 水珠短暂抛起、落回，断开的椭圆水纹继续向外扩散。
function drawRainRipples(t,{cloud,flash=0}){
  ctx.save();ctx.fillStyle='#c4efff';
  for(const d of rainImpacts){
    const x=Math.round(d.x-cam.x),y=Math.round(d.y-cam.y),p=d.age/d.life;
    const r=Math.round(1+d.size*p),h=Math.ceil(r*.36);
    ctx.globalAlpha=cloud*(.78+.22*flash)*(1-p);
    ctx.fillRect(x-r,y,2,1);ctx.fillRect(x+r-1,y,2,1);
    ctx.fillRect(x-(r>>1),y-h,r,1);ctx.fillRect(x-(r>>1),y+h,r,1);
    if(p<.4){
      const u=p/.4,lift=Math.round(3*d.size*u*(1-u));
      ctx.fillRect(x-r,y-lift,1,1);ctx.fillRect(x+r,y-Math.round(.65*lift),1,1);
      if(p<.2)ctx.fillRect(x,y-lift,1,lift);
    }
  }
  ctx.restore();
}
function drawRain(t,{cloud,flash}){
  const w=viewW()+16,h=viewH()+16;
  const breeze=windVector()?.x;
  const wind=breeze || -.24-.09*Math.sin(t*.83);
  const drift=breeze?t*breeze:-.24*t+.09/.83*Math.cos(t*.83);
  ctx.save();ctx.fillStyle='#d4eeff';
  for(let i=0;i<96;i++){
    const near=i<43,speed=(near?208:112)*(1+.25*cloud)+hash(i,3)*48;
    const v=t*speed,dx=speed*drift;
    const x=Math.round(((hash(i,11)*w+dx)%w+w)%w)-8;
    const y=Math.round((hash(i,53)*h+v)%h)-8;
    const steps=near?3:2,len=near?3:2;
    ctx.globalAlpha=cloud*((near?.55:.26)+flash*.22);
    for(let j=0;j<steps;j++)ctx.fillRect(x+Math.round(wind*j*len),y+j*len,1,len);
  }
  ctx.restore();
}
function drawWetHull(t,{cloud,flash}){
  const x=Math.round(boat.x-cam.x),y=Math.round(boat.y-cam.y);
  const bow=Math.cos(boat.angle)>=0?1:-1;
  ctx.save();ctx.translate(x,y);ctx.scale(bow,1);
  ctx.fillStyle='#cff6ff';ctx.globalAlpha=cloud*(.48+.12*Math.sin(t*4)+flash*.4);
  ctx.fillRect(2,2,7,1);ctx.fillRect(9,1,4,1);
  ctx.fillRect(7,6,6,1);ctx.fillRect(12,5,2,1);
  ctx.restore();
}
function drawStormFlash(strength){
  const w=viewW(),h=viewH(),x=lightningBolt?lightningBolt.x-cam.x:w/2;
  const y=lightningBolt?lightningBolt.y-cam.y:h/2;
  const glow=ctx.createRadialGradient(x,y,0,x,y,w*.66);
  glow.addColorStop(0,'rgba(225,248,255,.52)');
  glow.addColorStop(.35,'rgba(170,215,255,.29)');
  glow.addColorStop(1,'rgba(110,160,221,.09)');
  ctx.save();ctx.globalAlpha=strength;ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);ctx.restore();
}
function drawLightning(){
  if(!lightningBolt || lightningBolt.life <= 0) return;
  const tx = lightningBolt.x - cam.x, ty = lightningBolt.y - cam.y;
  ctx.save();
  ctx.globalAlpha=Math.min(1,lightningBolt.life*7);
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

// 高空飞行使用屏幕逻辑坐标。独立时钟和随机流，不随海图缩放或镜头平移。
const seagullRandom=seededRandom((Date.now()^0x37ab)>>>0);
const seagulls=[];
let seagullWait=9+seagullRandom()*14;
function updateSeagulls(dt,random=seagullRandom){
  if(overcastWeather()){
    seagulls.length=0;
    seagullWait=Math.max(5,seagullWait);
    return;
  }
  for(let i=seagulls.length-1;i>=0;i--){
    const bird=seagulls[i];
    bird.age+=dt;
    if(bird.age>=bird.duration)seagulls.splice(i,1);
  }
  seagullWait=Math.max(0,seagullWait-dt);
  if(seagullWait||seagulls.length||!story.seen||observation||$('bigMap').open)return;
  const dir=random()<.5?1:-1,count=1+Math.floor(random()*3);
  const height=27+random()*22,duration=7+random()*3;
  for(let i=0;i<count;i++){
    seagulls.push({dir,age:-i*.55,duration:duration+i*.08,phase:random()*Math.PI*2,
      height:height+[0,-10,10][i]});
  }
  seagullWait=32+random()*28;
  SFX.media.seagull();
}
function seagullPose(b){
  const u=b.age/b.duration,beat=b.age*10+b.phase;
  const flap=Math.sin(beat*.39)>0?0:Math.round(Math.sin(beat));
  return {x:Math.round(-10+500*(b.dir>0?u:1-u)),y:Math.round(b.height+4*Math.sin(6*u+b.phase)),flap};
}
function drawSeagulls(){
  if(!seagulls.length||overcastWeather()||observation)return;
  ctx.save();
  ctx.scale(1/viewScale,1/viewScale);
  for(const b of seagulls){
    if(b.age<0)continue;
    const {x,y,flap}=seagullPose(b);
    // 镜头移到边缘时留出船体、桅杆和登岛队伍的轮廓。
    const near=(p,r,h)=>Math.abs((p.x-cam.x)*viewScale-x)<r*viewScale+8&&
      Math.abs((p.y-cam.y)*viewScale-y)<h*viewScale+5;
    if(near(boat,42,54)||(state.docked&&crew.some(c=>near(c,9,15))))continue;
    ctx.save();ctx.translate(x,y);ctx.scale(b.dir,1);
    const bar=(x,y,w,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,1)};
    const white='#f7faf4',gray='#bbcdd6',tip='#415267';
    bar(0,-1,2,gray);bar(1,-2,2,gray);bar(2,-3,2,tip);
    bar(-5,0,3,gray);bar(-3,1,6,gray);bar(-2,0,6,white);
    bar(2,-1,2,white);bar(4,0,2,'#ffc857');
    bar(-2,flap||-1,3,white);bar(-4,2*flap||-2,3,gray);
    bar(-6,3*flap||-2,2,gray);bar(-7,4*flap||-1,2,tip);
    ctx.restore();
  }
  ctx.restore();
}
