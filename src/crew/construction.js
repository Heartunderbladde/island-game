// 建造与升级仍在付款时落档。以下两秒的演出不会重扣材料或生成新编制。
const constructionJobs=new Set();
const BUILD_WALK=.9, BUILD_HITS=[1.24,1.76], BUILD_FINISH=2.05;
function finishConstruction(job,done){
  constructionJobs.delete(job);
  const {worker,b}=job;
  if(worker?.buildJob===job){
    delete worker.buildJob;
    worker.route=null;
    worker.crossing=false;
    if(crew.includes(worker) && !rally.active && ['shore','gather','wait'].includes(worker.st)){
      newShoreTarget(worker);
    }
  }
  delete b.construction;
  if(done) buildBurst(b.pos.x,b.pos.y);
  if(!constructionJobs.size) $('dockPanel').classList.remove('showConstruction');
}
function startConstruction(o,b){
  // 房屋没有产出周期，但建造和升级同样走施工演出。
  if((!BUILDINGS[b.type].interval && b.type !== 'house') || state.docked!==o){buildBurst(b.pos.x,b.pos.y);return}
  if(b.construction) finishConstruction(b.construction,false);
  const p=b.pos,spot=islandSpreadSpot(o,p.x,p.y,0,19+(b.level-1)*2);
  const distance=c=>Math.hypot(c.x-spot.x,c.y-spot.y);
  const eligible=crew.filter(c=>!c.isCaptain && !c.hidden && !c.aboard && c.hp>0 && !c.carry &&
    !c.buildJob && ['shore','gather','wait'].includes(c.st) && insideIsland(o,c.x,c.y));
  const worker=eligible.sort((a,b)=>distance(a)-distance(b))[0];
  // 没有空闲船员时，只绘制从营地赶来的工匠，不占用战斗或探索中的人员。
  const start=worker || o.campPos || crewLanding(o);
  let route=workLandRoute(o,start,spot);
  const job={b,o,worker,x:start.x,y:start.y,age:0,hits:0};
  if(!route){
    job.worker=null;
    const nearby=islandSpreadSpot(o,spot.x,spot.y,0,28);
    job.x=nearby.x;job.y=nearby.y;
    route=workLandRoute(o,nearby,spot)||[spot];
  }
  job.route=route;
  job.speed=route.reduce((sum,q,i)=>{
    const last=route[i-1]||job;
    return sum+Math.hypot(q.x-last.x,q.y-last.y);
  },0)/BUILD_WALK;
  if(job.worker) job.worker.buildJob=job;
  b.construction=job;
  constructionJobs.add(job);
  // 让工地避开左侧面板，手机居中面板暂时让位。沿用已有拖动回弹。
  const focus=camFocus(),panel=$('dockPanel');
  const side=panel.style.display==='block'&&!mobileMode;
  if(mobileMode) panel.classList.add('showConstruction');
  pan.x=p.x-focus.x-(side ? .16 : 0)*viewW();
  pan.y=p.y-focus.y-.08*viewH();
  pan.zoomHoldT=BUILD_FINISH+.2;
}
function updateConstruction(dt){
  for(const job of constructionJobs){
    const {o,b,worker}=job;
    if(state.docked!==o || rally.active || b.ruined || !o.buildings.includes(b)){
      finishConstruction(job,false);continue;
    }
    job.age+=dt;
    let step=job.speed*dt;
    while(job.route.length){
      const p=job.route[0],dx=p.x-job.x,dy=p.y-job.y,d=Math.hypot(dx,dy);
      if(d>step){job.x+=dx*step/d;job.y+=dy*step/d;break}
      job.x=p.x;job.y=p.y;step-=d;job.route.shift();
    }
    if(worker){
      if(!crew.includes(worker) || worker.hp<=0 || !['shore','gather','wait'].includes(worker.st) || aliveRaiders(o).length){
        delete worker.buildJob;job.worker=null;
      }else{worker.x=job.x;worker.y=job.y}
    }
    while(job.hits<BUILD_HITS.length && job.age>=BUILD_HITS[job.hits]){
      job.hits++;
      sparkBurst(job.x+Math.sign(b.pos.x-job.x)*12,job.y-6,'#ffe5a0',6);
    }
    if(job.age>=BUILD_FINISH) finishConstruction(job,true);
  }
}
