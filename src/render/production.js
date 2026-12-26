// 两次落锤分别立起墙身和屋顶。升级时先保留原来的设施。
function drawWorksite(o,b,x,y,t){
  const {hits,age}=b.construction,lv=b.level,bank=b.type==='ranch'?fishingDirection(o,b.pos):null;
  if(lv>1 && hits<2)drawBuilding(x,y,b.type,t,lv-1,false,bank);
  ctx.save();ctx.beginPath();
  ctx.rect(x-46,y-[0,11,90][hits],92,120);ctx.clip();
  drawBuilding(x,y,b.type,t,lv,false,bank);
  ctx.restore();
  if(hits<2){
    ctx.save();ctx.translate(x,y);
    const h=hits?21:12;
    for(const dx of [-15,13]){
      ctx.fillStyle='#503625';ctx.fillRect(dx,-h,3,h+5);
      ctx.fillStyle='#c48a4b';ctx.fillRect(dx,-h,2,h+3);
      ctx.fillStyle='#ffe19a';ctx.fillRect(dx,-h,2,1);
    }
    workLine(-14,-h+3,14,3,'#573822',3);
    workLine(-14,-h+3,14,3,'#dbad6a',1.5);
    ctx.fillStyle='#8b5731';ctx.fillRect(-18,1-h,36,3);
    ctx.fillStyle='#f5c879';ctx.fillRect(-18,1-h,36,1);
    for(const dx of [-15,13]){ctx.fillStyle='#e9e3ca';ctx.fillRect(dx,2-h,2,1)}
    ctx.restore();
  }
  const labelY=y-(b.type==='laboratory'||BUILDINGS[b.type]?.interval?buildingBarOffset(b)-12:34);
  worldLabel(lv===1?'建造中':'升级中',x,labelY,'#ffe5a0',7);
  ctx.fillStyle='#112636';ctx.fillRect(x-16,labelY+2,32,3);
  ctx.fillStyle='#e8c979';ctx.fillRect(x-15,labelY+3,Math.round(30*age/BUILD_FINISH),1);
}
function drawBuilder(job){
  const {age,b}=job,walking=age<BUILD_WALK;
  const face=(walking && job.route.length?job.route[0].x:b.pos.x)<job.x?-1:1;
  const stride=walking?Math.sin(age*29):0;
  const hit=Math.max(0,...BUILD_HITS.map(t=>1-Math.abs(age-t)/(age<t ? .16 : .21)));
  const swing=hit*hit;
  ctx.save();ctx.translate(Math.round(job.x-cam.x),Math.round(job.y-cam.y));
  ctx.scale(PERSON_SCALE*face,PERSON_SCALE);
  ctx.fillStyle='rgba(7,22,38,.36)';ell(0,1,4.5,1.5);
  if(paintSailor(ctx,job.worker??job,walking?'run':'hamering',
    walking?sailorFrame('run',age):builderFrame(age),0,0,1,1/PERSON_SCALE)){
    if(job.worker)drawHandTorch(job.worker,age,0,0,-1,true);
    ctx.restore();return;
  }
  ctx.save();
  const look=sailorLookFor(job.worker??job);
  ctx.fillStyle='#263349';
  ctx.fillRect(-3,-3,2,4+Math.round(stride));ctx.fillRect(1,-3,2,4-Math.round(stride));
  ctx.translate(swing,Math.round(swing-Math.abs(stride)));
  ctx.fillStyle='#513c2b';ctx.fillRect(-3,-8,6,6);
  ctx.fillStyle=sailorColor(sailorDyes[look.dye][3]);ctx.fillRect(-2,-8,5,4);
  ctx.fillStyle='#ffcc78';ctx.fillRect(-2,-4,5,1);
  ctx.fillStyle='#ffc48d';ctx.fillRect(-2,-11,5,4);
  ctx.fillStyle='#372919';ctx.fillRect(2,-10,1,1);ctx.fillRect(-3,-12,2,4);
  ctx.fillStyle='#d68f27';ctx.fillRect(-3,-14,6,3);ctx.fillRect(-4,-12,9,1);
  ctx.fillStyle='#fff0ac';ctx.fillRect(-2,-14,4,1);
  ctx.translate(3,-5);
  ctx.rotate(walking ? .55+stride*.25 : -.64+2.35*swing);
  ctx.fillStyle='#6e3b1e';ctx.fillRect(-1,-7,2,10);
  ctx.fillStyle='#b8d0dc';ctx.fillRect(-3,-8,6,3);
  ctx.fillStyle='#526681';ctx.fillRect(-3,-6,6,1);
  ctx.fillStyle='#fff6cf';ctx.fillRect(2,-8,1,3);
  ctx.fillStyle='#ffd6a4';ctx.fillRect(-1,-2,2,3);
  ctx.restore();
  if(job.worker)drawHandTorch(job.worker,age,0,0,-1,true);
  ctx.restore();
}

