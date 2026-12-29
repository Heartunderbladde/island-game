// ================= 事件导演与解锁激励 =================
// ---- 数据模型（存档字段） ----
function defaultEv(){
  return {
    nextT: rnd(45, 65),        // 导演倒计时（不存档）
    active: null,              // 活动卡片（不存档）
    omenDay: 0, omenId: null, lastOmenId: null,
    seen: {}, cool: {},        // 事件次数 / 冷却到哪天
    lastId: null, lastFamily: null,
    crewGained: 0,             // 事件船员（硬上限3）
    claims: {},                // 人口里程碑领取
    piratePeaceUntil: 0,       // 海盗和平到第几天
    challenge: {lastDay: -1, nextDay: 4, count: 0, firstDone: false}
  };
}
let ev = defaultEv();

// ---- 幕（按总船员数） ----
const EV_ACT_MIN = [2, 5, 15, 25, 40];
function evAct(){
  const c = crewCount();
  let a = 1;
  for(let i=0;i<EV_ACT_MIN.length;i++) if(c >= EV_ACT_MIN[i]) a = i+1;
  return a;
}
const EV_FAMILY_W = {
  1: {supply: 50, people: 50, trade: 0,  opportunity: 0,  challenge: 0},
  2: {supply: 35, people: 20, trade: 25, opportunity: 15, challenge: 5},
  3: {supply: 25, people: 10, trade: 25, opportunity: 20, challenge: 20},
  4: {supply: 20, people: 0,  trade: 20, opportunity: 25, challenge: 35},
  5: {supply: 15, people: 0,  trade: 15, opportunity: 25, challenge: 45}
};
const EV_INTERVAL = {1: [70,100], 2: [65,95], 3: [60,90], 4: [55,85], 5: [50,80]};
function evInterval(){ const r = EV_INTERVAL[evAct()]; return rnd(r[0], r[1]); }

// ---- 今日潮讯 ----
const OMENS = {
  plenty:   {icon: '🌾', name: '丰饶的潮',   main: 'supply',      sub: {people: 1.2}},
  visitors: {icon: '🛶', name: '远客的风',   main: 'people',      sub: {trade: 1.2}},
  market:   {icon: '🧺', name: '商队日',     main: 'trade',       sub: {supply: 1.2}},
  explore:  {icon: '🗺', name: '远方的歌',   main: 'opportunity', sub: {trade: 1.2}},
  black:    {icon: '☠',  name: '黑帆的阴影', main: 'challenge',   sub: {supply: 0.85}}
};
const EV_OMEN_W = {
  1: {plenty: 60, visitors: 40, market: 0,  explore: 0,  black: 0},
  2: {plenty: 30, visitors: 20, market: 25, explore: 20, black: 5},
  3: {plenty: 20, visitors: 10, market: 25, explore: 25, black: 20},
  4: {plenty: 15, visitors: 5,  market: 20, explore: 25, black: 35},
  5: {plenty: 10, visitors: 5,  market: 15, explore: 25, black: 45}
};
function weightedPick(w){
  let total = 0;
  for(const k in w) total += Math.max(0, w[k]);
  if(total <= 0) return null;
  let r = Math.random() * total;
  for(const k in w){
    r -= Math.max(0, w[k]);
    if(r <= 0) return k;
  }
  return Object.keys(w)[0];
}
function omenEligible(id){
  if(id === 'market') return evAct() >= 2;
  if(id === 'explore') return familyHasEvents('opportunity');
  if(id === 'black') return challengeAvailable();
  return true;
}
function rollOmen(){
  const w = Object.assign({}, EV_OMEN_W[evAct()]);
  for(const k of Object.keys(w)) if(!omenEligible(k)) w[k] = 0;
  if(ev.lastOmenId && w[ev.lastOmenId]) w[ev.lastOmenId] *= 0.35;
  ev.lastOmenId = ev.omenId;
  ev.omenId = weightedPick(w);
  ev.omenDay = day;
  queueOmenTitle();
  save();
}

