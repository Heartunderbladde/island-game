const NORMAL_MONSTERS = [
  {id: 'shark', name: '礁鲨', hp: 13, dmg: 4, speed: 24, color: '#52798a'},
  {id: 'eel',   name: '盲鳗', hp: 15, dmg: 3, speed: 27, color: '#7a8a52'}
];
// 水面坐标是躯干中心，陆战坐标为落脚点。r 与陆战既有 combatRadius 一致。
const monsterBodies = {
  shark:     {w:32,h:20,cy:0,r:10},
  eel:       {w:34,h:18,cy:0,r:9},
  kraken:    {w:44,h:34,cy:0,r:15},
  leviathan: {w:48,h:36,cy:0,r:16},
  serpent:   {w:36,h:26,cy:-11,r:15},
  crab:      {w:42,h:24,cy:-9,r:17},
  beast:     {w:38,h:32,cy:-12,r:15},
  abyss:     {w:46,h:42,cy:-16,r:17}
};
function monsterBody(m){
  return monsterBodies[m.guardian || (m.isBoss ? (m.isFinal?'abyss':'beast') : m.type?.id)] || monsterBodies.kraken;
}
const BOSS_LEASH_RADIUS = 620;
const seaGuardians = MONSTER_TYPES.filter(t=>!t.caveTarget);
const bossLairs = seaGuardians.map((type, i) => ({
  type, ...(ringPlan ? ringPlan.lairs[i] : {x:i ? 13200 : 2800,y:2500}), respawnT: 0
}));
let roamingBossReadyDay = 4;
// 巢穴位置固定；若某张旧地图恰好在这里生成了岛，只沿最近岸线向外推，不消耗随机数
for(const l of bossLairs) collideIslands(l, 90);
function trophyCount(){ return MONSTER_TYPES.filter(m => state.trophies[m.id]).length; }
// 潜入仍算交战，导航、事件和领地判定继续使用 active。
function seaMonsterTargetable(m){
  return m?.state === 'active' && !m.submergeT;
}
function monsterHitDamage(m, dmg, fromCargo){
  if(m.submergeT) return 0;
  let dealt = dmg;
  if(m.boss && fromCargo) dealt *= 0.45;
  if(m.boss && m.shellT > 0) dealt *= hasTech('ballistics')?0.75:0.45;
  return Math.max(1, Math.round(dealt));
}
function monsterTargetValid(t){
  if(!t) return false;
  if(t === boat) return !state.docked;
  return ships.indexOf(t) >= 0 && t.hp > 0;
}
function pickMonsterTarget(x, y){
  let best = null, bd = 1e9, isBoat = false;
  if(!state.docked){
    const d = Math.hypot(boat.x-x, boat.y-y);
    if(d < bd){ bd = d; best = boat; isBoat = true; }
  }
  for(const s of ships){
    if(s.hp <= 0) continue;
    const d = Math.hypot(s.x-x, s.y-y);
    if(d < bd){ bd = d; best = s; isBoat = false; }
  }
  return {target: best, isBoat: isBoat};
}
function spawnMonster(center, forcedType){
  center = center || boat;
  const type = forcedType || NORMAL_MONSTERS[ri(0, NORMAL_MONSTERS.length-1)];
  const isBoss = !!type.trophy;
  if(isBoss && !seaGuardians.includes(type)) return;
  const a = rnd(0, Math.PI*2);
  const sel = pickMonsterTarget(center.x, center.y);
  monster = {x: center.x + Math.cos(a)*(isBoss ? 80 : 240), y: center.y + Math.sin(a)*(isBoss ? 80 : 240),
             hp: type.hp, maxHp: type.hp, type: type, state: 'warn', t: isBoss ? 4 : 3,
             atkT: 2.5, life: isBoss ? 240 : 65, seed: Math.random()*10, isMonster: true, boss: isBoss,
             homeX: isBoss ? center.x : null, homeY: isBoss ? center.y : null,
             leashR: isBoss ? BOSS_LEASH_RADIUS : 0,
             target: sel.target, targetIsBoat: sel.isBoat};
  const where = sel.target && sel.target !== boat ? '货船「' + sel.target.name + '」附近' : '附近';
  banner(isBoss ? '☠ 海域 Boss【' + type.name + '】被惊动了！注意技能预警；拉出领地会脱战回血' :
    '⚠ 普通海怪「' + type.name + '」在' + where + '游动……');
  SFX.play('monster');
}
function spawnSeaBoss(id){
  if(monster) return false;
  const lair = bossLairs.find(l => l.type.id === id);
  if(!lair || lair.sealed || state.trophies[id]) return false;
  spawnMonster(lair, lair.type);
  return true;
}
function updateBossLairs(dt){
  for(const l of bossLairs)if(state.trophies[l.type.id])l.sealed=true;
  if(monster) return;
  for(const l of bossLairs){
    if(l.sealed || state.trophies[l.type.id]) continue;
    let near = !state.docked && Math.hypot(boat.x-l.x, boat.y-l.y) < 420;
    if(!near) near = ships.some(s => s.hp > 0 && Math.hypot(s.x-l.x, s.y-l.y) < 340);
    if(near){ spawnSeaBoss(l.type.id); break; }
  }
}
function spawnRoamingBoss(onlyUncollected){
  if(monster || state.docked) return false;
  const pool = seaGuardians.filter(t => !state.trophies[t.id]);
  if(!pool.length) return false;
  const type = pool[ri(0, pool.length-1)];
  spawnMonster(boat, type);
  monster.roaming = true;
  roamingBossReadyDay = day + 2;
  banner('☠ 近场 Boss 遭遇【' + type.name + '】！其它守卫仍在巢穴');
  return true;
}
// ================= 海怪技能（v3.5） =================
const LEVIATHAN_SUBMERGE = {chase:4, warn:.5, speed:1.15, radius:8, damage:10, cd:22};
const MONSTER_SKILLS = {
  kraken:    ['tentacleGrab', 'shockRings', 'vortex', 'inkFan'],
  leviathan: ['charge', 'storm', 'waveLine', 'waterJets', 'submerge'],
  serpent:   ['charge', 'dash', 'coil', 'venom'],
  crab:      ['charge', 'shell', 'shockRings', 'undertow']
};
function monsterSkillCd(id){
  if(id === 'submerge') return LEVIATHAN_SUBMERGE.cd;
  return {tentacleGrab: 17, charge: 10, shockRings: 9, vortex: 13, inkFan: 8, storm: 18, waveLine: 10, waterJets: 9,
    dash: 8, coil: 14, venom: 9, shell: 16, undertow: 13}[id] || 10;
}
function initialMonsterSkills(m){
  return MONSTER_SKILLS[m.type.id].map((id,i) => ({id, ready:2.5+i*2}));
}
function submergeTargetValid(m){
  return m.state === 'active' && m.target === boat && monsterTargetValid(boat) &&
    boat.hp > 0 && !over && m.hp > 0 && !bossLeftTerritory(m, boat);
}
function updateSubmerge(m,dt){
  const {warn,speed,radius,damage} = LEVIATHAN_SUBMERGE;
  const left = m.submergeT;
  m.submergeT = Math.max(0, left-dt);
  // 跨过预警边界的帧只移动到追踪结束的时刻。最后半秒定点，给船留出驶离时间。
  if(left > warn){
    const dx = boat.x-m.x, dy = boat.y-m.y, d = Math.hypot(dx,dy);
    const step = Math.min(d, m.type.speed*speed*Math.min(dt,left-warn));
    if(d > 0){
      m.x += dx/d*step;
      m.y += dy/d*step;
    }
    const r = monsterBody(m).r;
    collideIslands(m,r);
    m.x = Math.max(r,Math.min(WORLD_W-r,m.x));
    m.y = Math.max(r,Math.min(WORLD_H-r,m.y));
    if(bossLeftTerritory(m,boat)){ startBossLeash(m); return; }
    if(m.submergeT <= warn+1e-9){
      m.submergeT = Math.min(m.submergeT,warn);
      SFX.play('monster');
    }
  }
  if(m.submergeT > 1e-9) return;
  m.submergeT = 0;
  m.atkT = Math.max(m.atkT,1);
  if(!sealMotion.matches) cannonBurst('water',m.x,m.y,{strong:true});
  SFX.play('splash');
  if(Math.hypot(boat.x-m.x,boat.y-m.y) <= radius){
    damageBoat(damage,m.type.name+'·破水',0);
  }
}
function monsterAim(m){
  // 技能瞄准点：锁定的目标（船或货船）
  if(m.target) return {x: m.target.x, y: m.target.y};
  return {x: boat.x, y: boat.y};
}
function fireMonsterSkill(m, id){
  if(m.submergeT) return;
  if(id === 'submerge'){
    if(!m.boss || m.type.id !== 'leviathan' || !submergeTargetValid(m) ||
       m.charge || bossStormT > 0 || bossZones.some(z=>z.owner===m)) return;
    const skills = m.skills || initialMonsterSkills(m);
    const skill = skills.find(s=>s.id===id);
    if(!skill || (m.skills && skill.ready > 0)) return;
    m.skills = skills;
    skill.ready = monsterSkillCd(id);
    m.submergeT = LEVIATHAN_SUBMERGE.chase + LEVIATHAN_SUBMERGE.warn;
    monsterActions.delete(m);
    SFX.play('splash');
    return;
  }
  if(id==='charge' && m.type.id!=='leviathan' || id==='tentacleGrab' && m.type.id!=='kraken')return;
  const src = m.type.name;
  const enraged = m.hp <= m.maxHp/2;
  const a = monsterAim(m);
  if(id==='coil' && Math.hypot(a.x-m.x,a.y-m.y)>80)return;
  cueMonsterAction(m,id);
  if(id === 'tentacleGrab'){
    // 只判定起手时的目标，预警圈不追踪。收招前不叠加近身拍击。
    const warn=monsterWarnTime[id],hold=.95;
    m.atkT=Math.max(m.atkT,warn+hold+.3);
    addZone({type:'circle',x:a.x,y:a.y,r:30,warn,activeT:hold,grabTarget:m.target,owner:m,
      color:'255,143,143',src:src+'·触须擒抱',onFire:z=>{
        const target=z.grabTarget;
        SFX.play('splash');
        if(!monsterTargetValid(target) || Math.hypot(target.x-z.x,target.y-z.y)>z.r ||
            (target===boat && boatStatus.rootImmT>0)){
          z.life=.32;
          floatText(z.x,z.y-12,'擒抱落空','#8fd3ff');
          return;
        }
        z.caught=true;
        floatText(target.x,target.y-12,'触须擒抱！','#ff8f8f');
        SFX.play('hit');
        if(target===boat){
          boat.vx=boat.vy=0;
          boatStatus.rootT=hold;
          boatStatus.rootImmT=hold+3;
          damageBoat(5,z.src,0);
        }else damageShip(target,4,z.src);
      }});
    SFX.play('monster');
  } else if(id === 'shockRings'){
    const n = m.type.id === 'crab' ? (enraged ? 3 : 2) : (enraged ? 4 : 3);
    const dmg = m.type.id === 'crab' ? 9 : 8;
    for(let i = 0; i < n; i++){
      addZone({type: 'ring', x: m.x, y: m.y, r: 20 + i*60, warn: monsterWarnTime[id] + i*0.3,
        activeT: 0.2, dmg: dmg, leak: 0.22, speed: 150, maxR: 480,
        src: src + '·海渊震荡', color: '255,240,160'});
    }
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '海渊震荡', '#ffd94a');
    SFX.play('monster');
  } else if(id === 'vortex'){
    const n = enraged ? 3 : 2;
    for(let i = 0; i < n; i++){
      const ang = i === 0 ? 0 : rnd(0, Math.PI*2);
      const d = i === 0 ? 0 : rnd(40, 90);
      const vx = a.x + Math.cos(ang)*d, vy = a.y + Math.sin(ang)*d;
      addZone({type: 'circle', x: vx, y: vy, r: 55, warn: monsterWarnTime[id], activeT: 0.2,
        src: src + '·触手漩涡', color: '120,180,255',
        onFire: z => bossVortexes.push({x: z.x, y: z.y, r: 55, life: 4, slowMul: 0.55, pull: 22, dps: 3})});
    }
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '触手漩涡', '#8fd3ff');
  } else if(id === 'inkFan'){
    const base = Math.atan2(a.y - m.y, a.x - m.x);
    for(let i = 0; i < 5; i++){
      const ang = base + (i - 2)*0.14;
      bossShots.push({x: m.x, y: m.y, dx: Math.cos(ang), dy: Math.sin(ang),
        speed: 90, dmg: 5, color: '120,90,180', r: 7, src: src + '·墨潮', leak: 0});
    }
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '墨潮弹幕', '#b48fe0');
    SFX.play('pirate');
  } else if(id === 'storm'){
    bossStormT = enraged ? 12 : 10;
    banner('⛈ ' + src + '唤潮风暴降临！船速下降，注意走位');
    SFX.play('monster');
  } else if(id === 'waveLine'){
    const ang = Math.atan2(a.y - m.y, a.x - m.x);
    addZone({type: 'line', owner:m, x: m.x, y: m.y, a: ang, len: 500, w: 90,
      warn: monsterWarnTime[id], activeT: 0.3, dmg: 14, leak: 0.35,
      src: src + '·巨浪冲撞', color: '140,220,255'});
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '巨浪冲撞', '#8fd3ff');
  } else if(id === 'waterJets'){
    const n = enraged ? 4 : 3;
    for(let i = 0; i < n; i++){
      const ang = rnd(0, Math.PI*2), d = i === 0 ? 0 : rnd(20, 70);
      addZone({type: 'circle', owner:m, x: a.x + Math.cos(ang)*d, y: a.y + Math.sin(ang)*d,
        r: 36, warn: monsterWarnTime[id], activeT: 0.25, dmg: 10, leak: 0,
        src: src + '·水柱喷发', color: '140,220,255'});
    }
  } else if(id === 'charge'){
    const ang = Math.atan2(a.y - m.y, a.x - m.x);
    addZone({type: 'line', owner:m, x: m.x, y: m.y, a: ang, len: 340, w: 48,
      warn: monsterWarnTime[id], activeT: 0.1, dmg: 0, src: src + '·蓄势冲撞', color: '255,190,90',
      onFire: z => {
        m.charge = {dx: Math.cos(z.a), dy: Math.sin(z.a), t: 1.05, hitBoat: false, hitShips: []};
        floatText(m.x, m.y - monsterBody(m).h/2 - 20, '冲撞！', '#ffb060');
        SFX.play('monster');
      }});
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '蓄势冲撞', '#ffd94a');
  } else if(id === 'dash'){
    const ang = Math.atan2(a.y - m.y, a.x - m.x);
    addZone({type: 'line', x: m.x, y: m.y, a: ang, len: 500, w: 40,
      warn: monsterWarnTime[id], activeT: 0.1, dmg: 0, src: src + '·蛇行突进', color: '255,160,160',
      onFire: z => { m.dash = {x: a.x, y: a.y, t: 1.8, hit: false}; }});
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '蛇行突进', '#ff8f8f');
  } else if(id === 'coil'){
    addZone({type: 'circle', x: a.x, y: a.y, r: 60, warn: monsterWarnTime[id], activeT: 0.2,
      src: src + '·死亡缠绕', color: '255,120,120',
      onFire: z => {
        if(Math.hypot(boat.x - z.x, boat.y - z.y) < 60 && boatStatus.rootImmT <= 0){
          boatStatus.rootT = 2.5;
          boatStatus.rootImmT = 2.5 + 2.5;
          coilDpsT = 2.5;
          floatText(boat.x, boat.y - 12, '🐍 被缠绕！', '#ff8f8f');
        }
      }});
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '死亡缠绕', '#ff8f8f');
  } else if(id === 'venom'){
    const base = Math.atan2(a.y - m.y, a.x - m.x);
    for(let i = 0; i < 3; i++){
      const ang = base + (i - 1)*0.2;
      bossShots.push({x: m.x, y: m.y, dx: Math.cos(ang), dy: Math.sin(ang),
        speed: 65, dmg: 3, color: '140,220,120', r: 7, src: src + '·毒牙',
        slowMul: 0.8, slowT: 2, leak: 0});
    }
  } else if(id === 'shell'){
    m.shellT = 5;
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '铁甲重壳', '#ffd94a');
    SFX.play('build');
  } else if(id === 'undertow'){
    addZone({type: 'circle', x: m.x, y: m.y, r: 220, warn: monsterWarnTime[id], activeT: 0.2,
      src: src + '·海床暗流', color: '120,180,255',
      onFire: z => bossVortexes.push({x: z.x, y: z.y, r: 220, life: 2.5,
        slowMul: 0.7, pull: 40, dps: 0})});
    floatText(m.x, m.y - monsterBody(m).h/2 - 20, '海床暗流', '#8fd3ff');
  }
}
let coilDpsT = 0, coilAcc = 0;
function monsterSkills(m, dt){
  if(m.state !== 'active' || !m.boss || m.submergeT) return;
  if(!m.skills) m.skills = initialMonsterSkills(m);
  // 独立冷却从出水开始，冲撞时照常计时，狂暴不缩短。
  const dive = m.skills.find(s=>s.id==='submerge');
  if(dive) dive.ready = Math.max(0,dive.ready-dt);
  // 通用蓄势冲撞：预警只画路线，生效后才移动与判定；每艘船每次冲撞最多命中一次
  if(m.charge){
    const c = m.charge;
    c.t -= dt;
    const sp = Math.max(260, m.type.speed * 7) * dt;
    m.x += c.dx * sp; m.y += c.dy * sp;
    collideIslands(m, monsterBody(m).r);
    if(!c.hitBoat && !state.docked && Math.hypot(boat.x-m.x, boat.y-m.y) < monsterBody(m).r+10){
      c.hitBoat = true;
      damageBoat(m.type.dmg + 7, m.type.name + '冲撞', 0.3);
      if(state.docked)return;
      boat.x += c.dx * 18; boat.y += c.dy * 18;
    }
    for(const s of ships.slice()){
      if(c.hitShips.indexOf(s) >= 0) continue;
      if(Math.hypot(s.x-m.x, s.y-m.y) < monsterBody(m).r+9){
        c.hitShips.push(s);
        damageShip(s, m.type.dmg + 8, m.type.name + '冲撞');
      }
    }
    if(c.t <= 0) m.charge = null;
  }
  if(m.charge) return;
  // 缠绕持续伤害
  if(coilDpsT > 0){
    coilDpsT -= dt;
    coilAcc = (coilAcc || 0) + dt;
    if(coilAcc >= 1){ coilAcc = 0; damageBoat(3, '死亡缠绕', 0); if(!monster)return; }
  }
  // 蛇行突进移动
  if(m.dash){
    m.dash.t -= dt;
    const dx = m.dash.x - m.x, dy = m.dash.y - m.y, d = Math.hypot(dx, dy);
    if(d > 2){
      const s = (m.type.speed || 20) * 2.5 * dt;
      m.x += dx/d*Math.min(d, s); m.y += dy/d*Math.min(d, s);
    }
    if(!m.dash.hit && Math.hypot(boat.x - m.x, boat.y - m.y) < monsterBody(m).r+4){
      m.dash.hit = true;
      damageBoat(5, '蛇行突进', 0.1);
      if(!monster)return;
    }
    if(m.dash.t <= 0) m.dash = null;
  }
  if(m.shellT) m.shellT = Math.max(0, m.shellT - dt);
  const enraged = m.hp <= m.maxHp/2;
  for(const sk of m.skills){
    if(sk !== dive) sk.ready -= dt;
    if(sk.ready <= 0){
      if(sk !== dive) sk.ready = monsterSkillCd(sk.id) * (enraged ? 0.8 : 1);
      fireMonsterSkill(m, sk.id);
      break;
    }
  }
}

