// 只排序展示用的键副本。同人口沿用定义顺序，不改变站点生成或存档索引。
const buildingDisplayOrder = Object.keys(BUILDINGS).sort((a,b)=>BUILDINGS[a].unlock-BUILDINGS[b].unlock);
function buildingIcon(type){
  return type==='lumber' ? portArt.saw : type==='fiberworks' ? portArt.sprig : BUILDINGS[type].icon;
}
function goalButton(key){
  if(state.docked?.pirateBase) return '';
  const selected = goal===key;
  const label = (selected?'取消采集目标，':'设为采集目标，')+goalInfo(key).name;
  return '<button class="goalBtn" data-g="'+key+'" aria-pressed="'+selected+'" aria-label="'+label+
    '" title="'+label+'">'+(selected?'🎯 已选':'◎ 目标')+'</button>';
}
function converterStatus(b){
  const def=BUILDINGS[b.type];
  if(!def?.inputs || !buildingIsActive(b))return null;
  const missing=recipeMissing(def,state.docked);
  if(missing.length){
    const txt=missing.map(m=>RES_CN[m.key]+' '+m.lack).join('、');
    return {short:true,text:'缺料（船队库存）：'+txt};
  }
  return {short:false,text:'原料齐备 · 可转化'};
}
function pirateForgeHtml(o){
  const forge=o.capturedForge || o.campBuildings.find(b=>b.type==='forge');
  const title='<div class="card"><div class="cardHead"><b>⚒ 黑帆军械坊</b>';
  if(!forge || forge.ruined || forge.hp<=0) return title+'<span class="tag lock">已毁，无法占领</span></div></div>';
  if(!o.capturedForge){
    return title+(o.campChestDone ? '<button id="captureForge">占领军械坊</button>' :
      '<span class="tag lock">清剿守军和瞭望塔后可占领</span>')+'</div></div>';
  }
  let html=title+'<span class="tag ok">已占领</span></div>';
  html+='<div class="cardSub">固定普通品质 · 装备库 '+state.gear.length+'/'+GEAR_CAP+
    (state.gear.length>=GEAR_CAP?' · 已满，仍扣材料，武器折算为木材+12':'')+'</div>';
  for(const [id,{weapon,cost}] of Object.entries(PIRATE_RECIPES)){
    html+='<div class="cardHead"><b>'+weapon.icon+' '+weapon.name+'</b><button data-pirate-forge="'+id+'" '+
      (canAfford(cost)?'>打造':'disabled>材料不足')+'</button></div>'+
      '<div class="cardSub">'+gearStatText({...weapon,slot:'weapon'})+'</div><div class="chips">'+reqChips(cost)+'</div>';
  }
  return html+'</div>';
}
let dockSection='island';
// 与岛屿使用同一视野坐标。保留按钮节点，缩放和冷却刷新不打断按压。
let caveActionIsland=null;
function makeCaveAction(o,guard){
  const btn=document.createElement('button'),icon=document.createElement('canvas');
  btn.id=guard?'worldGuardian':'worldCave';
  icon.width=icon.height=16;
  const c=icon.getContext('2d');
  const colors={k:'#071626',s:'#8ba7c1',w:'#f0ffff',b:'#3673a1',g:'#ffc857',r:'#ed5933',h:'#a46a38'};
  const rows=guard?[
    'kkk','kwsk','kwwsk','.kswsk','..kswsk....kk','...kswsk.kkggkk','....kswkkggggggk',
    '.....kkkgbbggbbk','.....kgkgbbggbbk','......kkgbggggbk','.....kgkgbbggbbk',
    '....khkkkgbggbk','...khk..kkgbbgk','..kgk.....kggk','...k.......kk'
  ]:[
    '........k','.......krk','......krrk.k','....k.krgrkrk','...krkrgggrrk',
    '...krrgggwgrk','...krggwwwgrk','....krgwwgrk','....kkkkkkkk','....kggggggk',
    '.....khhhhk','.....kkkkkk','......khhk','......khhk','......khhk','......kkkk'
  ];
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{
    if(colors[v]){c.fillStyle=colors[v];c.fillRect(x,y,1,1)}
  }));
  btn.append(icon,document.createElement('span'));
  btn.onclick=()=>{
    if(o!==state.docked || btn.hidden || btn.disabled)return;
    if(guard)chooseGuardianParty(o);else chooseCaveParty(o);
  };
  $('caveActionsLayer').append(btn);
}
function updateCaveActions(){
  const o=state.docked?.antarctica || state.docked?.cave || state.docked?.guardian ? state.docked:null;
  if(o!==caveActionIsland){
    caveActionIsland=o;
    $('caveActionsLayer').replaceChildren();
    if(o?.antarctica)makeIceActions();
    if(o?.cave)makeCaveAction(o,false);
    if(o?.guardian)makeCaveAction(o,true);
  }
  if(!o)return;
  const blocked=boarding || caveRun || observation || buildingMove || $('bigMap').open || $('partyDialog').open ||
    upOpen || gearOpen || techOpen || loreOpen || intelOpen || $('garrisonPanel').open;
  const w=$('stage').clientWidth,h=$('stage').clientHeight;
  if(o.antarctica)return positionIceActions(w,h,blocked||rally.active);
  const width=mobileMode?46:72,height=mobileMode?46:50;
  function place(btn,point,guard){
    const disabled=guard?!!state.trophies[o.guardian.id]:!!o.caveExplored || o.caveCd>0;
    const label=guard?(disabled?'已封印':'挑战守卫'):(disabled?caveStatus(o):'探索洞穴');
    if(btn.lastChild.textContent!==label){
      btn.lastChild.textContent=label;
      btn.disabled=disabled;
      if(guard)btn.dataset.stars=o.guardian.stars;
      btn.title=label+(guard?' · '+o.guardian.name+o.guardian.stars:'');
      btn.setAttribute('aria-label',btn.title);
    }
    const x=(point.x-cam.x)*w/viewW(),y=(point.y-cam.y)*h/viewH();
    btn.hidden=!!blocked || x<0 || x>w || y<0 || y>h;
    if(btn.hidden)return;
    const rise=o.shape?Math.ceil((guard?45:ISLAND_ART.sprites.landmark_cave_open.h*.86)*o.propScale):6;
    return {btn,x:Math.max(width/2,Math.min(w-width/2,x)),y:Math.max(height+(guard?13:0),y-rise*h/viewH()-3)};
  }
  const a=o.cave && place($('worldCave'),o.cavePos,false);
  const b=o.guardian && place($('worldGuardian'),o.guardianGate,true);
  // 小屏或缩小时分开相邻命中区，避免一处入口盖住另一处。
  if(a && b && Math.abs(a.x-b.x)<width+2 && Math.abs(a.y-b.y)<height+13){
    const [l,r]=a.x<b.x?[a,b]:[b,a];
    l.x=Math.max(width/2,Math.min(w-width*1.5-2,(a.x+b.x-width-2)/2));
    r.x=l.x+width+2;
  }
  for(const p of [a,b])if(p){
    p.btn.style.left=p.x+'px';
    p.btn.style.top=p.y+'px';
  }
}
// 只更新进度和停工原因，避免每秒重建卡片打断触控或键盘焦点。
function refreshItemProgress(o){
  for(const row of $('dockPanel').querySelectorAll('[data-item-progress]')){
    const b=o.buildings[row.dataset.itemProgress],def=BUILDINGS[b.type];
    const seconds=def.interval*buildingTimeScale(o)/b.level;
    const pct=Math.min(100,Math.floor(b.t/seconds*100));
    const staffed=o.garrisonCrew?.some(w=>w.post===b && atProductionPost(w));
    const block=itemProductionBlock(o,b)||(!staffed?'待到岗':'');
    const meter=row.querySelector('[role=progressbar]'),status=row.lastElementChild;
    const text=(block||'生产中')+' · '+pct+'%';
    if(status.textContent===text)continue;
    status.textContent=text;
    status.className='tag '+(block?'lock':'ok');
    meter.setAttribute('aria-valuenow',pct);
    meter.firstElementChild.style.width=pct+'%';
  }
}
function itemProductionRow(type,lv,bi){
  const def=BUILDINGS[type];
  if(!def.item)return '';
  const output=buildingRecipeLine(type,lv);
  return '<div class="cardHead tip" style="grid-column:1/-1;font-size:max(12px,.85em)"'+(bi==null?'':' data-item-progress="'+bi+'"')+'>'+
    '<span>'+output+'</span>'+(bi==null?'<span>驻守 1 人</span>':
      '<div class="bar" role="progressbar" aria-label="'+def.itemName+'生产进度"><i style="background:'+def.color+'"></i></div><span></span>')+'</div>';
}
function updateDockPanel(force){
  updateCaveActions();
  if(!state.docked) return;
  if(!force && ($('dockPanel')._uiPointerDown || cargoEditing($('dockPanel')))) return;
  const o = state.docked;
  if(o.antarctica){
    const sig='ice:'+state.auroraCrystal+':'+!!state.relics.penguin;
    if(force||dockSig!==sig){
      dockSig=sig;
      $('dockPanel').innerHTML='<button class="closeX" id="dockClose" aria-label="关闭">×</button>'+
        '<h3>南极 · 冰架</h3><p>冰架上无法采集、建造或驻守。</p><p>'+
        (state.relics.penguin?'已将极光冰晶送给卷毛企鹅。':state.auroraCrystal?'持有极光冰晶，点卷毛企鹅赠礼。':'点极光冰洞探寻冰晶，再回来找卷毛企鹅。')+'</p>';
    }
    return;
  }
  const duties=garrisonSummary(o);
  // 签名：内容没变就不重建 DOM（下拉选择/按钮操作不再被周期性重绘打断）
  const sigNow = JSON.stringify([dockSection,o.name,o.res,o.max,prio,o.garrison,o.campBuildings?.map(b=>b.hp),o.campChestDone,o.capturedForge && state.gear.length,o.beasts.filter(b=>b.hp>0).length,aliveRaiders(o).length,
    duties.text,duties.job?.phase,o.buildings.indexOf(duties.job?.building),o.stock,
    o.buildings.map(b => [b.type,b.level||1,Math.ceil(b.hp||0),!!b.ruined,!!b.construction,b.pos]), o.dock, o.smithy, o.armory,
    cargoSignature(),
    state.res, state.tech.researched, state.up.cannon, state.up.crew, forgeReqOk(1), forgeReqOk(2), goal]);
  if(!force && sigNow === dockSig){refreshItemProgress(o);return}
  dockSig = sigNow;
  let html = '<button class="closeX" id="dockClose" title="关闭面板 (Esc)">×</button>' +
    '<h3><span class="panelHint">' + (dockSection==='guard'?'H 驻守':'B 建筑') + '　Esc 关闭</span>⚓ ' + o.name + (o.cave ? ' 🕳' : '') +
    '<span class="dockStatus">已停靠</span>';
  if(dockSection==='guard'){
    $('dockPanel').innerHTML=html+'</h3><div class="secTitle">驻守与生产</div>'+
      '<p>本岛驻守 '+o.garrison+' 人 · '+duties.text+'</p>'+
      '<div class="btnRow garrisonActions"><button id="btnGarr">留1人驻守('+o.garrison+')</button>'+
      '<button id="btnGarrOut" '+(o.garrison?'':'disabled')+'>撤回1人</button>'+
      '<button id="btnGarrison" aria-controls="garrisonPanel">驻守管理</button>'+
      cardInfoButton('garrison','驻守与生产')+'</div>';
    $('btnGarrison').onclick=openGarrisonPanel;
    return;
  }
  html+='</h3>';
  if(o.pirateBase){
    const guards = o.beasts.filter(b=>b.isCampPirate && b.hp>0).length;
    html += '<div class="tip">'+(guards? '⚔ 黑帆守卫 '+guards+' 人 · 登岛即迎战':'✓ 守卫已清剿')+
      ' · 敌方设施 '+o.campBuildings.filter(b=>b.hp>0).length+' 座。船长攻击或炮击可拆毁设施，缴获库存和海上宝箱。</div>';
    html+=pirateForgeHtml(o);
  }
  const target = o.pirateBase ? null : goalInfo(goal);
  if(o.pirateBase){
    const left=o.treasure.filter(q=>q.left).length;
    html+='<div class="tip">'+(left?'藏宝点剩余 '+left+' / '+o.treasure.length+' · 船员和驻守者自动翻找':'藏宝点已搜空 · 船员待命')+'</div>';
  }else{
    html += Object.keys(RES_CN).map(k => {
      const pct = o.max[k] ? o.res[k]/o.max[k]*100 : 0;
      const needed = target && target.cost[k]>state.res[k];
      const priority={normal:'普通',top:'优先',ban:'禁采'}[prio[k]];
      const label='调整'+RES_CN[k]+'采集优先级，当前'+priority+'，剩余 '+o.res[k]+' / '+o.max[k]+(needed?'，目标所需材料':'');
      return '<div class="row pick resourceBox'+(needed?' goalRow':'')+'" data-k="'+k+'" style="--res-color:'+RES_COLOR[k]+
        '" role="button" tabindex="0" aria-label="'+label+'">'+resourceLabel(k)+
        '<span class="mark" title="目标所需材料">'+(needed?'🎯':'')+'</span>'+
        '<span class="mark '+prio[k]+'">'+MARK[prio[k]]+'</span>'+
        '<div class="bar"><i style="width:'+Math.min(100,pct).toFixed(0)+'%"></i></div>'+
        '<span class="num">'+o.res[k]+' <span>/ '+o.max[k]+'</span></span></div>';
    }).join('');
  }
  if(target){
    html += '<div class="cardHead goalSummary"><b>🎯 '+target.name+'</b><button class="btnMini" data-g="'+goal+'">取消目标</button></div>' +
      '<div class="chips">' + materialChips(target.cost) + '</div>';
    const hint = goalBlockHint(target.cost);
    if(hint) html += '<div class="cardSub">'+hint+'</div>';
  }
  html += '<div class="secTitle">已建建筑　' + o.buildings.length + ' 座</div>' +
    (o.buildings.length && o.garrison <= 0 ? '<div class="tip">生产建筑需驻守；房屋除外</div>' : '');
  // 展示顺序与原数组解耦，所有操作仍按原索引寻址。
  const groups = new Map(buildingDisplayOrder.map(type=>[type,[]]));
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
    return '<div class="sectionTitle" data-group="'+type+'">'+buildingIcon(type)+' '+def.name+' ×'+rows.length+(type==='house'?'/'+houseLimit(o):'')+'</div>'+
      rows.map(({bi})=>compactCard(builtCard(o,bi))).join('');
  }).join('') || '<div class="tip dim">还没有建筑。</div>';
  html += '<div class="secTitle">营地与生产建筑</div>';
  html += buildingDisplayOrder.map(k=>{
    if(o.pirateBase && k!=='clinic' && (isSlotBuildType(k)||BUILDINGS[k].interval))return '';
    const card=buildingPreviewCard(o,k);
    return card?compactCard(card):'<div class="blueprintCard unknown">🔒 人口 '+BUILDINGS[k].unlock+' 解锁</div>';
  }).join('');
  html += workshopHtml(o);
  html += shipDockHtml(o);
  const prevDockScroll = $('dockPanel').scrollTop;
  const houseFocus=document.activeElement.matches('#dockPanel [data-card-info="build:house"],#dockPanel [data-b="house"]');
  const focusedResource=document.activeElement.closest('#dockPanel .pick')?.dataset.k;
  $('dockPanel').innerHTML = html;
  refreshItemProgress(o);
  if(focusedResource)$('dockPanel').querySelector('.pick[data-k="'+focusedResource+'"]')?.focus({preventScroll:true});
  if(houseFocus)focusHousePlan();
  if($('captureForge')) $('captureForge').onclick=()=>captureCampForge(o);
  for(const button of $('dockPanel').querySelectorAll('[data-pirate-forge]')){
    button.onclick=()=>forgePirateWeapon(o,button.dataset.pirateForge);
  }
  $('dockPanel').scrollTop = prevDockScroll;
}

