// ================= Boss 技能引擎（v3.5） =================
// 通用对象：预警区(zones) / 冲击环(rings) / 漩涡(vortexes) / 弹幕(shots) / Boss 风暴
const bossZones = [];   // {type:'ring'|'circle'|'line'|'sector', x,y,r,r2,a0,a1,w, t,life, onFire, owner}
const bossRings = [];   // {x,y,r,speed,maxR,dmg,leak,hitBoat,hitShips,color}
const bossVortexes = []; // {x,y,r,life,slowMul,pull,dps}
const bossShots = [];   // {x,y,dx,dy,speed,dmg,slowMul,slowT,color,r}
let bossStormT = 0;      // Boss 临时风暴（秒），不下闪电、不改全局天气
const boatStatus = {slowT: 0, slowMul: 1, rootT: 0, rootImmT: 0};

// 统一扣船伤害：扣血+闪光+漏水判定+沉船
function damageBoat(amount, srcName, leakChance){
  amount = Math.max(1, Math.round(amount) - shipPlateDef()); // 钢板减伤，至少受 1 点
  boat.hp -= amount;
  flashes.push({x: boat.x, y: boat.y, r: 4, life: 0.25, color: '255,80,80'});
  if(!boat.leak && leakChance && Math.random() < leakChance){
    boat.leak = true;
    banner(hullLeakHint(srcName));
    SFX.play('leak');
  }
  if(boat.hp <= 0) breach();
  return amount;
}
function boatSlow(mult, dur){
  if(mult < boatStatus.slowMul || boatStatus.slowT <= 0){
    boatStatus.slowMul = Math.max(0.4, mult);
  }
  boatStatus.slowT = Math.max(boatStatus.slowT, dur);
}
function updateBoatStatus(dt){
  boatStatus.slowT = Math.max(0, boatStatus.slowT - dt);
  if(boatStatus.slowT <= 0) boatStatus.slowMul = 1;
  boatStatus.rootT = Math.max(0, boatStatus.rootT - dt);
  boatStatus.rootImmT = Math.max(0, boatStatus.rootImmT - dt);
  bossStormT = Math.max(0, bossStormT - dt);
  if(boatStatus.tether){
    const th = boatStatus.tether;
    th.t -= dt;
    const tp = th.pirate;
    if(!tp || tp.hp <= 0 || tp.retreat || pirates.indexOf(tp) < 0){
      boatStatus.tether = null;
    } else {
      boatSlow(0.35, 0.3);
      th.px = tp.x; th.py = tp.y;
      const d = Math.hypot(boat.x - th.px, boat.y - th.py);
      if(d > 6){
        const sp = Math.min(d, 40*dt);
        boat.x += (th.px - boat.x)/d*sp;
        boat.y += (th.py - boat.y)/d*sp;
      }
      if(d <= 45 && !boarding){
        boatStatus.tether = null;
        startBoarding(tp);
      } else if(th.t <= 0){
        boatStatus.tether = null;
      }
    }
  }
}
function boatSpeedStatusMul(){
  let m = 1;
  if(boatStatus.slowT > 0) m *= Math.max(0.4, boatStatus.slowMul);
  if(bossStormT > 0) m *= 0.65;
  if(boatStatus.rootT > 0) m = 0;
  return m;
}

