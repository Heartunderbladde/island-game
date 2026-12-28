// ================= 野兽 / Boss =================
// ================= 岛屿 Boss 技能（v3.5） =================
let crewSlowT = 0; // 战吼：船员动作变慢
function groundRing(b, o, z, radius){
  // 地面冲击环：沿用防御减伤；战斗中的致命伤真实减员
  for(const c of (state.docked?crew.concat(state.docked.garrisonCrew||[]):crew).slice()){
    if(c.hidden || c.aboard) continue;
    if(c.st === 'down' || c.st === 'injured' || c.st === 'rest') continue;
    const d = Math.hypot(c.x - z.x, c.y - z.y);
    if(Math.abs(d - radius) < 8){
      const dmg = Math.max(2, (b.isFinal ? 14 : 8) - crewDefense(c));
      c.hp -= dmg;
      if(c.hp <= 0) killCrewInCombat(c,b);
    }
  }
}
function jetsHitCrew(z, dmgBase){
  for(const c of (state.docked?crew.concat(state.docked.garrisonCrew||[]):crew).slice()){
    if(c.hidden || c.aboard) continue;
    if(c.st === 'down' || c.st === 'injured' || c.st === 'rest') continue;
    if(Math.hypot(c.x - z.x, c.y - z.y) < z.r){
      const dmg = Math.max(2, dmgBase - crewDefense(c));
      c.hp -= dmg;
      if(c.hp <= 0) killCrewInCombat(c,z.src || '岛屿 Boss');
    }
  }
}
function fireIslandBossSkill(b, o, id){
  const finalBoss = !!b.isFinal;
  if(id!=='callBeasts' || o.beasts.length<5)cueMonsterAction(b,id);
  const name = finalBoss ? '深渊之主' : '巨兽';
  if(id === 'slamGround'){
    for(let i = 0; i < 2; i++){
      const radius = 40 + i*50;
      addZone({type: 'ring', x: b.x, y: b.y, r: radius, warn: monsterWarnTime[id] + i*0.2, activeT: 0.2,
        color: '255,200,120', onFire: z => groundRing(b, o, z, radius)});
    }
    floatText(b.x, b.y - monsterBody(b).h - 16, '震地冲击', '#ffd94a');
    SFX.play('monster');
  } else if(id === 'warcry'){
    crewSlowT = 4;
    banner('📣 ' + name + '发出战吼！船员动作变慢');
    SFX.play('monster');
  } else if(id === 'callBeasts'){
    if(o.beasts.length < 5){
      const p = sampleOn(o, 12);
      o.beasts.push({x: p.x, y: p.y, tx: p.x, ty: p.y, hp: 4, wt: 0, cool: 0, atkT: 0,
        respawnT: 0, aggro: false, flip: 1, seed: Math.random()*10});
      floatText(b.x, b.y - monsterBody(b).h - 16, '唤兽！', '#ff8f8f');
      banner('🐗 ' + name + '召唤了野兽增援！');
    }
  } else if(id === 'abyssRing'){
    const n = b.phase >= 3 ? 3 : 2;
    for(let i = 0; i < n; i++){
      const radius = 50 + i*50;
      addZone({type: 'ring', x: b.x, y: b.y, r: radius, warn: monsterWarnTime[id] + i*0.2, activeT: 0.2,
        color: '190,90,255', onFire: z => groundRing(b, o, z, radius)});
    }
    floatText(b.x, b.y - monsterBody(b).h - 16, '深渊震荡', '#c27bff');
    SFX.play('breach');
  } else if(id === 'abyssStorm'){
    bossStormT = 8;
    crewSlowT = 6;
    banner('⛈ ' + name + '掀起深渊风暴！船员动作变慢');
  } else if(id === 'abyssJets'){
    const targets = crew.concat(o.garrisonCrew||[]).filter(c => !c.hidden && !c.aboard).sort((a,b)=>(isRangedWeapon(crewWeapon(b))?1:0)-(isRangedWeapon(crewWeapon(a))?1:0));
    const n = Math.min(targets.length, 2 + (b.phase >= 3 ? 1 : 0));
    for(let i = 0; i < n; i++){
      const c = targets[i];
      addZone({type: 'circle', x: c.x, y: c.y, r: 40, warn: monsterWarnTime[id], activeT: 0.25,
        color: '140,220,255', onFire: z => jetsHitCrew(z, 14)});
    }
    banner('🌊 ' + name + '召唤水柱！');
  }
}
function islandBossSkills(b, o, dt){
  const finalBoss = !!b.isFinal;
  if(b.hp <= 0) return;
  tickMonsterAction(b,dt);
  if(!b.skills){
    if(finalBoss){
      b.skills = [
        {id: 'abyssRing', cd: 10, t: 5},
        {id: 'abyssJets', cd: 13, t: 10}
      ];
      b.phase = 1;
    } else {
      b.skills = [
        {id: 'slamGround', cd: 9, t: 5},
        {id: 'warcry', cd: 14, t: 8},
        {id: 'callBeasts', cd: 20, t: 12}
      ];
    }
  }
  if(finalBoss){
    const p = b.hp / b.maxHp;
    const np = p > 0.7 ? 1 : p > 0.35 ? 2 : 3;
    if(np !== b.phase){
      b.phase = np;
      banner('👑 深渊之主进入第'+np+'阶段！灯塔护甲改变，增援正在上岸');
      for(let i=0;i<np;i++)fireIslandBossSkill(b,o,'callBeasts');
      if(np === 2) fireIslandBossSkill(b, o, 'abyssStorm');
      if(np === 3){
        b.skills[0].t = 2;
        b.skills[1].t = 4;
      }
    }
  }
  if(b.casting){
    b.castT -= dt;
    if(b.castT <= 0) b.casting = null;
    return;
  }
  for(const sk of b.skills){
    sk.t -= dt;
    if(sk.t <= 0){
      sk.t = sk.cd * (finalBoss && b.hp < b.maxHp*0.5 ? 0.8 : 1);
      fireIslandBossSkill(b, o, sk.id);
      b.casting = true;
      b.castT = 1.6;
      break;
    }
  }
}

