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
    const bs = !boss && !b.isRaider ? beastGrowthStats() : null;
    if(bs){
      if(b.hp > 0 && b.maxHp && bs.hp > b.maxHp) b.hp += bs.hp-b.maxHp;
      b.maxHp = bs.hp; b.growth = bs.g;
    }
    // Boss 与登岛海盗主动索敌；普通陆兽随成长平滑提高警戒与追击
    const aggroR = (b.isRaider || boss) ? 100000 : bs.aggro;
    const enraged = finalBoss && b.hp < b.maxHp*0.35;
    const chaseSp = b.isRaider ? (b.raidSpeed || 25) : boss ? (finalBoss ? 24 : 16)*(enraged ? 1.35 : 1) : bs.speed;
    const biteDmg = b.isRaider ? (b.raiderDmg || 3) : boss ? (finalBoss ? 11+2*(b.phase||1) : 5) : bs.dmg;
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
            const dmg = Math.max(2, 10+2*(b.phase||1) - crewDefense(v));
            v.hp -= dmg;
            floatText(v.x, v.y-10, '深渊震荡 -' + dmg, '#c27bff');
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
      const reach = b.isRaider ? 6+2*(b.growth || 0) : boss ? 6 : 4+2*bs.g;
      if(d > Math.max(1.5, reach * 0.75)) moveTo(b, target.x, target.y, chaseSp, dt, o);
      if(b.crossing && !b.isRaider){ b.crossing = false; b.route = null; b.cool = 2; b.wt = 0; continue; }
      if(target.hp <= 0) continue;
      if(!b.isRaider && target.st !== 'fight' && d <= Math.max(16, reach + 8) && !target.carry){ target.target = b; target.st = 'fight'; }
      else if(b.isRaider && (target.st === 'work' || target.st === 'shore' || target.st === 'gather' || target.st === 'toPickup' || target.st === 'boat' || target.st === 'rest')){ target.target = b; target.st = 'fight'; }
      b.atkT -= dt;
      if(d < (b.isRaider ? 6+2*(b.growth || 0) : boss ? 6 : 4+2*bs.g) && b.atkT <= 0){
        b.atkT = b.isRaider ? 1.0-0.1*(b.growth || 0) : boss ? (finalBoss ? 1.15 : 1.4) : 0.9-0.15*bs.g;
        const dmg = Math.max(1, Math.round(biteDmg) - crewDefense(target));
        target.hp -= dmg;
        floatText(target.x, target.y-10, '-' + dmg, '#ff6a6a');
        flashes.push({x: target.x, y: target.y, r: 2, life: 0.15, color: '255,80,80'});
        if(target.hp <= 0){ killCrewInCombat(target,b); }
        else {
          // 骨折只保留给非战斗伤员；fight 状态不会自动 injured/rest
          const fracCh = target.st === 'fight' || finalBoss || b.isRaider ? 0 : boss ? 0.22 : 0.13;
          if(fracCh > 0 && fractureCd <= 0 && Math.random() < fracCh){
            fractureCd = 7;
            target.st = 'injured'; target.t = 30;
            target.carry = null; target.target = null;
            floatText(target.x, target.y - 14, '🦴 骨折！30s', '#ffc857');
            banner('🦴 一名船员被野兽咬成骨折，30 秒内不能移动和工作！');
            SFX.play('eventBad');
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
  }
}

