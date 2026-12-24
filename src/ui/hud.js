// ================= UI =================
function updateHUD(){
  $('rWood').textContent  = state.res.wood;
  $('rStone').textContent = state.res.stone;
  $('rFiber').textContent = state.res.fiber;
  $('rFood').textContent  = state.res.food;
  $('rWater').textContent = state.res.water;
  $('rFood').className  = hungry()  ? 'warn' : '';
  $('rWater').className = thirsty() ? 'warn' : '';
  $('hungerWarn').textContent = hungry() || thirsty() ? ' ⚠ 缺' + (hungry()?'食物':'') + (hungry()&&thirsty()?'和':'') + (thirsty()?'水':'') + '，采集变慢' : '';
  $('omenInfo').textContent = ev.omenId ? '🧭 ' + OMENS[ev.omenId].icon + OMENS[ev.omenId].name : '';
  $('weather').textContent = WEATHER_CN[weather] + windHudStatus() + ' · ' + (isNight() ? '🌙' : '☀') + '第' + day + '天' +
    (bossStormT > 0 ? ' ⛈风暴' + Math.ceil(bossStormT) + 's' : '') +
    (boatStatus.slowT > 0 ? ' 🌊减速' + Math.ceil(boatStatus.slowT) + 's' : '') +
    (boatStatus.rootT > 0 ? ' 🪝缠绕' + Math.ceil(boatStatus.rootT) + 's' : '') +
    (state.finalWon ? ' 🏆' : '');
  // 最近岛屿方向+距离指示
  const navEl = $('navInfo');
  if(state.docked){
    navEl.textContent = '';
  } else {
    let nb = null, nd = 1e18;
    for(const o of islands){
      const d = Math.hypot(o.x-boat.x, o.y-boat.y) - o.R;
      if(d < nd){ nd = d; nb = o; }
    }
    const a = Math.atan2(nb.y-boat.y, nb.x-boat.x);
    const dirs = ['→','↘','↓','↙','←','↖','↑','↗'];
    const di = ((Math.round(a/(Math.PI/4)) % 8) + 8) % 8;
    navEl.textContent = '🧭 ' + dirs[di] + ' ' + nb.name + ' 约' + Math.max(0, Math.round(nd/10)*10);
  }
  const med = $('itMed'), keg = $('itKeg'), fix = $('itFix');
  med.textContent = '💊×' + state.items.medkit;
  keg.textContent = '💣×' + state.items.keg;
  const repair=hullRepairQuote();
  fix.textContent = state.items.fixkit || !repair.needed ? '🔧×'+state.items.fixkit : repair.wood?'🔧 '+repair.wood+'木':'🔧 缺木';
  med.className = 'chip item' + (state.items.medkit ? '' : ' zero');
  keg.className = 'chip item' + (state.items.keg ? '' : ' zero');
  fix.className = 'chip item' + (repair.needed && (state.items.fixkit || repair.wood) ? '' : ' zero');
  fix.title = '按 3 修船并堵漏，优先消耗修理包，没有时用木材。按 U 可直接选木材修船。';
  const hpEl = $('hullHp');
  hpEl.textContent = Math.ceil(boat.hp) + '/' + maxHp();
  hpEl.className = boat.hp < maxHp()*0.3 ? 'warn' : '';
  $('leakWarn').textContent = boat.leak ? (mobileMode ? ' ⚠漏水(点修)' : ' ⚠漏水(按3)') : '';
  $('leakWarn').className = boat.leak ? 'warn' : '';
  const leakOverlayEl = $('leakOverlay');
  if(leakOverlayEl) leakOverlayEl.classList.toggle('on', !!boat.leak && !over);
  let crewTxt = crewCount() + '/' + housingCap() + ' · 船' + activeCrew();
  if(totalGarrison()) crewTxt += ' · 驻守' + totalGarrison();
  if(ships.length) crewTxt += ' · 货船' + ships.length;
  $('crewN').textContent = crewTxt;
  const ps=populationStatus(),pg=$('popGrowth');
  const upkeep=`每人每50秒吃1食物、每36秒喝1水（全部${crewCount()}人口核算）`;
  $('crewN').title=upkeep;
  pg.textContent=ps.reason==='增长中'?'新居民 '+Math.floor(state.housing.growthT)+'/'+GROWTH_PERIOD+'s':ps.reason;
  pg.className='chip'+(ps.reason==='增长中'?' ok':' bad');
  pg.title=`下次出生：食物${ps.cost.food} + 水${ps.cost.water}，每增加1人两项各+1；`+upkeep;
  $('btnTorch').textContent = '🌙出工:' + (state.torchMode ? '开' : '关');
  const islandOpen = !!state.docked && $('dockPanel').style.display === 'block';
  $('btnIsland').style.display = state.docked ? 'inline-block' : 'none';
  const intelReady = hasTech('telescope');
  $('btnIntel').style.display = intelReady ? 'inline-block' : 'none';
  $('btnIntel').setAttribute('aria-pressed', intelOpen ? 'true' : 'false');
  if($('mIntelMenu')) $('mIntelMenu').style.display = intelReady ? 'block' : 'none';
  $('btnIsland').setAttribute('aria-expanded', islandOpen ? 'true' : 'false');
  $('btnIsland').title = (islandOpen ? '关闭' : '打开') + '岛屿面板 (Tab)';
}
let promptHideTimer = 0;
function showPrompt(text){
  const p = $('prompt');
  clearTimeout(promptHideTimer);
  p.classList.remove('fading');
  p.textContent = text;
  p.style.display = 'block';
}
function fadePrompt(){
  const p = $('prompt');
  if(p.style.display === 'none' || p.classList.contains('fading')) return;
  clearTimeout(promptHideTimer);
  p.classList.add('fading');
  promptHideTimer = setTimeout(() => {
    p.style.display = 'none';
    p.classList.remove('fading');
  }, 400);
}
function hidePromptNow(){
  const p = $('prompt');
  clearTimeout(promptHideTimer);
  p.classList.remove('fading');
  p.style.display = 'none';
}
function updatePrompt(){
  if(rally.active){
    showPrompt('集结登船 ' + rally.boarded + '/' + Math.max(rally.boarded, rally.total) + ' · 船员小跑回船后自动起航');
    return;
  }
  if(mobileMode){
    if(state.docked){
      const panelClosed = $('dockPanel').style.display !== 'block';
      if(!panelClosed){ hidePromptNow(); return; }
      if(captainControllable()){
        if(tutorial.active) showPrompt('已停靠 ' + state.docked.name + ' · 摇杆控船长/点屏幕攻击 · 点「起航」集结回船');
        else fadePrompt();
      } else {
        showPrompt('已停靠 ' + state.docked.name + ' · 点「岛屿」开面板 / 点「起航」出海');
      }
    } else if(nearIsl){
      showPrompt('已靠近 ' + nearIsl.name + ' · 点右侧「停靠」泊船');
    } else hidePromptNow();
    return;
  }
  if(state.docked){
    const panelClosed = $('dockPanel').style.display !== 'block';
    if(captainControllable()){
      // 教程结束后不再常驻显示登岛操作提示，让出画面。
      if(tutorial.active) showPrompt('已停靠 ' + state.docked.name + (panelClosed ? ' · Tab 面板' : '') + ' · WASD 移动船长 · 左键/空格攻击 · E 集结回船');
      else fadePrompt();
    } else {
      showPrompt('已停靠 ' + state.docked.name + (panelClosed ? ' · 按 Tab 打开岛屿面板' : '') + ' · 按 E 起航');
    }
  } else if(nearIsl){
    showPrompt('按 E 停靠 ' + nearIsl.name);
  } else {
    hidePromptNow();
  }
}
const MARK = {normal: '·', top: '★', ban: '✕'};
function workshopHtml(o){
  let h = '<div class="secTitle">⚒ 工坊</div>';
  const station = (kind, label, desc, types) => {
    if(!o[kind]){
      const cost = kind === 'smithy' ? SMITHY_COST : ARMORY_COST;
      const need = kind === 'smithy' ? 30 : 40;
      const locked = crewCount() < need;
      if(locked){h+='<div class="blueprintCard unknown">🔒 人口 '+need+' 解锁</div>';return}
      h += '<div class="card' + (locked ? ' locked' : '') + '">' +
        '<div class="cardHead"><span class="cardTitle">' + label + '</span>' +
        (locked ? '<span class="tag lock">🔒 需 ' + need + ' 人口</span>' : '<span class="tag ok">可建造</span>') +
        '<span class="cardActions">'+goalButton('build:'+kind)+'<button data-ws="' + kind + '" ' + (locked || !canAfford(cost) ? 'disabled' : '') + '>建造</button></span></div>' +
        '<div class="cardSub">' + desc + '</div>' +
        '<div class="chips">' + popChip(need) + ' ' + reqChips(cost) + '</div></div>';
      return;
    }
    h += '<div class="card">' +
      '<div class="cardHead"><span class="cardTitle">' + label + '</span>' +
      '<span class="cardActions"><span class="tag ok">已建成</span>' +
      '<button class="btnMini" data-ws-dem="' + kind + '" title="拆除只返还基础造价的一半">拆除</button></span></div>' +
      '<div class="cardSub">' + desc + '</div>';
    for(const type of types){
      const def = GEAR_TYPES[type];
      h += '<div class="cardSub" style="color:var(--ui-gold);margin-top:6px">' + def.icon + ' ' + def.name + '</div>';
      for(let q=0;q<3;q++){
        const cost = forgeCost(type, q), ok = forgeReqOk(q) && canAfford(cost);
        h += '<div class="forgeRow"><button data-forge="' + type + ':' + q + '" ' +
          (ok ? '' : 'disabled') + '>' + FORGE_QUALITY[q].name + '</button>' +
          '<span class="chips" style="flex:1">' + reqChips(cost) + '</span>' +
          (forgeReqOk(q) ? '' : '<span class="tag lock">' + FORGE_QUALITY[q].req + '</span>') + '</div>';
      }
    }
    h += '</div>';
  };
  station('smithy', '⚒ 铁匠铺', '打造长剑与护甲，产物稀有度随机', ['sword', 'armor']);
  station('armory', '🗡 武器铺', '铸造高伤害火枪，产物稀有度随机', ['musket']);
  h += '<div class="btnRow"><button id="btnGearDock">装备与船员配装 (G)</button><button id="btnTechDock">方舟蓝图与研究 (T)</button></div>';
  return h;
}
function shipDockHtml(o){
  if(!o.dock&&crewCount()<35)return '<div class="blueprintCard unknown">🔒 人口 35 解锁</div>';
  let h = '<div class="secTitle">⚓ 船坞 / 货船</div>';
  if(!o.dock){
    const locked = crewCount() < 35;
    if(locked)return h+'<div class="blueprintCard unknown">🔒 人口 35 解锁</div>';
    h += '<div class="card' + (locked ? ' locked' : '') + '">' +
      '<div class="cardHead"><span class="cardTitle">船坞</span>' +
      (locked ? '<span class="tag lock">🔒 需 35 人口</span>' : '<span class="tag ok">可建造</span>') +
      '<span class="cardActions">'+goalButton('build:dock')+'<button id="btnDock" ' + (locked || !canAfford(DOCK_COST) ? 'disabled' : '') + '>建船坞</button></span></div>' +
      '<div class="cardSub">解锁货船航线，岛间互通物资</div>' +
      '<div class="chips">' + popChip(35) + ' ' + reqChips(DOCK_COST) + '</div></div>';
    return h;
  }
  h += '<div class="tip" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
    '<span>船坞已建成 · 货船 ' + ships.length + '/' + totalDocks() + '</span>' +
    (ships.length
      ? '<span class="dim" style="font-size:.85em">先处理所有货船才能拆船坞</span>'
      : '<button class="btnMini" data-dock-dem="1" title="只返还船坞基础造价的一半">拆除船坞</button>') +
    '</div>';
  if(ships.length < totalDocks()){
    const canShip = canAfford(SHIP_COST) && activeCrew() >= 2;
    h += '<div class="card"><div class="cardHead"><span class="cardTitle">造货船</span>' +
      '<button id="btnShip" ' + (canShip ? '' : 'disabled') + '>建造</button></div>' +
      '<div class="cardSub">造价含一门船炮与 1 名船员；货船自主开炮、耗木修漏水；被击沉则船员与货物全失</div>' +
      '<div class="chips">' + reqChips(SHIP_COST) +
      '<span class="chip ' + (activeCrew() >= 2 ? 'ok' : 'bad') + '">空闲船员 <b class="num">' + activeCrew() + '</b> / <b class="num">2</b></span></div></div>';
  }
  ships.forEach((s, i) => {
    const shipState = '❤' + Math.ceil(s.hp || 0) + '/' + (s.maxHp || 0) +
      (s.leak ? ' ⚠漏水' : '') + (s.crew ? ' 👤×' + s.crew : '');
    if(s.state === 'idle' && s.a === o){
      h += '<div class="card"><div class="cardHead"><span class="cardTitle">' + s.name + '</span>' +
        '<span class="cardActions"><span class="tag ok">在港</span>' +
        '<button class="btnMini" data-scrap="' + i + '" title="拆解只返还造船基础造价的一半；船员会回到空闲">拆船</button>' +
        '</span></div>' +
        '<div class="cardSub">' + shipState + '</div>' +
        '<div class="forgeRow"><span class="dim">航线</span>' +
        '<select data-shipdest="' + i + '">' + islands.map((d, di) =>
          di === islands.indexOf(o) ? '' : '<option value="' + di + '">' + d.name + '</option>').join('') +
        '</select>' +
        '<select data-shipr1="' + i + '">' + Object.keys(RES_CN).map(k => '<option value="' + k + '">' + RES_CN[k] + '</option>').join('') + '</select><span>⇄</span>' +
        '<select data-shipr2="' + i + '"><option value="none">空</option>' + Object.keys(RES_CN).map(k => '<option value="' + k + '">' + RES_CN[k] + '</option>').join('') + '</select>' +
        '<button data-route="' + i + '">开航</button></div></div>';
    } else if(s.b){
      const cargoTxt = Object.keys(s.cargo).filter(k => s.cargo[k] > 0)
        .map(k => RES_CN[k] + s.cargo[k]).join(' ') || '空载';
      h += '<div class="card"><div class="cardHead"><span class="cardTitle">' + s.name + '</span>' +
        '<span class="tag ok">运输中</span>' +
        (state.docked === s.a || state.docked === s.b ? '<button data-rmship="' + i + '">撤航</button>' : '') + '</div>' +
        '<div class="cardSub">' + s.a.name + ' ⇄ ' + s.b.name + ' · ' + cargoTxt + ' · ' + shipState + '</div></div>';
    }
  });
  return h;
}
let dockSig = '';
