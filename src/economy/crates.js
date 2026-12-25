// ================= 漂流补给箱 =================
// 资源倍率随统一进度 threatGrowth() 平滑增长：g=0 为 1 倍，g=0.5 为 1.375 倍，g=1 封顶 2 倍（仅资源件数，不改装备/遗物/道具掉率）
function crateResourceMul(){
  const g = Math.max(0, Math.min(1, threatGrowth()));
  return 1 + 0.5*g + 0.5*g*g;
}
const crates = [];
let crateT = 25;
function spawnCrate(x, y, tier, marked){
  if(tier === true) tier = 2; else if(tier === false || tier === undefined) tier = 0;
  tier = Math.max(0, Math.min(2, tier|0));
  const loot = {};
  const kindNames = ['基础补给箱','中级走私箱','高级秘宝箱'];
  const totals = [ri(5, 12), ri(12, 22), ri(20, 34)];
  const baseTotal = totals[tier], mul = crateResourceMul();
  const total = Math.max(baseTotal, Math.round(baseTotal * mul));
  const ks = Object.keys(state.res);
  // 高级箱子资源更平均，避免纯运气只出同一种
  for(let i=0;i<total;i++){
    let k;
    if(tier >= 1 && i < 5) k = ks[i % ks.length]; else k = ks[ri(0, 4)];
    loot[k] = (loot[k] || 0) + 1;
  }
  const gearChance = [0.13, 0.44, 0.85][tier];
  const relicChance = [0.03, 0.12, 0.25][tier];
  const itemChance = [0.18, 0.36, 0.6][tier];
  const sgearChance = [0.10, 0.30, 0.55][tier]; // 船用装备独立掉落，不挤占船员装备
  let gear = null;
  if(Math.random() < gearChance) gear = rollGear(tier);
  let sgear = null;
  if(Math.random() < sgearChance) sgear = rollShipGear(tier);
  let item = null;
  const roll = Math.random();
  if(roll < relicChance) item = 'relic';
  else if(roll < relicChance + itemChance) item = 'item';
  crates.push({
    x: x !== undefined ? x : Math.max(30, Math.min(WORLD_W-30, boat.x + rnd(-1,1)*rnd(200, 500))),
    y: y !== undefined ? y : Math.max(30, Math.min(WORLD_H-30, boat.y + rnd(-1,1)*rnd(200, 500))),
    vx: rnd(-2, 2), vy: rnd(-2, 2),
    life: marked ? 120 : [150, 190, 240][tier], tier: tier, name: kindNames[tier], loot: loot,
    item: item, gear: gear, sgear: sgear, seed: Math.random()*10, marked: !!marked
  });
  return crates[crates.length-1];
}
function rollSeaCrateTier(roll){
  // 自然海面刷新：基础 90% / 中级 9.5% / 高级 0.5%；Boss、事件指定箱不走这里
  return roll < 0.90 ? 0 : roll < 0.995 ? 1 : 2;
}
function updateCrates(dt){
  if(activeLasso && !validLasso(activeLasso)) releaseLasso();
  crateT -= dt;
  if(crateT <= 0 && crates.length < 3){
    crateT = rnd(22, 40);
    spawnCrate(undefined, undefined, rollSeaCrateTier(Math.random()));
  }
  for(let i=crates.length-1; i>=0; i--){
    const c = crates[i];
    c.life -= dt;
    if(c.life <= 0){
      if(activeLasso?.box===c) releaseLasso();
      crates.splice(i,1);continue;
    }
    const hooked=activeLasso?.box===c;
    if(hooked){
      if(!reelCrate(dt)) continue;
    }else{
      c.x+=c.vx*dt;c.y+=c.vy*dt;
    }
    const reached=hooked || (c.shore
      ? state.docked===c.shore && crew.some(w=>w.hp>0 && !w.aboard && !w.hidden && !w.rallyBoarded &&
          !w.battleWound && !(w.delay>0) && insideIsland(c.shore,w.x,w.y) && Math.hypot(c.x-w.x,c.y-w.y)<12)
      : Math.hypot(c.x-boat.x,c.y-boat.y)<12);
    if(reached){
      const parts = [];
      Object.keys(c.loot).forEach(k => { gainRes(k, c.loot[k]); parts.push(RES_CN[k] + '+' + c.loot[k]); });
      if(c.item === 'relic'){
        const id = addRelic();
        if(id) parts.push(relicGainText(id));
      } else if(c.item === 'item'){
        const kinds = ['medkit', 'keg', 'fixkit'];
        const kind = kinds[ri(0, 2)];
        if(addItem(kind)) parts.push(kind === 'medkit' ? '💊' : kind === 'keg' ? '💣' : '🔧');
        else parts.push('木材+5');
      }
      if(c.gear){
        if(addGear(c.gear)){
          parts.push(gearTitle(c.gear));
          if(RARITIES[c.gear.rarity].glow){
            sparkBurst(c.x, c.y, RARITIES[c.gear.rarity].color);
            banner('✨ ' + c.name + '开出：' + gearTitle(c.gear));
          }
        } else parts.push('装备库满→木材+12');
      }
      if(c.sgear){
        if(addShipGear(c.sgear)){
          parts.push('⛴ ' + shipGearTitle(c.sgear));
          if(RARITIES[c.sgear.rarity].glow){
            sparkBurst(c.x, c.y, RARITIES[c.sgear.rarity].color);
            banner('✨ ' + c.name + '开出船用装备：' + shipGearTitle(c.sgear));
          }
        } else parts.push('船用装备库满→木材+12');
      }
      floatText(c.x, c.y - 8, '📦 ' + parts.join(' '), '#ffd94a');
      SFX.play('pickup');
      crates.splice(i, 1);
      updateHUD();
    }
  }
}