// ---- 暂停条件 ----
function bossFight(){
  return !!(state.docked && state.docked.boss && state.docked.boss.hp > 0);
}
function evPaused(cruising=false){
  return over || pirates.length > 0 || (monster && monster.state === 'active') ||
         bossFight() || (!cruising && (upOpen || gearOpen || loreOpen || techOpen));
}
function piratePeaceActive(){ return day < ev.piratePeaceUntil; }

// ---- 挑战窗口（v2.9 启用，结构先就位） ----
function challengeAvailable(){
  return day >= 4 && evAct() >= 2 && day >= ev.challenge.nextDay &&
         !piratePeaceActive() && pirates.length === 0 &&
         !(monster && monster.state === 'active') && !bossFight() &&
         familyHasEvents('challenge');
}
function challengeForced(){
  // 首个挑战保底：day>=6 且从未给出过
  return !ev.challenge.firstDone && day >= 6 && evAct() >= 2 &&
         pirates.length === 0 && !bossFight() && familyHasEvents('challenge') &&
         !piratePeaceActive();
}
function challengeOverdue(){
  // 窗口开放超 2 天未给出 → 强制
  return ev.challenge.firstDone && day >= ev.challenge.nextDay + 2 &&
         evAct() >= 2 && pirates.length === 0 && !bossFight() &&
         familyHasEvents('challenge') && !piratePeaceActive();
}

// ---- 事件库（v2.8：E1–E5） ----
const EVENT_RESOURCE_GROWTH = {perDay: 0.02, cap: 3};
// 生成选项时就确定数量，跨天后的提示、结算和消息共用同一份奖励。
function eventResourceReward(base){
  const {perDay,cap}=EVENT_RESOURCE_GROWTH;
  const mul=Math.min(cap,1+Math.max(0,day-1)*perDay);
  const amounts=Object.entries(base).map(([k,n])=>[k,Math.max(1,Math.round(n*mul))]);
  const text=amounts.map(([k,n])=>RES_CN[k]+' +'+n).join(' ');
  return {text, grant(message){
    for(const [k,n] of amounts) gainRes(k,n);
    toast(message+text);
  }};
}

