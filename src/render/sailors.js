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
    if(!moving)key=crewWeapon(person)?.type==='musket'?'idle':'attack';
  }else if(person.repair?.phase==='fix'){
    key='hamering';face=person.repair.building.pos.x<person.x?-1:1;
  }else if(person.carry || person.repair?.phase==='carry')key='carry';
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
function paintSailor(c,idx,key,frame,x,y,face=1,scale=1,armed=false,flash=false){
  if(!sailorAtlas.complete || !sailorAtlas.naturalWidth)return false;
  const {row,w,h,dx,dy}=sailorStrips[key];
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(face*scale,scale);
  c.imageSmoothingEnabled=false;
  if(flash)c.filter='brightness(2)';
  c.drawImage(sailorAtlas,frame*w,row+(idx%4)*h,w,h,dx,dy,w,h);
  if(armed){
    c.fillStyle='#78442b';c.fillRect(1,-6,9,3);
    c.fillStyle='#233344';c.fillRect(5,-7,12,2);
    c.fillStyle='#e5eff5';c.fillRect(6,-7,10,1);
  }
  c.restore();
  return true;
}
function paintWorldSailor(person,t,x,y){
  const pose=sailorPose(person,t);
  const gun=person.st==='fight'&&crewWeapon(person)?.type==='musket';
  return paintSailor(ctx,person.idx,pose.key,pose.frame,x,y,pose.face,1/PERSON_SCALE,gun);
}
function paintArenaSailor(c,f,x,y,t){
  if(f.c.idx===0)return false;
  const face=f.target?.x<f.x?-1:1;
  const moving=f.target && Math.hypot(f.x-f.target.x,f.y-f.target.y)>f.range+.01;
  const key=moving?'walk':f.target?.hp>0&&!f.ranged?'attack':'idle';
  const frame=key==='attack'?sailorAttackFrame(f.atkT,f.cd):sailorFrame(key,t,f.c.idx);
  if(!paintSailor(c,f.c.idx,key,frame,x,y,face,1,f.ranged,f.flash>0))return false;
  c.fillStyle='#321d22';c.fillRect(x-6,y-20,12,2);
  c.fillStyle='#91de73';c.fillRect(x-6,y-20,Math.ceil(12*f.hp/f.maxHp),2);
  return true;
}
