// ================= 铁匠铺 / 武器铺 =================
const SMITHY_COST = {wood: 90, stone: 100, fiber: 50};
const ARMORY_COST = {wood: 120, stone: 100, fiber: 70};
const FORGE_BASE = {
  sword: {wood: 20, stone: 20, fiber: 10},
  armor: {wood: 20, stone: 25, fiber: 15},
  musket: {wood: 30, stone: 35, fiber: 20}
};
const FORGE_QUALITY = [
  {name: '普通锻造', tier: 0, minRarity: 0, mul: 1.0, req: '—'},
  {name: '精品锻造', tier: 1, minRarity: 1, mul: 2.4, req: '工具Lv.2'},
  {name: '大师锻造', tier: 2, minRarity: 2, mul: 4.5, req: '2件战利品'}
];
function forgeReqOk(q){
  if(q === 1) return state.up.tools >= 2;
  if(q === 2) return trophyCount() >= 2;
  return true;
}
function forgeCost(type, q){
  const base = FORGE_BASE[type], out = {};
  Object.keys(base).forEach(k => { out[k] = Math.ceil(base[k] * FORGE_QUALITY[q].mul); });
  return out;
}
function popHtml(need){
  const cur = crewCount();
  return '<span style="color:' + (cur >= need ? '#9fe08a' : '#ff8f8f') + '">人口 ' + cur + '/' + need + '</span>';
}
function condHtml(cost){
  return Object.keys(cost).map(rk => {
    const cur = state.res[rk] || 0;
    return '<span style="color:' + (cur >= cost[rk] ? '#9fe08a' : '#ff8f8f') + '">' +
      RES_CN[rk] + ' ' + cur + '/' + cost[rk] + '</span>';
  }).join(' ');
}
function reqChips(cost){
  return Object.keys(cost).map(k => {
    const cur = state.res[k] || 0, need = cost[k];
    const ok = cur >= need;
    return '<span class="chip ' + (ok ? 'ok' : 'bad') + '">' + RES_CN[k] +
      ' <b class="num">' + cur + '</b> / <b class="num">' + need + '</b>' +
      (ok ? ' ✓' : '') + '</span>';
  }).join('');
}
function popChip(need){
  const cur = crewCount(), ok = cur >= need;
  return '<span class="chip ' + (ok ? 'ok' : 'bad') + '">人口 <b class="num">' + cur +
    '</b> / <b class="num">' + need + '</b> ' + (ok ? '✓' : '缺 ' + (need - cur)) + '</span>';
}
function costTxtHtml(cost){
  return Object.keys(cost).map(rk =>
    '<span style="color:' + (state.res[rk] >= cost[rk] ? '#9fe08a' : '#ff8f8f') + '">' +
    RES_CN[rk] + cost[rk] + '</span>').join(' ');
}
function buildWorkshop(o, kind){
  if(o.antarctica)return;
  const needCrew = kind === 'smithy' ? 30 : 40;
  if(crewCount() < needCrew){ banner('⚒ 需要 ' + needCrew + ' 人口解锁' + (kind === 'smithy' ? '铁匠铺' : '武器铺')); return; }
  if(!o || o[kind]) return;
  const cost = kind === 'smithy' ? SMITHY_COST : ARMORY_COST;
  if(!canAfford(cost)) return;
  pay(cost,'build:'+kind);
  o[kind] = true;
  o[kind + 'Pos'] = buildingPlot(o);
  SFX.play('build');
  banner(kind === 'smithy' ? '⚒ 铁匠铺建成：可锻造剑与铠甲' : '🗡 武器铺建成：可铸造火枪');
  save(); updateDockPanel(); updateHUD();
}
function healAtClinic(o){
  if(!o||!o.buildings.some(b=>b.type==='clinic'))return;
  const cost={food:6,water:4};if(!pay(cost))return;
  const patients=crew.concat(o.garrisonCrew||[]);for(const c of patients){c.hp=Math.min(crewMaxHp(c),Math.max(1,c.hp)+12);if(!c.battleWound && (c.st==='down'||c.st==='injured')){c.st='rest';c.t=3}}
  banner('⚕ 诊所完成救治：本岛船员恢复生命，伤员可重新休整');SFX.play('pickup');save();updateDockPanel(true);
}
function forgeGear(o, station, type, q){
  if(!o) return;
  if(station === 'smithy' && !o.smithy){ banner('需要先建造铁匠铺'); return; }
  if(station === 'armory' && !o.armory){ banner('需要先建造武器铺'); return; }
  if(station === 'armory' && type !== 'musket') return;
  if(station === 'smithy' && type === 'musket') return;
  if(!forgeReqOk(q)){ banner('锻造条件不足：' + FORGE_QUALITY[q].req); return; }
  const cost = forgeCost(type, q);
  if(!canAfford(cost)) return;
  pay(cost);
  const g = rollGear(FORGE_QUALITY[q].tier, type, FORGE_QUALITY[q].minRarity);
  const ok = addGear(g);
  SFX.play('upgrade');
  if(ok){
    banner('⚒ 打造出 ' + gearTitle(g) + ' · ' + gearStatText(g));
    if(RARITIES[g.rarity].glow){ sparkBurst(boat.x, boat.y, RARITIES[g.rarity].color); SFX.play('goal'); }
  } else {
    banner('装备库已满，' + gearTitle(g) + '折算成木材+12');
  }
  save(); updateDockPanel(); updateHUD();
  if(gearOpen) renderGearPanel(true);
}


function captureCampForge(o){
  if(o!==state.docked || !takeCampForge(o)) return;
  SFX.play('build');
  banner('已占领黑帆军械坊，可打造海盗武器');
  save();updateDockPanel(true);updateHUD();
}
function forgePirateWeapon(o,id){
  const recipe=PIRATE_RECIPES[id];
  if(o!==state.docked || !o?.capturedForge || !o.campChestDone || !recipe?.weapon) return;
  if(!canAfford(recipe.cost) || !pay(recipe.cost)) return;
  const g={id:'g'+(++gearSeq),slot:'weapon',rarity:0,...recipe.weapon};
  const ok=addGear(g);
  SFX.play('upgrade');
  banner(ok ? '⚒ 打造出 '+gearTitle(g)+' · '+gearStatText(g) : '装备库已满，'+g.name+'折算成木材+12');
  save();updateDockPanel(true);updateHUD();
  if(gearOpen) renderGearPanel(true);
}
