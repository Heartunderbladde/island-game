function drawCaptainFigure(t,pose={key:'idle',frame:sailorFrame('idle',t)}){
  ctx.fillStyle='rgba(0,0,0,0.25)';ell(0,1,4,1.5);
  paintSailor(ctx,0,pose.key,pose.frame,0,0,1,1,false,false,true);
}
const HULL_STAGE_NAMES=['旧木汽船','加固修补艇','尾楼艇','铁甲加固艇','金边铁甲舰','撞角战舰','旧世工程舰','方舟旗舰'];
const SAIL_STAGE_NAMES=['旧亚麻帆','拼接补缀帆','潮汐条纹帆','双层副帆','青金风帆','辉煌多层帆','星辉符文帆','方舟圣帆'];
function hullStageName(level){return HULL_STAGE_NAMES[Math.max(0,Math.min(7,(level||1)-1))]}
function sailStageName(level){return SAIL_STAGE_NAMES[Math.max(0,Math.min(7,(level||1)-1))]}
const BOAT_HULL_L = [22, 27, 32, 37, 42, 47, 52, 56];
const BOAT_HULL_W = [14, 16, 18, 20, 22, 24, 26, 28];
function boatHullDims(hl){
  const i = Math.max(1, Math.min(8, Math.round(hl || 1))) - 1;
  return {L: BOAT_HULL_L[i], W: BOAT_HULL_W[i]};
}
function boatBayMetrics(L,W){
  const bw = Math.min(10, Math.max(4, Math.round(L*0.15))), bh = Math.max(3.5, W/2 - 2.5), cx = -L*0.14;
  return {cx, bw, bh, x0: cx-bw, x1: cx+bw, y0: -bh, y1: bh};
}
function boatHullPoly(L,W){
  const x0=-L/2,x1=L/2,hw=W/2;
  return [[x0,-hw+1],[x1-3,-hw],[x1+2,-hw+2],[x1+5,0],[x1+2,hw-2],[x1-3,hw],[x0,hw-1],[x0-2,hw-3],[x0-2,-hw+3]];
}


function drawBoatCockpitBay(hl,L,W){
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const m=boatBayMetrics(L,W),x0=m.x0,x1=m.x1,y0=m.y0,y1=m.y1,w=x1-x0,h=y1-y0;
  const rim=["#b58a5c","#d0a56a","#d6b06e","#9fb3c8","#d8b45a","#d8b45a","#c47d3a","#e8c86a"][hl-1]||"#b58a5c";
  ctx.save();ctx.fillStyle="rgba(138,94,52,0.72)";ctx.fillRect(Math.round(x0),Math.round(y0),Math.round(w),Math.round(h));ctx.restore();
  for(let y=Math.round(y0+3);y<y1-1;y+=3)R(x0+1,y,w-2,1,"rgba(60,38,20,.2)");
  R(x0,y0,w,1,rim);R(x0,y1-1,w,1,rim);
  R(x0,y0,1,h,rim);R(x1-1,y0,1,h,rim);
  const rc=hl>=5?"#ffe08a":"#f0dcb4";
  R(x0+1,y0+1,1,1,rc);R(x1-2,y0+1,1,1,rc);R(x0+1,y1-2,1,1,rc);R(x1-2,y1-2,1,1,rc);
}

