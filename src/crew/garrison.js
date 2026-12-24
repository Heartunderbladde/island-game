// ================= 驻守采集 =================
// 分配实际驻守人员到工位，不另造人物，产出仍按原来的全岛驻守规则计算。
const GARRISON_SHIP_INTERVAL = 20;
function syncGarrisonRoster(){
  for(const o of islands){
    if(!o.garrisonCrew)o.garrisonCrew=[];
    if(o.garrisonCrew.length<o.garrison&&!o.campPos)o.campPos=fixedCampPoint(o);
    while(o.garrisonCrew.length<o.garrison){
      const camp=o.campPos,off=rnd(-5,5),px=insideIsland(o,camp.x+off,camp.y)?camp.x+off:camp.x,py=insideIsland(o,camp.x,camp.y+off)?camp.y+off:camp.y;
      const localIdx=o.garrisonCrew.length;
      const homeSpot=islandSpreadSpot(o, camp.x, camp.y, localIdx, 7.0);
      o.garrisonCrew.push({x:homeSpot.x,y:homeSpot.y,tx:px,ty:py,t:rnd(0,3),seed:rnd(0,10),working:false,
        st:'work',hp:20,atkT:0,target:null,idx:0,delay:0,hidden:false,aboard:false,newArrival:true});
    }
    if(o.garrisonCrew.length>o.garrison)o.garrisonCrew.length=o.garrison;
  }
  let slot=activeCrew();for(const o of islands)for(const g of o.garrisonCrew){g.idx=slot++;const mh=crewMaxHp(g);g.hp=Math.min(mh,g.hp||mh)}
}
function availableGarrisonWorkers(o){return (o.garrisonCrew||[]).filter(g=>g.hp>0&&g.st==='work')}
function atProductionPost(w){
  return w.st==='work' && w.hp>0 && w.working && w.post && buildingIsActive(w.post);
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
  if(w.newArrival){ w.x=w.tx; w.y=w.ty; }
}
// 空余人员仍在岛上采集。每个工位只分配一人，人手不足时依次轮换。
function gwTarget(o, w){
  const cands = [];
  for(const nd of o.nodes) if(o.res[nd.kind] > 0) cands.push(nd);
  const p = cands.length && Math.random() < 0.75 ? cands[ri(0, cands.length-1)] : sampleOn(o, 12);
  const spot = islandSpreadSpot(o, p.x, p.y, Number.isFinite(w.idx) ? w.idx : (w.seed || 0) * 37, 9.5);
  w.tx = spot.x; w.ty = spot.y;
}
function updateGWorkers(o, dt){
  const posts=o.buildings.filter(b=>BUILDINGS[b.type]?.interval && buildingIsActive(b));
  const free=new Set(posts);
  for(const w of o.garrisonCrew){
    if(!w.post) continue;
    if(w.st==='work' && w.hp>0 && free.delete(w.post)) continue;
    w.post=null; w.working=false;
    if(w.st==='work') gwTarget(o,w);
  }
  for(const w of o.garrisonCrew){
    if(w.st!=='work'||w.hp<=0)continue;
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
    w.newArrival=false;
    if(w.working){
      w.t -= dt;
      if(!w.post && w.t <= 0){ gwTarget(o, w); w.working = false; }
      continue;
    }
    const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
    if(d < 1.5){ w.working = true; w.t = w.post ? 12 : rnd(3, 7); continue; }
    const x0=w.x,y0=w.y;moveTo(w,w.tx,w.ty,26,dt,o);
    w.stuckT=Math.hypot(w.x-x0,w.y-y0)<.02?(w.stuckT||0)+dt:0;
    if(w.stuckT>8){w.stuckT=0;w.route=null;w.crossing=!!w.post;if(!w.post)gwTarget(o,w)}
  }
}
function updateGarrisonCombat(o,dt){
  const foes=(o.boss?o.beasts.concat([o.boss]):o.beasts).filter(b=>b.hp>0);
  for(const g of o.garrisonCrew){
    if(g.st==='rest'){
      g.t-=dt;g.hp=Math.min(crewMaxHp(g),g.hp+dt);if(g.t<=0&&g.hp>=crewMaxHp(g)*.6){g.st='work';g.target=null}continue;
    }
    if(g.st==='fight'){
      const b=g.target;
      if(!b||b.hp<=0){g.st='rest';g.t=2;g.target=null;continue}
      if(g.hp<=crewMaxHp(g)*.45){
        const cover=o.garrisonCrew.find(h=>h!==g&&h.hp>0&&h.st==='fight'&&h.target===b&&Math.hypot(h.x-b.x,h.y-b.y)<10);
        if(cover){g.st='rest';g.t=5;g.target=null;b.coverTarget=cover;b.coverT=6;cover.target=b;floatText(cover.x,cover.y-10,'🛡 驻守掩护','#8fd3ff');continue}
      }
      const d=Math.hypot(b.x-g.x,b.y-g.y),range=crewAtkRange(g);if(d>range-1)moveTo(g,b.x,b.y,crewSpd(),dt,o);
      g.atkT-=dt;if(g.atkT<=0&&d<=range+1){g.atkT=crewAtkCd(g);const dmg=crewHitEnemy(b,crewAtk(g),crewWeapon(g),g);floatText(b.x,b.y-8,'-'+dmg,'#ffe5a0');if(b.hp<=0)beastDeath(o,b)}
    }else{
      let best=null,bd=Infinity;for(const b of foes){if(!b.isRaider)continue;const d=Math.hypot(b.x-g.x,b.y-g.y);if(d<bd){bd=d;best=b}}
      if(!best)for(const b of foes){if(b.isRaider)continue;const d=Math.hypot(b.x-g.x,b.y-g.y),rad=b.isBoss?220:95;if(d<rad&&d<bd){bd=d;best=b}}
      if(best){g.st='fight';g.target=best;g.atkT=0}
    }
  }
}
function updateGarrison(dt){
  syncGarrisonRoster();
  for(const o of islands){
    if(o.garrison <= 0) continue;
    updateGarrisonCombat(o,dt);updateGWorkers(o, dt);
    const workers=availableGarrisonWorkers(o);
    const beastsAlive = o.beasts.some(b => b.hp > 0) || (o.boss && o.boss.hp > 0);
    const interval = (beastsAlive ? 14 : 7) * weatherWorkMul();
    if(workers.length)o.prodT += dt;
    if(workers.length&&o.prodT >= interval){
      o.prodT = 0;
      const amount=Math.max(1,Math.floor(carryAmt()/3));
      for(const g of workers){
        const pick = pickRes(o);
        if(pick){ const n=Math.min(amount,o.res[pick]);o.res[pick]-=n;o.stock[pick]+=n; }
      }
    }
    o.shipT = (o.shipT || 0) + dt;
    if(o.shipT >= GARRISON_SHIP_INTERVAL){
      o.shipT = 0;
      reclaimStock(o, true);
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
    const rank=p=>p.isCaptain ? 2 : atProductionPost(p) ? 1 : 0;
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
  o.garrison++;
  syncGarrisonRoster();syncMainCrewRoster();
  save(); updateDockPanel(); updateHUD();
}
function withdrawGarrison(){
  const o = state.docked;
  if(!o || o.garrison <= 0) return;
  o.garrison--;
  syncGarrisonRoster();syncMainCrewRoster();
  save(); updateDockPanel(); updateHUD();
}

