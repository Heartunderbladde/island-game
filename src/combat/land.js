// 战斗只移动真实坐标。陆地与甲板共用体型和软避让，船长、塔哨不受推力。
function combatRadius(f){
  if(f.isBoss || f.guardian)return monsterBody(f).r;
  if(f.isFinal)return monsterBodies.abyss.r;
  if(f.kind==='bear')return 15;
  if(f.kind || (f.beastUnit && !f.isRaider)) return 10;
  return 7.5;
}
function separateCombatants(units,dt,o){
  const shift=(f,x,y)=>{
    if(!o){
      f.x=Math.max(5,Math.min(225,f.x+x));
      f.y=Math.max(5,Math.min(71,f.y+y));
    }else if(!f.isCaptain && !f.tower && workSegmentClear(o,f.x,f.y,f.x+x,f.y+y)){
      f.x+=x;f.y+=y;
    }
  };
  for(let pass=0;pass<2;pass++)for(let i=0;i<units.length;i++) for(let j=i+1;j<units.length;j++){
    // 身高大于肩宽，纵向额外为头顶的血条让位。
    const a=units[i],b=units[j],dx=b.x-a.x,dy=(b.y-a.y)*.8,gap=combatRadius(a)+combatRadius(b)+(o?0:2);
    if(Math.abs(dx)>=gap || Math.abs(dy)>=gap) continue;
    const d=Math.hypot(dx,dy);
    if(d>=gap)continue;
    const push=Math.min(20*dt,(gap-d)*.47);
    const x=d>.001?dx/d:Math.cos(j*2.4),y=d>.001?dy/d:Math.sin(j*2.4);
    shift(a,-x*push,-y*push);
    shift(b,x*push,y*push);
  }
}

// 保存相对落脚点，目标移动时整圈随行。只认仍在本岛攻击同一目标的活人。
const landCombatSlots=new WeakMap();
function landCombatSlot(o,f,target,rangedRange){
  const hostile=f.isRaider || f.isCampPirate || f.beastUnit;
  const peers=hostile ? (o.boss?o.beasts.concat(o.boss):o.beasts) :
    (state.docked===o?crew.concat(o.garrisonCrew||[]):o.garrisonCrew);
  const reach=rangedRange || combatRadius(f)+combatRadius(target)+3;
  const old=landCombatSlots.get(f);
  const valid=s=>insideIsland(o,target.x+s.dx,target.y+s.dy) &&
    workSegmentClear(o,target.x,target.y,target.x+s.dx,target.y+s.dy);
  if(old?.target===target && old.reach===reach && valid(old)) return old;
  const taken=[];
  for(const p of peers){
    if(p===f || p.hp<=0 || p.hidden || p.aboard)continue;
    if(p.isCaptain){
      taken.push({dx:p.x-target.x,dy:p.y-target.y});
    }else if(hostile?p.aggro:p.st==='fight'){
      const s=landCombatSlots.get(p);
      if(s?.target===target && (p.target===target || p.buildingTarget?.pos===target))taken.push(s);
    }
  }
  // 从来向交替向左右找空位。岸边优先缩短距离，拥挤时再排外圈。
  const angle=Math.atan2(f.y-target.y,f.x-target.x);
  let best=null,clearance=-1;
  // 要塞领头守卫要走完桥和码头，不能在对岸停步。后续守卫仍分占外圈，
  // 所有人的实际间距由当帧末尾的身体避让约束。
  const rings=rangedRange?[reach-5,reach*.75,reach*.5]:[reach,reach-4,reach+11,reach+21];
  if(f.isCampPirate && target.isCaptain)rings.unshift(5);
  for(const r of rings){
    for(let i=0;i<32;i++){
      const a=angle+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/16;
      const dx=r*Math.cos(a),dy=r*Math.sin(a);
      const gap=taken.reduce((min,q)=>Math.min(min,Math.hypot(q.dx-dx,q.dy-dy)),Infinity);
      if(gap<=clearance || !valid({dx,dy}))continue;
      best={target,dx,dy,reach,range:rangedRange || Math.max(r,reach)+2};
      clearance=gap;
      if(gap>=18){landCombatSlots.set(f,best);return best}
    }
  }
  if(best)landCombatSlots.set(f,best);
  else landCombatSlots.delete(f);
  return best;
}
function approachLandTarget(o,f,target,speed,dt,rangedRange=0){
  const s=landCombatSlot(o,f,target,rangedRange);
  const d=Math.hypot(f.x-target.x,f.y-target.y);
  const range=s?.range || rangedRange || combatRadius(f)+combatRadius(target)+5;
  // 火枪手在后排停步，近身遇敌时仍能开火，不无限退向海岸。
  if(rangedRange && d<=range-1) return range;
  // 双方互相锁定时由进攻者就地迎击，避免两人追逐彼此身后的空位。
  if(f.beastUnit && d<=range && (target.isCaptain || target.target===f)) return range;
  const x=target.x+(s?.dx||0),y=target.y+(s?.dy||0);
  if(!s && d<=range)return range;
  // 末段直接跟随移动的槽位，绕岛时仍由陆地寻路负责。
  if(d<range+28 && workSegmentClear(o,f.x,f.y,x,y)){
    f.route=null;
    const len=Math.hypot(x-f.x,y-f.y),k=Math.min(1,speed*dt/(len||1));
    f.x+=(x-f.x)*k;f.y+=(y-f.y)*k;
  }else{
    moveTo(f,x,y,speed,dt,o);
  }
  return range;
}

