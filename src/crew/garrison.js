// ================= 驻守分工 =================
function syncGarrisonRoster(){
  for(const o of islands){
    if(!o.garrisonCrew)o.garrisonCrew=[];
    if(o.garrisonCrew.length<o.garrison&&!o.campPos)o.campPos=fixedCampPoint(o);
    while(o.garrisonCrew.length<o.garrison){
      const camp=o.campPos,off=rnd(-5,5),px=insideIsland(o,camp.x+off,camp.y)?camp.x+off:camp.x,py=insideIsland(o,camp.x,camp.y+off)?camp.y+off:camp.y;
      const localIdx=o.garrisonCrew.length;
      const homeSpot=islandSpreadSpot(o, camp.x, camp.y, localIdx, 7.0);
      o.garrisonCrew.push({x:homeSpot.x,y:homeSpot.y,tx:px,ty:py,t:rnd(0,3),seed:rnd(0,10),working:false,
        st:'work',hp:20,atkT:0,target:null,idx:0,delay:0,hidden:false,aboard:false});
    }
    if(o.garrisonCrew.length>o.garrison)o.garrisonCrew.length=o.garrison;
    if(!o.garrisonCrew.length) continue;
    // 固定编制，临时战斗或休整不改变其它人的分工。
    const slots=o.buildings.filter(isProductionPost).length;
    for(let i=0;i<o.garrisonCrew.length;i++){
      const g=o.garrisonCrew[i], patrol=i>=slots;
      if(g.patrol===patrol) continue;
      g.patrol=patrol;
      g.patrolPoint=null;
      g.patrolAngle=i*2.4;
      g.working=false; g.post=null;
    }
  }
  let slot=activeCrew();for(const o of islands)for(const g of o.garrisonCrew){g.idx=slot++;const mh=crewMaxHp(g);g.hp=Math.min(mh,g.hp||mh)}
}
function isProductionPost(b){return BUILDINGS[b.type]?.interval && buildingIsActive(b)}
function isGarrisonWorker(g){return g.hp>0 && g.st==='work' && !g.patrol && !g.repair}
function availableGarrisonWorkers(o){return (o.garrisonCrew||[]).filter(isGarrisonWorker)}
function garrisonDuty(g){
  if(g.st==='fight') return '战斗';
  if(g.st==='rest') return '休整';
  if(g.repair) return '维修';
  if(!g.patrol && !g.working) return '赴岗';
  return g.patrol?'巡逻':'生产';
}
function garrisonSummary(o){
  const counts={生产:0,赴岗:0,巡逻:0,维修:0,战斗:0,休整:0};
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
function updateGWorkers(o, dt){
  const posts=o.buildings.filter(isProductionPost);
  const free=new Set(posts);
  for(const w of o.garrisonCrew){
    if(!w.post) continue;
    if(isGarrisonWorker(w) && free.delete(w.post)) continue;
    w.post=null; w.working=false;
  }
  for(const w of o.garrisonCrew){
    if(w.st!=='work'||w.hp<=0||w.repair)continue;
    if(w.patrol){ patrolIsland(o,w,dt); continue; }
    if(free.size && (!w.post || (w.working && w.t<=0))){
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
    if(w.working){ w.t-=dt; continue; }
    if(w.post && walkGarrison(o,w,{x:w.tx,y:w.ty},26,dt)){w.working=true; w.t=12}
  }
}
function updateGarrisonCombat(o,dt){
  const foes=(o.boss?o.beasts.concat([o.boss]):o.beasts).filter(b=>b.hp>0);
  const raid=foes.some(b=>b.isRaider);
  for(const g of o.garrisonCrew){
    if(g.st==='rest'){
      g.t-=dt;g.hp=Math.min(crewMaxHp(g),g.hp+dt);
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
        const cover=o.garrisonCrew.find(h=>h!==g&&h.hp>0&&h.st==='fight'&&h.target===b&&Math.hypot(h.x-b.x,h.y-b.y)<10);
        if(cover){g.st='rest';g.t=5;g.target=null;b.coverTarget=cover;b.coverT=6;cover.target=b;floatText(cover.x,cover.y-10,'🛡 驻守掩护','#8fd3ff');continue}
      }
      const d=Math.hypot(b.x-g.x,b.y-g.y),range=crewAtkRange(g);if(d>range-1)walkGarrison(o,g,b,crewSpd(),dt);
      g.atkT-=dt;if(g.atkT<=0&&d<=range+1){g.atkT=crewAtkCd(g);const dmg=crewHitEnemy(b,crewAtk(g),crewWeapon(g),g);floatText(b.x,b.y-8,'-'+dmg,'#ffe5a0');if(b.hp<=0)beastDeath(o,b)}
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
    // 平安巡逻时保留原有的驻岛采集收益，维修、战斗与休整期间暂停。
    const workers=o.garrisonCrew.filter(g=>g.hp>0 && g.st==='work' && !g.repair && (g.patrol||atProductionPost(g)));
    const beastsAlive = o.beasts.some(b => b.hp > 0) || (o.boss && o.boss.hp > 0);
    const interval = (beastsAlive ? 14 : 7) * weatherWorkMul();
    if(workers.length)o.prodT += dt;
    if(workers.length&&o.prodT >= interval){
      o.prodT = 0;
      const amount=Math.max(1,Math.floor(carryAmt()/3));
      for(const g of workers){
        const pick = pickRes(o);
        if(pick){ const n=Math.min(amount,o.res[pick]);o.res[pick]-=n;creditIsland(o,pick,n); }
      }
    }
  }
}
// 纯视觉防重叠：给船员/驻守小人计算各自的显示位置，不改逻辑站位、不影响寻路
function spreadIslandPeopleVisuals(){
  const minD = 9.5;
  for(const o of islands){
    const people = [];
    if(state.docked === o){
      for(const c of crew) if(c && !c.aboard && !c.hidden) people.push(c);
    }
    if(o.garrisonCrew) for(const w of o.garrisonCrew) if(w) people.push(w);
    if(!people.length) continue;
    const rank=p=>p.isCaptain ? 2 : atProductionPost(p)||p.repair?.phase==='fix' ? 1 : 0;
    people.sort((a, b) => rank(b)-rank(a) || (a.idx ?? 0) - (b.idx ?? 0));
    const placed = [];
    const hits = (x, y) => placed.some(q => Math.hypot(q.x - x, q.y - y) < minD);
    for(let pi = 0; pi < people.length; pi++){
      const p = people[pi], lx = p.x, ly = p.y;
      let vx = lx, vy = ly;
      if(!p.isCaptain && hits(vx, vy)){
        const baseAng = (p.idx ?? pi) * 0.73;
        let ok = false;
        for(let ring = 1; ring <= 4 && !ok; ring++){
          const rr = minD * ring;
          for(let k = 0; k < 12; k++){
            const a = baseAng + k * Math.PI / 6;
            const nx = lx + Math.cos(a) * rr, ny = ly + Math.sin(a) * rr;
            if(!hits(nx, ny) && insideIsland(o, nx, ny)){ vx = nx; vy = ny; ok = true; break; }
          }
        }
        for(let ring = 1; ring <= 8 && !ok; ring++){
          const rr = minD * ring;
          for(let k = 0; k < 18; k++){
            const a = baseAng + k * Math.PI / 9;
            const nx = lx + Math.cos(a) * rr, ny = ly + Math.sin(a) * rr;
            if(!hits(nx, ny) && insideIsland(o, nx, ny)){ vx = nx; vy = ny; ok = true; break; }
          }
        }
      }
      p._visX = vx; p._visY = vy;
      placed.push({x: vx, y: vy});
    }
  }
}
function leaveGarrison(){
  const o = state.docked;
  if(!o) return;
  if(activeCrew() < 2){ banner('⛺ 至少保留 1 名船员在船上'); return; }
  // 从离队船员所在位置出发，换岗时交接携带的物资。
  syncMainCrewRoster();
  const eligible=c=>!c.isCaptain && !c.aboard && !c.hidden && !['explore','injured','down'].includes(c.st) && c.hp>0;
  const member=crew.findLast(c=>eligible(c)&&!c.buildJob) || crew.findLast(eligible);
  if(!member){ banner('暂无可调派的船员'); return; }
  deliverGathered(member);
  crew.splice(crew.indexOf(member),1);
  o.garrison++;
  syncGarrisonRoster();syncMainCrewRoster();
  const g=o.garrisonCrew.at(-1);
  const start=insideIsland(o,member.x,member.y) ? member : crewLanding(o);
  g.x=start.x; g.y=start.y;
  g.hp=Math.min(member.hp,crewMaxHp(g));
  save(); updateDockPanel(); updateHUD();
}
function withdrawGarrison(){
  const o = state.docked;
  if(!o || o.garrison <= 0) return;
  o.garrison--;
  syncGarrisonRoster();syncMainCrewRoster();
  save(); updateDockPanel(); updateHUD();
}