// 事件风险：随机让一名干活船员受伤一段时间（不致死）
function evRisk(risk){
  if(!risk || Math.random() >= risk.chance) return false;
  const cands = crew.filter(c => !c.aboard && !c.hidden && c.st !== 'down' && c.st !== 'injured');
  if(!cands.length) return false;
  const c = cands[ri(0, cands.length-1)];
  c.st = 'injured';
  c.t = risk.duration;
  c.carry = null;
  c.target = null;
  toast('⚠ ' + risk.text + '（' + risk.duration + ' 秒不能工作）');
  SFX.play('eventBad');
  return true;
}
function evCrewAdd(n){
  state.up.crew = Math.min(POPULATION_CAP,state.up.crew+n);
  if(state.docked) appendAboardCrew();
  updateHUD();
  checkMilestones();
  save();
}
const EVENTS = {
  drifter: {
    family: 'people', icon: '🛟', name: '漂流者', minDay: 1, minAct: 1, maxAct: 2,
    cool: 1.5, timeLimit: 35, baseWeight: 70,
    avail(){ return ev.crewGained < 3 && (ev.seen.drifter || 0) < 2; },
    make(){
      return {
        desc: '一只破木筏漂到船边，上面有一名奄奄一息的水手。',
        choices: [
          {label: '救他上船', hint: '船员 +1 · 20%受伤', cost: {food: 2, water: 1},
           apply(){
             ev.crewGained++;
             evCrewAdd(1);
             toast('🛟 新船员加入了！（食物-2 水-1）');
             sparkBurst(boat.x, boat.y, '#6fce62', 12);
             SFX.play('eventGood');
             evRisk({chance: 0.2, duration: 20, text: '救人时有船员被木筏撞伤'});
           }},
          {label: '目送他漂走', hint: '无事发生', apply(){}}
        ],
        defaultChoice: 1
      };
    }
  },
  oldSalt: {
    family: 'people', icon: '🧓', name: '老水手', minDay: 2, minAct: 2, maxAct: 2,
    cool: 2, timeLimit: 35, baseWeight: 30,
    avail(){ return ev.crewGained < 3 && !(ev.seen.oldSalt); },
    make(){
      return {
        desc: '一位老水手划着小艇靠过来，说自己会补帆修网，只求一口热饭。',
        choices: [
          {label: '收下他', hint: '船员 +1', cost: {food: 6, water: 3, wood: 5},
           apply(){
             ev.crewGained++;
             evCrewAdd(1);
             toast('🧓 老水手留了下来，成了你的船员');
             sparkBurst(boat.x, boat.y, '#6fce62', 12);
             SFX.play('eventGood');
           }},
          {label: '婉拒', hint: '无事发生', apply(){}}
        ],
        defaultChoice: 1
      };
    }
  },
  fishing: {
    family: 'supply', icon: '🐟', name: '渔汛', minDay: 1, minAct: 1,
    cool: 2, baseWeight: 60, auto: true,
    run(){
      eventResourceReward({food:8, water:4}).grant('🐟 渔汛来了！');
      sparkBurst(boat.x, boat.y, '#4aa8e0', 12);
      SFX.play('eventGood');
    }
  },
  stranded: {
    family: 'supply', icon: '⛵', name: '搁浅渔船', minDay: 1, minAct: 1,
    cool: 2, timeLimit: 30, baseWeight: 40,
    make(){
      const timber=eventResourceReward({wood:12, fiber:4});
      const supplies=eventResourceReward({food:8, water:4});
      return {
        desc: '一艘搁浅的渔船卡在礁石上，船舱里似乎还有东西。',
        choices: [
          {label: '拆木料', hint: timber.text+' · 35%受伤',
           risk: {chance: 0.35, duration: 30, text: '拆船板时有船员被木刺扎伤'},
           apply(){
             timber.grant('⛵ 拆木料，');
             sparkBurst(boat.x, boat.y, '#8b5a2b', 10);
             SFX.play('eventGood');
             evRisk({chance: 0.35, duration: 30, text: '拆船板时有船员被木刺扎伤'});
           }},
          {label: '搜船舱', hint: supplies.text+' · 35%受伤',
           risk: {chance: 0.35, duration: 30, text: '翻船舱时有船员被礁石划伤了手'},
           apply(){
             supplies.grant('⛵ 搜船舱，');
             sparkBurst(boat.x, boat.y, '#e05a4a', 10);
             SFX.play('eventGood');
             evRisk({chance: 0.35, duration: 30, text: '翻船舱时有船员被礁石划伤了手'});
           }},
          {label: '不碰它', hint: '无事发生', apply(){}}
        ],
        defaultChoice: 2
      };
    }
  },
  trader: {
    family: 'trade', icon: '🛶', name: '岛民商队', minDay: 2, minAct: 2,
    cool: 2, timeLimit: 40, baseWeight: 100,
    make(){
      const mul = [0, 1, 1.6, 2.4, 3.2][evAct() - 1] || 3.2;
      const offers = [
        {give: {food: 10}, get: {wood: 18}},
        {give: {fiber: 8}, get: {stone: 14}},
        {give: {wood: 12}, get: {food: 8, water: 8}},
        {give: {stone: 10}, get: {fiber: 12}}
      ];
      const idx = [0,1,2,3].sort(() => Math.random() - 0.5).slice(0, 2);
      const txt = c => Object.keys(c).map(k => RES_CN[k] + Math.round(c[k]*mul)).join(' ');
      const choices = idx.map(i => {
        const of = offers[i];
        return {
          label: '以 ' + txt(of.give) + ' 换 ' + txt(of.get),
          cost: Object.keys(of.give).reduce((o,k) => (o[k] = Math.round(of.give[k]*mul), o), {}),
          apply(){
            Object.keys(of.get).forEach(k => gainRes(k, Math.round(of.get[k]*mul)));
            sparkBurst(boat.x, boat.y, '#ffd94a', 12);
            SFX.play('eventGood');
            toast('🛶 成交！' + txt(of.get) + ' 到手');
          }
        };
      });
      choices.push({label: '谢绝', hint: '无事发生', apply(){}});
      return {
        desc: '两艘独木舟靠了过来，岛民带来了交易货物。',
        choices: choices,
        defaultChoice: choices.length - 1
      };
    }
  }
};
// ---- v2.9：机遇与黑帆 ----
function findTreasureSpot(){
  for(let i=0;i<24;i++){
    const a = rnd(0, Math.PI*2), d = rnd(500, 900);
    const x = boat.x + Math.cos(a)*d, y = boat.y + Math.sin(a)*d;
    if(x < 100 || y < 100 || x > WORLD_W-100 || y > WORLD_H-100) continue;
    if(islands.some(o => Math.hypot(o.x-x, o.y-y) < o.R + 20)) continue;
    return {x, y};
  }
  return null;
}
function spawnEventFleet(comp){
  const act = evAct();
  comp = comp || (act >= 5 ? ['galleon','sloop'] : act >= 4 ? ['galleon'] : act >= 3 ? ['brig','sloop'] : ['brig']);
  comp.forEach(k => {
    const kind = PIRATE_KINDS.find(p => p.id === k);
    const {hp}=pirateGrowthStats(kind,0);
    const a = rnd(0, Math.PI*2), d = rnd(120, 200);
    pirates.push({
      x: Math.max(40, Math.min(WORLD_W-40, boat.x + Math.cos(a)*d)),
      y: Math.max(40, Math.min(WORLD_H-40, boat.y + Math.sin(a)*d)),
      hp, maxHp: hp, angle: 0, fireT: rnd(1, 2),
      seed: Math.random()*10, isPirate: true, kind: kind, size: kind.size, dmg: kind.dmg,
      speed: kind.speed, target: boat, targetIsBoat: true,
      life: 70, retreat: false, event: true, flagship: k === 'galleon'
    });
  });
  banner('🏴‍☠️ 黑帆海盗杀过来了！迎战！');
  SFX.play('eventBad');
}
EVENTS.bottle = {
  family: 'opportunity', icon: '🗺', name: '漂流瓶海图', minDay: 2, minAct: 2,
  cool: 5, timeLimit: 40, baseWeight: 50,
  avail(){ return crewCount() >= 10; },
  make(){
    const fallback=eventResourceReward({wood:8});
    return {
      desc: '浪把一只封着蜡的漂流瓶推上甲板，里面是一张手绘海图，角落写着『方舟港』。',
      choices: [
        {label: '按图寻找', hint: '标记高级宝箱（120秒）· 未找到时'+fallback.text,
         apply(){
           const spot = findTreasureSpot();
           if(spot){
             spawnCrate(spot.x, spot.y, 2, true);
             toast('🗺 海图标记了一处宝藏！金色光环处，120 秒内赶到');
           } else {
             fallback.grant('🗺 没找到宝藏，');
           }
           SFX.play('eventGood');
         }},
        {label: '算了', hint: '无事发生', apply(){}}
      ],
      defaultChoice: 1
    };
  }
};
EVENTS.tribute = {
  family: 'challenge', icon: '🏴‍☠️', name: '黑帆索贡', minDay: 4, minAct: 2,
  cool: 0, timeLimit: 40, baseWeight: 60,
  avail(){ return crewCount() >= 5; },
  make(){
    return {
      desc: '失去港口的旧海岸警卫与难民扬起了黑帆。一艘挂着黑帆的海盗船横在前方，船长要你留下买路财。',
      choices: [
        {label: '迎战', hint: '击沉旗舰有额外高级宝箱',
         apply(){ spawnEventFleet(); }},
        {label: '交贡品', cost: {wood: 15, food: 10}, hint: '→ 1天海盗和平',
         apply(){
           ev.piratePeaceUntil = day + 1;
           toast('🏴‍☠️ 黑帆满意离开，1 天内不会有海盗骚扰');
           SFX.play('eventGood');
         }}
      ],
      defaultChoice: 1
    };
  }
};
EVENTS.merchant = {
  family: 'opportunity', icon: '🚢', name: '远洋商船', minDay: 5, minAct: 3,
  cool: 6, timeLimit: 45, baseWeight: 20,
  avail(){ return crewCount() >= 20; },
  make(){
    const gearFull = state.gear.length >= 12;
    const sgearFull = state.shipGear.length >= SHIP_GEAR_CAP;
    const relicFull = !Object.keys(RELICS).some(randomRelicAvailable);
    return {
      desc: '打捞自旧世港口的货物在甲板上发亮。一艘吃水深、挂满彩旗的远洋商船靠近了你。',
      choices: [
        {label: '精选装备箱', hint: gearFull ? '装备库已满' : '→ 稀有以上装备×1',
         cost: {wood: 30, stone: 25, fiber: 15}, disabled: gearFull,
         apply(){
           const g = rollGear(2, undefined, 2);
           state.gear.push(g);
           sparkBurst(boat.x, boat.y, '#d8b4fe', 14);
           SFX.play('eventGood');
           toast('🚢 购得装备：' + g.name);
         }},
        {label: '船用装备箱', hint: sgearFull ? '船用装备库已满' : '→ 精良以上船用装备×1',
         cost: {wood: 25, stone: 30}, disabled: sgearFull,
         apply(){
           const sg = rollShipGear(2, null, 1);
           state.shipGear.push(sg);
           sparkBurst(boat.x, boat.y, '#6fb7ff', 14);
           SFX.play('eventGood');
           toast('🚢 购得船用装备：' + sg.name);
         }},
        {label: '购买遗物', hint: relicFull ? '遗物已集齐' : '→ 随机遗物×1',
         cost: {food: 20, water: 15}, disabled: relicFull,
         apply(){
           const rid = addRelic();
           if(rid){
             sparkBurst(boat.x, boat.y, '#d8b4fe', 14);
             SFX.play('eventGood');
             toast('🚢 购得遗物：' + relicGainText(rid));
           }
         }},
        {label: '离开', hint: '无事发生', apply(){}}
      ],
      defaultChoice: 3
    };
  }
};
EVENTS.fleet = {
  family: 'challenge', icon: '⚔️', name: '黑帆舰队', minDay: 8, minAct: 4,
  cool: 0, timeLimit: 45, baseWeight: 40,
  avail(){ return crewCount() >= 25; },
  make(){
    return {
      desc: '黑帆旗舰带着战船封锁了航路。',
      choices: [
        {label: '迎战', hint: '旗舰额外掉高级宝箱+遗物',
         apply(){
           const comp = evAct() >= 5 ? ['galleon','brig','brig'] : ['galleon','brig'];
           spawnEventFleet(comp);
         }},
        {label: '交贡品', cost: {wood: 30, food: 20, water: 10}, hint: '→ 2天海盗和平',
         apply(){
           ev.piratePeaceUntil = day + 2;
           toast('⚔️ 黑帆舰队满意离开，2 天内不会有海盗骚扰');
           SFX.play('eventGood');
         }},
        {label: '避其锋芒', hint: '最多失去 食物8 水8 木材8',
         apply(){
           state.res.food = Math.max(0, state.res.food - 8);
           state.res.water = Math.max(0, state.res.water - 8);
           state.res.wood = Math.max(0, state.res.wood - 8);
           toast('⚔️ 你躲开了黑帆舰队，损失了一些补给');
           SFX.play('event');
         }}
      ],
      defaultChoice: 2
    };
  }
};
EVENTS.monsterTracks = {
  family: 'opportunity', icon: '🐙', name: '海怪踪迹', minDay: 5, minAct: 3,
  cool: 5, timeLimit: 40, baseWeight: 30,
  avail(){ return crewCount() >= 15 && seaGuardians.some(t=>!state.trophies[t.id]) && !monster && !state.docked; },
  make(){
    return {
      desc: '岛民说，附近海域有海怪出没，还没拿到的战利品可能就在前面。',
      choices: [
        {label: '追踪', hint: '引来一只未击败的近场 Boss',
         apply(){
           if(spawnRoamingBoss(true)) toast('☠ 海域 Boss 被引出来了！迎战拿战利品');
           else toast('🐙 海怪没有现身');
           SFX.play('monster');
         }},
        {label: '不追', hint: '无事发生', apply(){}}
      ],
      defaultChoice: 1
    };
  }
};
function familyHasEvents(fam){
  return Object.keys(EVENTS).some(id => {
    const e = EVENTS[id];
    return e.family === fam && day >= e.minDay && evAct() >= e.minAct &&
           (!e.maxAct || evAct() <= e.maxAct) && eventReady(id);
  });
}
function eventReady(id){
  const e = EVENTS[id];
  if(ev.cool[id] && day < ev.cool[id]) return false;
  if(e.avail && !e.avail()) return false;
  return true;
}
function pickEventIn(fam){
  const w = {};
  for(const id of Object.keys(EVENTS)){
    const e = EVENTS[id];
    if(e.family !== fam) continue;
    if(day < e.minDay || evAct() < e.minAct || (e.maxAct && evAct() > e.maxAct)) continue;
    if(!eventReady(id)) continue;
    w[id] = e.baseWeight * (ev.lastId === id ? 0.25 : 1);
  }
  return weightedPick(w);
}
function pickFamily(){
  // 强制挑战优先（保底/逾期）
  if((challengeForced() || challengeOverdue()) && familyHasEvents('challenge'))
    return 'challenge';
  const base = Object.assign({}, EV_FAMILY_W[evAct()]);
  const om = OMENS[ev.omenId];
  if(om){
    if(base[om.main] !== undefined) base[om.main] *= 2.0;
    for(const k in om.sub) base[k] = (base[k] || 0) * om.sub[k];
  }
  for(const fam of Object.keys(base)){
    if(!familyHasEvents(fam)) base[fam] = 0;
  }
  if(base.challenge && !challengeAvailable()) base.challenge = 0;
  else if(base.challenge && challengeAvailable()) base.challenge *= 1.5; // 窗口开放加成
  if(ev.lastFamily && ev.lastFamily !== 'challenge' && base[ev.lastFamily])
    base[ev.lastFamily] *= 0.35;
  return weightedPick(base);
}

