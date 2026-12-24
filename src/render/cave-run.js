// 复用战斗画布的 270×142 坐标。远岩、矿道与近景按不同速度掠过。
function cavePen(c){
  return (x,y,w,h,color)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
}
function caveOval(c,x,y,w,h,color){
  const rect=cavePen(c);
  for(let j=-h;j<=h;j++){
    const half=Math.round(w*Math.sqrt(1-j*j/((h+1)*(h+1))));
    rect(x-half,y+j,half*2+1,1,color);
  }
}
function caveTorch(c,x,y,t){
  const p=cavePen(c),s=Math.round(1.5*Math.sin(t*8+x));
  for(let i=4;i>0;i--)caveOval(c,x,y-3,i*5+s,i*5,'rgba(251,141,51,.065)');
  p(x-2,y+2,5,9,'#261b1c');p(x,y,1,9,'#c2773b');
  p(x-3,y,7,3,'#482d25');p(x-2,y,5,1,'#d7964b');
  p(x-2,y-5,5,5,'#e96828');p(x-1,y-8+s,3,6,'#ffac37');
  p(x+s,y-10+s,1,4,'#ffe473');p(x-1,y-4,3,4,'#ffdf5f');p(x,y-3,1,3,'#fffad0');
  for(let i=0;i<3;i++)p(x+Math.sin(i*3+t*3)*3,y-6-((t*9+i*5)%15),1,1,'#ffbd57');
}
function caveCrystal(c,x,y,size){
  const p=cavePen(c);
  for(let i=-1;i<2;i++){
    const h=size-(i?5:0);
    for(let j=0;j<h;j++){
      const dx=x+i*(4+j*.28),w=Math.min(3,h-j);
      p(dx-w,y-j,w+1,1,'#18869c');p(dx,y-j,w,1,'#52d0cf');
      if(j>h*.55)p(dx,y-j,1,1,'#bcf6e6');
    }
  }
}
function drawCaveLandscape(c,t){
  const p=cavePen(c),r=caveRun,walking=r.phase==='walk',m=walking?r.walk:0;
  const palette=[['#183950','#2e5060','#42677a'],['#113845','#27515b','#386e75'],
    ['#263241','#4c4948','#716054'],['#28283a','#4a3942','#75504b']][r.floor-1];
  const [rock,ground,edge]=palette;
  p(0,0,270,142,'#0b1c2c');
  // 层叠的石拱、远处的入口与残破石阶。
  for(let i=0;i<16;i++){
    const x=i*22-25-(m*2)%22,h=10+Math.floor(hash(i,7)*28);
    p(x,0,22,h,rock);p(x+3,h,12,7,rock);p(x+6,h+6,5,5,rock);
    p(x,64-h,9,h,'#102c3e');p(x+2,59-h,4,5,'#102c3e');
  }
  const gate=Math.round(135+Math.sin(m*.28)*31);
  for(let i=0;i<5;i++){
    const w=20+i*6;
    p(gate-w,19+i*6,2*w,52-i*6,rock);
    p(gate-w+3,22+i*6,2*w-6,47-i*6,'#051521');
  }
  for(let i=0;i<10;i++){
    const h=6+Math.floor(hash(i,r.floor)*18);
    p(gate-18+4*i,23,3,h,'#112b39');
  }
  for(const side of [-1,1]){
    const x=gate+side*37;
    for(let i=0;i<6;i++){
      p(x-5,34+i*6,10,5,ground);p(x+(side<0?3:-5),34+i*6,2,5,edge);
    }
    caveTorch(c,x,50,t);
  }
  for(let i=0;i<6;i++){
    p(gate-19-i*5,54+i*3,38+i*10,3,rock);
    p(gate-19-i*5,54+i*3,38+i*10,1,ground);
  }
  p(0,70,270,72,rock);
  for(let i=0;i<18;i++){
    const x=(i*23+370-Math.floor(m*8))%370-32;
    const h=Math.round(hash(i,17)*8);
    p(x,70-h,23,h+3,rock);p(x+2,69-h,16,2,ground);
  }
  // 水洼和岩层断面。
  for(let i=0;i<168;i++){
    const x=(Math.floor(hash(i,1)*330)+660-Math.floor(m*15))%330-30;
    const y=76+Math.floor(hash(1,i)*58),w=2+Math.floor(hash(45,i)*16);
    p(x,y,w,i%3?1:2,i%4?ground:'#102434');
    if(i%6===0)p(x+1,y-1,Math.ceil(w*.55),1,edge);
  }
  for(let i=0;i<4;i++){
    const x=(75+i*91+700-Math.floor(m*15))%350-40,y=112+i%2*9;
    caveOval(c,x,y,25,4,'#0b283e');caveOval(c,x,y-1,21,3,'#15506a');
    for(let j=0;j<5;j++)p(x-18+j*7+Math.sin(t*2+j)*2,y-2+j%3,4,1,j%2?'#5296a7':'#84c2c1');
  }
  // 左右石壁上的矿脉、承重木架与悬垂钟乳石。
  for(const side of [-1,1]){
    c.save();c.translate(side<0?0:270,0);c.scale(-side,1);
    for(let i=0;i<6;i++){
      const x=i*14-4,h=35+Math.round(hash(i,r.floor)*21);
      p(x,0,14,h,rock);p(x,h-2,10,10,rock);
      p(x+1,h-12,2,18,ground);p(x+4,h+6,4,6,rock);
    }
    for(let i=0;i<9;i++){
      const x=i*6-3,y=37+Math.floor(hash(i,3)*20);
      p(x,y,10,42-i,rock);p(x+1,y,9,4,ground);p(x+3,y,6,1,edge);
    }
    p(13,14,6,68,'#302523');p(14,14,2,65,'#895332');p(17,14,1,62,'#553327');
    for(let i=0;i<16;i++)p(17+i,33-i,4,6,i%3?'#613a28':'#714730');
    p(0,13,57,5,'#62422f');p(0,13,57,1,'#aa7650');
    for(const y of [28,61]){p(12,y,8,3,'#2f3a43');p(13,y,6,1,'#788997')}
    caveTorch(c,22,55,t);
    caveCrystal(c,50,71,14);caveCrystal(c,7,98,20);
    c.restore();
  }
  for(let i=0;i<34;i++){
    const x=(i*10+680-Math.floor(m*6))%340-16,h=4+Math.floor(hash(i,r.floor)*15);
    p(x,0,11,h,'#071521');p(x+1,h,7,4,'#071521');
    if(i%3){
      p(x+3,h+4,4,6,'#071521');p(x+4,h+10,2,7,'#071521');
      p(x+6,h+3,1,7,rock);
    }
  }
  for(let i=0;i<36;i++){
    const x=(i*10+720-Math.floor(m*26))%360-18,h=5+Math.floor(hash(i,33)*10);
    p(x,142-h,15,h,'#071521');p(x+4,140-h,8,2,'#0c2230');
    if(i%6===2)caveCrystal(c,x+6,142-h,11);
  }
  if(walking && r.floor===3){
    for(let i=0;i<19;i++)p(i*16-(m*15)%16,98,5,10,'#805437');
    for(const y of [99,105]){p(0,y,270,2,'#192633');p(0,y,270,1,'#b29775')}
  }
}
function drawCaveChest(c,open,final,t){
  c.save();c.translate(135,96);if(final)c.scale(1.25,1.25);
  const p=cavePen(c);
  caveOval(c,0,1,26,5,'#10202c');
  for(let i=0;i<3;i++){p(-21-i*2,-i*3,42+i*4,3,'#273342');p(-21-i*2,-i*3,42+i*4,1,'#697580')}
  const y=open?-33:-25;
  p(-16,y+3,32,12,'#291e1b');p(-14,y,28,4,'#684124');p(-13,y+1,26,2,'#ffce5f');
  p(-14,y+4,28,9,open?'#4a2922':'#bd5b29');
  for(const x of [-12,9])p(x,y+2,3,12,'#f7c454');
  if(open){
    for(let i=0;i<23;i++)p(-13+Math.round(hash(i,6)*23),-16-Math.round(hash(i,8)*5),4,3,i%3?'#ffc857':'#fff3a8');
  }
  p(-16,-16,32,12,'#46221c');p(-14,-15,28,9,'#a94a26');
  p(-13,-12,26,2,'#d76f2f');p(-16,-16,32,2,'#ffdb76');
  for(const x of [-13,10])p(x,-15,3,10,'#e4a43d');
  p(-4,-17,8,7,'#503521');p(-3,-17,6,6,'#ffe483');p(-1,-16,2,4,'#5b331d');
  for(let i=0;i<7;i++){
    const x=i*7-21,y=-27-Math.round((t*9+i*5)%15);
    if((i+Math.floor(t*3))%3===0){p(x-1,y,3,1,'#ffe483');p(x,y-2,1,5,'#fffad1')}
  }
  c.restore();
}
function drawCaveMerchant(c,t){
  c.save();c.translate(156,100);
  const p=cavePen(c);
  caveOval(c,0,1,47,5,'#0b1e2b');
  for(const x of [-35,30]){p(x,-46,5,46,'#47291c');p(x,-46,2,46,'#b47541')}
  for(let i=0;i<10;i++){
    const x=i*8-40,top=-56+Math.floor(Math.abs(i-4.5))*2;
    p(x,top,8,-36-top,i%2?'#bb5136':'#ecb967');
    p(x+1,-36,6,3,i%2?'#7c352c':'#b67e43');
    p(x,top,8,1,i%2?'#ef8a54':'#ffe498');
  }
  caveTorch(c,-31,-24,t);
  const bob=Math.round(Math.sin(t*2));
  c.save();c.translate(0,bob);
  p(-9,-19,18,13,'#83442a');p(-4,-17,8,10,'#f5bd4a');
  p(-9,-29,18,12,'#76a94f');p(-7,-22,14,6,'#a7cc68');
  for(const s of [-1,1]){
    for(let j=0;j<5;j++)p(s*(8+j)-2,-24-j,5,5-j,'#91bf60');
    p(4*s-2,-25,4,3,'#fff2b4');p(4*s-1,-25,2,3,'#232622');
    p(4*s-2,-26,5,1,'#353d21');
  }
  p(-2,-24,4,5,'#5c8c42');p(-3,-19,7,1,'#374822');
  p(-10,-31,20,4,'#a3432c');p(-6,-34,13,3,'#c95d30');p(-2,-31,4,4,'#ffe08b');
  c.restore();
  p(-38,-12,76,13,'#482821');p(-35,-9,70,8,'#8c4c2d');
  p(-39,-13,78,3,'#d69352');p(-39,-14,78,1,'#ffe0a0');
  for(let i=-32;i<=34;i+=12)p(i,-8,2,7,'#6e3821');
  for(const x of [-24,-16,19,26]){
    p(x,-22,3,4,'#f4d796');p(x-1,-19,6,5,x<0?'#e45c47':'#5bdacb');p(x,-18,1,3,'#fff4bd');
  }
  for(let i=0;i<4;i++)p(8,-15-i*2,7,1,'#ffda66');
  c.restore();
}
function drawCaveSailor(c,f,x,y,t,i,battle){
  if(battle && paintArenaSailor(c,f,x,y,t))return;
  if(!battle){
    const key=caveRun.phase==='walk'?'walk':'idle';
    if(paintSailor(c,f.c.idx,key,sailorFrame(key,t,i),x,y,1,1,f.ranged,false,f.c.idx===0))return;
  }
  const walking=caveRun.phase==='walk'||battle && f.target && Math.hypot(f.x-f.target.x,f.y-f.target.y)>f.range;
  const step=walking?Math.round(Math.sin(t*12+i)*1.6):0;
  const captain=f.c.idx===0,shirt=['#4790c7','#cf6247','#479c85','#966da5','#ad6a39'][i%5];
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(battle && f.target?.x<f.x?-1:1,1);
  const p=cavePen(c);
  caveOval(c,0,1,6,1,'#102332');
  p(-4-step,-4,3,5,'#192437');p(1+step,-4,3,5,'#192437');
  c.translate(0,Math.abs(step)>1?-1:0);
  p(-5,-11,10,8,'#1a2a37');p(-4,-11,8,7,battle && f.flash>0?'#fff':shirt);
  p(-4,-6,8,1,'#ffc665');p(-3,-15,7,5,'#f6bb87');p(2,-14,1,2,'#332428');
  p(-4,-15,2,4,'#4f3322');p(-5,-17,10,3,captain?'#17253c':'#c38630');
  p(-4,-19,8,3,captain?'#2d4a69':shirt);p(-4,-17,8,1,'#ffe08a');
  if(captain){p(-1,-20,2,4,'#ffe08a');p(-2,-19,4,1,'#ffe08a')}
  p(3,-9,3,3,'#eca36a');
  if(f.ranged){p(4,-10,10,2,'#d3dce6');p(5,-8,6,1,'#7b4126')}
  else if(battle || i>0){p(5,-15,2,7,'#dcebed');p(4,-10,4,1,'#edb548')}
  else{p(6,-10,4,8,'#70401e');p(7,-8,2,4,'#fff39a')}
  if(battle){p(-7,-23,14,2,'#271e28');p(-7,-23,Math.ceil(14*f.hp/f.maxHp),2,'#91de73')}
  c.restore();
}
function drawCaveBeast(c,f,x,y,t){
  c.save();c.translate(x,y);
  const p=cavePen(c),ink='#181825',light=f.flash?'#fff':'#ffd273';
  const bear=f.kind==='bear',w=bear?16:9;
  caveOval(c,0,1,w,2,'#0a1b26');
  p(-w,bear?-30:-23,w*2,3,'#331d29');p(-w,bear?-30:-23,Math.ceil(2*w*f.hp/f.maxHp),2,'#ff786b');
  if(f.target?.x>f.x)c.scale(-1,1);
  if(f.kind==='bat'){
    c.translate(0,-7+Math.round(Math.sin(t*9)*2));
    for(let i=0;i<9;i++)for(const s of [-1,1]){
      const dy=Math.round(i*Math.sin(t*14)*.7);
      p((3+i)*s,dy-5,2,Math.max(2,7-i%4),'#302639');p((3+i)*s,dy-5,2,2,'#b67bab');
    }
    p(-4,-6,8,8,f.flash?'#fff':'#493351');p(-4,-9,2,5,'#916892');p(2,-9,2,5,'#916892');
    p(-3,-4,2,2,light);p(1,-4,2,2,light);p(-2,0,1,2,'#fff');p(1,0,1,2,'#fff');
  }else if(f.kind==='spider'){
    for(let i=0;i<4;i++)for(const s of [-1,1]){
      const dy=Math.round(Math.sin(t*10+i));
      p(s*(6+i)-1,-10+i*2,3,3,'#272535');p(s*(10+i)-1,-8+i*2,2,5+dy,'#191926');
    }
    caveOval(c,1,-10,7,6,f.flash?'#fff':'#61335b');p(-3,-14,8,4,'#aac944');p(0,-15,2,6,'#dcf256');
    p(-7,-9,11,7,ink);p(-6,-8,3,2,light);p(-1,-8,3,2,light);p(-6,-4,2,3,'#ffefa4');
  }else if(f.kind==='lizard'){
    p(6,-6,9,4,'#53666a');p(12,-8,5,4,'#789490');
    for(const dx of [-6,3])p(dx,-5,4,6,ink);
    caveOval(c,1,-8,9,5,f.flash?'#fff':'#448479');
    for(let i=0;i<4;i++){p(-7+4*i,-14+i%2,5,5,'#617080');p(-7+4*i,-15+i%2,4,2,'#adb8b4')}
    p(-12,-10,9,7,'#64998b');p(-13,-6,8,2,'#d0b675');p(-10,-9,2,2,light);
  }else{
    const fur=f.flash?'#fff':'#8d5034';
    for(const dx of [-11,-4,5,10]){p(dx,-9,5,10,'#432c26');p(dx,-1,4,2,'#cab493')}
    caveOval(c,2,-12,14,9,'#4c3229');caveOval(c,2,-14,13,8,fur);
    p(-10,-22,11,5,'#ae7241');p(-17,-24,5,6,ink);p(-6,-24,5,6,ink);
    p(-17,-20,16,13,'#633b2c');p(-16,-19,14,9,fur);
    p(-16,-16,4,2,light);p(-8,-16,4,2,light);p(-15,-13,10,5,'#deb078');
    p(-13,-14,5,3,ink);p(-15,-9,10,4,ink);p(-14,-9,2,3,'#fff7d0');p(-8,-9,2,3,'#fff7d0');
    p(0,-19,10,2,'#ce8b54');p(2,-16,8,1,'#ce8b54');
  }
  c.restore();
}
function drawCaveRun(t){
  updateCaveInfo();
  if(boarding?.caveRun){drawBoarding(t);return}
  const r=caveRun,c=$('battleCanvas').getContext('2d');
  c.setTransform(3,0,0,3,0,0);drawCaveLandscape(c,t);
  const walk=r.phase==='walk',alive=r.team.filter(f=>f.hp>0);
  if(!walk){
    if(r.room==='merchant')drawCaveMerchant(c,t);
    if(r.room==='chest'||r.phase==='treasure'||r.win)drawCaveChest(c,r.phase==='cleared'||r.win,!!r.win||r.phase==='treasure',t);
  }
  // 为火枪和船长帽留出空间，停下时分两排站立。
  const lead=walk?124+80*r.walk/CAVE_TRAVEL:88;
  alive.forEach((f,i)=>{
    const x=walk?lead-i*28:lead-Math.floor(i/2)*28-(i%2)*12;
    const y=walk?94+(i%2)*4:86+i%2*24;
    drawCaveSailor(c,f,x,y,t,i,false);
  });
  if(r.phase==='result'&&!r.win){
    for(let i=0;i<r.team.length-alive.length;i++){
      const p=cavePen(c),x=102+i*15;
      p(x,91,12,4,'#253651');p(x+8,90,5,4,'#dfa777');p(x+10,89,3,2,'#cc9437');
    }
  }
}