function drawBoatHelmRail(hl,capX,capY,W){
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const cw=Math.min(13,W-2),cx0=Math.round(capX-cw/2),cy=Math.round(capY);
  const pal=[
    ["#7a5230","#4a2f1b","#e8c86a"],["#6b4a2c","#3e2817","#d8b45a"],
    ["#8a5d34","#4d3018","#f0d080"],["#4d5862","#2b343d","#c8d0d8"],
    ["#2c485a","#162b3b","#e8c86a"],["#46586c","#202b3a","#d8b45a"],
    ["#3b4d59","#1c2934","#e09a52"],["#2c5266","#14293a","#ffe08a"]
  ][hl-1]||["#7a5230","#4a2f1b","#e8c86a"];
  R(cx0,cy-1,cw,3,pal[0]);
  R(cx0,cy-1,cw,1,pal[2]);
  R(cx0,cy+1,cw,1,pal[1]);
  R(cx0+2,cy,1,1,pal[2]);R(cx0+cw-3,cy,1,1,pal[2]);
  R(Math.round(capX)-1,cy,3,1,pal[1]);R(Math.round(capX),cy,1,1,pal[2]);
}
function drawBoatHullArt(hl,L,W,t){
  const x0=-L/2,x1=L/2,hw=W/2;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const E=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ell(x,y,rx,ry)};
  const P=(pts,c,stroke='#201b1b')=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()};
  const body=(side,deck,trim)=>{
    P(boatHullPoly(L,W),side);
    R(x0+3,-hw+2,L-7,W-4,deck);
    R(x0+2,-hw+1,L-2,1,trim);R(x0+2,hw-2,L-2,1,trim);
    for(let x=Math.round(x0+5);x<x1-4;x+=5)R(x,-hw+3,1,W-6,'rgba(50,35,25,.18)');
  };
  const bay=boatBayMetrics(L,W),bayL=bay.x0,bayR=bay.x1,fx0=bayR+2,fw=Math.max(3,(x1-3)-fx0);
  ctx.save();
  if(hl===1){
    body('#3e2a1c','#9c6834','#c49a68');
    R(x0+1,-hw+2,2,W-4,'#2b211b');
    const st=Math.round(fx0+0.5);
    R(st,-2,3,4,'#6c7478');R(st,-2,3,1,'#9aa4aa');R(st+1,-4,2,2,'#424a50');
    R(Math.round(x1-5),hw-4,3,1,'#e8d4ac');R(Math.round(x1-5),hw-5,1,2,'#e8d4ac');
  }else if(hl===2){
    body('#3a2a20','#a87644','#d8ae72');
    for(const x of [Math.round(x0+4),Math.round(fx0+1),Math.round(x1-5)]){R(x,-hw,1,W,'#4d5660');R(x+1,-hw+1,1,W-2,'#8a939a')}
    R(Math.round(x0+5),-hw+3,3,2,'#e0b46a');R(Math.round(x0+6),-hw+2,1,4,'#e0b46a');
    R(Math.round(fx0),-hw+3,3,3,'#7a4f2a');R(Math.round(fx0)+1,-hw+4,2,1,'#c99b5b');
    const bx=Math.round(Math.min(x1-5,fx0+fw*0.55));E(bx,hw-4,2,2,'#6d4424');R(bx-1,hw-5,2,1,'#c8a46a');
    R(x0+4,hw-2,Math.max(4,Math.round(L*0.2)),1,'#4a8ad1');
    R(x1-1,-2,2,4,'#69737b');
    R(x0+2,-1,2,2,'#3d2a1b');R(x0+2,0,1,1,'#8fd3ff');
  }else if(hl===3){
    body('#3a2a1d','#aa7c4c','#ddb673');
    const cw3=Math.max(4,Math.min(8,Math.round(bayL-x0)-1));
    R(x0+2,-hw+2,cw3,W-4,'#7a5230');R(x0+1,-hw+1,cw3+1,1,'#b08050');
    R(x0+3,-3,cw3-1,2,'#8fd3ff');R(x0+3,1,cw3-1,2,'#8fd3ff');
    R(x0+4,-hw+1,2,1,'#5d3d24');R(x0+5,-hw-1,3,2,'#d64545');
    R(x1-6,-hw+2,4,W-4,'#6a4a2a');R(x1-6,-hw+2,4,1,'#c99b5b');
    for(let x=Math.round(fx0);x<x1-3;x+=Math.max(4,Math.round(L/8)))R(x,hw-1,1,1,'#d8b45a');
    R(x1-2,-2,3,4,'#d8b45a');E(x0+1,0,2,2,'#ffd76a');
  }else if(hl===4){
    body('#252c34','#4d5862','#78848f');
    for(const x of [Math.round(x0+5),Math.round(fx0+1),Math.round(x1-6)]){R(x,-hw,3,W,'#343d47');for(const y of [-hw+1,0,hw-2])R(x+1,y,1,1,'#b8c4cc')}
    const cw4=Math.max(5,Math.round(Math.min(12,fw-2))),cx4=Math.round(fx0+(fw-cw4)/2);
    R(cx4,-5,cw4,10,'#39424c');R(cx4,-6,cw4,1,'#8a96a2');
    R(cx4+1,-4,2,2,'#8fd3ff');R(cx4+cw4-3,-4,2,2,'#8fd3ff');R(cx4+1,2,2,2,'#8fd3ff');R(cx4+cw4-3,2,2,2,'#8fd3ff');
    const st4=Math.round(Math.min(x1-4,cx4+cw4-4));R(st4,-hw-2,3,5,'#4c555f');R(st4,-hw-3,3,1,'#aab4bd');
    E(x1-5,hw-2,2.5,2.5,'#e05242');E(x1-5,hw-2,1.2,1.2,'#f2ead8');R(x1,-3,3,6,'#7d8892');
    for(let x=Math.round(x0+3);x<x1-2;x+=4)R(x,hw-1,2,1,'#c8d0d8');
  }else if(hl===5){
    body('#162b3b','#2c485a','#d8b45a');
    R(x0+1,-hw,L,1,'#e8c86a');R(x0+1,hw-1,L,1,'#e8c86a');
    const cw5=Math.max(8,Math.round(Math.min(14,fw-2))),cx5=Math.round(fx0+(fw-cw5)/2);
    R(cx5,-5,cw5,10,'#233f52');R(cx5-1,-6,cw5+2,2,'#d8b45a');
    R(cx5+2,-3,3,3,'#ffe59a');R(cx5+cw5-5,-3,3,3,'#ffe59a');R(cx5+2,2,3,2,'#5ad6d0');R(cx5+cw5-5,2,3,2,'#5ad6d0');
    for(const x of [cx5+1,cx5+cw5-4]){R(x,-hw-3,3,5,'#3b444c');R(x,-hw-4,3,1,'#d8b45a')}
    for(const x of [Math.round(x0+5),Math.round(fx0+1),Math.round(x1-8)]){R(x,hw-1,3,1,'#1a2028');R(x,hw-2,2,1,'#d8b45a')}
    ctx.save();ctx.globalAlpha=.25+.15*Math.sin(t*3);E(x0,0,4,4,'#ffd76a');ctx.restore();R(x0-1,-1,2,2,'#ffe59a');
  }else if(hl===6){
    body('#202b3a','#46586c','#9fb3c8');
    P([[x1+1,-3],[x1+11,0],[x1+1,3],[x1+3,0]],'#d8b45a','#3b2c1b');
    R(x0+2,-hw+1,L-4,1,'#d8b45a');R(x0+2,hw-2,L-4,1,'#d8b45a');
    const sxA=Math.round(-L*0.24),sxB=Math.round(L*0.26);
    for(const y of [-hw-2,hw+1]){P([[sxA,y],[sxB,y],[sxB+3,y+1],[sxA,y+2]],'#34495d');R(sxA+3,y+1,sxB-sxA-3,1,'#d8b45a')}
    const cw6=Math.max(7,Math.round(Math.min(13,fw-3))),cx6=Math.round(fx0+(fw-cw6)/2);
    R(cx6,-5,cw6,10,'#2e4257');R(cx6-1,-6,cw6+2,2,'#6f879c');R(cx6+2,-3,3,3,'#8fe8ff');
    if(cw6>9)R(cx6+cw6-5,-3,3,3,'#8fe8ff');R(cx6+2,2,3,2,'#8fe8ff');
    const fl6=Math.round(L*0.3);R(fl6,-hw-4,1,6,'#5d3d24');R(fl6+1,-hw-4,5,3,'#d64545');R(fl6+1,-hw-2,3,2,'#ffd76a');
    R(x1-2,-4,3,8,'#d8b45a');
  }else if(hl===7){
    body('#1c2934','#3b4d59','#c47d3a');
    const wx0=Math.round(-L*0.24),wx1=Math.round(L*0.2);
    for(const y of [-hw-4,hw+1]){P([[wx0,y],[wx1,y],[wx1+4,y+1],[wx0+4,y+3],[wx0,y+2]],'#2b5666','#5ad6d0');R(wx0+4,y+1,wx1-wx0-6,1,'#5ad6d0')}
    R(x0+3,-1,L-6,2,'#c47d3a');R(Math.round(bayL-3),-hw+2,2,W-4,'#c47d3a');
    const cw7=Math.max(8,Math.round(Math.min(12,fw-3))),cx7=Math.round(fx0+(fw-cw7)/2);
    R(cx7,-5,cw7,10,'#263b48');R(cx7-1,-6,cw7+2,1,'#c47d3a');E(cx7+Math.round(cw7/2),0,4,4,'#d8b45a');E(cx7+Math.round(cw7/2),0,2,2,'#384b55');
    R(cx7+1,-2,2,4,'#6ff5e8');
    R(x1+3,-1,11,2,'#8b5a2b');R(x1+12,-2,4,3,'#d8b45a');
    ctx.save();ctx.globalAlpha=.14+.05*Math.sin(t*3);P([[x1+14,-1],[x1+Math.round(L*0.6),-6],[x1+Math.round(L*0.6),6],[x1+14,1]],'#ffe59a');ctx.restore();
    for(let i=0;i<3;i++){const p=(t*.7+i*.33)%1;ctx.save();ctx.globalAlpha=(1-p)*.35;E(x0-p*14,-2-p*6,2.5+p*3.5,2+p*2.5,'#d8e4e8');ctx.restore()}
  }else{
    ctx.save();for(let i=0;i<5;i++){const p=(t*.8+i*.2)%1;ctx.globalAlpha=(1-p)*.6;E(x0-p*22,(i-2)*2.5,2,1,'#6ff5e8')}ctx.restore();
    body('#101c2b','#20384a','#e8c86a');
    const wx0=Math.round(-L*0.26),wx1=Math.round(L*0.2);
    for(const y of [-hw-5,hw+2]){P([[wx0,y],[wx1,y],[wx1+5,y+1],[wx0+7,y+4],[wx0,y+2]],'#17364a','#d8b45a');R(wx0+4,y+1,wx1-wx0-4,1,'#6ff5e8')}
    R(x0+1,-hw,L,1,'#ffe08a');R(x0+1,hw-1,L,1,'#ffe08a');
    const coreX=Math.round(fx0+fw*0.42);
    for(const x of [Math.round(x0+4),Math.round(coreX-8),Math.round(coreX+6)]){R(x,-4,4,2,'#64f4e8');R(x,3,4,1,'#64f4e8')}
    ctx.save();ctx.globalAlpha=.3+.15*Math.sin(t*4);E(coreX,0,7,6,'#5ff5e8');ctx.restore();E(coreX,0,4,3,'#d8ffff');E(coreX,0,2,1.5,'#ffffff');
    P([[x1,-3],[x1+9,-2],[x1+12,0],[x1+9,2],[x1,3],[x1+3,0]],'#e8c86a');E(x1+6,0,2,2,'#fff0a0');
    for(const [x,col] of [[Math.round(x0+4),'#e05242'],[Math.round(x0+8),'#5ad6d0'],[Math.round(x0+12),'#ffd76a']]){R(x,-hw-4,1,6,'#d8b45a');R(x+1,-hw-4+Math.round(Math.sin(t*5+x)),4,2,col)}
  }
  drawBoatCockpitBay(hl,L,W);
  ctx.restore();
}