// ---- 触发 ----
function triggerEvent(){
  if(sealVisit || ev.active)return;
  // 首个事件必须是补给或人群
  let fam;
  if(!Object.keys(ev.seen).length && !ev.lastId){
    fam = Math.random() < 0.5 ? 'supply' : 'people';
    if(!familyHasEvents(fam)) fam = familyHasEvents('people') ? 'people' : familyHasEvents('supply') ? 'supply' : null;
  } else {
    fam = pickFamily();
  }
  if(!fam){ ev.nextT = rnd(20, 30); return; }
  const id = pickEventIn(fam);
  if(!id){ ev.nextT = rnd(20, 30); return; }
  ev.lastId = id;
  ev.lastFamily = EVENTS[id].family;
  ev.seen[id] = (ev.seen[id] || 0) + 1;
  ev.cool[id] = day + (EVENTS[id].cool || 1);
  if(EVENTS[id].family === 'challenge'){
    ev.challenge.count++;
    ev.challenge.lastDay = day;
    ev.challenge.firstDone = true;
    ev.challenge.nextDay = day + (evAct() >= 4 ? rnd(3, 5) : rnd(4, 6));
    save(); // 刷新不能绕过冷却
  }
  const e = EVENTS[id];
  startEventScene(id,e);
  if(e.auto){
    e.run();
    save();
    ev.nextT = evInterval();
  } else {
    const card = e.make();
    ev.active = {
      id: id, icon: e.icon, name: e.name, desc: card.desc,
      choices: card.choices, left: e.timeLimit || 35,
      timeLimit: e.timeLimit || 35, defaultChoice: card.defaultChoice
    };
    SFX.play('event');
    refreshEventPanel(true);
  }
}
function eventDefaultChoice(a){
  // 贡品不足时只剩迎战可用，不能让超时事件反复尝试已禁用的选项。
  if(a.id==='tribute' && !canAfford(a.choices[1].cost)) return 0;
  return a.defaultChoice;
}
function evChoice(i){
  if(!ev.active) return;
  const ch = ev.active.choices[i];
  if(!ch) return;
  if(ch.disabled || (ch.cost && !canAfford(ch.cost))) return;
  if(ch.cost) pay(ch.cost);
  closeEventCard(i);
  if(ch.apply) ch.apply();
  updateHUD();
  save();
}
function closeEventCard(choice){
  resolveEventScene(ev.active,choice);
  ev.active = null;
  ev.nextT = evInterval();
  $('eventPanel').style.display = 'none';
}

