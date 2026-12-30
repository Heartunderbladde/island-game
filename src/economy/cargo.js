// ================= 货船航线 =================
function buildShip(o){
  if(!o.dock || ships.length >= totalDocks() || !canAfford(SHIP_COST)) return;
  if(activeCrew() < 2){ banner('🚢 需要至少 2 名空闲船员：1 名随货船出海，1 名留在主船'); return; }
  if(!availableFighters().some(f=>f.idx>0)){banner('🚢 船员仍在战伤恢复中');return}
  pay(SHIP_COST);
  const sp = islandShorePoint(o, boat.x, boat.y, 20);
  const hp = shipMaxHp();
  const nm = SHIP_NAMES[ships.length % SHIP_NAMES.length];
  ships.push({x: sp.x, y: sp.y,
    angle: Math.atan2(sp.y-sp.cy, sp.x-sp.cx), home:o, a: o, b: null, res1: null, res2: null, cargo: {},
    leg: 'toB', state: 'idle', waitT: 0, seed: Math.random()*10,
    name: nm, crew: 1, hp: hp, maxHp: hp, leak: false, fireT: rnd(0.5, 1.5),
    repairT: 0, alertT: 0});
  if(state.docked) syncMainCrewRoster();
  SFX.play('build');
  buildBurst(sp.x, sp.y);
  banner('⚓ 货船「' + nm + '」下水：配备船炮与 1 名船员，可自动迎击海盗和海怪');
  save(); updateDockPanel(); updateHUD();
}
// home 是撤航后返回的船坞，a 是取货岛，b 是卸货岛。送给船长时 b 为空。
const CARGO_LIMIT=100;
// 沿用追船所需的速度余量，所有航段一致，不继承主船临时状态。
function cargoCruiseSpeed(){return Math.max(90,shipCruiseSpeed()*1.35)}
function setRoute(s,bi,res1,res2,ai){
  if(!s || s.state!=='idle' || !ships.includes(s) || !totalDocks()) return false;
  const a=ai===undefined?s.a:islands[ai], captain=bi==='captain', b=captain?null:islands[bi];
  if(!a || (!captain && (!b || a===b))){banner('请选择不同的取货岛和送达岛');return false}
  if(!Object.hasOwn(RES_CN,res1) && !(captain && res1==='all')) return false;
  if(captain || res2==='none') res2=null;
  if(res2 && (!Object.hasOwn(RES_CN,res2) || res2===res1)){banner('返程请选另一种物资或空载');return false}
  a.known=true;
  if(b)b.known=true;
  s.home=s.home||s.a;
  Object.assign(s,{a,b,captain,res1,res2,leg:'toA',state:'sail',waitT:0,voyage:null});
  save();refreshCargoPanels();
  return true;
}
function clearRoute(s){
  if(!s || s.state!=='sail') return;
  // 带货返港，抵达前物资仍在海上。
  s.state='return';s.waitT=0;s.voyage=null;
  save();refreshCargoPanels();
}
function loadCargo(s,o,res){
  if(!res || o===state.docked) return 0;
  const keys=res==='all'?Object.keys(RES_CN):[res];
  if(keys.reduce((n,k)=>n+Math.max(0,Math.floor(o.stock[k]||0)),0)<CARGO_LIMIT)return 0;
  let loaded=0;
  // 混装轮流取货，避免大宗木材挤掉食物和水。
  while(loaded<CARGO_LIMIT){
    const before=loaded;
    for(const k of keys){
      if(!(o.stock[k]>=1)) continue;
      o.stock[k]--;s.cargo[k]=(s.cargo[k]||0)+1;
      if(++loaded===CARGO_LIMIT) break;
    }
    if(before===loaded) break;
  }
  return loaded;
}
function unloadCargo(s,o){
  const parts=[];
  for(const k in RES_CN){
    const n=s.cargo[k];
    if(!(n>0)) continue;
    if(o) creditIsland(o,k,n);
    else gainRes(k,n);
    parts.push(RES_CN[k]+'+'+n);
  }
  s.cargo={};
  if(parts.length && (!o || state.docked===o)){
    toast('⛵ '+s.name+'交货 · '+parts.join(' '));
    floatText(s.x,s.y-32,'交接完成','#9fe08a');
    updateHUD();
  }
}
function cargoArrival(s,port){
  if(port)port.known=true;
  const outbound=s.leg==='toB', returning=s.state==='return';
  unloadCargo(s,port);
  s.voyage=null;
  s.waitT=1.5;
  if(returning){
    Object.assign(s,{a:s.home,b:null,captain:false,state:'idle',res1:null,res2:null,leg:'toA'});
  }else if(outbound){
    // 指定返程货时留在 B 等满一批，空返或送船长无需等货。
    if(s.captain || !s.res2 || loadCargo(s,port,s.res2))s.leg='toA';
  }else{
    if(loadCargo(s,port,s.res1))s.leg='toB';
  }
}
// 沿用自动航行的远洋航点。在港湾等粗网格切过岸线的地方，补上局部水道。
function cargoChannel(from,to){
  const queue=[from],seen=new Set(['0,0']),step=32;
  for(let i=0;i<queue.length && i<4500;i++){
    const p=queue[i];
    if(lineBoatClear(p.x,p.y,to.x,to.y,8)){
      const points=[to];
      for(let q=p;q!==from;q=q.prev) points.push({x:q.x,y:q.y});
      return points.reverse();
    }
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const gx=(p.gx||0)+dx,gy=(p.gy||0)+dy,key=gx+','+gy;
      if(seen.has(key))continue;
      const x=from.x+gx*step,y=from.y+gy*step;
      if(!lineBoatClear(p.x,p.y,x,y,8))continue;
      seen.add(key);queue.push({x,y,gx,gy,prev:p});
    }
  }
  return null;
}
function cargoJourney(s,target){
  const port=target===boat ? {x:Math.max(16,Math.min(WORLD_W-16,boat.x)),y:Math.max(16,Math.min(WORLD_H-16,boat.y))} :
    islandShorePoint(target,s.x,s.y,20);
  const path=[];
  const raw=lineBoatClear(s.x,s.y,port.x,port.y,10)?[port]:computeNavWaypoints(s.x,s.y,port.x,port.y);
  if(raw.at(-1).x!==port.x || raw.at(-1).y!==port.y) raw.push(port);
  let prev=s;
  for(const q of raw){
    if(lineBoatClear(prev.x,prev.y,q.x,q.y,10)) path.push(q);
    else{
      const channel=cargoChannel(prev,q);
      if(!channel) return null;
      path.push(...channel);
    }
    prev=q;
  }
  return {target,port,path};
}
function updateCargoRoute(s,dt){
  if(s.state==='idle' || !s.crew) return;
  if(s.waitT>0){
    const wait=Math.min(s.waitT,dt);
    s.waitT-=wait;dt-=wait;
    if(dt<=0)return;
  }
  const delivery=s.state==='sail' && s.leg==='toB' && s.captain;
  const target=s.state==='return'?s.home:s.leg==='toA'?s.a:delivery?(state.docked||boat):s.b;
  if(!target) return;
  const atSea=target===boat;
  const range=Math.hypot(s.x-target.x,s.y-target.y);
  if(atSea && range<=28 && !islands.some(o=>insideIsland(o,(s.x+boat.x)/2,(s.y+boat.y)/2))){
    cargoArrival(s,null);return;
  }
  // 移动目标分段重算；进入视野后提高跟踪频率，不让小船驶向旧坐标。
  const v=s.voyage;
  if(!v || v.target!==target || (atSea &&
    Math.hypot(boat.x-v.port.x,boat.y-v.port.y)>Math.min(300,Math.max(10,range*.12)))){
    s.voyage=cargoJourney(s,target);
  }
  if(!s.voyage){s.waitT=1;return}
  const {path}=s.voyage,speed=cargoCruiseSpeed();
  // 跨航点继续使用本帧剩余时间，转弯时按新航向取风速。
  while(path.length && dt>0){
    const p=path[0],dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy);
    if(d>0){
      const velocity=speed*windSpeedMul(dx,dy),step=Math.min(d,velocity*dt);
      s.angle=Math.atan2(dy,dx);
      s.x+=dx/d*step;s.y+=dy/d*step;
      collideIslands(s,8);
      if(step<d)return;
      dt-=step/velocity;
    }
    path.shift();
    if(!path.length){
      if(atSea) s.voyage=null;
      else cargoArrival(s,target);
    }
  }
}
const shipballs = [];
function nearestShipTarget(s){
  let best = null, bd = 165;
  for(const p of pirates){
    if(p.hp <= 0) continue;
    const d = Math.hypot(p.x-s.x, p.y-s.y);
    if(d < bd){ bd = d; best = p; }
  }
  if(seaMonsterTargetable(monster)){
    const d = Math.hypot(monster.x-s.x, monster.y-s.y);
    if(d < bd){ best = monster; }
  }
  return best;
}
function fireShipShell(s, t){
  if(t.submergeT) return;
  s.fireT = 1.8;
  const a = Math.atan2(t.y-s.y, t.x-s.x);
  shipballs.push({x: s.x + Math.cos(a)*8, y: s.y + Math.sin(a)*8,
    target: t, dmg: shipCannonDmg(), life: 2.4});
  flashes.push({x: s.x + Math.cos(a)*8, y: s.y + Math.sin(a)*8, r:3, life:0.18,
    color:'255,220,120'});
  SFX.play('cannon');
}
function updateShipBalls(dt){
  for(let i=shipballs.length-1; i>=0; i--){
    const b = shipballs[i], t = b.target;
    if(!t || t.hp <= 0 || (t.isPirate && pirates.indexOf(t) < 0) || (t.isMonster && (monster !== t || t.submergeT))){
      shipballs.splice(i, 1); continue;
    }
    const dx = t.x-b.x, dy = t.y-b.y, d = Math.hypot(dx, dy);
    if(d < 9){
      const dealt = t.isMonster ? monsterHitDamage(t, b.dmg, true) : b.dmg;
      t.hp -= dealt;
      flashes.push({x:t.x, y:t.y, r: t.isPirate ? 5 : 7, life:0.22, color:'255,180,80'});
      floatText(t.x, t.y-10, '重炮', '#ffd94a');
      SFX.play('hit');
      if(t.hp <= 0){
        if(t.isPirate) sinkPirate(t);
        else if(t.isMonster && monster === t) killMonster();
      }
      shipballs.splice(i, 1); continue;
    }
    b.life -= dt;
    if(b.life <= 0){ shipballs.splice(i, 1); continue; }
    const st = Math.min(d, 150*dt);
    b.x += dx/d*st; b.y += dy/d*st;
  }
}
function damageShip(s, dmg, source){
  if(!s || s.hp <= 0 || ships.indexOf(s) < 0) return;
  s.hp -= dmg;
  flashes.push({x:s.x, y:s.y, r:5, life:0.25, color:'255,90,80'});
  if(!s.leak && Math.random() < 0.35){
    s.leak = true;
    if((s.alertT || 0) <= 0){ banner('⚠ 货船「' + s.name + '」船体漏水了！'); s.alertT = 12; }
    SFX.play('leak');
  }
  if((s.alertT || 0) <= 0 && source){
    banner('☠ ' + source + '正在攻击货船「' + s.name + '」！');
    s.alertT = 12;
  }
  if(s.hp <= 0) sinkShip(s, source || '海难');
}
function sinkShip(s, source){
  const i = ships.indexOf(s);
  if(i < 0) return;
  ships.splice(i, 1);
  const cargoTotal = Object.keys(s.cargo).reduce((n,k) => n + (s.cargo[k] || 0), 0);
  const lostCrew = s.crew || 0;
  state.stats.shipsLost = (state.stats.shipsLost || 0) + 1;
  if(lostCrew > 0){
    crewDied(lostCrew);
    state.stats.crewLost = (state.stats.crewLost || 0) + lostCrew;
  }
  banner('💥 货船「' + s.name + '」在海上失事！' + (source ? source + '击沉了它；' : '') +
    '船上 ' + lostCrew + ' 名船员和 ' + cargoTotal + ' 件物资全部损失');
  SFX.play('breach');
  if(state.docked) syncMainCrewRoster();
  save();
  if(state.docked) updateDockPanel();
  updateHUD();
}
function updateShips(dt){
  for(const s of ships){
    s.alertT = Math.max(0, (s.alertT || 0) - dt);
    s.repairT = (s.repairT || 0) - dt;
    s.fireT = (s.fireT || 0) - dt;
    if(s.leak) s.hp -= dt*0.45;
    if(s.hp <= 0){ sinkShip(s, '船体漏水'); continue; }
    if(s.hp > s.maxHp) s.hp = s.maxHp;
    // 船上有木材时自动修船；漏水优先消耗 5 木材堵漏
    if(s.repairT <= 0){
      if(s.leak && (s.cargo.wood || 0) >= 5){
        s.cargo.wood -= 5; s.leak = false;
        s.hp = Math.min(s.maxHp, s.hp + 12); s.repairT = 3;
        floatText(s.x, s.y-12, '🪵 自修漏水 +12', '#6fce62');
      } else if(!s.leak && s.hp <= s.maxHp - 2 && (s.cargo.wood || 0) > 0){
        s.cargo.wood--; s.hp = Math.min(s.maxHp, s.hp + 4); s.repairT = 4;
        floatText(s.x, s.y-12, '🪵 自修 +4', '#6fce62');
      }
    }
    if(s.fireT <= 0 && s.crew > 0){
      const tgt = nearestShipTarget(s);
      if(tgt) fireShipShell(s, tgt);
    }
    updateCargoRoute(s,dt);
  }
}