function repairMaterialText(items){
  return Object.entries(items).map(([k,n])=>RES_CN[k]+' '+n).join('、');
}
function garrisonInfoCard(o){
  const guard=o.garrisonCrew?.[0];
  const art=guard?rosterPortrait(guard.idx,o.profiles[0],guard.name):rosterPortrait(0,null,captainDisplayName());
  return {name:'驻守与生产',art,status:'驻守 '+o.garrison+' 人 · '+garrisonSummary(o).text,
    details:()=> (o.pirateBase?'<p>海盗岛没有生产岗位，驻守者自动翻找宝藏，离岛后将找到的物资存入本岛。</p>':
      '<p>每座生产建筑需 1 人到岗，多余人手巡逻。在驻守管理中改派岗位时，原负责人回到自动分配。</p>')+
      '<p>停靠时采集与生产直接入账。离岛后物资存入本岛，返回停靠时全部收取，也可派货船运输。</p>'+
      '<p>药包与炸药始终存入主船道具栏，满仓暂停生产。</p>'+
      '<p>战斗、休整和维修优先。维修优先用本岛库存，停靠时主船可补足缺额。</p>'};
}
function focusHousePlan(){
  const panel=$('dockPanel');
  const target=panel.querySelector('[data-b="house"]:enabled')||panel.querySelector('[data-card-info="build:house"]');
  target?.focus({preventScroll:true});
  return target?.closest('.compactCard');
}
bindCardInfo($('housingHud'),housingInfoCard);
$('housingHud').addEventListener('click',e=>{
  if(!e.target.closest('[data-house-plan]'))return;
  e.stopPropagation();
  if(!state.docked){banner('停靠岛屿后建造');return}
  closeMobileMenu();
  mobileCloseModals();
  dockSection='island';
  toggleDockPanel();
  updateDockPanel(true);
  focusHousePlan()?.scrollIntoView({block:'center'});
});
function updateHousingHud(){
  const hud=$('housingHud'),{cap,reason,cost,progress}=populationStatus();
  if(!hud.childElementCount){
    const birthCost=k=>'<span class="birthCost" style="--res-color:'+RES_COLOR[k]+'">'+
      resourceLabel(k)+' <b id="birth-'+k+'"></b></span>';
    hud.innerHTML='<div class="housingHead"><strong id="housingCount"></strong>'+
      cardInfoButton('housing','人口与住房')+'</div><b id="housingState"></b>'+
      '<div class="birthTime">下次出生 <span id="birthTime"></span></div>'+
      '<div class="birthLine">'+birthCost('food')+birthCost('water')+'</div>'+
      '<div class="bar"><i></i></div>'+
      '<button type="button" data-house-plan aria-controls="dockPanel">去建造居民房屋</button>';
  }
  setTxt($('housingCount'),'人口 '+crewCount()+'/'+cap);
  setTxt($('housingState'),reason);
  $('housingState').classList.toggle('growing',reason==='增长中');
  for(const k of ['food','water'])setTxt($('birth-'+k),String(cost[k]));
  setTxt($('birthTime'),Math.floor(state.housing.growthT)+'/'+GROWTH_PERIOD+' 秒');
  hud.querySelector('.bar i').style.width=Math.min(100,progress*100).toFixed(1)+'%';
  hud.querySelector('[data-house-plan]').hidden=!!state.docked?.antarctica||reason!=='住房已满'||crewCount()>=POPULATION_CAP;
}
function housingRules(){
  const n=crewCount(),{cap,reason,cost}=populationStatus();
  return '<p>人口 '+n+'/'+cap+' · '+reason+'。基础营地容量 2，房屋无需驻守即可增加容量。</p>'+
    '<p>住房和物资充足时，每 '+GROWTH_PERIOD+' 秒增长 1 人。下次出生消耗食物 '+cost.food+'、水 '+cost.water+'，每多 1 人各增加 1。</p>'+
    '<p>每人每 '+EAT_INTERVAL+' 秒吃 1 食物、每 '+DRINK_INTERVAL+' 秒喝 1 水。按全部人口核算，每 30 秒共耗食物 '+
    (n*30/EAT_INTERVAL).toFixed(1)+'、水 '+(n*30/DRINK_INTERVAL).toFixed(1)+'。</p>';
}
function housingInfoCard(){
  for(const o of [state.docked,...islands]){
    if(!o)continue;
    const i=o.buildings.findIndex(b=>b.type==='house'&&!b.ruined);
    if(i>=0)return builtCard(o,i);
  }
  const {reason}=populationStatus();
  return {name:'基础营地',art:'⛺',status:reason,tone:reason==='增长中'?'ok':'lock',details:housingRules};
}
function buildingInfoText(o,b,converter){
  const lv=b.level||1,def=BUILDINGS[b.type];
  let html='<p>'+buildingDesc(b.type,lv)+(b.type==='house'?' · '+houseStageName(lv)+' · 当前容量+'+houseCapacity(b):'')+'</p>'+
    '<p>耐久 '+Math.ceil(b.hp)+' / '+b.maxHp+'</p>';
  if(b.type==='house')html+=housingRules();
  if(b.construction)html+='<p>施工中 · 施工完成后可移动</p>';
  if(def.interval){
    const worker=o.garrisonCrew?.find(w=>w.post===b);
    html+='<p>每座生产建筑需 1 人到岗 · 本岛驻守 '+o.garrison+' 人 · '+
      (worker?(atProductionPost(worker)?'已到岗':'前往岗位中'):'未到岗')+'</p>';
    if(converter)html+='<p class="'+(converter.short?'infoWarn':'infoGood')+'">'+converter.text+'</p>';
  }
  if(o.garrison && b.hp<b.maxHp){
    const cost=repairCostFor(b),missing=repairShortfall(o,cost),{job}=garrisonSummary(o);
    const phase=job?.building===b?{fetch:'取料中',carry:'搬运中',fix:'施工中'}[job.phase]:'等待派人';
    const status=aliveRaiders(o).length?'先击退登岛海盗':Object.keys(missing).length?'还缺'+repairMaterialText(missing):phase;
    html+='<p class="infoWarn">'+portArt.tools+'自动维修 · '+status+'<br>耗材 '+repairMaterialText(cost)+'</p>';
  }
  return html;
}
function builtCard(o,bi){
  const b=o.buildings[bi];
  ensureBuildingState(b);
  const lv=b.level||1,ratio=Math.max(0,b.hp/b.maxHp);
  const hpCol=ratio>.55?'#6fce62':ratio>.25?'#ffc857':'#ff5f56';
  const missingRepair=o.garrison&&ratio<1&&!aliveRaiders(o).length?repairShortfall(o,repairCostFor(b)):{};
  const repairShort=Object.keys(missingRepair).length>0;
  const repairNote=repairShort?'自动维修 · 还缺'+repairMaterialText(missingRepair):'';
  const card={key:'built:'+bi,name:BUILDINGS[b.type].name,level:'Lv.'+lv,art:buildingThumbnail(b.type,lv,b.ruined),
    meter:'<div class="bar" role="meter" aria-label="'+BUILDINGS[b.type].name+'耐久" aria-valuemin="0" aria-valuenow="'+Math.ceil(b.hp)+'" aria-valuemax="'+b.maxHp+'" '+
      (repairNote?'aria-describedby="repairHint'+bi+'"':'')+'><i style="width:'+(ratio*100).toFixed(0)+'%;background:'+hpCol+'"></i></div>'+
      (repairNote?'<span hidden id="repairHint'+bi+'">'+repairNote+'</span>':'')};
  if(b.ruined){
    const problem=repairProblem(o,b);
    return {...card,status:repairShort?'废墟 · 缺料':'废墟',tone:'lock',classes:'card locked',cost:repairCostFor(b),costLabel:'修复耗材',
      actions:'<button data-repair="'+bi+'" title="'+(problem||'按累计投入的50%原地修复')+'" '+(problem?'disabled':'')+'>'+portArt.wrench+'修复</button>',
      details:()=>'<p>原有功能已停止；修复后恢复原等级与满耐久</p>'+buildingInfoText(o,b)+
        '<p>按累计投入的50%原地修复</p><p class="'+(problem?'infoBad':'infoGood')+'">手动修复 · '+(problem||'材料齐备，可以修复')+'</p>'};
  }
  const maxed=lv>=BUILD_MAX_LEVEL,locked=!maxed&&buildingMaxed(b);
  const key='upgrade:'+b.type+':'+lv,cost=maxed?null:goalInfo(key).cost;
  const short=cost&&!canAfford(cost);
  const converter=converterStatus(b),missing=converter?.short;
  const status=b.construction?'施工中':repairShort?'维修缺料':missing?'缺原料':maxed?'已满级':locked?'需研究':short?'缺材料':'可升级';
  const tech=TECHS.carpentry;
  const reason=locked?(crewCount()<tech.pop?'需先研究（人口 '+tech.pop+' 解锁）':'需先研究「'+tech.name+'」'):short?'升级材料不足':'';
  return {...card,status,tone:repairShort||missing||locked||short?'lock':maxed?'gold':'ok',cost,costLabel:'升级消耗',
    recipe:converter?buildingRecipeLine(b.type,lv)+' · '+converter.text:BUILDINGS[b.type].item?buildingRecipeLine(b.type,lv):'',
    extra:itemProductionRow(b.type,lv,bi),
    classes:'card'+(goal===key?' goalRow':''),
    actions:(isSlotBuildType(b.type)?'':moveBuildingButton(bi,b.construction))+
      '<button class="btnMini" data-dem="'+bi+'" aria-label="拆除'+card.name+'" title="拆除只返还基础造价的一半（升级投入不返还）">拆除</button>'+
      (b.type==='clinic'?'<button data-heal="'+bi+'" title="救治本岛船员与驻守伤员" aria-label="救治，食物6 水4">救治（食物6 水4）</button>':'')+
      (maxed?'':goalButton(key)+'<button data-up="'+bi+'" '+(reason?'disabled title="'+reason+'"':'')+'>'+(locked?'需研究':'升级')+'</button>'),
    details:()=>buildingInfoText(o,b,converter)+(maxed?'<p>已满级</p>':(locked?'<p class="infoWarn">'+reason+'</p>':'')+
      (short?'<p class="infoBad">升级材料不足</p>':''))+'<p>拆除只返还基础造价的一半（升级投入不返还）</p>'};
}

