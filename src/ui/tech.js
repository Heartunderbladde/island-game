function researchSummary(){
  const power=labPower(),active=TECHS[state.tech.active];
  const efficiency='研究速度 ×'+power.toFixed(2);
  if(!active)return {efficiency,status:'当前没有研究项目',bar:''};
  const remaining=power?'剩余约 '+Math.ceil((active.time-state.tech.progress)/power)+' 秒':'无实验室，已暂停';
  const status=active.icon+' 研究中：'+active.name+' · '+Math.floor(state.tech.progress)+'/'+active.time+' 秒 · '+remaining;
  const percent=Math.min(100,state.tech.progress/active.time*100).toFixed(0);
  return {efficiency,status,bar:'<div class="bar"><i style="width:'+percent+'%"></i></div>'};
}

function researchRules(){
  const {efficiency,status}=researchSummary();
  return {name:'方舟蓝图与研究',art:'📜',status:efficiency,tone:'gold',
    details:()=>'<p>'+status+'</p><p>人口揭示蓝图。标有研究要求的项目需在实验室研究，工坊可直接建造。</p>'+
      '<p>达到人口门槛后，选择一项已揭示科技。</p><p>'+buildingDesc('laboratory')+'。无实验室时研究暂停。</p>'};
}

function researchCard(r){
  const t=TECHS[r.id],done=hasTech(r.id),working=state.tech.active===r.id;
  const why=done||working?'':researchBlockReason(r.id);
  const prereq=t.requires&&TECHS[t.requires];
  const status=done?'已研究':working?(labPower()?'研究中':'已暂停'):!why?'可研究':
    prereq&&!hasTech(t.requires)?'缺前置':!labPower()?'需实验室':state.tech.active?'实验室忙':'缺材料';
  const button=done||working?'<button disabled>'+(done?'已研究':'研究中')+'</button>':
    '<button data-research="'+r.id+'" '+(why?'disabled title="'+why+'"':'')+'>研究</button>';
  return {key:'tech:'+r.id,name:r.name,art:r.icon,level:r.time+' 秒',status,tone:why?'lock':working?'gold':'ok',
    classes:'blueprintCard'+(done?' done':working?' researching':''),actions:button,cost:r.cost,costLabel:'研究消耗',
    details:()=>{
      const {efficiency,status:project}=researchSummary();
      return '<p>'+r.desc+'</p><p>研究时间 '+r.time+' 秒 · '+efficiency+'</p>'+
        '<p>需人口 '+r.pop+'（当前 '+crewCount()+'）</p>'+
        (prereq&&hasTech(t.requires)?'<p>前置科技「'+prereq.name+'」 · 已研究</p>':'')+
        (working?'<p>'+project+'</p>':'')+(why?'<p class="infoWarn">'+why+'</p>':'');
    }};
}

function buildingBlueprintCard(r){
  const bd=BUILDINGS[r.id],o=state.docked;
  const workshop=r.id==='smithy'||r.id==='armory';
  const known=workshop||productionBlueprintKnown(bd);
  const link=known&&o&&!(workshop&&o[r.id])?'<button data-blueprint="'+r.id+'">前往建造</button>':'';
  const reqTech=bd?.tech&&TECHS[bd.tech],locked=reqTech&&!hasTech(bd.tech);
  const slots=bd&&isSlotBuildType(r.id)&&o?slotTypeCounts(o):null;
  const full=slots&&slots.free[r.id]<=0;
  const builtHere=!bd&&o?.[r.id];
  const status=locked?'需研究':builtHere?'已建成':!o?'需停靠':full?'槽位已满':!canAfford(r.cost)?'缺材料':'已解锁';
  return {key:'building:'+r.id,name:r.name,art:buildingThumbnail(r.id),level:bd?'Lv.1':'',status,
    tone:builtHere||status==='已解锁'?'ok':'lock',classes:'blueprintCard'+(builtHere||known?' done':''),
    cost:r.cost,costLabel:'建造消耗',actions:link,
    details:()=>{
      let built=0;
      for(const island of islands)built+=bd?island.buildings.filter(b=>b.type===r.id).length:Number(!!island[r.id]);
      const note=reqTech?(locked?'需先研究科技「'+reqTech.name+'」':'已研究「'+reqTech.name+'」'):'';
      return '<p>'+r.desc+'</p><p>人口 '+r.pop+' 解锁</p>'+
        (note?'<p class="'+(locked?'infoWarn':'infoGood')+'">'+note+'</p>':'')+
        '<p>建筑卡片 · 已建 '+built+' · '+(locked?'研究解锁后':'')+'停靠岛屿建造</p>'+
        (bd&&isSlotBuildType(r.id)?'<p>只能在对应的资源点建造，寻找橙色光点。'+
          (slots?'本岛资源点：'+slots.free[r.id]+' / '+slots.total[r.id]+' 空闲'+(full?'（已用完，去其它岛找橙色光点）':''):'')+'</p>':'')+
        (!builtHere&&!canAfford(r.cost)?'<p class="infoBad">建造材料不足</p>':'');
    }};
}

