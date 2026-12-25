// ================= 岛屿再生 / 消耗 =================
// ---- 日历 / 昼夜 ----
// day / dayTime 已在上方提前声明（load() 会引用）
const DAY_LEN = 120; // 秒/天
let dayGained = {wood:0, stone:0, fiber:0, food:0, water:0};
let dayUpgrades = 0;
function isNight(){ return dayTime > 0.72 || dayTime < 0.05; } // 白天约为夜晚2倍
// 昼夜明暗渐变：黄昏渐暗、清晨渐亮，不再硬切
function nightAlpha(){
  const MAX_A = 0.34;
  if(dayTime >= 0.80 || dayTime <= 0.02) return MAX_A;        // 深夜
  if(dayTime > 0.64) return MAX_A * (dayTime - 0.64) / 0.16;  // 黄昏渐暗
  if(dayTime < 0.08) return MAX_A * (1 - (dayTime - 0.02) / 0.06); // 清晨渐亮
  return 0;                                                    // 白天
}
function gainRes(k, n){
  state.res[k] += n;
  dayGained[k] += n;
  state.stats.gathered += n;
}
function dayRollover(){
  ensureDayLog(day);
  const parts = Object.keys(dayGained).filter(k => dayGained[k] > 0)
    .map(k => RES_CN[k] + '+' + dayGained[k]);
  let msg = '📅 第' + day + '天开始了';
  if(parts.length) msg += ' · 昨日收获 ' + parts.join(' ');
  if(dayUpgrades > 0){
    const bonus = dayUpgrades * 5;
    state.res.wood += bonus; state.res.stone += bonus; state.res.fiber += bonus;
    state.stats.gathered += bonus * 3;
    msg += ' · 昨日升级×' + dayUpgrades + ' 奖励 木/石/纤维 各+' + bonus;
  }
  rollOmen();
  if(ev.omenId) msg += ' · 🧭今日潮讯：' + OMENS[ev.omenId].icon + OMENS[ev.omenId].name;
  banner(msg);
  dayGained = {wood:0, stone:0, fiber:0, food:0, water:0};
  dayUpgrades = 0;
  save();
}
function updateTime(dt){
  state.stats.time += dt;
  dayTime += dt / DAY_LEN;
  if(dayTime >= 1){
    dayTime -= 1;
    day++;
    dayRollover();
  }
}
function fmtTime(sec){
  const h = Math.floor(sec/3600), m = Math.floor(sec%3600/60), s = Math.floor(sec%60);
  return h > 0 ? h + '时' + m + '分' + s + '秒' : m + '分' + s + '秒';
}
let regenT = 0;
function regen(dt){
  regenT += dt;
  if(regenT < 8) return;
  regenT = 0;
  for(const o of islands){
    if(o.pirateBase) continue;
    const ks = Object.keys(o.res).filter(k => o.res[k] < o.max[k]);
    if(ks.length) o.res[ks[ri(0, ks.length-1)]]++;
  }
}
let eatAcc = 0, drinkAcc = 0;
const EAT_INTERVAL = 50, DRINK_INTERVAL = 36;
function consume(dt){
  const eff = crewCount();
  eatAcc += eff * dt / EAT_INTERVAL;
  drinkAcc += eff * dt / DRINK_INTERVAL;
  while(eatAcc >= 1){ eatAcc--; if(state.res.food > 0) state.res.food--; }
  while(drinkAcc >= 1){ drinkAcc--; if(state.res.water > 0) state.res.water--; }
}
// 夜间火把：出工才耗木，15秒1根（全队共用）
let torchT = 0;
function updateTorch(dt){
  if(!isNight() || !state.torchMode){ torchT = 0; return; }
  const working = crew.some(c =>
    c.st === 'gather' || c.st === 'shore' || c.st === 'boat' ||
    c.st === 'toPickup' || c.st === 'fight' || c.st === 'explore');
  if(!working){ torchT = 0; return; }
  torchT += dt;
  if(torchT >= 15){
    torchT = 0;
    if(state.res.wood > 0) state.res.wood--;
  }
}

