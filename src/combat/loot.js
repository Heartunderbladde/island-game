// ================= 掉落物 =================
const pickups = [];
function dropPickup(isl, x, y, kind, amount, gear){
  pickups.push({x: x+rnd(-3,3), y: y+rnd(-3,3), kind: kind, amount: amount || 2, isl: isl,
    gear: gear || null, phase: rnd(0, 10)});
}
function dropGearPickup(isl, x, y, tier, minRarity){
  const g = rollGear(tier, null, minRarity || 0);
  dropPickup(isl, x+rnd(-7,7), y+rnd(-7,7), 'gear', 1, g);
  return g;
}
// 普通野兽、岛上巨兽和深渊之主都掉 meat。资源点和货物的 food 不属于战利品。
function animalFoodPickup(pk){
  return pk.kind==='meat';
}
function collectPickup(pk,patrolHome=null){
  if(patrolHome && (!animalFoodPickup(pk) || pk.isl!==patrolHome))return;
  const i = pickups.indexOf(pk);
  if(i < 0) return;
  pickups.splice(i, 1);
  if(patrolHome && state.docked!==patrolHome){
    creditIsland(patrolHome,'food',pk.amount);
    return;
  }
  SFX.play('pickup');
  if(animalFoodPickup(pk)){
    gainRes('food', pk.amount);
    floatResources(pk.x, pk.y, {food:pk.amount}, '#e05a4a');
  } else if(pk.kind === 'relic'){
    const id = addRelic();
    if(id) floatText(pk.x, pk.y, relicGainText(id), '#d8b4fe');
    else floatText(pk.x, pk.y, '💊 药包', '#ffd94a');
  } else if(pk.kind === 'gear'){
    const g = pk.gear;
    if(addGear(g)){
      floatText(pk.x, pk.y-4, gearTitle(g), RARITIES[g.rarity].color);
      banner((RARITIES[g.rarity].glow ? '✨ ' : '') + '获得装备：' + gearTitle(g) + ' · ' + gearStatText(g));
      if(RARITIES[g.rarity].glow) sparkBurst(pk.x, pk.y, RARITIES[g.rarity].color);
    } else { floatText(pk.x,pk.y-20,'装备库满','#8fd3ff'); floatResources(pk.x,pk.y,{wood:12},'#8fd3ff'); }
  } else {
    const kinds = ['medkit', 'keg', 'fixkit'];
    const kind = kinds[ri(0, 2)];
    const icon = kind === 'medkit' ? '💊 药包' : kind === 'keg' ? '💣 火药桶' : '🔧 修理包';
    if(addItem(kind)) floatText(pk.x, pk.y, icon, '#ffd94a');
    else { floatText(pk.x,pk.y-20,'道具栏满','#8fd3ff'); floatResources(pk.x,pk.y,{wood:5},'#8fd3ff'); }
  }
  updateHUD();
}
function finalBossDamage(b,raw,kind){
  const phase=b.hp/b.maxHp>.7?1:b.hp/b.maxHp>.35?2:3;
  const mul=kind==='cannon'?[.6,.75,.9][phase-1]:kind==='ranged'?[.35,.55,.75][phase-1]:[.8,1,1.2][phase-1];
  const cap=kind==='cannon'?[6,10,14][phase-1]:kind==='ranged'?[4,7,10][phase-1]:[8,12,16][phase-1];
  return Math.max(1,Math.min(cap,Math.round(raw*mul*(hasTech('arkAnalysis')?1.15:1))));
}
function crewHitEnemy(b,raw,w,src){
  let dmg=raw;
  if(w?.type==='watergun'){
    dmg=1;
    if(src && !src.isCaptain)watergunShot(src,b.x,b.y,true);
  }else if(b.isFinal)dmg=finalBossDamage(b,raw,w&&w.type==='musket'?'ranged':'melee');
  else if(b.isRaider&&w&&w.type==='musket')dmg=Math.max(1,Math.round(raw*(hasTech('tactics') ? 0.9 : 0.8))-(b.raiderArmor||0));
  b.hp-=dmg;
  if(b.hp>0&&!b.isRaider){b.aggro=true;b.provokeT=10;if(src&&src.hp>0&&!src.hidden)b.target=src;}
  return dmg;
}