function buildingPreviewCard(o,k){
  const def=BUILDINGS[k];
  if(crewCount()<def.unlock&&!productionBlueprintKnown(def))return null;
  const needTech=def.tech&&!hasTech(def.tech),slotInfo=isSlotBuildType(k)?slotTypeCounts(o):null;
  const slotFull=slotInfo&&slotInfo.free[k]<=0,short=!canAfford(def.cost);
  const quota=k==='house'?houseQuota(o):null;
  const reason=quota?.reason?quota.reason:needTech?'需先研究：'+TECHS[def.tech].name:slotFull?'本岛'+def.name+'资源点已用完，可去其它岛寻找橙色光点':short?'建造材料不足':'';
  const key='build:'+k;
  return {key,name:def.name,level:'Lv.1',art:buildingThumbnail(k),classes:'card'+(goal===key?' goalRow':''),
    recipe:quota?quota.label:def.inputs||def.item?buildingRecipeLine(k):'',
    extra:itemProductionRow(k,1),
    status:quota?.reason?'已达上限':needTech?'需研究':slotFull?'槽位已满':short?(def.tech?'已解锁 · 缺材料':'缺材料'):'可建造',tone:reason?'lock':'ok',
    actions:(quota?.reason?'':goalButton(key))+'<button data-b="'+k+'" '+(reason?'disabled title="'+reason+'"':'')+'>建造</button>',
    cost:def.cost,costLabel:'建造消耗',
    details:()=>(quota?'<p>'+(quota.reason||quota.label)+'</p>'+housingRules():'')+'<p>'+buildingDesc(k)+'</p><p>人口 '+def.unlock+' 解锁'+(def.interval?' · 每座生产建筑需 1 人到岗':'')+'</p>'+
      (def.tech?'<p class="infoWarn">'+(needTech?'需先研究':'已解锁')+'「'+TECHS[def.tech].name+'」 · 研究时间 '+TECHS[def.tech].time+' 秒</p>':'')+
      (slotInfo?'<p class="'+(slotFull?'infoBad':'infoWarn')+'">本岛资源点：'+slotInfo.free[k]+' / '+slotInfo.total[k]+' 空闲'+
        (slotFull?'（已用完，去其它岛找橙色光点）':'（橙色光点处可建）')+'</p>':'')+
      (short?'<p class="infoBad">建造材料不足</p>':'')};
}
bindCardInfo($('dockPanel'),key=>{
  const o=state.docked;
  if(!o)return;
  const [type,id]=key.split(':');
  if(type==='garrison')return garrisonInfoCard(o);
  if(type==='built')return o.buildings[id]&&builtCard(o,id);
  if(type==='workshop')return workshopCard(o,id);
  return buildingPreviewCard(o,id);
});

