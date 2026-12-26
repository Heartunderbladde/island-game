function renderTechPanel(force){
  const sig=(state.docked?.name||'')+'|'+crewCount()+'|'+JSON.stringify(state.tech)+'|'+JSON.stringify(state.res)+'|'+labPower()+'|'+trophyCount();
  if(!force && $('techPanel')._uiPointerDown) return;
  if(!force&&sig===techSig)return;techSig=sig;
  const active=state.tech.active?TECHS[state.tech.active]:null,power=labPower();
  let html='<button class="closeX" id="techClose">×</button><h3>📜 方舟蓝图<span class="panelHint">T / Esc</span></h3>'+
    '<div class="tip">人口揭示蓝图。标有研究要求的项目需在实验室研究，工坊可直接建造。设施效率 '+power.toFixed(1)+' 倍。</div>'+
    (active?'<div class="milestoneBar">'+active.icon+' 研究中：'+active.name+' · '+Math.floor(state.tech.progress)+'/'+active.time+' 秒'+(power?'':' · 无实验室，已暂停')+'<div class="bar"><i style="width:'+Math.min(100,state.tech.progress/active.time*100).toFixed(0)+'%"></i></div></div>':'<div class="tip dim">当前没有研究项目。达到人口门槛后，选择一项已揭示科技。</div>');
  html+='<div class="blueprintGrid">'+blueprintList().map(r=>{
    if(crewCount()<r.pop && !(r.kind==='tech'?hasTech(r.id)||state.tech.active===r.id:productionBlueprintKnown(BUILDINGS[r.id])))return '<div class="blueprintCard unknown">🔒 人口 '+r.pop+' 解锁</div>';
    if(r.kind==='building'){
      let built=0;if(BUILDINGS[r.id])for(const o of islands)built+=o.buildings.filter(b=>b.type===r.id).length;
      else if(r.id==='dock')built=islands.filter(o=>o.dock).length;else built=islands.filter(o=>o[r.id]).length;
      const bd=BUILDINGS[r.id],reqTech=bd&&bd.tech?TECHS[bd.tech]:null;
      const workshop=r.id==='smithy'||r.id==='armory';
      const known=workshop || productionBlueprintKnown(bd);
      const techNote=reqTech?(hasTech(bd.tech)?'已研究「'+reqTech.name+'」':'<span class="techReason">需先研究科技「'+reqTech.name+'」</span>'):'';
      const link=known&&state.docked&&!(workshop&&state.docked[r.id])?'<button data-blueprint="'+r.id+'">前往建造</button>':'';
      return '<div class="blueprintCard'+(built||known?' done':'')+'"><b>'+r.icon+' '+r.name+'</b>'+(known?'<span class="tag ok">已解锁</span>':'')+'<div class="techMeta">'+r.desc+'<br>'+(techNote?techNote+'<br>':'')+'建筑卡片 · 已建 '+built+' · '+(bd&&bd.tech&&!hasTech(bd.tech)?'研究解锁后':'')+'停靠岛屿建造</div><div class="chips">'+materialChips(r.cost)+'</div>'+link+'</div>';
    }
    const done=hasTech(r.id),working=state.tech.active===r.id,why=done||working?'':researchBlockReason(r.id),dis=done||working||!!why;
    const btnHtml=done?'<span class="tag ok">✓ 已研究</span>':working?'<span class="tag ok">研究中</span>':
      '<button data-research="'+r.id+'" '+(dis?'disabled':'')+(why?' title="'+why+'"':'')+'>研究</button>'+(why?'<span class="techReason">'+why+'</span>':'');
    return '<div class="blueprintCard'+(done?' done':working?' researching':'')+'"><b>'+r.icon+' '+r.name+'</b>'+
      '<div class="techMeta">'+r.desc+'<br>研究时间 '+r.time+' 秒</div><div class="chips">'+materialChips(r.cost)+'</div>'+
      '<div class="techActions">'+btnHtml+'</div></div>';
  }).join('')+'</div>';
  if(hasTech('cartography'))html+='<div class="secTitle">🗺 潮汐守卫航路</div><div class="tip">'+MONSTER_TYPES.map(m=>
    (m.caveTarget?'守卫洞穴 · ':'海域 · ')+m.name+' · '+TROPHY_KEYS[m.id]+' '+(state.trophies[m.id]?'✓ 已封印':'◇ 未封印')).join('<br>')+'</div>';
  const prevTechScroll=$('techPanel').scrollTop;
  $('techPanel').innerHTML=html;
  $('techPanel').scrollTop=prevTechScroll;
  $('techPanel').querySelectorAll('[data-blueprint]').forEach(btn=>btn.onclick=()=>{
    if(!state.docked) return;
    toggleTechPanel();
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
