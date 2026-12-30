// ================= 驻守分工 =================
function syncGarrisonRoster(){
  if(islands.some(o=>o.garrison && o.profiles?.length!==o.garrison))ensureProfiles();
  for(const o of islands){
    if(o.garrison>0)o.known=true;
    if(!o.garrisonCrew)o.garrisonCrew=[];
    if(o.garrisonCrew.length<o.garrison&&!o.campPos)o.campPos=fixedCampPoint(o);
    while(o.garrisonCrew.length<o.garrison){
      const camp=o.campPos,off=rnd(-5,5),px=insideIsland(o,camp.x+off,camp.y)?camp.x+off:camp.x,py=insideIsland(o,camp.x,camp.y+off)?camp.y+off:camp.y;
      const localIdx=o.garrisonCrew.length;
      const homeSpot=islandSpreadSpot(o, camp.x, camp.y, localIdx, 7.0);
      o.garrisonCrew.push({x:homeSpot.x,y:homeSpot.y,tx:px,ty:py,t:rnd(0,3),seed:rnd(0,10),working:false,
        st:'work',hp:20,atkT:0,target:null,idx:0,delay:0,hidden:false,aboard:false});
      const g=o.garrisonCrew.at(-1);
      bindProfile(g,o.profiles[localIdx]);
    }
    if(o.garrisonCrew.length>o.garrison)o.garrisonCrew.length=o.garrison;
    if(!o.garrisonCrew.length) continue;
    syncGarrisonDuties(o);
  }
  let slot=activeCrew();for(const o of islands)for(const g of o.garrisonCrew){g.idx=slot++;const mh=crewMaxHp(g);g.hp=Math.min(mh,g.hp??mh)}
}
// assignment 只表示手选岗位。运行时保留建筑引用，避免移除建筑后错派到同一序号。
function syncGarrisonDuties(o){
  if(o.pirateBase){
    for(const g of o.garrisonCrew){
      g.post=null;g.patrol=false;g.working=false;g.fortDuty=true;
    }
    return;
  }
  const free=new Set(o.buildings.filter(isProductionPost));
  for(const g of o.garrisonCrew){
    if(g.assignment && g.assignment!=='patrol' && !free.delete(g.assignment)) g.assignment=null;
  }
  // 固定编制，临时战斗、维修或休整不改变其它人的分工。
  let slots=free.size;
  o.garrisonCrew.forEach((g,i)=>{
    const patrol=g.assignment ? g.assignment==='patrol' : slots--<=0;
    if(g.patrol!==patrol){
      g.patrol=patrol;
      g.patrolPoint=null;
      g.patrolAngle=i*2.4;
    }
    if(g.post && (patrol || (g.assignment ? g.post!==g.assignment : !free.has(g.post)))){
      g.working=false; g.post=null;
    }
  });
}
function setGarrisonDuty(o,g,assignment){
  if(assignment && assignment!=='patrol'){
    if(!o.buildings.includes(assignment) || !isProductionPost(assignment)) return;
    for(const other of o.garrisonCrew) if(other.assignment===assignment) other.assignment=null;
  }
  g.assignment=assignment;
  syncGarrisonDuties(o);
  updateGWorkers(o,0);
  save();
}
function isProductionPost(b){return BUILDINGS[b.type]?.interval && buildingIsActive(b)}
function isGarrisonWorker(g){return g.hp>0 && g.st==='work' && !g.patrol && !g.repair}
function availableGarrisonWorkers(o){return (o.garrisonCrew||[]).filter(isGarrisonWorker)}
function garrisonDuty(g){
  if(g.st==='fight') return '战斗';
  if(g.st==='rest') return '休整';
  if(g.repair) return '维修';
  if(g.fortDuty) return g.treasure?.left?'翻宝藏':'待命';
  if(!g.patrol && !g.working) return '赴岗';
  return g.patrol?'巡逻':'生产';
}
function garrisonSummary(o){
  const counts={翻宝藏:0,待命:0,生产:0,赴岗:0,巡逻:0,维修:0,战斗:0,休整:0};
  let job=null;
  for(const g of o.garrisonCrew||[]){
    if(g.hp<=0) continue;
    counts[garrisonDuty(g)]++;
    if(g.repair) job=g.repair;
  }
  const text=Object.keys(counts).filter(k=>counts[k]).map(k=>k+' '+counts[k]).join(' · ');
  return {counts,text,job};
}
function atProductionPost(w){
  return isGarrisonWorker(w) && w.working && w.post && !w.post.construction && buildingIsActive(w.post);
}
function assignProductionPost(o,w,b){
  const dir=b.type==='ranch' ? fishingDirection(o,b.pos) : null;
  const scale=1+((b.level||1)-1)*0.12;
  const dx=dir ? dir.x*4 : (b.type==='lumber'?14:b.type==='quarry'?-14:-8)*scale;
  const dy=dir ? dir.y*4 : (b.type==='distillery'?3:7)*scale;
  const {x,y}=b.pos;
  w.post=b; w.fishingDir=dir; w.working=false;
  w.route=null; w.crossing=false; w.stuckT=0;
  w.tx=x; w.ty=y;
  for(const [mx,my] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
    if(insideIsland(o,x+dx*mx,y+dy*my)){ w.tx=x+dx*mx; w.ty=y+dy*my; break; }
  }
  w.route=workLandRoute(o,w,{x:w.tx,y:w.ty});
  w.routeTargetX=w.tx;w.routeTargetY=w.ty;
}
function walkGarrison(o,g,p,speed,dt){
  const x=g.x,y=g.y;
  if(moveTo(g,p.x,p.y,speed,dt,o)){g.stuckT=0;return true}
  g.stuckT=Math.hypot(g.x-x,g.y-y)<.02?(g.stuckT||0)+dt:0;
  if(g.stuckT>8){g.stuckT=0;g.route=null;g.crossing=true}
  return false;
}
function patrolIsland(o,g,dt){
  if(!g.patrolPoint){
    // 沿岛岸内侧分段巡逻，避开环礁中心的水面。不同巡逻员错开出发方向。
    for(let i=0;i<12;i++){
      g.patrolAngle=(g.patrolAngle+Math.PI/6)%(Math.PI*2);
      if(o.shape){
        const k=o.shape.shore[Math.floor(g.patrolAngle/(Math.PI*2)*o.shape.shore.length)];
        g.patrolPoint=islandCellPoint(o,k);
        break;
      }
      const a=g.patrolAngle, c=coastAt(o,a), r=c.rIn+(c.rOut-c.rIn)*.7;
      const x=o.x+Math.cos(a)*r, y=o.y+Math.sin(a)*r;
      if(insideIsland(o,x,y)){ g.patrolPoint={x,y}; break; }
    }
    if(!g.patrolPoint) g.patrolPoint=sampleOn(o,12);
  }
  const x=g.x,y=g.y;
  const arrived=walkGarrison(o,g,g.patrolPoint,26,dt);
  // 普通巡逻不需要硬穿水道，遇到断岸或狭窄地形就换下一段。
  if(!insideIsland(o,g.x,g.y) && insideIsland(o,x,y)){
    g.x=x; g.y=y;
    g.crossing=false; g.route=null; g.patrolPoint=null;
  }else if(arrived || g.stuckT>.5){
    g.stuckT=0; g.patrolPoint=null;
  }
}
// 每帧先为主船员保留目标，再按巡逻员顺序分配。掉落被取走或岗位改变即释放。
function patrolMeat(o,g,meat,dt,claimed){
  g.patrolTime=(g.patrolTime||0)+dt;
  if(!meat.length && !g.meatTarget)return false;
  let pk=g.meatTarget;
  if(!meat.includes(pk)){
    pk=null;
    let best=Infinity;
    for(const p of meat){
      if(claimed?.has(p) || g.meatRetry?.get(p)>g.patrolTime || !insideIsland(o,p.x,p.y))continue;
      const d=Math.hypot(p.x-g.x,p.y-g.y);
      if(d<best){pk=p;best=d}
    }
  }
  if(pk!==g.meatTarget){
    g.meatTarget=pk;g.route=null;g.crossing=false;g.stuckT=0;
  }
  if(!pk)return false;
  meat.splice(meat.indexOf(pk),1);
  const x=g.x,y=g.y;
  const arrived=walkGarrison(o,g,pk,26,dt);
  if(g.crossing || !insideIsland(o,g.x,g.y) || g.stuckT>.5){
    g.x=x;g.y=y;
    // 先去捡其它掉落或巡逻，换个起点再试。掉落被人捡走后不保留引用。
    (g.meatRetry??=new WeakMap()).set(pk,g.patrolTime+3);
  }else if(arrived)collectPickup(pk,o);
  else return true;
  g.meatTarget=null;g.route=null;g.crossing=false;g.stuckT=0;
  return true;
}
function updateGWorkers(o, dt){
  if(o.pirateBase){
    for(const w of o.garrisonCrew){
      if(w.st!=='work'||w.hp<=0||w.repair||w.hidden||w.aboard||w.battleWound||w.buildJob){
        w.treasure=null;w.digging=false;
        continue;
      }
      if(dt) searchFortTreasure(o,w,dt);
    }
    return;
  }
  const posts=o.buildings.filter(isProductionPost);
  const free=new Set(posts);
  for(const w of o.garrisonCrew){
    if(!w.assignment || w.assignment==='patrol') continue;
    if(!free.delete(w.assignment)){ w.assignment=null; continue; }
    if(isGarrisonWorker(w) && w.post!==w.assignment) assignProductionPost(o,w,w.assignment);
  }
  for(const w of o.garrisonCrew){
    if(!w.post) continue;
    if(isGarrisonWorker(w) && (w.post===w.assignment || free.delete(w.post))) continue;
    w.post=null; w.working=false;
  }
  const meat=pickups.filter(p=>p.isl===o && animalFoodPickup(p) &&
    !(state.docked===o && crew.some(c=>c.st==='toPickup' && c.pk===p)));
  // 先保留仍在赶路的巡逻员的目标，避免刚空闲的前排队员抢走后排的目标。
  const claimed=new Set();
  for(const w of o.garrisonCrew){
    if(!w.patrol || w.st!=='work' || w.hp<=0 || w.repair || w.hidden || w.aboard || w.battleWound || w.buildJob){
      w.meatTarget=null;
    }else if(w.meatTarget)claimed.add(w.meatTarget);
  }
  for(const w of o.garrisonCrew){
    if(w.st!=='work'||w.hp<=0||w.repair)continue;
    if(w.patrol){
      if(w.hidden || w.aboard || w.battleWound || w.buildJob)continue;
      if(dt && !patrolMeat(o,w,meat,dt,claimed))patrolIsland(o,w,dt);
      continue;
    }
    if(!w.assignment && free.size && (!w.post || (w.working && w.t<=0))){
      const start=o.nextPost||0;
      for(let n=0;n<posts.length;n++){
        const i=(start+n)%posts.length, b=posts[i];
        if(!free.delete(b)) continue;
        if(w.post) free.add(w.post);
        assignProductionPost(o,w,b);
        o.nextPost=(i+1)%posts.length;
        break;
      }
    }
    if(!dt) continue;
    if(w.working){ w.t-=dt; continue; }
    if(w.post && walkGarrison(o,w,{x:w.tx,y:w.ty},26,dt)){w.working=true; w.t=12}
  }
}
function healGarrisonRest(o,g,dt){
  if(state.docked===o)return healRestingCrew(g,dt,1);
  // 驻守每秒恢复 1 HP。离岛后按岛累计不足一份的消耗，不借用主船的食物或余量。
  const max=crewMaxHp(g),stock=productionInventory(o);
  if(g.hp>=max)return dt;
  if(!(stock.food>0))return 0;
  const remainder=o.healFoodRemainder||0;
  const wanted=Math.min(max-g.hp,dt);
  const hp=Math.min(wanted,(stock.food-remainder)/HEAL_FOOD_PER_HP);
  const total=remainder+hp*HEAL_FOOD_PER_HP;
  const spent=Math.min(stock.food,Math.floor(total+1e-9));
  stock.food-=spent;
  o.healFoodRemainder=Math.max(0,total-spent);
  g.hp=Math.min(max,g.hp+hp);
  return hp<wanted?hp:dt;
}
function updateGarrisonCombat(o,dt){
  const foes=(o.boss?o.beasts.concat([o.boss]):o.beasts).filter(b=>b.hp>0);
  const raid=foes.some(b=>b.isRaider);
  for(const g of o.garrisonCrew){
    if(g.st==='rest'){
      g.t-=healGarrisonRest(o,g,dt);
      if(g.t>0 || g.hp<crewMaxHp(g)*.6) continue;
      g.st='work';g.target=null;
    }
    // 岛上出现登岛海盗时，正在追野兽的驻守者也要转身支援。
    if(raid && !(g.target?.isRaider && g.target.hp>0)){
      g.target=raiderAlertTarget(o,g);
      if(g.st!=='fight') g.atkT=0;
      g.st='fight';
    }else if(g.st==='work'){
      let best=null,bd=Infinity;
      for(const b of foes){
        const d=Math.hypot(b.x-g.x,b.y-g.y);
        const rad=b.isBoss?220:g.patrol?Infinity:95;
        if(d<rad && d<bd){bd=d;best=b}
      }
      if(best){g.st='fight';g.target=best;g.atkT=0}
    }
    if(g.st==='fight'){
      const b=g.target;
      g.patrolPoint=null;
      if(!b||b.hp<=0||!foes.includes(b)){g.st='rest';g.t=2;g.target=null;continue}
      if(g.hp<=crewMaxHp(g)*.45){
        const cover=o.garrisonCrew.find(h=>h!==g&&h.hp>0&&h.st==='fight'&&h.target===b&&
          Math.hypot(h.x-b.x,h.y-b.y)<(landCombatSlots.get(h)?.range||10));
        if(cover){g.st='rest';g.t=5;g.target=null;b.coverTarget=cover;b.coverT=6;cover.target=b;floatText(cover.x,cover.y-10,'🛡 驻守掩护','#8fd3ff');continue}
      }
      const d=Math.hypot(b.x-g.x,b.y-g.y);
      const range=approachLandTarget(o,g,b,crewSpd(),dt,isRangedWeapon(crewWeapon(g))?crewAtkRange(g):0);
      g.atkT-=dt;if(g.atkT<=0&&d<=range+1){g.atkT=crewAtkCd(g);crewHitEnemy(b,crewAtk(g),crewWeapon(g),g);if(b.hp<=0)beastDeath(o,b)}
    }
  }
}
function updateGarrison(dt){
  syncGarrisonRoster();
  for(const o of islands){
    if(o.garrison <= 0) continue;
    updateGarrisonCombat(o,dt);
    updateGarrisonRepairs(o,dt);
    updateGWorkers(o,dt);
    if(o.pirateBase) continue;
    // 平安巡逻时保留原有的驻岛采集收益，维修、战斗与休整期间暂停。
    const workers=o.garrisonCrew.filter(g=>g.hp>0 && g.st==='work' && !g.repair && (g.patrol||atProductionPost(g)));
    const beastsAlive = o.beasts.some(b => b.hp > 0) || (o.boss && o.boss.hp > 0);
    const interval = (beastsAlive ? 14 : 7) * weatherWorkMul();
    if(workers.length)o.prodT += dt;
    if(workers.length&&o.prodT >= interval){
      o.prodT = 0;
      const amount=Math.max(1,Math.floor(carryAmt()/3));
      let gathered=null;
      for(const g of workers){
        const pick = pickRes(o);
        if(pick){
          const n=Math.min(amount,o.res[pick]);o.res[pick]-=n;creditIsland(o,pick,n);
          if(n>0)gathered??=pick;
        }
      }
      if(gathered&&o===state.docked&&!observation&&
         Math.abs(o.x-cam.x-viewW()/2)<o.R+viewW()/2&&
         Math.abs(o.y-cam.y-viewH()/2)<o.R+viewH()/2)SFX.gather(gathered,true);
    }
  }
}
// 仅供显示层使用。静止的人保留上次站位，移动、初次出现的人依次避让。
const PEOPLE_GAP=12, PEOPLE_RING_STEP=PEOPLE_GAP+.5;
const peopleVisuals=new WeakMap(), peopleCells=new Map();
const peopleMoving=[], peopleArriving=[];
const peopleRings=Array.from({length:8},(_,i)=>{
  const radius=PEOPLE_RING_STEP*(i+1), count=6*(i+1);
  return Array.from({length:count},(_,k)=>{
    const a=k*2*Math.PI/count;
    return {x:Math.cos(a)*radius,y:Math.sin(a)*radius};
  });
});
// 每格边长等于避让距离，所以只查相邻九格。格内复用各人的记录串联。
function peopleCellKey(x,y){
  return Math.floor(x/PEOPLE_GAP)+Math.floor(y/PEOPLE_GAP)*65536;
}
function reservePeopleSpot(p,s,x,y){
  p._visX=s.x=x;p._visY=s.y=y;
  s.lx=p.x;s.ly=p.y;
  const key=peopleCellKey(x,y);
  s.next=peopleCells.get(key);
  peopleCells.set(key,s);
}
function nearbyPerson(x,y){
  const center=peopleCellKey(x,y);
  let nearest=null,best=PEOPLE_GAP*PEOPLE_GAP;
  for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
    for(let s=peopleCells.get(center+row*65536+col);s;s=s.next){
      const dx=s.x-x,dy=s.y-y,d=dx*dx+dy*dy;
      if(d<best){best=d;nearest=s}
    }
  }
  return nearest;
}
function placeNewPerson(o,p,s){
  if(!insideIsland(o,p.x,p.y)){
    p._visX=p._visY=undefined;
    return;
  }
  if(nearbyPerson(p.x,p.y)){
    // 等弧长采样只用于初次排位，不为每帧每人重复计算三角函数。
    const start=(p.idx||0)*7;
    for(const ring of peopleRings){
      for(let i=0;i<ring.length;i++){
        const delta=ring[(start+i)%ring.length],x=p.x+delta.x,y=p.y+delta.y;
        if(!nearbyPerson(x,y) && insideIsland(o,x,y))return reservePeopleSpot(p,s,x,y);
      }
    }
  }
  reservePeopleSpot(p,s,p.x,p.y);
}
function movePeopleSpot(o,p,s){
  // 跟随真实位移，逐渐收回散开时的偏移。避让量也受步长限制，避免一帧跨越多圈。
  const dx=p.x-s.lx,dy=p.y-s.ly,step=Math.hypot(dx,dy);
  const ox=s.x-s.lx,oy=s.y-s.ly;
  const offset=Math.hypot(ox,oy);
  const keep=1-Math.min(1,step*.45/(offset||1));
  let x=p.x+ox*keep,y=p.y+oy*keep;
  const q=nearbyPerson(x,y);
  if(q){
    const ax=x-q.x,ay=y-q.y,d=Math.hypot(ax,ay);
    // 人群密集时也必须跟上本人，偏移越远，允许被邻居推开的距离越小。
    const strength=step*(offset>30 ? .2 : .75);
    if(d>0){
      const push=Math.min(PEOPLE_GAP-d,strength)/d;
      x+=ax*push;y+=ay*push;
    }else{
      const away=peopleRings[0][(p.idx||0)%6];
      x+=away.x*strength/PEOPLE_RING_STEP;y+=away.y*strength/PEOPLE_RING_STEP;
    }
  }
  if(!insideIsland(o,x,y)){
    // 沿岸行走时先尝试平移，再沿单轴滑动，绝不把显示锚点推入水中。
    x=s.x+dx;y=s.y+dy;
    if(!insideIsland(o,x,y)){
      if(insideIsland(o,x,s.y))y=s.y;
      else if(insideIsland(o,s.x,y))x=s.x;
      else {x=s.x;y=s.y}
    }
  }
  reservePeopleSpot(p,s,x,y);
}
function spreadIslandPeopleVisuals(){
  // 为最远的显示槽位和工位工具保留视口边缘的缓冲区。
  const margin=peopleRings.length*PEOPLE_RING_STEP+60;
  const left=cam.x-margin,top=cam.y-margin,right=cam.x+viewW()+margin,bottom=cam.y+viewH()+margin;
  function collect(o,p){
    if(!p)return;
    if(p.hidden || p.aboard || p.buildJob){
      peopleVisuals.delete(p);
      p._visX=p._visY=undefined;
      return;
    }
    if(p.x<left || p.x>right || p.y<top || p.y>bottom){
      if(p._visX!==undefined)p._visX=p._visY=undefined;
      return;
    }
    let s=peopleVisuals.get(p);
    if(!s || s.island!==o){
      s={island:o};peopleVisuals.set(p,s);
    }
    // 船长和生产工位使用真实锚点，与各自的绘制入口一致。
    if(p.isCaptain || p.st==='fight' || p.campAge>0 || atProductionPost(p))reservePeopleSpot(p,s,p.x,p.y);
    else if(s.lx===p.x && s.ly===p.y)reservePeopleSpot(p,s,s.x,s.y);
    else if(s.lx!==undefined && Math.abs(p.x-s.lx)+Math.abs(p.y-s.ly)<PEOPLE_GAP)peopleMoving.push(p);
    else peopleArriving.push(p);
  }
  for(const o of islands){
    if(o!==state.docked && !o.garrisonCrew?.length)continue;
    peopleCells.clear();peopleMoving.length=peopleArriving.length=0;
    if(state.docked===o)for(const c of crew)collect(o,c);
    for(const w of o.garrisonCrew||[])collect(o,w);
    for(const p of peopleMoving)movePeopleSpot(o,p,peopleVisuals.get(p));
    for(const p of peopleArriving)placeNewPerson(o,p,peopleVisuals.get(p));
  }
}
function leaveGarrison(){
  const o = state.docked;
  if(!o || o.antarctica) return;
  if(activeCrew() < 2){ banner('⛺ 至少保留 1 名船员在船上'); return; }
  // 从离队船员所在位置出发，换岗时交接携带的物资。
  syncMainCrewRoster();
  const eligible=c=>!c.isCaptain && !c.aboard && !c.hidden && !['explore','injured','down'].includes(c.st) && c.hp>0;
  const member=crew.findLast(c=>eligible(c)&&!c.buildJob) || crew.findLast(eligible);
  if(!member){ banner('暂无可调派的船员'); return; }
  deliverGathered(member);
  crew.splice(crew.indexOf(member),1);
  mainProfiles.splice(member.idx,1);
  (o.profiles??=[]).push(member.profile);
  o.garrison++;
  syncGarrisonRoster();syncMainCrewRoster();
  const g=o.garrisonCrew.at(-1);
  const start=insideIsland(o,member.x,member.y) ? member : crewLanding(o);
  g.x=start.x; g.y=start.y;
  g.hp=Math.min(member.hp,crewMaxHp(g));
  if(member.st==='rest')restoreNaturalRest(g,naturalRestSnapshot(member));
  save(); updateDockPanel(); updateHUD();
}
function withdrawGarrison(){
  const o = state.docked;
  if(!o || o.garrison <= 0) return;
  const profile=o.profiles.pop();
  const rest=naturalRestSnapshot(o.garrisonCrew?.at(-1));
  o.garrison--;
  syncGarrisonRoster();syncMainCrewRoster(profile);
  if(rest)restoreNaturalRest(crew.at(-1),rest);
  save(); updateDockPanel(); updateHUD();
}

