// ================= 海盗根据地生产、受击与清剿奖励 =================
function provokeCampNearby(o, x, y, radius, srcCrew){
  if(!o || o.campChestDone) return;
  if(o.pirateBase) o.campEngaged=true;
  for(const g of o.beasts){
    if(!g.isCampPirate || g.hp <= 0) continue;
    if(o.pirateBase || Math.hypot(g.x - x, g.y - y) <= radius){
      g.aggro = true; g.provokeT = 12;
      if(srcCrew && srcCrew.hp > 0) g.target = srcCrew;
    }
  }
}
function campCrateWaterPoint(o, fromX, fromY){
  for(const ref of [[fromX, fromY], [boat.x, boat.y], [o.x, o.y + (o.R || 100) + 200]]){
    for(const m of [15, 19, 23, 28]){
      const sp = islandShorePoint(o, ref[0], ref[1], m);
      const probe = {x: sp.x, y: sp.y};
      collideIslands(probe, 10);
      if(Math.hypot(probe.x - sp.x, probe.y - sp.y) < 1.5) return {x: sp.x, y: sp.y};
    }
  }
  const sp = islandShorePoint(o, fromX, fromY, 34);
  return {x: sp.x, y: sp.y};
}
function spawnCampChest(o, nearX, nearY, tier){
  const pt = campCrateWaterPoint(o, nearX, nearY);
  spawnCrate(pt.x, pt.y, tier, true);
}
function damageCampBuilding(o, cb, rawDmg, srcCrew){
  if(!cb || cb===o.capturedForge || cb.ruined || cb.hp <= 0) return false;
  const dmg = Math.max(1, Math.round(rawDmg));
  cb.hp = Math.max(0, cb.hp - dmg); cb.flashT = 0.2;
  provokeCampNearby(o, cb.x, cb.y, 58, srcCrew);
  floatText(cb.x, cb.y - 18, '-' + dmg, '#ff8f8f');
  if(cb.hp > 0) return false;
  cb.ruined = true;
  const def = CAMP_BUILD_TYPES[cb.type];
  // 爆出厂房积攒的库存赃物 + 基础拆毁材料，直接入账船队（海上炮轰也能立即拿到）
  const lootWood = (cb.type === 'depot' ? 3 : 2) + Math.floor(Math.random() * 3);
  const lootRes = (cb.stock || 0) + 4 + Math.floor(Math.random() * 4);
  cb.stock = 0;
  gainRes(def.res, lootRes);
  gainRes('wood', lootWood);
  dropPickup(o, cb.x, cb.y, 'item', 1);
  if(cb.type === 'depot' || Math.random() < 0.5) dropGearPickup(o, cb.x, cb.y, 1, 0);
  spawnCampChest(o, cb.x, cb.y, cb.type === 'depot' ? 2 : 1);
  for(let i = 0; i < 18; i++) particles.push({x: cb.x + rnd(-12, 12), y: cb.y + rnd(-8, 4), vx: rnd(-14, 14), vy: rnd(-20, 2), life: rnd(0.5, 1.1), size: ri(1, 2), color: i % 2 ? '#5a4330' : '#a88b62'});
  flashes.push({x: cb.x, y: cb.y - 4, r: 18, life: 0.6, color: '220,150,90'});
  sparkBurst(cb.x, cb.y, '#ffd94a', 12);
  SFX.play('demolish');
  banner('🔥 拆毁' + def.name + '！爆出库存赃物：' + RES_CN[def.res] + '+' + lootRes + '、木材+' + lootWood + '，岛边海面飘来一只海盗宝箱！');
  checkStrongholdClear(o);
  save(); updateHUD();
  return true;
}
function checkStrongholdClear(o){
  if(!o || !o.pirateBase || o.campChestDone) return false;
  const guardsLeft = o.beasts.some(b => b.isCampPirate && b.hp > 0);
  if(guardsLeft) return false;
  o.campChestDone = true;
  gainRes('wood', 14); gainRes('stone', 10); gainRes('fiber', 10); gainRes('food', 12);
  const g1 = rollGear(1, null, 1);
  if(!addGear(g1)) state.res.wood += 12;
  dropPickup(o, o.campCenter.x, o.campCenter.y, 'relic', 1);
  // 每个主题预留两处清剿奖励位，与守卫和藏宝点分开。
  for(const tier of [1,2]){
    const p=fortTilePoint(o,o.fort.rewards[tier-1]);
    const chest=spawnCrate(p.x,p.y,tier,true);
    chest.shore=o;
    chest.vx=chest.vy=0;
  }
  SFX.play('goal');
  addJournalEvent('pirate-base-clear-' + islands.indexOf(o), 'milestone', '清剿黑帆海盗根据地：' + o.name, '击退了盘踞在岛上的黑帆海盗守军，缴获了海盗藏宝箱与大批补给。');
  banner('🏴‍☠️ 清剿「' + o.name + '」成功！海盗被赶走，两只海盗藏宝箱已放在寨内栈桥，走近即可收取（另有资源+材料入账）！', 3);
  save(); updateHUD();
  return true;
}
function updateCampBases(dt){
  const growth=threatGrowth();
  for(const o of islands){
    if(!o.pirateBase || !o.campBuildings) continue;
    for(const b of o.beasts){
      if(!b.isCampPirate || b.hp===b.lastCampHp) continue;
      if(b.hp<b.lastCampHp) provokeCampNearby(o,b.x,b.y,0);
      b.lastCampHp=b.hp;
    }
    scaleCampDefenses(o,growth);
    const guardsLeft = o.beasts.some(b => b.isCampPirate && b.hp > 0);
    const fighting = o.beasts.some(b => b.isCampPirate && b.hp > 0 && b.aggro);
    for(const cb of o.campBuildings){
      cb.flashT = Math.max(0, (cb.flashT || 0) - dt);
      if(cb.ruined || cb.hp <= 0 || !guardsLeft) continue; // 守军被打跑后空厂房停产
      const def = CAMP_BUILD_TYPES[cb.type];
      cb.prodT = (cb.prodT || 0) + dt;
      if(cb.prodT >= def.interval * (fighting ? 2 : 1)){
        cb.prodT = 0;
        if(cb.stock < 30) cb.stock++;
      }
    }
  }
}
function updateTowerGuard(b,target,dt){
  b.atkT=Math.max(0,b.atkT-dt);
  b.target=target;
  b.aggro=!!target || b.provokeT>0;
  if(!target || b.atkT>0 || Math.hypot(target.x-b.x,target.y-b.y)>b.range) return;
  b.atkT=b.shotInterval;
  const y=b.y-b.platformHeight-7;
  const trace={x1:b.x,y1:y,x2:target.x,y2:target.y-4,life:.16,color:'#ffab58'};
  traces.push(trace);
  markMusketShot(b,trace,trace.x2-b.x,trace.y2-y);
  const dmg=Math.max(1,b.raiderDmg-crewDefense(target));
  target.hp-=dmg;
  floatText(target.x,target.y-10,'-'+dmg,'#ff855f');
  flashes.push({x:target.x,y:target.y-4,r:3,life:.18,color:'255,100,80'});
  SFX.play('hit');
  if(target.hp<=0) killCrewInCombat(target,b);
}
function updateCampPirateGuard(o, b, defenders, dt){
  if(b.flashT) b.flashT = Math.max(0, b.flashT - dt);
  if(b.provokeT > 0) b.provokeT = Math.max(0, b.provokeT - dt);
  if(b.hp <= 0) return;
  let target = null, best = Infinity;
  for(const c of defenders){
    if(!c || c.battleWound || c.hp <= 0 || c.hidden || c.aboard || c.delay > 0 || c.st === 'explore' || !insideIsland(o,c.x,c.y)) continue;
    const d = Math.hypot(c.x - b.x, c.y - b.y);
    const score = !b.tower && b.target === c ? d * .8 : d;
    if(score < best){ best = score; target = c; }
  }
  if(target && o.pirateBase) o.campEngaged=true;
  if(b.tower){ updateTowerGuard(b,target,dt); return; }
  if(target){
    b.aggro = true; b.target = target;
    b.flip = target.x < b.x ? -1 : 1;
    const d = Math.hypot(target.x - b.x, target.y - b.y);
    if(d > 5) moveTo(b, target.x, target.y, b.raidSpeed, dt, o);
    if(d < 28 && !target.isCaptain && ['shore','gather','work','wait','toPickup','boat'].includes(target.st)){
      target.st = 'fight'; target.target = b;
    }
    b.atkT = Math.max(0, (b.atkT || 0) - dt);
    if(d <= 8.5 && b.atkT <= 0){
      b.atkT = 1.15;
      const dmg = Math.max(1, Math.round(b.raiderDmg || 4) - crewDefense(target));
      target.hp -= dmg;
      floatText(target.x, target.y - 10, '-' + dmg, '#ff6a6a');
      flashes.push({x: target.x, y: target.y, r: 2, life: 0.15, color: '255,80,80'});
      if(target.hp <= 0) killCrewInCombat(target, b);
    }
    return;
  }
  // 登陆者撤走后返回营地
  b.aggro = b.provokeT>0; b.target = null;
  if(Math.hypot(b.x - b.homeX, b.y - b.homeY) > 22){
    moveTo(b, b.homeX, b.homeY, 22, dt, o);
    b.flip = b.homeX < b.x ? -1 : 1;
    return;
  }
  b.wt = (b.wt || 0) - dt;
  if(b.wt <= 0){
    for(let t = 0; t < 12; t++){
      const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 16;
      const x = b.homeX + Math.cos(a) * r, y = b.homeY + Math.sin(a) * r;
      if(insideIsland(o, x, y)){ b.tx = x; b.ty = y; break; }
    }
    b.wt = 2.5 + Math.random() * 3;
  }
  if(Math.hypot(b.tx - b.x, b.ty - b.y) > 2){
    b.flip = b.tx < b.x ? -1 : 1;
    moveTo(b, b.tx, b.ty, 12, dt, o);
  }
}
function beastDeath(o, b){
  if(b.isBoss || b.isFinal) state.stats.islandBossKills=(state.stats.islandBossKills||0)+1;
  if(b.isCampPirate){
    if(o.pirateBase) provokeCampNearby(o,b.x,b.y,0);
    if(o.pirateBase) state.stats.guardKills=(state.stats.guardKills||0)+1;
    b.hp = 0; b.aggro = false; b.target = null;
    checkStrongholdClear(o);
    return;
  }
  if(b.isRaider){
    b.hp = 0; b.aggro = false; b.respawnT = 999999;
    if(Math.random() < 0.4) dropPickup(o,b.x,b.y,'item',1);
    if(Math.random() < 0.25) dropGearPickup(o,b.x,b.y,1,0);
    const left = o.beasts.some(r => r.isRaider && r.home === b.home && r.hp > 0);
    if(!left) banner('⚔ 登岛海盗已被全部击退！');
    return;
  }
  if(b.isFinal){
    b.respawnT = 600;
    b.aggro = false;
    b.hp = 0;
    for(let i=0;i<3;i++) dropPickup(o, b.x+rnd(-8,8), b.y+rnd(-8,8), 'relic', 1);
    for(let i=0;i<3;i++) dropGearPickup(o, b.x+rnd(-14,14), b.y+rnd(-14,14), 2, 2);
    for(let i=0;i<5;i++) dropPickup(o, b.x+rnd(-8,8), b.y+rnd(-8,8), 'item', 1);
    for(let i=0;i<8;i++) dropPickup(o, b.x+rnd(-10,10), b.y+rnd(-10,10), 'meat', ri(3, 6));
    state.finalWon = true;
    addJournalEvent('final-boss','final','击败深渊之主','四枚潮汐密钥在方舟之心共鸣，旧世界灯塔已点亮，通往新岸的航路已经确认。');
    banner('🏆 四枚潮汐密钥在方舟之心共鸣。深渊之主沉入海沟，旧世界最后的灯塔亮起，指向云顶高原上尚未被海水吞没的『新岸』。你把航迹分享给所有仍在漂流的人。海平面不会立刻退去，但人类终于有了下一个家。历时 ' + fmtTime(state.stats.time),3);
    SFX.play('goal');
    save();
    return;
  }
  if(b.isBoss){
    b.respawnT = 300;
    b.aggro = false;
    b.hp = 0;
    dropPickup(o, b.x, b.y, 'relic', 1);
    dropGearPickup(o, b.x+rnd(-8,8), b.y+rnd(-8,8), 2, 1);
    dropPickup(o, b.x, b.y, 'item', 1);
    dropPickup(o, b.x, b.y, 'item', 1);
    for(let i=0;i<4;i++) dropPickup(o, b.x+rnd(-6,6), b.y+rnd(-6,6), 'meat', ri(3, 5));
    banner('👑 击败了巨兽！岛上掉落了遗物和宝藏！');
    return;
  }
  b.respawnT = 60-20*(b.growth || 0);
  b.aggro = false;
  dropPickup(o, b.x, b.y, 'meat', ri(2, 3)); // 普通野兽只掉食物，不掉装备或道具
}

