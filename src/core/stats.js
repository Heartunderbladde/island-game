// ================= 派生数值 =================
const MAX_UP = {hull: 8, sail: 8, tools: 12, cannon: 12};
const TOOL_GATHER_BONUS = [0,0,3,6,9,12,16,20,24,28,32,36,40];
function toolGatherBonus(level=state.up.tools){return TOOL_GATHER_BONUS[Math.max(0,Math.min(12,level|0))]||0}
function toolDamageAt(level){return 1+Math.floor((level-1)/2)}
const RES_CN = {wood: '木材', stone: '石料', fiber: '纤维', food: '食物', water: '水'};
const RES_COLOR = {wood: '#8b5a2b', stone: '#9a9a9a', fiber: '#6fce62', food: '#e05a4a', water: '#4aa8e0'};
const CREW_COLORS = ['#3f6fd1', '#4fae52', '#e08a3a', '#9a5ad1', '#d14a6a'];
const HAIR_COLORS = ['#4a3520', '#1a1a1a', '#b8863a', '#a04a2a', '#6a6a72'];
const CREW_HP = 20;
function smooth01(x){ x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); }
function threatGrowth(){
  const days=smooth01((day-1)/59),people=smooth01((crewCount()-2)/38),tech=smooth01(Object.keys(state.tech.researched).filter(k=>state.tech.researched[k]).length/10);
  const developed=(state.up.hull-1)+(state.up.sail-1)+(state.up.tools-1)+state.up.cannon;
  let gear=0;for(const e of Object.values(state.equip)){if(e.weapon)gear+=e.weapon.rarity+1;if(e.armor)gear+=e.armor.rarity+1}
  return Math.max(0,Math.min(1,.48*days+.13*people+.11*smooth01(developed/26)+.15*tech+.13*smooth01(gear/20)));
}
function beastGrowthStats(){
  const g=threatGrowth();
  return {g,hp:Math.round(4*(1+0.75*g)),dmg:3*(1+0.5*g),speed:24*(1+0.15*g),
    aggro:85+25*g,memory:140+30*g,scale:1+0.25*g};
}
function pirateGrowthStats(kind, growth){
  const g=growth===undefined?threatGrowth():growth;
  return {g,hp:Math.round(kind.hp*(1+1.7*g)*1.18),dmg:kind.dmg*(1+0.85*g),
    speed:kind.speed*(1+0.30*g),size:kind.size*(1+0.12*g),armor:Math.round((kind.tier+1)*6*g)};
}
function pirateCannonDamage(p,raw){
  if(!p.armor)return Math.max(1,Math.round(raw));
  const absorb=Math.min(p.armor,raw*(hasTech('ballistics') ? 0.35 : 0.7));p.armor-=absorb;p.armorRegenT=5;
  return Math.max(1,Math.round(raw-absorb));
}
function isWindy(){ return weather === 'windN' || weather === 'windE' || weather === 'windS' || weather === 'windW'; }
function windVector(){
  return weather === 'windN' ? {x:0,y:-1} : weather === 'windS' ? {x:0,y:1} :
    weather === 'windE' ? {x:1,y:0} : weather === 'windW' ? {x:-1,y:0} : {x:0,y:0};
}
function windSpeedMul(dx,dy){
  if(!isWindy()) return 1;
  const d = Math.hypot(dx,dy);
  if(d < 0.001) return 1;
  const w = windVector(), alignment = (dx*w.x+dy*w.y)/d;
  return 1 + 0.25*alignment;
}
function windHudStatus(){
  if(!isWindy()) return '';
  const d = Math.hypot(boat.vx,boat.vy);
  if(d < 1) return ' · 待航';
  const w = windVector(), a = (boat.vx*w.x+boat.vy*w.y)/d;
  return ' · ' + (a > 0.25 ? '顺风' : a < -0.25 ? '逆风' : '侧风') + ' ' + Math.round(windSpeedMul(boat.vx,boat.vy)*100) + '%';
}
function weatherWorkMul(){ return (weather === 'rain' || weather === 'storm') ? 1.4 : 1; }
function shipCruiseSpeed(){ const sl = shipEquipOf('sails'); return 40 * (1 + 0.20*(state.up.sail-1)) * (1 + 0.04*(state.up.hull-1)) * (1 + 0.05*(state.relics.chart||0)) * (sl ? sl.spdMul : 1); }
function maxSpeed(){ return shipCruiseSpeed() * (state._dev ? state._dev.speed : 1) * boatSpeedStatusMul(); }
function ordinaryCannonSpeed(base, target=boat){
  // 按当前顺风上限定速，短暂减速或定身不降低弹速。
  const wind=windVector();
  const cruise=target===boat ? Math.max(shipCruiseSpeed(),maxSpeed()) : cargoCruiseSpeed();
  return Math.max(base, 1.5*cruise*windSpeedMul(wind.x,wind.y));
}
function maxHp(){ const p = shipEquipOf('plate'); return 30 + 10*state.up.hull + 8*(state.relics.charm||0) + (p ? p.hp : 0); }
function itemSlots(){ return 2 + 2*state.up.hull; }
function itemCount(){ return state.items.medkit + state.items.keg + state.items.fixkit; }
function crewCount(){ return state.up.crew; }
const POPULATION_CAP=100, GROWTH_PERIOD=30;
function growthCost(pop=crewCount()){
  const add=Math.max(0,pop-1);
  return{food:4+add,water:3+add};
}
function houseCapacity(b){return b.ruined?0:4+Math.max(0,(b.level||1)-1)*2}
function housingCap(){
  let houses=0;for(const o of islands)for(const b of o.buildings)if(b.type==='house'&&!b.ruined)houses+=houseCapacity(b);
  return Math.min(POPULATION_CAP,2+(state.housing.legacy||0)+houses);
}
function populationStatus(){
  const cap=housingCap(),cost=growthCost(),progress=state.housing.growthT/GROWTH_PERIOD;
  if(crewCount()>=cap)return{reason:'住房已满',cap,progress:0,cost};
  if(state.res.food<cost.food)return{reason:'食物不足',cap,progress,cost};
  if(state.res.water<cost.water)return{reason:'饮水不足',cap,progress,cost};
  return{reason:'增长中',cap,progress,cost};
}
function updatePopulation(dt){
  const s=populationStatus();
  if(s.reason==='住房已满'){state.housing.growthT=0;return}
  if(s.reason!=='增长中')return;
  state.housing.growthT+=dt;
  if(state.housing.growthT<GROWTH_PERIOD)return;
  state.housing.growthT-=GROWTH_PERIOD;
  const cost=growthCost();
  if(crewCount()>=housingCap()||!pay(cost)){state.housing.growthT=0;return}
  state.up.crew++;appendAboardCrew();
  toast('🏠 新居民加入！人口 '+crewCount()+'/'+housingCap()+'（食物-'+cost.food+' 水-'+cost.water+'）');
  SFX.play('eventGood');save();updateHUD();if(state.docked)updateDockPanel(true);
}
function totalGarrison(){ return islands.reduce((s,o) => s+o.garrison, 0); }
function totalShipCrew(){ return ships.reduce((n,s) => n + (s.crew || 0), 0); }
function activeCrew(){ return Math.max(0, crewCount() - totalGarrison() - totalShipCrew()); }
// 资源库存和日耗以整份计。所有自然恢复共用余量，先限制本次可恢复量，再结算。
const HEAL_FOOD_PER_HP=.2;
function payForHealing(wanted){
  if(!(wanted>0) || !(state.res.food>0))return 0;
  const available=(state.res.food-state.healFoodRemainder)/HEAL_FOOD_PER_HP;
  const hp=Math.min(wanted,Math.max(0,available));
  const total=state.healFoodRemainder+hp*HEAL_FOOD_PER_HP;
  const spent=Math.min(state.res.food,Math.floor(total+1e-9));
  state.res.food-=spent;
  state.healFoodRemainder=Math.max(0,total-spent);
  return hp;
}
// 返还可推进的休整时间。满血（例如刚使用药包）无需再消耗食物。
function healRestingCrew(c,dt,rate){
  const max=crewMaxHp(c),wanted=Math.min(max-c.hp,dt*rate);
  if(wanted<=0)return dt;
  const hp=payForHealing(wanted);
  c.hp=Math.min(max,c.hp+hp);
  return hp<wanted?hp/rate:dt;
}
function hungry(){ return state.res.food <= 0; }
function thirsty(){ return state.res.water <= 0; }
function gatherTime(){ return 2.4 / (1 + toolGatherBonus()/100) * ((hungry()||thirsty()) ? 1.8 : 1) * weatherWorkMul() * (crewSlowT > 0 ? 1.25 : 1); }
function carryAmt(){ return 3 + Math.floor((state.up.tools-1)/2) + 1*(state.relics.pack||0); }
function crewDmg(){ return toolDamageAt(state.up.tools); }
function crewSpd(){ return 36 * (1 + 0.08*(state.relics.boots||0)) * (crewSlowT > 0 ? 0.8 : 1); } // 岛变大后提高基础步速；战吼减速
const CANNON_DAMAGE = [0,1,1,2,2,3,3,4,4,5,5,6,6];
const CANNON_CD = [0,1.6,1,.7,.55,.45,.42,.4,.38,.36,.34,.32,.30];
const CANNON_TECH = [null,'engineering','ballistics','tactics','cartography','arkAnalysis'];
function upgradeLock(k){
  const level=state.up[k];
  const tech=k==='cannon' ? CANNON_TECH[Math.floor(level/2)] :
    ['hull','sail','tools'].includes(k) && level>=4 ? 'engineering' : null;
  return tech && !hasTech(tech) ? '需研究「'+TECHS[tech].name+'」' : '';
}
function cannonDmg(){ if(state._dev && state._dev.oneshot) return 99; const sc = shipEquipOf('shipcannon'); return CANNON_DAMAGE[state.up.cannon] + (sc ? sc.atk : 0); }
function cannonCd(){ const sc = shipEquipOf('shipcannon'); return CANNON_CD[state.up.cannon] * (1 - 0.07*(state.relics.heart||0)) * (sc ? sc.cdMul : 1); }
function mouths(){ return Math.max(1, activeCrew()); }
// 减员统一入口：扣人后若船上没人，自动把一名驻守撤回保底（船上永远≥1人）
function crewDied(n){
  state.up.crew = Math.max(1, state.up.crew - n);
  rescueCaptain();
}
function rescueCaptain(){
  if(activeCrew() >= 1 || crewCount() < 1) return;
  const o = islands.find(x => x.garrison > 0);
  if(o){
    o.garrison--;
    banner('⚠ 人手不足！「' + o.name + '」的驻守船员已撤回船上');
    if(state.docked) syncMainCrewRoster();
  }
}
function totalDocks(){ return islands.filter(o => o.dock).length; }

