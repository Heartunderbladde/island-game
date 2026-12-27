// ================= 道具 =================
function caveHealingTeam(){
  if(boarding?.result || caveRun?.phase==='result') return null;
  return caveRun?.team || (boarding?.cave ? boarding.ours : null);
}
function canHealCave(team){
  return state.items.medkit>0 && team?.some(f=>f.hp>0 && f.hp<f.maxHp);
}
function useMedkit(){
  if(caveRun || boarding?.cave){
    const team=caveHealingTeam();
    if(!canHealCave(team)) return;
    state.items.medkit--;
    for(const f of team)if(f.hp>0 && f.hp<f.maxHp)f.hp=f.maxHp;
    save();
    if(caveRun?.phase==='merchant')renderCaveRoom();
    else if(caveRun)updateCaveInfo();
    else updateCaveMedkit();
    return;
  }
  if(state.items.medkit <= 0) return;
  state.items.medkit--;
  for(const c of crew){
    if(c.isCaptain && captainRestLeft!==null)continue;
    c.hp = crewMaxHp(c);
    if(!c.battleWound && (c.st === 'injured' || c.st === 'down')){ c.st = 'rest'; c.t = 1; }
  }
  floatText(boat.x, boat.y - 10, '💊 全员恢复', '#6fce62');
  save(); updateHUD();
}
function useKeg(){
  if(state.items.keg <= 0) return;
  state.items.keg--;
  flashes.push({x: boat.x, y: boat.y, r: 6, life: 0.5, color: '255,200,80'});
  let hit = 0;
  if(state.docked){
    const foes = state.docked.boss && state.docked.boss.hp > 0
      ? state.docked.beasts.concat([state.docked.boss]) : state.docked.beasts;
    for(const b of foes){
      if(b.hp > 0 && Math.hypot(b.x-boat.x, b.y-boat.y) < 70){ b.hp -= 3; hit++;
        if(b.hp <= 0) beastDeath(state.docked, b); }
    }
  }
  for(const p of pirates.slice()){
    if(Math.hypot(p.x-boat.x, p.y-boat.y) < 70){ p.hp -= 3; hit++;
      if(p.hp <= 0) sinkPirate(p); }
  }
  if(monster && monster.state === 'active' && Math.hypot(monster.x-boat.x, monster.y-boat.y) < 80){
    monster.hp -= 3; hit++;
    if(monster.hp <= 0) killMonster();
  }
  if(!hit) floatText(boat.x, boat.y - 10, '轰！（没有炸到目标）', '#ffd94a');
  save(); updateHUD();
}
function hullLeakHint(source){
  return '⚠ '+(source?source+'造成':'')+'船体漏水！'+(mobileMode?'打开菜单修船':'按 3 修船')+'，优先用修理包，没有时用木材';
}
// 主船每次最多修 20 点。木材按需取整，余料不够时允许先修一部分。
function hullRepairQuote(){
  const missing=Math.max(0,maxHp()-boat.hp);
  const needed=boat.hp>0 && (missing>0 || boat.leak);
  const wood=needed?Math.min(10,Math.max(1,Math.ceil(missing/2)),Math.floor(state.res.wood)):0;
  return {needed,wood,hp:Math.min(missing,wood*2)};
}
function repairHull(withWood){
  const q=hullRepairQuote();
  if(!q.needed || over) return false;
  if(withWood){
    if(!q.wood){ floatText(boat.x,boat.y-10,'修船至少需要 1 木材','#ff8f8f'); return false; }
    state.res.wood-=q.wood;
  }else{
    if(state.items.fixkit<=0) return false;
    state.items.fixkit--;
  }
  const before=boat.hp, leak=boat.leak;
  boat.hp=Math.min(maxHp(),before+(withWood?q.hp:20));
  boat.leak=false;
  const gain=boat.hp-before;
  floatText(boat.x,boat.y-10,(withWood?'木材 -'+q.wood:'🔧')+
    (gain>0?' 耐久 +'+Number(gain.toFixed(1)):'')+(leak?' 已堵漏':''),'#9fe08a');
  save(); updateHUD();
  if(upOpen) renderUpPanel(true);
  return true;
}
function useFixkit(){
  return repairHull(state.items.fixkit<=0);
}

