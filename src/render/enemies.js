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
// 预警和释放使用战斗时钟。近战可与范围技重合，单独保留咬合帧。
const monsterActions=new WeakMap();
const monsterWarnTime={
  submerge:LEVIATHAN_SUBMERGE.warn,
  tentacleGrab:1.5,charge:1.25,shockRings:1.2,vortex:1,waveLine:1.5,waterJets:1.2,
  dash:.8,coil:1,undertow:1.1,slamGround:1.3,abyssRing:1.4,abyssJets:1.4
};
function cueMonsterAction(m,id){
  let a=monsterActions.get(m);
  if(!a)monsterActions.set(m,a={bite:0,casts:[]});
  if(id==='bite')a.bite=.22;
  else a.casts.push({id,left:monsterWarnTime[id]||0});
}
function tickMonsterAction(m,dt){
  const a=monsterActions.get(m);
  if(!a)return;
  a.bite=Math.max(0,a.bite-dt);
  for(let i=a.casts.length-1;i>=0;i--)if((a.casts[i].left-=dt)<-.36)a.casts.splice(i,1);
}
function monsterPose(m,t){
  const actions=monsterActions.get(m),casts=actions?.casts;
  const cast=casts?.find(c=>c.left<=0) || casts?.[0];
  const rushing=m.charge||m.dash;
  const next=m.skills?.find(s=>(s.ready??s.t)<=.36 && !monsterWarnTime[s.id] && !m.casting);
  const skill=rushing?(m.charge?'charge':'dash'):cast?.id||next?.id||(m.shellT>0?'shell':'');
  const wind=!rushing && (cast?cast.left>0:!!next);
  const bite=(actions?.bite||0)/.22;
  const beat=t*(rushing?16:m.state==='active'?8:4)+(m.seed||0);
  const brace=wind || !bite && m.state==='active' && m.atkT<=.28 && m.target &&
    Math.hypot(m.x-m.target.x,m.y-m.target.y)<42;
  return {beat,skill,wind,brace,bite,flash:m.flashT>0,phase:m.boss&&m.hp<=m.maxHp/2?2:1,
    open:bite>0||!!skill&&!wind,thrust:rushing?3:brace?-2:Math.round(bite*4)};
}

