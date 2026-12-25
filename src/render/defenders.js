function drawGarrison(o, t){
  if(!o.campPos)o.campPos=fixedCampPoint(o);
  const sp = o.campPos;
  const cx = Math.round(sp.x - cam.x);
  const cy = Math.round(sp.y - cam.y);
  if(cx < -30 || cx > viewW()+30 || cy < -30 || cy > viewH()+30) return;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ell(cx, cy+3, 13, 4);
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(cx-9, cy-17, 1, 19);
  ctx.fillStyle = '#ffd94a'; ctx.fillRect(cx-8, cy-17, 7, 4);
  ctx.fillStyle = '#d8b45a'; ctx.fillRect(cx-8, cy-13, 7, 1);
  // 小帐篷
  ctx.fillStyle = '#7a5230'; ctx.fillRect(cx-11, cy-5, 15, 6);
  ctx.fillStyle = '#a97646'; ctx.fillRect(cx-9, cy-7, 11, 3);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(cx-4, cy-3, 3, 3);
  worldLabel('驻守×' + o.garrison,cx,cy-20,'#ffe9a8',6);
}
function drawCampBuilding(b,t){
  const x=Math.round(b.x-cam.x), y=Math.round(b.y-cam.y);
  ctx.save(); ctx.translate(x,y); ctx.scale(.62,.62);
  if(b.ruined){
    ctx.fillStyle='#543f37'; ctx.fillRect(-11,-3,22,6);
    ctx.fillStyle='#867669'; ctx.fillRect(-9,-6,6,5); ctx.fillRect(2,-4,6,5);
  }else{
    drawBuilding(0,0,{forge:'smithy',depot:'house',still:'distillery'}[b.type],t,1);
    ctx.fillStyle='#261e21';ctx.fillRect(-8,-43,2,24);ctx.fillRect(-6,-43,17,11);
    ctx.fillStyle='#eadcc4';ctx.fillRect(-1,-41,7,5);ctx.fillRect(0,-36,5,2);
    ctx.fillStyle='#261e21';ctx.fillRect(0,-39,2,2);ctx.fillRect(3,-39,2,2);
  }
  ctx.restore();
  if(!b.ruined){
    drawHitFlash(b,x,y,12);
    ctx.fillStyle='#281b1e';ctx.fillRect(x-12,y+4,24,3);
    ctx.fillStyle='#ff8f8f';ctx.fillRect(x-11,y+5,Math.ceil(22*b.hp/b.maxHp),1);
    worldLabel(CAMP_BUILD_TYPES[b.type].name+' '+b.stock,x,y-29,'#ffe5a0',6);
  }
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
  drawHitFlash(b,x,y,8);
  paintPirate(ctx,b,x,y,t,true);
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
  if(b.hp <= 0){beastMotion.delete(b);return;}
  const x = Math.round(b.x - cam.x), y = Math.round(b.y - cam.y);
  drawHitFlash(b,x,y,b.isBoss?14:7);
  const boss = !!b.isBoss, finalB = !!b.isFinal;
  const growth = boss ? 0 : (b.growth || 0);
  const seed = b.seed || 0;
  if(finalB){
    ctx.save();
    ctx.globalAlpha = 0.18 + 0.06*Math.sin(t*3);
    ctx.fillStyle = '#b05ae0'; ell(x, y, 24, 17);
    ctx.globalAlpha = 0.10;
    ell(x, y, 34, 24);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ell(x, y + (boss ? 4 : 2), finalB ? 17 : boss ? 11 : 5*(1+0.25*growth), finalB ? 6 : boss ? 4 : 2*(1+0.25*growth));
  ctx.save();
  ctx.translate(x, y);
  if(boss) ctx.scale(finalB ? 3.0 : 2.0, finalB ? 3.0 : 2.0);
  else ctx.scale(1+0.25*growth,1+0.25*growth);
  if(b.flip < 0) ctx.scale(-1, 1);
  if(!boss){
    paintIslandBeast(b,t,growth);
  } else {
    const bob = Math.round(Math.sin(t*3 + seed)*0.5);
    // 巨兽 / 深渊之主
    if(finalB){
      ctx.fillStyle = '#2a1436';
      ctx.fillRect(-11, -2+bob, 4, 2); ctx.fillRect(-13, 0+bob, 4, 2); ctx.fillRect(-11, 2+bob, 3, 2);
      ctx.fillRect(7, -1+bob, 4, 2); ctx.fillRect(9, 1+bob, 4, 2); ctx.fillRect(8, 3+bob, 3, 2);
    }
    ctx.fillStyle = finalB ? '#3a1b4a' : '#5a1f2e'; ctx.fillRect(-6, -4+bob, 12, 7);
    ctx.fillStyle = finalB ? '#5a2e72' : '#7a2f3f'; ctx.fillRect(-5, -6+bob, 10, 3);
    ctx.fillStyle = finalB ? '#281238' : '#421522'; ctx.fillRect(-6, 1+bob, 12, 2);
    ctx.fillStyle = finalB ? '#6a3d86' : '#9a4a58'; ctx.fillRect(2, -7+bob, 5, 5);
    ctx.fillStyle = '#e8d8b0'; ctx.fillRect(2, -9+bob, 1, 3); ctx.fillRect(5, -9+bob, 1, 3);
    ctx.fillStyle = finalB ? '#ff6a8a' : '#ff3a3a'; ctx.fillRect(4, -6+bob, 2, 1);
    ctx.fillStyle = '#f0e0c8'; ctx.fillRect(6, -4+bob, 2, 1); ctx.fillRect(5, -2+bob, 2, 1);
    ctx.fillStyle = finalB ? '#2a1436' : '#3a1018'; ctx.fillRect(-5, 3+bob, 2, 2); ctx.fillRect(3, 3+bob, 2, 2);
    ctx.fillStyle = finalB ? '#c07bff' : '#b04a5a';
    ctx.fillRect(-4, -3+bob, 1, 1); ctx.fillRect(-1, -5+bob, 1, 1); ctx.fillRect(1, -3+bob, 1, 1);
    if(finalB){
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(-3, -11+bob, 6, 1);
      ctx.fillRect(-3, -13+bob, 1, 2); ctx.fillRect(-1, -14+bob, 1, 3);
      ctx.fillRect(1, -14+bob, 1, 3); ctx.fillRect(3, -13+bob, 1, 2);
      ctx.fillStyle = '#ff7a9a'; ctx.fillRect(-2, -7+bob, 1, 1); ctx.fillRect(0, -8+bob, 1, 1);
      ctx.fillStyle = 'rgba(200,120,255,0.55)';
      ctx.fillRect(-9, -10+bob+Math.round(Math.sin(t*4)*1), 2, 2);
      ctx.fillRect(6, -11+bob+Math.round(Math.cos(t*4)*1), 2, 2);
    } else if(b.aggro){
      ctx.fillStyle = '#ff5a4a'; ctx.fillRect(0, -12+bob, 1, 2); ctx.fillRect(0, -9+bob, 1, 1);
    }
  }
  ctx.restore();
  // 血条与名字
  const maxH = b.maxHp || (boss ? 80 : 4);
  const w = finalB ? 40 : boss ? 26 : 10+4*growth;
  const barY = Math.round(y - (finalB ? 48 : boss ? 31 : 16+4*growth));
  if(boss)worldLabel(finalB?'深渊之主 · 阶段'+(b.phase||1):'巨兽',x,barY-3,finalB?'#e2b4ff':'#ffe9a8',7);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(Math.round(x-w/2)-1, barY-1, w+2, 4);
  ctx.fillStyle = '#5a1a1a'; ctx.fillRect(Math.round(x-w/2), barY, w, 2);
  ctx.fillStyle = finalB ? '#c27bff' : '#e04040';
  ctx.fillRect(Math.round(x-w/2), barY, Math.max(1, Math.round(w*b.hp/maxH)), 2);
  if(b.aggro && !boss){
    ctx.fillStyle = '#ff5a4a'; ctx.font = canvasFont(7,700); ctx.textAlign = 'center';
    ctx.fillText('!', x, barY - 3);
  }
}
