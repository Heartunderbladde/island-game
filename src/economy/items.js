// ================= 道具 =================
function useMedkit(){
  if(state.items.medkit <= 0) return;
  state.items.medkit--;
  for(const c of crew){
    c.hp = crewMaxHp(c);
    if(c.st === 'injured' || c.st === 'down'){ c.st = 'rest'; c.t = 1; }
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
function useFixkit(){
  if(state.items.fixkit > 0){
    state.items.fixkit--;
    boat.hp = Math.min(maxHp(), boat.hp + 20);
    boat.leak = false;
    floatText(boat.x, boat.y - 10, '🔧 船体修复+20', '#6fce62');
  } else if(boat.leak && state.res.wood >= 10){
    state.res.wood -= 10;
    boat.leak = false;
    floatText(boat.x, boat.y - 10, '🪵 用木材堵住了漏洞', '#6fce62');
  } else {
    floatText(boat.x, boat.y - 10, '没有修补工具', '#ff8f8f');
    return;
  }
  save(); updateHUD();
}

// ================= 目标升级 =================
function goalPick(){
  if(!goal || state.up[goal] >= MAX_UP[goal]) return null;
  const cost = upCost(goal);
  for(const k of ['wood','stone','fiber','food','water']){
    if(cost[k] && state.res[k] < cost[k]) return k;
  }
  return 'done';
}
function checkGoal(){
  if(goal && goalPick() === 'done'){
    banner('✅ ' + UP_INFO[goal].name + ' 材料已足够，可以升级了！');
    SFX.play('goal');
    goal = null;
    save();
    if(upOpen) renderUpPanel(true);
  }
}

