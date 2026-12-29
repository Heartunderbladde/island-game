// 船一靠岸，船员直接出现在岛上；上下船过渡不让人物走到海面上。
function crewSpawnSpot(o, idx){
  if(!o) return {x:boat.x, y:boat.y};
  const lp=crewLanding(o);
  return islandSpreadSpot(o, lp.x, lp.y, Math.max(0, Number.isFinite(idx)?idx:0), 7.0);
}
function spawnCrew(){
  rescueCaptain(); // 保底：船上不能没人
  ensureProfiles();
  crew.length = 0;
  const n = activeCrew(); // 不限船上人数，升多少人上多少人
  const o = state.docked;
  for(let i=0;i<n;i++){
    const isCap = i === 0;
    const spawn = !isCap && o ? crewSpawnSpot(o, i) : {x: boat.x, y: boat.y};
    const c = {x: spawn.x, y: spawn.y, st: 'shore', tx: 0, ty: 0, t: 0,
               carry: null, pick: null, delay: i*0.6, idx: i, phase: rnd(0, 6),
               hp: CREW_HP, atkT: 0, target: null, hidden: false,
               isCaptain: isCap, aboard: false};
    if(isCap) initCaptainAshore(c, o);
    else bindProfile(c,mainProfiles[i]);
    c.hp = crewMaxHp(c);
    if(!isCap){
      const resting=restoreNaturalRest(c,state.pendingRest[i]);
      if(!applyBattleWound(c) && !resting)newShoreTarget(c);
    }
    crew.push(c);
  }
  state.pendingRest={};
  updateCaptainRest(0);
}
function appendAboardCrew(){
  if(!state.docked||crew.length>=activeCrew())return;
  if(!mainProfiles[crew.length])ensureProfiles();
  const i=crew.length,isCap=i===0,o=state.docked;
  const spawn=!isCap?crewSpawnSpot(o,i):{x:boat.x,y:boat.y};
  const c={x:spawn.x,y:spawn.y,st:'shore',tx:0,ty:0,t:0,carry:null,pick:null,delay:0.4,
    idx:i,phase:rnd(0,6),hp:CREW_HP,atkT:0,target:null,hidden:false,isCaptain:isCap,aboard:false};
  if(isCap) initCaptainAshore(c, o);
  else bindProfile(c,mainProfiles[i]);
  c.hp=crewMaxHp(c);if(!isCap && !applyBattleWound(c))newShoreTarget(c);crew.push(c);
}
function syncMainCrewRoster(returningProfile){
  if(!state.docked)return;
  const n=activeCrew();
  while(crew.length>n){
    const i=crew.findLastIndex(c=>!c.isCaptain && !c.aboard && !c.battleWound);
    if(i<0)break;
    crew.splice(i,1);
  }
  mainProfiles=crew.map(c=>c.profile||null);
  if(returningProfile)mainProfiles.push(returningProfile);
  ensureProfiles();
  while(crew.length<n)appendAboardCrew();
  // 调派健康船员后，战伤随本人移动，不能传给顶上来的替补。
  const wounds={};
  for(let i=0;i<crew.length;i++){
    if(crew[i].battleWound)wounds[i]=state.battleWounds[crew[i].idx];
    crew[i].idx=i;
  }
  state.battleWounds=wounds;
}
// 同时站在资源点/工位的船员与驻守小人按 6 人一组分散站位，避免完全重叠成一个人
function islandSpreadSpot(o, x, y, slot, base){
  if(!o) return {x:x, y:y};
  const s = Math.max(0, Math.floor(Number.isFinite(slot) ? slot : 0));
  const rad = base || 6.2;
  const group = Math.floor(s / 6), wedge = s % 6;
  const baseAngle = wedge * Math.PI / 3 + (group % 2 ? Math.PI / 6 : 0);
  for(let extra = 0; extra < 4; extra++){
    const r = rad + (group + extra) * 2.8;
    for(const a of [baseAngle, baseAngle + Math.PI]){
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if(insideIsland(o, px, py)) return {x:px, y:py};
    }
  }
  for(let shrink = 1; shrink <= 2; shrink++){
    const r = Math.max(1.6, rad - shrink * 2), px = x + Math.cos(baseAngle) * r, py = y + Math.sin(baseAngle) * r;
    if(insideIsland(o, px, py)) return {x:px, y:py};
  }
  return {x:x, y:y};
}
// 只在采回的货物交到船上时计入教程，开局库存、奖励和返还都不计入。
function deliverGathered(c){
  if(!c.carry) return;
  const {k,n} = c.carry;
  c.carry = null;
  gainRes(k,n);
  const gathered=journalDay().gathered;
  gathered[k]=(gathered[k]||0)+n;
  if(tutorial.active && k === tutorialGatherKey()){
    tutorial.gathered[k] = Math.min(TUTORIAL_GATHER,tutorial.gathered[k]+n);
  }
}
function newShoreTarget(c,fromCamp=false){
  if(c && c.isCaptain){ c.target = null; c.pk = null; c.pick = null; c.carry = null; if(c.st !== 'fight') c.st = 'shore'; return; }
  c.reachedLanding=false;c.afterBoat=null;c.crossing=false;c.route=null;
  const o = state.docked;
  if(!canWorkAshore()){c.pick=null;c.pk=null;c.st='wait';c.t=3;return}
  if(o?.pirateBase){seekFortTreasure(o,c);return}
  const pk = nearestPickup(c, 220);
  if(pk){
    const spot = o ? islandSpreadSpot(o, pk.x, pk.y, Math.max(0, (Number.isFinite(c.idx) ? c.idx : 0) - 1), 5.5) : {x:pk.x, y:pk.y};
    c.tx = spot.x; c.ty = spot.y; c.st = 'toPickup'; c.pk = pk; return;
  }
  if(!o)return;
  // 换优先级、归队、交货也会重新选目标。小额补给统一由 syncCampfire 派人。
  const pick=!fromCamp && campfireRefill(o) ? null : pickRes(o,c);
  if(!pick){c.pick=null;c.pk=null;c.st='wait';c.t=3;return}
  c.pick=pick;
  const nodes=o.nodes.filter(n=>n.kind===pick&&o.res[pick]>0);
  if(pick==='wood' && o.res.wood>0){
    for(const tree of o.trees) nodes.push({x:o.x+tree.dx,y:o.y+tree.dy,kind:'wood'});
  }
  let p=null,best=Infinity;
  for(const n of nodes){const d=Math.hypot(n.x-c.x,n.y-c.y);if(d<best){best=d;p=n}}
  if(!p)p=shorePointNear(o);
  const spot = islandSpreadSpot(o, p.x, p.y, Math.max(0, (Number.isFinite(c.idx) ? c.idx : 0) - 1), 9.5);
  c.tx=spot.x;c.ty=spot.y;c.st='shore';
}
function nearestPickup(c, maxD){
  if(!state.docked) return null;
  let best = null, bestD = maxD;
  for(const pk of pickups){
    if(pk.isl !== state.docked) continue;
    const d = Math.hypot(pk.x-c.x, pk.y-c.y);
    if(d < bestD){ bestD = d; best = pk; }
  }
  return best;
}
function refreshGatherers(){
  if(!state.docked || rally.active) return;
  for(const c of crew){
    if(!c.isCaptain && !c.aboard && !c.hidden && !c.carry && ['shore','wait'].includes(c.st)) newShoreTarget(c);
  }
}
function pickRes(o,worker){
  if(o.pirateBase) return null;
  let avail = Object.keys(o.res).filter(k => o.res[k] > 0 && prio[k] !== 'ban');
  if(!avail.length) return null;
  // 生存意识：食物/水不足时优先自救
  const mouths = Math.max(1, activeCrew());
  const need = ['food','water'].filter(k => state.res[k] < mouths*5 && avail.indexOf(k) >= 0);
  if(need.length){
    need.sort((a,b) => state.res[a] - state.res[b]);
    return need[0];
  }
  const top = avail.find(k => prio[k] === 'top');
  // 教程中只临时优先玩家点选的练习资源，不清除已经设置的目标。
  if(tutorial.active && top && top===tutorialGatherKey()) return top;
  const g = goalPick(avail,worker);
  if(g) return g;
  if(top) return top;
  avail.sort((a,b) => o.res[b] - o.res[a]);
  return Math.random() < 0.7 ? avail[0] : avail[ri(0, avail.length-1)];
}
function landRoute(o,e,tx,ty,workStep=0){
  if(o.fortScale) return fortLandRoute(o,e,tx,ty);
  if(o.shape && !workStep) return workLandRoute(o,e,{x:tx,y:ty});
  const S=workStep||14,key=(x,y)=>x+','+y,sx=Math.floor(e.x/S),sy=Math.floor(e.y/S);
  // 近岸工位的网格从角色脚下起算，最后一段在陆地上即可，不要求目标落在格点。
  const ox=workStep?e.x-sx*S:0,oy=workStep?e.y-sy*S:0;
  let gx=Math.floor(tx/S),gy=Math.floor(ty/S);
  if(!workStep && sx===gx&&sy===gy)return[{x:tx,y:ty}];
  const queue=[[sx,sy]],seen=new Set([key(sx,sy)]),prev=new Map(),dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let found=false;
  for(let qi=0;qi<queue.length&&qi<(workStep?30000:7000)&&!found;qi++){
    const [x,y]=queue[qi];
    if(workStep && Math.hypot(x*S+ox-tx,y*S+oy-ty)<=S*1.6 && workSegmentClear(o,x*S+ox,y*S+oy,tx,ty)){
      gx=x;gy=y;found=true;break;
    }
    for(const[dX,dY]of dirs){const nx=x+dX,ny=y+dY,k=key(nx,ny);if(seen.has(k))continue;
      const px=nx*S+ox,py=ny*S+oy;if(!insideIsland(o,px,py))continue;
      const clear=workStep ? workSegmentClear(o,x*S+ox,y*S+oy,px,py) : insideIsland(o,(x+nx)/2*S,(y+ny)/2*S);
      if(!clear)continue;
      seen.add(k);prev.set(k,key(x,y));queue.push([nx,ny]);if(!workStep&&nx===gx&&ny===gy){found=true;break}
    }
  }
  if(!found)return null;
  const cells=[],goalKey=key(gx,gy);let cur=goalKey;
  while(cur){const[x,y]=cur.split(',').map(Number);cells.push({x:x*S+ox,y:y*S+oy});cur=prev.get(cur)}
  cells.reverse();cells.shift();cells.push({x:tx,y:ty});return cells;
}
function workSegmentClear(o,x,y,tx,ty){
  const steps=Math.ceil(Math.hypot(tx-x,ty-y)/2);
  for(let i=1;i<=steps;i++){
    if(!insideIsland(o,x+(tx-x)*i/steps,y+(ty-y)*i/steps))return false;
  }
  return true;
}
function workLandRoute(o,start,end){
  if(workSegmentClear(o,start.x,start.y,end.x,end.y)) return [end];
  return landRoute(o,start,end.x,end.y,14) || landRoute(o,start,end.x,end.y,5);
}
function moveTo(c, tx, ty, sp, dt, land){
  const d=Math.hypot(tx-c.x,ty-c.y);if(d<1.5)return true;
  if(land){
    if(!insideIsland(land,c.x,c.y)&&!c.crossing){
      const p=crewLanding(land),dx=p.x-c.x,dy=p.y-c.y,ld=Math.hypot(dx,dy),s=sp*dt;
      if(ld>.01){const ls=Math.min(ld,s);c.x+=dx/ld*ls;c.y+=dy/ld*ls}
      return false;
    }
    if(land.shape) c.crossing=false;
    const replan=(c.st==='fight'||c.beastUnit)?16:.1;
    if(land.fortScale){
      // 目的地换格才重新规划。同格追逐更新精确落脚点，禁止失败后直线涉水。
      const {tx:x,ty:y}=fortCell(land,tx,ty);
      c.crossing=false;
      if(!c.route?.length || c.fortGoalX!==x || c.fortGoalY!==y){
        c.route=fortLandRoute(land,c,tx,ty);
        c.fortGoalX=x;c.fortGoalY=y;
        if(!c.route) return false;
      }else c.route[c.route.length-1]={x:tx,y:ty};
    }else if(!c.crossing && (!c.route || Math.hypot(c.routeTargetX-tx,c.routeTargetY-ty)>replan)){
      c.route=landRoute(land,c,tx,ty);
      if(!c.route && land.shape) return false;
      c.crossing=!c.route;c.routeTargetX=tx;c.routeTargetY=ty;
    }
    if(c.crossing){
      const dx=tx-c.x,dy=ty-c.y,dd=Math.hypot(dx,dy),ss=Math.min(dd,sp*dt);if(dd>.01){c.x+=dx/dd*ss;c.y+=dy/dd*ss}
      if(Math.hypot(tx-c.x,ty-c.y)<1.5){c.crossing=false;c.route=null}return false;
    }
    while(c.route.length&&Math.hypot(c.route[0].x-c.x,c.route[0].y-c.y)<1.5)c.route.shift();
    const goal=c.route[0]||{x:tx,y:ty},dx=goal.x-c.x,dy=goal.y-c.y,gd=Math.hypot(dx,dy),s=Math.min(d,sp*dt);
    if(gd>.01){const ss=Math.min(gd,s);moveOnLand(land,c,c.x+dx/gd*ss,c.y+dy/gd*ss)}
    return Math.hypot(tx-c.x,ty-c.y)<1.5;
  }
  const dx=tx-c.x,dy=ty-c.y,s=Math.min(d,sp*dt);c.x+=dx/d*s;c.y+=dy/d*s;
  return d-s<1.5;
}
function moveCrewHome(c,o,dt,speed){
  const landing=crewLanding(o);
  if(!c.reachedLanding){if(moveTo(c,landing.x,landing.y,speed,dt,o))c.reachedLanding=true;return false}
  if(o.shape) return true;
  return moveTo(c,boat.x,boat.y,speed,dt);
}
function finishCombat(c){
  workerDefense.delete(c);
  if(c && c.isCaptain){ c.target = null; c.pk = null; c.pick = null; c.carry = null; if(c.st !== 'fight') c.st = 'shore'; return; }
  c.target = null;
  if(c.carry){c.st='boat';c.reachedLanding=false;c.route=null;return}
  if(c.hp <= crewMaxHp(c)*0.62){ c.st = 'flee';c.reachedLanding=false; floatText(c.x,c.y-12,'战斗结束 · 回船疗伤','#8fd3ff'); }
  else { c.st = 'shore'; newShoreTarget(c); }
}
function raiderAlertTarget(o,c,threats){
  let best=null, distance=Infinity;
  for(const b of threats || o.beasts){
    if(b.hp<=0 || (threats ? !insideIsland(o,b.x,b.y) : !b.isRaider)) continue;
    if(threats && c.st==='fight' && c.target===b) return b;
    const d=Math.hypot(b.x-c.x,b.y-c.y);
    if(d<distance){distance=d;best=b}
  }
  return best;
}
function trackCrewMotion(c,x0,y0,dt){
  if(!['shore','toPickup','boat','flee'].includes(c.st)){c.stuckT=0;return}
  const moved=Math.hypot(c.x-x0,c.y-y0);c.stuckT=moved<.02?(c.stuckT||0)+dt:0;
  if(c.stuckT<8)return;
  c.stuckT=0;c.route=null;
  if(c.st==='shore')newShoreTarget(c);
  else if(c.st==='toPickup'){c.pk=null;c.st='shore';newShoreTarget(c)}
  else{c.crossing=true;c.reachedLanding=false}
}
function tryCoveredRetreat(c, b){
  let cover = null, best = Infinity;
  for(const other of crew){
    if(other === c || other.aboard || other.hp <= 0 || other.hidden) continue;
    if(other.st !== 'fight' || other.target !== b) continue;
    const d = Math.hypot(other.x-b.x,other.y-b.y);
    const reach=landCombatSlots.get(other)?.range || crewAtkRange(other);
    if(d <= Math.max(hasTech('tactics')?14:10,reach+(hasTech('tactics')?5:2)) && d < best){ best=d; cover=other; }
  }
  if(!cover) return false;
  c.st = 'flee'; c.target = null; c.coverBy = cover;c.reachedLanding=false;
  cover.st = 'fight'; cover.target = b; cover.atkT = Math.min(cover.atkT,0.25);
  b.target = cover; b.coverTarget = cover; b.coverVictim = c; b.coverT = 6;
  floatText(cover.x,cover.y-13,'🛡 掩护 ' + (c.idx+1) + '号','#8fd3ff');
  floatText(c.x,c.y-13,'换手撤退','#9fe08a');
  banner('🛡 ' + (cover.idx+1) + '号船员挡住敌人，掩护 ' + (c.idx+1) + '号回船疗伤');
  return true;
}
// 对坐、错圈排座。只在资源采空后生成，座位由现有陆地寻路抵达。
function campfireSeats(o){
  const seats=[],fire=o.firePos;
  const obstacles=[o.campPos,o.portSite,o.smithyPos,o.armoryPos,...o.buildSites,
    ...o.scenery.filter(q=>!q.node && q.role!=='camp')].filter(Boolean);
  for(let ring=0;seats.length<100 && ring<10;ring++){
    const r=33+ring*19,n=10+ring*6;
    for(let i=0;i<n;i++){
      const a=(Math.floor(i/2)+(ring%2)*.5)*2*Math.PI/n+(i%2)*Math.PI;
      const x=fire.x+r*Math.cos(a),y=fire.y+r*Math.sin(a);
      if(!o.shape.main[islandPixel(o,x,y)] ||
        obstacles.some(q=>Math.hypot(q.x-x,q.y-y)<(q.r||14)+5)) continue;
      seats.push({x,y,face:x>fire.x?-1:1});
    }
  }
  return seats;
}
function campfireRefill(o){
  if(!o.campSeats || !crew.some(c=>c.campSeat && o.campSeats.includes(c.campSeat))) return false;
  const stock=Object.values(o.res).reduce((sum,n)=>sum+n,0);
  return stock>0 && stock<=carryAmt();
}
function approachCampSeat(c,o,dt){
  const {x,y}=c.campSeat;
  if(moveTo(c,x,y,crewSpd(),dt,o)){
    c.x=x;c.y=y;return true;
  }
  return false;
}
function syncCampfire(o,threats){
  const refill=campfireRefill(o);
  const quiet=o.shape && !o.pirateBase && o.firePos && !rally.active &&
    (refill || !Object.values(o.res).some(v=>v>0)) && !threats.length &&
    !o.beasts.some(b=>b.hp>0 && (b.aggro || b.provokeT>0)) && !(o.boss?.hp>0) &&
    !crew.some(c=>c.st==='fight') && !o.garrisonCrew?.some(g=>g.st==='fight');
  const waiting=[],taken=new Set();
  for(const c of crew){
    const idle=quiet && !c.isCaptain && (c.st==='wait' || c.st==='rest') && !c.caveRest && !c.aboard && !c.hidden && !(c.delay>0) &&
      !c.battleWound && c.hp>0 && c.casualty!=='wounded' && !c.carry && !c.target && !c.buildJob &&
      !c.repair && !c.assignment && !c.post && !c.patrol && !nearestPickup(c,220);
    if(c.campSeat && (!idle || !o.campSeats?.includes(c.campSeat))){
      c.campSeat=null;c.campAge=0;c.ukulele=false;
      if(c.st==='wait'){c.route=null;c.t=0}
    }
    if(idle){
      waiting.push(c);
      if(c.campSeat) taken.add(c.campSeat);
    }
  }
  if(!waiting.length) return;
  // 返船交货也占名额，途中再生的资源等下一趟。夜间缺木时留在原座。
  const available=waiting.filter(c=>c.st==='wait');
  if(refill && available.length && canWorkAshore() &&
     !crew.some(c=>!c.isCaptain && !c.aboard && !c.hidden && !c.battleWound && !c.buildJob &&
       ((c.st==='boat' && c.carry) || (c.pick && (c.st==='shore' || c.st==='gather'))))){
    const worker=available.find(c=>!c.ukulele) || available[0];
    newShoreTarget(worker,true);
    if(worker.st!=='wait'){
      waiting.splice(waiting.indexOf(worker),1);
      taken.delete(worker.campSeat);
      worker.campSeat=null;worker.campAge=0;worker.ukulele=false;
    }
  }
  const seats=o.campSeats??=campfireSeats(o);
  let next=0,players=waiting.length>=6?2:1;
  for(const c of waiting){
    if(!c.campSeat){
      while(taken.has(seats[next])) next++;
      c.campSeat=seats[next++];c.campAge=0;
    }
    c.ukulele=c.st==='wait' && !!c.campSeat && players-->0;
  }
}
// 临时记住被自卫打断的警报，不改变其他船员的协助与掩护目标。
const interruptedRaid=new WeakMap();
// 仅挨咬中断劳作的船员在野兽转移目标后收手，保留其它来源的战斗与掩护。
const workerDefense=new WeakMap();
function crewRaidResponse(o,c,threats){
  const saved=interruptedRaid.get(c);
  const alert=saved&&threats.includes(saved.alert)&&saved.alert.hp>0&&insideIsland(o,saved.alert.x,saved.alert.y)
    ?saved.alert:raiderAlertTarget(o,c,threats);
  const weapon=crewWeapon(c);
  let attacker=null,nearest=Infinity;
  for(const b of o.beasts){
    if(!b.aggro||b.target!==c||b.isRaider||b.isCampPirate||b.isBoss||b.hp<=0)continue;
    const d=Math.hypot(c.x-b.x,c.y-b.y);
    const reach=isRangedWeapon(weapon)?weapon.range:combatRadius(c)+combatRadius(b)+5;
    if(d<=reach+24&&d<nearest){attacker=b;nearest=d}
  }
  if(attacker)interruptedRaid.set(c,{alert,attacker});
  else interruptedRaid.delete(c);
  return attacker||alert;
}
function recoverInjury(c,dt){
  const ready=Math.min(crewMaxHp(c),10);
  if(c.hp>=ready || !hungry())c.t=Math.max(0,c.t-dt);
  if(c.t<=0){
    c.hp+=payForHealing(ready-c.hp);
    if(c.hp>=ready){c.st='rest';c.t=2}
  }
}
function recoverAboard(c,dt){
  if(c.st==='injured')recoverInjury(c,dt);
  else c.t=Math.max(0,(c.t||0)-healRestingCrew(c,dt,2));
}
function updateCrew(dt){
  if(!state.docked){
    for(const id in state.pendingRest){
      if(state.battleWounds[id])continue;
      const c=state.pendingRest[id];
      c.idx=+id;
      recoverAboard(c,dt);
      if(c.hp>=crewMaxHp(c))delete state.pendingRest[id];
    }
  }
  updateBattleWounds(dt);
  updateCaptainRest(dt);
  if(!state.docked) return;
  const o = state.docked;
  const threats=o.beasts.filter(b=>b.hp>0 && (b.isRaider || (b.isCampPirate && (b.aggro || b.provokeT>0))));
  syncCampfire(o,threats);
  for(const c of crew){
    if(c.rallyBoarded || c.aboard){
      c.x=boat.x;c.y=boat.y;
      if(c.isCaptain)c.st='aboard';
      else if(!c.battleWound){
        const rest=c.rallyRest || c;
        rest.idx=c.idx;rest.hp=c.hp;
        recoverAboard(rest,dt);
        c.hp=rest.hp;
      }
      continue;
    }
    if(c.battleWound)continue;
    if(c.caveRest && c.st==='rest'){
      c.t-=dt;
      if(c.t>0)continue;
      c.caveRest=false;
      c.st=c.carry?'boat':'shore';
      if(!c.isCaptain && !c.carry)newShoreTarget(c);
      continue;
    }
    if(c.isCaptain){
      if(rally.active || c.st === 'rally') continue; // E 集结：由 updateRally 统一跑回船上
      updateCaptainAshore(c, o, dt);
      continue;
    }
    if(c.st === 'rally') continue;
    if(c.buildJob && c.hp>0 && !['fight','down','injured','explore'].includes(c.st) && !threats.length) continue;
    if(c.delay > 0){ c.delay -= dt; continue; }
    const x0=c.x,y0=c.y;
    const canRespond=c.hp>0&&!c.hidden&&!['explore','down','injured','flee'].includes(c.st)&&(c.st!=='rest'||c.hp>=crewMaxHp(c)*.62);
    const interrupted=interruptedRaid.get(c);
    if(interrupted&&(!canRespond||c.target!==interrupted.attacker||!threats.length)){
      interruptedRaid.delete(c);
      if(canRespond&&c.st==='fight'&&c.target===interrupted.attacker&&
        (!c.target.aggro||c.target.target!==c||c.target.hp<=0))finishCombat(c);
    }
    if(canRespond && threats.some(b=>b.hp>0)){
      workerDefense.delete(c);
      const target=crewRaidResponse(o,c,threats);
      if(c.st!=='fight'||c.target!==target){
        c.target=target; c.st='fight'; c.route=null; c.crossing=false;
        c.pk=null; c.pick=null; c.atkT=Math.min(c.atkT||0,.25);
      }
      if(!target) continue; // 海盗尚未上岸，保持警戒，不向水面寻路。
    }else if(o.boss?.hp>0 && o.boss.aggro && c.hp > 0 && !c.hidden && !c.carry &&
       (c.st === 'shore' || c.st === 'gather' || c.st === 'wait' || c.st === 'toPickup')){
      // 只主动支援岛主战。普通野兽由巡逻处理，实际挨咬时才还手。
      const b=o.boss;
      if(Math.hypot(b.x-c.x,b.y-c.y)<(b.isFinal?220:150)){
        c.target=b;c.st='fight';c.atkT=0;
      }
    }
    if(!canWorkAshore() && ['shore','gather','toPickup'].includes(c.st)){
      newShoreTarget(c);
    } else if(o.pirateBase && !c.hidden && c.hp>0 && (c.st==='shore' || c.st==='gather')){
      searchFortTreasure(o,c,dt);
    } else if(c.st === 'shore'){
      if(moveTo(c, c.tx, c.ty, crewSpd(), dt, o)){
        if(!c.pick||o.res[c.pick]<=0){newShoreTarget(c);continue}
        c.st = 'gather'; c.t = gatherTime();
      }
    } else if(c.st === 'gather'){
      c.t -= dt;
      if(c.t <= 0){
        const take = Math.min(carryAmt(), o.res[c.pick] || 0);
        if(take > 0){
          o.res[c.pick] -= take;
          c.carry = {k: c.pick, n: take};
          c.st = 'boat';c.reachedLanding=false;
          SFX.gather(c.pick);
        } else newShoreTarget(c);
      }
    } else if(c.st === 'toPickup'){
      if(!c.pk || pickups.indexOf(c.pk) < 0){ c.st = 'shore'; newShoreTarget(c); }
      else if(moveTo(c, c.pk.x, c.pk.y, crewSpd()*1.1, dt, o)){
        collectPickup(c.pk);
        c.pk = null;
        c.st = 'shore'; newShoreTarget(c);
      }
    } else if(c.st === 'boat'){
      if(moveCrewHome(c,o,dt,crewSpd())){
        deliverGathered(c);
        c.st = 'shore'; newShoreTarget(c);
      }
    } else if(c.st === 'wait'){
      if(c.campSeat){
        if(approachCampSeat(c,o,dt))c.campAge+=healRestingCrew(c,dt,2);
        continue;
      }
      c.t -= dt;
      if(c.t <= 0){ c.st = 'shore'; newShoreTarget(c); }
    } else if(c.st === 'fight'){
      const b = c.target;
      if(!b || b.hp <= 0 || ((b.isCampPirate || b.isRaider) && !threats.includes(b)) ||
         (workerDefense.get(c)===b && (!b.aggro || b.target!==c))){ finishCombat(c); }
      else if(c.hp <= crewMaxHp(c)*0.45 && tryCoveredRetreat(c,b)){ /* 仅实际接手同敌人时允许撤退 */ }
      else {
        const w = crewWeapon(c);
        const range = w ? w.range : 6;
        const cd = w ? w.cd : 0.8;
        const d = Math.hypot(b.x-c.x, b.y-c.y);
        const engage=isRangedWeapon(w)?range:combatRadius(c)+combatRadius(b)+5;
        if(d > engage + 24 && !b.isRaider && !b.isCampPirate){ finishCombat(c); }
        else {
          const reach=approachLandTarget(o,c,b,crewSpd(),dt,isRangedWeapon(w)?range:0);
          c.atkT -= dt;
          if(c.atkT <= 0 && d <= reach + 1){
            c.atkT = cd;
            crewHitEnemy(b,crewAtk(c),w,c);
            if(w && w.type === 'musket'){
              traces.push({x1:(c._visX ?? c.x), y1:(c._visY ?? c.y)-3, x2:b.x, y2:b.y-3, life:0.12, color:RARITIES[w.rarity].color});
              markMusketShot(c,traces.at(-1),b.x-c.x,b.y-c.y);
            }
            if(w?.type!=='watergun'){
              flashes.push({x: b.x, y: b.y, r: 3, life: 0.2, color: '255,220,120'});
              SFX.play('hit');
            }
            if(b.hp <= 0) beastDeath(o, b);
          }
        }
      }
    } else if(c.st === 'flee'){
      if(moveCrewHome(c,o,dt,crewSpd()*1.8)){ c.st = 'rest'; c.t = 2; c.coverBy = null; }
    } else if(c.st === 'down'){
      if(moveCrewHome(c,o,dt,18)){ c.st = 'injured'; c.t = 15; }
    } else if(c.st === 'injured'){
      recoverInjury(c,dt);
    } else if(c.st === 'rest'){
      const elapsed=healRestingCrew(c,dt,2);
      if(c.campSeat && approachCampSeat(c,o,dt))c.campAge+=elapsed;
      c.t-=elapsed;
      if(c.t <= 0 && c.hp >= crewMaxHp(c)*(c.campSeat?1:.62)){ c.st = 'shore'; newShoreTarget(c); } // 回到六成血再出工
    }
    trackCrewMotion(c,x0,y0,dt);
  }
}

