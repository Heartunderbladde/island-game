// 共用一个脚底锚点。卷毛、眼神光、围巾和脚蹼均按整数像素排布。
function drawScarfPenguin(c,x,y,scale=1,cheer=false,flutter=0){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
  const p=cavePen(c),oval=(x,y,w,h,color)=>caveOval(c,x,y,w,h,color);
  const ink='#101b2b',down='#2a384b',ice='#c1dce9',white='#fffef5',orange='#ffab31';
  for(const s of [-1,1]){
    oval(s*5,-2,5,2,'#a34422');oval(s*5,-3,4,2,orange);
    p(s*5-2,-4,4,1,'#ffdc67');
    oval(s*10,cheer?-16:-11,3,5,ink);
    oval(s*11,cheer?-17:-12,1,3,down);
  }
  oval(0,-11,10,10,ink);oval(0,-10,8,8,ice);oval(0,-11,7,7,white);
  oval(0,-23,12,10,ink);
  for(const [u,v] of [[-10,-27],[-8,-30],[-4,-32],[0,-33],[4,-32],[8,-30],[10,-26],[-11,-23],[11,-23]]){
    oval(u,v,3,3,ink);p(u-1,v-2,3,1,down);p(u-2,v-1,1,1,down);p(u+1,v,1,1,'#4d5c6c');
  }
  oval(0,-22,10,8,ice);
  for(const s of [-1,1]){
    oval(s*4,-23,6,7,white);oval(s*6,-20,4,3,white);
    oval(s*5,-23,3,4,ink);
    p(s*5-2,-26,2,2,'white');p(s*5+1,-22,1,1,'#89d6fc');
    p(s*8-1,-19,3,1,'#f8af9c');
  }
  p(-2,-21,5,3,'#bf5023');p(-3,-21,7,2,orange);p(-1,-21,3,1,'#ffde68');
  p(-1,-18,3,1,'#eb8030');
  p(-10,-16,20,5,'#922132');p(-10,-16,20,3,'#e92f3e');
  p(-7,-16,11,1,'#ff8461');p(5,-13,5,8,'#a71b2f');
  p(6,-14,4,8,'#f13b40');p(6,-8,4,1,'#ffaf60');
  if(flutter){
    for(let i=0;i<13;i++){
      const y=-14+Math.round(2*Math.sin(flutter+i*.42));
      p(8+i,y,1,4,'#ac2538');p(8+i,y,1,3,'#ff4c43');
    }
  }
  p(6,-6,1,2,'#c12134');p(9,-6,1,2,'#c12134');
  c.restore();
}
function traceIceShelf(c){
  c.beginPath();
  antarctica.coast.rOut.forEach((r,i)=>{
    const a=2*Math.PI*i/COAST_K;
    c.lineTo(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r));
  });
  c.closePath();
}
function iceSpire(c,x,y,w,h,shade){
  const p=cavePen(c);
  for(let j=0;j<h;j+=2){
    const a=1+Math.round(w*(j/h)**.85),mid=x+Math.floor((h-j)*.18);
    p(mid-a,y-h+j,a,2,shade?'#4e99bc':'#8ad2ec');
    p(mid,y-h+j,a,2,shade?'#77c7df':'#d6faff');
    p(mid+a-1,y-h+j,2,2,'#f0ffff');
  }
}
function drawAurora(c,t,w,baseline){
  const p=cavePen(c);
  for(let x=0;x<w;x+=2){
    const y=baseline+Math.round(7*Math.sin(x*.058+t)+4*Math.cos(x*.11-t));
    const h=18+Math.round(8*Math.cos(x*.1)+3*Math.sin(x*.4+t));
    for(let i=0;i<6;i++){
      p(x,y-Math.round(h*(6-i)/6),2,Math.ceil(h/6),'rgba(87,252,199,'+(.05+i*.075)+')');
    }
    p(x,y,2,1,'#9bffe5');
  }
}
function drawAntarctica(t){
  const o=antarctica,x=o.x-cam.x,y=o.y-cam.y;
  if(x<-180||y<-180||x>viewW()+180||y>viewH()+180)return;
  ctx.save();ctx.translate(x,y);
  const p=cavePen(ctx),oval=(x,y,w,h,color)=>caveOval(ctx,x,y,w,h,color);
  for(const [dy,col] of [[9,'#255f89'],[6,'#54b0cd'],[3,'#92e1f4'],[0,'#edfaff']]){
    ctx.save();ctx.translate(0,dy);traceIceShelf(ctx);
    ctx.fillStyle=col;ctx.fill();ctx.restore();
  }
  ctx.save();traceIceShelf(ctx);ctx.clip();
  oval(3,-25,130,52,'#c8e8f7');
  oval(-10,9,117,46,'#e0f4fe');
  for(let i=0;i<14;i++){
    const x=-137+i*20,h=17+Math.round((1+Math.sin(i*5))*12);
    iceSpire(ctx,x,-38+(i%4)*3,18,h,i%3===0);
  }
  for(let i=0;i<92;i++){
    const u=i*67%278-139,v=i*43%197-95;
    p(u,v,3+i%9,1,i%2?'#fff':'#b6ddec');p(u+3,v+2,2,1,'#fff');
  }
  for(let i=0;i<16;i++){
    const u=i*7-53,v=25+Math.round(6*Math.cos(i*.4));
    p(u,v+(i%2)*3,3,2,'#92bcd6');
  }
  oval(-54,8,33,6,'#b3d9ea');
  for(let i=0;i<6;i++)iceSpire(ctx,-79+10*i,7,10,22+Math.round(13*Math.sin(i*.6)),i%2);
  ctx.save();ctx.beginPath();ctx.rect(-80,-26,55,35);ctx.clip();
  oval(-54,6,19,18,'#85c1df');oval(-54,8,16,17,'#29537c');oval(-54,9,12,14,'#122c50');
  for(let i=0;i<6;i++)p(-65+i*4,-6+Math.abs(i-3),2,3+i%3,'#89efff');
  if(!iceCaveCleared())iceSpire(ctx,-55,8,4,10,false);
  ctx.restore();
  p(-77,9,48,3,'#e5faff');
  for(const u of [-96,-85,86,102])iceSpire(ctx,u,53-12*(u%3),9,17+Math.abs(u%10),false);
  ctx.restore();
  const still=sealMotion.matches;
  ctx.save();ctx.translate(-78,-56);drawAurora(ctx,still?0:t*.55,156,0);ctx.restore();
  const left=Math.max(0,(penguinThanksUntil-performance.now())/1700);
  const hop=left&&!still?Math.abs(Math.sin(left*Math.PI*3))*11:0;
  oval(54,12,15,3,'#9cc5df');
  drawScarfPenguin(ctx,54,12-hop,1,!!left);
  if(left)worldLabel('♥',54,-31-hop,'#ff535e',10);
  if(state.docked!==o)worldLabel('南极',0,65,'#edfaff',8);
  ctx.restore();
}