// 所有图层以腹部为原点。鳍、颌、螯与骨冠各自运动，外缘只用整数像素。
function tideBrush(c,flash){
  return (color,x,y,w=1,h=1)=>{
    c.fillStyle=flash?'#fff8de':color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  };
}
function tideSpine(px,x,y,r,base,rim){
  px('#0d1a30',x-r,y-r+1,2*r+1,2*r-1);
  px('#0d1a30',x-r+1,y-r,2*r-1,2*r+1);
  px(base,x-r+1,y-r+1,2*r-1,2*r-1);
  px(rim,x-r+1,y-r+1,2*r-1);
}
function paintTideBody(c,id,p){
  const {beat,skill,wind,brace,open,thrust,phase}=p;
  const px=tideBrush(c,p.flash),ink='#0d1a30',bone='#fff2cf';
  const wave=Math.sin(beat),eye=phase>1?'#ff5838':'#ffdc62';
  const lift=brace?-2:open?1:0;
  if(id==='shark'){
    // 断刃背鳍、叉尾、鲨鳃和咬合的白腹。
    const tail=wave*2;
    for(let i=0;i<6;i++){
      px(ink,-16+i,tail-6+i,2,3);px('#437691',-15+i,tail-5+i,1,2);
      px(ink,-14+i,tail+4-i,2,2);
      px('#78b1bd',-13+i,tail+4-i);
    }
    for(let i=0;i<6;i++){
      px(ink,i-6,-10+i,i+2,2);px('#558ca4',i-5,-9+i,i+1);
    }
    px(ink,-11,-3,19,6);px(ink,-6,-5,14,10);px(ink,-3,-6,8);
    px('#326185',-10,-2,16,4);px('#538fa9',-6,-4,13,5);
    px('#a4d7d9',-4,-5,10);px('#d6e6d9',-6,2,14,2);
    for(let i=0;i<3;i++)px('#183c5a',i*2,-2,1,3-i%2);
    px(ink,-5,3,6,2);px('#375674',-6,4,5,2);px(ink,-7,6,4);
    c.translate(thrust,lift);
    px(ink,5,-5,6,9);px(ink,9,-4,5,4);px(ink,13,-3,2,3);
    px('#619fb3',5,-4,6,4);px('#8ec7ce',10,-3,3,2);
    px(ink,7,-3,3,2);px(eye,8,-2,2);
    px(ink,7,0,7,open?5:2);px('#ba4253',8,1,5,open?3:1);
    for(let i=0;i<3;i++)px(bone,8+2*i,0,1,open?2:1);
    px(ink,6,open?4:2,8,2);px(bone,7,open?4:2,6);
  }else if(id==='eel'||id==='leviathan'||id==='serpent'){
    // 盲鳗是一条柔软的发光带，利维坦有叠甲与帆棘，海蛇盘曲后昂首。
    const eel=id==='eel',sea=id==='leviathan';
    const base=eel?'#677728':sea?'#264c84':'#29677b';
    const rim=eel?'#d7eb67':sea?'#65b6e2':'#74ead7';
    const glint=eel?'#fff890':sea?'#d1f3ff':'#cefff1';
    const hx=(eel?9:sea?10:4)+thrust,hy=(eel?0:sea?-2:-4)+lift;
    const n=eel?16:sea?20:24;
    for(let i=0;i<=n;i++){
      const f=i/n,tail=1-f;
      const x=eel||sea?hx-(eel?25:32)*tail: f<.54?-15+f*42+wave*2:
        hx+Math.sin(tail*13)*-7;
      const y=eel||sea?hy*f+Math.sin(beat-9*f)*tail*(eel?5:8):
        f<.54?8-Math.sin(f*6)*2:hy+(8-hy)*tail/.46;
      const r=eel?2+Math.floor(2*f):sea?2+Math.floor(5*f):2+Math.floor(3*f);
      if(sea&&i%3===0){
        for(let j=0;j<5;j++){
          px(ink,x-5+j,y-r-5+j,2+j,2);
          px(phase>1?'#ff7851':rim,x-4+j,y-r-5+j,1+j);
        }
      }
      tideSpine(px,x,y,r,base,rim);
      if(i%3===0)px(glint,x-1,y,2,2);
      if(!eel)px(sea?'#5090bd':'#81c2c6',x-1,y+r-1,2);
    }
    c.translate(hx,hy);
    if(eel){
      px(ink,-2,-5,7,10);px('#8e9a34',-2,-4,6,8);
      px(glint,0,-3,2);px(ink,2,-4,4,8);px('#a53d51',3,-3,2,6);
      for(let j=-1;j<=1;j++){
        px(bone,3,j*2,open?3:1);px(rim,4+Math.abs(j),j*4,3);
      }
      px(rim,0,-7,1,3);px(glint,0,-7,3);
    }else{
      for(let j=0;j<3;j++){
        const k=sea?j*3:j*2;
        px(ink,-8+k,-9+j,3,5);px(glint,-8+k,-9+j,1,3);
        px(rim,-7+k,-7+j,3,4);
      }
      px(ink,-5,-6,12,11);px(ink,6,-4,4,5);
      px(base,-4,-5,10,8);px(rim,-3,-5,8,2);px(rim,5,-3,4,2);
      px(ink,0,-3,5,3);px(sea?eye:'#baffff',1,-2,3);px(glint,3,-3);
      px(ink,1,0,9,open?6:3);px('#b43862',2,1,7,open?4:1);
      px(bone,3,0,2,3);px(bone,7,0,1,open?3:2);
      px(ink,0,open?5:2,9,2);px(glint,1,open?5:2,7);
      if(!sea){px('#ff95ae',8,open?4:2,5);px('#ff95ae',12,open?5:3,2)}
    }
  }else if(id==='kraken'){
    const base=phase>1?'#ac3650':'#6e3675',rim=phase>1?'#ff8551':'#d67395';
    for(const dir of [-1,1])for(let arm=0;arm<4;arm++){
      for(let j=0;j<10;j++){
        const f=j/9,x=dir*(2+arm+f*(6+arm*3))+thrust*f;
        const y=3+Math.sin(beat+arm+f*5)*3+f*(9-4*arm-(wind?7:0));
        tideSpine(px,x,y,j>6?1:2,base,rim);
        if(j%2===1)px('#ffd2a8',x,y+1,2);
      }
    }
    c.translate(thrust,lift);
    px(ink,-6,-12,12,18);px(ink,-9,-9,18,13);px(ink,-4,-14,8,3);
    px(base,-5,-11,10,16);px(base,-8,-8,16,11);
    px(rim,-5,-10,9,3);px(rim,-7,-8,3,5);px('#ffd5ac',-4,-10,4);
    for(const dir of [-1,1]){
      px(ink,dir*5-3,-4,6,5);px(eye,dir*5-2,-3,4,3);px(ink,dir*5,-3,1,3);
      px(rim,dir*3-1,-5,3);px(bone,dir*5,-7,1,1);
    }
    px(ink,-3,1,6,open?7:4);px('#f29d5f',-2,1,4,2);px(bone,-1,3,2);
    if(open)px(rim,-2,6,4);
  }else if(id==='crab'){
    const shell=skill==='shell',rim=shell?'#d1edff':'#ffc570',base=shell?'#628198':'#c44a32';
    for(const dir of [-1,1]){
      for(let j=0;j<3;j++){
        const knee=dir*(11+j*2),dy=3+j*2+Math.round(wave*dir*(j===1?1:-1));
        px(ink,knee-3,dy-3,6,4);px(base,knee-2,dy-2,4,2);
        px(ink,knee+dir*3-1,dy,3,4);px(rim,knee+dir*3-1,dy,2);
      }
    }
    px(ink,-12,-5,24,10);px(ink,-9,-9,18,16);
    px(base,-11,-4,22,8);px(base,-8,-8,16,12);
    px('#ed8044',-7,-7,14,3);px(rim,-6,-7,9);
    for(let i=-1;i<=1;i++){px(ink,i*6-1,-11,3,4);px(rim,i*6,-11,1,3)}
    px('#742c30',-8,1,16,4);px(rim,-3,3,6);
    for(const dir of [-1,1]){
      px(ink,dir*4-2,-4,5,4);px(eye,dir*4,-3,2,2);
      c.save();c.translate(dir*(shell?6:14)+(dir>0?thrust:0),lift+(dir<0?2:0));c.scale(dir,1);
      px(ink,-5,-6,11,10);px(base,-4,-5,9,8);px(rim,-3,-5,7);
      const gap=brace?4:open?0:2;
      px(ink,-5,-9-gap,5,6);px(base,-4,-8-gap,4,5);px(bone,-2,-9-gap,2);
      px(ink,2,-8,4,5);px(rim,3,-7,2,4);px(bone,2,-8,2);
      c.restore();
    }
  }
}

