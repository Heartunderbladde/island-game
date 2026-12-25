function formationY(i,n){ return n===1 ? 38 : 12+i*52/(n-1); }
function makeBattleTeam(team){
  const n=team.length;
  const ours = [];
  for(let i = 0; i < n; i++){
    const c = {idx: team[i].idx, x: boat.x, y: boat.y};
    const maxHp = crewMaxHp(c), w = crewWeapon(c);
    ours.push({c, side: 0, hp: maxHp, maxHp, atkT: rnd(0.25, 0.75),
      cd: crewAtkCd(c), range: Math.min(54, Math.max(9, crewAtkRange(c)*0.65)),
      ranged: !!(w && w.type === 'musket'), speed: 18,
      x: 22 + (i%2)*10, y: formationY(i, n), flash: 0, lunge: 0});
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
      x: 208 - (i%2)*10, y: formationY(i, kindN), flash: 0, lunge: 0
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
  boarding.result = win ? 'win' : 'lose';
  boarding.resultT = 1.6;
  boarding.shots.length = 0;
}
function updateBoarding(dt){
  if(!boarding) return;
  const b = boarding;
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
    const fighters = side === 0 ? ourAlive : enAlive;
    const foes = side === 0 ? enAlive : ourAlive;
    for(const f of fighters){
      if(f.hp<=0) continue;
      const priority=side===0 && liveOrders(b)[0];
      let tgt = priority || (f.target && f.target.hp>0 && foes.includes(f.target) ? f.target : null);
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
      // 普通洞穴内的近战可能刚好停在射程边缘，容忍浮点误差。
      if(d > f.range+(b.caveRun?1e-6:0)){
        const sp = Math.min(d-f.range, f.speed*dt);
        f.x += dx/d*sp; f.y += dy/d*sp;
        f.x = Math.max(5, Math.min(225, f.x));
        f.y = Math.max(5, Math.min(71, f.y));
      } else {
        f.atkT -= dt;
        if(f.atkT <= 0){
          f.atkT = f.cd;
          const dmg = side === 0 ? crewAtk(f.c) : Math.max(1, f.atk - crewDefense(tgt.c));
          const survivorFloor = atSea && side === 1 && ourAlive.length === 1 && enAlive.length > 1 ? 1 : 0;
          tgt.hp = Math.max(survivorFloor, tgt.hp - dmg);
          tgt.flash = 0.2;
          if(f.ranged){
            const shot={x:f.x,y:f.y,tx:tgt.x,ty:tgt.y,life:.18,max:.18,side};
            b.shots.push(shot);
            if(!f.kind && !f.guardian)markMusketShot(f,shot,dx,dy);
          }else f.lunge = 0.2;
          b.texts.push({x: tgt.x, y: tgt.y-8, text: '-' + dmg, life: 0.7, color: side === 0 ? '#ffd94a' : '#ff8f8f'});
          if(Math.random() < 0.25) SFX.play('hit');
        }
      }
    }
  }
  // 轻量队形分离，避免近战全部叠在同一点；仍允许隔着跳板互相攻击
  const standing = ourAlive.concat(enAlive);
  for(let i=0;i<standing.length;i++) for(let j=i+1;j<standing.length;j++){
    const a=standing[i], c=standing[j];
    let dx=c.x-a.x, dy=c.y-a.y, d=Math.hypot(dx,dy);
    if(d < 7){
      if(d < 0.01){dx=(i%2?1:-1);dy=(j%2?1:-1);d=Math.hypot(dx,dy)}
      const push=(7-d)*0.12, nx=dx/d, ny=dy/d;
      a.x-=nx*push;a.y-=ny*push;c.x+=nx*push;c.y+=ny*push;
      a.y=Math.max(5,Math.min(71,a.y));c.y=Math.max(5,Math.min(71,c.y));
    }
  }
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
  const down = boarding.ours.filter(o => o.hp <= 0).length;
  const casualties = boarding.ours.filter(o => o.hp <= 0 && o.c.idx > 0).length;
  if(casualties){
    crewDied(casualties);
    state.stats.crewLost = (state.stats.crewLost || 0) + casualties;
  }
  const casualtyTxt = casualties ? '，' + casualties + ' 名船员战死' : '';
  if(win){
    banner('⚔ 接舷战胜利！' + (p.event ? '黑帆' : '') + '海盗船受创撤退' + casualtyTxt + '！');
    p.retreat = true;
    p.hp = Math.min(p.hp, 1);
    spawnCrate(p.x, p.y, 1);
    if(down > 0){
      // 挂彩船员只是受挫：短暂效率下降，绝不永久减员
      crewSlowT = Math.max(crewSlowT, 6);
      floatText(boat.x, boat.y - 12, down + ' 名船员挂彩（短暂效率下降）', '#ff8f8f');
    }
  } else {
    const hullRatio = p.event ? 0.45 : (p.kind.id === 'galleon' ? 0.40 : 0.30);
    const hullDamage = damageBoat(Math.ceil(maxHp()*hullRatio), '海盗接舷破坏', 0.35);
    const stealTxt = [];
    for(const k of ['wood', 'food', 'water']){
      const amt = Math.min(30, Math.floor(state.res[k]*0.1));
      if(amt > 0){ state.res[k] -= amt; stealTxt.push(RES_CN[k] + '-' + amt); }
    }
    banner('⚔ 接舷战败！船体耐久-' + hullDamage + '，幸存船员撤回舱内。' + (stealTxt.length ? '海盗抢走 ' + stealTxt.join(' ') : '海盗离开了') +
      casualtyTxt + (down > 0 ? '，' + down + ' 名船员挂彩' : ''));
    crewSlowT = Math.max(crewSlowT, 10);
    p.retreat = true;
  }
  p.boarding = false;
  boarding = null;
  save();
}
