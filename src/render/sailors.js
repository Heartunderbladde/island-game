const sailorMotion=new WeakMap();
function sailorFrame(key,t,offset=0){
  const rate={walk:10,run:14,carry:10,idle:5,doing:8,axe:9,mining:9,dig:11,attack:13,hamering:20};
  return Math.floor(t*rate[key]+offset)%sailorStrips[key].frames;
}
function sailorPose(person,t){
  // 根据实际位移决定朝向，停在队列里或等候下船时不原地踏步。
  let m=sailorMotion.get(person);
  if(!m){
    m={x:person.x,y:person.y,face:(person.tx??person.x)<person.x?-1:1,last:-1};
    sailorMotion.set(person,m);
  }
  const dx=person.x-m.x,dy=person.y-m.y;
  if(Math.abs(dx)>.04)m.face=Math.sign(dx);
  if(Math.abs(dx)+Math.abs(dy)>.01)m.last=t;
  m.x=person.x;m.y=person.y;
  const moving=t-m.last<.09;
  let key=moving?'walk':'idle',face=m.face;
  if(person.st==='fight' && person.target){
    face=person.target.x<person.x?-1:1;
    if(!moving)key=isRangedWeapon(crewWeapon(person))?'idle':'attack';
  }else if(person.repair?.phase==='fix'){
    key='hamering';face=person.repair.building.pos.x<person.x?-1:1;
  }else if(person.carry || person.repair?.phase==='carry')key='carry';
  else if(person.digging && !person.repair && ['shore','work'].includes(person.st))key='dig';
  else if(person.st==='gather')key=({wood:'axe',stone:'mining',food:'dig'})[person.pick]||'doing';
  else if(moving && ['rally','flee'].includes(person.st))key='run';
  let frame=sailorFrame(key,t,person.phase||person.seed||0);
  if(key==='carry'&&!moving)frame=0;
  if(key==='attack')frame=sailorAttackFrame(person.atkT,crewAtkCd(person));
  return {key,face,frame};
}
function sailorAttackFrame(remaining,cd){
  // 伤害生效在冷却开始的瞬间。之前挥剑，之后收势。
  return (6+Math.floor(10*Math.max(0,1-(remaining||0)/cd)))%10;
}
function builderFrame(age){
  // 第一轮完整蓄势，第二轮紧接着抬锤；第 18 帧（从零计数）命中。
  const [a,b]=BUILD_HITS;
  if(age<a)return Math.floor(18*Math.max(0,age-BUILD_WALK)/(a-BUILD_WALK));
  if(age<a+.17)return 18+Math.floor(5*(age-a)/.17);
  if(age<b)return Math.min(17,Math.floor(18*(age-a-.17)/(b-a-.17)));
  return Math.min(22,18+Math.floor(5*(age-b)/(BUILD_FINISH-b)));
}
// 从创建时已有的随机 phase / seed 派生一次。外观随人调动，装备仍按 idx 结算。
function createSailorLook(seed){
  const roll=seededRandom(Math.floor(seed*0x10000000));
  const pick=n=>Math.floor(roll()*n);
  return Object.freeze({row:pick(4),dye:pick(8),hair:pick(6),hat:pick(3),patch:pick(5)===0,beard:pick(3)===0});
}
const captainLook=Object.freeze({row:1,dye:8});
const pirateLegsLook=Object.freeze({row:3,dye:3,hair:2});
// 海上没有登岛队列，接舷临时对象只带槽位。预先备好外观，首次绑定后不再查槽位。
const sailorStandIns=Array.from({length:100},(_,i)=>createSailorLook(hash(mapSeed,i+1)));
function sailorLookFor(person,captain=false){
  if(captain || person?.isCaptain) return captainLook;
  if(typeof person==='number') return person===3 ? pirateLegsLook : sailorStandIns[person];
  return person.look ??= crew[person.idx]?.look ?? sailorStandIns[person.idx] ?? sailorStandIns[0];
}
// 衣领、高光、外套、袖口。
const sailorDyes=[
  [0xa61f34,0xe93245,0x242b42,0x374464],
  [0x13736e,0x59d3b1,0x203449,0x30576a],
  [0xad5523,0xffbe50,0x342b41,0x61405a],
  [0x3576ab,0xa0deff,0x2e2938,0x674535],
  [0x884433,0xff9060,0x193e40,0x33776b],
  [0x925c2e,0xffdc82,0x38283d,0x83526a],
  [0x356f8c,0x82d8ed,0x443136,0x8d4d39],
  [0x983944,0xff8585,0x263c59,0x456f9c],
  [0x982337,0xe94840,0x162639,0x265186] // 船长
];
const sailorHair=[
  [0x382334,0x623530,0x995443],[0x272031,0x3c3546,0x65546a],
  [0x71322b,0xb5482b,0xec8740],[0x794324,0xc58136,0xffcf70],
  [0x453643,0x806669,0xc2a189],[0x502335,0xa52d40,0xe55454]
];
function sailorColor(rgb){return '#'+rgb.toString(16).padStart(6,'0')}
const sailorWardrobe=new WeakMap();
function sailorStripImage(person,key,captain){
  const look=sailorLookFor(person,captain),{row,dye}=look;
  let wardrobe=sailorWardrobe.get(look);
  if(!wardrobe)sailorWardrobe.set(look,wardrobe=new Map());
  if(wardrobe.has(key))return wardrobe.get(key);
  const strip=sailorStrips[key];
  // 只在首次用到这一行动作时换色，保留原图的轮廓和工具。
  const image=document.createElement('canvas');
  image.width=strip.w*strip.frames;image.height=strip.h;
  const c=image.getContext('2d'), w=image.width, h=image.height;
  c.drawImage(sailorAtlas,0,strip.row+row*h,w,h,0,0,w,h);
  const pixels=c.getImageData(0,0,w,h), d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const r=d[i],g=d[i+1],b=d[i+2];
    const slot=Math.abs(r-166)<=1 && g===31 && Math.abs(b-52)<=1 ? 0 :
      Math.abs(r-233)<=1 && Math.abs(g-50)<=1 && b===69 ? 1 :
      Math.abs(r-36)<=1 && Math.abs(g-43)<=1 && Math.abs(b-66)<=1 ? 2 :
      Math.abs(r-55)<=1 && Math.abs(g-68)<=1 && Math.abs(b-100)<=1 ? 3 : -1;
    let rgb=sailorDyes[dye][slot];
    if(slot<0){
      if(look===captainLook)continue;
      const u=i/4%w, frame=Math.floor(u/strip.w);
      const [cx,cy]=sailorCheeks[key][frame];
      const x=u%strip.w+strip.dx-cx,y=Math.floor(i/4/w)+strip.dy-cy;
      rgb=sailorDetail(look,x,y,r,g,b,key);
      if(rgb===undefined)continue;
    }
    d[i]=rgb>>16;d[i+1]=(rgb>>8)&255;d[i+2]=rgb&255;
  }
  c.putImageData(pixels,0,0);
  if(look===captainLook)for(let i=0;i<strip.frames;i++)paintCaptainTrim(c,strip,key,i);
  const source={image,y:0};
  wardrobe.set(key,source);
  return source;
}
// 以短发动作行的脸颊为锚点。挥刀时头部会随重心前移，最后两帧剑身掠过脸前。
const captainCheeks={
  idle:[[0,-7],[0,-7],[0,-7],[0,-6],[0,-6],[0,-6],[0,-6],[0,-6],[0,-7]],
  walk:[[0,-6],[0,-6],[1,-7],[1,-7],[1,-6],[1,-6],[0,-7],[0,-7]],
  attack:[[0,-7],[-1,-7],[-2,-6],[-3,-6],[2,-7],[3,-6],[3,-6],[2,-6],[1,-7],[0,-7]]
};
// 同一帧四种发型共用脸颊坐标。只替换头发和脸上的像素，不盖住掠过的工具、剑或货箱。
const sailorCheeks={
  ...captainCheeks,carry:captainCheeks.walk,
  run:[[0,-7],[0,-6],[1,-8],[1,-9],[1,-7],[1,-6],[0,-8],[0,-9]],
  doing:[[0,-7],[0,-7],[0,-6],[0,-6],[0,-6],[0,-6],[0,-6],[0,-7]],
  dig:[[0,-7],[-1,-8],[0,-8],[1,-7],[1,-6],[0,-7],[0,-7],[-1,-7],[-2,-7],[-3,-7],[-3,-7],[-1,-7],[0,-7]],
  axe:[[0,-7],[-1,-7],[-2,-7],[-3,-7],[-3,-7],[-1,-7],[1,-6],[1,-6],[1,-6],[1,-7]],
  hamering:[0,0,0,0,0,-1,-2,-3,-3,-4,-4,-4,-4,-3,-3,-2,-1,2,2,1,1,1,0].map((x,i)=>[x,i===18?-6:-7])
};
sailorCheeks.mining=sailorCheeks.axe;
function sailorDetail(look,x,y,r,g,b,key){
  if(y>1 || y< -12 || x< -9 || x>8)return;
  const hair=sailorHair[look.hair],cloth=sailorDyes[look.dye];
  const skin=(r>=231 && r<=234 && g>=171 && g<=175) || (r===250 && g===113);
  if(skin){
    if(look.patch && y===-3 && x>=-3 && x<=0)return 0x51333b;
    if(look.patch && x>=-1 && x<=0 && y>=-2 && y<=-1)return 0x171424;
    if(look.beard && y===1 && x>=-1 && x<=3)return hair[1];
    if(look.beard && y===0 && (x===1 || x===2))return hair[0];
    return;
  }
  const tone=(r===148&&g===85 || r===237&&g===82 || r===211&&g===99 || r===93&&g===59) ? 2 :
    (Math.abs(r-98)<=2 && Math.abs(g-53)<=1 || r===228&&g===59 || r===190&&g===74) ? 1 :
    (key!=='carry' && Math.abs(r-62)<=1 && Math.abs(g-39)<=2 && b>=47 && b<=51 && y<=-3 ||
      r===162&&g===38 || r===145&&g===64) ? 0 : -1;
  if(tone<0)return;
  // 头巾与针织帽顺着发型轮廓收边。
  if(look.hat && (y===-5 || y===-6))return cloth[y===-5 || x===-3 ? 1 : 0];
  if(look.hat===2 && y< -6)return cloth[tone===2?3:2];
  return hair[tone];
}
function paintCaptainTrim(c,strip,key,i){
  const [x,y]=sailorCheeks[key][i];
  c.save();c.translate(i*strip.w-strip.dx+x,y-strip.dy);
  const hat=[
    '      ####     ', ' #   #bbbg#  # ', '#g###bbg#bb##g#',
    '#bggbbgWgbbggb#',' #bbgggggggbb# ', '  #bbbbbbbbb#  ',
    '  #ggggggggg#  ', '   #########   '
  ];
  const colors={'#':'#171424',b:'#203960',g:'#efb857',W:'#fff5ca'};
  for(let j=0;j<hat.length;j++)for(let k=0;k<hat[j].length;k++){
    const color=colors[hat[j][k]];
    if(color){c.fillStyle=color;c.fillRect(k-8,j-12,1,1)}
  }
  c.fillStyle='#b5c2cf';c.fillRect(-4,-4,2,4);c.fillRect(-3,0,2,2);
  c.fillStyle='#fff3d9';c.fillRect(-3,-3,1,2);
  if(key!=='attack'||i<7||i===9){
    c.fillRect(-2,1,6,1);c.fillRect(-1,2,4,1);
    c.fillStyle='#b5c2cf';c.fillRect(0,3,2,1);
    c.fillStyle='#ffcf68';c.fillRect(-3,3,2,1);c.fillRect(-2,5,1,1);
  }
  c.restore();
}
// 拳峰在冷却开始时到达最远点，随后屈肘收回。只需一张无武器的身体底帧。
const sailorPunchFrames=[[11,-6],[10,-6],[8,-5],[5,-6],[3,-5]];
function sailorPunchFrame(age){
  return Math.min(sailorPunchFrames.length-1,Math.floor(sailorPunchFrames.length*age/CAPTAIN_PUNCH_DURATION));
}
function paintSailorPunch(c,frame){
  const [x,y]=sailorPunchFrames[frame];
  c.fillStyle='#171424';c.fillRect(1,y, x,4);c.fillRect(x-1,y-1,5,5);
  c.fillStyle='#265186';c.fillRect(1,y+1,x-1,2);
  c.fillStyle='#efb857';c.fillRect(x-2,y+1,1,2);
  c.fillStyle='#c87f5b';c.fillRect(x,y,3,3);
  c.fillStyle='#ffcc95';c.fillRect(x,y,3,2);
}
// 开火与现有弹线共用寿命。用出手时的方向，换目标、转身或移动不挪动枪口方向。
const musketShots=new WeakMap();
function watergunShot(c,x,y,hit){
  if(x<cam.x-48||x>cam.x+viewW()+48||y<cam.y-48||y>cam.y+viewH()+48)return;
  const tr={water:true,hit,x1:c._visX??c.x,y1:(c._visY??c.y)-6,x2:x,y2:y-3,life:.22,max:.22};
  traces.push(tr);
  markMusketShot(c,tr,x-c.x,y-c.y);
  SFX.play('splash');
}
function paintWaterJet(c,x,y,tx,ty,shot){
  const age=1-shot.life/shot.max;
  c.save();
  c.globalAlpha=Math.min(1,3*(1-age));
  for(let i=0;i<12;i++){
    const d=(i+age*2)/12;
    if(d>1 || d<age*1.5)continue;
    c.fillStyle=i%3?'#55dfff':'#e2fcff';
    c.fillRect(Math.round(x+(tx-x)*d),Math.round(y+(ty-y)*d),3,2);
  }
  if(shot.hit!==false){
    for(let i=-3;i<=3;i++){
      c.fillStyle=i%2?'#55dfff':'#e2fcff';
      c.fillRect(Math.round(tx+i*(.8+age*2)),Math.round(ty-(4-Math.abs(i))*(1+age*3)+age*age*13),2,2);
    }
  }
  c.restore();
}
function paintWatergun(c,fire){
  function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  box('#102e4b',0,-2,13,5);box('#102e4b',2,2,4,4);
  box('#f5a645',3,2,2,3);box('#ffffff',1,-1,11,2);
  box('#42afdb',2,1,8,1);box('#ffad41',11,-2,2,4);
  box('#136590',2,-5,7,4);box('#55dfff',3,-4,5,3);
  box('#e2fcff',3,-4,4,1);
  if(fire){box('#55dfff',13,-1,6,2);box('#e2fcff',18,-2,2,2)}
}
function markMusketShot(person,trace,dx,dy){
  musketShots.set(person,{trace,max:trace.life,dx,dy});
}
function musketPose(person,aim=false){
  const water=crewWeapon(person.c||person)?.type==='watergun';
  const shot=musketShots.get(person);
  if(shot?.trace.life>0 && (person.side===undefined || boarding?.shots.includes(shot.trace))){
    const {dx,dy}=shot,age=shot.max-shot.trace.life;
    return {water,phase:age<.085?'fire':'recover',face:dx<0?-1:1,angle:Math.atan2(dy,Math.abs(dx))};
  }
  if(!aim)return {water,phase:'carry'};
  const dx=person.target?.x-person.x,dy=person.target?.y-person.y;
  return {water,phase:'aim',angle:person.target?Math.atan2(dy,Math.abs(dx)):0};
}
function arenaMusket(f){
  return f.ranged && musketPose(f,!boarding?.result && f.target?.hp>0 && f.atkT<.32 &&
    Math.hypot(f.x-f.target.x,f.y-f.target.y)<=f.range+.01);
}
function paintMusket(c,{phase,angle,water}){
  const fire=phase==='fire',recover=phase==='recover',carry=phase==='carry';
  c.save();c.translate(1,carry?-5:-7);
  c.rotate(carry?.22:angle||0);
  c.translate(fire?-3:recover?-1:0,0);
  if(water){paintWatergun(c,fire);c.restore();return}
  function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  box('#191826',-2,-1,10,4);box('#a6532c',-1,0,9,2);
  box('#d7954b',0,0,6,1);box('#19243a',5,-2,12,3);
  box('#c7d9de',6,-2,10,1);box('#ecb951',14,-2,1,3);
  box('#ffc68a',2,1,3,2);box('#ffc68a',9,0,2,2);
  if(fire){
    box('#eb5b29',17,-3,5,5);box('#ffaf34',19,-5,2,9);
    box('#ffd652',20,-2,5,3);box('#fff8c0',17,-1,7,1);
    box('#ffdf89',25,-4,2,1);box('#fff4a4',24,2,1,1);
  }else if(recover){
    box('#cfdbde',19,-4,3,2);box('#9bafbd',23,-6,2,2);
  }
  c.restore();
}
function paintSailor(c,person,key,frame,x,y,face=1,scale=1,armed=false,flash=false,captain=false){
  if(!sailorAtlas.complete || !sailorAtlas.naturalWidth)return false;
  const punch=key==='punch';
  if(punch)key='idle';
  const {w,h,dx,dy}=sailorStrips[key], source=sailorStripImage(person,key,captain);
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(face*scale,scale);
  c.imageSmoothingEnabled=false;
  if(flash)c.filter='brightness(2)';
  c.drawImage(source.image,punch?0:frame*w,source.y,w,h,dx,dy,w,h);
  if(punch)paintSailorPunch(c,frame);
  if(armed)paintMusket(c,armed);
  c.restore();
  return true;
}
// 以站姿脸颊和袖口为锚点，随人物镜像。道具只在上岸待机时叠画。
function paintCaptainPastime(c,{action,age},frame){
  const ink='#171424',gold='#efb857',skin='#ffcc95',blue='#265186';
  function box(color,x,y,w=1,h=1){c.fillStyle=color;c.fillRect(x,y,w,h)}
  const breath=captainCheeks.idle[frame][1]+7;
  const lower=Math.round(2*Math.max(0,1-Math.min(age,5-age)*2));
  c.save();
  c.translate(0,breath);
  if(action==='pipe'){
    const puff=(age+.15)%2.25;
    const drop=Math.max(lower,Math.round(2*Math.max(0,Math.sin((puff-1.3)*3.3))));
    // 屈肘、袖口、手指与弯烟斗。
    box(ink,3,-5,5,4);box(blue,4,-4,3,2);box(gold,6,-4,1,2);
    box(ink,6,-6+drop,4,4);box(skin,7,-5+drop,2,2);
    box(ink,3,-7+drop,7);box('#aa5c32',6,-6+drop,4);
    box(ink,9,-10+drop,5,5);box('#904228',10,-9+drop,3,3);
    box(gold,9,-10+drop,5);box('#ff9054',10,-10+drop,2);
    if(puff>.42 && puff<1.75){
      const u=(puff-.42)/1.33;
      const x=11+Math.round(5*u+Math.sin(u*5)), y=-12-Math.round(10*u);
      const r=u>.42?2:1;
      c.globalAlpha*=.9*(1-u*u);
      for(const side of [-1,1]){
        box('#e2f2ee',x-r+1,y+side*r,2*r-1);
        box('#c4dfec',x+side*r,y-r+1,1,2*r-1);
      }
    }
  }else{
    const beat=Math.floor(age*6),fret=8+Math.floor(beat/3)%3;
    c.translate(0,Math.min(1,lower));
    // 共鸣箱、音孔、斜琴颈和弦钮。
    box(ink,-4,-7,7,7);box(ink,2,-6,5,5);
    box('#a65029',-3,-6,5,5);box('#df8937',-3,-6,5,4);
    box('#ffce69',-2,-6,3);box('#d78031',1,-5,5,3);
    box(ink,1,-5,3,3);
    for(let j=0;j<3;j++){
      box(ink,5+j*3,-6-j,3,3);box('#c4874c',5+j*3,-5-j,3);
    }
    box(ink,13,-10,4,4);box('#c4874c',14,-9,2,2);
    box(gold,13,-11);box(gold,16,-6);box('#ffe6ac',-2,-4,8);
    // 远手换把，近手上下扫弦。
    box(blue,5,-3,4,2);box(gold,7,-3,1,2);box(skin,fret,-5,2,3);
    const stroke=beat%2;
    box(ink,-6,-6+stroke,5,4);box(blue,-5,-5+stroke,3,2);
    box(gold,-3,-5+stroke,1,2);box(skin,-2,-5+stroke*2,3,2);
    const u=age%1.4/1.4;
    if(u<.82 && !lower){
      const x=9+Math.round(u*6),y=-12-Math.round(u*9);
      c.globalAlpha*=1-u;
      box('#fff2ae',x,y,3,2);box('#fff2ae',x+2,y-4,1,4);box('#fff2ae',x+3,y-4,2);
    }
  }
  c.restore();
}
function sailorHurt(p){
  return p.battleWound || p.casualty==='wounded' || p.st==='down' || p.st==='injured';
}
function paintHurtSailor(c,p,t,x,y,face=1,scale=1,captain=false){
  if(!sailorAtlas.naturalWidth)return false;
  const idx=p.idx??0, low=p.st==='down';
  const look=sailorLookFor(p,captain);
  const {image,y:row}=sailorStripImage(p,'idle',captain);
  const {dx,dy,w}=sailorStrips.idle;
  const phase=t*1.55+(p.phase??p.seed??idx*.37);
  const sob=Number(Math.sin(phase*Math.PI*2)>.25);
  const hx=low?4:-1, hy=(low?4:1)+sob;
  const [collar,trim,coat,light]=sailorDyes[look.dye].map(sailorColor);
  const ink='#171424',skin='#ffcc95',armor=crewArmor(p);
  const band=armor?RARITIES[armor.rarity].color:captain?'#efb857':trim;
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(face*scale,scale);
  c.imageSmoothingEnabled=false;
  function box(color,u,v,a,b){c.fillStyle=color;c.fillRect(u,v,a,b)}
  if(p.battleWound){
    // 伤腿伸直、前臂悬吊。原图保留发梢、眼睛、船长帽和胡须。
    const linen='#fff1cb',fold='#c9bc9e',shade='#837f7a';
    box(ink,-7,-4,18,4);box(coat,-6,-3,16,2);
    box(fold,1,-4,8,3);box(linen,1,-4,8,2);
    for(const i of [2,5,8])box(shade,i,-3,1,2);
    box(ink,9,-5,3,5);box('#9a5942',10,-4,1,3);
    box(ink,-7,-10,10,9);box(fold,-6,-9,8,7);
    box(linen,-5,-8,7,2);box(linen,-5,-5,7,2);
    box(collar,-6,-3,5,1);box(band,-6,-5,2,2);
    const y0=-2+Math.round(Math.sin(t*3+idx)*.6);
    const h=-dy-(captain?4:5);
    c.drawImage(image,0,row,w,h,dx-3,dy+y0,w,h);
    box(shade,-8,-13+y0,10,3);box(linen,-8,-13+y0,10,2);
    box(fold,-8,-12+y0,4,1);box(linen,-7,-11+y0,4,1);
    box(fold,-8,-10+y0,3,3);box(linen,-8,-9+y0,3,1);
    if(!captain){box(fold,-6,-7+y0,8,2);box(linen,-5,-7+y0,7,1)}
    // 缠绕的吊带在胸前交叉，袖口露出原来的制服色。
    box(ink,-5,-5,10,4);box(light,-5,-4,2,2);box(band,-4,-4,1,2);
    box(collar,-6,-7,2,3);box(trim,-6,-7,1,2);
    box(linen,-3,-4,6,2);box(fold,0,-4,1,2);box(skin,3,-4,1,2);
    for(let i=0;i<3;i++)box(i===1?fold:linen,1+i,-7+i,2,2);
    box(shade,4,-4,1,3);box(shade,7,-3,1,2);box(linen,5,-4,3,1);
    c.restore();return true;
  }
  if(low){
    // 拖行时双腿向后，前臂交替撑地。
    box(ink,-11,-3,18,3);box(coat,-9,-2,10,1);
    box(ink,-6,-5,10,4);box(light,-5,-4,8,2);box(band,-4,-4,1,3);
    box(ink,5+sob,-3,5,3);box(skin,6+sob,-2,3,1);
  }else{
    // 臀部、弯曲的双膝与靴底共用站姿的脚底线。
    box(ink,-6,-7+sob,10,7-sob);box(coat,-5,-6+sob,8,5-sob);
    box(collar,-4,-5,5,2);box(trim,-3,-4,3,1);
    box(ink,3,-6,5,6);box(light,4,-5,3,4);
    box(ink,6,-3,4,3);box('#914f38',7,-2,2,1);
    box(ink,0,-4,5,4);box(coat,1,-3,3,2);
  }
  // 从染色后的站姿首帧取头部，连同帽檐、鬓发和船长胡须一起低头。
  const h=-dy-(captain?4:5);
  c.drawImage(image,0,row,w,h,hx+dx,hy+dy,w,h);
  for(const eye of [0,3]){
    if(look.patch && eye===0)continue;
    box(skin,hx+eye,hy-9,1,2);
    box(ink,hx+eye-1,hy-9,2,1);
  }
  if(!low){
    box(light,-5,-3,3,2);box(band,-3,-3,1,2);
    box(light,-2,-2,6,1);box(skin,3,-3,3,1);
  }
  for(const side of [-1,1]){
    const u=(phase+(side===1 ? .14 : 0))%1;
    const tx=hx+(side===1?4:-1)+side*Math.round(8*u);
    const ty=hy-8+Math.round(10*u*u-6*u);
    c.globalAlpha=1-Math.max(0,u-.75)*4;
    box('#319de2',tx,ty,2,2);box('#c8f6ff',tx,ty,1,1);
  }
  c.restore();
  return true;
}
function paintCampfireSailor(p,t,x,y){
  const {w,h,dx,dy}=sailorStrips.idle,source=sailorStripImage(p,'idle',false);
  const frame=sailorFrame('idle',t,p.phase),sit=Math.min(1,p.campAge*4);
  ctx.save();
  ctx.translate(x,y);ctx.scale(p.campSeat.face/PERSON_SCALE,1/PERSON_SCALE);
  ctx.imageSmoothingEnabled=false;
  // 保留本人的头发和制服，落座时收腿，鞋尖朝向火堆。
  const drop=Math.round(3*sit),height=Math.min(h,-dy-drop);
  ctx.drawImage(source.image,frame*w,source.y,w,height,dx,dy+drop,w,height);
  if(sit>.5){
    ctx.fillStyle='#171424';ctx.fillRect(-4,-2,11,3);ctx.fillRect(3,-4,4,3);
    ctx.fillStyle=sailorColor(sailorDyes[sailorLookFor(p).dye][3]);ctx.fillRect(-3,-2,7,2);ctx.fillRect(3,-3,3,2);
    ctx.fillStyle='#c4874c';ctx.fillRect(6,-2,2,2);
    if(p.ukulele){
      ctx.translate(0,drop-1);
      paintCaptainPastime(ctx,{action:'ukulele',age:p.campAge%5},frame);
    }
  }
  ctx.restore();
  return true;
}
function paintWorldSailor(person,t,x,y){
  if(sailorHurt(person))return paintHurtSailor(ctx,person,t,x,y,sailorMotion.get(person)?.face??1,1/PERSON_SCALE,person.isCaptain);
  if((person.st==='wait'||person.st==='rest') && person.campSeat && person.campAge>0 && sailorAtlas.naturalWidth) return paintCampfireSailor(person,t,x,y);
  const pose=sailorPose(person,t);
  const gun=person.st==='fight' && isRangedWeapon(crewWeapon(person)) &&
    musketPose(person,person.target?.hp>0 && person.atkT<.32 &&
      Math.hypot(person.x-person.target.x,person.y-person.target.y)<=crewAtkRange(person)+1);
  return paintSailor(ctx,person,pose.key,pose.frame,x,y,gun?.face??pose.face,1/PERSON_SCALE,gun);
}
function paintArenaSailor(c,f,x,y,t){
  const captain=f.c.isCaptain ?? f.c.idx===0;
  const gun=arenaMusket(f);
  const face=gun?.face??(f.target?.x<f.x?-1:1);
  const moving=f.target && Math.hypot(f.x-f.target.x,f.y-f.target.y)>f.range+.01;
  const key=moving?'walk':f.target?.hp>0&&!f.ranged?'attack':'idle';
  const frame=key==='attack'?sailorAttackFrame(f.atkT,f.cd):sailorFrame(key,t,f.c.idx);
  const bare=captain&&key==='attack'&&!crewWeapon(f.c);
  const age=bare?Math.max(0,f.cd-f.atkT):0;
  const punch=bare && age<CAPTAIN_PUNCH_DURATION;
  if(sailorHurt(f.c)||sailorHurt(f)){
    const person={...f.c,look:sailorLookFor(f.c,captain),st:f.c.st??f.st,battleWound:f.c.battleWound || f.battleWound || f.casualty==='wounded'};
    if(!paintHurtSailor(c,person,t,x,y,face,1,captain))return false;
  }else if(!paintSailor(c,f.c,punch?'punch':bare?'idle':key,punch?sailorPunchFrame(age):bare?0:frame,
    x,y,face,1,gun,f.flash>0,captain))return false;
  const barY=y-(captain?22:20);
  c.fillStyle='#321d22';c.fillRect(x-6,barY,12,2);
  c.fillStyle='#91de73';c.fillRect(x-6,barY,Math.ceil(12*f.hp/f.maxHp),2);
  return true;
}
