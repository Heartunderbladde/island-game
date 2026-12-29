function buildingEllipse(g,x,y,rx,ry){
  if(g===ctx)return ell(x,y,rx,ry);
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
}
function drawBuilding(bx, by, kind, t, level, running=true, bank=null, g=ctx){
  level = level || 1;
  g.save();
  g.translate(bx, by);
  const production=BUILDINGS[kind]?.interval;
  const bsc = kind==='house' ? ([0.72,1,1.14,1.28][level-1]||1) : kind==='laboratory'||production?1:(1 + (level-1)*0.12);
  g.scale(bsc, bsc);
  const R = (x,y,w,h,c) => { g.fillStyle = c; g.fillRect(x,y,w,h); };
  const E = (x,y,rx,ry,c) => { g.fillStyle = c; buildingEllipse(g,x,y,rx,ry); };
  const wetRoof=(x,y,w)=>{
    if(g!==ctx || !frameLight?.cloud)return;
    g.save();g.globalAlpha=frameLight.cloud*(.55+.11*Math.sin(t*2+bx)+.34*frameLight.flash);
    R(x+4,y-4,w-8,1,'#bce4fa');R(x+1,y+1,Math.ceil(w*.4),1,'#e1f7ff');
    R(x+w-6,y-1,4,1,'#bce4fa');g.restore();
  };
  const roof = (x,y,w,c) => {
    R(x-2,y+3,w+4,2,'rgba(30,20,15,0.35)');
    R(x,y+1,w,3,c);R(x+2,y-2,w-4,3,c);R(x+4,y-4,w-8,2,c);
    R(x+2,y-2,w-4,1,'rgba(255,255,255,0.16)');
    wetRoof(x,y,w);
  };
  const log = (x,y,w) => {
    R(x,y,w,3,'#6d4424');R(x+1,y,w-2,1,'#a97646');R(x,y,2,3,'#d1a66c');R(x+1,y+1,1,1,'#6d4424');
  };
  const barrel = (x,y,c) => {
    R(x,y,5,6,c||'#7a5230');R(x-1,y+1,7,1,'#3e3a36');R(x-1,y+4,7,1,'#3e3a36');R(x+1,y,1,1,'rgba(255,255,255,0.25)');
  };
  const smoke = (x,y,seed) => {
    g.save();
    for(let i=0;i<4;i++){
      const p=(t*0.35+i*0.24+seed)%1;
      g.globalAlpha=(1-p)*0.42;
      E(x+Math.round(Math.sin(p*5+i)*2),y-Math.round(p*14),1+p*2,1+p*1.4,'#e4e8e8');
    }
    g.restore();
  };
  E(0,5,19,6,'rgba(0,0,0,0.22)');
  E(0,2,18,5,'rgba(92,70,42,0.22)');
  if(production && level>1){
    g.save();
    if(kind==='ranch' && bank?.x<0)g.scale(-1,1);
    drawProductionExtension(kind,level,R,E,roof,log,running,t);
    g.restore();
  }
  if(kind==='smithy'||kind==='armory'){
    const quality=forgeReqOk(2)?2:forgeReqOk(1)?1:0;
    if(quality)drawForgeExtension(kind,quality,R,E,roof,t);
  }
  if(kind === 'lumber'){
    R(-18,2,36,3,'#5c4a36');R(-16,2,32,1,'#9a815a');
    // 开放式锯木棚、木柱与木板墙
    R(-13,-12,20,13,'#7a5230');R(-12,-11,18,3,'#a97646');
    R(-11,-7,7,7,'#3b2b1d');R(-3,-7,7,7,'#8b5a2b');
    for(let i=0;i<3;i++)R(-2,-6+i*2,5,1,'#b08050');
    R(-14,-13,2,15,'#4a301c');R(5,-13,2,15,'#4a301c');
    roof(-15,-15,24,'#4c3525');
    // 锯台、旋转锯片与待加工原木
    R(-1,-3,13,3,'#5a3a24');R(0,-4,12,1,'#c29a62');R(1,0,2,4,'#3d2b20');R(9,0,2,4,'#3d2b20');
    log(1,-6,10);E(7,-4,3,3,'#aab0b8');E(7,-4,1,1,'#3f454d');
    R(7,-7,1,2,running && Math.sin(t*10)>0?'#f4fbff':'#737b84');
    // 木料堆、树桩、斧头和碎木屑
    log(-18,0,10);log(-17,-3,9);log(-16,-6,7);log(9,1,9);
    R(12,-3,5,5,'#6a4325');E(14,-3,3,1,'#c79a5e');R(15,-9,1,7,'#8a6a42');R(14,-10,3,2,'#c8d0d4');
    R(-8,4,1,1,'#d8b45a');R(-5,3,2,1,'#c79a5e');R(3,4,1,1,'#d8b45a');
    if(running) smoke(-7,-19,0.12);
  } else if(kind === 'quarry'){
    // 分层采矿坑与矿石台阶
    E(-6,1,13,6,'#555960');E(-6,0,11,5,'#8b8f96');E(-6,0,8,3,'#3f444b');
    R(-17,1,6,2,'#b0b0b8');R(-15,-3,5,2,'#777c84');R(-9,2,5,2,'#686d75');
    R(-16,-6,5,4,'#92979e');R(-15,-7,3,1,'#d0d3d8');R(-12,-4,3,3,'#666b72');
    // 木吊架、滑轮、吊绳和吊桶
    R(9,-19,3,22,'#5a3a22');R(3,-19,14,2,'#7a5230');R(4,-20,12,1,'#b08a58');
    g.strokeStyle='#6a4a2a';g.beginPath();g.moveTo(10,-16);g.lineTo(4,-5);g.stroke();
    E(14,-17,2,2,'#3f454b');R(14,-15,1,10,'#2d2925');
    R(11,-6,6,4,'#5a4632');R(12,-6,4,1,'#b0b0b8');R(12,-3,4,2,'#777c84');
    // 轨道与矿车
    for(let i=-15;i<15;i+=5)R(i,4,3,1,'#5a4632');
    R(-17,5,34,1,'#aab0b8');R(-17,7,34,1,'#737b84');
    R(1,-1,8,5,'#4b5058');R(2,-2,6,1,'#9a9fa6');R(3,-3,3,2,'#c2c6cc');
    E(3,5,2,2,'#24282e');E(8,5,2,2,'#24282e');
    R(15,1,4,3,'#9a9fa6');R(16,0,3,1,'#d0d3d8');
    if(running && Math.sin(t*3)>0.35){R(-7,-4,1,1,'#d5c6a8');R(-4,-2,2,1,'#c5b496')}
  } else if(kind === 'fiberworks'){
    R(-18,2,36,3,'#6a5238');
    // 编织棚与 stepped 草顶
    R(-16,-10,12,12,'#8b6a3c');R(-14,-7,8,8,'#3e3324');
    for(let i=0;i<4;i++)R(-15+i*3,-9,1,8,'#b59258');
    roof(-17,-14,14,'#7b6a38');
    // 大型晾晒架，纤维束分色并随风摆动
    R(-2,-13,2,16,'#5a3a22');R(16,-13,2,16,'#5a3a22');R(-3,-14,22,2,'#7a5230');
    for(let i=0;i<7;i++){
      const sway=running && Math.sin(t*2+i)>0.55?1:0;
      R(1+i*2,-11,1,7+(i%2),'#d8d098');R(1+i*2+sway,-5+(i%2),2,2,i%2?'#7fae54':'#b8c978');
      R(1+i*2,-12,2,1,'#eee4b0');
    }
    // 织机、线轴与成品纤维篮
    R(-2,-2,10,4,'#6a4a2a');R(-1,-5,1,7,'#9a7040');R(6,-5,1,7,'#9a7040');
    for(let i=0;i<5;i++)R(i,-4,1,5,i%2?'#d8e8a0':'#7fae54');
    E(12,1,5,3,'#8b5a2b');E(12,0,4,2,'#4fae52');R(10,-1,5,1,'#d8e8a0');
    barrel(-11,0,'#9a7040');
  } else if(kind === 'ranch'){
    // 栈桥顺着水面伸出，遮阳棚、晾鱼架和木桶留在岸侧。
    g.save(); g.rotate(bank ? Math.atan2(bank.y,bank.x) : 0);
    R(-5,-5,23,11,'#553723');
    for(let i=-4;i<18;i+=3){
      R(i,-5,2.6,10,i%2?'#bc8756':'#d39b63');
      R(i,-4,1,1,'#f5d294'); R(i,3,1,1,'#684127');
    }
    for(const y of [-5,5]){ R(15,y-1,3,3,'#62442a'); R(15,y-1,3,1,'#f6cd80'); }
    g.restore();
    g.scale(bank?.x<0?-1:1,1);
    R(-19,0,20,4,'#7f512d'); R(-18,0,18,1,'#e5ac6c');
    R(-18,-12,2,14,'#704427'); R(-4,-12,2,14,'#704427'); R(-16,-10,12,1,'#d3b47d');
    R(-19,-17,16,4,'#123d50'); R(-20,-14,19,4,'#236d84');
    for(let i=0;i<5;i++) R(-20+4*i,-14,3,5,i%2?'#f1dfb0':'#41adbc');
    for(let i=0;i<3;i++){
      R(-15+4*i,-9,1,4,'#815632'); R(-16+4*i,-7,3,4,'#77acc5');
      R(-15+4*i,-6,1,3,'#e6fbff');
    }
    barrel(-17,-1); R(-8,1,5,4,'#ab5732'); R(-8,2,5,2,'#fff0d2');
  } else if(kind === 'distillery'){
    // 砖石耐热地基
    R(-18,1,36,4,'#5a4a3c');for(let x=-16;x<17;x+=6)R(x,2,4,1,'#9a8270');
    // 铜制加热釜与炉火
    R(-14,-10,13,12,'#a86032');E(-7,-10,7,3,'#d08a4a');R(-13,-8,2,8,'#e0a060');
    R(-12,-4,8,6,'#4a3026');R(-9,-17,3,7,'#6a4a3a');
    if(running){
      R(-10,-3,5,4,'#ff8a3a');R(-9,-2,3,2,'#ffd94a');
      smoke(-7,-18,0.42); smoke(-7,-23,0.31);
    }
    // 冷凝罐、完整铜管、阀门与淡水滴
    R(4,-14,9,16,'#7f8b91');E(8,-14,5,2,'#c4d0d4');R(5,-12,2,11,'#aebdc2');
    R(-1,-12,6,2,'#c07a3a');R(-2,-12,2,6,'#c07a3a');R(0,-8,2,7,'#c07a3a');R(0,-3,7,2,'#c07a3a');
    E(1,-7,3,3,'#6a4a2a');E(1,-7,1,1,'#ffd94a');
    R(13,-8,2,8,'#aebdc2');R(13,-1,5,2,'#aebdc2');barrel(14,0,'#6a8aa8');
    if(running) R(16,1,1,2,Math.sin(t*5)>0?'#7fd4f5':'#4aa8e0');
    R(6,-8,4,3,'#e8f0f0');R(7,-7,2,1,'#4aa8e0');
  } else if(kind === 'kitchen'){
    // 石基、开放式灶棚与柴火灶：配给厨房把生食和木柴烧成熟食。
    R(-18,1,36,4,'#5a4a3c');for(let x=-16;x<17;x+=6)R(x,2,4,1,'#9a8270');
    R(-16,-11,19,13,'#7a5230');for(let y=-9;y<-1;y+=3)R(-15,y,17,1,'#a97646');
    R(-17,-12,2,14,'#4a301c');R(1,-12,2,14,'#4a301c');roof(-18,-15,22,'#4c3525');
    // 烟囱与炊烟
    R(-11,-23,4,10,'#66554b');R(-12,-24,6,2,'#8b7668');
    if(running) smoke(-9,-27,0.18);
    // 灶台、铁锅与炉火
    R(4,-5,13,6,'#5d4a3a');R(5,-3,11,4,'#2b1c16');
    if(running){R(7,-2,7,3,'#ff8a3a');R(8,-1,4,2,'#ffd94a');R(10,-2,1,2,'#fff0a0');}
    E(10,-7,7,3,'#2f2f33');E(10,-8,6,2,'#aeb6bc');R(4,-8,3,2,'#8f989f');
    if(running){E(9,-11,2,2,'rgba(235,240,235,.28)');E(12,-13,1.5,2,'rgba(235,240,235,.2)');}
    // 配给牌与木柴堆
    R(-10,-8,7,5,'#d8c9a0');R(-9,-7,5,3,'#f3e6c2');E(-6.5,-5.6,2,1.1,'#b45a3a');R(-7,-6.5,1,1,'#7a3a24');
    R(-17,-3,3,4,'#6b4a2c');R(-17,-5,3,2,'#a97646');R(-13,-3,3,4,'#8b5a2b');R(-14,-6,3,2,'#c79a5e');
  } else if(kind === 'collector'){
    // 石基、集雨棚与蓄水罐：木材生火煮沸雨水，纤维滤芯过滤。
    R(-18,1,36,4,'#4d5c52');for(let x=-16;x<17;x+=6)R(x,2,4,1,'#8d9c92');
    // 棚柱、烟囱与集雨顶棚
    R(-17,-12,2,14,'#5a4632');R(1,-12,2,14,'#5a4632');
    R(-10,-22,3,10,'#6a5a4a');R(-11,-23,5,2,'#8a7a6a');
    roof(-18,-16,20,'#3f5668');
    R(-18,-13,20,1,'#8fd3ff');
    if(running) smoke(-8.5,-25,0.37);
    // 雨水滑槽、滤芯架与垂下的纤维
    R(2,-12,2,6,'#7f8b91');R(2,-7,6,2,'#7f8b91');
    R(-15,-12,2,8,'#5a3a22');R(-4,-12,2,8,'#5a3a22');R(-16,-13,14,2,'#7a5230');
    for(let i=0;i<4;i++){R(-13+i*3,-11,1,7,i%2?'#b8c978':'#6fce62');R(-13+i*3,-4,2,2,i%2?'#d8e8a0':'#7fae54');}
    // 柴火炉与火焰
    R(-14,-2,11,5,'#6a5a4a');R(-13,-1,9,3,'#2a1b15');
    if(running){R(-11,0,5,2,'#ff8a3a');R(-10,1,3,1,'#ffd94a');}
    // 蓄水罐、水位窗与出水管
    R(5,-13,12,16,'#7f8b91');E(11,-13,6,2,'#c4d0d4');R(6,-11,2,12,'#aebdc2');
    for(const y of [-8,-2])R(4,y,14,1,'#4f5b60');
    R(10,-5,6,4,'#e8f0f0');R(11,-4,4,2,'#4aa8e0');
    R(4,-6,2,5,'#c07a3a');R(4,-2,6,2,'#c07a3a');
    R(17,-8,2,7,'#aebdc2');R(17,-2,5,2,'#aebdc2');barrel(15,0,'#6a8aa8');
    if(running){R(13,1,1,2,Math.sin(t*5)>0?'#7fd4f5':'#4aa8e0');R(19,0,1,1,'#8fd3ff');}
  } else if(kind === 'laboratory'){
    drawLabStage(level,R,E,roof);
  } else if(kind === 'clinic'){
    R(-18,2,36,4,'#4d5c52');R(-16,-12,30,15,'#d0d9d2');roof(-18,-17,34,'#527068');
    R(-4,-8,8,11,'#31453f');R(-12,-8,6,6,'#9fd5e8');R(7,-8,6,6,'#9fd5e8');
    R(-3,-22,6,13,'#edf6ff');R(-8,-19,16,5,'#edf6ff');R(-1,-20,2,9,'#d85a5a');R(-6,-17,10,2,'#d85a5a');
    // 门前的药箱
    R(9,-4,6,3,'#354f52');R(6,-2,12,8,'#354f52');R(7,-1,10,6,'#fff5d8');
    R(11,-1,2,6,'#cb4841');R(9,1,6,2,'#cb4841');
  } else if(kind === 'powderworks'){
    // 青石防火墙、红瓦屋檐和黄铜箍火药桶
    R(-18,1,36,5,'#404451');R(-16,-13,27,16,'#717d89');
    for(let y=-11;y<2;y+=4)for(let x=-15;x<8;x+=6)R(x,y,5,3,'#93a0a7');
    roof(-18,-17,32,'#913c30');R(-17,-15,30,1,'#e48550');
    R(-10,-10,10,13,'#453022');R(-9,-9,8,11,'#815337');
    for(const y of [-8,-2])R(-9,y,8,1,'#eda856');
    R(-5,-9,1,11,'#493328');R(3,-10,6,5,'#273645');R(5,-10,1,5,'#9e7951');
    // 屋顶警示牌
    R(-10,-22,10,10,'#492d28');R(-9,-21,8,8,'#ffd16a');
    R(-6,-20,2,4,'#683324');R(-6,-15,2,1,'#683324');
    barrel(2,-1,'#bd5538');
    R(10,-10,2,5,'#3c302c');R(11,-11,5,2,'#dbb977');R(15,-10,2,3,'#dbb977');
    R(8,-6,9,12,'#602c28');R(9,-6,7,11,'#c14a33');R(10,-5,2,9,'#ea7449');
    for(const y of [-5,2])R(7,y,11,2,'#efc572');
  } else if(kind === 'beacon'){
    E(0,4,17,5,'#5b5446');R(-8,-22,16,26,'#d6caa8');R(-10,-24,20,4,'#6b5740');
    R(-6,-32,12,9,'#34465a');R(-8,-34,16,3,'#d8b45a');R(-2,-38,4,5,'#6b5740');
    E(0,-28,4,4,'#fff0a0');R(-3,-29,6,2,'#fff6c8');
    g.save();g.globalAlpha=.12+.05*Math.sin(t*3);R(0,-30,45,3,'#ffe5a0');g.restore();
  } else if(kind === 'house'){
    drawHouseStage(level,t,R,E,roof,smoke,g);
  } else if(kind === 'smithy'){
    R(-18,2,36,3,'#555158');
    // 石砌锻炉、烟囱与开放炉火
    R(-17,-11,18,13,'#66636a');R(-16,-10,16,2,'#929098');roof(-18,-15,20,'#3e3226');
    R(-13,-21,6,11,'#4a4442');R(-14,-22,8,2,'#737078');smoke(-10,-24,0.25);
    R(-14,-6,11,8,'#241d1a');R(-12,-4,7,5,'#c44b2e');R(-11,-3,5,4,'#ff8a3a');R(-9,-2,2,2,'#ffd94a');
    // 铁砧、锻锤、淬火桶与工具架
    R(4,-3,9,3,'#292d33');R(6,-6,5,3,'#3e454d');R(5,0,6,3,'#24282e');R(6,-6,4,1,'#b8c0c8');
    R(10,-11,1,7,'#7a5230');R(8,-12,5,2,'#aab0b8');
    barrel(13,0,'#4a6070');R(14,0,3,1,'#7fd4f5');
    R(0,-11,2,11,'#6a4a2a');R(0,-10,5,1,'#9a7048');R(3,-9,1,5,'#c8d0d8');R(1,-8,1,4,'#8a8a92');
    if(Math.sin(t*8)>0.25){R(7,-8,1,1,'#ffd94a');R(10,-6,1,1,'#ff9a3a');R(5,-10,1,1,'#fff0a0')}
  } else if(kind === 'armory'){
    R(-18,2,36,3,'#4a4640');
    // 加固武器库与蓝钢屋顶
    R(-17,-12,19,14,'#6a523a');for(let i=0;i<4;i++)R(-16,-10+i*3,17,1,'#8a6a4a');
    roof(-18,-16,21,'#34465a');R(-14,-7,8,9,'#2a2018');R(-12,-6,4,7,'#5a3a28');
    // 交叉火枪招牌与金属包角
    R(-15,-18,1,8,'#c8d0d8');R(-11,-18,1,8,'#c8d0d8');R(-16,-17,4,1,'#d8b45a');R(-12,-12,4,1,'#d8b45a');
    R(-17,-12,2,2,'#aab0b8');R(0,-12,2,2,'#aab0b8');
    // 射击靶、武器架与弹药箱
    R(11,-13,2,15,'#6a4a2a');E(12,-12,6,6,'#d8cfb0');E(12,-12,4,4,'#b84a3a');E(12,-12,2,2,'#f0e0c0');E(12,-12,1,1,'#b84a3a');
    R(3,-3,8,2,'#6a4a2a');R(4,-8,1,6,'#2f333b');R(7,-9,1,7,'#5a3a1e');R(9,-7,1,5,'#aab0b8');
    R(2,0,6,4,'#7a5a30');R(3,0,4,1,'#b08040');R(10,1,5,3,'#5a4632');
    R(14,-11,1,1,Math.sin(t*4)>0.7?'#2a2a2a':'#d8cfb0');
  } else {
    R(-16,-11,28,13,'#6a523a');roof(-17,-15,30,'#3e3226');R(-4,-6,7,8,'#2a2018');barrel(11,0);
  }
  if(kind==='house' && level===1)wetRoof(-15,-12,28);
  g.restore();
}
// 扩建部分置于原工作的设备后方，保留锯台、炉火与靠水栈桥的动作空间。
function drawProductionExtension(kind,lv,R,E,roof,log,running,t){
  const dark='#453225',wood='#a97646',iron='#455565',rim='#a9c6d4',gold='#e8c979';
  const mill=lv>=3,master=lv===4;
  const tank=(x,y,color)=>{
    R(x,y,10,-y,iron);R(x+1,y,8,-y-1,color);R(x+2,y,2,-y-2,rim);
    E(x+5,y,5,2,rim);R(x-1,y+4,12,2,iron);R(x-1,y+11,12,2,iron);
  };
  const wheel=(x,y,r)=>{
    E(x,y,r,r,dark);E(x,y,r-1,r-1,master?gold:rim);E(x,y,r-3,r-3,iron);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+(running?t*2:0);
      R(x-1+Math.round(Math.cos(a)*(r-3)),y-1+Math.round(Math.sin(a)*(r-3)),2,2,'#edf6ff');
    }
    E(x,y,2,2,wood);
  };
  if(kind==='lumber'){
    R(8,-17,12,20,dark);roof(5,-19,17,'#784931');
    for(let i=0;i<4;i++)log(9,-15+3*i,10);
    if(mill){R(-7,-28,21,16,wood);roof(-10,-29,26,'#59382a');wheel(5,-23,7)}
    if(master){R(-20,-32,4,35,dark);wheel(-15,-29,7);R(-19,-23,10,2,gold)}
  }else if(kind==='quarry'){
    R(-18,-14,20,9,iron);R(-15,-19,14,5,rim);R(-11,-22,8,4,'#777c84');
    for(let x=-17;x<0;x+=6)R(x,-13,4,5,'#aab0b8');
    if(mill){
      R(-5,-29,4,29,dark);R(-18,-31,25,4,wood);R(-15,-28,1,10,iron);wheel(-3,-28,5);
      R(-19,-21,9,5,dark);R(-18,-20,7,2,rim);
    }
    if(master){R(5,-32,7,15,iron);R(3,-33,18,3,gold);R(18,-30,1,10,dark);wheel(8,-30,6)}
  }else if(kind==='ranch'){
    R(-22,-20,3,24,dark);R(-22,-22,22,3,wood);R(-10,-22,2,9,wood);
    for(let x=-19;x<-4;x+=4)R(x,-19,2,4,'#d3eded');
    if(mill){
      R(-13,-30,3,14,dark);R(-14,-32,22,3,'#276c80');R(5,-30,1,16,dark);
      E(5,-14,5,4,'#538da0');R(2,-15,6,2,'#d3eded');wheel(-11,-26,5);
    }
    if(master){roof(-22,-34,24,'#123d50');R(-21,-32,22,2,gold);R(-20,-31,2,10,wood)}
  }else if(kind==='fiberworks'){
    R(-8,-22,2,17,dark);R(15,-22,2,15,dark);R(-9,-23,27,2,wood);
    for(let i=0;i<6;i++)R(-5+i*3,-21,2,7,i%2?'#b8c978':'#eee4b0');
    if(mill){R(-17,-28,12,12,dark);wheel(-11,-24,8);roof(-20,-30,18,'#526039')}
    if(master){roof(-5,-32,27,'#386048');R(-5,-29,27,2,gold);wheel(9,-24,6)}
  }else if(kind==='kitchen'){
    R(16,-16,3,18,dark);roof(1,-18,20,'#ac5131');R(2,-15,18,2,'#ffd598');
    if(mill){
      R(-3,-28,18,10,wood);roof(-5,-29,22,'#8a3927');
      for(let x=0;x<14;x+=5)R(x,-25,3,5,running?'#ffd94a':dark);
    }
    if(master){R(11,-37,7,18,iron);R(10,-38,9,3,gold);R(11,-31,7,2,gold);roof(-20,-31,17,'#ac5131')}
  }else if(kind==='clinic'||kind==='powderworks'){
    const clinic=kind==='clinic',tile=clinic?'#39665e':'#823328';
    R(10,-19,11,21,iron);roof(8,-21,15,tile);R(13,-16,5,6,clinic?'#9fd5e8':gold);
    if(mill){
      R(-14,-27,26,13,clinic?'#d0d9d2':'#717d89');roof(-16,-30,30,tile);
      for(let x=-11;x<10;x+=7)R(x,-25,5,4,clinic?'#58a5b9':dark);
    }
    if(master){R(-21,-31,8,30,iron);roof(-23,-33,12,tile);R(-21,-29,8,2,gold)}
  }else if(kind==='distillery'){
    tank(10,-22,'#b86b36');
    if(mill){
      tank(-4,-31,'#b86b36');R(4,-28,13,2,wood);R(15,-27,2,6,wood);
      for(let y=-27;y<-15;y+=4)R(-6,y,14,2,'#f7b875');
    }
    if(master){tank(-20,-33,'#bd7441');R(-16,-36,18,2,gold);wheel(-14,-22,5)}
  }else if(kind==='collector'){
    tank(10,-22,'#4aa8e0');
    if(mill){
      R(4,-29,3,18,iron);R(-9,-30,28,4,'#316483');R(-11,-33,8,4,iron);R(13,-33,8,4,iron);
      R(-8,-29,26,2,'#8fd3ff');R(5,-27,1,10,'#8fd3ff');
    }
    if(master){tank(-20,-30,'#3479ac');roof(-21,-34,24,iron);R(-20,-31,23,2,gold)}
  }
  if(master){
    const x=kind==='ranch'?-13:0;
    R(x,-41,2,14,dark);R(x+2,-41,10,6,gold);R(x+11,-39,4,5,'#c78938');
    R(x+4,-40,3,3,'#fff0a0');R(-20,2,40,3,gold);
  }
}
function drawForgeExtension(kind,q,R,E,roof,t){
  const master=q===2,smith=kind==='smithy',steel='#34465a',gold='#e8c979';
  R(-4,-18,23,20,master?steel:'#69462f');roof(-6,-21,27,master?'#285674':'#524338');
  R(-4,-17,24,2,master?gold:'#be8e54');
  if(smith){
    R(4,-13,12,12,'#251f1d');
    for(let i=0;i<3;i++)R(5,-12+3*i,10,2,'#b47036');
  }else{
    for(let x=3;x<19;x+=4){R(x,-24,2,20,'#abbac6');R(x-1,-20,4,2,gold)}
  }
  if(master){
    for(const x of [-3,10]){
      R(x,-32,6,11,steel);R(x-1,-33,8,3,gold);R(x,-27,6,2,'#8fd3ff');
      R(x+2,-36-Math.round(Math.sin(t*9+x)),1,2,'#ffb041');
    }
    R(-18,2,38,3,gold);R(-19,-14,3,17,steel);
    if(smith){
      R(3,-15,14,13,'#171b22');R(5,-13,10,10,'#c44b2e');
      E(10,-8,4,4,'#ff8a3a');R(8,-9,4,5,'#fff0a0');
    }else{
      R(-16,-27,12,9,steel);R(-14,-29,8,13,gold);R(-11,-27,2,9,steel);
    }
  }
}
// 从观测舱向两侧扩建，保留中央发光的玻璃烧瓶。
function drawLabStage(lv,R,E,roof){
  const ink='#182c3a',steel='#49677a',rim='#a9c6d4',glass='#8fd3ff',light='#edf6ff',gold='#e8c979';
  const w=[13,18,21,23][lv-1];
  R(-w,1,2*w,5,ink);R(1-w,1,2*w-2,2,rim);
  if(lv>=2){
    R(8,-15,10,16,steel);R(11,-11,5,8,ink);R(12,-10,3,5,glass);
    R(13,-29,2,14,rim);R(10,-26,8,2,ink);R(12,-30,4,3,gold);
    R(-12,-19,32,5,ink);R(-12,-19,32,2,rim);
    R(9,-16,2,12,gold);R(9,-4,8,2,gold);
  }
  if(lv>=3){
    R(-20,-21,15,22,steel);
    for(const x of [-18,-13]){R(x,-16,4,14,ink);R(x,-15,3,10,glass)}
    E(-10,-23,11,12,ink);E(-10,-23,9,10,'#439daf');
    R(-16,-29,4,5,glass);R(-15,-30,4,2,light);
    R(-11,-33,2,12,rim);R(-21,-25,22,2,rim);
    R(-22,-22,24,4,ink);R(-22,-22,24,2,lv===4?gold:rim);
  }
  if(lv===4){
    R(-5,-32,12,19,ink);R(-3,-32,8,17,steel);
    for(const x of [-4,4])R(x,-29,2,14,gold);
    R(-7,-33,16,4,ink);R(-7,-33,16,2,gold);
    E(1,-38,10,4,gold);E(1,-38,8,2,ink);
    R(-2,-42,6,9,'#6fe0c0');R(0,-45,2,12,light);
    R(-1,-46,4,2,'#ffe5a0');R(-5,-37,12,2,'#ffe5a0');
    R(-21,3,42,2,gold);
  }
  R(-10,-12,20,14,steel);roof(-12,-14,24,'#263c50');
  R(-10,-11,20,1,lv===4?gold:rim);
  for(const x of [-8,5]){R(x,-8,4,8,ink);R(x,-8,3,5,glass);R(x,-8,1,4,light)}
  R(-4,-9,9,11,ink);R(-1,-13,3,9,glass);R(-2,-13,5,2,light);
  E(0,-3,3,3,'#6fe0c0');R(-2,-5,2,2,light);
}
const HOUSE_STAGE_NAMES=['营地木棚','木屋','石基木楼','潮汐庄园'];
function houseStageName(level){return HOUSE_STAGE_NAMES[Math.max(0,Math.min(3,(level||1)-1))]}
function drawHouseStage(level,t,R,E,roof,smoke,g=ctx){
  const win=(x,y,w=5,h=5,warm=false)=>{
    R(x,y,w,h,'#3b2b22');R(x+1,y+1,w-2,h-2,warm?'#ffe59a':'#8fd3ff');
    R(x+2,y+1,1,h-2,'rgba(255,255,255,.45)');R(x+1,y+2,w-2,1,'rgba(50,40,30,.35)');
  };
  const lantern=(x,y)=>{
    g.save();g.globalAlpha=.2+.12*Math.sin(t*4+x);E(x,y,4,4,'#ffd76a');g.restore();
    R(x-1,y-2,3,4,'#3a2c22');R(x,y-1,1,2,'#ffe59a');
  };
  if(level<=1){
    R(-15,2,30,4,'#5c4935');R(-13,-8,25,10,'#795738');R(-12,-7,4,9,'#8b6643');R(-7,-8,2,10,'#5e412a');
    for(let i=0;i<4;i++)R(-12,-6+i*2,23,1,i%2?'#68492f':'#8d6945');
    R(-15,-11,28,4,'#5d4c34');R(-12,-14,22,3,'#6f5d3e');R(-9,-16,14,2,'#7f6b45');
    R(-5,-14,7,3,'#8c7954');R(4,-12,5,3,'#4f432f');R(-13,-10,3,2,'#3f3425');
    R(-3,-6,5,8,'#34261d');R(-2,-5,3,6,'#4b3524');R(1,-3,1,1,'#d8b45a');
    R(-11,-4,5,4,'#706452');R(-10,-3,3,2,'#8b7c66');R(7,-5,2,2,'#2b2119');
    R(10,0,5,3,'#5c422b');R(11,-2,4,2,'#8b6540');R(-17,3,4,2,'#7c6245');
  }else if(level===2){
    R(-18,2,36,4,'#665440');R(-16,-12,30,15,'#a8794d');
    for(let i=0;i<4;i++)R(-15,-10+i*3,28,1,'#c49a68');
    roof(-18,-17,34,'#3f5668');R(-11,-22,5,10,'#76513c');R(-12,-23,7,2,'#9a7156');smoke(-8,-25,0.62);
    R(-4,-8,8,11,'#35271f');R(-2,-6,2,2,'#d8b45a');
    R(-13,-8,6,6,'#8fd3ff');R(7,-8,6,6,'#8fd3ff');R(-10,-8,1,6,'#f0e0c0');R(10,-8,1,6,'#f0e0c0');
    R(-13,-5,6,1,'#f0e0c0');R(7,-5,6,1,'#f0e0c0');R(13,-1,5,6,'#7a5230');R(12,1,7,1,'#3e3a36');
    R(-17,0,7,2,'#8b5a2b');R(-16,-2,5,2,'#e8c979');
  }else if(level===3){
    R(-22,1,44,6,'#656d70');for(let x=-20;x<20;x+=7){R(x,2,5,2,'#8b9293');R(x+1,4,4,1,'#4d5558')}
    R(-18,-24,36,25,'#9b6d45');R(-18,-13,36,2,'#5a3c26');R(-17,-24,2,25,'#5f412b');R(15,-24,2,25,'#5f412b');
    for(let y=-22;y<-14;y+=3)R(-15,y,30,1,'#b08054');for(let y=-10;y<-1;y+=3)R(-15,y,30,1,'#8a603c');
    roof(-21,-31,42,'#2f4b5c');R(-5,-35,10,6,'#8b6542');roof(-7,-38,14,'#3f6174');win(-2,-34,4,3,true);
    R(11,-40,6,12,'#7b7f7d');R(10,-42,8,3,'#555c5d');R(12,-38,4,1,'#a6abaa');smoke(14,-44,.2);
    win(-13,-21,5,5,true);win(7,-21,5,5,false);win(-14,-8,5,5,false);win(9,-8,5,5,true);
    R(-5,-9,10,11,'#35271f');R(-7,-11,14,3,'#3f5668');R(-6,-9,1,10,'#d8b45a');R(5,-9,1,10,'#d8b45a');
    R(-4,-7,2,2,'#ffd76a');R(-15,-12,7,2,'#5a3c26');R(-14,-11,5,2,'#e07a5a');
    R(7,-12,7,2,'#5a3c26');R(8,-11,5,2,'#8fc76a');lantern(-8,-7);lantern(8,-7);
    R(18,-8,7,10,'#8a623d');roof(17,-12,10,'#59412c');R(19,-5,4,6,'#3b2b20');
    R(-24,2,4,3,'#6a4a2a');R(-22,-1,1,4,'#8b6a3a');
  }else{
    R(-26,2,52,7,'#5c686d');for(let x=-24;x<24;x+=8){R(x,3,6,2,'#899496');R(x+1,6,5,1,'#404c52')}
    R(-23,-28,46,30,'#8e633f');R(-21,-27,42,6,'#c49a68');R(-23,-15,46,2,'#d8b45a');R(-23,-8,46,1,'#5a3c26');
    for(let x=-20;x<20;x+=8)R(x,-26,2,28,'#6b492f');
    R(-25,-20,3,21,'#e0c38a');R(22,-20,3,21,'#e0c38a');
    roof(-25,-38,28,'#2f6373');roof(0,-38,28,'#2f6373');
    R(-22,-35,24,2,'#d8b45a');R(2,-35,24,2,'#d8b45a');R(-17,-41,14,2,'#63a4ad');R(4,-41,14,2,'#63a4ad');
    R(11,-50,12,23,'#a8794d');R(12,-48,10,3,'#e0c38a');R(12,-32,10,1,'#d8b45a');
    roof(8,-56,18,'#276b78');R(10,-57,14,2,'#e8c979');R(15,-64,2,8,'#5a3d25');
    const flagX=Math.sin(t*3)>0?2:0;R(17,-63+flagX,8,4,'#d8b45a');R(19,-62+flagX,6,2,'#2f6373');
    R(9,-45,16,3,'#d8b45a');R(10,-42,1,6,'#f2ead8');R(22,-42,1,6,'#f2ead8');
    win(13,-47,6,5,true);win(14,-38,5,4,true);
    for(const [x,y,w] of [[-18,-25,6],[-10,-25,6],[5,-25,6],[15,-25,5],[-18,-13,6],[-10,-13,6],[5,-13,6],[14,-13,5]])win(x,y,w,5,true);
    R(-5,-12,10,14,'#2d2420');R(-3,-10,6,10,'#4a3324');R(1,-5,1,2,'#ffd76a');
    R(-12,-16,24,3,'#d8b45a');R(-10,-14,1,4,'#f2ead8');R(8,-14,1,4,'#f2ead8');
    R(-9,-4,2,2,'#5ac8c0');R(7,-4,2,2,'#5ac8c0');
    R(-31,-17,8,12,'#5f8a94');E(-27,-18,5,2,'#8fc3cb');R(-29,-5,2,7,'#6b4b2e');R(-24,-5,2,7,'#6b4b2e');R(-24,-11,7,1,'#d8b45a');
    R(-20,3,9,2,'#6a4a2a');R(-19,1,7,2,'#e06a5a');R(11,3,10,2,'#6a4a2a');R(12,1,8,2,'#8fc76a');
    R(-15,-49,4,9,'#7b7f7d');R(-16,-50,6,2,'#555c5d');smoke(-13,-53,.1);smoke(14,-68,.55);
    lantern(-9,-9);lantern(9,-9);lantern(0,-19);
    g.save();g.globalAlpha=.08+.04*Math.sin(t*2.5);E(0,-20,30,32,'#5fe0d0');g.restore();
  }
}
function drawRuinedBuilding(bx,by,b,t,g=ctx){
  const level=b.level||1,scale=1+(level-1)*.12;
  g.save();g.translate(bx,by);g.scale(scale,scale);
  g.fillStyle='rgba(0,0,0,.22)';buildingEllipse(g,0,5,19,6);
  g.fillStyle='#4d4740';g.fillRect(-17,1,34,4);
  g.fillStyle='#696159';g.fillRect(-14,-5,8,7);g.fillRect(4,-3,10,5);
  g.fillStyle='#918376';g.fillRect(-13,-6,6,2);g.fillRect(5,-4,7,2);
  g.fillStyle='#302b28';g.fillRect(-12,-3,4,4);g.fillRect(6,-1,5,2);
  g.save();g.translate(-1,-3);g.rotate(-.32);g.fillStyle='#51402f';g.fillRect(-12,-2,25,3);g.restore();
  g.fillStyle='#a3937e';g.fillRect(-19,3,5,3);g.fillRect(14,2,6,3);g.fillRect(-5,4,5,2);
  g.fillStyle='#6a5b4c';g.fillRect(-18,1,3,2);g.fillRect(16,-1,3,3);
  if(Math.sin(t*2+b.pos.x)>.65){g.fillStyle='rgba(184,164,137,.45)';g.fillRect(-8,-9,2,2);g.fillRect(7,-7,1,1)}
  g.restore();
}
function buildingBarOffset(b){
  const i=(b.level||1)-1;
  if(b.type==='laboratory')return [36,48,53,64][i];
  if(BUILDINGS[b.type]?.interval)return [46,48,54,60][i];
  if(b.type==='house')return [26,40,60,88][i];
  return 36+6*i;
}
function drawLabProgress(bx,by,b){
  const project=TECHS[state.tech.active];
  if(!project || !buildingIsActive(b)) return;
  const x=bx-15,y=by-buildingBarOffset(b)-7;
  const ratio=Math.max(0,Math.min(1,state.tech.progress/project.time));
  ctx.fillStyle='#071626';ctx.fillRect(x-1,y-1,32,5);
  ctx.fillStyle='#12304a';ctx.fillRect(x,y,30,3);
  ctx.fillStyle='#8fd3ff';ctx.fillRect(x,y,Math.round(30*ratio),3);
}
function drawBuildingHealth(bx,by,b){
  const ratio=Math.max(0,Math.min(1,b.hp/b.maxHp)),w=30,y=Math.round(by-buildingBarOffset(b));
  ctx.fillStyle='rgba(5,12,20,.78)';ctx.fillRect(Math.round(bx-w/2)-1,y-1,w+2,5);
  ctx.fillStyle='#401d20';ctx.fillRect(Math.round(bx-w/2),y,w,3);
  ctx.fillStyle=ratio>.55?'#6fce62':ratio>.25?'#ffc857':'#ff5f56';
  ctx.fillRect(Math.round(bx-w/2),y,Math.max(1,Math.round(w*ratio)),3);
}
function drawDock(o, t){
  if(!o.dockPos){const p=islandShorePoint(o,o.x+o.R,o.y,-5);o.dockPos={x:p.x,y:p.y}}
  const sp = o.dockPos;
  let ang = Math.atan2(sp.y-o.y, sp.x-o.x);
  if(!isFinite(ang)) ang = 0.6;
  const px = Math.round(sp.x - cam.x);
  const py = Math.round(sp.y - cam.y);
  drawDockShape(ctx,px,py,ang,t);
}
function drawDockShape(ctx,px,py,ang,t){
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(ang);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-2, 6, 46, 5);
  // 加宽加长的木码头，独立铺板、钉孔与桥桩
  ctx.fillStyle = '#4a3828'; ctx.fillRect(-1, -5, 44, 11);
  ctx.fillStyle = '#8a6a46'; ctx.fillRect(0, -4, 42, 9);
  for(let i=0;i<14;i++){
    ctx.fillStyle = i%2 ? '#a98256' : '#967349';
    ctx.fillRect(i*3, -3, 2, 7);
    ctx.fillStyle = '#3e3328'; ctx.fillRect(i*3+1, -2, 1, 1); ctx.fillRect(i*3+1, 2, 1, 1);
  }
  ctx.fillStyle = '#3e2e1e';
  for(const x of [3,15,28,39]){ctx.fillRect(x,-8,3,5);ctx.fillRect(x,5,3,7)}
  ctx.fillStyle = '#c29a62'; for(const x of [3,15,28,39]){ctx.fillRect(x,-8,3,1);ctx.fillRect(x,5,3,1)}
  // 系船柱、绳索、货箱与吊货木架
  ctx.fillStyle = '#2f333b'; ctx.fillRect(18,-6,2,3);ctx.fillRect(18,4,2,3);
  ctx.strokeStyle='#c4a46a';ctx.beginPath();ctx.moveTo(19,-4);ctx.quadraticCurveTo(25,-9,31,-4);ctx.stroke();
  ctx.fillStyle='#7a5a30';ctx.fillRect(7,-8,7,5);ctx.fillRect(24,3,7,5);
  ctx.fillStyle='#b08040';ctx.fillRect(8,-8,5,1);ctx.fillRect(25,3,5,1);
  ctx.fillStyle='#3e2e1e';ctx.fillRect(10,-8,1,5);ctx.fillRect(27,3,1,5);
  ctx.fillStyle='#6a4a2a';ctx.fillRect(33,-16,2,13);ctx.fillRect(33,-16,9,2);
  ctx.fillStyle='#2d2925';ctx.fillRect(40,-14,1,7);ctx.fillRect(38,-8,5,3);
  // 信号灯与码头旗
  ctx.fillStyle='#4a3a2a';ctx.fillRect(39,-23,2,8);
  ctx.fillStyle=Math.sin(t*4)>0?'#ffd94a':'#e8b83a';ctx.fillRect(41,-22,6,4);
  ctx.fillStyle='#fff0b0';ctx.fillRect(42,-22,2,1);
  ctx.restore();
}
