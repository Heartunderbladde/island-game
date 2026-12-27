// ================= UI =================
function resourceLabel(k){
  return '<span class="resName">'+portArt[k==='fiber'?'leaf':k]+RES_CN[k]+'</span>';
}
for(const box of $('hud').querySelectorAll('[data-resource]')){
  const k=box.dataset.resource;
  box.style.setProperty('--res-color',RES_COLOR[k]);
  box.insertAdjacentHTML('afterbegin',resourceLabel(k));
}
$('itFix').innerHTML=portArt.wrench+'<span></span>';

function materialChips(cost){
  return reqChips(cost).replace('纤维',portArt.leaf+'纤维');
}

function updateHUD(){
  const rest=$('captainRest');
  rest.hidden=captainRestLeft===null || rally.active;
  if(!rest.hidden){
    const fraction=1-captainRestLeft/CAPTAIN_REST_SECONDS;
    const hp=crewMaxHp({idx:0});
    setTxt($('captainRestText'),'船长 '+Math.floor(fraction*hp)+'/'+hp+' · '+
      (captainReadyToLand()?(mobileMode?'点「下船」':'按 E 下船'):'船内休整 '+Math.ceil(captainRestLeft)+' 秒'));
    rest.querySelector('i').style.width=fraction*100+'%';
  }
  $('rWood').textContent  = state.res.wood;
  $('rStone').textContent = state.res.stone;
  $('rFiber').textContent = state.res.fiber;
  $('rFood').textContent  = state.res.food;
  $('rWater').textContent = state.res.water;
  $('rFood').className  = hungry()  ? 'warn' : '';
  $('rWater').className = thirsty() ? 'warn' : '';
  $('hungerWarn').textContent = hungry() || thirsty() ? ' ⚠ 缺' + (hungry()?'食物':'') + (hungry()&&thirsty()?'和':'') + (thirsty()?'水':'') + '，采集变慢' : '';
  $('omenInfo').textContent = ev.omenId ? '🧭 ' + OMENS[ev.omenId].icon + OMENS[ev.omenId].name : '';
  const cloudy=overcastWeather();
  const phase=cloudy?(isNight()?'夜间 ':'白昼 '):(isNight()?'🌙':'☀');
  const forecast=weather==='sunny'?(cloudy?'阴天':'晴朗'):WEATHER_CN[weather];
  $('weather').textContent = forecast + windHudStatus() + ' · ' + phase + '第' + day + '天' +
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
  fix.lastElementChild.textContent = state.items.fixkit || !repair.needed ? '×'+state.items.fixkit : repair.wood?' '+repair.wood+'木':' 缺木';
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
  setTxt($('crewTotal'),crewCount() + '/' + housingCap());
  let crewTxt = '　船上 ' + activeCrew();
  if(totalGarrison()) crewTxt += ' · 驻守' + totalGarrison();
  if(ships.length) crewTxt += ' · 货船' + ships.length;
  setTxt($('crewDetail'),crewTxt);
  const ps=populationStatus(),pg=$('popGrowth');
  const upkeep=`每人每50秒吃1食物、每36秒喝1水（全部${crewCount()}人口核算）`;
  $('crewN').title=upkeep;
  pg.textContent=ps.reason==='增长中'?'新居民 '+Math.floor(state.housing.growthT)+'/'+GROWTH_PERIOD+'s':ps.reason;
  pg.className='chip'+(ps.reason==='增长中'?' ok':' bad');
  pg.title=`下次出生：食物${ps.cost.food} + 水${ps.cost.water}，每增加1人两项各+1；`+upkeep;
  $('btnTorch').textContent = '夜间出工 · ' + (state.torchMode ? '开' : '关');
  const islandOpen = !!state.docked && $('dockPanel').style.display === 'block';
  $('btnIsland').style.display = state.docked ? 'inline-block' : 'none';
  const intelReady = hasTech('telescope') || ships.length>0;
  const cargoLabel=ships.length?(hasTech('telescope')?'⛵ 货运/岛情':'⛵ 货运'):'';
  setTxt($('btnIntel'),cargoLabel||'🔭 情报');
  setTxt($('mIntelMenu'),cargoLabel||'🔭 岛情');
  $('btnIntel').title=ships.length?'调度货船和查看航线':'望远镜岛屿情报：远程查看各岛状态';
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
  if(captainReadyToLand()){hidePromptNow();return}
  if(rally.active){
    showPrompt('集结登船 ' + rally.boarded + '/' + Math.max(rally.boarded, rally.total) + ' · 船员小跑回船后自动起航');
    return;
  }
  if(mobileMode){
    if(state.docked){
      const panelClosed = $('dockPanel').style.display !== 'block';
      if(!panelClosed){ hidePromptNow(); return; }
      if(captainControllable()){
        if(tutorial.active) showPrompt('已停靠 ' + state.docked.name + ' · 摇杆控船长/点屏幕攻击 · 点漂浮箱抛套索 · 点「起航」集结回船');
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
function workshopCard(o,kind){
  const smith=kind==='smithy',need=smith?30:40;
  if(!o[kind]&&crewCount()<need)return null;
  const desc=smith?'打造长剑与护甲，产物稀有度随机':'铸造高伤害火枪，产物稀有度随机';
  const card={key:'workshop:'+kind,name:smith?'铁匠铺':'武器铺',art:buildingThumbnail(kind)};
  if(!o[kind]){
    const cost=smith?SMITHY_COST:ARMORY_COST,ready=canAfford(cost);
    return {...card,status:ready?'可建造':'缺材料',tone:ready?'ok':'lock',cost,costLabel:'建造消耗',
      actions:goalButton('build:'+kind)+'<button data-ws="'+kind+'" '+(ready?'':'disabled')+'>建造</button>',
      details:()=>'<p>'+desc+'</p>'+popChip(need)+(ready?'':'<p class="infoBad">建造材料不足</p>')};
  }
  let extra='<div class="forgeOptions">';
  const recipes=[];
  for(const type of smith?['sword','armor']:['musket']){
    const def=GEAR_TYPES[type];
    extra+='<h4>'+def.icon+' '+def.name+'</h4>';
    recipes.push(()=>'<h4>'+def.name+'</h4>');
    FORGE_QUALITY.forEach(({name,req},q)=>{
      const cost=forgeCost(type,q),unlocked=forgeReqOk(q),short=!canAfford(cost);
      const reason=[unlocked?'':'需'+req,short?'材料不足':''].filter(Boolean).join(' · ');
      const title=def.name+' · '+name+(reason?' · '+reason:'');
      extra+='<div class="forgeRow"><button data-forge="'+type+':'+q+'" aria-label="'+title+'" title="'+title+'" '+(reason?'disabled':'')+'>'+
        name+'</button><div class="chips">'+compactCosts(cost)+'</div>'+(unlocked?'':'<span class="tag lock">未解锁</span>')+'</div>';
      recipes.push(()=>'<p>'+name+(q?' · '+req+(unlocked?'（已解锁）':'（未解锁）'):'')+(short?' · 材料不足':'')+'</p><div class="chips">'+materialChips(cost)+'</div>');
    });
  }
  return {...card,status:'已建成',actions:moveBuildingButton(kind)+
    '<button class="btnMini" data-ws-dem="'+kind+'" aria-label="拆除'+card.name+'" title="拆除只返还基础造价的一半">拆除</button>',
    extra:extra+'</div>',details:()=>'<p>'+desc+'</p><p>拆除只返还基础造价的一半</p><p>锻造耗材 · 库存 / 需要</p>'+recipes.map(render=>render()).join('')};
}
function workshopHtml(o){
  let h='<div class="secTitle">工坊</div>';
  for(const kind of ['smithy','armory']){
    const card=workshopCard(o,kind);
    h+=card?compactCard(card):'<div class="blueprintCard unknown">🔒 人口 '+(kind==='smithy'?30:40)+' 解锁</div>';
  }
  h += '<div class="btnRow"><button id="btnGearDock">装备与船员配装 (G)</button><button id="btnTechDock">方舟蓝图与研究 (T)</button></div>';
  return h;
}
function shipDockHtml(o){
  if(!o.dock&&crewCount()<35)return '<div class="blueprintCard unknown">🔒 人口 35 解锁</div>';
  let h = '<div class="secTitle">船坞 / 货船</div>';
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
  return h+cargoPanelHtml(o);
}
let dockSig = '';
