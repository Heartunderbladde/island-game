// ================= UI =================
function resourceLabel(k){
  return '<span class="resName">'+portArt[k==='fiber'?'leaf':k]+RES_CN[k]+'</span>';
}
for(const box of $('hud').querySelectorAll('[data-resource]')){
  const k=box.dataset.resource;
  box.style.setProperty('--res-color',RES_COLOR[k]);
  box.insertAdjacentHTML('afterbegin',resourceLabel(k));
}
$('itFix').innerHTML='3 堵漏'+portArt.wrench+'<span></span>';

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
  med.textContent = '1 药包 ×' + state.items.medkit;
  keg.textContent = '2 炸药 ×' + state.items.keg;
  const repair=hullRepairQuote();
  fix.lastElementChild.textContent = state.items.fixkit || !repair.needed ? '×'+state.items.fixkit : repair.wood?' '+repair.wood+'木':' 缺木';
  med.className = 'chip item' + (state.items.medkit ? '' : ' zero');
  keg.className = 'chip item' + (state.items.keg ? '' : ' zero');
  fix.className = 'chip item' + (repair.canPatch ? '' : ' zero');
  fix.title = repair.label+' · 按 3 堵漏，优先消耗修理包。停靠后每秒用 1 木材恢复 2 耐久。';
  const hpEl = $('hullHp');
  hpEl.textContent = Math.ceil(boat.hp) + '/' + maxHp();
  hpEl.className = boat.hp < maxHp()*0.3 ? 'warn' : '';
  $('leakWarn').textContent = boat.leak ? (mobileMode ? ' ⚠漏水(菜单堵漏)' : ' ⚠漏水(按3堵漏)') : '';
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
  const intelReady = hasTech('telescope') || ships.length>0;
  const cargoLabel=ships.length?(hasTech('telescope')?'⛵ 货运/岛情':'⛵ 货运'):'';
  setTxt($('btnIntel'),cargoLabel||'🔭 情报');
  $('btnIntel').title=ships.length?'调度货船和查看航线':'望远镜岛屿情报：远程查看各岛状态';
  $('btnIntel').style.display = intelReady ? 'inline-block' : 'none';
  $('btnIntel').setAttribute('aria-pressed', intelOpen ? 'true' : 'false');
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
        showPrompt('已停靠 ' + state.docked.name + ' · 点「建筑」开面板 / 点「起航」出海');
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
      if(tutorial.active) showPrompt('已停靠 ' + state.docked.name + (panelClosed ? ' · B 建筑' : '') + ' · WASD 移动船长 · 左键/空格攻击 · E 集结回船');
      else fadePrompt();
    } else {
      showPrompt('已停靠 ' + state.docked.name + (panelClosed ? ' · 按 B 打开建筑' : '') + ' · 按 E 起航');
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

// 48 × 32 原像素，按卡片宽度整幅放大。所有坐标及色阶均为本地绘制。
function drawSectionArt(button){
  const kind=button.dataset.mmenu,art=document.createElement('canvas');
  art.width=48;art.height=32;art.setAttribute('aria-hidden','true');
  const g=art.getContext('2d');
  const ink='#071626',gold='#e8ac4e',light='#ffe5a0',ice='#edf6ff',blue='#5482a5',sea='#24496a';
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function line(x,y,n,step,c,w=1){for(let i=0;i<n;i++)box(x+i*step,y+i,w,1,c)}
  box(0,0,48,32,'#12304a');
  for(let i=0;i<12;i++)box((i*23+2)%46,3+(i*7)%24,2,1,sea);
  for(const [x,y] of [[6,8],[40,19],[37,5]]){
    box(x-1,y,3,1,blue);box(x,y-1,1,3,blue);box(x,y,1,1,ice);
  }
  box(6,29,36,2,ink);
  if(kind==='guard'||kind==='island'){
    const guard=kind==='guard';
    g.translate(guard?-4:0,0);
    box(12,21,24,9,ink);box(10,24,28,6,ink);box(12,24,24,5,blue);
    box(15,22,18,8,sea);box(19,21,10,9,ice);box(21,24,6,6,'#bf4839');
    box(16,20,16,3,'#ff7854');box(16,7,16,13,ink);
    box(14,11,20,6,'#7c4232');box(15,13,18,3,'#e6945e');
    box(17,10,14,9,'#dc8354');box(18,11,12,8,'#ffd196');box(19,19,10,2,'#f6af73');
    for(const x of [20,27]){box(x,13,2,3,ink);box(x,13,1,1,ice)}
    box(23,18,3,1,'#874737');box(18,16,2,1,'#ff966e');box(28,16,2,1,'#ff966e');
    if(guard){
      box(16,3,16,6,ink);box(14,5,20,4,ice);box(17,3,14,5,ice);
      box(16,8,16,4,sea);box(15,10,17,2,ink);box(22,6,4,4,gold);box(23,6,2,3,light);
      for(let i=0;i<17;i++){
        const r=i<8?9:Math.max(1,17-i);
        box(34-r,14+i,2*r,1,ink);
        if(i>0&&r>1)box(35-r,14+i,2*r-2,1,i<3?light:gold);
        if(i>2&&r>3){box(37-r,14+i,r-3,1,blue);box(34,14+i,r-3,1,sea)}
      }
      box(33,18,2,8,light);box(30,20,8,2,light);
    }else{
      box(16,5,16,5,'#e68424');box(18,3,12,6,'#ffc328');box(15,7,18,4,gold);
      box(17,6,14,4,'#ffcd32');box(22,2,4,8,'#ea8b16');box(23,2,2,7,'#ffdf4b');
      box(18,5,3,2,light);box(14,9,20,2,'#ffe356');box(15,11,18,1,'#b45524');
      for(const x of [15,29]){box(x,22,4,8,'#ed8a27');box(x,25,4,2,light)}
      box(35,18,3,12,'#a25c32');box(32,16,10,4,blue);box(32,15,9,2,ice);box(34,24,5,4,'#ffd196');
    }
  }else if(kind==='up'){
    for(let i=0;i<14;i++){
      box(25-i,2+i,2*i+2,1,'#23735b');
      box(25-i,2+i,2*i+1,1,'#91e879');
      box(25-i,2+i,2,1,'#dfffb2');
    }
    for(let i=0;i<17;i++){
      const shift=Math.floor(i*i*i/356),x=21-shift,w=11-Math.floor(i/4);
      box(x,13+i,w,1,'#23735b');box(x,13+i,w-2,1,'#55c963');box(x,13+i,2,1,'#beff87');
    }
    for(const y of [22,26])box(32,y,7,1,gold);
  }else if(kind==='gear'){
    // 枪管、木托和扳机，前景为反向斜跨的双刃剑。
    line(10,3,24,1,ink,6);line(11,3,18,1,ice,3);line(12,5,17,1,blue,2);
    line(10,6,22,1,'#914728',4);line(11,6,22,1,'#e49750',2);
    line(27,20,8,1,'#793b2a',7);line(29,20,7,1,'#cb7140',4);
    box(21,18,2,4,gold);box(22,21,4,2,gold);
    for(const i of [1,9,13,22])line(13+i,2+i,5,-1,gold,2);
    line(37,3,26,-1,ink,5);line(37,3,18,-1,'#85beda',5);
    line(37,3,18,-1,ice,2);line(36,5,16,-1,'#c8edff',1);
    line(17,22,7,-1,'#bc5541',3);line(15,16,10,1,gold,3);line(15,16,9,1,light);
    box(10,26,4,4,gold);box(10,26,2,2,light);
  }else if(kind==='tech'){
    box(11,5,26,22,ink);box(12,5,24,21,'#2977a0');
    for(let i=0;i<5;i++){box(13+i*5,6,1,19,'#4593b4');box(12,6+i*4,24,1,'#4593b4')}
    for(const x of [9,35]){box(x,3,5,25,gold);box(x+1,4,2,22,light);box(x,26,5,2,'#98522b')}
    line(21,11,5,-1,ice,2);line(23,10,6,1,ice,2);box(19,15,9,6,ice);box(21,15,5,5,sea);
    box(15,22,18,1,light);box(30,9,1,11,light);
  }else{
    box(11,5,26,24,ink);box(12,5,24,22,'#763626');box(13,24,23,3,light);
    box(12,3,24,21,'#b65d37');box(13,3,3,21,'#763626');box(17,5,17,17,gold);
    box(18,6,15,15,'#8a4431');box(20,23,3,7,'#ed5446');
    for(const y of [6,18])box(12,y,4,2,gold);
    box(24,8,3,3,light);box(25,10,1,9,light);box(22,12,7,1,light);
    line(20,15,4,1,light,2);line(29,15,4,-1,light,2);box(23,18,5,1,light);
  }
  button.prepend(art);
}