function drawIceRoom(t){
  const c=$('battleCanvas').getContext('2d'),p=cavePen(c),r=caveRun;
  const floor=r.floor,still=sealMotion.matches;
  if(still)t=0;
  c.setTransform(3,0,0,3,0,0);
  p(0,0,270,142,'#0b223f');
  for(let i=0;i<78;i++)p(i*47%270,i*23%76,1,1,i%3?'#49759a':'#cbf9ff');
  drawAurora(c,t*.45,270,36);
  for(let i=0;i<18;i++)iceSpire(c,i*16,79,14,17+(i*29%37),true);
  p(0,79,270,63,'#164566');
  for(let i=0;i<88;i++)p(i*19%270,80+i*7%62,4+i%13,1,i%4?'#236086':'#468bb0');
  if(floor===1){
    p(41,54,3,36,'#694743');p(37,49,11,12,'#274358');p(39,51,7,8,'#78ffcf');
    for(let x=0;x<270;x+=5){
      const y=82+Math.round(7*Math.cos(x*.024));
      p(x,y,5,16+x%11,'#3b93b7');p(x,y,5,12,'#85dbef');p(x,y,5,7,'#e9faff');
      if(x%3===0)p(x,y+2+x%2,2,2,'#72acc6');
    }
  }else{
    caveOval(c,135,99,150,20,'#8ed8ef');
    caveOval(c,135,96,142,17,'#c1f4f8');
    if(floor===2){
      for(let x=0;x<160;x+=3){
        const y=95+Math.round(4*Math.cos(x*.23)+x*.07);
        p(80+x,y,5,2,'#296687');if(x%5===0)p(80+x,y-5,2,5,'#5da1bd');
      }
      for(const [x,color] of [[107,'#78ffcf'],[157,'#fff'],[207,'#ffe5a0']]){
        iceSpire(c,x,97,12,39,true);p(x-2,67,4,27,color);
      }
    }else if(floor===3){
      caveOval(c,136,94,60,13,'#327799');
      for(const x of [96,156,177]){
        p(x,86,3,15,'#83decf');p(x-3,92,10,2,'#c1f4f8');
      }
    }else if(floor===4){
      for(let i=0;i<4;i++)for(const s of [-1,1])iceSpire(c,144+s*(32+20*i),91+i*6,10+i*2,52+i*9,true);
      caveOval(c,144,59,13,12,'#ffe5a0');caveOval(c,144,54,13,12,'#164566');
    }else{
      caveOval(c,151,98,34,6,'#589bb8');caveOval(c,151,94,34,6,'#ebffff');
      if(!state.auroraCrystal){
        for(let i=0;i<7;i++)p(137+i*4,32,4,59,'rgba(172,255,243,.15)');
        const y=Math.round(62+Math.sin(t*2)*3);
        for(let j=-17;j<=17;j++){
          const w=10-Math.floor(Math.abs(j)*.55);
          p(151-w,y+j,w,1,'#53e4da');p(151,y+j,w,1,'#b5fff3');p(151-w,y+j,1,1,'#fff');
        }
      }
    }
  }
  for(let i=0;i<24;i++){
    const x=i*12,h=6+(i*13%18);
    for(let j=0;j<h;j++)p(x+(j>>2),j,12-(j>>1),1,j<h/2?'#23648a':'#59a6c9');
  }
  for(const x of [0,16,32,244,262])iceSpire(c,x,142,17,32+x%29,true);
  drawCaveSailor(c,{c:captainUnit()},floor===1?58:66,floor===1?86:98,t,0,false);
}

