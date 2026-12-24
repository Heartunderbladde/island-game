// ================= 船用装备（v3.9） =================
// 与船员装备独立的掉落/库存/槽位体系：船载火炮、加强钢板、特制帆
const SHIP_GEAR_TYPES = {
  shipcannon: {
    name: '船载火炮', icon: '💣', slot: 'shipcannon',
    names: [
      ['旧铜臼炮','水手小炮','码头老炮'],
      ['精钢速射炮','双联海炮','鲨颚重炮'],
      ['潮汐加农','龙骨重炮','碎浪轰鸣'],
      ['深渊龙息炮','海神雷霆','怒涛龙吟'],
      ['万海归墟炮','永夜灭世','海神终焉']
    ],
    stats: r => ({atk: 1 + Math.ceil(r*0.75), cdMul: +(1 - 0.05*(r+1)).toFixed(2)})
  },
  plate: {
    name: '加强钢板', icon: '⛨', slot: 'plate',
    names: [
      ['旧铁板','补丁钢板','码头护板'],
      ['精钢护甲','双层船板','鲸骨护舷'],
      ['潮汐钢甲','龙骨护板','碎浪壁垒'],
      ['深渊龙鳞板','海神护盾','怒涛铁壁'],
      ['万海不灭甲','永夜神盾','海神王座板']
    ],
    stats: r => ({hp: 10 + r*10, def: 1 + r})
  },
  sails: {
    name: '特制帆', icon: '⛵', slot: 'sails',
    names: [
      ['补丁帆','旧帆布','水手粗帆'],
      ['轻风快帆','海鸥之翼','流线白帆'],
      ['潮汐之翼','龙骨风帆','追风者'],
      ['深渊暗帆','海神风暴','怒涛疾影'],
      ['万海归墟帆','永夜天翼','海神垂怜']
    ],
    stats: r => ({spdMul: +(1 + 0.08*(r+1)).toFixed(2)})
  }
};
const SHIP_GEAR_CAP = 12;
function makeShipGear(type, rarity){
  rarity = Math.max(0, Math.min(RARITIES.length-1, rarity|0));
  const def = SHIP_GEAR_TYPES[type];
  const names = def.names[rarity];
  return Object.assign({id: 'sg' + (++gearSeq), type: type, rarity: rarity,
    name: names[ri(0, names.length-1)], icon: def.icon, slot: def.slot}, def.stats(rarity));
}
function rollShipGear(tier, forcedType, minRarity){
  tier = Math.max(0, Math.min(2, tier|0));
  const weights = GEAR_TIER_WEIGHTS[tier];
  let total = weights.reduce((a,b) => a+b, 0), roll = Math.random()*total, rarity = 0;
  for(let i=0;i<weights.length;i++){ roll -= weights[i]; if(roll <= 0){ rarity = i; break; } }
  rarity = Math.max(rarity, minRarity || 0);
  rarity = Math.min(rarity,hasTech('arkAnalysis')?4:hasTech('engineering')?3:2);
  const types = Object.keys(SHIP_GEAR_TYPES);
  return makeShipGear(forcedType || types[ri(0, types.length-1)], rarity);
}
function addShipGear(g){
  if(state.shipGear.length >= SHIP_GEAR_CAP){ state.res.wood += 12; return false; }
  state.shipGear.push(g);
  return true;
}
function shipGearStatText(g){
  if(g.slot === 'shipcannon') return '炮击伤害+' + g.atk + ' 冷却×' + g.cdMul.toFixed(2);
  if(g.slot === 'plate') return '耐久上限+' + g.hp + ' 受击减伤 ' + g.def;
  return '航速 ×' + g.spdMul.toFixed(2);
}
function shipGearTitle(g){ return g.icon + ' ' + g.name + ' [' + RARITIES[g.rarity].name + ']'; }
function shipEquipOf(slot){
  const id = state.shipEquip[slot];
  return state.shipGear.find(g => g.id === id) || null;
}
function shipPlateDef(){ const p = shipEquipOf('plate'); return p ? p.def : 0; }
function equipShipGear(g){
  state.shipEquip[g.slot] = g.id;
  if(g.slot==='plate') boat.hp=Math.min(boat.hp,maxHp());
  banner(g.icon + ' 已装上「' + g.name + '」（' + SHIP_GEAR_TYPES[g.slot].name + '）');
  SFX.play('upgrade');
  save();
}
function unequipShipGear(slot){
  delete state.shipEquip[slot];
  if(slot==='plate') boat.hp=Math.min(boat.hp,maxHp());
  save();
}