function islandBeastStats(o){
  const stats=beastGrowthStats();
  if(!o.ring || o.ring===1)return stats;
  const factor=1+.12*(o.ring-1);
  return {...stats,hp:Math.round(stats.hp*factor),dmg:stats.dmg*factor};
}
function updateBeasts(dt){
  flushDeferredTutorialBeasts();
  for(const o of islands){
  const isDocked = state.docked === o;
  const defenders = isDocked ? crew.concat(o.garrisonCrew || []) : (o.garrisonCrew || []);
  const hasRaiders = o.beasts.some(b => b.isRaider && b.hp > 0);
  const hasActiveCampGuards = o.beasts.some(b => b.isCampPirate && b.hp > 0 && (b.aggro || b.provokeT > 0));
  if(!isDocked && !defenders.length && !hasRaiders && !hasActiveCampGuards) continue;
  const foes = o.boss ? o.beasts.concat([o.boss]) : o.beasts;
  for(const b of foes){
    if(b.isCampPirate){
      if(b.hp <= 0) continue;
      updateCampPirateGuard(o, b, defenders, dt);
      continue;
    }
    if(!insideIsland(o,b.x,b.y)){const p=sampleOn(o,8);b.x=p.x;b.y=p.y;b.tx=p.x;b.ty=p.y}
    if(!Number.isFinite(b.tx)||!Number.isFinite(b.ty)||!insideIsland(o,b.tx,b.ty)){b.tx=b.x;b.ty=b.y}
    const boss = !!b.isBoss;
    const finalBoss = !!b.isFinal;
    const bs = !boss && !b.isRaider ? islandBeastStats(o) : null;
    if(bs){
      const previous=b.maxHp ?? (o.ring ? 4 : bs.hp);
      if(b.hp > 0 && bs.hp > previous) b.hp += bs.hp-previous;
      b.maxHp = bs.hp; b.growth = bs.g;
    }
    // Boss 与登岛海盗主动索敌；普通陆兽随成长平滑提高警戒与追击
    const aggroR = (b.isRaider || boss) ? 100000 : bs.aggro;
    const enraged = finalBoss && b.hp < b.maxHp*0.35;
    const chaseSp = b.isRaider ? (b.raidSpeed || 25) : boss ? (finalBoss ? 24 : 16)*(enraged ? 1.35 : 1) : bs.speed;
    const biteDmg = b.isRaider ? (b.raiderDmg || 3) : boss ? (finalBoss ? 13+2*(b.phase||1) : 5) : bs.dmg;
    if(b.isBoss && isDocked) islandBossSkills(b, o, dt);
    if(b.hp <= 0){
      if(b.isRaider) continue;
      b.respawnT -= dt;
      if(b.respawnT <= 0){
        const p = sampleOn(o, 10);
        b.x = p.x; b.y = p.y; b.tx = p.x; b.ty = p.y;
        b.hp = boss ? b.maxHp : (b.maxHp || bs.hp); b.aggro = false; b.wt = 0; b.cool = 0;
        if(boss) banner(b.isFinal ? '👑 深渊之主再次苏醒了！' : '👑 巨兽回来了！');
      }
      continue;
    }
    b.cool -= dt;
    b.beastUnit = true;
    if(b.provokeT > 0) b.provokeT = Math.max(0, b.provokeT - dt);
    if(b.isRaider && updateRaiderBuildingAttack(o,b,defenders,dt,biteDmg,chaseSp)) continue;
    // 深渊之主：周期性掀起巨浪，范围伤害所有靠近的船员
    if(finalBoss && b.aggro){
      b.slamT = (b.slamT === undefined ? 4 : b.slamT) - dt;
      if(b.slamT <= 0){
        b.slamT = 5.5;
        const victims = defenders.filter(c => !c.hidden && c.hp > 0 &&
          Math.hypot(c.x-b.x, c.y-b.y) < 48);
        if(victims.length){
          flashes.push({x:b.x, y:b.y, r:48, life:0.7, color:'190,90,255'});
          SFX.play('breach');
          for(const v of victims){
            const dmg = Math.max(2, 11+2*(b.phase||1) - crewDefense(v));
            v.hp -= dmg;
            floatText(v.x, v.y-10, '深渊震荡', '#c27bff');
            if(v.hp <= 0) killCrewInCombat(v,b);
          }
          banner('🌊 深渊之主掀起巨浪！五名船员必须顶住');
        }
      }
    }
    const memR = (b.isRaider || boss) ? aggroR : bs.memory;
    let target = null, best = (b.provokeT > 0 ? Math.max(memR, 190) : (b.aggro ? memR : aggroR));
    if(b.cool <= 0){
      for(const c of defenders){
        if(c.hp <= 0 || c.delay > 0 || c.hidden || c.aboard || c.st === 'aboard') continue;
        if(c.st !== 'work' && c.st !== 'shore' && c.st !== 'gather' && c.st !== 'wait' && c.st !== 'fight' && c.st !== 'toPickup' && c.st !== 'flee' && c.st !== 'boat' && c.st !== 'rest') continue;
        if(!b.isRaider && !insideIsland(o, c.x, c.y)) continue;
        const d = Math.hypot(c.x-b.x, c.y-b.y),role=crewRole(c);
        let score=d*(c === b.target ? .65 : 1);if((boss||b.isRaider)&&role==='guard')score*=.45;else if(finalBoss&&crewWeapon(c)&&crewWeapon(c).type==='musket')score*=.7;
        if(score < best){ best = score; target = c; }
      }
    }
    if(b.coverT > 0){
      b.coverT -= dt;
      const cv = b.coverTarget;
      if(cv && cv.hp > 0 && cv.st === 'fight' && cv.target === b && defenders.indexOf(cv) >= 0) target = cv;
      else { b.coverTarget = null; b.coverVictim = null; b.coverT = 0; }
    }
    if(target){
      b.aggro = true;
      b.target = target;
      b.flip = target.x < b.x ? -1 : 1;
      const d = Math.hypot(target.x-b.x, target.y-b.y);
      const reach=approachLandTarget(o,b,target,chaseSp,dt);
      if(b.crossing && !b.isRaider){ b.crossing = false; b.route = null; b.cool = 2; b.wt = 0; continue; }
      if(target.hp <= 0) continue;
      const worker=!boss && !b.isRaider && isDocked && !target.isCaptain && crew.includes(target) &&
        ['shore','gather','wait','toPickup','boat','work'].includes(target.st);
      if(!worker && !b.isRaider && target.st !== 'fight' && d <= Math.max(16, reach) && !target.carry){ target.target = b; target.st = 'fight'; }
      else if(b.isRaider && (target.st === 'work' || target.st === 'shore' || target.st === 'gather' || target.st === 'toPickup' || target.st === 'boat' || target.st === 'rest')){ target.target = b; target.st = 'fight'; }
      b.atkT -= dt;
      if(d <= reach && b.atkT <= 0){
        b.atkT = b.isRaider ? 1.0-0.1*(b.growth || 0) : boss ? (finalBoss ? 1.15 : 1.4) : 0.9-0.15*bs.g;
        const dmg = Math.max(1, Math.round(biteDmg) - crewDefense(target));
        target.hp -= dmg;
        flashes.push({x: target.x, y: target.y, r: 2, life: 0.15, color: '255,80,80'});
        if(target.hp <= 0){ killCrewInCombat(target,b); }
        else {
          // 骨折只保留给非战斗伤员；fight 状态不会自动 injured/rest
          const fracCh = target.st === 'fight' || (worker && !target.carry) || finalBoss || b.isRaider ? 0 : boss ? 0.22 : 0.13;
          if(fracCh > 0 && fractureCd <= 0 && Math.random() < fracCh){
            fractureCd = 7;
            target.st = 'injured'; target.t = 30;
            target.carry = null; target.target = null;
            floatText(target.x, target.y - 14, '🦴 骨折！30s', '#ffc857');
            banner('🦴 一名船员被野兽咬成骨折，30 秒内不能移动和工作！');
            SFX.play('eventBad');
          }else if(worker){
            workerDefense.set(target,b);
            target.target=b;target.st='fight';target.route=null;target.crossing=false;
          }
        }
      }
    } else {
      b.aggro = false;
      b.wt -= dt;
      if(b.wt <= 0){
        let p = null;
        for(let k = 0; k < 16; k++){
          const a = rnd(0, Math.PI*2), r = rnd(25, 85), q = {x: b.x + Math.cos(a)*r, y: b.y + Math.sin(a)*r};
          if(insideIsland(o, q.x, q.y)){ p = q; break; }
        }
        if(!p) p = sampleOn(o, 10);
        b.tx = p.x; b.ty = p.y; b.wt = rnd(2, 4.5); b.route = null; b.crossing = false;
      }
      const d = Math.hypot(b.tx-b.x, b.ty-b.y);
      if(d > 2){
        b.flip = b.tx < b.x ? -1 : 1;
        moveTo(b, b.tx, b.ty, b.isRaider ? (b.raidSpeed || 25)*0.6 : boss ? 12 : 14, dt, o);
        if(b.crossing){ b.crossing = false; b.route = null; b.wt = 0; }
      }else b.wt = Math.min(b.wt, 0.2);
    }
  }
  const active=foes.filter(b=>b.hp>0 && b.aggro);
  if(active.length){
    for(const c of defenders)if((c.st==='fight'||c.isCaptain) && c.hp>0 && !c.hidden && !c.aboard &&
      insideIsland(o,c.x,c.y))active.push(c);
    separateCombatants(active,dt,o);
  }
  }
}

