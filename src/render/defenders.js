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
function drawRaider(b, t){
  if(b.hp <= 0) return;
  const x = Math.round(b.x-cam.x), y = Math.round(b.y-cam.y);
  drawHitFlash(b,x,y,8);
  const step = Math.floor(t*8+b.seed)%2, slash = b.atkT > 0.72, g = b.growth || 0;
  ctx.save();ctx.translate(x,y);ctx.scale(PERSON_SCALE*(1+0.15*g),PERSON_SCALE*(1+0.15*g));ctx.translate(-x,-y);
  ctx.fillStyle='rgba(0,0,0,0.25)';ell(x,y+1,4,1.5);
  ctx.fillStyle='#242b38';ctx.fillRect(x-2,y-2,2,3+step);ctx.fillRect(x+1,y-2,2,4-step);
  ctx.fillStyle='#a93632';ctx.fillRect(x-3,y-8,6,6);ctx.fillStyle='#d5c6a8';ctx.fillRect(x-1,y-8,2,3);
  ctx.fillStyle='#efbd8b';ctx.fillRect(x-2,y-12,4,4);
  ctx.fillStyle='#171a24';ctx.fillRect(x-4,y-14,8,2);ctx.fillRect(x-3,y-15,6,1);
  ctx.fillStyle='#e8e0d0';ctx.fillRect(x-1,y-14,2,1);
  ctx.fillStyle='#c8d0d8';
  if(slash){ctx.fillRect(x+3,y-13,1,8);ctx.fillRect(x+2,y-14,3,1)}
  else {ctx.fillRect(x+3,y-8,1,6);ctx.fillRect(x+2,y-3,3,1)}
  ctx.fillStyle='#d8b45a';ctx.fillRect(x+2,y-5,3,1);
  ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(x-7,y-20,14,3);
  ctx.fillStyle='#e04040';ctx.fillRect(x-6,y-20,Math.max(1,Math.round(12*b.hp/b.maxHp)),1);
  worldLabel('☠',x,y-22,'#ff8f8f',7);
  if(g>0.35){ctx.fillStyle='#ffd76a';ctx.fillRect(x-4,y-8,2,1);ctx.fillRect(x+2,y-8,2,1)}
  if(g>0.65){ctx.fillStyle='#171a24';ctx.fillRect(x-5,y-16,2,3);ctx.fillRect(x+3,y-17,2,4)}
  ctx.restore();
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
