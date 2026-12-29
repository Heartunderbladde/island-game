function sealProgress(saved={},relics={}){
  const stage=n=>Number.isInteger(n)?Math.max(0,Math.min(3,n)):0;
  const fed=relics.seal?3:stage(saved?.fed);
  if(fed===3)relics.seal=1;
  const refusals=stage(saved?.refusals);
  return {fed,refusals,gone:refusals===3||saved?.gone===true,refusedDay:saved?.refusedDay??0,
    visitDay:saved?.visitDay??0,rewardDay:saved?.rewardDay??0,earned:Math.max(fed,stage(saved?.earned)),delay:Number.isFinite(saved?.delay)?Math.max(0,saved.delay):null};
}
let sealVisit=null;
const SEAL_SWIM_SPEED=82;
const sealMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Never serialize anchor (the captain/boat) or a completed transaction.
function savedSealVisit(){
  if(!['swim','wait','pet'].includes(sealVisit?.phase))return;
  const {phase,x,y,age}=sealVisit;
  return {phase,x,y,age};
}
function restoreSealVisit(v){
  const s=state.seal;
  if(s.gone||s.refusedDay===day||!['swim','wait','pet'].includes(v?.phase))return;
  if(state.relics.seal ? !s.visitDay||s.rewardDay===day : s.fed>=s.earned||v.phase==='pet')return;
  // Saves resume aboard, even if the captain was ashore.
  const target=sealWaterTarget(boat);
  const swimming=v.phase==='swim'&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&
    Math.hypot(v.x-boat.x,v.y-boat.y)<viewW()*2&&sealWater(v.x,v.y);
  sealVisit={phase:v.phase,age:Number.isFinite(v.age)?Math.max(0,v.age):0,
    x:swimming?v.x:target.x,y:swimming?v.y:target.y,anchor:boat,px:boat.x,py:boat.y,target};
  if(v.phase==='pet')startSealPet(sealVisit.age);
}
function startSealPet(age=0){
  const reduced=sealMotion.matches;
  Object.assign(sealVisit,{phase:'pet',age,duration:reduced?.2:1.6,reduced});
}
// Check the whole sprite, including the raised head and the paddling flippers.
// The sea mask also excludes inland holes that are outside the walkable land.
function sealWater(x,y){
  const pad=22;
  if(!(x>=pad&&y>=pad&&x<=WORLD_W-pad&&y<=WORLD_H-pad))return false;
  for(const o of landmasses){
    if(Math.abs(o.x-x)>o.R*1.5+pad||Math.abs(o.y-y)>o.R*1.5+pad)continue;
    if(insideIsland(o,x,y))return false;
    const step=Math.floor(o.islandScale)||1;
    for(let j=-pad;j<=pad;j+=step)for(let i=-pad;i<=pad;i+=step){
      if(o.shape){
        const k=islandPixel(o,x+i,y+j);
        if(k>=0&&!o.shape.sea[k])return false;
      }else if(insideIsland(o,x+i,y+j))return false;
    }
  }
  return true;
}
function sealWaterTarget(p){
  const shore=p!==boat&&state.docked&&islandShorePoint(state.docked,p.x,p.y,14);
  const angle=shore?Math.atan2(shore.y-p.y,shore.x-p.x):0;
  // Try within interaction range first. Inland captains can return to the nearest coast.
  for(const r of [32,39,45]){
    for(let i=0;i<24;i++){
      const a=angle+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12;
      const x=p.x+r*Math.cos(a),y=p.y+r*Math.sin(a);
      if(sealWater(x,y))return {x,y};
    }
  }
  return sealOpenWater(shore||p,angle);
}
function sealOpenWater(center,angle){
  if(sealWater(center.x,center.y))return {x:center.x,y:center.y};
  for(let r=12;r<WORLD_W;r+=12){
    for(let i=0;i<16;i++){
      const a=angle+i*Math.PI/8,x=center.x+r*Math.cos(a),y=center.y+r*Math.sin(a);
      if(sealWater(x,y))return {x,y};
    }
  }
}
function moveSeal(v,p,dt){
  if(v.anchor!==p||!v.target||Math.hypot(v.px-p.x,v.py-p.y)>=3){
    v.anchor=p;v.px=p.x;v.py=p.y;
    v.target=sealWaterTarget(p);
  }
  const dx=v.target.x-v.x,dy=v.target.y-v.y,d=Math.hypot(dx,dy);
  if(d>50)v.phase='swim';
  const step=Math.min(d,dt*SEAL_SWIM_SPEED);
  if(d){
    // Dive past headlands instead of drawing a straight path across the beach.
    for(let n=Math.min(6,step);;n=Math.min(n+6,step)){
      const x=v.x+dx*n/d,y=v.y+dy*n/d;
      if(!sealWater(x,y)){
        Object.assign(v,v.target,{phase:'wait',age:0});
        return;
      }
      if(n===step){v.x=x;v.y=y;break}
    }
  }
  if(v.phase==='swim'&&d-step<3){v.phase='wait';v.age=0}
}
function sealDanger(){
  return over||boarding||caveRun||pirates.length||monster?.state==='active'||bossFight()||
    crew.some(c=>c.st==='fight')||state.docked?.beasts.some(b=>b.hp>0&&(b.aggro||b.provokeT>0))||
    EVENTS[ev.active?.id]?.family==='challenge';
}
function sealPlayer(){return captainOnIsland()?captainUnit():boat}
function sealNear(){
  const v=sealVisit,p=sealPlayer();
  return v?.phase==='wait'&&Math.hypot(p.x-v.x,p.y-v.y)<46;
}
function updateSeal(dt){
  if(document.hidden)return;
  const s=state.seal;
  if(!sealVisit&&(s.gone||s.refusedDay===day))return;
  s.earned=Math.max(s.earned,[15,20,25].filter(n=>crewCount()>=n).length);
  const daily=!!state.relics.seal;
  if(daily&&sealVisit&&sealVisit.phase!=='leave')s.visitDay=day;
  if(daily&&!sealVisit&&s.visitDay!==day){
    s.delay=null;
    const start=day%2?.05:.64;
    if(dayTime<start||dayTime>=start+.08)return;
    s.visitDay=day;
  }
  if(sealDanger()){
    if(sealVisit)s.delay=null;
    sealVisit=null;
    return;
  }
  if(!sealVisit&&(daily?s.rewardDay===day:s.fed>=s.earned))return;
  if(tutorial.active||!story.seen||observation||$('bigMap').open)return;
  if(!sealVisit){
    s.delay??=rnd(15,25);
    s.delay=Math.max(0,s.delay-dt);
    if(s.delay>0)return;
    const x=cam.x-24,y=cam.y+viewH()*.65;
    let entry;
    for(let left=x;left>=22;left-=12){
      if(sealWater(left,y)){entry={x:left,y};break}
    }
    entry??=sealOpenWater({x:cam.x+viewW()+24,y},0);
    sealVisit={phase:'swim',...entry,age:0};
    toast('小海豹游过来了！');
    return;
  }
  const v=sealVisit;
  v.age+=dt;
  if(v.phase==='feed'||v.phase==='reject'){
    if(v.age<v.duration)return;
    v.age-=v.duration;
    v.phase='leave';
  }
  if(v.phase==='pet'){
    if(v.age>=v.duration){
      if(s.rewardDay!==day){
        s.refusals=0;
        s.rewardDay=day;
        state.res.food+=30;
        toast('海豹的报恩 · 食物 +30');
      }
      v.phase='leave';v.age=0;s.delay=null;
      save();
    }
    return;
  }
  if(v.phase==='leave'){
    if(v.age>1)sealVisit=null;
    return;
  }
  moveSeal(v,sealPlayer(),dt);
}
function sealCanInteract(){
  return sealNear()&&!state.seal.gone&&!sealDanger()&&!upOpen&&!gearOpen&&!techOpen&&!loreOpen&&
    !observation&&!intelOpen&&!tutorial.active&&!$('bigMap').open&&!$('partyDialog').open&&!$('garrisonPanel').open;
}
function interactSeal(reject=false){
  if(sealVisit?.phase==='pet')return true;
  if(!sealCanInteract())return false;
  const s=state.seal,cost=(s.fed+1)*20;
  if(reject){
    s.refusals++;
    s.gone=s.refusals>=3;
    s.delay=null;
    if(state.relics.seal)s.refusedDay=day;
    Object.assign(sealVisit,{phase:'reject',age:0,duration:sealMotion.matches?.65:1.7});
    toast(s.gone?'小海豹伤心地离开了，以后不会再来':'小海豹哭了 · 连续拒绝 '+s.refusals+'/3');
    save();
    return true;
  }
  if(state.relics.seal){
    if(s.visitDay===day&&s.rewardDay!==day){
      startSealPet();
    }
    return true;
  }
  if(state.res.food<cost){toast('食物不足，小海豹需要'+cost+'食物');return true}
  state.res.food-=cost;
  s.fed++;s.delay=null;s.refusals=0;
  if(s.fed===3){
    state.relics.seal=1;
    s.visitDay=day;s.rewardDay=day; // First daily visit starts tomorrow.
    banner(relicGainText('seal'));
  }else toast('小海豹吃掉了'+cost+'食物');
  const {x,y}=sealPlayer();
  Object.assign(sealVisit,{phase:'feed',age:0,duration:sealMotion.matches?.75:2.3,from:{x,y}});
  save();
  return true;
}
