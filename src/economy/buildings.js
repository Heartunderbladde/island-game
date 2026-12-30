// ================= 建筑 =================
const ITEM_PRODUCTION_SECONDS = 30;
const BUILDINGS = {
  house:      {name: '居民房屋', icon:'🏠', cost: {wood: 18, stone: 6, fiber: 8}, color: '#d8b45a', unlock: 2, capacity: 4},
  // 沿用原存档中的 ranch 键，保留升级、修复、目标与食物产量。
  ranch:      {name: '捕鱼场', icon:'🐟', cost: {wood: 60, stone:30, fiber: 30}, res: 'food',  out: 2, interval: 10, color: '#59b9de', unlock: 5},
  distillery: {name: '蒸馏厂', icon:'💧', cost: {wood: 70, stone: 50, fiber:30}, res: 'water', out: 2, interval: 7,  color: '#4aa8e0', unlock: 5},
  lumber:     {name: '伐木场', icon:'🪵', cost: {wood: 30, stone: 15}, res: 'wood',  out: 2, interval: 8,  color: '#8b5a2b', unlock: 10},
  quarry:     {name: '石材厂', icon:'🪨', cost: {wood: 45, stone: 25}, res: 'stone', out: 2, interval: 10, color: '#9a9a9a', unlock: 15},
  laboratory: {name: '方舟实验室', icon:'⚗', cost:{wood:60,stone:50,fiber:30}, color:'#8fd3ff', unlock:10},
  fiberworks: {name: '纤维厂', icon:'🌿', cost: {wood: 50, stone: 35, fiber:20}, res: 'fiber', out: 2, interval: 8,  color: '#6fce62', unlock: 20},
  // 复合工坊和基础生产共用所在岛的库存规则。
  kitchen:    {name: '配给厨房', icon:'🍲', cost:{wood:45,stone:20,fiber:20},res:'food',out:8,inputs:{food:2,wood:1},interval:7,color:'#e8c979',unlock:20,tech:'fieldKitchen'},
  collector:  {name: '集雨水站', icon:'☔', cost:{wood:50,stone:35,fiber:25},res:'water',out:6,inputs:{wood:1,fiber:1},interval:7,color:'#8fd3ff',unlock:20,tech:'rainCapture'},
  clinic:     {name: '潮汐诊所', icon:'⚕', cost:{wood:70,stone:45,fiber:45},item:'medkit',itemName:'药包',out:1,interval:ITEM_PRODUCTION_SECONDS,color:'#9fe08a',unlock:30,tech:'medicine'},
  powderworks:{name: '潮汐火药坊', icon:'🧨', cost:{wood:110,stone:90,fiber:60},item:'keg',itemName:'炸药',out:1,interval:ITEM_PRODUCTION_SECONDS,color:'#ff9966',unlock:60},
  beacon:     {name: '潮汐灯塔', icon:'🗼', cost:{wood:160,stone:180,fiber:120},color:'#ffe5a0',unlock:100,tech:'lighthouse'}
};
const TECHS={
  carpentry:{icon:'🪚',name:'框架营造',pop:BUILDINGS.laboratory.unlock,cost:{wood:35,fiber:25},time:20,desc:'解锁居民房屋升级，每级额外增加2容量。'},
  fieldKitchen:{icon:'🍲',name:'远航配给',pop:20,cost:{wood:45,food:30,fiber:20},time:25,desc:'解锁配给厨房。每轮用 2 食物和 1 木材烧制 8 食物。'},
  rainCapture:{icon:'☔',name:'凝水集雨',pop:20,cost:{stone:45,fiber:30,water:25},time:28,desc:'解锁集雨水站。每轮用 1 木材和 1 纤维制取 6 水。'},
  telescope:{icon:'🔭',name:'潮汐望远镜',pop:28,cost:{wood:50,stone:40,fiber:30},time:30,desc:'解锁「岛屿情报」：远程实时查看各岛驻守、待运库存、建筑废墟与敌情，并可一键设为自动航行目标。'},
  medicine:{icon:'⚕',name:'航海医学',pop:30,cost:{wood:55,fiber:50,food:35},time:32,desc:'解锁潮汐诊所，停靠时可救治伤员，驻守到岗可生产药包。'},
  lowLight:{icon:'👓',name:'低光眼镜',pop:32,requires:'telescope',cost:{wood:65,stone:55,fiber:40},time:34,desc:'提升夜间观测亮度，解锁二级望远镜研究。'},
  engineering:{icon:'⚙',name:'旧世工程',pop:35,cost:{wood:80,stone:75,fiber:45},time:36,desc:'解锁船体与船帆的5–8级、工具的5–12级高阶改造。解锁船炮3–4级。'},
  telescope2:{icon:'🔭',name:'二级望远镜',pop:38,requires:'lowLight',cost:{wood:85,stone:80,fiber:50},time:38,desc:'从岛屿情报进入实时观测，查看驻守、生产与战况。观测期间世界照常运行。'},
  ballistics:{icon:'💥',name:'破甲炮术',pop:40,cost:{wood:70,stone:95,fiber:55},time:40,desc:'炮弹可穿透重壳与装甲，保留高火力但需应对近身压力。解锁船炮5–6级。'},
  tactics:{icon:'🛡',name:'协同接舷',pop:50,cost:{wood:90,fiber:75,food:60},time:45,desc:'解锁抗伤/输出战术分工与更可靠的掩护协作。解锁船炮7–8级。'},
  cartography:{icon:'🗺',name:'潮汐测绘',pop:60,cost:{wood:100,stone:80,fiber:80},time:50,desc:'解锁四海潮汐守卫图鉴、封印状态与方舟航路记录。解锁船炮9–10级。'},
  arkAnalysis:{icon:'🗝',name:'方舟解析',pop:80,cost:{wood:150,stone:160,fiber:120},time:65,desc:'解析四枚潮汐密钥，获得挑战深渊之主核心防护的准备。解锁船炮11–12级。'},
  lighthouse:{icon:'🗼',name:'新岸灯塔网络',pop:100,cost:{wood:220,stone:240,fiber:180,food:120,water:120},time:80,desc:'解锁潮汐灯塔，把各岛建设与最终的新岸航路连成网络。'}
};
function hasTech(id){return !!state.tech.researched[id]}
// 仅原有资源工坊在研究后保留蓝图，诊所仍需 30 人。
function productionBlueprintKnown(def){return !!(def?.res && def.tech && hasTech(def.tech))}
function labPower(){let n=0;for(const o of islands)for(const b of o.buildings)if(b.type==='laboratory'&&buildingIsActive(b))n+=1+((b.level||1)-1)*.35;return n}
function researchBlockReason(id){
  const t=TECHS[id];if(!t)return '未知科技';
  if(hasTech(id))return '已研究';
  if(crewCount()<t.pop)return '需人口 '+t.pop+'（当前 '+crewCount()+'）';
  if(t.requires&&!hasTech(t.requires))return '需先研究「'+TECHS[t.requires].name+'」';
  if(labPower()<=0)return '需先建方舟实验室';
  if(state.tech.active){
    const cur=TECHS[state.tech.active];
    return state.tech.active===id?'正在研究中':'已有研究：'+(cur?cur.name:state.tech.active);
  }
  if(!canAfford(t.cost)){
    const lack=Object.keys(t.cost).filter(k=>state.res[k]<t.cost[k]).map(k=>(t.cost[k]-state.res[k])+' '+RES_CN[k]);
    return '还缺 '+lack.join('、');
  }
  return '';
}
function startResearch(id){
  const t=TECHS[id];if(!t)return false;
  const why=researchBlockReason(id);
  if(why){banner('⚠ 无法研究「'+t.name+'」：'+why);renderTechPanel(true);return false;}
  pay(t.cost);
  state.tech.active=id;state.tech.progress=0;SFX.play('upgrade');save();renderTechPanel(true);
  return true;
}
function updateResearch(dt){
  const id=state.tech.active;if(!id)return;
  const t=TECHS[id];if(!t){state.tech.active=null;state.tech.progress=0;return}
  const power=labPower();if(power<=0)return;
  state.tech.progress+=dt*power;
  if(state.tech.progress>=t.time){state.tech.progress=t.time;state.tech.researched[id]=true;state.tech.active=null;
    addJournalEvent('research-'+id,'research','研究完成：'+t.name,t.desc);
    banner('⚗ 研究完成：'+t.icon+t.name+' · '+t.desc);SFX.play('goal');save();updateHUD();if(state.docked)updateDockPanel(true);
    if(techOpen)renderTechPanel(true);
    if(id==='arkAnalysis'&&trophyCount()>=4)awakenFinalBoss()}
}
function buildingMaxed(b){return (b.level||1)>=BUILD_MAX_LEVEL||(b.type==='house'&&!hasTech('carpentry'))}
function buildingRecipeOut(type){
  const d=BUILDINGS[type];
  return d?.out ?? 1;
}
function buildingRecipeLine(type, level=1){
  const d=BUILDINGS[type];
  if(!d?.interval) return '';
  const iv = (d.interval / (level || 1)).toFixed(1);
  const result=buildingRecipeOut(type)+' '+(d.itemName||RES_CN[d.res])+' / '+iv+'s';
  if(!d.inputs) return '产出：'+result;
  const inputs = Object.keys(d.inputs).map(k => d.inputs[k]+' '+RES_CN[k]).join(' + ');
  return '配方：'+inputs+' → '+result;
}
function productionInventory(o){return state.docked===o ? state.res : o.stock}
function creditIsland(o,k,n){
  if(state.docked===o) gainRes(k,n);
  else o.stock[k]=(o.stock[k]||0)+n;
}
function recipeMissing(def,o){
  const out = [], stock=productionInventory(o);
  for(const k of Object.keys(def.inputs)){
    const lack = def.inputs[k] - (stock[k] || 0);
    if(lack > 0) out.push({key: k, lack: lack});
  }
  return out;
}
function itemProductionBlock(o,b){
  if(o.pirateBase)return '海盗岛无生产岗位';
  if(b.construction)return '施工中';
  if(b.ruined||b.hp<b.maxHp)return '等待修复';
  if(aliveRaiders(o).length)return '海盗入侵';
  if(itemCount()+buildingRecipeOut(b.type)>itemSlots())return '道具已满';
  return '';
}
function produceBuilding(o,type){
  const d=BUILDINGS[type];
  const amount=buildingRecipeOut(type);
  // 道具直接入主船。扣料前检查整批容量，避免拾取时的满仓折木规则。
  if(d.item && itemCount()+amount>itemSlots())return false;
  if(d.inputs){
    if(recipeMissing(d,o).length) return false;
    const stock=productionInventory(o);
    for(const k in d.inputs) stock[k]-=d.inputs[k];
  }
  if(d.item){
    state.items[d.item]+=amount;
    queueSectionGuide(d.item);
  }else creditIsland(o,d.res,amount);
  return true;
}
function buildingDesc(type,level=1){
  const d=BUILDINGS[type];
  if(type==='house')return hasTech('carpentry')?'提供人口容量；升级每级再+2，无需驻守':crewCount()>=TECHS.carpentry.pop?'提供4人口容量；研究「框架营造」后可升级':'提供4人口容量，无需驻守';
  if(type==='laboratory')return '选择科技进行研究；多座实验室与升级提高研究速度';
  if(d.item)return buildingRecipeLine(type,level)+' · 直接存入主船道具栏，满仓暂停，腾出空位后继续。'+
    (type==='clinic'?'停靠时另可消耗食物6、水4，救治本岛船员与驻守伤员。':'');
  if(type==='beacon')return '点亮新岸航路，记录四海封印与漂流者共享网络';
  if(d.inputs) return buildingRecipeLine(type,level)+' · 停靠时用船上物资，离岛后用本岛库存';
  return (type==='ranch'?'仅限水边的鱼群资源点 · ':'')+buildingRecipeLine(type,level);
}
const BUILD_MAX_LEVEL = 4;
// 建筑升级造价：L1→L2 ×2，L2→L3 ×4，L3→L4 ×6
function upgradeCostFor(def, level){
  const mul = [0, 2, 4, 6, 8][level] || 8;
  const out = {};
  Object.keys(def.cost).forEach(k => out[k] = Math.ceil(def.cost[k] * mul));
  return out;
}
function buildingMaxHp(level){ return 160 + Math.max(0,(level||1)-1)*80; }
function ensureBuildingState(b){
  b.level = Math.max(1,Math.floor(b.level||1));
  b.maxHp = buildingMaxHp(b.level);
  const ruined = !!b.ruined || (typeof b.hp === 'number' && b.hp <= 0);
  b.ruined = ruined;
  b.hp = ruined ? 0 : Number.isFinite(b.hp) ? Math.max(1,Math.min(b.maxHp,b.hp)) : b.maxHp;
  b.t = Number.isFinite(b.t) ? b.t : 0;
  b.flashT = Number.isFinite(b.flashT) ? b.flashT : 0;
  return b;
}
function buildingIsActive(b){ return !!b && !b.ruined && b.hp > 0; }
function buildingInvestedCost(b){
  const def = BUILDINGS[b.type], total = {};
  if(!def) return total;
  Object.keys(def.cost).forEach(k => total[k] = def.cost[k]);
  for(let lv=1;lv<(b.level||1);lv++){
    const cost = upgradeCostFor(def,lv);
    Object.keys(cost).forEach(k => total[k] = (total[k]||0)+cost[k]);
  }
  return total;
}
function repairCostFor(b){
  const invested = buildingInvestedCost(b), out = {};
  const max=buildingMaxHp(b.level);
  const lost=b.ruined ? max : Math.max(0,max-b.hp);
  for(const k in invested) out[k]=Math.ceil(invested[k]*lost/(2*max));
  return out;
}
function aliveRaiders(o){ return o.beasts.filter(b => b.isRaider && b.hp > 0); }
function repairProblem(o,b){
  if(aliveRaiders(o).length) return '先清除岛上所有登岛海盗';
  const cost = repairCostFor(b), missing = [];
  for(const k of Object.keys(cost)){
    const lack = Math.max(0,cost[k]-(state.res[k]||0));
    if(lack > 0) missing.push(RES_CN[k]+' '+lack);
  }
  return missing.length ? '材料不足：'+missing.join('、') : '';
}
function damageBuilding(o,b,amount){
  ensureBuildingState(b);
  if(!buildingIsActive(b)) return;
  const dmg = Math.max(1,Math.round(amount||1));
  b.hp = Math.max(0,b.hp-dmg);
  o.repairCheckT=0;
  b.flashT = 0.2;
  flashes.push({x:b.pos.x,y:b.pos.y-5,r:4,life:0.22,color:'255,100,80'});
  if(b.hp > 0) return;
  b.ruined = true;
  b.t = 0;
  for(const r of o.beasts) if(r.buildingTarget===b){ r.buildingTarget=null;r.atkT=0; }
  for(let i=0;i<20;i++) particles.push({x:b.pos.x+rnd(-13,13),y:b.pos.y+rnd(-9,5),
    vx:rnd(-10,10),vy:rnd(-16,2),life:rnd(.55,1.25),size:ri(1,2),color:i%3?'#817260':'#b09a7c'});
  flashes.push({x:b.pos.x,y:b.pos.y-4,r:18,life:.7,color:'190,150,110'});
  SFX.play('demolish');
  banner('🏚 '+o.name+'的'+BUILDINGS[b.type].name+' Lv.'+b.level+'被海盗拆成废墟！清剿后可修复');
  save();updateHUD();if(state.docked===o)updateDockPanel(true);
}
function repairBuilding(o,b){
  if(!b || !b.ruined) return false;
  const problem = repairProblem(o,b);
  if(problem){ banner('🔧 '+problem);return false; }
  const cost = repairCostFor(b);
  if(!pay(cost)) return false;
  restoreBuilding(o,b,false);
  return true;
}
function restoreBuilding(o,b,automatic){
  if(b.ruined) b.t=0;
  b.ruined = false;
  b.maxHp = buildingMaxHp(b.level);
  b.hp = b.maxHp;
  b.flashT = 0;
  buildBurst(b.pos.x,b.pos.y);
  floatText(b.pos.x,b.pos.y-28,'🔧 修复完成','#9fe08a');
  if(!automatic){
    SFX.play('build');
    banner('🔧 '+BUILDINGS[b.type].name+'已修复，Lv.'+b.level+'功能恢复');
  }
  save();updateHUD();if(state.docked===o)updateDockPanel(true);
}
function repairPromptAt(x,y){
  for(let i=repairPromptHits.length-1;i>=0;i--){
    const h=repairPromptHits[i];
    if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h)return h;
  }
  return null;
}
function syncRepairPrompts(t){
  const layer=$('worldPromptLayer'),stage=$('stage');
  if(!layer||!stage)return;
  const active=new Set(),placed=[];
  repairPromptHits.length=0;
  const stageW=stage.clientWidth||VW,stageH=stage.clientHeight||VH;
  const suppressed=upOpen||gearOpen||loreOpen||techOpen;
  for(const o of islands){
    if(suppressed||aliveRaiders(o).length)continue;
    for(const b of o.buildings){
      ensureBuildingState(b);
      if(!b.ruined)continue;
      const phase=b.pos.x*.013+b.pos.y*.017,bob=Math.sin(t*Math.PI+phase)*1.8;
      let sx=(b.pos.x-cam.x)*viewScale,sy=(b.pos.y-cam.y-26-2*((b.level||1)-1)+bob)*viewScale;
      if(sx<20||sx>VW-20||sy<24||sy>VH+8)continue;
      while(placed.some(p=>Math.abs(p.x-sx)<38&&Math.abs(p.y-sy)<22))sy-=22;
      placed.push({x:sx,y:sy});
      let el=repairPromptEls.get(b);
      if(!el){
        el=document.createElement('button');el.type='button';el.className='worldRepairPrompt';el.textContent='修复';
        el.onmousedown=e=>{e.preventDefault();e.stopPropagation()};
        el.oncontextmenu=e=>e.preventDefault();
        el.onclick=e=>{
          e.preventDefault();e.stopPropagation();repairBuilding(o,b);syncRepairPrompts(performance.now()/1000);
        };
        layer.appendChild(el);repairPromptEls.set(b,el);
      }
      const problem=repairProblem(o,b),def=BUILDINGS[b.type];
      el.style.left=(sx/VW*stageW).toFixed(2)+'px';el.style.top=(sy/VH*stageH).toFixed(2)+'px';
      el.title=def.name+' · '+(problem||'修复成本 '+plainCost(repairCostFor(b)));
      el.setAttribute('aria-label','修复'+def.name);el.classList.toggle('insufficient',!!problem);
      const scaleX=stageW/VW*viewScale,scaleY=stageH/VH*viewScale;
      const w=(el.offsetWidth||58)/scaleX,h=(el.offsetHeight||30)/scaleY;
      repairPromptHits.push({o,b,x:sx-w/2,y:sy-h,w,h:h+5});
      active.add(b);
    }
  }
  for(const [b,el] of repairPromptEls){
    if(!active.has(b)){el.remove();repairPromptEls.delete(b)}
  }
}
function upgradeBuilding(o, idx){
  const b = o.buildings[idx];
  if(!b || b.ruined || (b.level||1) >= BUILD_MAX_LEVEL) return;
  ensureBuildingState(b);
  const def = BUILDINGS[b.type];
  if(buildingMaxed(b)){if(b.type==='house')banner('⚗ 先研究「框架营造」再升级房屋');return}
  const cost = upgradeCostFor(def, b.level||1);
  if(!canAfford(cost)) return;
  pay(cost,'upgrade:'+b.type+':'+b.level);
  const oldMax = b.maxHp;
  b.level = (b.level||1) + 1;
  if(b.type === 'house' && state.labGuide && state.labGuide.active) state.labGuide.houseUpgraded = true;
  b.maxHp = buildingMaxHp(b.level);
  b.hp = Math.min(b.maxHp,b.hp+b.maxHp-oldMax);
  SFX.play('upgrade');
  startConstruction(o,b);
  save(); updateDockPanel(); updateHUD();
}
// ---- 拆除/回收：只返还基础造价的一半；升级投入不返还 ----
function plainCost(cost){
  return Object.keys(cost).map(k => RES_CN[k] + '+' + cost[k]).join(' ');
}
function halfRefund(cost){
  const out = {};
  Object.keys(cost).forEach(k => {
    const n = Math.floor((cost[k] || 0) * 0.5);
    if(n > 0) out[k] = n;
  });
  return out;
}
function applyRefund(cost){
  Object.keys(cost).forEach(k => {
    state.res[k] = (state.res[k] || 0) + cost[k];
    dayGained[k] += cost[k];
  });
}
function demolishBuilding(o, idx){
  const b = o.buildings[idx];
  if(!b || b.ruined) return;
  const def = BUILDINGS[b.type];
  const refund = halfRefund(def.cost);
  const rt = plainCost(refund);
  if(!confirm('拆除「' + def.name + '」？\n只返还基础造价的一半：' + (rt || '无') + '\n升级投入不返还。')) return;
  o.buildings.splice(idx, 1);
  applyRefund(refund);
  buildBurst(b.pos.x, b.pos.y);
  SFX.play('demolish');
  banner('🏚 已拆除' + def.name + '，回收 ' + rt);
  save(); updateDockPanel(); updateHUD();
}
function demolishWorkshop(o, kind){
  if(!o || !o[kind]) return;
  const cost = kind === 'smithy' ? SMITHY_COST : ARMORY_COST;
  const name = kind === 'smithy' ? '铁匠铺' : '武器铺';
  const refund = halfRefund(cost);
  const rt = plainCost(refund);
  if(!confirm('拆除「' + name + '」？\n只返还基础造价的一半：' + (rt || '无') + '\n升级投入不返还。')) return;
  const pos = o[kind + 'Pos'];
  o[kind] = false;
  o[kind + 'Pos'] = null;
  applyRefund(refund);
  if(pos) buildBurst(pos.x, pos.y);
  SFX.play('demolish');
  banner('🏚 已拆除' + name + '，回收 ' + rt);
  save(); updateDockPanel(); updateHUD();
}
function demolishDock(o){
  if(!o || !o.dock) return;
  if(ships.length > 0){
    banner('⚓ 还有货船：请先回港拆解所有货船，再拆船坞');
    return;
  }
  const refund = halfRefund(DOCK_COST);
  const rt = plainCost(refund);
  if(!confirm('拆除「船坞」？\n只返还基础造价的一半：' + (rt || '无') + '\n拆除后需要重新建造才能造货船。')) return;
  o.dock = false;
  applyRefund(refund);
  SFX.play('demolish');
  banner('🏚 已拆除船坞，回收 ' + rt);
  save(); updateDockPanel(); updateHUD();
}
function scrapShip(shipIndex){
  const s = ships[shipIndex];
  if(!s || s.state !== 'idle' || (s.home||s.a)!==state.docked) return;
  const refund = halfRefund(SHIP_COST);
  const rt = plainCost(refund);
  if(!confirm('拆解「' + s.name + '」？\n只返还造船基础造价的一半：' + (rt || '无') + '\n船上 1 名船员会回到空闲船员中。')) return;
  const cargoBack = {};
  Object.keys(s.cargo || {}).forEach(k => { if(s.cargo[k] > 0) cargoBack[k] = s.cargo[k]; });
  ships.splice(shipIndex, 1);
  for(let i=shipballs.length-1; i>=0; i--) if(shipballs[i].target === s) shipballs.splice(i, 1);
  applyRefund(refund);
  applyRefund(cargoBack);
  if(state.docked) syncMainCrewRoster();
  SFX.play('demolish');
  banner('⚓ 已拆解货船「' + s.name + '」，回收 ' + rt + (Object.keys(cargoBack).length ? ' 及货物' : ''));
  save(); updateDockPanel(); updateHUD();
}
const MAX_BUILD = 99; // 建筑上限已放开
const DOCK_COST = {wood: 100, stone: 80, fiber:40};
const SHIP_COST = {wood: 180, stone: 120, fiber: 60}; // 含一门船炮的材料
const SHIP_NAMES = ['海燕号','信天翁号','飞鱼号','青鲨号','海雀号','银鸥号','鲸落号','潮汐号',
  '星辰号','破浪号','赤帆号','远望号','珊瑚号','雾航号','金鳞号','长鲸号'];
