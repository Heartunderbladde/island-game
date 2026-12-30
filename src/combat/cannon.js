function monsterInSight(m,x,y){
  if(m.submergeT)return false;
  const body=monsterBody(m);
  return Math.hypot(m.x-x,m.y+body.cy-y)<body.r;
}
function updateCannonballs(dt){
  tickCannonBursts(dt);
  cannonT = Math.max(0, cannonT - dt);
  updateAutoFire();
  lastFireT = Math.max(0, lastFireT - dt);
  for(let i=cannonballs.length-1; i>=0; i--){
    const ball = cannonballs[i];
    const s = ball.speed * dt;
    ball.x += ball.dx * s; ball.y += ball.dy * s;
    ball.traveled += s;
    if(hitTutorialBuoy(ball.x,ball.y)){ cannonballs.splice(i,1); continue; }
    let hit = null, hitIsland = null;
    for(const p of pirates){if(p.hp>0&&Math.hypot(p.x-ball.x,p.y-ball.y)<8){hit=p;break}}
    if(!hit&&seaMonsterTargetable(monster)&&monsterInSight(monster,ball.x,ball.y))hit=monster;
    if(!hit){
      for(const o of islands){
        for(const b of o.beasts){if(b.hp>0&&Math.hypot(b.x-ball.x,b.y-ball.y)<6){hit=b;hitIsland=o;break}}
        if(!hit && o.pirateBase){
          const cb = o.campBuildings.find(b => b.hp > 0 && Math.hypot(b.x-ball.x,b.y-ball.y)<10);
          if(cb){ hit=cb; hitIsland=o; }
        }
        if(!hit&&o.boss&&o.boss.hp>0&&monsterInSight(o.boss,ball.x,ball.y)){hit=o.boss;hitIsland=o}
        if(hit)break;
      }
    }
    if(hit){
      if(hit.isCampBuilding){
        damageCampBuilding(hitIsland,hit,cannonDmg(),null);
        cannonBurst('stone',ball.x,ball.y,{lethal:hit.hp<=0});
        cannonballs.splice(i,1);
        continue;
      }
      const dealt = hit.isMonster ? monsterHitDamage(hit, cannonDmg(), false) : hit.isPirate ? pirateCannonDamage(hit,cannonDmg()) : hit.isFinal ? finalBossDamage(hit,cannonDmg(),'cannon') : cannonDmg();
      hit.hp -= dealt;
      if(hitIsland && !hit.isPirate && !hit.isMonster && hit.hp > 0){ hit.aggro = true; hit.provokeT = 10; }
      cannonHitFeedback(hit,dealt,ball.x,ball.y);
      if(hit.hp <= 0){
        sparkBurst(hit.x,hit.y,'#ff9a3a',20);flashes.push({x:hit.x,y:hit.y,r:14,life:0.5,color:'255,140,70'});
        if(hit.isPirate) sinkPirate(hit);
        else if(hit.isMonster) killMonster();
        else beastDeath(hitIsland, hit);
        SFX.play('goal');
      }
      cannonballs.splice(i, 1);
      continue;
    }
    if(ball.traveled >= ball.range){
      flashes.push({x: ball.x, y: ball.y, r: 5, life: 0.3, color: '140,220,255'});
      cannonBurst('water',ball.x,ball.y);
      SFX.play('splash');
      cannonballs.splice(i, 1);
    }
  }
}
