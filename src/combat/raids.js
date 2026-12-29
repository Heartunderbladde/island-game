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
  if(i >= 0){
    pirates.splice(i, 1);
    journalDay().sunk++;
  }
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
  journalDay().incoming++;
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
function pirateRaidWater(o,x,y){
  if(o.shape) return maskOpenSea(o,x,y) && !maskContact(o,x,y,8);
  const dx=x-o.x,dy=y-o.y,c=coastAt(o,Math.atan2(dy,dx));
  return !insideIsland(o,x,y) && (c.rIn>=c.rOut || Math.hypot(dx,dy)>=c.rOut+8-1e-6);
}
function pirateRaidLand(o,x,y){
  return o.shape ? !!o.shape.main[islandPixel(o,x,y)] : insideIsland(o,x,y);
}
function findPirateLanding(p,o){
  if(!pirateRaidWater(o,p.x,p.y)) return null;
  // 只在选岸时查直达水路，跳过被岬角、卫星礁或要塞外墙挡住的泊位。
  function reachable(q){
    const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);
    for(let r=4;r<d && r<2*o.R+32;r+=4){
      if(!pirateRaidWater(o,q.x+dx*r/d,q.y+dy*r/d)) return false;
    }
    return true;
  }
  if(o.shape) return maskCoastBerth(o,p.x,p.y,Infinity,8,reachable);
  // 旧岛和要塞沿同一条外岸法线取水陆两点。要塞陆地以实际格网为准。
  const sites=[];
  for(let i=0;i<COAST_K;i++){
    const a=i*Math.PI*2/COAST_K,dir={x:Math.cos(a),y:Math.sin(a)};
    const {rOut,rIn}=coastAt(o,a);
    if(rOut-rIn<8) continue;
    const point=r=>({x:o.x+dir.x*r,y:o.y+dir.y*r});
    const q=point(rOut+12),landing=point(rOut-Math.min(8,(rOut-rIn)/2));
    if(!pirateRaidWater(o,q.x,q.y) || !pirateRaidLand(o,landing.x,landing.y)) continue;
    sites.push({...q,landing,dir,dist:Math.hypot(q.x-p.x,q.y-p.y)});
  }
  return sites.sort((a,b)=>a.dist-b.dist).find(reachable);
}
function deployRaiders(p, o){
  if(p.raided || (state.docked !== o && p.raidIsland !== o)) return;
  p.raided = true;
  const count = p.kind.id === 'galleon' ? 4 : p.kind.id === 'brig' ? 3 : 2;
  const g = p.growth === undefined ? threatGrowth() : p.growth;
  const baseHp = p.kind.id === 'galleon' ? 18 : p.kind.id === 'brig' ? 14 : 10;
  const hp = Math.round(baseHp*(0.55+2.05*g));
  const dmg = (p.kind.id === 'sloop' ? 3 : 4)*(0.55+1.05*g);
  const {landing} = p.raidLanding;
  for(let i=0;i<count;i++){
    let x = landing.x + rnd(-8,8), y = landing.y + rnd(-8,8);
    if(!pirateRaidLand(o,x,y)){ x=landing.x; y=landing.y; }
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
  const o = p.raidIsland || state.docked;
  if(!o || p.raided) return;
  const speed=Math.max(10,p.speed*.65);
  let sp=p.raidLanding;
  if(!sp || sp.island!==o || !pirateRaidWater(o,sp.x,sp.y) || !pirateRaidLand(o,sp.landing.x,sp.landing.y)){
    // 出生点可能与放大后的岛体重叠，先按船体碰撞校正，再从实际位置选岸。
    collideIslands(p,8);
    sp=findPirateLanding(p,o);
    if(!sp){p.retreat=true;setPirateEscape(p);return}
    p.raidLanding=sp;
    sp.island=o;
    p.raidApproachT=0;
    // 18 秒留给受阻时间，正常航程按船速另计，最长不超过一次追逐。
    sp.timeout=Math.min(70,sp.dist/speed+18);
  }
  const dx = sp.x-p.x, dy = sp.y-p.y, d = Math.hypot(dx,dy);
  if(d<=12){deployRaiders(p,o);return}
  p.raidApproachT+=dt;
  if(p.raidApproachT>sp.timeout){p.retreat=true;setPirateEscape(p);return}
  const step = Math.min(d, speed*dt);
  p.x += dx/d*step; p.y += dy/d*step;
  p.angle = Math.atan2(dy,dx);
}
function pirateSupportFire(p,dt){
  const cands=ships.filter(s=>s.hp>0);
  if(pirateTargetValid(boat))cands.push(boat);
  let best=null,bd=Infinity;
  for(const t of cands){const d=Math.hypot(t.x-p.x,t.y-p.y);if(d<bd){bd=d;best=t}}
  p.target=best;p.targetIsBoat=best===boat;p.fireT-=dt;
  if(best&&bd<175&&p.fireT<=0){p.fireT=p.kind.fireCD+rnd(-0.2,0.3);pballs.push({x:p.x,y:p.y,tx:best.x,ty:best.y,target:best,targetIsBoat:best===boat,dmg:p.dmg})}
  if(best===boat&&!state.docked&&!p.retreat)pirateSkills(p,best,dt);
}
function setPirateEscape(p){
  if(p.raided && p.raidLanding){
    const {x,y}=p.raidLanding.dir;
    p.escape={dx:x,dy:y};p.retreatT=0;return;
  }
  let o=p.raidIsland||(state.docked&&Math.hypot(p.x-state.docked.x,p.y-state.docked.y)<300?state.docked:null);
  let a=o?Math.atan2(p.y-o.y,p.x-o.x):Math.atan2(p.y-boat.y,p.x-boat.x);
  if(!Number.isFinite(a))a=0;p.escape={dx:Math.cos(a),dy:Math.sin(a)};p.retreatT=0;
}
function pirateSpawnBlocked(){
  return piratePeaceActive() || pirates.some(p => p.event);
}
