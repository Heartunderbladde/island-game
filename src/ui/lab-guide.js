// ================= 研究所解锁后的进阶教程（存档字段 state.labGuide） =================
let labGuideUiSig = '', labGuideFocusEl = null, labGuideFocusKey = '';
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
function clearLabGuideFocus(resetKey=true){
  if(labGuideFocusEl) labGuideFocusEl.classList.remove('tutorialFocus');
  labGuideFocusEl = null;
  if(resetKey) labGuideFocusKey = '';
}
function labGuideVisible(){
  const g = state.labGuide;
  return !!(g && g.unlocked && g.active && story.seen && !tutorial.active && !intelOpen && !nextIslandTarget() && !garrisonGuidePending());
}
function finishLabGuide(skipped){
  const g = state.labGuide;
  if(!g || !g.active) return;
  g.active = false; g.done = true; g.skipped = !!skipped; g.houseUpgraded = g.houseUpgraded || !!skipped;
  labGuideUiSig = ''; clearLabGuideFocus();
  $('labGuidePanel').style.display = 'none';
  save();
  toast(skipped ? '已跳过研究所进阶教程' : '✅ 研究所教程完成：实验室可研究科技，房屋升级提高人口容量');
}
$('labGuideSkip').onclick = () => finishLabGuide(true);
$('labGuideClose').onclick = () => {
  if(!state.labGuide) return;
  labGuideDismissedStep = state.labGuide.step;
  labGuideUiSig = '';
  $('labGuidePanel').style.display = 'none';
  clearLabGuideFocus(true);
};
function layoutLabGuidePanel(){
  const p = $('labGuidePanel');
  p.style.left = ''; p.style.right = ''; p.style.top = ''; p.style.bottom = ''; p.style.width = ''; p.style.maxHeight = '';
  const openEls = ['techPanel','upPanel','gearPanel','lorePanel','dockPanel','intelPanel'].map(id => $(id)).filter(el => el && el.style.display === 'block');
  if(!openEls.length) return;
  const opRect = p.offsetParent ? p.offsetParent.getBoundingClientRect() : {left:0, top:0};
  const rects = openEls.map(el => { const r = el.getBoundingClientRect(); return {l:r.left, r:r.right, t:r.top, b:r.bottom}; });
  const hud = $('hud') ? $('hud').getBoundingClientRect() : null, map = $('mapWrap') ? $('mapWrap').getBoundingClientRect() : null;
  const softRects = [hud, map].filter(r => r && (r.right - r.left) > 2 && (r.bottom - r.top) > 2).map(r => ({l:r.left, r:r.right, t:r.top, b:r.bottom}));
  const vw = window.innerWidth, vh = window.innerHeight;
  const defW = mobileMode ? Math.min(250, Math.round(vw * 0.56)) : 300;
  const inside = pr => pr.left >= 4 && pr.top >= 4 && pr.right <= vw - 4 && pr.bottom <= vh - 4;
  const overlaps = (pr, list) => list.some(r => pr.left < r.r - 2 && pr.right > r.l + 2 && pr.top < r.b - 2 && pr.bottom > r.t + 2);
  const candidates = [];
  for(const a of rects){
    const lw = Math.min(defW, Math.floor(a.l - 16));
    if(lw >= 140){
      let lt = Math.max(a.t, 8);
      if(softRects.some(r => r.r > 8 && r.l < lw && r.t < lt + 100)) lt = Math.max(...softRects.filter(r => r.r > 8 && r.l < lw).map(r => r.b)) + 8;
      candidates.push({l:8, t:Math.round(lt), w:lw, maxH:Math.floor(Math.min(180, vh - lt - 12))});
      candidates.push({l:8, t:Math.round(a.t), w:lw, maxH:160});
    }
    const rw = Math.min(defW, Math.floor(vw - a.r - 16)), rl = Math.round(a.r + 8);
    if(rw >= 140){
      let rt = Math.max(a.t, 8);
      if(softRects.some(r => r.l < rl + rw && r.r > rl && r.t < rt + 100)) rt = Math.max(...softRects.filter(r => r.l < rl + rw && r.r > rl).map(r => r.b)) + 8;
      candidates.push({l:rl, t:Math.round(rt), w:rw, maxH:Math.floor(Math.min(180, vh - rt - 12))});
      candidates.push({l:rl, t:Math.round(a.t), w:rw, maxH:160});
    }
    const bl = Math.round(Math.max(8, Math.min(vw - defW - 8, a.l + (a.r - a.l - defW) / 2)));
    const bMaxH = Math.floor(Math.min(180, vh - a.b - 16));
    if(bMaxH >= 60) candidates.push({l:bl, t:Math.round(a.b + 8), w:defW, maxH:bMaxH});
    const aMaxH = Math.floor(Math.min(180, a.t - 16));
    if(aMaxH >= 60) candidates.push({l:bl, t:Math.round(a.t - 8 - aMaxH), w:defW, maxH:aMaxH});
  }
  const applyC = c => {
    p.style.left = Math.round(c.l - opRect.left) + 'px';
    p.style.top = Math.round(c.t - opRect.top) + 'px';
    p.style.right = 'auto'; p.style.bottom = 'auto';
    p.style.width = Math.round(c.w) + 'px'; p.style.maxHeight = Math.round(c.maxH) + 'px';
  };
  let ok = false;
  for(const c of candidates){ applyC(c); const pr = p.getBoundingClientRect(); if(inside(pr) && !overlaps(pr, rects) && !overlaps(pr, softRects)){ ok = true; break; } }
  if(!ok){
    for(const c of candidates){ applyC(c); const pr = p.getBoundingClientRect(); if(inside(pr) && !overlaps(pr, rects)){ ok = true; break; } }
  }
  if(!ok){
    p.style.left = 'auto'; p.style.top = 'auto'; p.style.width = Math.min(defW, 210) + 'px';
    p.style.right = '6px'; p.style.bottom = '6px'; p.style.maxHeight = '76px';

  }
}
function renderLabGuideUI(){
  const p = $('labGuidePanel'), g = state.labGuide;
  if(!labGuideVisible() || (g && labGuideDismissedStep === g.step)){ p.style.display = 'none'; clearLabGuideFocus(true); return; }
  p.style.display = 'block';
  const dockOpen = $('dockPanel').style.display === 'block';
  const modalId = ['techPanel','upPanel','gearPanel','lorePanel','dockPanel','intelPanel'].find(id => $(id).style.display === 'block');
  const modalBottom = modalId ? Math.round($(modalId).getBoundingClientRect().bottom) : -1;
  const localTarget = state.docked ? labGuideHouseTarget(state.docked) : null;
  const cost = g.step === 2 ? (localTarget ? localTarget.cost : (labGuideHouseTarget() || {}).cost) : null;
  const localHouses = state.docked ? state.docked.buildings.filter(b => b.type === 'house' && buildingIsActive(b)).length : 0;
  const sig = [g.step, crewCount(), mobileMode, dockOpen, techOpen, modalBottom, window.innerHeight, Math.round(document.documentElement.clientWidth), state.res.wood, state.res.stone, state.res.fiber,
    state.tech.active, Math.floor(state.tech.progress), !!state.docked, localTarget ? localTarget.idx : -1, localHouses,
    cost ? cost.wood+'/'+cost.stone+'/'+cost.fiber : 'none'].join('|');
  if(sig === labGuideUiSig) return;
  labGuideUiSig = sig;
  layoutLabGuidePanel();
  $('labGuideStep').textContent = (g.step + 1) + '/3';
  let text = '', prog = '';
  if(g.step === 0){
    if(dockOpen) text = '在下方高亮的「方舟实验室」卡片点「建造」（60木+50石+30纤维），建好后自动进入下一步。';
    else text = mobileMode
      ? '「方舟实验室」（研究所）已解锁！靠近沙滩点右下「停靠」，在面板里建造方舟实验室。'
      : '「方舟实验室」（研究所）已解锁！停靠一座小岛（E），在「营地与生产建筑」里建造方舟实验室。';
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
        ? (dockOpen?'先关闭岛屿面板，':'')+'点「菜单 → 蓝图」，研究「框架营造」。'
        : '按 T 打开「方舟蓝图」，研究「框架营造」，解锁房屋升级。';
      prog='研究消耗 · '+tutorialCost(TECHS.carpentry.cost);
    }
  }else{
    if(localTarget){
      text = mobileMode
        ? '框架营造已完成！给下方这座「居民房屋」点一次「升级」，提升人口容量。'
        : '框架营造已完成！给当前岛这座「居民房屋」点一次「升级」，提升人口容量。';
      const lv = localTarget.b.level||1;
      prog = '本次升级（Lv.'+lv+'→'+(lv+1)+'） 木 '+state.res.wood+'/'+cost.wood+' · 石 '+state.res.stone+'/'+cost.stone+' · 纤维 '+state.res.fiber+'/'+cost.fiber;
    }else if(state.docked){
      text = '本岛没有可升级的居民房屋。可先在下方建造一座居民房屋再升级，或换到有房屋的岛停靠。';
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
function applyLabGuideFocus(){
  if(labGuideFocusEl){ labGuideFocusEl.classList.remove('tutorialFocus'); labGuideFocusEl = null; }
  if(!labGuideVisible() || (state.labGuide && labGuideDismissedStep === state.labGuide.step)){ labGuideFocusKey = ''; return; }
  const g = state.labGuide;
  const focus = (key, el, scroll=true) => {
    if(!el) return;
    const target = el.closest('.card') || el;
    target.classList.add('tutorialFocus');
    labGuideFocusEl = target;
    if(scroll && labGuideFocusKey !== key){
      labGuideFocusKey = key;
      const scroller = target.closest('.panel');
      if(scroller){
        const r = target.getBoundingClientRect(), pr = scroller.getBoundingClientRect();
        const anchor = mobileMode ? 0.36 : 0.5;
        scroller.scrollTop = Math.max(0, scroller.scrollTop + r.top - pr.top - (scroller.clientHeight*anchor - r.height/2));
      }
    }else if(!scroll) labGuideFocusKey = key;
  };
  const dockOpen = $('dockPanel').style.display === 'block';
  if(g.step === 0){
    if(dockOpen) focus('lab-build', $('dockPanel').querySelector('button[data-b="laboratory"]'));
    else if(state.docked) focus('lab-island-open', mobileMode ? $('mIsland') : $('btnIsland'), false);
    else if(mobileMode && nearIsl) focus('lab-dock-near', $('mDock'), false);
  }else if(g.step === 1){
    if(crewCount()<TECHS.carpentry.pop || state.tech.active) return;
    if(techOpen){
      const btn = $('techPanel').querySelector('button[data-research="carpentry"]');
      if(btn) focus('lab-research-carp', btn, true);
    }else if(mobileMode){
      if($('mMenuPanel').classList.contains('open')) focus('lab-menu-tech', $('mMenuPanel').querySelector('[data-mmenu="tech"]'), false);
      else focus('lab-menu-open', $('mMenuBtn'), false);
    }else focus('lab-tech-open', $('btnTech'), false);
  }else{
    if(dockOpen && state.docked){
      const t = labGuideHouseTarget(state.docked), btn = t ? $('dockPanel').querySelector('button[data-up="'+t.idx+'"]') : null;
      if(btn) focus('lab-house-up-'+t.idx, btn, true);
      else focus('lab-house-build-alt', $('dockPanel').querySelector('button[data-b="house"]'), true);
    }else if(state.docked) focus('lab-island-open2', mobileMode ? $('mIsland') : $('btnIsland'), false);
    else if(mobileMode && nearIsl) focus('lab-dock-near2', $('mDock'), false);
  }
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
  if(changed){ labGuideUiSig = ''; labGuideFocusKey = ''; labGuideDismissedStep = -1; save(); }
  renderLabGuideUI();
  applyLabGuideFocus();
}

