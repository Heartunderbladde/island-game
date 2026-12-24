// 一座岛同时派一人抢修。只有完工时才结算，撤回、阵亡、读档或手动修复都不会丢料。
const REPAIR_SECONDS=2;
function repairShortfall(o,cost){
  const missing={};
  for(const k in cost){
    const n=cost[k]-(o.stock[k]||0)-(state.res[k]||0);
    if(n>0) missing[k]=n;
  }
  return missing;
}
function nextGarrisonRepair(o){
  let next=null;
  for(const b of o.buildings){
    if(!(b.hp<b.maxHp) || !BUILDINGS[b.type]) continue;
    if(next && b.hp/b.maxHp>=next.hp/next.maxHp) continue;
    if(!Object.keys(repairShortfall(o,repairCostFor(b))).length) next=b;
  }
  return next;
}
function updateGarrisonRepairs(o,dt){
  let worker=o.garrisonCrew.find(g=>g.repair);
  const unsafe=o.beasts.some(b=>b.isRaider && b.hp>0);
  if(worker){
    const {building:b}=worker.repair;
    if(unsafe || worker.st!=='work' || worker.hp<=0 || !o.buildings.includes(b) || b.hp>=b.maxHp){
      worker.repair=null;
      worker=null;
    }
  }
  if(unsafe) return;
  if(!worker){
    o.repairCheckT=(o.repairCheckT||0)-dt;
    if(o.repairCheckT>0) return;
    const b=nextGarrisonRepair(o);
    if(!b){ o.repairCheckT=0.5; return; }
    // 先让空闲的巡逻员接手。没有多余人手时，临时借一名离营地近的工人。
    let nearest=Infinity;
    for(const g of o.garrisonCrew){
      if(g.st!=='work' || g.hp<=0 || (worker?.patrol && !g.patrol)) continue;
      const d=Math.hypot(g.x-o.campPos.x,g.y-o.campPos.y);
      if((g.patrol && !worker?.patrol) || d<nearest){ worker=g; nearest=d; }
    }
    if(!worker) return;
    const spot=islandSpreadSpot(o,b.pos.x,b.pos.y,2,14);
    worker.repair={building:b,spot,phase:'fetch',remaining:REPAIR_SECONDS};
    worker.working=false;
    worker.newArrival=false;
    worker.patrolPoint=null;
  }
  const job=worker.repair, b=job.building;
  if(job.phase==='fetch'){
    if(walkGarrison(o,worker,o.campPos,crewSpd(),dt)) job.phase='carry';
    return;
  }
  if(job.phase==='carry'){
    if(walkGarrison(o,worker,job.spot,crewSpd(),dt)) job.phase='fix';
    return;
  }
  job.remaining-=dt;
  if(job.remaining>0) return;
  worker.repair=null;
  // 运货、玩家消费、升级或其他岛屿的维修都可能改变库存或造价。
  const cost=repairCostFor(b);
  if(Object.keys(repairShortfall(o,cost)).length) return;
  for(const k in cost){
    const local=Math.min(o.stock[k]||0,cost[k]);
    if(local) o.stock[k]-=local;
    state.res[k]-=cost[k]-local;
  }
  restoreBuilding(o,b,true);
  const materials=Object.keys(cost).map(k=>RES_CN[k]+' −'+cost[k]).join(' ');
  toast('🔧 '+o.name+'的'+BUILDINGS[b.type].name+'已修满 · '+materials);
}