let fractureCd = 0; // 骨折全局冷却：避免多只野兽瞬间把全队咬残
function killCrewInCombat(c, source){
  if(c && c.isCaptain){
    if(captainRestLeft!==null)return;
    if(activeLasso?.c===c)releaseLasso();
    c.carry = null; c.pk = null; c.target = null; c.hidden = false; c.crossing = false; c.route = null;
    c.swing=c.punch=null;
    if(rally.active) boardRallyCrew(c);
    else { c.aboard = true; c.rallyBoarded = false; c.st = 'aboard'; }
    floatText(c.x, c.y - 12, '船长负伤撤回船上', '#8fd3ff');
    captainRestLeft=CAPTAIN_REST_SECONDS;
    updateCaptainRest(0);
    banner('⚓ 船长负伤，回船休整 10 秒');
    SFX.play('breach');
    updateHUD();
    if(state.docked) updateDockPanel();
    return;
  }
  const gIsland = islands.find(o=>o.garrisonCrew&&o.garrisonCrew.indexOf(c)>=0);
  if(gIsland){
    const gi=gIsland.garrisonCrew.indexOf(c);loseProfile(gi,gIsland);gIsland.garrisonCrew.splice(gi,1);
    gIsland.garrison=Math.max(0,gIsland.garrison-1);
    state.stats.crewLost=(state.stats.crewLost||0)+1;crewDied(1);
    toast('☠ '+gIsland.name+' 一名驻守船员战死，剩余 '+gIsland.garrison+' 人');
    save();updateHUD();if(state.docked===gIsland)updateDockPanel();return;
  }
  const i = crew.indexOf(c);
  if(i < 0) return;
  loseProfile(i);
  crew.splice(i,1);
  state.stats.crewLost = (state.stats.crewLost || 0) + 1;
  crewDied(1);
  // 岸上同时发生减员时，也要保留其余船员各自的战伤倒计时。
  if(state.docked && Object.keys(state.battleWounds).length)syncMainCrewRoster();
  const sourceName = typeof source === 'string' ? source : source && source.isCampPirate ? '海盗守卫' : source && source.isRaider ? '登岛海盗' : source && source.isBoss ? '岛屿 Boss' : '野兽';
  floatText(c.x,c.y-10,'☠ 船员战死','#ff8f8f');
  banner('☠ 一名船员被' + sourceName + '击杀！当前船员 ' + crewCount() + ' 人');
  SFX.play('breach');
  save(); updateHUD(); if(state.docked) updateDockPanel();
}
function raiderBuildingDamage(b){
  if(b.buildDmg)return b.buildDmg;
  const tier=b.home&&b.home.kind?b.home.kind.tier:0;return 7+2*tier+3*(b.growth||0);
}
function updateRaiderBuildingAttack(o,b,defenders,dt,biteDmg,chaseSp){
  const defended = defenders.some(c => !c.hidden && !c.aboard && c.hp > 0);
  if(defended && !b.demolisher) return false;
  for(const building of o.buildings) ensureBuildingState(building);
  const candidates = o.buildings.filter(buildingIsActive);
  if(!candidates.length){ b.buildingTarget=null;return false; }
  let target = b.buildingTarget;
  if(!target || !buildingIsActive(target) || candidates.indexOf(target)<0){
    target = null;
    let best = Infinity;
    for(const building of candidates){
      const d = Math.hypot(building.pos.x-b.x,building.pos.y-b.y);
      if(d < best){ best=d;target=building; }
    }
  }
  b.buildingTarget = target;
  b.target = null;
  b.aggro = true;
  b.flip = target.pos.x < b.x ? -1 : 1;
  const d = Math.hypot(target.pos.x-b.x,target.pos.y-b.y);
  const reach=approachLandTarget(o,b,target.pos,chaseSp,dt);
  b.atkT -= dt;
  if(d <= reach && b.atkT <= 0){
    b.atkT = Math.max(.8,1-(b.growth||0)*.1);
    damageBuilding(o,target,Math.max(2,Math.round(raiderBuildingDamage(b))));
  }
  return true;
}
function flushDeferredTutorialBeasts(){
  if(tutorial.active) return;
  for(const o of islands){
    if(!o.deferredBeasts || !o.deferredBeasts.length) continue;
    for(const b of o.deferredBeasts){
      const p = sampleOn(o, 10), hp = islandBeastStats(o).hp;
      b.x = b.tx = p.x; b.y = b.ty = p.y; b.hp = b.maxHp = hp;
      b.aggro = false; b.wt = 0; b.cool = 0; b.atkT = rnd(0.2, 0.8); b.route = null; b.crossing = false;
      o.beasts.push(b);
    }
    o.deferredBeasts.length = 0;
  }
}