// 起手收拢、释放外扩。画在躯干附近，真实危险区域仍交给 drawZone。
function paintMonsterCast(c,p,r){
  if(!p.skill)return;
  const px=tideBrush(c,false),s=p.skill;
  const spread=r+(p.wind?-3:2);
  const cold=['waterJets','abyssJets','waveLine','storm','abyssStorm'].includes(s);
  const color=cold?'#b9f6ff':s==='venom'?'#c3fa59':s==='inkFan'?'#df9fff':'#ffda83';
  for(let i=0;i<7;i++){
    const a=i*.9+p.beat*.4,x=Math.cos(a)*spread,y=Math.sin(a)*spread*.65;
    if(s==='charge'||s==='dash')px(color,-spread-i%3,i*2-6,p.wind?3:8);
    else if(s==='storm'||s==='abyssStorm')px(color,i*4-12,-r+i%2*3,2,4);
    else if(s==='waterJets'||s==='abyssJets')px(color,i*4-12,5-i%3*3,1,p.wind?3:9);
    else if(s==='waveLine')px(color,spread-i%3,i*3-9,3,3);
    else if(s==='inkFan'||s==='venom')px(color,spread-i%2*3,(i-3)*(p.wind?1:3),2,2);
    else if(s==='shell')px(color,i*3-9,-9+Math.abs(3-i),3,2);
    else if(s==='warcry'||s==='callBeasts')px(s==='warcry'?color:'#ff9265',spread+i%2*4,i*3-12,2,2);
    else if(s==='coil'||s==='vortex'||s==='undertow')px('#8ce8ff',x,y*(s==='coil'?.5:1),4,1);
    else px(s==='abyssRing'?'#e496ff':color,x,Math.sin(a)*4+r*.6,3,p.wind?1:3);
  }
}
function monsterHealth(m,x,y,color,label){
  const body=monsterBody(m),w=body.w,top=y-Math.ceil(body.h/2)-6;
  worldLabel(label,x,top-3,color,m.boss||m.isBoss?7:6);
  ctx.fillStyle='#121426';ctx.fillRect(x-w/2-1,top-1,w+2,4);
  ctx.fillStyle='#562339';ctx.fillRect(x-w/2,top,w,2);
  ctx.fillStyle='#ff514d';
  ctx.fillRect(x-w/2,top,Math.max(1,Math.round(w*m.hp/(m.maxHp||m.type?.hp||m.hp))),2);
}
function seaMonsterFacing(m){
  return (m.charge?.dx??((m.state==='leash'?m.homeX:m.dash?.x??m.target?.x??boat.x)-m.x))<0?-1:1;
}
function drawSubmergeShadow(m,x,y){
  const warning=m.submergeT<=LEVIATHAN_SUBMERGE.warn;
  const px=tideBrush(ctx,false);
  ctx.save();
  ctx.fillStyle='rgba(4,26,48,.64)';ell(x,y,19,13);
  ctx.fillStyle=warning?'rgba(255,143,143,.26)':'rgba(143,211,255,.18)';
  ell(x,y,13,8);
  const color=warning?'#ffc857':'#8fd3ff';
  ctx.strokeStyle=color;ctx.lineWidth=1.5;
  ctx.beginPath();ctx.ellipse(x,y,19,13,0,0,Math.PI*2);ctx.stroke();
  const a=Math.atan2(boat.y-m.y,boat.x-m.x);
  const drift=sealMotion.matches?0:Math.round(2*Math.sin(m.submergeT*6));
  for(const side of [-1,1]){
    px(color,x+side*14-3,y+side*(6+drift),6);
    px('#edf6ff',x+side*17-1,y+side*(4+drift),3);
    if(!warning){
      const u=x-22*Math.cos(a)+side*5*Math.sin(a),v=y-16*Math.sin(a)-side*5*Math.cos(a);
      px(color,u-2,v+drift,4);
      px('#edf6ff',u-4*Math.cos(a),v-4*Math.sin(a)+drift,2);
    }
  }
  ctx.restore();
}
// 船会盖住正下方的阴影，危险圈和提示始终画在船上方。
function drawSubmergeWarning(m){
  const x=Math.round(m.x-cam.x),y=Math.round(m.y-cam.y);
  const {radius,warn}=LEVIATHAN_SUBMERGE;
  const gap=radius+3+(sealMotion.matches?0:Math.round(10*m.submergeT/warn));
  const px=tideBrush(ctx,false);
  ctx.save();
  ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
  ctx.fillStyle='rgba(255,91,76,.32)';ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle='#071626';ctx.stroke();
  ctx.lineWidth=1.5;ctx.strokeStyle='#ff8f8f';ctx.stroke();
  for(const side of [-1,1])for(let i=-3;i<=3;i++){
    const dx=side*(gap+Math.abs(i));
    px('#071626',x+dx-2,y+i,5);
    px('#ffc857',x+dx-1,y+i,3);
  }
  // 竖屏时画布按宽度缩小，在船长名牌下方保留可读的警告。
  const narrow=mobileMode && innerWidth<VW;
  worldLabel('！快躲开',x,narrow?y+39:y-17,'#ffc857',narrow?15:8);
  ctx.restore();
}
function drawMonster(m,t){
  const body=monsterBody(m),x=Math.round(m.x-cam.x),y=Math.round(m.y-cam.y);
  if(m.submergeT){ drawSubmergeShadow(m,x,y); return; }
  const p=monsterPose(m,t),warn=m.state==='warn',home=m.state==='leash';
  ctx.save();ctx.translate(x,y);ctx.scale(seaMonsterFacing(m),1);ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='rgba(4,26,48,.48)';ell(0,4,body.w/2,body.r*.47);
  if(warn||home){
    ctx.beginPath();ctx.rect(-32,-24,64,26);ctx.clip();
    ctx.translate(0,Math.round((warn?Math.min(1,m.t):.5)*body.h*.28));
    ctx.globalAlpha=warn?.68:.87;
  }
  ctx.save();paintTideBody(ctx,m.type?.id||'kraken',p);ctx.restore();
  paintMonsterCast(ctx,p,body.r);
  ctx.restore();
  const px=tideBrush(ctx,false);
  for(let i=0;i<5;i++){
    const dx=i*body.w/5-body.w/2;
    px('rgba(202,247,255,.75)',x+dx,y+(warn?2:body.r*.5)+Math.sin(p.beat+i),i%2?3:5);
  }
  if(warn){
    worldLabel('! '+m.type.name,x,y-body.h/2-3,'#ffe283',7);
    return;
  }
  const tag=home?' · 返回领地':m.state==='idle'&&m.hp<m.maxHp?' · 回血中':p.phase>1?' · 狂暴':'';
  monsterHealth(m,x,y,m.boss?'#ffd94a':'#c8f0e0',(m.boss?'☠ ':'')+(m.type?.name||'海怪')+tag);
}