function shipCannonDmg(){ return 3 + Math.floor(Math.min(5,state.up.cannon) / 2); }
function shipMaxHp(){ return 65 + 5*state.up.hull + 5*Math.min(5,state.up.cannon); }
// 移动只持有本次停靠期间的对象引用，存档仍只写原来的 pos / 工坊坐标。
let buildingMove=null;
function movableBuilding(o,b){
  if(!o || state.docked!==o || rally.active)return false;
  if(typeof b==='string')return ['smithy','armory'].includes(b) && o[b] && !!o[b+'Pos'];
  return o.buildings.includes(b) && !isSlotBuildType(b.type) && !b.construction && buildingIsActive(b);
}
function buildingFootprint(b){
  const lv=typeof b==='string'?1:b.level||1;
  // 以地基为中心，包含屋檐投影、工位和四周缓冲。
  return {rx:23+3*(lv-1),ry:14+2*(lv-1)};
}
function relocationProblem(o,b,p){
  if(!movableBuilding(o,b))return '当前不能移动';
  const {rx,ry}=buildingFootprint(b),{x,y}=p;
  if(!Number.isFinite(x+y) || !islandCoversPlot(o,x,y,rx,ry))return '请选择本岛完整陆地';
  function overlaps(q,w,h=w){
    return q && Math.abs(x-q.x)<=rx+w && Math.abs(y-q.y)<=ry+h;
  }
  function occupied(other,pos){
    const size=buildingFootprint(other);
    return other!==b && (overlaps(pos,size.rx,size.ry) || Math.hypot(pos.x-x,pos.y-y)<38);
  }
  if(o.buildings.some(other=>occupied(other,other.pos)) ||
    ['smithy','armory'].some(k=>o[k] && occupied(k,o[k+'Pos'])))return '与其它建筑重叠';
  if(o.buildSites.some(s=>overlaps(s,22,24)) || o.nodes.some(n=>overlaps(n,9)))return '请避开资源点';
  if([o.dockPos,o.portSite,o.jetty?.landing,o.jetty?.edge,o.cavePos,o.guardianGate,o.campPos,o.campCenter]
      .some(q=>overlaps(q,25,26)) || overlaps(o.firePos,44) ||
      o.campBuildings?.some(q=>overlaps(q,23)) || o.treasure?.some(q=>overlaps(q,10)) ||
      o.campGuardSpots?.some(q=>overlaps(q,8)))return '请避开码头、洞穴和营地';
  if(o.scenery?.some(q=>overlaps(q,q.r)))return '请避开树木和地物';
  return '';
}
function placeMovedBuilding(p){
  const {o,b,pos}=buildingMove,problem=relocationProblem(o,b,p);
  if(problem){banner(problem);return}
  // 保留原建筑与岗位，清除指向旧址的陆路。
  for(const w of o.garrisonCrew||[]){
    if(w.post!==b)continue;
    w.tx+=p.x-pos.x;w.ty+=p.y-pos.y;
    w.route=null;w.working=false;
  }
  Object.assign(pos,p);
  save();endBuildingMove(true);
}
function houseLimit(o){
  if(o.antarctica)return 0;
  return o!==startingIsland&&o.ring>=3?4:3;
}
function houseQuota(o){
  // 施工与废墟都保留原地块，只有拆除才腾出名额。
  const count=o.buildings.filter(b=>b.type==='house').length,limit=houseLimit(o);
  const label='房屋 '+count+'/'+limit;
  return {label,reason:count>=limit?'本岛'+label+'，已达上限，请升级或换岛建造':''};
}
function buildingPlot(o){
  const occupied = o.buildings.filter(b => b.pos).map(b => b.pos);
  occupied.push(...(o.buildSites || []), ...(o.campBuildings || []));
  if(o.smithyPos) occupied.push(o.smithyPos);
  if(o.armoryPos) occupied.push(o.armoryPos);
  if(o.cavePos) occupied.push(o.cavePos);
  if(o.shape) return naturalBuildingPlot(o,occupied);
  let best = null, bestD = -1;
  for(let i=0;i<40;i++){
    const p = sampleOn(o, 26);
    const d = occupied.length ? Math.min.apply(null, occupied.map(q => Math.hypot(p.x-q.x,p.y-q.y))) : 999;
    if(d > 54) return p;
    if(d > bestD){ bestD = d; best = p; }
  }
  return best || sampleOn(o, 26);
}
