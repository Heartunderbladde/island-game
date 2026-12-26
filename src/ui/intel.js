// ================= 望远镜远程岛屿情报 =================
function islandIntelInfo(o, idx){
  const raiders = aliveRaiders(o).length;
  const guards = o.beasts.filter(b=>b.isCampPirate && b.hp>0).length;
  const beasts = o.beasts.filter(b => !b.isRaider && !b.isCampPirate && b.hp > 0).length;
  const duties=garrisonSummary(o);
  const garWork=duties.counts.生产, garFight=duties.counts.战斗;
  const shoreFight = state.docked === o ? crew.filter(c => !c.hidden && c.hp > 0 && c.st === 'fight').length : 0;
  const ruinsList = o.buildings.filter(b => b.ruined || b.hp <= 0);
  const damaged=o.buildings.filter(b=>b.hp>0 && b.hp<b.maxHp).length;
  const repairState=!(damaged+ruinsList.length)?'':raiders?'先清敌':!o.garrison?'可派人驻守维修':
    duties.job?'正在维修'+BUILDINGS[duties.job.building.type].name:nextGarrisonRepair(o)?'等待派人':'维修缺料';
  const activeB = o.buildings.filter(b => !b.ruined && b.hp > 0).length;
  const bossAlive = !!(o.boss && o.boss.hp > 0);
  const bossAggro = !!(bossAlive && o.boss.aggro);
  const fighting = garFight + shoreFight > 0 || (bossAggro && (state.docked === o || garFight > 0));
  const alert = raiders > 0 || garFight + shoreFight > 0 || !!repairState || bossAggro;
  const stock = {};
  for(const k of Object.keys(RES_CN)){ const n = Math.floor(o.stock[k] || 0); if(n > 0) stock[k] = n; }
  const byType = {};
  for(const b of o.buildings){
    if(!byType[b.type]) byType[b.type] = {n: 0, maxLv: 1};
    byType[b.type].n++; byType[b.type].maxLv = Math.max(byType[b.type].maxLv, b.level || 1);
  }
  const bHpSum = o.buildings.reduce((s, b) => s + Math.floor(b.hp || 0), 0);
  return {o, idx, raiders, guards, beasts, garWork, garFight, shoreFight, activeB, ruins: ruinsList.length,
    dutyText:duties.text,damaged,repairState,
    ruinsTypes: ruinsList.map(b => (BUILDINGS[b.type] ? BUILDINGS[b.type].name : b.type)),
    bossAlive, bossHp: bossAlive ? Math.ceil(o.boss.hp) : 0, bossMax: bossAlive ? Math.ceil(o.boss.maxHp || o.boss.hp) : 0,
    bossAggro, fighting, alert, stock, byType, stockText: Object.keys(stock).map(k => RES_CN[k] + '+' + stock[k]).join(' ') || '无',
    sig: [raiders,guards,beasts,duties.text,repairState,shoreFight,activeB,ruinsList.length,bHpSum,stockTextKey(stock),
      o.buildings.map(b=>b.type+(b.level||1)+(b.ruined?'r':'')).join(','),
      state.docked === o, o.dock, o.garrison, !!o.cave, o.cave ? caveStatus(o) : '', o.guardian && state.trophies[o.guardian.id], fighting, alert].join('|')
  };
}
function stockTextKey(st){ return Object.keys(st).map(k => k + st[k]).join(','); }
function renderIntelPanel(force){
  const panel = $('intelPanel');
  if(!force && (panel._uiPointerDown || cargoEditing(panel))) return;
  if(!hasTech('telescope')){
    if(!ships.length){closeIntelPanel();return}
    const sig=cargoSignature();
    if(!force && sig===intelSig)return;
    intelSig=sig;
    const scroll=panel.scrollTop;
    panel.innerHTML='<button class="closeX" id="intelClose" title="关闭 (Esc)">×</button><h3>⛵ 货船调度</h3>'+cargoPanelHtml();
    panel.scrollTop=scroll;
    return;
  }
  const infos = islands.map((o, idx) => islandIntelInfo(o, idx));
  const gCount = infos.filter(i => i.o.garrison > 0 || (i.o.garrisonCrew || []).length > 0).length;
  const aCount = infos.filter(i => i.alert).length;
  const sig = cargoSignature() + hasTech('telescope2') + intelFilter + '|' + infos.map(i => i.sig).join(';');
  if(!force && sig === intelSig) return;
  intelSig = sig;
  const filtered = infos.filter(i => intelFilter === 'garrison' ? (i.o.garrison > 0 || (i.o.garrisonCrew || []).length > 0) : intelFilter === 'alert' ? i.alert : true);
  filtered.sort((a, b) => {
    const sa = (state.docked === a.o ? 1000 : 0) + (a.alert ? 200 : 0) + (a.o.garrison > 0 ? 50 : 0);
    const sb = (state.docked === b.o ? 1000 : 0) + (b.alert ? 200 : 0) + (b.o.garrison > 0 ? 50 : 0);
    return sb - sa || a.idx - b.idx;
  });
  let html = '<button class="closeX" id="intelClose" title="关闭 (Esc)">×</button><h3>🔭 潮汐望远镜 · 岛屿情报<span class="panelHint">实时远程观测 · Esc 关闭</span></h3>' +
    cargoPanelHtml() + '<div class="tip">无需开船回岛：共观测 ' + infos.length + ' 座岛，驻守 <b>' + gCount + '</b> 座、警报 <b style="color:#ff8f8f">' + aCount + '</b> 座 · 面板每 0.5 秒自动刷新真实状态</div>' +
    '<div class="intelBar">' +
      '<button data-intelfilter="all" class="' + (intelFilter === 'all' ? 'on' : '') + '">全部 (' + infos.length + ')</button>' +
      '<button data-intelfilter="garrison" class="' + (intelFilter === 'garrison' ? 'on' : '') + '">驻守岛 (' + gCount + ')</button>' +
      '<button data-intelfilter="alert" class="' + (intelFilter === 'alert' ? 'on' : '') + '">有警报 (' + aCount + ')</button>' +
      '<span class="dim" style="font-size:12px">排序：当前停靠 → 警报 → 驻守</span></div>';
  if(!filtered.length) html += '<div class="tip dim">当前筛选条件下没有岛屿。</div>';
  html += filtered.map(i => {
    const o = i.o, cls = (state.docked === o ? ' docked' : '') + (i.alert ? ' alert' : (o.garrison > 0 ? ' garrison' : ''));
    const statusTag = i.fighting ? '<span class="tag lock" style="border-color:#ff8f8f;color:#ff8f8f">⚔ 交战中</span>' :
      i.raiders > 0 ? '<span class="tag lock" style="color:#ff8f8f">☠ 海盗袭扰</span>' :
      i.repairState ? '<span class="tag" style="color:#ffc857;border-color:#ffc857">建筑受损</span>' : '<span class="tag ok">✓ 平安</span>';
    const metaTags = (state.docked === o ? '<span class="tag gold">📍 当前停靠</span>' : '') + (o.dock ? '<span class="tag ok">⚓ 码头</span>' : '');
    const stockLine = '待运库存：<b>' + i.stockText + '</b>' + (i.stockText !== '无' ? '（停靠收取或派货船运输）' : '');
    const bNames = Object.keys(i.byType).slice(0, 5).map(t => {
      const it = i.byType[t], def = BUILDINGS[t];
      return (def ? def.name : t) + ' Lv' + it.maxLv + (it.n > 1 ? '×' + it.n : '');
    }).join('、') + (Object.keys(i.byType).length > 5 ? ' 等' : '') || '无建筑';
    const repairLine = i.repairState ? '<div class="cardSub" style="color:#ffc857">'+portArt.tools+' 受损 '+i.damaged+' 座'+
      (i.ruins?' · 废墟 '+i.ruins+' 座（'+i.ruinsTypes.slice(0,4).join('、')+'）':'')+' · '+i.repairState+'</div>' : '';
    const bossLine = i.bossAlive ? ' · '+portArt.crown+' Boss 存活（HP ' + i.bossHp + '/' + i.bossMax + (i.bossAggro ? '，活跃' : '') + '）' : '';
    const caveLine = (o.cave ? ' · 🕳 洞穴' + caveStatus(o) : '') +
      (o.guardian ? ' · 守卫洞穴 ' + (state.trophies[o.guardian.id] ? '✓ 已封印' : o.guardian.stars+' 停靠后可挑战') : '');
    return '<div class="card intelCard' + cls + '">' +
      '<div class="cardHead"><span class="cardTitle">' + o.name + '</span><span class="cardActions">' + statusTag + metaTags + '</span></div>' +
      '<div class="cardSub">驻守 <b>' + o.garrison + '</b> 人'+(i.dutyText?' · '+i.dutyText:'')+
      (i.shoreFight?' · 随船参战 '+i.shoreFight:'')+' · ' + stockLine + '</div>' +
      '<div class="cardSub">建筑 <b>' + o.buildings.length + '</b> 座（在用 ' + i.activeB + ' · 废墟 ' + i.ruins + '）· ' + bNames + '</div>' + repairLine +
      '<div class="cardSub">敌情：野兽 ' + i.beasts + ' · 登岛海盗 <b style="color:' + (i.raiders ? '#ff8f8f' : '#9fe08a') + '">' + i.raiders + '</b>' + (o.pirateBase?' · 黑帆守卫 '+i.guards:'') + bossLine + caveLine + '</div>' +
      '<div class="intelActions">' +
      (canObserveIsland()?'<button class="btnMini" data-observe="'+i.idx+'">🔭 观测</button>':'') +
      '<button class="btnMini" data-intelgo="' + i.idx + '">🧭 设为航线前往</button><span class="dim" style="font-size:11px">远程情报不受航行影响；前往需正常离港/航行</span></div></div>';
  }).join('');
  const st = panel.scrollTop;
  panel.innerHTML = html;
  panel.scrollTop = st;
}
function closeIntelPanel(){
  intelOpen = false; $('intelPanel').style.display = 'none';
  refreshEventPanel(true); updateMobileHud();
}
function toggleIntelPanel(){
  if(!hasTech('telescope')&&!ships.length){ banner('🔭 需先研究「潮汐望远镜」（人口 28 解锁）'); return false; }
  if(intelOpen){ closeIntelPanel(); return false; }
  upOpen=false; gearOpen=false; techOpen=false; loreOpen=false;
  $('upPanel').style.display='none'; $('gearPanel').style.display='none'; $('techPanel').style.display='none'; $('lorePanel').style.display='none';
  intelOpen = true; $('intelPanel').style.display = 'block';
  renderLabGuideUI();
  $('intelPanel').scrollTop = 0;
  closeMobileMenu(); renderIntelPanel(true); SFX.play('open');
  refreshEventPanel(true); updateMobileHud();
  return true;
}
$('intelPanel').addEventListener('click', e => {
  if(e.target.closest('#intelClose')){ closeIntelPanel(); return; }
  const fb = e.target.closest('button[data-intelfilter]');
  if(fb){ intelFilter = fb.dataset.intelfilter; intelSig = ''; renderIntelPanel(true); return; }
  const observe=e.target.closest('button[data-observe]');
  if(observe){startObservation(+observe.dataset.observe);return}
  const gb = e.target.closest('button[data-intelgo]');
  if(gb){ const idx = +gb.dataset.intelgo; closeIntelPanel(); setAutoNavToIsland(idx); }
});