function drawCaveGuardian(c,f,x,y,t){
  const id=f.guardian || f.offspring, scale=f.offspring ? .5 : 1;
  const body=monsterBody({guardian:id}),dead=f.hp<=0;
  const bite=dead?0:f.lunge/.2,brace=!bite && f.atkT<.28 && f.target && Math.hypot(f.target.x-f.x,f.target.y-f.y)<=f.range+2;
  const moving=f.target && Math.hypot(f.target.x-f.x,f.target.y-f.y)>f.range;
  const fall=dead?Math.min(1,1-f.flash/.2+(boarding?.result?(1.6-boarding.resultT)*4:0)):0;
  c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
  c.scale(scale,scale);
  c.fillStyle='rgba(5,15,28,.55)';c.fillRect(-body.r,0,body.r*2,3);
  c.scale(f.target&&f.target.x>f.x?1:-1,1);
  if(dead){c.globalAlpha=1-.75*fall;c.scale(1,1-.8*fall)}
  c.translate(0,body.cy);
  paintTideBody(c,id,{beat:t*(moving?10:4),phase:1,flash:!dead&&f.flash>0,
    open:bite>0,brace,thrust:dead?-4:brace?-2:Math.round(5*bite)});
  c.restore();
  if(dead)return;
  const w=Math.round(body.w*scale),top=y+Math.round((body.cy-body.h/2)*scale)-5;
  c.fillStyle='#170f24';c.fillRect(x-w/2-1,top-1,w+2,4);
  c.fillStyle='#ff8f8f';c.fillRect(x-w/2,top,Math.ceil(f.hp*w/f.maxHp),2);
}

