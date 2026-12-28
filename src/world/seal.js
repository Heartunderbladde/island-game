// Only progress and remaining delay survive a reload. Rebuild the approach from the live camera.
function sealProgress(saved={},relics={}){
  const stage=n=>Number.isInteger(n)?Math.max(0,Math.min(3,n)):0;
  const fed=relics.seal?3:stage(saved?.fed);
  if(fed===3)relics.seal=1;
  return {fed,visitDay:saved?.visitDay??0,rewardDay:saved?.rewardDay??0,earned:Math.max(fed,stage(saved?.earned)),delay:Number.isFinite(saved?.delay)?Math.max(0,saved.delay):null};
}
let sealVisit=null;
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
  const s=state.seal;
  s.earned=Math.max(s.earned,[15,20,25].filter(n=>crewCount()>=n).length);
  const daily=!!state.relics.seal;
  if(daily&&s.visitDay!==day&&sealVisit?.phase!=='leave'){
    sealVisit=null;s.delay=null;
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
    sealVisit={phase:'swim',x:cam.x-24,y:cam.y+viewH()*.65,age:0};
    toast('小海豹游过来了！');
    return;
  }
  const v=sealVisit,p=sealPlayer(),shore=p!==boat;
  v.age+=dt;
  if(v.phase==='pet'){
    if(v.age>=v.duration){
      if(s.rewardDay!==day){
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
  if(v.anchor!==p){
    v.anchor=p;
    v.target=shore?islandShorePoint(state.docked,p.x,p.y,8):null;
    v.phase='swim';
  }
  const goal=v.target||{x:p.x+(p.x>WORLD_W-50?-32:32),y:p.y};
  const dx=goal.x-v.x,dy=goal.y-v.y,d=Math.hypot(dx,dy);
  const step=Math.min(1,dt*125/(d||1));
  v.x+=dx*step;v.y+=dy*step;
  if(d>50)v.phase='swim';
  if(v.phase==='swim'&&d<3){v.phase='wait';v.age=0}
}
function interactSeal(){
  if(sealVisit?.phase==='pet')return true;
  if(!sealNear()||sealDanger())return false;
  if(upOpen||gearOpen||techOpen||loreOpen||observation||tutorial.active)return true;
  const s=state.seal,cost=(s.fed+1)*20;
  if(state.relics.seal){
    if(s.visitDay===day&&s.rewardDay!==day){
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      Object.assign(sealVisit,{phase:'pet',age:0,duration:reduced?.2:1.6,reduced});
    }
    return true;
  }
  if(state.res.food<cost){toast('食物不足，小海豹需要'+cost+'食物');return true}
  state.res.food-=cost;
  s.fed++;s.delay=null;
  if(s.fed===3){
    state.relics.seal=1;
    s.visitDay=day;s.rewardDay=day; // First daily visit starts tomorrow.
    banner(relicGainText('seal'));
  }else toast('小海豹吃掉了'+cost+'食物');
  Object.assign(sealVisit,{phase:'leave',age:0});
  save();
  return true;
}
