// ================= 天气 =================
let weather = 'sunny'; // sunny|windN/windE/windS/windW|rain|storm
let weatherT = 45, lightningT = 0;
let lightningFlash = 0, lightningBolt = null;
const WEATHER_CN = {sunny: '☀ 晴朗', windN: '🌬 北风 ↑', windE: '🌬 东风 →', windS: '🌬 南风 ↓', windW: '🌬 西风 ←', rain: '🌧 下雨', storm: '⛈ 雷暴'};
const WIND_TYPES = ['windN','windE','windS','windW'];
const WEATHER_NEXT = {
  sunny: ['windN','windE','windS','windW','rain','sunny','sunny'],
  windN: ['sunny','rain','windN','windE','windW'],
  windE: ['sunny','rain','windN','windE','windS'],
  windS: ['sunny','rain','windE','windS','windW'],
  windW: ['sunny','rain','windN','windS','windW'],
  rain: ['sunny','storm','sunny','rain'],
  storm: ['rain','sunny']
};
// 雷暴状态：单场劈死人数上限与首劈延迟
let stormDeaths = 0;
// 天气切换立即挡住直射光，环境光在约一秒内过渡。云量不参与天气抽取或存档。
let cloudCover=0;
function overcastWeather(){
  return weather==='rain' || weather==='storm' || bossStormT>0;
}
function updateCloudCover(dt){
  const target=weather==='storm'||bossStormT>0?1:weather==='rain'?.68:0;
  cloudCover+=Math.max(-dt*.8,Math.min(dt*.8,target-cloudCover));
}
function safeWeather(kind){
  return day<=2 && kind==='storm'?'rain':kind;
}
function updateWeather(dt){
  weatherT -= dt;
  if(weatherT <= 0){
    const next = WEATHER_NEXT[weather];
    weather = safeWeather(next[ri(0, next.length-1)]);
    weatherT = rnd(40, 85);
    if(isWindy()){
      const hint = {windN:'向上',windE:'向右',windS:'向下',windW:'向左'}[weather];
      banner(WEATHER_CN[weather] + '：' + hint + '航行顺风，相反方向逆风，侧向为侧风');
    }
    if(weather === 'storm'){
      stormDeaths = 0;
      lightningT = rnd(4, 8); // 首劈延迟
      banner('⛈ 雷暴来临！多数闪电会劈空，可按 E 起航避开岛上落雷');
    }
  }
  updateCloudCover(dt);
  if(weather === 'storm'){
    lightningT -= dt;
    if(lightningT <= 0){
      lightningT = rnd(10, 14); // 落雷间隔
      strike();
    }
  }
}
function strike(){
  SFX.play('strike');
  lightningFlash = 0.35;
  // 约28%概率劈中船员；其余劈空只做视觉+音效
  if(state.docked && Math.random() < 0.28){
    const cands = crew.filter(c => !c.hidden && !c.aboard &&
      c.st !== 'down' && c.st !== 'injured' && c.st !== 'rest' && c.st !== 'boat');
    if(cands.length){
      const c = cands[ri(0, cands.length-1)];
      lightningBolt = {x: c.x, y: c.y, life: 0.35, seed: rnd(0, 10)};
      flashes.push({x: c.x, y: c.y, r: 8, life: 0.45, color: '255,255,200'});
      if(stormDeaths < 1 && Math.random() < 0.02 && state.up.crew > 1){
        // 单场雷暴最多劈死1人
        stormDeaths++;
        loseProfile(c.idx);
        crewDied(1);
        spawnCrew();
        banner('⚡ 闪电夺走了一名船员！有空住房与补给时可迎来新居民');
      } else {
        c.hp = 0; c.st = 'down'; c.carry = null; c.target = null;
        banner('⚡ 闪电击中了一名船员！');
      }
      return;
    }
  }
  const base = state.docked ? state.docked : boat;
  const bx = base.x+rnd(-40,40), by = base.y+rnd(-40,40);
  lightningBolt = {x: bx, y: by, life: 0.35, seed: rnd(0, 10)};
  flashes.push({x: bx, y: by, r: 6, life: 0.3, color: '255,255,200'});
}

