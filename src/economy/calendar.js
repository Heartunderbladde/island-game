// ================= 岛屿再生 / 消耗 =================
// ---- 日历 / 昼夜 ----
// day / dayTime 已在上方提前声明（load() 会引用）
const DAY_LEN = 180; // 秒/天
let dayGained = {wood:0, stone:0, fiber:0, food:0, water:0};
let dayUpgrades = 0;
function isNight(){ return dayTime > 0.72 || dayTime < 0.05; } // 白天约为夜晚2倍
function torchAvailable(){ return state.torchMode && state.res.wood>0; }
function canWorkAshore(){ return !isNight() || torchAvailable(); }
// 一支火把全队共用。船长在岸上待命也是 shore，不算出工。
let torchT=0;
function updateTorch(dt){
  if(!isNight() || !torchAvailable() || !state.docked){torchT=0;return}
  const working=crew.some(c=>!c.isCaptain && !c.aboard && !(c.delay>0) && !c.battleWound &&
    ['shore','gather','boat','toPickup','fight','explore'].includes(c.st));
  if(!working){torchT=0;return}
  torchT+=dt;
  if(torchT>=15){
    state.res.wood--;
    torchT-=15;
  }
}
// 昼夜明暗渐变：黄昏渐暗、清晨渐亮，不再硬切
function nightAlpha(){
  const MAX_A = 0.34;
  if(dayTime >= 0.80 || dayTime <= 0.02) return MAX_A;        // 深夜
  if(dayTime > 0.64) return MAX_A * (dayTime - 0.64) / 0.16;  // 黄昏渐暗
  if(dayTime < 0.08) return MAX_A * (1 - (dayTime - 0.02) / 0.06); // 清晨渐亮
  return 0;                                                    // 白天
}
// 光照只读取游戏时钟。正午在白昼中点，日出在东侧，投影落向西侧。
function sceneDaylight(){
  const ramp=(a,b)=>Math.max(0,Math.min(1,(dayTime-a)/(b-a)));
  const azimuth=Math.PI*ramp(.05,.72),altitude=Math.sin(azimuth);
  const night=nightAlpha()/.34;
  const dawn=ramp(.018,.065)*(1-ramp(.065,.27));
  const dusk=ramp(.45,.685)*(1-ramp(.685,.79));
  const clear=1-Math.min(1,cloudCover/.68);
  const direct=overcastWeather()?0:ramp(.05,.064)*(1-ramp(.696,.72))*clear;
  const length=.24+1.5*(1-altitude);
  const warm=dawn+dusk;
  const reflection=[129+126*warm,227-24*warm,241-122*warm].map(Math.round).join(',');
  const highlight='rgb('+[210+45*warm,252-24*warm,255-106*warm].map(Math.round).join(',')+')';
  // 午夜跨日时沿用日落那天的月相。月轨偏北，投影比正午长。
  const age=dayTime<.05?dayTime+.28:dayTime-.72;
  const phase=(day-(dayTime<.05?1:0))*Math.PI/4;
  const moonPhase=.68+.32*Math.cos(phase);
  const arc=Math.PI*age/.33;
  const moon=isNight()&&!overcastWeather()?clear*moonPhase*Math.min(1,Math.sin(arc)*3):0;
  if(moon>0){
    const sunX=.78*Math.cos(arc+.35);
    return {night,dawn,dusk,clear,cloud:cloudCover,moon,moonPhase,direct:moon,sunX,
      shadowX:-sunX*1.65,shadowY:1+.4*Math.abs(sunX),reflection:'174,213,255',highlight:'#e0f5ff'};
  }
  return {night,dawn,dusk,direct,clear,reflection,highlight,moon:0,moonPhase,cloud:cloudCover,
    sunX:Math.cos(azimuth),shadowX:-Math.cos(azimuth)*length,shadowY:(.42+.45*altitude)*length};
}
function gainRes(k, n){
  state.res[k] += n;
  dayGained[k] += n;
  state.stats.gathered += n;
}
function dayRollover(){
  ensureDayLog(day-1);
  journalDay();
  if(loreOpen)renderLore();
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
  banner(msg);
  dayGained = {wood:0, stone:0, fiber:0, food:0, water:0};
  dayUpgrades = 0;
  save();
}
function updateTime(dt){
  state.stats.time += dt;
  dayTime += dt / DAY_LEN;
  // 分帧累加可能使整天略小于 1（例如连续 180 次推进 1 秒）。
  if(dayTime >= 1-1e-12){
    dayTime = Math.max(0,dayTime-1);
    journalDay();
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
