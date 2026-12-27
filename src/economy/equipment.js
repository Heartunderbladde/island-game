// ================= 装备 / 稀有度 =================
const RARITIES = [
  {name: '普通', color: '#c9d4df', glow: 0, power: 1.0},
  {name: '精良', color: '#7bd88f', glow: 0, power: 1.35},
  {name: '稀有', color: '#6fb7ff', glow: 1, power: 1.8},
  {name: '史诗', color: '#c27bff', glow: 1, power: 2.35},
  {name: '传说', color: '#ffcf5a', glow: 2, power: 3.0}
];
const GEAR_TYPES = {
  watergun: {
    name:'水枪', icon:'💦', slot:'weapon', names:[['水枪']],
    stats:()=>({atk:1,cd:.65,range:38})
  },
  sword: {
    name: '长剑', icon: '⚔', slot: 'weapon', cd: 0.78, range: 6,
    names: [
      ['锈蚀短剑','水手弯刀','码头砍刀'],
      ['精钢海刀','鲨齿短刃','淬火弯刀'],
      ['潮汐断浪','龙骨巨剑','碎浪者'],
      ['海妖噬魂','深渊裂潮','雷鲸之牙'],
      ['海神裁决','永夜潮皇','万海归墟']
    ],
    stats: r => ({atk: 3 + r*3 + ri(0,1), cd: 0.78 - Math.min(0.18, r*0.03), range: 6})
  },
  musket: {
    name: '火枪', icon: '🔫', slot: 'weapon', cd: 1.45, range: 72,
    names: [
      ['旧式火铳','海盗短铳','水手火枪'],
      ['雷鸣火枪','黑潮铳','精钢火铳'],
      ['暴风铳','熔岩火枪','裂浪炮铳'],
      ['雷神之怒','深海轰雷','怒涛龙铳'],
      ['天穹裁决','海皇崩星','永夜惊雷']
    ],
    stats: r => ({atk: 5 + r*3 + ri(0,1), cd: 1.45 - Math.min(0.25, r*0.04), range: 72 + r*5})
  },
  armor: {
    name: '护甲', icon: '🛡', slot: 'armor',
    names: [
      ['鲸皮护甲','旧帆布甲','麻布海衣'],
      ['精钢胸甲','海兽鳞甲','鲨皮战衣'],
      ['龙骨战甲','潮汐鳞铠','珊瑚胸甲'],
      ['深渊龙鳞甲','海神赐福','怒涛战铠'],
      ['永夜海皇铠','万潮不灭甲','海神王座']
    ],
    stats: r => ({hp: 8 + r*8, def: r})
  }
};
const GEAR_CAP = 30;
const GEAR_TIER_WEIGHTS = [
  [72, 28, 0, 0, 0],    // 基础宝箱：不会开出稀有以上
  [30, 40, 22, 7, 1],   // 中级：顶级装备不再随意出现
  [0, 20, 44, 28, 8]    // 高级：仍受科技稀有度上限约束
];
function gearTierLabel(t){ return ['基础','中级','高级'][Math.max(0, Math.min(2, t|0))]; }
function rollGear(tier, forcedType, minRarity){
  tier = Math.max(0, Math.min(2, tier|0));
  const weights = GEAR_TIER_WEIGHTS[tier];
  let total = weights.reduce((a,b) => a+b, 0), roll = Math.random()*total, rarity = 0;
  for(let i=0;i<weights.length;i++){ roll -= weights[i]; if(roll <= 0){ rarity = i; break; } }
  rarity = Math.max(rarity, minRarity || 0);
  rarity = Math.min(rarity,hasTech('arkAnalysis')?4:hasTech('engineering')?3:2);
  const types = Object.keys(GEAR_TYPES).filter(k=>k!=='watergun'||(tier===0 && rarity===0));
  const type = forcedType || types[ri(0, types.length-1)];
  return makeGear(type, rarity);
}
function makeGear(type, rarity){
  if(type==='watergun')rarity=0;
  rarity = Math.max(0, Math.min(RARITIES.length-1, rarity|0));
  const def = GEAR_TYPES[type];
  const names = def.names[rarity];
  const g = Object.assign({id: 'g' + (++gearSeq), type: type, rarity: rarity,
    name: names[ri(0, names.length-1)], icon: def.icon, slot: def.slot}, def.stats(rarity));
  return g;
}
function gearStatText(g){
  if(g.type==='watergun')return '白色短程水枪 · 固定 1 伤害 · 射程'+g.range+' 冷却'+g.cd.toFixed(2)+'s';
  if(g.slot === 'weapon'){
    return (g.type === 'musket' ? '远程' : '近战') + ' 攻击+' + g.atk +
      ' 射程' + g.range + ' 冷却' + g.cd.toFixed(2) + 's';
  }
  return '生命+' + g.hp + ' 护甲+' + g.def;
}
function gearTitle(g){ return g.icon + ' ' + g.name + ' [' + RARITIES[g.rarity].name + ']'; }
function addGear(g){
  if(state.gear.length >= GEAR_CAP){
    state.res.wood += 12;
    return false;
  }
  state.gear.push(g);
  queueSectionGuide('gear');
  return true;
}


// 仅占领后的黑帆军械坊可制造。沿用原武器槽和攻击类型，不加入随机池。
const PIRATE_RECIPES = {
  hook:{cost:{wood:12,stone:12,fiber:6}, weapon:{type:'sword',name:'海盗弯钩',icon:'🪝',atk:2,range:5,cd:.9}},
  gun:{cost:{wood:18,stone:22,fiber:12}, weapon:{type:'musket',name:'粗制海盗火枪',icon:'🏴‍☠️',atk:4,range:56,cd:1.7}}
};
