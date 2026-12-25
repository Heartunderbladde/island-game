// 以脚下为锚点。只读战斗时钟，吐毒看远程冷却，扑咬看已有突进。
function caveBeastPose(f,t){
  const target=f.target;
  const attack=f.lunge>0 || (f.ranged && f.atkT>f.cd-.18);
  const moving=target && Math.hypot(target.x-f.x,target.y-f.y)>f.range+1e-6;
  const action=attack?'attack':moving?'move':target?'alert':'idle';
  const phase=t*(action==='move'?15:5);
  return {action,dir:target?.x>f.x?-1:1,hit:attack?1:0,ready:action==='alert'?1:0,
    step:action==='move'?Math.round(Math.sin(phase)*2):0,breath:Math.round(Math.cos(phase)*.65)};
}
function drawCaveBeast(c,f,x,y,t,preview=false){
  const pose=caveBeastPose(f,t),p=cavePen(c),bear=f.kind==='bear',w=bear?15:9;
  c.save();c.translate(Math.round(x),Math.round(y));
  caveOval(c,0,1,w,1,'#0b1623');
  if(!preview){
    const top=bear?-31:-25;
    p(-w,top,w*2,3,'#331d29');p(-w,top,Math.ceil(2*w*f.hp/f.maxHp),2,'#ff786b');
  }
  c.scale(pose.dir,1);
  const {hit,ready,step,breath}=pose,ink='#1c1626',tooth='#fff2ca';
  const skin=color=>f.flash>0?'#fff':color;
  const oval=(x,y,w,h,col)=>caveOval(c,x,y,w,h,col);
  if(f.kind==='bat'){
    const flap=Math.round(Math.sin(t*(pose.action==='move'?21:13))*4);
    c.translate(-hit*2,-10+breath+hit*3-ready);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      // 拱起的翼骨和三瓣翼膜，俯冲时收翼。
      for(let j=0;j<10-hit*3;j++){
        const top=Math.round(-3-Math.min(j,5)+Math.max(0,j-5)*.6+flap*j/9+hit*j*.6);
        const h=9-Math.floor(j*.55)-(j%3===2?2:0);
        p(4+j,top,1,h,ink);p(4+j,top+1,1,h-2,j%3?'#894671':'#673b65');
        p(4+j,top,1,1,'#eb97ad');
      }
      p(3,-9,2,6,ink);p(2,-7,2,4,'#dd859c');p(2,3,1,2,'#cfa27f');
      c.restore();
    }
    oval(0,-1,5,5,ink);oval(0,-2,4,4,skin('#714f83'));
    p(-5,-3,9,3,'#392441');p(-4,-3,2,2,'#ffbe62');p(0,-3,2,2,'#ffbe62');
    p(-4,0,6,2+hit*2,ink);p(-3,1,4,1+hit*2,'#be4860');
    for(const a of [-4,0])p(a,0,1,2+hit,tooth);
  }else if(f.kind==='lizard'){
    for(let j=0;j<9;j++){
      const dy=-6+Math.round(j*(step-1)/5)-Math.max(0,j-5);
      p(7+j,dy,1,5-(j>>1),ink);p(7+j,dy,1,Math.max(1,3-(j>>1)),'#74b697');
    }
    for(const s of [-1,1]){
      const leg=5*s+step*s;
      p(leg-2,-7,4,7,'#29535a');p(leg-3,-2,4,2,'#74b697');p(leg-4,-1,2,1,tooth);
    }
    c.translate(0,breath+ready);
    oval(1,-8,9,5,ink);oval(1,-8,8,4,skin('#4d9582'));p(-6,-6,11,2,'#e1b669');
    for(let j=0;j<4;j++){
      const a=-7+4*j,b=-14-(j===1?2:0)+Math.max(j-1,0);
      p(a,b+1,5,6,'#2c4054');p(a+1,b,4,5,'#798c9c');p(a+1,b,3,2,'#c7d8cf');
      p(a,b+4,2,2,'#486473');
    }
    c.translate(-2*hit,-ready*3);
    p(-13,-10,10,7,ink);p(-12,-11,8,5,skin('#70b794'));p(-14,-9,6,3,'#95ce96');
    p(-11,-10,4,3,ink);p(-10,-10,2,2,'#ffc742');p(-13,-6,8,1+hit*2,ink);
    p(-13,-5+hit*2,8,2,'#d9b571');p(-12,-6,1,2,tooth);p(-9,-6,1,2,tooth);
  }else if(f.kind==='spider'){
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const stride=step*(j%2?1:-1)*s,dx=(7+j*2)*s;
      const knee=-14+3*j+stride,foot=-2+Math.min(0,stride)-ready*(j===3?3:0);
      p(Math.min(dx,0),knee,Math.abs(dx),2,'#512b53');
      p(dx-1,knee,2,foot-knee+2,ink);p(dx-1,knee,2,2,'#ce7390');
      p(dx+s-1,foot,2,2,'#ffce88');
    }
    const sac=-12+breath-ready*2+hit*3;
    oval(2,sac,7,6,ink);oval(2,sac,6,5,skin('#713960'));
    oval(2,sac-1,4,4,'#91b62c');p(0,sac-4,3,2,'#effd89');p(2,sac,2,3,'#c4df45');
    c.translate(-hit*3,-ready);
    oval(-3,-6,6,4,ink);p(-7,-9,8,2,'#633858');
    for(const dx of [-8,-5,-2,1])p(dx,-7,2,dx===-8||dx===1?1:2,'#ff8155');
    for(const dx of [-8,-4])p(dx,-4,2,2+hit+Math.max(0,breath),tooth);
    if(hit){p(-13,-7,4,2,'#dafa58');p(-11,-4,1,1,'#adcc32')}
  }else{
    // 后腿、肩峰、短耳、浅色口鼻和踏前的前爪。
    for(const s of [-1,1]){
      const dx=7*s+s*step;
      p(dx-3,-11,7,11,'#492735');p(dx-4,-2,7,3,ink);
    }
    const drop=ready*2+breath;
    oval(3,-13+drop,13,10,ink);oval(2,-14+drop,13,9,skin('#955433'));
    oval(-1,-16+drop,10,8,skin('#b46b39'));
    for(let j=0;j<3;j++)p(4+j*3,-21+drop+j*2,3,2,'#e19a52');
    for(const s of [-1,1]){
      const dx=s*6-step*s-(s<0?hit*7:0),dy=s<0?-hit*6:0;
      p(dx-3,-12+dy,7,11,'#683727');p(dx-4,-5+dy,7,4,'#9a5534');
      for(let j=0;j<3;j++)p(dx-4+2*j,dy-2,1,2,tooth);
    }
    c.translate(-hit*3,drop-ready*3);
    for(const dx of [-15,-4]){oval(dx,-21,3,3,ink);oval(dx,-21,2,2,'#ad6242')}
    oval(-9,-15,8,8,'#402337');oval(-9,-16,7,6,skin('#8e472e'));
    for(const dx of [-15,-8]){
      p(dx,-18,4,3,ink);p(dx+1,-17,2,1,'#ffce54');p(dx,-19,4,1,'#e89d56');
    }
    oval(-11,-12,6,3,'#e4af72');p(-14,-14,6,3,ink);
    p(-16,-10,10,2+hit*3,ink);p(-14,-9,6,1+hit*2,'#c84a51');
    p(-16,-10,2,3,tooth);p(-8,-10,2,3,tooth);
  }
  c.restore();
}
