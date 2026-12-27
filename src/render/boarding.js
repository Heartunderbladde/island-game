function drawBoarding(t){
  const panel=$('battleView');
  const hidden = !boarding;
  if(panel.hidden !== hidden) panel.hidden = hidden;
  if(!boarding) return;
  const b=boarding,W=270,H=142,px=0,py=0;
  const ctx=$('battleCanvas').getContext('2d');
  ctx.setTransform(3,0,0,3,0,0);ctx.clearRect(0,0,W,H);
  const ox=battleOrigin.x,oy=battleOrigin.y;
  const order=liveOrders(b);
  $('clearOrders').disabled=!order.length || !!b.result;
  const ao = b.ours.filter(o=>o.hp>0).length, ae = b.enemies.filter(e=>e.hp>0).length;
  if(b.caveRun){
    drawCaveLandscape(ctx,t);
  }else{
  ctx.fillStyle = 'rgba(5,16,29,0.94)'; ctx.fillRect(px, py, W, H);
  ctx.strokeStyle = '#d8b45a'; ctx.lineWidth = 2; ctx.strokeRect(px+1, py+1, W-2, H-2); ctx.lineWidth = 1;
  ctx.fillStyle = '#ffd94a'; ctx.font = canvasFont(10,700); ctx.textAlign = 'center';
  ctx.fillText((b.cave?b.cave.guardian.name+' · 洞穴战  ':'⚔ 甲板接舷战  ') + b.ours.length + 'v' + b.enemies.length, px+W/2, py+13);
  ctx.font = canvasFont(7); ctx.fillStyle = '#a9c7de';
  const young=b.cave ? b.enemies.filter(e=>e.offspring && e.hp>0).length : 0;
  const enemyStatus=b.cave ? '守卫 '+(ae-young)+' · 子嗣 '+young : '海盗 '+ae+' 人';
  ctx.fillText('蓝方 ' + ao + ' 人  ·  '+enemyStatus+'  ·  ' + Math.ceil(Math.max(0,45-b.t)) + 's', px+W/2, py+25);
  const id=b.cave?.guardian.id;
  if(id==='serpent'||id==='crab'){
    drawGuardianHall(ctx,id==='serpent',t);
  }else if(b.cave){
    ctx.fillStyle='#273d4b';ctx.fillRect(12,36,246,82);
    for(let i=0;i<28;i++){
      const x=12+i*9,h=4+(i*7)%13;
      ctx.fillStyle=i%3?'#426071':'#3d5261';ctx.fillRect(x,36,6,h);
      ctx.fillStyle='#192d3a';ctx.fillRect(x,118-h/2,8,h/2);
      if(i%5===1){ctx.fillStyle='#8fd3ff';ctx.fillRect(x+3,114-h/2,2,6)}
    }
  }else{
  // 独立近景：两条甲板、木板纹理与中间跳板
  ctx.fillStyle = '#6d4a2c'; ctx.fillRect(px+12, py+36, 112, 82); ctx.fillRect(px+146, py+36, 112, 82);
  ctx.fillStyle = '#9b7142'; ctx.fillRect(px+15, py+39, 106, 76); ctx.fillRect(px+149, py+39, 106, 76);
  ctx.fillStyle = 'rgba(60,35,20,0.35)';
  for(let yy=py+45;yy<py+114;yy+=9){ctx.fillRect(px+15,yy,106,1);ctx.fillRect(px+149,yy,106,1)}
  ctx.fillStyle = '#c29a5c'; ctx.fillRect(px+121, py+69, 28, 13);
  ctx.fillStyle = '#6d4a2c'; for(let xx=px+123;xx<px+148;xx+=5)ctx.fillRect(xx,py+69,1,13);
  ctx.fillStyle = '#3f6fd1'; ctx.fillRect(px+15,py+39,3,76);
  ctx.fillStyle = '#c03a2a'; ctx.fillRect(px+252,py+39,3,76);
  }
  }
  // 射手弹线在近景甲板内绘制，伤害在出招瞬间结算但过程可见
  for(const s of b.shots){
    if(s.water){paintWaterJet(ctx,ox+s.x,oy+s.y-4,ox+s.tx,oy+s.ty-4,s);continue}
    ctx.strokeStyle = s.side === 0 ? 'rgba(255,225,130,'+(s.life/s.max)+')' : 'rgba(255,100,80,'+(s.life/s.max)+')';
    ctx.beginPath();ctx.moveTo(ox+s.x,oy+s.y-4);ctx.lineTo(ox+s.tx,oy+s.ty-4);ctx.stroke();
  }
  const drawFighter = (f, i) => {
    let x = Math.round(ox+f.x), y = Math.round(oy+f.y);
    if(f.guardian || f.offspring)return drawCaveGuardian(ctx,f,x,y,t);
    if(f.hp <= 0){
      if(!f.side && (f.casualty==='wounded' || f.battleWound || f.c.battleWound) &&
        paintArenaSailor(ctx,f,x,y,t))return;
      ctx.fillStyle = '#4c5157';ctx.fillRect(x-4,y-2,9,3);
      ctx.fillStyle = '#c8d0d8';ctx.fillRect(x+3,y-4,3,3);
      ctx.fillStyle = '#e06a60';ctx.fillRect(x-1,y-3,1,1);
      return;
    }
    if(f.lunge > 0 && f.target && !(b.caveRun && f.side)) x += f.target.x >= f.x ? 2 : -2;
    if(b.caveRun){
      if(f.side)drawCaveBeast(ctx,f,x,y,t);
      else drawCaveSailor(ctx,f,x,y,t,i,true);
      return;
    }
    if(!f.side && paintArenaSailor(ctx,f,x,y,t))return;
    if(f.side){paintPirate(ctx,f,x,y,t);return}
    const look=sailorLookFor(f.c,f.c.isCaptain ?? f.c.idx===0);
    ctx.save();ctx.translate(x,y);ctx.scale(PERSON_SCALE,PERSON_SCALE);ctx.translate(-x,-y);
    const step = Math.floor(t*9+i)%2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';ctx.fillRect(x-3,y+1,7,2);
    ctx.fillStyle = '#26364d';ctx.fillRect(x-2,y-1,2,3+step);ctx.fillRect(x+1,y-1,2,4-step);
    ctx.fillStyle = f.flash > 0 ? '#ffffff' : sailorColor(sailorDyes[look.dye][3]);
    ctx.fillRect(x-3,y-7,6,6);
    ctx.fillStyle = '#efbd8b';ctx.fillRect(x-2,y-11,4,4);
    ctx.fillStyle = look===captainLook ? '#203960' : sailorColor(sailorHair[look.hair][1]);ctx.fillRect(x-4,y-12,8,2);
    // 武器朝向目标：近战短刃，火枪长枪管
    const dir = f.target && f.target.x < f.x ? -1 : 1;
    ctx.fillStyle = '#d9e2e8';
    if(f.ranged){
      const gun=arenaMusket(f);
      ctx.save();ctx.translate(x,y);ctx.scale((gun.face??dir)/PERSON_SCALE,1/PERSON_SCALE);
      paintMusket(ctx,gun);ctx.restore();
    }
    else ctx.fillRect(x+(dir>0?3:-5),y-7,2,4);
    ctx.fillStyle = '#321d22';ctx.fillRect(x-5,y-16,10,2);
    ctx.fillStyle = f.side === 0 ? '#65d66f' : '#e05b50';ctx.fillRect(x-5,y-16,Math.max(0,10*f.hp/f.maxHp),2);
    ctx.restore();
  };
  b.ours.forEach(drawFighter);b.enemies.forEach(drawFighter);
  ctx.font = canvasFont(7);ctx.textAlign = 'center';
  for(const ft of b.texts){ctx.fillStyle=ft.color;ctx.fillText(ft.text,ox+ft.x,oy+ft.y-8)}
  ctx.font=canvasFont(8,700);ctx.fillStyle='#ffe5a0';ctx.textAlign='center';
  for(const [i,e] of order.entries()){
    const x=ox+e.x,y=oy+e.y-8;
    ctx.strokeStyle=i===0?'#ffe5a0':'#8fd3ff';ctx.lineWidth=1;
    const w=e.guardian?monsterBody(e).w/2:b.caveRun?(e.kind==='bear'?21:17):b.cave?7:10;
    const h=e.guardian?monsterBody(e).h-9:b.caveRun?(e.kind==='bear'?19:13):b.cave?9:13;
    ctx.strokeRect(x-w,y-h,w*2,h+11);
    ctx.fillText('①②③④⑤'[i]||i+1,x+w+4,y-h+5);
  }
  if(!b.caveRun)ctx.fillText(order.length?'集火顺序  '+order.map(e=>'敌 '+(b.enemies.indexOf(e)+1)).join(' → '):'自动选敌',W/2,133);
  if(b.intro > 0){
    ctx.fillStyle='rgba(5,16,29,0.75)';ctx.fillRect(px+50,py+66,W-100,24);
    ctx.fillStyle='#ffd94a';ctx.font=canvasFont(10,700);ctx.fillText(b.caveRun?'遭遇猛兽，准备迎战！':b.cave?'守卫苏醒，准备迎战！':'搭接跳板，海盗登船！',px+W/2,py+81);
  }
  if(b.result){
    ctx.fillStyle='rgba(5,16,29,0.88)';ctx.fillRect(px+55,py+62,W-110,b.cave?44:32);
    ctx.fillStyle=b.result==='win'?'#8fe08a':'#ff8f8f';ctx.font=canvasFont(14,700);
    ctx.fillText((b.cave||b.caveRun?'洞穴':'接舷')+(b.result==='win'?'胜利':'失利'),px+W/2,py+83);
    if(b.cave){
      ctx.font=canvasFont(8,700);
      const result=b.result==='win' ? TROPHY_KEYS[b.cave.guardian.id]+' · 岸边出现两个高级秘宝箱' :
        (ao?'超时':'全队倒下')+' · 减速 10 秒，可立即重试';
      ctx.fillText(result,px+W/2,py+98);
    }
  }
}


