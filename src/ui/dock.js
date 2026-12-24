function goalButton(key){
  const selected = goal===key;
  const label = (selected?'取消采集目标，':'设为采集目标，')+goalInfo(key).name;
  return '<button class="goalBtn" data-g="'+key+'" aria-pressed="'+selected+'" aria-label="'+label+
    '" title="'+label+'">'+(selected?'🎯 已选':'◎ 目标')+'</button>';
}
function converterStatusHtml(b){
  const def=BUILDINGS[b.type];
  if(!def?.inputs || !buildingIsActive(b))return '';
  const missing=recipeMissing(def);
  if(missing.length){
    const txt=missing.map(m=>RES_CN[m.key]+' '+m.lack).join('、');
    return '<div class="cardSub" style="color:#ffc857">缺料（船队库存）：'+txt+'</div>';
  }
  return '<div class="cardSub" style="color:#9fe08a">原料齐备 · 可转化</div>';
}
function updateDockPanel(force){
  if(!state.docked) return;
  if(!force && $('dockPanel')._uiPointerDown) return;
  const o = state.docked;
  const duties=garrisonSummary(o);
  // 签名：内容没变就不重建 DOM（下拉选择/按钮操作不再被周期性重绘打断）
  const sigNow = JSON.stringify([o.name,o.guardian && state.trophies[o.guardian.id],o.res,prio,o.garrison,o.campBuildings?.map(b=>b.hp),o.beasts.filter(b=>b.hp>0).length,aliveRaiders(o).length,caveStatus(o),
    duties.text,duties.job?.phase,o.buildings.indexOf(duties.job?.building),o.stock,
    o.buildings.map(b => [b.type,b.level||1,Math.ceil(b.hp||0),!!b.ruined,b.pos]), o.dock, o.smithy, o.armory,
    ships.map(x => [x.name, x.state, Math.ceil(x.hp || 0), !!x.leak, x.cargo, x.leg]),
    state.res, state.up.cannon, state.up.crew, Math.floor(state.housing.growthT), goal, Math.ceil(cannonT*2)]);
  if(!force && sigNow === dockSig) return;
  dockSig = sigNow;
  const busy = crew.filter(c => !c.hidden && c.st !== 'wait' && c.st !== 'rest' && c.st !== 'injured' && c.st !== 'down').length;
  const beastsAlive = o.beasts.filter(b => !b.isRaider && !b.isCampPirate && b.hp > 0).length;
  const raidersAlive = o.beasts.filter(b => b.isRaider && b.hp > 0).length;
  const bossAlive = o.boss && o.boss.hp > 0;
  const cannonInfo = !state.up.cannon ? '未安装船炮'
    : cannonT > 0 ? '冷却 ' + cannonT.toFixed(1) + 's' : '就绪（空格）';
  let html = '<button class="closeX" id="dockClose" title="关闭面板 (Esc)">×</button>' +
    '<h3>🏝 ' + o.name + (o.cave ? ' 🕳' : '') + '<span class="panelHint">Esc 关闭 · Tab 开合</span></h3>';
  if(o.guardian){
    const sealed=state.trophies[o.guardian.id];
    html+='<div class="cardHead"><b>守卫洞穴 · '+o.guardian.name+' '+o.guardian.stars+
      '</b><button id="btnGuardian" '+(sealed?'disabled>已封印':'>选择队伍')+'</button></div>';
  }
  if(o.pirateBase){
    const guards = o.beasts.filter(b=>b.isCampPirate && b.hp>0).length;
    html += '<div class="tip">'+(guards?'⚔ 黑帆守卫 '+guards+' 人 · 登岛即迎战':'✓ 守卫已清剿')+
      ' · 剩余设施 '+o.campBuildings.filter(b=>b.hp>0).length+' 座。船长攻击或炮击可拆毁设施，缴获库存和海上宝箱。</div>';
  }
  const target = goalInfo(goal);
  html += '<div class="dim" style="font-size:.78em;margin-bottom:2px">点资源行设优先级：· 普通 → ★ 优先 → ✕ 禁采</div>';
  html += Object.keys(RES_CN).map(k => {
    const pct = o.max[k] ? o.res[k]/o.max[k]*100 : 0;
    const needed = target && target.cost[k]>state.res[k];
    return '<div class="row pick'+(needed?' goalRow':'')+'" data-k="' + k + '" role="button" tabindex="0" aria-label="调整' + RES_CN[k] + '采集优先级">' +
      '<span class="resName">' + RES_CN[k] + '</span>' +
      (target?'<span class="mark" title="目标所需材料">'+(needed?'🎯':'')+'</span>':'')+
      '<span class="mark ' + prio[k] + '">' + MARK[prio[k]] + '</span>' +
      '<div class="bar"><i style="width:' + pct.toFixed(0) + '%"></i></div>' +
      '<span class="num">' + o.res[k] + '</span></div>';
  }).join('');
  const hurt = crew.filter(c => c.st === 'injured' || c.st === 'down');
  const hurtTxt = hurt.length
    ? ' · <span style="color:#ffc857">🦴 伤员 ' + hurt.map(c => Math.ceil(c.t) + 's').join(' ') + '</span>' : '';
  html += '<div class="tip">船员 ' + busy + '/' + crew.length + ' 工作' + hurtTxt + ' · 野兽 ' + beastsAlive + '/' + o.beasts.filter(b=>!b.isRaider&&!b.isCampPirate).length +
    (raidersAlive ? ' · <span style="color:#ff8f8f">☠ 登岛海盗 ' + raidersAlive + '</span>' : '') +
    (bossAlive ? ' · <span style="color:#ff6a6a">'+((o.boss.isFinal?'👑深渊':'👑巨兽'))+' ' + o.boss.hp + '/' + o.boss.maxHp + '</span>' : '') +
    ' · 船炮 ' + cannonInfo + '</div>';
  if(target){
    html += '<div class="cardHead goalSummary"><b>🎯 '+target.name+'</b><button class="btnMini" data-g="'+goal+'">取消目标</button></div>' +
      '<div class="chips">' + reqChips(target.cost) + '</div>';
    const hint = goalBlockHint(target.cost);
    if(hint) html += '<div class="cardSub">'+hint+'</div>';
  }
  const pop=populationStatus(),food30=(crewCount()*30/EAT_INTERVAL).toFixed(1),water30=(crewCount()*30/DRINK_INTERVAL).toFixed(1);
  html+='<div class="secTitle">🏠 人口与住房</div><div class="card"><div class="cardHead"><span class="cardTitle">人口 '+crewCount()+' / '+pop.cap+'</span>'+
    '<span class="tag '+(pop.reason==='增长中'?'ok':'lock')+'">'+pop.reason+'</span></div>'+
    '<div class="cardSub">每30秒1人；下次出生消耗 食物 '+pop.cost.food+' + 水 '+pop.cost.water+'（每多1人两项各+1）。基础营地容量2。</div>'+
    '<div class="cardSub">每人口每50秒吃1食物、每36秒喝1水，按全部人口核算；当前每30秒共耗 食物 '+food30+'、水 '+water30+'。</div>'+
    '<div class="bar"><i style="width:'+Math.min(100,pop.progress*100).toFixed(0)+'%"></i></div></div>';
  html += '<div class="btnRow">' +
    '<button id="btnGarr">留1人驻守(' + o.garrison + ')</button>' +
    '<button id="btnGarrOut" ' + (o.garrison ? '' : 'disabled') + '>撤回1人</button>' +
    (o.cave ? '<button id="btnCave" ' + (o.caveExplored || o.caveCd>0 || exploringCave(o) ? 'disabled>'+caveStatus(o) : '>探索洞穴') + '</button>' : '') +
    '</div>';
  if(o.garrison) html += '<div class="tip">驻守 '+o.garrison+' 人 · '+duties.text+'</div>'+
    '<div class="cardSub">每座生产建筑安排 1 人，多余人手巡逻清敌。采集与基础生产每 20 秒运回物资；配给厨房与集雨水站直接消耗船队库存，成品立即入账。自动维修按受损比例耗材，完工先用岛上库存，缺额由主船补足。</div>';
  html += '<div class="secTitle">🏠 已建建筑（' + o.buildings.length + ' 座' +
    (o.buildings.length && o.garrison <= 0 ? ' · 生产建筑需驻守；房屋除外' : '') + '）</div>';
  // 展示顺序与原数组解耦，所有操作仍按原索引寻址。
  const groups = new Map(Object.keys(BUILDINGS).map(type=>[type,[]]));
  o.buildings.forEach((b,bi)=>{
    if(!groups.has(b.type)) groups.set(b.type,[]);
    groups.get(b.type).push({b,bi});
  });
  html += Array.from(groups, ([type,rows])=>{
    if(!rows.length) return '';
    const def = BUILDINGS[type];
    if(!def) return '<div class="secTitle">未知建筑 ×'+rows.length+'</div>';
    rows.sort(({b:a},{b})=>(b.level||1)-(a.level||1) ||
      (a.pos?.x||0)-(b.pos?.x||0) || (a.pos?.y||0)-(b.pos?.y||0));
    return '<div class="sectionTitle" data-group="'+type+'">'+def.icon+' '+def.name+' ×'+rows.length+'</div>'+
      rows.map(({b,bi})=>builtCard(b,bi)).join('');
  }).join('') || '<div class="tip dim">还没有建筑。</div>';
  function builtCard(b,bi){
    ensureBuildingState(b);
    const def=BUILDINGS[b.type],lv=b.level||1,ratio=Math.max(0,b.hp/b.maxHp);
    let maintenance='';
    if(o.garrison && ratio<1){
      const cost=repairCostFor(b), missing=repairShortfall(o,cost);
      const materialText=items=>Object.keys(items).map(k=>RES_CN[k]+' '+items[k]).join('、');
      const phase=duties.job?.building===b ? {fetch:'取料中',carry:'搬运中',fix:'施工中'}[duties.job.phase] : '等待派人';
      const status=raidersAlive?'先击退登岛海盗':Object.keys(missing).length?'还缺'+materialText(missing):phase;
      maintenance='<div class="cardSub" style="color:#ffc857">自动维修 · '+status+'<br>耗材 '+materialText(cost)+'</div>';
    }
    const hpCol=ratio>.55?'#6fce62':ratio>.25?'#ffc857':'#ff5f56';
    const hpHtml='<div class="cardSub">耐久 '+Math.ceil(b.hp)+' / '+b.maxHp+'</div>'+
      '<div class="bar"><i style="width:'+(ratio*100).toFixed(0)+'%;background:'+hpCol+'"></i></div>';
    if(b.ruined){
      const cost=repairCostFor(b),problem=repairProblem(o,b);
      return '<div class="card locked"><div class="cardHead"><span class="cardTitle">'+def.name+
        ' <span class="lvTag">Lv.'+lv+' · 废墟</span></span><span class="cardActions">'+
        '<button data-repair="'+bi+'" title="'+(problem||'按累计投入的50%原地修复')+'" '+(problem?'disabled':'')+'>修复</button>'+
        '</span></div><div class="cardSub">原有功能已停止；修复后恢复原等级与满耐久</div>'+
        maintenance+'<div class="chips">'+reqChips(cost)+'</div>'+
        '<div class="cardSub" style="color:'+(problem?'#ff8f8f':'#9fe08a')+'">手动修复 · '+(problem||'材料齐备，可以修复')+'</div></div>';
    }
    const maxed=lv>=BUILD_MAX_LEVEL,locked=!maxed&&buildingMaxed(b);
    const key='upgrade:'+b.type+':'+lv;
    const uc=maxed?null:goalInfo(key).cost;
    return '<div class="card'+(goal===key?' goalRow':'')+'"><div class="cardHead">'+
      '<span class="cardTitle">'+def.name+(b.type==='house'?' · '+houseStageName(lv):'')+' <span class="lvTag">Lv.'+(maxed?'MAX':lv)+'</span></span>'+
      '<span class="cardActions">'+(maxed?'<span class="tag gold">已满级</span>':
        goalButton(key)+'<button data-up="'+bi+'" '+(locked||!canAfford(uc)?'disabled':'')+'>'+(locked?'需研究':'升级')+'</button>')+
      '<button class="btnMini" data-dem="'+bi+'" title="拆除只返还基础造价的一半（升级投入不返还）">拆除</button>'+
      '</span></div>'+hpHtml+maintenance+converterStatusHtml(b)+
      '<div class="cardSub">'+buildingDesc(b.type,lv)+(b.type==='house'?' · 当前容量+'+houseCapacity(b):'')+'</div>'+
      (b.type==='clinic'?'<div class="btnRow"><button data-heal="'+bi+'">救治（食物6 水4）</button></div>':'')+
      (maxed?'':'<div class="chips">'+reqChips(uc)+'</div>')+'</div>';
  }
  html += '<div class="secTitle">🛠 营地与生产建筑</div>';
  html += Object.keys(BUILDINGS).map(k => {
    const def = BUILDINGS[k],locked=crewCount()<def.unlock;
    if(locked)return '<div class="blueprintCard unknown">🔒 人口 '+def.unlock+' 解锁</div>';
    const needTech=def.tech&&!hasTech(def.tech),slotInfo=isSlotBuildType(k)?slotTypeCounts(o):null,slotFull=!!(slotInfo&&slotInfo.free[k]<=0);
    const dis=needTech||slotFull||!canAfford(def.cost);
    const bTitle=needTech?(' title="需先研究：'+TECHS[def.tech].name+'"'):(slotFull?(' title="本岛'+def.name+'资源点已用完，可去其它岛寻找橙色光点"'):(dis?' title="建造材料不足"':''));
    const tagHtml=needTech?'需研究':(slotFull?'槽位已满':'可建造');
    const key='build:'+k;
    return '<div class="card'+(goal===key?' goalRow':'')+'">' +
      '<div class="cardHead"><span class="cardTitle">'+def.icon+' '+def.name+'</span>' +
      '<span class="tag '+(needTech||slotFull?'lock':'ok')+'">'+tagHtml+'</span>'+
      '<span class="cardActions">'+goalButton(key)+'<button data-b="'+k+'" '+(dis?'disabled':'')+bTitle+'>建造</button></span></div>'+
      '<div class="cardSub">'+(needTech?'<span class="techReason">需先研究「'+TECHS[def.tech].name+'」</span><br>':'')+buildingDesc(k)+(slotInfo?('<br><span style="color:'+(slotInfo.free[k]>0?'#ffb347':'#ff8f8f')+'">本岛资源点：'+(slotInfo.free[k])+' / '+(slotInfo.total[k])+' 空闲'+(slotInfo.free[k]>0?'（橙色光点处可建）':'（已用完，去其它岛找橙色光点）')+'</span>'):'')+'</div>'+
      '<div class="chips">'+reqChips(def.cost)+'</div></div>';
  }).join('');
  html += workshopHtml(o);
  html += shipDockHtml(o);
  // 快照并恢复下拉选择值，避免重建期间重置
  const selState = {};
  $('dockPanel').querySelectorAll('select').forEach(sel => {
    const key = sel.id || sel.dataset.shipdest || sel.dataset.shipr1 || sel.dataset.shipr2 || '';
    if(key) selState[key] = sel.value;
  });
  const prevDockScroll = $('dockPanel').scrollTop;
  $('dockPanel').innerHTML = html;
  $('dockPanel').querySelectorAll('select').forEach(sel => {
    const key = sel.id || sel.dataset.shipdest || sel.dataset.shipr1 || sel.dataset.shipr2 || '';
    if(key && selState[key] !== undefined) sel.value = selState[key];
  });
  $('dockPanel').scrollTop = prevDockScroll;
}

let techOpen=false,techSig='';
function blueprintList(){
  const rows=Object.keys(BUILDINGS).map(id=>({id,kind:'building',pop:BUILDINGS[id].unlock,icon:BUILDINGS[id].icon,name:BUILDINGS[id].name,cost:BUILDINGS[id].cost,desc:buildingDesc(id)}));
  rows.push({id:'smithy',kind:'building',pop:30,icon:'⚒',name:'铁匠铺',cost:SMITHY_COST,desc:'锻造长剑与护甲，建立抗伤基础。'},
    {id:'dock',kind:'building',pop:35,icon:'⚓',name:'船坞',cost:DOCK_COST,desc:'建造货船并设置岛间运输航线。'},
    {id:'armory',kind:'building',pop:40,icon:'🗡',name:'武器铺',cost:ARMORY_COST,desc:'锻造火枪，组建远程输出船员。'});
  for(const[id,t]of Object.entries(TECHS))rows.push({id,kind:'tech',pop:t.pop,icon:t.icon,name:t.name,cost:t.cost,desc:t.desc,time:t.time});
  return rows.sort((a,b)=>a.pop-b.pop||((a.kind==='building'?0:1)-(b.kind==='building'?0:1)));
}