function moveBuildingButton(id,busy=false){
  return '<button class="btnMini" aria-label="移动建筑" data-move="'+id+'" '+(busy?'disabled title="施工完成后可移动"':'title="同岛免费移动"')+'>移动</button>';
}
function beginBuildingMove(o,b){
  if(buildingMove){
    const same=buildingMove.b===b;
    endBuildingMove(same);
    if(same)return;
  }
  if(!movableBuilding(o,b))return;
  const workshop=typeof b==='string',pos=workshop?o[b+'Pos']:b.pos;
  const cancel=document.createElement('button');
  cancel.id='cancelBuildingMove';
  cancel.textContent='取消移动 · '+(workshop?(b==='smithy'?'铁匠铺':'武器铺'):BUILDINGS[b.type].name);
  cancel.style.cssText='position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:30;min-height:42px';
  cancel.onclick=()=>endBuildingMove(true);
  document.body.append(cancel);
  const hints=[];
  if(o.shape){
    for(const k of o.shape.cells){
      const p=islandCellPoint(o,k);
      if(!relocationProblem(o,b,p))hints.push(p);
    }
  }
  buildingMove={o,b,pos,cancel,hints,point:{...pos},scale:viewScale,px:pan.x,py:pan.y};
  $('dockPanel').style.display='none';
  const focus=camFocus();
  viewScale=Math.max(.5,Math.min(viewScale,115/o.R));
  pan.x=o.x-focus.x;pan.y=o.y-focus.y;pan.zoomHoldT=4;
  banner(hints.length?'点选绿色空地放置，可缩放查看':'点选本岛空地放置，可缩放查看');
  buildingMove.frame=requestAnimationFrame(watchBuildingMove);
}
function watchBuildingMove(){
  if(!buildingMove)return;
  const {o,b}=buildingMove;
  if(!movableBuilding(o,b) || boarding || caveRun || observation || $('bigMap').open ||
     upOpen || gearOpen || techOpen || loreOpen || intelOpen || $('garrisonPanel').open){
    endBuildingMove(false);return;
  }
  pan.zoomHoldT=4;
  buildingMove.frame=requestAnimationFrame(watchBuildingMove);
}
function endBuildingMove(reopen){
  const {cancel,scale,px,py,o}=buildingMove;
  cancelAnimationFrame(buildingMove.frame);
  buildingMove=null;cancel.remove();
  viewScale=scale;pan.x=px;pan.y=py;pan.zoomHoldT=0;
  if(reopen && state.docked===o){
    $('dockPanel').style.display='block';updateDockPanel(true);
  }
}
let techOpen=false,techSig='';
function blueprintList(){
  const rows=buildingDisplayOrder.map(id=>({id,kind:'building',pop:BUILDINGS[id].unlock,icon:buildingIcon(id),name:BUILDINGS[id].name,cost:BUILDINGS[id].cost,desc:buildingDesc(id)}));
  rows.push({id:'smithy',kind:'building',pop:30,icon:'⚒',name:'铁匠铺',cost:SMITHY_COST,desc:'人口 30，备齐材料即可建造，无需研究。锻造长剑与护甲。'},
    {id:'dock',kind:'building',pop:35,icon:'⚓',name:'船坞',cost:DOCK_COST,desc:'建造货船，开设双向航线或向船长送货。'},
    {id:'armory',kind:'building',pop:40,icon:'🗡',name:'武器铺',cost:ARMORY_COST,desc:'锻造火枪，组建远程输出船员。'});
  for(const[id,t]of Object.entries(TECHS))rows.push({id,kind:'tech',pop:t.pop,icon:t.icon,name:t.name,cost:t.cost,desc:t.desc,time:t.time});
  return rows.sort((a,b)=>a.pop-b.pop||((a.kind==='building'?0:1)-(b.kind==='building'?0:1)));
}
