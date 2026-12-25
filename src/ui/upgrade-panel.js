function hullRepairRow(){
  const q=hullRepairQuote();
  const status='耐久 '+Math.ceil(boat.hp)+' / '+maxHp()+(boat.leak?' · 漏水':'');
  const label=!q.needed?'船体完好':!q.wood?'修船缺木材':'用 '+q.wood+' 木材修船'+(q.hp?' +'+Number(q.hp.toFixed(1)):'');
  return '<div class="cardHead hullRepair"><span class="cardSub">'+status+'</span>'+
    '<button id="btnWoodRepair" '+(q.wood?'':'disabled')+' title="每份木材修复 2 点耐久，每次最多 20 点，同时堵漏">'+portArt.wrench+label+'</button></div>';
}
function renderUpPanel(force){
  const cannonHint = tutorial.active && tutorial.step===5 && !state.up.cannon ? tutorialCannonHint(true) : '';
  const sig = JSON.stringify(state.res) + JSON.stringify(state.up) + JSON.stringify(state.items) + JSON.stringify(state.relics) + JSON.stringify(state.tech.researched) + goal + housingCap() + Math.floor(state.housing.growthT) + cannonHint + '|' + Math.floor(boat.hp) + '/' + maxHp() + boat.leak;
  if(!force && $('upPanel')._uiPointerDown) return;
  if(!force && sig === upSig) return;
  upSig = sig;
  const nm = nextMilestone();
  const mileBar = nm
    ? (mobileMode
      ? '<div class="tip dim">🔒 下一里程碑：人口 ' + nm.crew + '（现有 ' + crewCount() + '）· 详情见蓝图</div>'
      : '<div class="milestoneBar">🔒 下一人口里程碑：' + nm.crew + ' 人' +
        ' <span class="dim">（现有 ' + crewCount() + ' / 需 ' + nm.crew + '，缺 ' + Math.max(0, nm.crew - crewCount()) + '；按 T 查看蓝图）</span></div>')
    : '<div class="milestoneBar">👥 人口里程碑已全部完成</div>';
  const relicKeys = Object.keys(RELICS).filter(k => state.relics[k]);
  const relicHtml = relicKeys.length
    ? '<div class="secTitle">🏺 遗物（被动宝物 · 拿到即自动生效）</div>' +
      '<div class="tip dim" style="margin-top:0">遗物会自动加在船和船员属性上，<b>拿到即生效、无需在 G 装备背包手动装备</b>，也不占道具栏；下方的「潮汐密钥」则是集齐后挑战最终 Boss 的解锁道具。</div>' +
      '<div class="chips">' + relicKeys.map(k => '<span class="chip gold" title="' + RELICS[k].desc + '">' + RELICS[k].icon + RELICS[k].name + '×' + state.relics[k] + '</span>').join(' ') + '</div>' +
      relicKeys.map(k => '<div class="cardSub" style="margin:3px 0;color:#e8d6ff">' + RELICS[k].icon + ' <b>' + RELICS[k].name + ' ×' + state.relics[k] + '</b>：' + relicEffectSummary(k, state.relics[k]) + '</div>').join('')
    : '';
  const trophyHtml = '<div class="tip">🗝 潮汐密钥（' + trophyCount() + '/4）：' +
    MONSTER_TYPES.map(m => '<span style="color:' + (state.trophies[m.id] ? '#9fe08a' : '#5a6a7a') + '">' +
      m.trophy + '·' + TROPHY_KEYS[m.id] + (state.trophies[m.id] ? '✓' : '✗') + '</span>').join(' ') +
    (trophyCount() >= 4 ? (islands.some(o=>o.boss&&o.boss.isFinal)?' → '+portArt.crown+' 深渊之主已苏醒！':' → 四钥齐聚，需完成方舟解析') : ' → 集齐可挑战深渊之主') + '</div>';
  const pop=populationStatus();
  const housingHtml = mobileMode
    ? '<div class="upMetaCompact">🏠 人口 '+crewCount()+'/'+pop.cap+'（'+pop.reason+'）· 下次出生食物 '+pop.cost.food+' 水 '+pop.cost.water+' / 30秒 · 全人口消耗食物/50秒、水/36秒</div>'
    : '<div class="milestoneBar">🏠 人口 '+crewCount()+'/'+pop.cap+' · '+pop.reason+
      ' · 下次出生：食物 '+pop.cost.food+' + 水 '+pop.cost.water+' / 30秒（随人口各+1）<br><span class="dim">每人每50秒吃1食物、每36秒喝1水，按全部人口核算；房屋无需驻守提供容量。</span></div>';
  const upCardsHtml = '<div class="upCardsWrap">' + Object.keys(UP_INFO).map(k => {
      const l = state.up[k], max = l >= MAX_UP[k],highLocked=!max && upgradeLock(k);
      const stageText=k==='hull'?hullStageName(l):k==='sail'?sailStageName(l):'',nextText=k==='hull'?hullStageName(l+1):k==='sail'?sailStageName(l+1):'';
      return '<div class="card' + (goal === k ? ' goalRow' : '') + '" data-upitem="' + k + '">' +
        '<div class="cardHead"><span class="cardTitle">' + UP_INFO[k].name +
          '<span class="lvTag">Lv.' + l + (max ? ' MAX' : ' / ' + MAX_UP[k]) + '</span></span>' +
          '<span class="upBtns">' +
          (max ? '' : goalButton(k) +
           '<button data-k="' + k + '"' + (!highLocked&&canAfford(upCost(k)) ? '' : ' disabled') + '>'+(highLocked?'需研究':k==='cannon'&&!l?'安装':'升级')+'</button>') +
          '</span></div>' +
        (stageText?'<div class="cardSub" style="color:#ffe5a0">外观：'+stageText+(max?'':' → 下一形态 '+nextText)+'</div>':'')+
        '<div class="cardSub">' + (max ? '已满级' : UP_INFO[k].desc(l)) + (highLocked?'<div class="techReason">'+highLocked+'</div>':'') + '</div>' +
        (max ? '' : '<div class="chips">' + materialChips(upCost(k)) + '</div>') +
        (k==='hull'?hullRepairRow():'')+
        (k==='cannon' && cannonHint ? '<div class="goalHint">新手教程 · '+cannonHint+'</div>' : '') +
        '</div>';
    }).join('') + '</div>';
  $('upPanel').innerHTML =
    '<button class="closeX" id="upClose">×</button>' +
    '<h3>⚓ 船只升级<span class="panelHint">U / Esc</span></h3>' +
    (mobileMode ? upCardsHtml + housingHtml + mileBar
      : mileBar + housingHtml + upCardsHtml) +
    relicHtml +
    (mobileMode ? '' : trophyHtml) +
    '<div class="tip dim">📅 第' + day + '天 · 道具栏 ' + itemCount() + '/' + itemSlots() + '</div>' +
    '<div class="btnRow"><button id="btnTechUp">方舟蓝图</button><button id="btnReset" style="border-color:#ff8f8f;color:#ff8f8f">重新开局</button></div>';
  $('upPanel').querySelectorAll('button[data-k]').forEach(b =>
    b.onclick = () => buy(b.dataset.k));
  $('upPanel').querySelectorAll('button[data-g]').forEach(b =>
    b.onclick = () => toggleGoal(b.dataset.g));
  $('upClose').onclick = () => toggleUpPanel();
  $('btnWoodRepair').onclick=()=>repairHull(true);
  $('btnTechUp').onclick=()=>toggleTechPanel();
  $('btnReset').onclick = () => {
    if(confirm('确定要重新开局吗？进度、资源和地图都会清空，并生成一张新地图。')){
      suppressSave = true;
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(MAP_SEED_KEY);
      location.reload();
    }
  };
}