// 观测只借用绘制相机。模拟、自动航行与存档仍使用原视角。
let observation=null;
function canObserveIsland(){
  return hasTech('telescope')&&hasTech('lowLight')&&hasTech('telescope2');
}
function startObservation(idx){
  const island=islands[idx],fromMap=$('bigMap').open;
  if(!canObserveIsland()||!island||(fromMap?!island.known:!intelOpen)||observation||boarding||over||caveRun)return false;
  observation={island,fromMap,scroll:$('intelPanel').scrollTop,scale:viewScale,home:{...cam},
    detail:false,dx:0,dy:0,drag:null};
  if(fromMap)$('bigMap').close();
  else closeIntelPanel();
  $('scopeExit').textContent=fromMap?'返回海图':'返回情报';
  clearManualControls();
  pan.dragging=false;mouse.inside=false;
  $('scopeName').textContent='🔭 '+island.name;
  $('scopeZoom').textContent='放大';
  document.body.classList.add('observing');
  $('scopeView').showModal();
  return true;
}
function restoreObservationCamera(){
  viewScale=observation.scale;
  Object.assign(cam,observation.home);
}
function focusObservation(){
  const v=observation,o=v.island;
  Object.assign(v.home,cam);
  viewScale=v.detail?1.35:Math.max(.3,Math.min(1,VH/(2*o.R+30)));
  cam.x=Math.round(o.x+v.dx-viewW()/2);
  cam.y=Math.round(o.y+v.dy-viewH()/2);
  canvas.style.filter=isNight()&&hasTech('lowLight')?'brightness(1.48)':'';
}
function endObservation(reopen=true){
  if(!observation)return;
  const {scroll,island,fromMap}=observation;
  restoreObservationCamera();
  observation=null;
  canvas.style.filter='';
  $('scopeView').close();
  document.body.classList.remove('observing');
  clearManualControls();
  if(!reopen)return;
  if(fromMap)openBigMap(true);
  else if(toggleIntelPanel()){
    $('intelPanel').scrollTop=scroll;
    $('intelPanel').querySelector('[data-observe="'+islands.indexOf(island)+'"]')?.focus({preventScroll:true});
  }
}
$('scopeExit').onclick=()=>endObservation();
$('scopeView').oncancel=e=>{e.preventDefault();endObservation()};
$('scopeZoom').onclick=()=>{
  const v=observation;
  v.detail=!v.detail;
  if(!v.detail)v.dx=v.dy=0;
  $('scopeZoom').textContent=v.detail?'全岛':'放大';
};
$('scopeView').onpointerdown=e=>{
  if(e.target!==$('scopeView'))return;
  e.target.setPointerCapture(e.pointerId);
  observation.drag={id:e.pointerId,x:e.clientX,y:e.clientY};
};
$('scopeView').onpointermove=e=>{
  const v=observation,d=v?.drag;
  if(!d||d.id!==e.pointerId)return;
  const r=canvas.getBoundingClientRect(),limit=v.island.R;
  const clamp=n=>Math.min(limit,Math.max(-limit,n));
  v.dx=clamp(v.dx+(d.x-e.clientX)*viewW()/r.width);
  v.dy=clamp(v.dy+(d.y-e.clientY)*viewH()/r.height);
  d.x=e.clientX;d.y=e.clientY;
};
$('scopeView').onlostpointercapture=()=>{if(observation)observation.drag=null};