function startBossLeash(m){
  if(!m || !m.boss) return;
  monsterActions.delete(m);
  m.state = 'leash';
  m.target = null;
  m.targetIsBoat = false;
  m.charge = null;
  m.submergeT = 0;
  m.dash = null;
  m.skills = null;
  m.shellT = 0;
  m.atkT = 0;
  coilDpsT = 0;
  clearBossFx();
  banner('💨 ' + m.type.name + ' 失去仇恨，返回领地恢复');
}
function bossLeftTerritory(m, t){
  if(!m || !m.boss || m.homeX == null || m.homeY == null) return false;
  const r = m.leashR || BOSS_LEASH_RADIUS;
  if(Math.hypot(m.x - m.homeX, m.y - m.homeY) > r + 8) return true;
  return !!t && Math.hypot(t.x - m.homeX, t.y - m.homeY) > r;
}
function updateMonster(dt){
  if(tutorial.active) return;
  if(!monster) updateBossLairs(dt);
  if(!monster){
    monsterT -= dt;
    if(monsterT <= 0){
      monsterT = rnd(150, 240);
      let center = null;
      if(ships.length && (state.docked || Math.random() < 0.6)) center = ships[ri(0, ships.length-1)];
      else if(!state.docked) center = boat;
      if(center){
        const nearPlayer = center === boat && day >= roamingBossReadyDay;
        if(!(nearPlayer && Math.random() < 0.22 && spawnRoamingBoss(false))) spawnMonster(center);
      }
    }
  }
  if(!monster) return;
  const m = monster;
  const cancelledDive = m.submergeT && !submergeTargetValid(m);
  if(cancelledDive) m.submergeT = 0;
  tickMonsterAction(m,dt);
  if(m.boss){
    if(m.state === 'leash'){
      const hx = m.homeX, hy = m.homeY;
      const ldx = hx - m.x, ldy = hy - m.y, ld = Math.hypot(ldx, ldy);
      if(ld <= 2){
        m.x = hx; m.y = hy; m.state = 'idle';
      } else {
        const sp = Math.min(ld, Math.max(90, (m.type.speed || 20) * 2.4) * dt);
        m.x += ldx / ld * sp; m.y += ldy / ld * sp;
        collideIslands(m, monsterBody(m).r);
      }
      return;
    }
    if(m.state === 'idle'){
      // 在巢穴缓慢回血；回血期间不索敌、不受新炮弹锁定
      if(m.hp < m.maxHp){
        m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.12 * dt);
        return;
      }
      // 回满后，只有玩家/货船再次进入领地才会重新仇恨
      const sel = pickMonsterTarget(m.x, m.y);
      if(sel.target && Math.hypot(sel.target.x - m.homeX, sel.target.y - m.homeY) <= (m.leashR || BOSS_LEASH_RADIUS)){
        m.state = 'active';
        m.target = sel.target; m.targetIsBoat = sel.isBoat;
        m.skills = null;
        m.life = 240;
        return;
      }
      m.life -= dt;
      if(m.life <= 0){
        clearBossFx();
        sinkMonster(m);
        monster = null;
        banner('🐙 ' + m.type.name + '潜回了深海');
      }
      return;
    }
  }
  if(!monsterTargetValid(m.target)){
    const sel = pickMonsterTarget(m.x, m.y);
    m.target = sel.target; m.targetIsBoat = sel.isBoat;
  }
  const t = m.target;
  if(!t){
    if(m.boss){ startBossLeash(m); return; }
    clearBossFx();
    sinkMonster(m);
    monster = null;
    banner('🐙 ' + m.type.name + '消失在了远海');
    return;
  }
  if(bossLeftTerritory(m, t)){ startBossLeash(m); return; }
  if(cancelledDive) return;
  const dx = t.x-m.x, dy = t.y-m.y, d = Math.hypot(dx, dy);
  if(m.state === 'warn'){
    m.t -= dt;
    if(d > 60){
      m.x += dx/d*14*dt; m.y += dy/d*14*dt;
    }
    if(m.t <= 0){
      m.state = 'active';
      banner('🐙 ' + m.type.name + '钻出水面！' +
        (t !== boat ? '货船「' + t.name + '」的船炮已自动开火！' : '快用船炮（空格/左键）击退它！'));
    }
    return;
  }
  // active：环绕并拍打
  m.life -= dt;
  if(m.life <= 0){
    clearBossFx();
    if(!m.submergeT) sinkMonster(m);
    m.submergeT = 0;
    monster = null;
    banner('🐙 ' + m.type.name + '放弃了，潜回深海');
    return;
  }
  if(m.submergeT){ updateSubmerge(m,dt); return; }
  const des = Math.atan2(dy, dx) + 0.5;
  const td = 26;
  const tx = t.x - Math.cos(des)*td, ty = t.y - Math.sin(des)*td;
  const tdx = tx-m.x, tdy = ty-m.y, tdd = Math.hypot(tdx, tdy);
  // 巨章伸展触须时向后收身，替代原来冲过船身后拉开的距离。
  const grab=m.type.id==='kraken' && bossZones.find(z=>z.owner===m && z.grabTarget && !z.fired);
  if(grab){
    const a=Math.atan2(m.y-grab.y,m.x-grab.x);
    const step=Math.min(130*dt,Math.max(0,205-Math.hypot(m.x-grab.x,m.y-grab.y)));
    m.x+=Math.cos(a)*step; m.y+=Math.sin(a)*step;
  }else if(!m.charge && tdd > 2){
    let chase = m.type.speed || 20;
    if(m.boss && m.hp <= m.maxHp/2) chase *= 1.15;
    if(m.boss && m.type.id === 'leviathan' && bossStormT > 0) chase *= 1.25;
    const s = Math.min(tdd, chase*dt);
    m.x += tdx/tdd*s; m.y += tdy/tdd*s;
  }
  collideIslands(m, monsterBody(m).r); // 海怪也不能上岸
  monsterSkills(m, dt);
  if(!monster || m.submergeT)return;
  m.atkT -= dt;
  if(!m.charge && d < 36 && m.atkT <= 0){
    m.atkT = m.boss && m.hp <= m.maxHp/2 ? 1.7 : 2.2;
    cueMonsterAction(m,'bite');
    const dmg = m.type.dmg || 4;
    if(t === boat){
      boat.hp -= dmg;
      flashes.push({x: boat.x, y: boat.y, r: 6, life: 0.3, color: '120,220,120'});
      floatText(boat.x, boat.y - 10, '海怪重击', '#6fce62');
      if(!boat.leak && Math.random() < 0.25){
        boat.leak = true;
        banner(hullLeakHint());
        SFX.play('leak');
      }
      if(boat.hp <= 0) breach();
    } else {
      damageShip(t, dmg, '海怪');
    }
  }
}
function killMonster(){
  clearBossFx();
  const m = monster;
  sinkMonster(m,true);
  floatText(m.x, m.y - 8, '击退' + m.type.name + '！', '#ffd94a');
  if(!m.boss){
    state.res.wood += 4; state.res.fiber += 2; state.res.food += 3;
    banner('🐟 击退普通海怪：木材+4、纤维+2、食物+3');
    monster = null;
    save();
    return;
  }
  monster = null;
  grantGuardianTrophy(m,m.x,m.y);
}
function grantGuardianTrophy(m,x,y){
  const lair = bossLairs.find(l => l.type.id === m.type.id),first=!state.trophies[m.type.id];
  if(lair)lair.sealed=true;
  if(first){
    state.trophies[m.type.id] = true;
    addJournalEvent('trophy-'+m.type.id,'trophy','击败'+m.type.name+'，取得'+TROPHY_KEYS[m.type.id],'击败'+m.type.name+'，取得'+m.type.trophy+'（'+TROPHY_KEYS[m.type.id]+'）。巢穴永久封印，不再刷新。');
    spawnCrate(x,y,2);spawnCrate(x+14,y+8,2);
    const n = trophyCount();
    banner('🏆 潮汐守卫【'+m.type.name+'】已封印！获得'+m.type.trophy+' · '+TROPHY_KEYS[m.type.id]+'（'+n+'/4），掉落两个高级秘宝箱');
    if(n >= 4) awakenFinalBoss();
  }else banner('🏆 '+m.type.name+'已被永久封印，不会重复掉落潮汐密钥或高级箱');
  save();
}
function awakenFinalBoss(){
  const bo = islands.find(o => o.boss);
  if(!bo || bo.boss.isFinal) return;
  if(!hasTech('arkAnalysis')){banner('🗝 四枚潮汐密钥已齐聚！人口达到 80 后，在实验室完成「方舟解析」即可解除方舟之心的防护');save();return}
  bo.boss.isFinal = true;
  bo.boss.maxHp = FINAL_BOSS_HP;
  bo.boss.hp = FINAL_BOSS_HP;
  bo.boss.respawnT = 0;
  // 已在本次航程交过手的巨兽可能还带有旧招式和施法倒计时。
  bo.boss.skills=null;
  bo.boss.casting=false;
  bo.boss.phase=1;
  monsterActions.delete(bo.boss);
  bo.boss.slamT = 4;
  bo.name = '👑 深渊之主';
  banner('👑 四枚潮汐密钥齐聚方舟之心，深渊之主苏醒！准备五名全副武装的船员');
  SFX.play('monster');
  save();
}

