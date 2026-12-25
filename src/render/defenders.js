function drawGarrison(o){
  if(!o.campPos)o.campPos=fixedCampPoint(o);
  const sp = o.campPos;
  const cx = Math.round(sp.x - cam.x);
  const cy = Math.round(sp.y - cam.y);
  if(cx < -30 || cx > viewW()+30 || cy < -30 || cy > viewH()+30) return;
  worldLabel('驻守×' + o.garrison,cx,cy-6,'#ffe9a8',7);
}
// 岛上与甲板共用足底、衣摆与手腕锚点。岛上以实际位移和冷却回升判断动作。
function piratePose(b,t,land){
  const motion=land && islandBeastPose(b,t);
  const moving=land?!!motion.step:b.target && Math.hypot(b.x-b.target.x,b.y-b.target.y)>b.range+.01;
  const swing=land?motion.thrust/4:b.lunge/.2;
  const gun=arenaMusket(b);
  const face=gun?.face??(b.target?b.target.x<b.x?-1:1:-1);
  const key=moving?'walk':'idle';
  return {face,gun,key,frame:sailorFrame(key,t,b.seed||0),
    hook:gun?null:swing>.6?'sweep':swing>0?'follow':b.target && !moving && b.atkT<.22?'raise':'rest'};
}
function paintPirate(c,b,x,y,t,land=false){
  const {face,gun,key,frame,hook}=piratePose(b,t,land);
  const g=b.growth||0,scale=land?1+.15*g:1,elite=g>(land?.65:.7),trim=g>(land?.35:.4);
  const ink='#181527',red='#b43036',brass='#ffca67',skin='#efa66f';
  const p=cavePen(c);
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(face*scale,scale);
  p(-6,0,12,2,'rgba(0,0,0,.28)');
  if(b.flash>0 || b.flashT>0)c.filter='brightness(2.3)';
  // 沿用船员图集的裤脚和步态，腰带以上单独画海盗的衣装。
  if(sailorAtlas.naturalWidth){
    c.save();c.beginPath();c.rect(-10,-5,20,6);c.clip();
    paintSailor(c,3,key,frame,0,0);c.restore();
  }else{p(-4,-4,3,4,ink);p(1,-4,3,4,ink)}
  c.translate(0,key==='walk'?-(frame%2):frame>2 && frame<7?1:0);
  p(-6,-10,11,8,ink);p(-5,-9,9,6,'#313148');p(-6,-9,3,5,'#504261');
  p(-1,-9,3,5,'#ffdfab');p(-5,-5,10,2,red);p(-7,-4,4,2,red);p(0,-5,2,2,brass);
  if(trim){p(-6,-10,4,2,brass);p(3,-10,2,2,brass);p(-4,-7,1,1,brass)}
  p(-5,-16,11,8,ink);p(-3,-14,8,5,skin);p(-5,-13,2,3,'#b96743');
  p(-5,-11,1,2,brass);p(-3,-10,3,2,'#613239');p(0,-9,5,2,'#582f31');
  p(1,-9,3,1,'#fff2c8');p(-3,-14,3,1,ink);p(-1,-13,3,3,ink);p(4,-13,1,2,ink);
  p(-6,-16,12,2,red);p(-5,-18,9,2,'#e04a3c');p(-8,-15,3,2,red);p(-9,-13,3,1,red);
  if(elite){
    p(-7,-17,14,2,ink);p(-8,-19,2,3,ink);p(6,-19,2,3,ink);
    p(-4,-19,8,3,ink);p(-2,-20,5,3,ink);p(-6,-16,12,1,brass);
    p(-1,-19,3,2,'#fff2ca');p(0,-17,1,1,'#fff2ca');
  }
  if(gun)paintMusket(c,gun);
  else{
    const [u,v]=({rest:[5,-5],raise:[4,-12],sweep:[10,-8],follow:[8,-4]})[hook];
    p(1,v,u,3,ink);p(2,v+1,u-1,1,'#58557a');p(u-1,v-1,3,4,'#a56732');p(u,v-1,1,4,brass);
    p(u+2,v,4,2,ink);p(u+5,v-4,2,5,ink);
    p(u+2,v,4,1,'#e6f5ff');p(u+5,v-3,1,3,'#a1c5d7');p(u+3,v-4,3,1,'#fff7da');
    p(u+3,v-3,1,1,'#bdd3e2');
    if(hook==='sweep'){
      p(11,-16,3,1,'#ffe6ab');p(14,-15,2,1,'#fff6d8');p(16,-14,1,3,'#f2fbff');
    }
  }
  c.restore();
  const top=y-Math.ceil((elite?23:21)*scale);
  p(x-7,top,14,3,'#321d22');p(x-6,top,Math.max(1,Math.ceil(12*b.hp/b.maxHp)),2,'#ff7366');
  if(land)worldLabel('☠',x,top-2,'#ff8f8f',7);
}
function drawRaider(b,t){
  if(b.hp<=0)return;
  const x=Math.round(b.x-cam.x),y=Math.round(b.y-cam.y);
  const platform=y-(b.platformHeight||0);
  castDayShadow(x,y,10,16+(b.platformHeight||0));
  if(b.tower){
    ctx.fillStyle='#281b1e';ctx.fillRect(x-13,y+3,26,4);
    ctx.fillStyle='#ff9e60';ctx.fillRect(x-12,y+4,Math.ceil(24*b.hp/b.maxHp),2);
  }
  drawHitFlash(b,x,platform,8);
  paintPirate(ctx,b,x,platform,t,true);
}
// 位移决定步幅，冷却回升代表一次实际命中。离开战斗后冷却会停住，扑咬仍须收势。
const beastMotion=new WeakMap();
function islandBeastPose(b,t){
  let m=beastMotion.get(b);
  if(!m){
    m={x:b.x,y:b.y,stride:0,moved:-Infinity,hit:-Infinity,cool:0};
    beastMotion.set(b,m);
  }
  const d=Math.hypot(b.x-m.x,b.y-m.y);
  if(d>.001){
    m.stride=(m.stride+d*.78)%(Math.PI*2);
    m.moved=t;m.x=b.x;m.y=b.y;
  }
  if(b.aggro && b.atkT>0 && b.atkT>m.cool)m.hit=t;
  m.cool=b.atkT||0;
  const kind=Math.floor(b.seed||0)%3;
  const cycle=t*(3+kind*.6)+(b.seed||0);
  const moving=t-m.moved<.1,age=t-m.hit;
  const key=age<.24?'attack':b.aggro?'alert':moving?'move':'idle';
  return {
    key,kind,
    step:moving?Math.round(2*Math.sin(m.stride)):0,
    bob:moving?-Math.round(Math.abs(Math.sin(m.stride))):Math.sin(cycle)>.55?-1:0,
    tail:Math.round(Math.sin(cycle*1.7)),
    thrust:key==='attack'?Math.round(4*(1-age/.24)):0
  };
}