function addItem(kind){
  if(itemCount() >= itemSlots()){
    state.res.wood += 5;
    return false;
  }
  state.items[kind]++;
  queueSectionGuide(kind);
  return true;
}

function upCost(k){
  const l = state.up[k];let c;
  if(k==='hull')c=l<5?{wood:16*l,stone:10*l}:{wood:38*l,stone:28*l,fiber:16*l};
  else if(k==='sail')c=l<5?{wood:8*l,fiber:12*l}:{wood:24*l,fiber:32*l,food:16*l};
  else if(k==='tools')c=l<5?{wood:10*l,stone:8*l}:{wood:Math.round(40*(1+0.45*(l-4))),stone:Math.round(32*(1+0.45*(l-4))),fiber:12*(l-4)};
  else c=[{wood:20,stone:25},{wood:40,stone:60},{wood:75,stone:105,fiber:40},
    {wood:120,stone:160,fiber:75},{wood:190,stone:240,fiber:120},
    {wood:280,stone:340,fiber:170},{wood:400,stone:480,fiber:240},{wood:560,stone:660,fiber:330},
    {wood:760,stone:900,fiber:450},{wood:1020,stone:1200,fiber:600},{wood:1360,stone:1600,fiber:800},
    {wood:1800,stone:2100,fiber:1060}][l];
  return c;
}
function canAfford(c){ return Object.keys(c).every(k => state.res[k] >= c[k]); }
function pay(c,goalKey){
  if(!canAfford(c)) return false;
  Object.keys(c).forEach(k => state.res[k] -= c[k]);
  if(goalKey && goal === goalKey) goal = null;
  return true;
}