function technologyVisible(id){
  return crewCount()>=TECHS[id].pop || hasTech(id) || state.tech.active===id;
}
function blueprintCardData(r){
  if(r.kind==='tech' ? !technologyVisible(r.id) : crewCount()<r.pop && !productionBlueprintKnown(BUILDINGS[r.id]))return null;
  return r.kind==='tech'?researchCard(r):buildingBlueprintCard(r);
}
bindCardInfo($('techPanel'),key=>{
  if(key==='rules')return researchRules();
  const row=blueprintList().find(r=>r.kind+':'+r.id===key);
  return row&&blueprintCardData(row);
});

function renderTechPanel(force){
  const sig=(state.docked?.name||'')+'|'+crewCount()+'|'+JSON.stringify(state.tech)+'|'+JSON.stringify(state.res)+'|'+labPower()+'|'+trophyCount();
  if(!force && $('techPanel')._uiPointerDown) return;
  if(!force&&sig===techSig)return;techSig=sig;
  const {efficiency,status,bar}=researchSummary();
  let html='<button class="closeX" id="techClose">×</button><h3>📜 方舟蓝图<span class="panelHint">T / Esc</span></h3>'+
    '<div class="researchSummary"><div><strong>'+status+'</strong><span>'+efficiency+'</span></div>'+
    cardInfoButton('rules','蓝图与研究规则')+bar+'</div>';
  html+='<div class="blueprintGrid">'+blueprintList().map(r=>{
    const card=blueprintCardData(r);
    return card?compactCard(card):'<div class="blueprintCard unknown">🔒 人口 '+r.pop+' 解锁</div>';
  }).join('')+'</div>';
  if(hasTech('cartography'))html+='<div class="secTitle">🗺 潮汐守卫航路</div><div class="tip">'+MONSTER_TYPES.map(m=>
    (m.caveTarget?'守卫洞穴 · ':'海域 · ')+m.name+' · '+TROPHY_KEYS[m.id]+' '+(state.trophies[m.id]?'✓ 已封印':'◇ 未封印')).join('<br>')+'</div>';
  const prevTechScroll=$('techPanel').scrollTop;
  $('techPanel').innerHTML=html;
  $('techPanel').scrollTop=prevTechScroll;
  $('techPanel').querySelectorAll('[data-blueprint]').forEach(btn=>btn.onclick=()=>{
    if(!state.docked) return;
    toggleTechPanel();
    dockSection='island';
    $('dockPanel').style.display='block';
    updateDockPanel(true);
    const id=btn.dataset.blueprint;
    const target=$('dockPanel').querySelector('[data-b="'+id+'"],[data-ws="'+id+'"]');
    target?.closest('.card').scrollIntoView({block:'center'});
    target?.focus({preventScroll:true});
  });
  $('techClose').onclick=toggleTechPanel;
  $('techPanel').querySelectorAll('button[data-research]').forEach(b=>b.onclick=()=>startResearch(b.dataset.research));
}
function toggleTechPanel(){
  techOpen=!techOpen;$('techPanel').style.display=techOpen?'block':'none';
  if(techOpen){upOpen=false;gearOpen=false;loreOpen=false;intelOpen=false;$('upPanel').style.display='none';$('gearPanel').style.display='none';$('lorePanel').style.display='none';$('intelPanel').style.display='none';renderTechPanel(true);SFX.play('open')}
  refreshEventPanel(true);
}