// 分层的小像素块，坐标以足底为基准。背、头和尾可各自随步态移动。
const islandBeastArt=[
  { // 野猪：拱背、鬃毛、獠牙和卷尾
    colors:['#231b27','#55313a','#894533','#bc6840','#efaf69','#ffddaa','#d87b71'],
    back:['...a.a.aa.a..','..abababbaba.','.abccbcbbccaa','abddcccccddcb','adcddcccdcccb','accdcccccbbbb','abccccbbbbbaa','.abbbbbaaa...','..aaaaa......'],
    head:['..aa.....','a.acaa...','abdddcaa.','.bceccca.','.bcccccaa','..bcbbagg','..abbbaga','...aaaaaa'],
    tail:['.aa..','a..aa','aa..a','.....'],
    y:-9,headY:-8,tailY:-7
  },
  { // 灰狼：尖耳、银鬃、白颊和蓬松的白尾尖
    colors:['#182238','#384665','#556e89','#809bb0','#becfda','#fff0cd'],
    back:['.........aa.a','..aaaaaaacdaa','.adeeddccedda','acdcccccddeca','acccbbcceedba','abbbbeeeeefea','.abbaaaaabfaa','..aa.....aa..'],
    head:['.a...a....','.aa.aa....','.adaeca...','acdddecaa.','accbeccca.','.ceefffffa','.aeeffaaaa','..afeaa...','...aa.....'],
    tail:['.....aaaa','...aaddca','..adcccb.','.aeccba..','afebaa...','aaa......'],
    y:-9,headY:-11,tailY:-7
  },
  { // 巨蜥：长尾、斑纹、锯齿背鳍和低伏的下颚
    colors:['#102933','#185450','#218168','#60af63','#b9d961','#ffe58b'],
    back:['...a..a..a...','..adaadaada..','.adcedcedceaa','adcccccccccca','abdeccdeccdeb','abcccccccbbaa','.abeeeeeeea..','..aaaaaaaa...'],
    head:['.aaaaaa...','adedeedaa.','bccccccdda','bccbbbbbaa','.aeeeeeaa.','..aaaaaa..'],
    tail:['a..........','aa.........','.aaa...aaaa','..aadaadcca','...aaccbbba','.....aaaaa.'],
    y:-7,headY:-6,tailY:-5
  }
].map(art=>{
  for(const part of ['back','head','tail']){
    const rows=art[part],tile=document.createElement('canvas');
    tile.width=rows[0].length;tile.height=rows.length;
    const g=tile.getContext('2d');
    rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
      if(ch==='.')return;
      g.fillStyle=art.colors[ch.charCodeAt(0)-97];g.fillRect(x,y,1,1);
    }));
    art[part]=tile;
  }
  return art;
});