function drawBoatSailArt(sl,L,W,t){
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const E=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ell(x,y,rx,ry)};
  const panel=(x,w,len,col,trim)=>{
    x=Math.round(x);w=Math.round(w);len=Math.round(len);
    const y=-Math.floor(len/2);
    R(x-1,y-2,1,len+4,'#5d3d24');
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y+1);ctx.lineTo(x+w,y+len-2);ctx.lineTo(x+w-1,y+len);ctx.lineTo(x+1,y+len-1);ctx.lineTo(x,y+len-2);ctx.closePath();
    ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#4d3f30';ctx.lineWidth=1;ctx.stroke();
    R(x,y,w,1,trim);R(x,y+len-2,w,1,trim);R(x,y,1,len-1,trim);
  };
  const bay=boatBayMetrics(L,W),x1=L/2;
  let ox=0,mainX=0,mainLen=0;
  ctx.save();
  if(sl===1){
    const defs=[[0,4,1.15,'#cbb996','#9d8b6d']],lDx=-1,rDx=4;
    ox=Math.round(Math.min(x1-3-rDx,Math.max(bay.x1+2-lDx,L*0.12)));
    const [dx,w,lf,col,tr]=defs[0];mainX=ox+dx;mainLen=Math.round(W*lf);panel(mainX,w,mainLen,col,tr);
    const y0=-Math.floor(mainLen/2);R(mainX+1,y0+3,2,2,'#e8dcc0');R(mainX+1,y0+mainLen-6,2,3,'#8f7d60');
  }else if(sl===2){
    mainX=ox;const lDx=-1,rDx=5;ox=Math.round(Math.min(x1-3-rDx,Math.max(bay.x1+2-lDx,L*0.12)));mainX=ox;
    mainLen=Math.round(W*1.12);panel(mainX,5,mainLen,'#eee4cf','#b8a786');
    const y0=-Math.floor(mainLen/2);R(mainX+1,y0+3,3,1,'#b8a786');R(mainX+1,y0+mainLen-4,3,1,'#b8a786');R(mainX+1,y0+mainLen-7,3,3,'#d8c8a8');
  }else if(sl===3){
    const lDx=-1,rDx=5;ox=Math.round(Math.min(x1-3-rDx,Math.max(bay.x1+2-lDx,L*0.12)));mainX=ox;
    mainLen=Math.round(W*1.1);panel(mainX,5,mainLen,'#f2ead8','#4a8ad1');
    const y0=-Math.floor(mainLen/2);R(mainX,y0+2,5,2,'#4a8ad1');R(mainX,y0+mainLen-4,5,2,'#4a8ad1');R(mainX+2,-2,1,4,'#4a8ad1');
  }else if(sl===4){
    const lDx=-1,rDx=10;ox=Math.round(Math.min(x1-2-rDx,Math.max(bay.x1+2-lDx,L*0.14)));mainX=ox;
    mainLen=Math.round(W*1.0);const lenB=Math.round(W*0.55);panel(mainX,5,mainLen,'#f2ead8','#4a8ad1');panel(mainX+7,3,lenB,'#e8dfc9','#4a8ad1');
    const y0=-Math.floor(mainLen/2);R(mainX,y0+2,5,2,'#4a8ad1');R(mainX,y0+mainLen-4,5,2,'#4a8ad1');R(mainX+2,-2,1,4,'#4a8ad1');R(mainX+8,-1,1,2,'#4a8ad1');
  }else if(sl===5){
    const lDx=-1,rDx=11;ox=Math.round(Math.min(x1-2-rDx,Math.max(bay.x1+2-lDx,L*0.15)));mainX=ox;
    mainLen=Math.round(W*0.95);const lenB=Math.round(W*0.58);panel(mainX,5,mainLen,'#3c9fb0','#e8c86a');panel(mainX+7,4,lenB,'#d8b45a','#fff0a0');
    R(mainX+1,-Math.floor(mainLen/2)+3,1,mainLen-6,'#9fe5dc');R(mainX+8,-Math.floor(lenB/2)+2,1,lenB-4,'#fff2c8');
    R(mainX-1,Math.floor(mainLen/2)-1,2,5,'#2f7f92');R(mainX+6,Math.floor(lenB/2)-1,2,5,'#d8b45a');
  }else if(sl===6){
    const lDx=-1,rDx=17;ox=Math.round(Math.min(x1-1-rDx,Math.max(bay.x1+2-lDx,L*0.15)));mainX=ox+6;
    const l1=Math.round(W*0.8);mainLen=Math.round(W*0.95);const l3=Math.round(W*0.58);
    panel(ox,4,l1,'#f5efe2','#e8c86a');panel(mainX,5,mainLen,'#f5efe2','#4aa8c8');panel(ox+13,4,l3,'#e8d7a6','#d8b45a');
    R(mainX+2,-5,2,10,'#d8b45a');R(mainX,-1,5,3,'#d8b45a');R(mainX+2,-6,1,2,'#fff6c8');
    R(ox-1,Math.floor(l1/2)-1,2,5,'#4aa8c8');R(ox+12,Math.floor(l3/2)-1,2,5,'#e8c86a');
  }else if(sl===7){
    const lDx=-1,rDx=19;ox=Math.round(Math.min(x1-rDx,Math.max(bay.x1+2-lDx,L*0.15)));mainX=ox+7;
    const l1=Math.round(W*0.85);mainLen=Math.round(W*0.96);const l3=Math.round(W*0.64);
    ctx.save();ctx.globalAlpha=.16+.08*Math.sin(t*4);E(mainX+2,0,11,Math.round(W*0.62),'#5ff5e8');ctx.restore();
    panel(ox,5,l1,'#263a68','#6ff5e8');panel(mainX,5,mainLen,'#2c4275','#d8b45a');panel(ox+15,4,l3,'#263a68','#6ff5e8');
    R(mainX+2,-6,2,12,'#6ff5e8');R(mainX,-1,5,2,'#d8b45a');
    for(const [x,y] of [[ox+2,-4],[ox+16,-3],[ox+3,5],[ox+16,4]])R(x,y,1,1,'#fff6c8');
    R(mainX,Math.floor(-mainLen/2)+2,1,mainLen-4,'rgba(111,245,232,.5)');
  }else{
    const lDx=-1,rDx=24;ox=Math.round(Math.min(x1-3-rDx,Math.max(bay.x1+2-lDx,L*0.15)));mainX=ox+6;
    mainLen=Math.round(W*1.0);const l1=Math.round(W*0.86),l3=Math.round(W*0.92),l4=Math.round(W*0.55);
    ctx.save();for(let i=0;i<6;i++){const p=(t+i*.17)%1;ctx.globalAlpha=(1-p)*.8;E(ox-2-p*22,-10+i*4,1.5,1.5,i%2?'#6ff5e8':'#ffe59a')}ctx.restore();
    panel(ox,4,l1,'#f7f4e8','#e8c86a');panel(mainX,5,mainLen,'#e9fbf7','#e8c86a');panel(ox+13,5,l3,'#d8f3ee','#d8b45a');panel(ox+20,4,l4,'#f7f4e8','#e8c86a');
    R(mainX+2,-8,2,16,'#d8b45a');R(mainX-1,-2,8,3,'#5ad6d0');R(mainX+3,-6,2,2,'#ffffff');R(mainX+8,-5,2,2,'#6ff5e8');R(mainX+15,-3,2,4,'#5ad6d0');
    R(ox-1,Math.floor(l1/2)-1,2,6,'#5ad6d0');R(mainX-1,Math.floor(mainLen/2)-1,2,6,'#e8c86a');R(ox+19,Math.floor(l4/2)-1,2,5,'#5ad6d0');
  }
  const mastX=mainX-1,topY=-Math.floor(mainLen/2)-5;
  R(mastX,topY-2,1,6,'#5d3d24');
  const fc=['#d64545','#4a8ad1','#4a8ad1','#4aa8c8','#2f8fa0','#d8b45a','#6ff5e8','#ffd76a'][sl-1]||'#d64545';
  R(mastX+1,topY-2,4+(sl>4?1:0),2,fc);if(sl>=4)R(mastX+2,topY,3,1,fc);
  ctx.restore();
}
// 主船随船血条：始终显示在船体上方，低血变黄/红；漏水时描边转为红橙色
function drawBoatHealthBar(bx, by, L, W, angle){
  const max = Math.max(1, maxHp());
  const hp = Math.max(0, Math.min(max, boat.hp));
  const ratio = Math.max(0, Math.min(1, hp / max));
  const bw = Math.round(Math.max(32, Math.min(48, L * 0.9)));
  const bh = 5;
  const topExtent = (L/2)*Math.abs(Math.sin(angle)) + (W*0.62)*Math.abs(Math.cos(angle));
  const x = Math.round(bx - bw/2);
  const y = Math.round(by - topExtent - 16);
  worldLabel(Math.ceil(hp) + '/' + max, bx, y - 4, '#fff5df', 6);
  ctx.save();
  ctx.fillStyle = 'rgba(3,10,18,.9)';
  ctx.fillRect(x - 2, y - 2, bw + 4, bh + 4);
  ctx.fillStyle = '#1a2b3a';
  ctx.fillRect(x, y, bw, bh);
  const fillW = Math.max(0, Math.round(bw * ratio));
  ctx.fillStyle = ratio > .55 ? '#5ee05a' : ratio > .3 ? '#ffc857' : '#ff5f56';
  ctx.fillRect(x, y, fillW, bh);
  if(fillW > 0){ ctx.fillStyle = 'rgba(255,255,255,.24)'; ctx.fillRect(x, y, fillW, 1); }
  ctx.strokeStyle = boat.leak ? '#ff7a5e' : 'rgba(232,214,160,.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - .5, y - .5, bw + 1, bh + 1);
  ctx.restore();
}
function drawMainWake(p){
  const age=1-p.life/.7;
  const spread=Math.round(p.width*.29+age*(5+6*p.strength));
  ctx.save();
  ctx.translate(Math.round(p.x-cam.x),Math.round(p.y-cam.y));
  ctx.rotate(p.angle);
  ctx.globalAlpha*=p.strength*(1-age);
  ctx.fillStyle='#91e0f5';
  ctx.fillRect(-2,-1,3,2);
  for(const side of [-1,1]){
    ctx.fillRect(-4,side*spread-1,5,2);
    ctx.fillStyle='#e6fcff';
    ctx.fillRect(-2,side*(spread+1),3,1);
    ctx.fillStyle='#91e0f5';
    ctx.fillRect(-6,side*(spread-2),2,1);
  }
  ctx.restore();
}
function bowFoamStrength(){
  const speed=state.docked||boarding?0:Math.hypot(boat.vx,boat.vy);
  // 最后一段尾迹的余波同时控制停船时船首消散，不再产生新水滴。
  const last=wake[wake.length-1];
  return Math.max(mainWakeStrength(speed),last?last.strength*last.life/.7:0);
}
function drawBowFoam(L,W,t){
  const power=bowFoamStrength();
  if(power<=0)return;
  ctx.save();
  ctx.globalAlpha*=power;
  const bow=L/2+5, edge=W/2+Math.round((W-14)/7);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);
    // 沿尖船首向两舷展开，水线和飞沫都在船体下方。
    ctx.beginPath();
    ctx.moveTo(bow-3,0);ctx.lineTo(bow+1,0);
    ctx.quadraticCurveTo(bow+1,edge+4,L*.15,edge+2);
    ctx.lineTo(-L*.33,edge+1);ctx.lineTo(L*.15,edge-1);
    ctx.closePath();ctx.fillStyle='rgba(122,222,248,.72)';ctx.fill();
    for(let i=0;i<6;i++){
      const u=(t*(.76+.62*power)+i/6+(side===1 ? .13 : 0))%1;
      const x=Math.round(bow+1-(bow+L*.32)*u*u);
      const y=Math.round(Math.min(1,u*2.3)*(edge+1));
      ctx.fillStyle=u<.63?'#f1ffff':'#a2e8ff';
      ctx.fillRect(x-2,y,3,u<.55?2:1);
      if(i%2===0 && u<.78){
        const spray=Math.round(1+Math.sin(u*4)*power*5);
        ctx.fillRect(x-1,y+spray,1,1);
        ctx.fillRect(x-4,y+spray+1,2,1);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
function drawBoat(t){
  const bob=state.docked?Math.sin(t*2):0,bx=Math.round(boat.x-cam.x),by=Math.round(boat.y-cam.y+bob);
  const hl=state.up.hull,sl=state.up.sail,{L,W}=boatHullDims(hl);
  const hullAngle=Number.isFinite(boat.angle)?boat.angle:0;
  ctx.save();ctx.globalAlpha=.24;ctx.fillStyle='#06243f';ell(bx,by+W*0.28,L*.56,W*.74);ctx.restore();
  ctx.save();ctx.translate(bx,by);ctx.rotate(hullAngle);
  drawBowFoam(L,W,t);
  drawBoatHullArt(hl,L,W,t);
  drawBoatSailArt(sl,L,W,t);
  const cn=state.up.cannon;
  if(cn>0){
    const n=Math.min(3,1+Math.floor((cn-1)/2)),gap=Math.max(4,Math.round(L*0.09));
    for(let i=0;i<n;i++){
      const cx=Math.round(L*0.12)+i*gap;
      ctx.fillStyle='#1a2028';ctx.fillRect(cx-1,Math.round(W/2-3),4,3);
      ctx.fillStyle='#3a3a42';ctx.fillRect(cx,Math.round(W/2-3),2,2);
      ctx.fillStyle='#22222a';ctx.fillRect(cx,Math.round(W/2-1),2,2);ctx.fillStyle='#b0b0b8';ctx.fillRect(cx,Math.round(W/2-3),2,1);
      if(lastFireT>0){ctx.fillStyle='#ffd94a';ctx.fillRect(cx-1,Math.round(W/2+1),3,2);ctx.fillStyle='#ff8a3a';ctx.fillRect(cx,Math.round(W/2+3),1,1)}
    }
  }
  if(boat.leak){ctx.fillStyle='rgba(80,160,230,.8)';ctx.fillRect(Math.round(-L/2+2),Math.round(W/2-2),3,2);ctx.fillRect(Math.round(-L/2+4),Math.round(W/2),1,2)}
  ctx.fillStyle='#7a5230';ctx.fillRect(Math.round(-L/2-5),Math.round(W/2-2),6,3);
  ctx.restore();
  const capAshore=!!(state.docked&&crew.find(c=>c&&c.isCaptain&&!c.aboard&&!c.rallyBoarded));
  const bay=boatBayMetrics(L,W),capLocalX=bay.cx,cs=1;
  const capX=Math.round(bx+capLocalX*Math.cos(hullAngle)-2.5*cs),capY=Math.round(by+capLocalX*Math.sin(hullAngle)+7.5*cs);
  if(!capAshore){
    ctx.save();ctx.translate(capX,capY);ctx.scale(cs,cs);drawCaptainFigure(t);ctx.restore();
  }
  drawBoatHelmRail(hl,capX,capY,W);
  if(!capAshore){ const labelY=Math.round(by+(L/2)*Math.abs(Math.sin(hullAngle))+(W/2)*Math.abs(Math.cos(hullAngle))+14);worldLabel(captainDisplayName(),bx,labelY,'#ffe08a',6); }
  drawBoatHealthBar(bx, by, L, W, hullAngle);
}
function drawShip(s, t){
  const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y + Math.sin(t*2 + s.seed));
  ctx.save();
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#06243f';
  ell(x, y+5, 13, 5);
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle);
  if(s.state!=='idle' && !(s.waitT>0)){
    const wave=Math.round(t*20)%5;
    ctx.fillStyle='rgba(185,237,247,.76)';
    for(const side of [-1,1]){
      ctx.fillRect(-14-wave,side*4,5,1);
      ctx.fillRect(-20-wave,side*6,3,1);
    }
  }
  // 船体描边与船壳
  ctx.fillStyle = '#1c1718'; ctx.fillRect(-9, -3, 18, 7); ctx.fillRect(9, -2, 3, 5);
  ctx.fillStyle = '#4a3a2a'; ctx.fillRect(-8, -2, 16, 5);
  ctx.fillStyle = '#6a5238'; ctx.fillRect(-7, -1, 13, 3);
  ctx.fillStyle = '#c8a46a'; ctx.fillRect(-6, -1, 11, 1);
  ctx.fillStyle = '#2a2220'; ctx.fillRect(-9, 3, 18, 1);
  // 甲板货箱
  ctx.fillStyle = '#7a5a30'; ctx.fillRect(-5, 0, 3, 3); ctx.fillRect(-1, 0, 3, 3); ctx.fillRect(3, 0, 3, 3);
  ctx.fillStyle = '#b08040'; ctx.fillRect(-5, 0, 3, 1); ctx.fillRect(-1, 0, 3, 1); ctx.fillRect(3, 0, 3, 1);
  // 桅杆与帆
  ctx.fillStyle = '#3e2e1e'; ctx.fillRect(-1, -12, 2, 13);
  ctx.fillStyle = '#e8dec8'; ctx.fillRect(-5, -10, 9, 7);
  ctx.fillStyle = '#f6f0df'; ctx.fillRect(-4, -10, 6, 4);
  ctx.fillStyle = '#4a8ad1'; ctx.fillRect(-5, -7, 9, 1);
  ctx.fillStyle = '#c8bca4'; ctx.fillRect(-5, -4, 9, 1);
  ctx.fillStyle = '#5a4632'; ctx.fillRect(-6, -11, 11, 1);
  // 红旗
  ctx.fillStyle = '#d64545'; ctx.fillRect(-1, -15, 4, 2);
  ctx.fillStyle = '#ffd97a'; ctx.fillRect(0, -15, 1, 1);
  // 船员
  if(s.crew > 0){
    ctx.fillStyle = '#2a3a5a'; ctx.fillRect(-4, -4, 2, 2);
    ctx.fillStyle = '#f0c090'; ctx.fillRect(-4, -5, 1, 1);
    ctx.fillStyle = '#3f6fd1'; ctx.fillRect(-4, -4, 2, 1);
  }
  // 侧舷炮
  if(s.crew > 0){
    ctx.fillStyle = '#2a2a32'; ctx.fillRect(-6, 3, 3, 2); ctx.fillRect(3, 3, 3, 2);
    ctx.fillStyle = '#8a8a92'; ctx.fillRect(-6, 3, 3, 1); ctx.fillRect(3, 3, 3, 1);
  }
  if((s.fireT || 0) > 1.55){
    ctx.fillStyle = '#ffe06a';
    ctx.fillRect(-8, 5, 3, 2); ctx.fillRect(5, 5, 3, 2);
    ctx.fillStyle = 'rgba(255,180,80,0.8)';
    ctx.fillRect(-7, 7, 1, 1); ctx.fillRect(6, 7, 1, 1);
  }
  if(s.leak){
    ctx.fillStyle = 'rgba(90,170,240,' + (0.6 + Math.abs(Math.sin(t*5 + s.seed))*0.3).toFixed(2) + ')';
    ctx.fillRect(-7, 4, 5, 1); ctx.fillRect(-5, 5, 1, 1);
  }
  if((s.alertT || 0) > 0){
    ctx.fillStyle = 'rgba(255,60,60,0.12)';
    ctx.fillRect(-9, -4, 18, 8);
  }
  ctx.restore();
  // 血条与船名
  if(typeof s.hp === 'number'){
    const w = 24, by = Math.round(y - 22);
    const delivery=s.state==='sail' && s.captain && s.leg==='toB';
    worldLabel((s.name || '货船')+(delivery?' · 送往船长':''),x,by-3,delivery?'#ffe5a0':'#dbe8f4',6);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - w/2 - 1, by - 1, w + 2, 4);
    ctx.fillStyle = '#5a1a1a'; ctx.fillRect(x - w/2, by, w, 2);
    ctx.fillStyle = s.leak ? '#ffb04a' : '#5ee05a';
    ctx.fillRect(x - w/2, by, Math.max(1, Math.round(w * Math.max(0, s.hp) / Math.max(1, s.maxHp))), 2);
  }
}