function drawGuardianHall(c,snake,t){
  const px=tideBrush(c,false);
  c.save();c.beginPath();c.rect(12,36,246,82);c.clip();
  px(snake?'#103639':'#492631',12,36,246,82);
  for(let i=0;i<18;i++){
    const h=12+i*17%23,x=12+i*14;
    px(snake?'#215958':'#7c3934',x,36,13,h);
    px(snake?'#397664':'#ad5533',x,36,9,h-6);
    px(snake?'#173f42':'#552b30',x+4,36,2,h-4);
    if(snake){
      px('#76ac83',x+2,36+h,2,6+i%4);
      if(i%4===1)px('#85c9a4',x+2,42+h+(t*9+i)%12,1,2);
    }else for(let j=0;j<3;j++)px('#e99456',x+j*3,38+h-j*2,2,4);
  }
  // 遗骸留在后墙，战士脚下只留低对比度沉积纹与潮线。
  c.save();c.translate(207,55);c.globalAlpha=.62;c.scale(1.36,1.1);
  paintLairRelic(c,snake);c.restore();
  for(let i=0;i<4;i++){
    if(snake){
      for(let j=0;j<10;j++){
        const x=22+i*35+Math.floor(j*j*.21),y=36+j*4;
        px('#44675a',x,y,9,6);px('#94a782',x+1,y,4,5);
      }
    }else for(let j=0;j<3;j++)for(let k=0;k<7;k++){
      const x=31+i*39+j*5-k*2,y=42+k*3;
      px('#391d27',x,y,4,4);px('#b15c3e',x,y,1,3);
    }
  }
  px(snake?'#193e40':'#492e30',12,76,246,42);
  for(let i=0;i<32;i++)px(snake?'#25504b':'#623b35',13+i*47%235,78+i*19%34,9,2);
  px(snake?'#1b6a59':'#295261',12,111,246,7);
  for(let i=0;i<16;i++)px(snake?'#6fc990':'#ed9053',12+i*16,111+Math.sin(t+i)*2,12,1);
  c.restore();
}
