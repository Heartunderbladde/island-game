const PIRATE_KINDS = [
  {id: 'sloop',   name: '海盗快艇', hp: 8,  dmg: 3, speed: 25, fireCD: 3.0, size: 1.0,  tier: 0},
  {id: 'brig',    name: '海盗战船', hp: 16, dmg: 4, speed: 20, fireCD: 2.7, size: 1.35, tier: 1},
  {id: 'galleon', name: '海盗旗舰', hp: 30, dmg: 6, speed: 15, fireCD: 2.3, size: 1.85, tier: 2}
];
function pickPirateKind(){
  const r = Math.random(), g = threatGrowth();
  const galleon = 0.25*g, brig = 0.30+0.25*g;
  if(r < galleon) return PIRATE_KINDS[2];
  if(r < galleon+brig) return PIRATE_KINDS[1];
  return PIRATE_KINDS[0];
}
function sinkPirate(p){
  if(window.__dbgLog) window.__dbgLog('sink ' + (p.kind ? p.kind.id : '?'));
  const i = pirates.indexOf(p);
  if(i >= 0) pirates.splice(i, 1);
  const k = p.kind || PIRATE_KINDS[0];
  spawnCrate(p.x, p.y, k.tier);
  if(p.flagship){
    spawnCrate(p.x + 12, p.y + 4, 2, true);
    floatText(p.x, p.y - 14, '旗舰掉落高级宝箱！', '#ffd94a');
    if(p.event){
      const rid = addRelic();
      if(rid) floatText(p.x, p.y - 20, relicGainText(rid), '#d8b4fe');
      else state.res.wood += 20;
    }
  }
  floatText(p.x, p.y - 8, '击沉' + k.name + '！', '#ffd94a');
  SFX.play('goal');
}
function spawnPirate(center){
  center = center || boat;
  const k = pickPirateKind();
  const ps = pirateGrowthStats(k);
  const a = rnd(0, Math.PI*2);
  const d = rnd(300, 420);
  const x = Math.max(40, Math.min(WORLD_W-40, center.x + Math.cos(a)*d));
  const y = Math.max(40, Math.min(WORLD_H-40, center.y + Math.sin(a)*d));
  pirates.push({x, y, hp: ps.hp, maxHp: ps.hp, angle: 0, fireT: rnd(1.2, 2.6),
    seed: Math.random()*10, isPirate: true, kind: k, size: ps.size, dmg: ps.dmg,
    speed: ps.speed, growth: ps.g, armor: ps.armor, maxArmor: ps.armor, armorRegenT: 0, target: null, targetIsBoat: false,
    life: 70, retreat: false}); // 追不上就会放弃
  const where = center === boat ? '附近' : center.island ? '驻守岛「'+center.name+'」附近' : '货船「' + center.name + '」附近';
  banner('☠ 发现' + k.name + '（' + where + '）！用船炮（空格/左键）迎战');
  SFX.play('pirate');
}
function pirateTargetValid(t){
  if(!t) return false;
  if(t === boat) return !state.docked;
  return ships.indexOf(t) >= 0 && t.hp > 0;
}
function pickPirateTarget(p){
  let best = null, bd = 1e9, isBoat = false;
  if(!state.docked){
    const d = Math.hypot(boat.x-p.x, boat.y-p.y);
    if(d < bd){ bd = d; best = boat; isBoat = true; }
  }
  for(const s of ships){
    if(s.hp <= 0) continue;
    const d = Math.hypot(s.x-p.x, s.y-p.y);
    if(d < bd){ bd = d; best = s; isBoat = false; }
  }
  p.target = best; p.targetIsBoat = isBoat;
  return best;
}
function deployRaiders(p, o){
  if(p.raided || (state.docked !== o && p.raidIsland !== o)) return;
  p.raided = true;
  const count = p.kind.id === 'galleon' ? 4 : p.kind.id === 'brig' ? 3 : 2;
  const g = p.growth === undefined ? threatGrowth() : p.growth;
  const baseHp = p.kind.id === 'galleon' ? 18 : p.kind.id === 'brig' ? 14 : 10;
  const hp = Math.round(baseHp*(0.55+2.05*g));
  const dmg = (p.kind.id === 'sloop' ? 3 : 4)*(0.55+1.05*g);
  const landing = islandShorePoint(o, p.x, p.y, -8);
  for(let i=0;i<count;i++){
    let x = landing.x + rnd(-8,8), y = landing.y + rnd(-8,8);
    if(!insideIsland(o,x,y)){ const q = sampleOn(o,10); x=q.x; y=q.y; }
    o.beasts.push({x,y,tx:landing.x,ty:landing.y,hp,maxHp:hp,wt:0,cool:0,atkT:rnd(0.2,0.8),
      respawnT:999999,aggro:true,flip:1,seed:Math.random()*10,isRaider:true,home:p,growth:g,
      demolisher:i%2===0,buildingTarget:null,
      raiderDmg:dmg,buildDmg:7+2*p.kind.tier+3*g,raiderArmor:2+Math.round(5*g),raidSpeed:(24+p.kind.tier*2)*(1+0.15*g)});
  }
  p.retreat = true;
  p.target = null;
  banner('☠ ' + count + ' 名海盗在「' + o.name + '」登岛！部分海盗正在拆建筑，采集队准备迎战');
  SFX.play('pirate');
}
function updateShoreRaid(p, dt){
  const o = state.docked;
  if(!o || p.raided) return;
  const sp = islandShorePoint(o, p.x, p.y, 18);
  const dx = sp.x-p.x, dy = sp.y-p.y, d = Math.hypot(dx,dy);
  p.raidApproachT=(p.raidApproachT||0)+dt;
  if(p.raidApproachT>18){if(d<200)deployRaiders(p,o);else{p.retreat=true;setPirateEscape(p)}return;}
  if(d > 28){
    const step = Math.min(d, Math.max(10,p.speed*0.65)*dt);
    p.x += dx/d*step; p.y += dy/d*step;
    p.angle = Math.atan2(dy,dx);
  } else deployRaiders(p,o);
}
function pirateSupportFire(p,dt){
  const cands=ships.filter(s=>s.hp>0).concat([boat]);let best=null,bd=Infinity;
  for(const t of cands){const d=Math.hypot(t.x-p.x,t.y-p.y);if(d<bd){bd=d;best=t}}
  p.target=best;p.targetIsBoat=best===boat;p.fireT-=dt;
  if(best&&bd<175&&p.fireT<=0){p.fireT=p.kind.fireCD+rnd(-0.2,0.3);pballs.push({x:p.x,y:p.y,tx:best.x,ty:best.y,target:best,targetIsBoat:best===boat,dmg:p.dmg})}
  if(best===boat&&!state.docked&&!p.retreat)pirateSkills(p,best,dt);
}
function setPirateEscape(p){
  let o=p.raidIsland||(state.docked&&Math.hypot(p.x-state.docked.x,p.y-state.docked.y)<300?state.docked:null);
  let a=o?Math.atan2(p.y-o.y,p.x-o.x):Math.atan2(p.y-boat.y,p.x-boat.x);
  if(!Number.isFinite(a))a=0;p.escape={dx:Math.cos(a),dy:Math.sin(a)};p.retreatT=0;
}
function updateGarrisonRaid(p,dt){
  const o=p.raidIsland;if(!o||p.raided)return;
  const sp=islandShorePoint(o,p.x,p.y,18),dx=sp.x-p.x,dy=sp.y-p.y,d=Math.hypot(dx,dy);
  p.raidApproachT=(p.raidApproachT||0)+dt;
  if(p.raidApproachT>18){if(d<200)deployRaiders(p,o);else{p.retreat=true;setPirateEscape(p)}return;}
  if(d>28){const step=Math.min(d,Math.max(10,p.speed*.65)*dt);p.x+=dx/d*step;p.y+=dy/d*step;p.angle=Math.atan2(dy,dx)}
  else deployRaiders(p,o);
}
function pirateSpawnBlocked(){
  return piratePeaceActive() || pirates.some(p => p.event);
}
