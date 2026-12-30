function formationY(i,n){ return n===1 ? 38 : 12+i*52/(n-1); }
function makeBattleTeam(team){
  const n=team.length;
  const ours = [];
  for(let i = 0; i < n; i++){
    const c = {idx: team[i].idx, x: boat.x, y: boat.y};
    const maxHp = crewMaxHp(c), w = crewWeapon(c);
    ours.push({c, originalIdx:c.idx, side: 0, hp: maxHp, maxHp, atkT: rnd(0.25, 0.75),
      cd: crewAtkCd(c), range: Math.min(54, Math.max(9, crewAtkRange(c)*0.65)),
      ranged: isRangedWeapon(w), speed: 18,
      x: isRangedWeapon(w)?12:22+(i%2)*10, y: formationY(i, n), flash: 0, lunge: 0});
  }
  return ours;
}
function startBoarding(p){
  if(boarding || !p || p.hp <= 0) return;
  const kindN = p.kind.id === 'galleon' ? 5 : 3;
  // 出海时船员是抽象的：按当前船上人数组队，装备仍读 state.equip
  const team = availableFighters().slice(0,5), n=team.length;
  if(n <= 0){
    const stealTxt = [];
    for(const k of ['wood', 'food', 'water']){
      const amt = Math.min(30, Math.floor(state.res[k]*0.1));
      if(amt > 0){ state.res[k] -= amt; stealTxt.push(RES_CN[k] + '-' + amt); }
    }
    banner('☠ 船上无人抵抗！' + (stealTxt.length ? '海盗抢走 ' + stealTxt.join(' ') + ' 后离开' : '海盗搜刮一番后离开'));
    if(window.__dbgLog) window.__dbgLog('board-empty-steal');
    p.retreat = true;
    save();
    return;
  }
  const ours=makeBattleTeam(team);
  const boardG = p.growth === undefined ? threatGrowth() : p.growth;
  const enemyHp = Math.round((p.event ? 30 : (kindN === 5 ? 26 : 20))*(0.75+0.5*boardG));
  const enemyAtk = (kindN >= 5 ? 5 : 4)*(0.25+0.95*boardG);
  boarding = {
    p, ours, kindN, orders:[],
    enemies: Array.from({length: kindN}, (_, i) => ({
      side: 1, hp: enemyHp, maxHp: enemyHp, atk: enemyAtk, growth: boardG,
      atkT: rnd(0.25, 0.75), cd: i%3 === 2 ? 1.15 : (p.event ? 0.78 : 0.86),
      range: i%3 === 2 ? 42 : 9, ranged: i%3 === 2, speed: 15,
      x: i%3===2?220:208-(i%2)*10, y: formationY(i, kindN), flash: 0, lunge: 0
    })),
    shots: [], texts: [], intro: 1.4, t: 0, result: null, resultT: 0
  };
  p.boarding = true;
  p.hook = null;
  if(window.__dbgLog) window.__dbgLog('board ' + ours.length + 'v' + kindN);
  banner('⚔ 跳板搭接！' + ours.length + 'v' + kindN + ' 甲板战：船员会自动走位，装备与人数决定胜负');
  SFX.play('pirate');
}
function queueBoardingEnd(win){
  if(!boarding || boarding.result) return;
  if(boarding.caveRun || boarding.cave)settleBattleFalls(boarding);
  boarding.result = win ? 'win' : 'lose';
  boarding.resultT = 1.6;
  boarding.shots.length = 0;
}
// 每边按队列顺序占用各目标的巷位，前排从中线向两翼展开，后排保留原射程。
function arenaCombatSlot(f,tgt,lanes,laneY){
  let used=lanes.get(tgt);
  if(!used){used=[];lanes.set(tgt,used)}
  const dir=f.side?1:-1,body=combatRadius(f)+combatRadius(tgt);
  const stand=f.ranged?f.range-1:body+6;
  const center=Math.max(17,Math.min(64,tgt.y));
  let best,score=Infinity;
  // 狭角处同侧容不下五人时，加一列错开的落点。
  for(const row of [0,1])for(const offset of [0,-16,16,-30,30]){
    const y=Math.max(14,Math.min(71,center+offset+row*8)),dy=y-tgt.y;
    if(Math.abs(dy)>(f.ranged?f.range*.45:31))continue;
    const depth=Math.sqrt(Math.max(13*13,stand*stand-dy*dy))+(f.ranged?-14:14)*row;
    if(depth<10 || !f.ranged && row && Math.hypot(depth,dy)>stand+16)continue;
    // 逼到舷边时改从另一侧接近，不把巷位压在同一边界点上。
    const x=tgt.x+dir*depth<5 || tgt.x+dir*depth>225?tgt.x-dir*depth:tgt.x+dir*depth;
    const gap=used.reduce((d,q)=>Math.min(d,Math.hypot(x-q.x,y-q.y)),Infinity);
    const cost=Math.max(0,15-gap)*100+Math.abs(laneY-y)+Math.abs(dy)*.4+row*60;
    if(cost<score){score=cost;best={x,y}}
  }
  used.push(best);
  return best;
}
function updateBoarding(dt){
  if(!boarding) return;
  const b = boarding;
  if(b.cave)updateCaveMedkit();
  const atSea=!b.cave && !b.caveRun;
  if(atSea && (pirates.indexOf(b.p) < 0 || b.p.hp <= 0)){ boarding = null; boatStatus.tether = null; return; }
  if(b.result){
    b.resultT -= dt;
    if(b.resultT <= 0) endBoarding(b.result === 'win');
    return;
  }
  if(b.intro > 0){ b.intro -= dt; return; }
  b.t += dt;
  const ourAlive = b.ours.filter(o => o.hp > 0);
  const enAlive = b.enemies.filter(o => o.hp > 0);
  if(!enAlive.length){ queueBoardingEnd(true); return; }
  if(!ourAlive.length){ queueBoardingEnd(false); return; }
  if(atSea && ourAlive.length <= Math.max(1, Math.floor(b.ours.length*0.25)) && enAlive.length > ourAlive.length){
    queueBoardingEnd(false); return;
  }
  if(b.t >= 45){
    const ourSum = ourAlive.reduce((s, o) => s + o.hp, 0);
    const enSum = enAlive.reduce((s, o) => s + o.hp, 0);
    queueBoardingEnd(atSea && ourSum >= enSum);
    return;
  }
  for(const f of b.ours.concat(b.enemies)){
    f.flash = Math.max(0, f.flash - dt);
    f.lunge = Math.max(0, f.lunge - dt);
  }
  for(const side of [0, 1]){
    const lanes=new Map();
    const fighters = side === 0 ? ourAlive : enAlive;
    const foes = side === 0 ? enAlive : ourAlive;
    for(const [i,f] of fighters.entries()){
      if(f.hp<=0) continue;
      const priority=side===0 && liveOrders(b)[0];
      // 守卫本体体型大，被前排挡住时就近出击，避免一直追逐后排而无法还手。
      let tgt = priority || (!f.guardian && f.target && f.target.hp>0 && foes.includes(f.target) ? f.target : null);
      if(priority) f.target=priority;
      if(!tgt){
        let bd = Infinity;
        for(const e of foes){
          if(e.hp<=0) continue;
          const d = Math.hypot(e.x-f.x, e.y-f.y);
          if(d < bd){ bd = d; tgt = e; }
        }
        f.target = tgt;
      }
      if(!tgt) continue;
      const dx = tgt.x-f.x, dy = tgt.y-f.y, d = Math.max(0.001, Math.hypot(dx, dy));
      const lane=fighters.length===1?tgt.y:7+62*i/(fighters.length-1);
      const slot=arenaCombatSlot(f,tgt,lanes,lane);
      if(!f.ranged)f.range=Math.max(combatRadius(f)+combatRadius(tgt)+9,Math.hypot(slot.x-tgt.x,slot.y-tgt.y)+3);
      if(!f.ranged || d>f.range){
        const sx=slot.x-f.x,sy=slot.y-f.y,k=Math.min(1,f.speed*dt/(Math.hypot(sx,sy)||1));
        f.x+=sx*k;f.y+=sy*k;
      }
      if(d<=f.range+1e-6){
        f.atkT -= dt;
        if(f.atkT <= 0){
          f.atkT = f.cd;
          const dmg = side === 0 ? crewAtk(f.c) : Math.max(1, f.atk - crewDefense(tgt.c));
          const survivorFloor = atSea && side === 1 && ourAlive.length === 1 && enAlive.length > 1 ? 1 : 0;
          tgt.hp = Math.max(survivorFloor, tgt.hp - dmg);
          tgt.flash = 0.2;
          if(!atSea && side===1 && tgt.hp<=0)settleBattleFalls(b);
          const water=side===0 && crewWeapon(f.c)?.type==='watergun';
          if(f.ranged){
            const shot={x:f.x,y:f.y,tx:tgt.x,ty:tgt.y+(tgt.guardian?monsterBody(tgt).cy+4:0),life:.18,max:.18,side};
            if(water){shot.water=true;SFX.play('splash')}
            b.shots.push(shot);
            if(!f.kind && !f.guardian && !f.offspring)markMusketShot(f,shot,dx,dy);
          }else f.lunge = 0.2;
          if(!water && Math.random() < 0.25) SFX.play('hit');
        }
      }
    }
  }
  separateCombatants(ourAlive.concat(enAlive).filter(f=>f.hp>0),dt);
  for(let i=b.shots.length-1;i>=0;i--){ b.shots[i].life -= dt; if(b.shots[i].life <= 0) b.shots.splice(i,1); }
  for(let i=b.texts.length-1;i>=0;i--){
    const ft = b.texts[i]; ft.life -= dt; ft.y -= dt*5;
    if(ft.life <= 0) b.texts.splice(i,1);
  }
}
function endBoarding(win){
  if(boarding.caveRun) return finishCaveBattle(win);
  if(boarding.cave) return finishGuardianFight(win);
  const p = boarding.p;
  if(window.__dbgLog) window.__dbgLog(win ? 'end-win' : 'end-lose');
  settleBattleFalls(boarding);
  const losses=battleLossText(boarding);
  const casualtyTxt=losses?'，'+losses:'';
  if(win){
    banner('⚔ 接舷战胜利！' + (p.event ? '黑帆' : '') + '海盗船受创撤退' + casualtyTxt + '！');
    p.retreat = true;
    p.hp = Math.min(p.hp, 1);
    spawnCrate(p.x, p.y, 1);
  } else {
    const hullRatio = p.event ? 0.45 : (p.kind.id === 'galleon' ? 0.40 : 0.30);
    const stealTxt = [];
    for(const k of ['wood', 'food', 'water']){
      const amt = Math.min(30, Math.floor(state.res[k]*0.1));
      if(amt > 0){ state.res[k] -= amt; stealTxt.push(RES_CN[k] + '-' + amt); }
    }
    const hullDamage = damageBoat(Math.ceil(maxHp()*hullRatio), '海盗接舷破坏', 0.35);
    if(!boarding)return; // 沉船已结束接舷并停靠，不能再挂上战败减速。
    banner('⚔ 接舷战败！船体耐久-' + hullDamage + '，幸存船员撤回舱内。' + (stealTxt.length ? '海盗抢走 ' + stealTxt.join(' ') : '海盗离开了') +
      casualtyTxt);
    crewSlowT = Math.max(crewSlowT, 10);
    p.retreat = true;
  }
  p.boarding = false;
  if(boarding.cancelRoute)cancelAutoNav(true);
  boarding = null;
  save();
}