// ---- 事件卡 UI ----
let evPanelSig = '';
const EV_FAM_CN = {supply: '补给', people: '人群', trade: '贸易', opportunity: '机遇', challenge: '挑战'};
function refreshEventPanel(force){
  const panel = $('eventPanel');
  if(upOpen || gearOpen || loreOpen || techOpen || intelOpen){ panel.style.display = 'none'; evPanelSig = ''; return; }
  if(!ev.active){ panel.style.display = 'none'; evPanelSig = ''; return; }
  const a = ev.active;
  const pct = Math.max(0, a.left / a.timeLimit * 100).toFixed(0);
  const sig = a.id + '|' + pct + '|' + Object.keys(state.res).map(k => state.res[k]).join(',') +
    JSON.stringify(state.gear.length) + JSON.stringify(state.relics);
  if(!force && sig === evPanelSig) return;
  evPanelSig = sig;
  panel.style.display = 'block';
  const fam = EVENTS[a.id] ? EVENTS[a.id].family : 'supply';
  panel.innerHTML =
    '<div class="evHead"><span class="evTag' + (fam === 'challenge' ? ' challenge' : '') + '">' +
      EV_FAM_CN[fam] + '</span>' +
      '<span class="cardTitle">' + a.icon + ' ' + a.name + '</span>' +
      '<span class="evLeft">' + Math.ceil(a.left) + 's</span></div>' +
    '<div class="desc">' + a.desc + '</div>' +
    a.choices.map((c, i) => {
      const dis = c.disabled || (c.cost && !canAfford(c.cost));
      let detail = '';
      if(c.cost) detail += '<div class="evLine">消耗：' + reqChips(c.cost) + '</div>';
      if(c.hint) detail += '<div class="evLine ' + (c.hint.indexOf('受伤') >= 0 ? 'risk' : 'gain') + '">' + c.hint + '</div>';
      return '<button class="evChoice" data-i="' + i + '"' + (dis ? ' disabled' : '') + '>' +
        '<div>' + c.label + (i === eventDefaultChoice(a) ? ' <span class="badge">默认</span>' : '') + '</div>' +
        detail + '</button>';
    }).join('') +
    '<div class="evTimer"><i style="width:' + pct + '%"></i></div>' +
    '<div class="evHint">剩余 ' + Math.ceil(a.left) + 's · 超时自动执行默认选项</div>';
  panel.querySelectorAll('.evChoice').forEach(el =>
    el.onclick = () => evChoice(+el.dataset.i));
}

