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
  if(boarding || state.items.medkit <= 0) return;
  state.items.medkit--;
  state.pendingRest={};
  for(const c of crew){
    if(c.isCaptain && captainRestLeft!==null)continue;
    c.hp = crewMaxHp(c);
    if(!c.battleWound && (c.st === 'injured' || c.st === 'down')){ c.st = 'rest'; c.t = 1; }
  }
  floatText(boat.x, boat.y - 10, '💊 全员恢复', '#6fce62');
  save(); updateHUD();
}
function useKeg(){
  if(boarding || caveRun || state.items.keg <= 0) return;
  state.items.keg--;
  startKegBurst(boat.x,boat.y,!!state.docked);
  let hit = 0;
  function strike(target,kind){
    target.hp-=3;
    hit++;
    target.flashT=.25;
    cannonBurst(kind,target.x,target.y,{strong:true,lethal:target.hp<=0});
    floatText(target.x,target.y-22-((hit-1)%3)*(mobileMode?30:12),'炸药 -3','#ffe5a0');
  }
  if(state.docked){
    const foes = state.docked.boss && state.docked.boss.hp > 0
      ? state.docked.beasts.concat([state.docked.boss]) : state.docked.beasts;
    for(const b of foes){
      if(b.hp > 0 && Math.hypot(b.x-boat.x, b.y-boat.y) < 70){ strike(b,'hide');
        if(b.hp <= 0) beastDeath(state.docked, b); }
    }
  }
  for(const p of pirates.slice()){
    if(Math.hypot(p.x-boat.x, p.y-boat.y) < 70){ strike(p,'hull');
      if(p.hp <= 0) sinkPirate(p); }
  }
  if(monster && monster.state === 'active' && Math.hypot(monster.x-boat.x, monster.y-boat.y) < 80){
    strike(monster,'sea');
    if(monster.hp <= 0) killMonster();
  }
  if(!hit) floatText(boat.x, boat.y - (mobileMode?49:30), '轰！（没有炸到目标）', '#ffd94a');
  save(); updateHUD();
}
function hullLeakHint(source){
  return '⚠ '+(source?source+'造成':'')+'船体漏水！'+(mobileMode?'打开菜单堵漏':'按 3 堵漏')+'，优先用修理包，没有时用木材';
}
// 沿用原先按耐久缺口计算的木材价格，手动操作仅堵漏。
function hullRepairQuote(){
  const missing=Math.max(0,maxHp()-boat.hp);
  const needed=boat.hp>0 && boat.leak;
  const wood=needed?Math.min(10,Math.max(1,Math.ceil(missing/2)),Math.floor(state.res.wood)):0;
  const kit=needed && state.items.fixkit>0;
  const label=!needed?'无漏水':kit?'修理包堵漏':wood?'堵漏 '+wood+'木':'堵漏缺木材';
  return {needed,wood,kit,label,canPatch:!!(kit||wood)};
}
function repairHull(){
  const q=hullRepairQuote();
  if(!q.needed || over || boarding || caveRun) return false;
  if(!q.canPatch){floatText(boat.x,boat.y-10,'堵漏至少需要 1 木材','#ff8f8f');return false}
  if(q.kit)state.items.fixkit--;
  else state.res.wood-=q.wood;
  boat.leak=false;
  floatText(boat.x,boat.y-10,(q.kit?'修理包 -1':'木材 -'+q.wood)+' 已堵漏','#9fe08a');
  save(); updateHUD();
  if(upOpen) renderUpPanel(true);
  return true;
}
function useFixkit(){
  return repairHull();
}

let dockRepairT=0;
function updateDockRepair(dt){
  if(!state.docked || over || boarding || caveRun || boat.hp<=0 || boat.hp>=maxHp() || state.res.wood<1){
    dockRepairT=0;
    return;
  }
  dockRepairT+=dt;
  const ticks=Math.min(Math.floor(dockRepairT+1e-9),Math.floor(state.res.wood),Math.ceil((maxHp()-boat.hp)/2));
  if(!ticks)return;
  state.res.wood-=ticks;
  boat.hp=Math.min(maxHp(),boat.hp+ticks*2);
  dockRepairT=boat.hp>=maxHp()||state.res.wood<1?0:Math.max(0,dockRepairT-ticks);
}

