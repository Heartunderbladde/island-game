// 只存材料清单的键。同类同级建筑共用清单，换岛、重排或拆除都不会指向另一笔造价。
const buildingGoals = new Map();
for(const [type,def] of Object.entries(BUILDINGS)){
  buildingGoals.set('build:'+type, {name:'建造'+def.name, cost:def.cost});
  for(let lv=1;lv<BUILD_MAX_LEVEL;lv++){
    buildingGoals.set('upgrade:'+type+':'+lv, {
      name:def.name+'升至 Lv.'+(lv+1), cost:upgradeCostFor(def,lv)
    });
  }
}
buildingGoals.set('build:smithy',{name:'建造铁匠铺',cost:SMITHY_COST});
buildingGoals.set('build:armory',{name:'建造武器铺',cost:ARMORY_COST});
buildingGoals.set('build:dock',{name:'建造船坞',cost:DOCK_COST});

function goalInfo(key){
  if(buildingGoals.has(key)) return buildingGoals.get(key);
  // 保留旧档中 hull、sail、tools、cannon 的原始键。
  if(typeof key !== 'string' || !Object.hasOwn(UP_INFO,key) || state.up[key]>=MAX_UP[key]) return null;
  return {name:UP_INFO[key].name+' Lv.'+(state.up[key]+1),cost:upCost(key)};
}
function goalPick(available,worker){
  if(!goal) return null;
  const info = goalInfo(goal);
  if(!info) return null;
  // 按尚缺的材料分工，先分派没人采的种类，再按缺口分配余下船员。
  const needed = available.filter(k=>info.cost[k]>state.res[k]);
  if(needed.length<2 || !worker) return needed[0];
  const assigned = {};
  for(const c of crew){
    if(c===worker || c.aboard || c.hidden) continue;
    const k = c.carry?.k || (['shore','gather'].includes(c.st) && c.pick);
    if(k) assigned[k]=(assigned[k]||0)+(c.carry?.n || carryAmt());
  }
  const coverage = k=>(assigned[k]||0)/(info.cost[k]-state.res[k]);
  return needed.reduce((a,b)=>coverage(a)<=coverage(b)?a:b);
}
function goalBlockHint(cost){
  if(!state.docked) return '停靠小岛后，船员会自动采集缺少的材料。';
  const missing = Object.keys(cost).filter(k=>cost[k]>state.res[k]);
  const banned = missing.filter(k=>prio[k]==='ban');
  if(banned.length) return '点岛屿面板的「'+banned.map(k=>RES_CN[k]).join('、')+'」解除禁采。';
  const absent = missing.filter(k=>!state.docked.res[k]);
  if(absent.length) return '本岛缺少'+absent.map(k=>RES_CN[k]).join('、')+'，可保留目标前往其他岛。';
  return '';
}
function checkGoal(){
  if(!goal) return;
  const info = goalInfo(goal);
  if(info && !canAfford(info.cost)) return;
  if(info){
    banner('✅ '+info.name+'所需材料已集齐！');
    SFX.play('goal');
  }
  goal = null;
  save();
  if(upOpen) renderUpPanel(true);
  if(state.docked) updateDockPanel(true);
}
function toggleGoal(key){
  const info = goalInfo(key);
  if(!info) return;
  if(goal!==key && canAfford(info.cost)){
    banner('✅ '+info.name+'所需材料已集齐！');
    return;
  }
  goal = goal===key ? null : key;
  refreshGatherers();
  save();
  if(upOpen) renderUpPanel(true);
  if(state.docked) updateDockPanel(true);
}
