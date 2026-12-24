// ================= 货船航线 =================
function buildShip(o){
  if(!o.dock || ships.length >= totalDocks() || !canAfford(SHIP_COST)) return;
  if(activeCrew() < 2){ banner('🚢 需要至少 2 名空闲船员：1 名随货船出海，1 名留在主船'); return; }
  pay(SHIP_COST);
  const sp = islandShorePoint(o, boat.x, boat.y, 20);
  const hp = shipMaxHp();
  const nm = SHIP_NAMES[ships.length % SHIP_NAMES.length];
  ships.push({x: sp.x, y: sp.y,
    angle: Math.atan2(sp.y-sp.cy, sp.x-sp.cx), a: o, b: null, res1: null, res2: null, cargo: {},
    leg: 'toB', state: 'idle', waitT: 0, seed: Math.random()*10,
    name: nm, crew: 1, hp: hp, maxHp: hp, leak: false, fireT: rnd(0.5, 1.5),
    repairT: 0, alertT: 0});
  if(state.docked) syncMainCrewRoster();
  SFX.play('build');
  buildBurst(sp.x, sp.y);
  banner('⚓ 货船「' + nm + '」下水：配备船炮与 1 名船员，可自动迎击海盗和海怪');
  save(); updateDockPanel(); updateHUD();
}
function setRoute(ship, bi, res1, res2){
  ship.b = islands[bi];
  ship.res1 = res1;
  ship.res2 = res2 === 'none' ? null : res2;
  ship.leg = 'toB';
  ship.state = 'sail';
  save(); updateDockPanel();
}
function clearRoute(ship){
  const o = state.docked;
  ship.state = 'idle';
  ship.b = null; ship.res1 = null; ship.res2 = null; ship.cargo = {};
  if(o){
    ship.a = o;
    const sp = islandShorePoint(o, ship.x, ship.y, 20);
    ship.x = sp.x; ship.y = sp.y;
    ship.angle = Math.atan2(sp.y-sp.cy, sp.x-sp.cx);
  }
  save(); updateDockPanel();
}
const shipballs = [];
function nearestShipTarget(s){
  let best = null, bd = 165;
  for(const p of pirates){
    if(p.hp <= 0) continue;
    const d = Math.hypot(p.x-s.x, p.y-s.y);
    if(d < bd){ bd = d; best = p; }
  }
  if(monster && monster.state === 'active'){
    const d = Math.hypot(monster.x-s.x, monster.y-s.y);
    if(d < bd){ best = monster; }
  }
  return best;
}
function fireShipShell(s, t){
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
    if(!t || t.hp <= 0 || (t.isPirate && pirates.indexOf(t) < 0) || (t.isMonster && monster !== t)){
      shipballs.splice(i, 1); continue;
    }
    const dx = t.x-b.x, dy = t.y-b.y, d = Math.hypot(dx, dy);
    if(d < 9){
      const dealt = t.isMonster ? monsterHitDamage(t, b.dmg, true) : b.dmg;
      t.hp -= dealt;
      flashes.push({x:t.x, y:t.y, r: t.isPirate ? 5 : 7, life:0.22, color:'255,180,80'});
      floatText(t.x, t.y-10, '重炮 -' + dealt, '#ffd94a');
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
  floatText(s.x, s.y-12, '-' + dmg, '#ff6a6a');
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
    if(s.state !== 'sail' || !s.b) continue;
    if(s.waitT > 0){ s.waitT -= dt; continue; }
    const target = s.leg === 'toB' ? s.b : s.a;
    const port = islandShorePoint(target, s.x, s.y, 18);
    const dx = port.x - s.x, dy = port.y - s.y, d = Math.hypot(dx, dy);
    if(d > 1.5){
      const sp = Math.min(d, 45*windSpeedMul(dx,dy)*dt);
      s.x += dx/d*sp; s.y += dy/d*sp;
      s.angle = Math.atan2(dy, dx);
      collideIslands(s, 12); // 货船也不能上岸
    } else {
      // 到达：卸下本程货物，再装上下一程要运的货
      const port = s.leg === 'toB' ? s.b : s.a;
      const res = s.leg === 'toB' ? s.res2 : s.res1;
      Object.keys(s.cargo).forEach(k => {
        port.stock[k] += s.cargo[k];
        s.cargo[k] = 0;
      });
      let loaded = 0;
      if(res && port.stock[res] > 0){
        loaded = Math.min(20, port.stock[res]);
        port.stock[res] -= loaded;
        s.cargo[res] = loaded;
      }
      s.leg = s.leg === 'toB' ? 'toA' : 'toB';
      if(!loaded) s.waitT = 3;
    }
  }
}