// 死亡后实体立即退出战斗，只保留短暂的像素残影。
const monsterFalls=[];
function sinkMonster(m,killed=false){
  monsterFalls.push({m,killed,start:null});
  if(monsterFalls.length>4)monsterFalls.shift();
}
function drawMonsterFalls(t){
  for(let i=monsterFalls.length-1;i>=0;i--){
    const fall=monsterFalls[i],{m,killed}=fall;
    fall.start??=t;
    const f=(t-fall.start)/.55;
    if(f>=1||f<0||m.isBoss&&m.hp>0){monsterFalls.splice(i,1);continue}
    const body=monsterBody(m),x=Math.round(m.x-cam.x),y=Math.round(m.y-cam.y);
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=1-f;
    ctx.scale(m.isBoss?m.flip||1:seaMonsterFacing(m),1-.8*f);
    ctx.translate(0,body.cy);
    const p={beat:t*6,flash:killed&&f<.15,thrust:-2,phase:m.phase||1,open:true,step:0};
    if(m.isBoss)paintColossus(m,p);
    else paintTideBody(ctx,m.type.id,p);
    ctx.restore();
    const px=tideBrush(ctx,false);
    for(let j=0;j<10;j++)px(killed?'#ffda8e':'#a8e2fb',x+Math.sin(j*5)*body.r*(1+f),y-(1-f)*(j%4)*4,2,1);
  }
}
