// ================= 研究所解锁后的进阶教程（存档字段 state.labGuide） =================
let labGuideUiSig = '';
function hasActiveLab(){
  return islands.some(o => o.buildings.some(b => b.type === 'laboratory' && buildingIsActive(b)));
}
function labGuideHouseTarget(island){
  let best = null;
  for(const o of (island ? [island] : islands)) for(let i=0;i<o.buildings.length;i++){
    const b = o.buildings[i];
    if(b.type !== 'house' || !buildingIsActive(b) || buildingMaxed(b)) continue;
    if(!best || (b.level||1) < (best.b.level||1)) best = {o, b, idx: i, cost: upgradeCostFor(BUILDINGS.house, b.level||1)};
  }
  return best;
}
let labGuideDismissedStep = -1;
function labGuideVisible(){
  const g = state.labGuide;
  return !!(g && g.unlocked && g.active && labGuideDismissedStep!==g.step && guideTurn()==='lab');
}
function finishLabGuide(skipped){
  const g = state.labGuide;
  if(!g || !g.active) return;
  g.active = false; g.done = true; g.skipped = !!skipped; g.houseUpgraded = g.houseUpgraded || !!skipped;
  labGuideUiSig = ''; clearGuideFocus('lab');
  $('labGuidePanel').style.display = 'none';
  save();
  toast(skipped ? '已跳过研究所进阶教程' : '✅ 研究所教程完成：实验室可研究科技，房屋升级提高人口容量');
}
$('labGuideSkip').onclick = () => finishLabGuide(true);
$('labGuideClose').onclick = () => {
  if(!state.labGuide) return;
  labGuideDismissedStep = state.labGuide.step;
  save();
  labGuideUiSig = '';
  $('labGuidePanel').style.display = 'none';
  clearGuideFocus('lab');
};
function renderLabGuideUI(){
  const p = $('labGuidePanel'), g = state.labGuide;
  if(!labGuideVisible()){ p.style.display='none'; return; }
  p.style.display=techOpen || guideMenuOpen()?'none':'block';
  const dockOpen = $('dockPanel').style.display === 'block';
  const localTarget = state.docked ? labGuideHouseTarget(state.docked) : null;
  const cost = g.step === 2 ? (localTarget ? localTarget.cost : (labGuideHouseTarget() || {}).cost) : null;
  const localHouses = state.docked ? state.docked.buildings.filter(b => b.type === 'house' && buildingIsActive(b)).length : 0;
  const sig = [g.step, crewCount(), mobileMode, dockOpen, techOpen, window.innerHeight, Math.round(document.documentElement.clientWidth), state.res.wood, state.res.stone, state.res.fiber,
    state.tech.active, Math.floor(state.tech.progress), !!state.docked, localTarget ? localTarget.idx : -1, localHouses,
    cost ? cost.wood+'/'+cost.stone+'/'+cost.fiber : 'none'].join('|');
  if(sig === labGuideUiSig) return;
  labGuideUiSig = sig;
  $('labGuideStep').textContent = (g.step + 1) + '/3';
  let text = '', prog = '';
  if(g.step === 0){
    if(dockOpen) text = '在下方高亮的「方舟实验室」卡片点「建造」（60木+50石+30纤维），建好后自动进入下一步。';
    else if(state.docked) text='按 B 或从 Tab 功能栏打开「建筑」，在「方舟实验室」旁点「建造」。';
    else text = mobileMode
      ? '「方舟实验室」（研究所）已解锁！靠近沙滩点右下「停靠」，在面板里建造方舟实验室。'
      : '「方舟实验室」（研究所）已解锁！停靠一座小岛（E），按 B 打开「建筑」，建造方舟实验室。';
    prog = '造价 木 '+state.res.wood+'/60 · 石 '+state.res.stone+'/50 · 纤维 '+state.res.fiber+'/30' + (state.docked ? '' : ' · 尚未停靠');
  }else if(g.step === 1){
    const why=researchBlockReason('carpentry');
    if(state.tech.active==='carpentry'){
      text='正在研究「框架营造」，完成后就能升级居民房屋。';
      prog='研究进度 '+Math.floor(state.tech.progress)+'/'+TECHS.carpentry.time+' 秒';
    }else{
      if(why) text='「框架营造」暂不可研究。'+why+'。';
      else if(techOpen) text='材料已齐，点「框架营造」卡片上的「研究」解锁房屋升级。';
      else text=mobileMode
        ? (dockOpen?'先关闭建筑面板，':'')+'点「功能栏 → 蓝图」，研究「框架营造」。'
        : '按 T 打开「方舟蓝图」，研究「框架营造」，解锁房屋升级。';
      prog='研究消耗 · '+tutorialCost(TECHS.carpentry.cost);
    }
  }else{
    if(localTarget){
      text = !dockOpen?'按 B 或从 Tab 功能栏打开「建筑」，在居民房屋旁点「升级」。':mobileMode
        ? '框架营造已完成！给下方这座「居民房屋」点一次「升级」，提升人口容量。'
        : '框架营造已完成！给当前岛这座「居民房屋」点一次「升级」，提升人口容量。';
      const lv = localTarget.b.level||1;
      prog = '本次升级（Lv.'+lv+'→'+(lv+1)+'） 木 '+state.res.wood+'/'+cost.wood+' · 石 '+state.res.stone+'/'+cost.stone+' · 纤维 '+state.res.fiber+'/'+cost.fiber;
    }else if(state.docked){
      text = '本岛没有可升级的居民房屋。可在「建筑」页（B）建造一座再升级，或换到有房屋的岛停靠。';
      prog = localHouses ? '本岛房屋已满级 · 房屋升级 '+ (g.houseUpgraded ? 1 : 0) +'/1' : '尚无本岛房屋 · 建造 18木 + 6石 + 8纤维';
    }else{
      text = mobileMode
        ? '框架营造已完成！靠近有居民房屋的小岛，点右下「停靠」后给房屋点「升级」。'
        : '框架营造已完成！靠近有居民房屋的小岛，按 E 停靠后给房屋点一次「升级」。';
      prog = cost
        ? '升级参考：木 '+cost.wood+' · 石 '+cost.stone+' · 纤维 '+cost.fiber
        : '居民房屋升级 '+ (g.houseUpgraded ? 1 : 0) +'/1';
    }
  }
  $('labGuideText').textContent = text;
  $('labGuideProgress').textContent = prog;
}
function labGuideFocusTarget(){
  const g=state.labGuide;
  if(g.step===1){
    if(crewCount()<TECHS.carpentry.pop || state.tech.active)return;
    return techOpen?$('techPanel').querySelector('[data-research="carpentry"]'):guideEntry('tech');
  }
  if(!state.docked)return mobileMode && nearIsl && !guideMenuOpen() ? $('mDock') : null;
  const dock=$('dockPanel');
  if(dock.style.display!=='block')return guideEntry('island');
  if(g.step===0)return dock.querySelector('[data-b="laboratory"]')?.closest('.card');
  const t=labGuideHouseTarget(state.docked);
  return dock.querySelector(t?'[data-up="'+t.idx+'"]':'[data-b="house"]')?.closest('.card');
}
function updateLabGuide(){
  const g = state.labGuide;
  if(!g) return;
  let changed = false;
  if(!g.unlocked && !g.done && crewCount() >= BUILDINGS.laboratory.unlock){
    g.unlocked = true;
    const alreadyExperienced = hasActiveLab() && islands.some(o => o.buildings.some(b => b.type === 'house' && !b.ruined && (b.level||1) > 1));
    if(alreadyExperienced){ g.done = true; g.active = false; }
    else{
      g.active = true;
      g.step = !hasActiveLab() ? 0 : (hasTech('carpentry') ? 2 : 1);
      g.houseUpgraded = false;
    }
    changed = true;
  }
  if(g.unlocked && g.active){
    if(g.step > 0 && !hasActiveLab()){ g.step = 0; changed = true; }
    if(g.step === 0 && hasActiveLab()){ g.step = hasTech('carpentry') ? 2 : 1; changed = true; }
    if(g.step === 1 && hasTech('carpentry')){ g.step = 2; changed = true; }
    if(g.step === 2 && !hasTech('carpentry')){ g.step = hasActiveLab() ? 1 : 0; changed = true; }
    if(g.step === 2 && (g.houseUpgraded || (tutorialHasHouse() && !labGuideHouseTarget()))){
      finishLabGuide(false);
      return;
    }
  }
  if(changed){ labGuideUiSig = ''; clearGuideFocus('lab'); labGuideDismissedStep = -1; save(); }
  renderLabGuideUI();
  focusGuide('lab',labGuideVisible()?labGuideFocusTarget():null);
}