// 临时演出以主船为参考系，所有粒子由同一时间参数重绘。
function drawPenguinLeap(){
  const jump=penguinLeap;
  if(!jump||sealMotion.matches)return;
  const u=Math.min(1,jump.age),along=32*(u-.5);
  const x=boat.x+jump.dx+Math.cos(jump.a)*along,y=boat.y+jump.dy+Math.sin(jump.a)*along;
  if(!pointBoatClear(x,y,18))return;
  const height=4*u*(1-u)*56;
  ctx.save();ctx.translate(Math.round(x-cam.x),Math.round(y-cam.y));
  const p=cavePen(ctx),splash=jump.age<.5?jump.age:jump.age-.88;
  if(u<1){
    caveOval(ctx,0,0,9,2,'rgba(5,47,74,.38)');
    ctx.save();ctx.beginPath();ctx.rect(-22,-80,44,81);ctx.clip();
    ctx.translate(0,Math.round(29-height));
    ctx.rotate((u-.5)*.95);
    drawScarfPenguin(ctx,0,0,.8,true,1+u*16);
    ctx.restore();
  }
  if(splash>=0&&splash<.32){
    const v=splash/.32;
    ctx.globalAlpha=1-v*v;
    for(const side of [-1,1]){
      p(side*(7+v*11)-6,1,12,1,'#ddffff');
      p(side*(5+v*9)-4,3,8,1,'#72d4f9');
      for(let i=0;i<5;i++){
        const h=(6+i%3*5)*4*v*(1-v);
        p(side*(4+v*(6+i*5)),-h,2,2+i%2,i%2?'#76e0ff':'#edffff');
      }
    }
  }
  ctx.restore();
}