// ---- 人口里程碑：开埠礼 + 船旗 ----
const MILESTONES = [
  {id:'ranchDistillery', crew: 5,  name: '捕鱼场与蒸馏厂', types: ['ranch','distillery'], flag: '#55a6e8', events: '岛民商队、老水手'},
  {id:'lumber', crew: 10, name: '伐木场', type: 'lumber', flag: '#47c7b0', events: '漂流瓶海图'},
  {id:'quarry', crew: 15, name: '石材厂', type: 'quarry', flag: '#61d463', events: '海怪踪迹'},
  {id:'fiberworks', crew: 20, name: '纤维厂', type: 'fiberworks', flag: '#e9a63b', events: '远洋商船（v3.0）'},
  // 黑帆舰队事件仍按人口 25 / 第4幕开放；这里只把开埠礼前移到 20。
  {id:'rainCapture', crew: 20, name: '凝水集雨', tech: 'rainCapture', flag: '#e45a4d'},
  {id:'smithy', crew: 30, name: '铁匠铺', flag: '#b06fe8', events: '更高挑战权重'},
  {id:'dock', crew: 35, name: '船坞',   flag: '#ffd34a', events: '更高挑战权重'},
  {id:'armory', crew: 40, name: '武器铺', flag: '#f4f8ff', events: '最终阶段'}
];
// 旧存档的 claims 以人口数为键；数字键迁移为稳定的 milestone id，避免两个 20 人口里程碑互相覆盖。
const LEGACY_MILESTONE_CLAIMS = {5:'ranchDistillery',10:'lumber',15:'quarry',20:'fiberworks',25:'rainCapture',30:'smithy',35:'dock',40:'armory'};
function milestoneKey(m){ return m.id || String(m.crew); }
function migrateMilestoneClaims(){
  if(!ev.claims || typeof ev.claims !== 'object') ev.claims = {};
  for(const key of Object.keys(ev.claims)){
    if(!/^\d+$/.test(key)) continue;
    const id = LEGACY_MILESTONE_CLAIMS[key];
    if(!id) continue;
    ev.claims[id] = true;
    delete ev.claims[key];
  }
}
function milestoneGift(m){
  if(m.crew === 30) return SMITHY_COST;
  if(m.crew === 40) return ARMORY_COST;
  if(m.crew === 35) return DOCK_COST;
  if(m.tech) return TECHS[m.tech].cost;
  const types=m.types||[m.type],out={};
  for(const type of types)for(const k of Object.keys(BUILDINGS[type].cost))out[k]=(out[k]||0)+BUILDINGS[type].cost[k];
  return out;
}
function grantMilestone(m, quiet){
  const gift = milestoneGift(m);
  Object.keys(gift).forEach(k => gainRes(k, gift[k]));
  let extra = '';
  if(m.crew === 40){
    const rid = addRelic();
    extra = rid ? '，遗物 ' + relicGainText(rid) : '，木材+20';
    if(!rid) state.res.wood += 20;
  }
  if(!quiet){
    toast('🎉 人口 ' + m.crew + ' 达成！开埠礼：' +
      Object.keys(gift).map(k => RES_CN[k] + '+' + gift[k]).join(' ') + extra +
      '，新船旗升起' + (m.events ? '，新事件：' + m.events : ''));
    sparkBurst(boat.x, boat.y, m.flag, 18);
    SFX.play('cheer');
  }
  save();
}
function checkMilestones(){
  migrateMilestoneClaims();
  for(const m of MILESTONES){
    const key = milestoneKey(m);
    if(crewCount() >= m.crew && !ev.claims[key]){
      ev.claims[key] = true;
      grantMilestone(m, false);
    }
  }
}
function backfillMilestones(){
  migrateMilestoneClaims();
  const newly = MILESTONES.filter(m => crewCount() >= m.crew && !ev.claims[milestoneKey(m)]);
  if(!newly.length) return;
  newly.forEach(m => { ev.claims[milestoneKey(m)] = true; grantMilestone(m, true); });
  toast('🏴 里程碑补领 ×' + newly.length + '：' +
    newly.map(m => m.name).join('、') + ' 的开埠礼与船旗已发放');
  save();
}
function flagColor(){
  migrateMilestoneClaims();
  let c = '#d64545';
  for(const m of MILESTONES) if(ev.claims[milestoneKey(m)]) c = m.flag;
  return c;
}
function nextMilestone(){
  migrateMilestoneClaims();
  for(const m of MILESTONES) if(!ev.claims[milestoneKey(m)]) return m;
  return null;
}

// ---- 消息队列（避免连续刷屏） ----
const toastQ = [];
let toastBusy = false;
function toast(msg){
  toastQ.push(msg);
  pumpToast();
}
function pumpToast(){
  if(toastBusy || !toastQ.length) return;
  toastBusy = true;
  banner(toastQ.shift());
  setTimeout(() => { toastBusy = false; pumpToast(); }, 5200);
}

// ---- 导演主循环 ----
let evPanelT = 0;
function updateEvents(dt){
  if(over || tutorial.active) return;
  if(!ev.omenId) rollOmen(); // 开局补抽今日潮讯
  checkMilestones();
  // 巡航中只放行事件时钟，面板对镜头和交互的限制不变。
  const paused=evPaused(!!autoNav);
  if(ev.active){
    if(!paused){
      ev.active.left -= dt;
      if(ev.active.left <= 0) evChoice(eventDefaultChoice(ev.active));
    }
    evPanelT += dt;
    if(evPanelT > 0.25){ evPanelT = 0; refreshEventPanel(false); }
    return;
  }
  if(paused||sealVisit) return;
  ev.nextT -= dt;
  if(ev.nextT <= 0) triggerEvent();
}