function buy(k){
  if(!UP_INFO[k]||state.up[k] >= MAX_UP[k]) return;
  if(k==='cannon'&&tutorial.active&&tutorial.step<5&&!tutorialHasHouse()){banner('🏠 新手教程：先建造一间居民房屋再安装船炮');return}
  if(upgradeLock(k)){banner('⚙ '+upgradeLock(k));return}
  const c = upCost(k);
  if(!canAfford(c)) return;
  pay(c,k);
  state.up[k]++;
  dayUpgrades++;
  SFX.play('upgrade');
  buildBurst(boat.x, boat.y); // 合成动画
  if(k === 'hull'){ boat.hp=maxHp(); boat.leak=false; }
  save();
  if(k==='cannon' && tutorial.active && tutorial.step===5 && upOpen) toggleUpPanel();
  else renderUpPanel(true);
  updateHUD();
  checkWin();
}
function checkWin(){
  if(!state.won && Object.keys(MAX_UP).every(k => state.up[k] >= MAX_UP[k])){
    state.won = true;
    banner('🏆 传奇之舟！所有升级已满级！');
    save();
  }
}
let bannerLockUntil = 0, bannerHideTimer = 0, bannerFadeTimer = 0;
function hideBanner(){
  const b = $('banner');
  if(!b || b.style.display === 'none' || b.classList.contains('fading')) return;
  clearTimeout(bannerHideTimer);
  bannerHideTimer = 0;
  clearTimeout(bannerFadeTimer);
  b.classList.add('fading');
  bannerFadeTimer = setTimeout(() => {
    b.style.display = 'none';
    b.classList.remove('fading');
    bannerFadeTimer = 0;
  }, 260);
}
function banner(msg, priority){
  const now = performance.now();
  priority = priority || 1;
  if(priority < 3 && now < bannerLockUntil) return;
  if(priority >= 3) bannerLockUntil = now + 12000;
  const b = $('banner');
  if(!b) return;
  clearTimeout(bannerHideTimer);
  clearTimeout(bannerFadeTimer);
  b.classList.remove('fading');
  b.textContent = msg;
  b.style.display = 'block';
  bannerHideTimer = setTimeout(hideBanner, priority >= 3 ? 12000 : 5000);
}
function dismissBannerOnPointer(e){
  if(e && e.type === 'pointerdown' && typeof e.button === 'number' && e.button !== 0) return;
  hideBanner();
}
window.addEventListener('pointerdown', dismissBannerOnPointer, {passive: true, capture: true});