// 预警区生成与判定
function addZone(z){
  z.t = z.warn;
  z.life = z.warn + (z.activeT || 0.25);
  bossZones.push(z);
}
function zoneDamageTargets(z){
  // 返回命中的 {boat, ships} 集合标记
  const res = {boat: false, ships: []};
  const dx = boat.x - z.x, dy = boat.y - z.y, d = Math.hypot(dx, dy);
  if(z.type === 'ring'){
    if(Math.abs(d - z.r) < 6) res.boat = true;
  } else if(z.type === 'circle'){
    if(d <= z.r) res.boat = true;
  } else if(z.type === 'line'){
    // 点到线段距离（从 z 中心沿 a 方向宽 w/2 长 len）
    const len = z.len || 500, w = (z.w || 90) / 2;
    const px = Math.cos(z.a), py = Math.sin(z.a);
    const proj = dx*px + dy*py;
    const perp = Math.abs(-dx*py + dy*px);
    if(proj > 0 && proj < len && perp < w) res.boat = true;
  }
  return res;
}
function fireZone(z){
  const tgt = zoneDamageTargets(z);
  if(tgt.boat){
    damageBoat(z.dmg || 0, z.src || 'Boss技能', z.leak || 0);
    if(z.slowMul && !state.docked) boatSlow(z.slowMul, z.slowT || 2);
  }
  for(const s of ships){
    const sd = Math.hypot(s.x - z.x, s.y - z.y);
    if((z.type === 'circle' && sd <= z.r) || (z.type === 'ring' && Math.abs(sd - z.r) < 6)){
      s.hp -= Math.max(1, Math.round((z.dmg || 0) * 0.8));
      if(s.hp <= 0) sinkShip(s, 'Boss技能');
    }
  }
}
function updateZones(dt){
  for(let i = bossZones.length-1; i >= 0; i--){
    const z = bossZones[i];
    z.t -= dt;
    z.life -= dt;
    if(!z.fired && z.t <= 0){
      z.fired = true;
      if(z.onFire) z.onFire(z);
      else fireZone(z);
      if(!bossZones.length)return; // 致命一击已清场，不再生成后续冲击环。
      if(z.type === 'ring'){
        // 冲击环转成扩张对象
        bossRings.push({x: z.x, y: z.y, r: 10, speed: z.speed || 150, maxR: z.maxR || 480,
          dmg: z.dmg, leak: z.leak || 0.22, hitBoat: false, hitShips: {}, color: z.color || '255,240,160',
          src: z.src});
      }
    }
    if(z.life <= 0) bossZones.splice(i, 1);
  }
}
function updateRings(dt){
  for(let i = bossRings.length-1; i >= 0; i--){
    const r = bossRings[i];
    r.r += r.speed * dt;
    // 命中船（只算一次）
    if(!r.hitBoat){
      const d = Math.hypot(boat.x - r.x, boat.y - r.y);
      if(Math.abs(d - r.r) < 7){
        r.hitBoat = true;
        damageBoat(r.dmg, r.src || '冲击环', r.leak);
      }
    }
    for(const s of ships){
      if(r.hitShips[s.id || ships.indexOf(s)]) continue;
      const sd = Math.hypot(s.x - r.x, s.y - r.y);
      if(Math.abs(sd - r.r) < 7){
        r.hitShips[s.id || ships.indexOf(s)] = true;
        s.hp -= Math.max(1, Math.round(r.dmg * 0.8));
        if(s.hp <= 0) sinkShip(s, '冲击环');
      }
    }
    if(!bossRings.length)return;
    if(r.r >= r.maxR) bossRings.splice(i, 1);
  }
}
function updateVortexes(dt){
  for(let i = bossVortexes.length-1; i >= 0; i--){
    const v = bossVortexes[i];
    v.life -= dt;
    const d = Math.hypot(boat.x - v.x, boat.y - v.y);
    if(d < v.r){
      boatSlow(v.slowMul, 0.35);
      if(v.pull && d > 6){
        const s = Math.min(d, v.pull*dt);
        boat.x += (v.x - boat.x)/d*s;
        boat.y += (v.y - boat.y)/d*s;
      }
      v.acc = (v.acc || 0) + dt;
      if(v.acc >= 1){ v.acc = 0; damageBoat(v.dps || 2, '漩涡', 0); }
    }
    if(!bossVortexes.length)return;
    if(v.life <= 0) bossVortexes.splice(i, 1);
  }
}
function updateShots(dt){
  for(let i = bossShots.length-1; i >= 0; i--){
    const p = bossShots[i];
    p.life = (p.life === undefined ? 6 : p.life) - dt;
    if(p.life <= 0){ bossShots.splice(i, 1); continue; }
    p.x += p.dx * p.speed * dt;
    p.y += p.dy * p.speed * dt;
    if(Math.hypot(p.x - boat.x, p.y - boat.y) < (p.r || 7)){
      damageBoat(p.dmg, p.src || '弹幕', p.leak || 0);
      if(!bossShots.length)return;
      if(p.slowMul) boatSlow(p.slowMul, p.slowT || 2);
      bossShots.splice(i, 1);
      continue;
    }
    if(Math.abs(p.x) > WORLD_W + 200 || Math.abs(p.y) > WORLD_H + 200) bossShots.splice(i, 1);
  }
}

// 绘制