// 岸边鱼群、撒网与收网。网在空中展开，落水后收拢，绳头跟随工人的手。
function drawSilverFish(x,y,face){
  ctx.save(); ctx.translate(Math.round(x),Math.round(y)); ctx.scale(face,1);
  ctx.fillStyle='#174f71'; ctx.fillRect(-4,-2,2,4); ctx.fillRect(-2,-1,5,2);
  ctx.fillStyle='#83d6e6'; ctx.fillRect(-2,-2,4,2);
  ctx.fillStyle='#f4f9df'; ctx.fillRect(-1,0,4,1);
  ctx.fillStyle='#173246'; ctx.fillRect(1,-1,1,1);
  ctx.restore();
}
function drawFishShoal(x,y,t){
  for(let i=0;i<3;i++){
    const p=t*1.65+i*2.1;
    drawSilverFish(x+Math.sin(p)*6,y+Math.cos(p)*4,Math.cos(p)>0?1:-1);
  }
  ctx.fillStyle='#aceaf7'; ctx.fillRect(x-10,y+2,4,1); ctx.fillRect(x+4,y-5,6,1);
}
function workLine(x,y,tx,ty,color,width=1){
  ctx.strokeStyle=color; ctx.lineWidth=width;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(tx,ty); ctx.stroke();
}
function drawCastNet(p,tx,ty){
  const toss=Math.min(1,Math.max(0,(p-0.16)/0.23));
  const pull=Math.min(1,Math.max(0,(p-0.53)/0.36));
  const distance=toss*(1-pull*pull);
  const hx=3+2*Math.sin(toss*Math.PI),hy=-5-3*Math.sin(toss*Math.PI)-pull;
  const x=hx+(tx-hx)*distance, y=hy+(ty-hy)*distance-8*4*toss*(1-toss);
  const radius=1.6+8*distance*(1-pull), height=radius*(0.52+0.36*Math.sin(toss*Math.PI));
  workLine(1,-5,hx,hy,'#ecb882',2.3);
  workLine(hx,hy,x,y,'#fff1bd',0.75);
  ctx.save(); ctx.translate(x,y);
  ctx.fillStyle='rgba(206,246,235,0.22)'; ell(0,0,radius,height);
  ctx.strokeStyle='#f9e6b6'; ctx.lineWidth=0.65;
  for(const f of [0.55,1]){
    ctx.beginPath();ctx.ellipse(0,0,radius*f,height*f,0,0,Math.PI*2);ctx.stroke();
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,dx=radius*Math.cos(a),dy=height*Math.sin(a);
    workLine(0,0,dx,dy,'#f0e9c3',0.48);
    ctx.fillStyle=i%2?'#6a5437':'#ffaf47';ctx.fillRect(dx-0.7,dy-0.7,1.4,1.4);
  }
  if(p>0.62 && p<0.91) drawSilverFish(0,-1,1);
  ctx.restore();
  if(p>=0.39 && p<0.63){
    const q=(p-0.39)/0.24;
    ctx.save();ctx.globalAlpha=1-q;ctx.strokeStyle='#d3fbff';ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(tx,ty,9+q*6,5+q*3,0,0,Math.PI*2);ctx.stroke();
    for(const side of [-1,1]){
      ctx.fillStyle='#d8ffff'; ctx.fillRect(tx+side*(8+6*q),ty-3-20*q*(1-q),1.5,2);
    }
    ctx.restore();
  }
}
function drawWorkTool(p,axe){
  // 蓄力、快速落下、短暂停顿，再抬起。落点与木屑/碎石的起点重合。
  const lift=p<0.42 ? p/0.42 : p<0.62 ? 1-Math.pow((p-0.42)/0.2,2) : 0;
  const angle=(axe?0.12:0.39)-lift*2.2;
  const hx=2.5,hy=-5.2,dx=hx+7.4*Math.cos(angle),dy=hy+7.4*Math.sin(angle);
  if(axe){
    ctx.fillStyle='#573920';ctx.fillRect(9,-10,3,11);
    ctx.fillStyle='#b1773c';ctx.fillRect(9,-9,1,9);
    ctx.fillStyle='#1c603f';ctx.fillRect(5,-15,11,6);
    ctx.fillStyle='#37964e';ctx.fillRect(6,-18,9,6);
    ctx.fillStyle='#89c957';ctx.fillRect(7,-19,6,3);
    ctx.fillStyle='#e5b46d';ctx.fillRect(9,-5,2,1);
  }else{
    ctx.fillStyle='#414b60';ctx.fillRect(5,-2,11,4);
    ctx.fillStyle='#808b9c';ctx.fillRect(7,-4,7,5);
    ctx.fillStyle='#cad5de';ctx.fillRect(8,-4,5,1);
  }
  workLine(hx,hy,dx,dy,'#452f20',2);
  workLine(hx,hy,dx,dy,'#d39b5a',1);
  ctx.save();ctx.translate(dx,dy);ctx.rotate(angle);
  if(axe){
    ctx.fillStyle='#51687a';ctx.fillRect(-1,-2,2,5);
    ctx.fillStyle='#dee8ec';ctx.fillRect(-2,-1,3,4);ctx.fillRect(-2,2,4,1);
  }else{
    ctx.beginPath();ctx.moveTo(-1,-4);ctx.quadraticCurveTo(2,0,-1,4);
    ctx.strokeStyle='#d1dfe7';ctx.lineWidth=1.6;ctx.stroke();
  }
  ctx.restore();
  workLine(0,-5,hx+Math.cos(angle)*2,hy+Math.sin(angle)*2,'#f7bd86',1.9);
  if(p>=0.62){
    const q=(p-0.62)/0.38;
    for(let i=0;i<4;i++){
      ctx.fillStyle=axe?(i%2?'#ffce79':'#ac612f'):(i%2?'#ffe8aa':'#a4c3da');
      ctx.fillRect(Math.round(dx+(i-1.7)*4*q),Math.round(dy-(17+i*4)*q*(1-q)+3*q),1.5,1);
    }
  }
}
function stationPose(w,t){
  const b=w.post,type=b?.type;
  if(!['distillery','kitchen','collector'].includes(type))return null;
  const o=islands.find(o=>o.buildings.includes(b)),def=BUILDINGS[type];
  const active=!!(o&&atProductionPost(w)&&(!def.inputs||!recipeMissing(def,o).length));
  const p=active?(t/2.4+w.seed)%1:0;
  const stroke=(1-Math.cos(p*2*Math.PI))/2,reach=Math.min(1,stroke*4);
  const scale=1+((b.level||1)-1)*.12,face=b.pos.x<w.x?-1:1;
  // 器具端点使用建筑局部坐标，手和肘使用工人局部坐标。
  const point=(x,y)=>[(b.pos.x+x*scale-w.x)*face/PERSON_SCALE,(b.pos.y+y*scale-w.y)/PERSON_SCALE];
  const phase=p<.17?'approach':p<.83?'operate':'return';
  const pose={type,active,p,phase,stroke};
  if(type==='distillery'){
    return {...pose,hand:[4+reach,-4-2*stroke],end:point(1,-7)};
  }
  if(type==='kitchen'){
    const turn=2*Math.PI*p;
    return {...pose,hand:[4+reach+Math.sin(turn),-5-stroke],end:point(9+3*Math.sin(turn),-8+Math.cos(turn))};
  }
  return {...pose,hand:[4+2*stroke,-5+stroke],end:point(4,-5)};
}
function drawStationTool({type,active,hand:[x,y],end:[u,v],p,stroke}){
  if(type==='distillery'){
    // 铜泵活塞沿固定套筒上下抽动。
    workLine(u,v,5,-2,'#934323',2);
    workLine(5,-2,5,y,'#e79e54',1.5);
    workLine(x-1,y,x+2,y,'#633b24',1.5);
    if(active){ctx.fillStyle='#c6f6ff';ctx.fillRect(u+2,v+4*p,1,1.5)}
  }else if(type==='kitchen'){
    ctx.fillStyle='#e88e45';ell(u,v,2,1);
    workLine(x,y,u,v,'#6b3924',1.7);
    workLine(x,y-.4,u,v-.4,'#e5ae64',.8);
    ctx.fillStyle='#ffdd81';ell(u,v,1.6,1);
    if(active){
      ctx.fillStyle='#8ec35b';ctx.fillRect(u+1,v-1-stroke,1,1);
      ctx.fillStyle='rgba(242,254,255,.45)';ell(u+1,v-2-4*p,1+p,1.5);
    }
  }else{
    // 水罐出水阀，推开时水流落入接水桶。
    workLine(u,v,u,-2,'#425965',2);
    workLine(u,-2,u+3,-2,'#b1c7c9',1.6);
    workLine(u,v,x,y,'#dda354',1.4);
    ctx.fillStyle='#c54c39';ell(x,y,1.5,1);
    ctx.fillStyle='#593924';ctx.fillRect(u+1,1,5,2);
    if(active&&stroke>.15){
      ctx.fillStyle='#81e8ff';ctx.fillRect(u+3,-1.5,1,2.5*stroke);
      ctx.fillRect(u+2,1,3,1);
    }
  }
  workLine(1,-5,3,-3.5,'#ae6943',1.8);
  workLine(3,-3.5,x,y,'#efb379',1.7);
  ctx.fillStyle='#ffce91';ctx.fillRect(x-1,y-1,2,2);
}
function drawWeavingBench(p){
    const motion=Math.sin(p*2*Math.PI);
    ctx.fillStyle='#6c4428';ctx.fillRect(4,-7,1,8);ctx.fillRect(10,-7,1,8);
    for(let i=0;i<4;i++)workLine(5,-6+i,10,-6+i,'#f7de96',0.65);
    workLine(1,-4,7+motion*3,-4,'#f1b785',1.8);
    ctx.fillStyle='#bd6e35';ctx.fillRect(6+motion*3,-5,3,2);
}
function drawProductionWorker(w,t){
  const b=w.post,type=b.type,dir=w.fishingDir;
  const x=Math.round(w.x-cam.x),y=Math.round(w.y-cam.y);
  if(x < -52 || x>viewW()+52 || y < -52 || y>viewH()+52) return;
  const face=(dir?dir.x:b.pos.x-w.x)<0?-1:1;
  const tools=type==='lumber'||type==='quarry', fishing=type==='ranch';
  const station=stationPose(w,t);
  if(station&&!station.active)t=0;
  const p=(t/(fishing?3.25:tools?1.22:2.1)+w.seed)%1;
  const lean=tools?Math.max(0,1-Math.abs(p-0.63)*7):0.5+0.5*Math.sin(p*Math.PI*2);
  ctx.save();ctx.translate(x,y);ctx.scale(face*PERSON_SCALE,PERSON_SCALE);
  ctx.fillStyle='rgba(20,25,24,0.36)';ell(0,1,4,1.4);
  const key=tools?(type==='lumber'?'axe':'mining'):fishing||station?'idle':'doing';
  const animated=paintSailor(ctx,w,key,sailorFrame(key,t,w.seed),0,0,1,1/PERSON_SCALE);
  if(!animated){
    ctx.fillStyle='#282a3d';ctx.fillRect(-3,-3,2,4);ctx.fillRect(1,-3,2,4);
    ctx.save();ctx.translate(lean,lean);ctx.rotate(lean*0.12);
    ctx.fillStyle='#202d36';ctx.fillRect(-3,-8,6,6);
    ctx.fillStyle=sailorColor(sailorDyes[sailorLookFor(w).dye][3]);ctx.fillRect(-2,-8,5,5);
    ctx.fillStyle='#ffcf72';ctx.fillRect(-2,-4,4,1);
    ctx.fillStyle='#f0bc85';ctx.fillRect(-2,-11,5,4);
    ctx.fillStyle='#432e28';ctx.fillRect(-2,-11,2,3);ctx.fillRect(2,-10,1,1);
    ctx.fillStyle='#483527';ctx.fillRect(-4,-12,9,2);
    ctx.fillStyle=type==='quarry'?'#ffac32':fishing?'#58c7c5':'#e2b451';
    ctx.fillRect(-3,-14,6,3);ctx.fillRect(-4,-12,9,1);
    ctx.fillStyle='#fff3bb';ctx.fillRect(-2,-14,4,1);
    if(type==='quarry')ctx.fillRect(2,-13,2,2);
    ctx.restore();
  }
  if(tools){if(!animated)drawWorkTool(p,type==='lumber')}
  else if(fishing && dir){
    drawCastNet(p,(b.pos.x+dir.x*NET_CAST_DISTANCE-w.x)*face/PERSON_SCALE,
      (b.pos.y+dir.y*NET_CAST_DISTANCE-w.y)/PERSON_SCALE);
  }else if(station)drawStationTool(station);
  else if(type==='fiberworks')drawWeavingBench(p);
  drawHandTorch(w,t,0,0);
  ctx.restore();
}