function paintIslandBeast(b,t,growth){
  const {kind,key,step,bob,tail,thrust}=islandBeastPose(b,t);
  const art=islandBeastArt[kind], [ink,dark,mid,light]=art.colors;
  const boar=kind===0,wolf=kind===1,alert=b.aggro;
  const lean=Math.round(thrust/2), rise=boar?0:thrust>1?-1:0;
  const y=art.y+bob+rise;
  function px(color,x,y,w=1,h=1){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(art.tail,-5-art.tail.width+lean,art.tailY+tail+bob);
  for(const side of [-1,1]){
    for(const front of [-1,1]){
      const lift=side*front*step>0?-1:0;
      const x=front*4+side+side*front*step+(front>0?thrust:0);
      px(ink,x,-3+rise,3,5+lift);px(side>0?mid:dark,x,-3+rise,2,4+lift);
      px(ink,x,1+lift+rise,boar?3:4);
      if(!boar)px(wolf?'#becfda':'#b9d961',x+2,lift+rise,2);
    }
  }
  ctx.drawImage(art.back,-7+lean,y);
  if(growth>.45)px('#ad503a',-4+lean,y+3,5);
  if(growth>.7){
    for(const k of [-4,-1]){px('#ead9b7',k+lean,y-2,1,3);px('#a88a65',k+lean+1,y);}
    px('#782f30',-6+lean,y+4,2,2);
  }
  // 冲撞时压低口鼻，狼和蜥蜴前扑时张颚。
  const hy=art.headY+bob+(alert?1:0)+(boar?Math.min(lean,1):rise);
  if(thrust)px(dark,3+lean,hy+(boar?3:wolf?4:2),thrust,3);
  ctx.translate(2+thrust,hy);
  ctx.drawImage(art.head,0,0);
  const eyeY=boar?4:wolf?4:2;
  px(ink,4,eyeY-1,2,2);px(alert?'#ff613b':'#ffdc72',5,eyeY);
  if(boar||wolf){
    const ear=alert?-1:tail===1?1:0;
    px(ink,1,ear,2,3);px(light,2,ear+1,1,2);
  }
  const jaw=boar?6:wolf?5:3;
  if(key==='attack' && !boar){
    px(ink,4,jaw,6,3);px('#db6863',5,jaw+1,4);px('#fff2cd',8,jaw);
  }
  if(boar){
    px('#fff1cc',5,6,2);px('#fff1cc',6,5);px(ink,8,5);
  }
  if(growth>.2)px('#fff1cc',7,jaw,1,2);
  if(growth>.45){
    px('#f3dfa4',3,-1,1,3);px('#f3dfa4',6,0,1,2);
  }
}

function drawBeast(b, t){
  if(b.isBoss)return drawIslandColossus(b,t);
  if(b.hp <= 0){beastMotion.delete(b);return;}
  const x = Math.round(b.x - cam.x), y = Math.round(b.y - cam.y);
  const growth=b.growth||0;
  castDayShadow(x,y,11,11);
  drawHitFlash(b,x,y,7);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ell(x,y+2,5*(1+0.25*growth),2*(1+0.25*growth));
  ctx.save();
  ctx.translate(x,y);
  ctx.scale((b.flip<0?-1:1)*(1+0.25*growth),1+0.25*growth);
  paintIslandBeast(b,t,growth);
  ctx.restore();
  const maxH=b.maxHp||4,w=10+4*growth,barY=Math.round(y-16-4*growth);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(Math.round(x-w/2)-1, barY-1, w+2, 4);
  ctx.fillStyle = '#5a1a1a'; ctx.fillRect(Math.round(x-w/2), barY, w, 2);
  ctx.fillStyle = '#e04040';
  ctx.fillRect(Math.round(x-w/2), barY, Math.max(1, Math.round(w*b.hp/maxH)), 2);
  if(b.aggro){
    ctx.fillStyle = '#ff5a4a'; ctx.font = canvasFont(7,700); ctx.textAlign = 'center';
    ctx.fillText('!', x, barY - 3);
  }
}

// 巨兽的足底不随上身抬升。深渊化后肩部裂开，第二阶段长角，第三阶段露出熔核。
function paintColossus(b,p){
  const final=b.isFinal,phase=p.phase,px=tideBrush(ctx,p.flash);
  const ink='#180f24',armor=final?'#48305e':'#763236',scale=final?'#875ca2':'#b45337';
  const light=final?(phase>=3?'#ff714d':'#e49aff'):'#ffb458',ivory='#ffebbc';
  const foot=-monsterBody(b).cy,reach=final?3:0,slam=['slamGround','abyssRing'].includes(p.skill);
  for(const dir of [-1,1]){
    const x=dir*(7+reach)+dir*p.step,y=foot-(dir*p.step>0?2:0);
    px(ink,x-5,y-12,10,13);px(armor,x-4,y-11,8,10);
    px(scale,x-4,y-8,8,3);px(ink,x-4,y-3,10,4);
    for(let i=0;i<3;i++)px(ivory,x-3+i*3,y-2,2,2);
  }
  ctx.translate(Math.round(p.thrust/2),p.brace?-2:slam&&p.open?2:0);
  if(final){
    for(let j=0;j<5;j++){
      const x=-17+j*6,top=-13-(j%2)*3-phase;
      px(ink,x,top,5,15);px(scale,x+1,top,3,9);px(light,x+1,top,2,4);
      if(phase>=2)px(ivory,x,top-2,2,3);
    }
  }
  px(ink,-14,-8,26,14);px(ink,-11,-12,20,21);
  px(armor,-13,-7,24,12);px(armor,-10,-11,18,18);
  for(let j=0;j<3;j++){
    px(ink,-11+j,-10+j*5,13,4);px(scale,-10+j,-10+j*5,11,3);
    px(light,-10+j,-10+j*5,6);
  }
  px(ink,-6,-3,7,8);px(light,-5,-2,5,6);
  px(phase>=3?'#fff87e':ink,-4,-1,3,4);
  for(const dir of [-1,1]){
    const x=dir*(12+reach)+(dir>0?p.thrust:0),y=(slam&&p.wind?-7:p.open&&slam?3:0)-dir*p.step;
    px(ink,x-5,y-6,10,15);px(armor,x-4,y-5,8,13);
    px(scale,x-4,y-5,8,5);px(light,x-3,y-5,5);
    px(ink,x-5,y+3,10,6);
    for(let i=0;i<3;i++)px(ivory,x-4+i*3,y+4,2,4);
  }
  ctx.translate(6+Math.round(p.thrust/2),-5-(p.skill==='warcry'||p.skill==='callBeasts'?3:0));
  for(const dir of [-1,1]){
    const x=dir*5;
    px(ink,x-2,-9,5,8);px(ivory,x-1,-9,3,6);px(ivory,x+dir*2,-10,2,4);
    if(phase>=2)px(light,x+dir*3,-12,2,5);
  }
  px(ink,-7,-5,15,12);px(scale,-6,-4,13,8);px(armor,-5,-2,12,6);
  px(ink,-4,-2,11,4);px(light,-5,-3,5,2);px(light,3,-3,5,2);
  px('#ffed79',-3,0,3,2);px('#ffed79',4,0,3,2);
  if(final){px(ink,0,-6,3,5);px(light,1,-6,1,4)}
  px(ink,-2,3,11,p.open?7:4);px('#b32a3c',0,4,8,p.open?4:1);
  px(ivory,-1,3,2,4);px(ivory,6,3,2,4);px(ivory,1,p.open?8:5,4);
}
let visibleColossus=null;
function drawIslandColossus(b,t){
  if(b.hp<=0){beastMotion.delete(b);return}
  visibleColossus=b;
  const body=monsterBody(b),x=Math.round(b.x-cam.x),y=Math.round(b.y-cam.y);
  const p=monsterPose(b,t),walk=islandBeastPose(b,t);
  p.phase=b.phase||1;p.step=walk.step;
  p.brace=p.wind||b.aggro&&b.atkT>0&&b.atkT<.25;
  p.open=p.open||walk.key==='attack';
  p.thrust=walk.thrust||(p.brace?-2:0);
  castDayShadow(x,y,body.r,body.h-6);
  drawHitFlash(b,x,y+body.cy,body.r);
  ctx.fillStyle='rgba(12,8,20,.35)';ell(x,y,body.r,5);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.translate(x,y+body.cy);ctx.scale(b.flip<0?-1:1,1);
  ctx.save();paintColossus(b,p);ctx.restore();paintMonsterCast(ctx,p,body.r);
  ctx.restore();
  monsterHealth(b,x,y+body.cy,b.isFinal?'#ebbaff':'#ffc775',b.isFinal?'深渊之主 · 阶段'+p.phase:'巨兽');
}
