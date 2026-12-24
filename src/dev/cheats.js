// ================= dev-only 测试外挂（?dev=1 开启，不进 UI、不存档） =================
// 用法：index.html?dev=1&god=1&speed=6&res=1&up=1&crew=20&day=6&cannon=1&aim=1
if(DEV_MODE){
  const qp = p => new URLSearchParams(location.search).get(p);
  if(qp('notutorial')){tutorial.active=false;tutorial.done=true;}
  if(qp('nostory')){story.seen=true;$('prologuePanel').style.display='none';document.body.classList.remove('prologue-open');}
  state._dev = {speed: +(qp('speed') || 1), god: qp('god') === '1', aim: qp('aim') === '1',
    infRes: qp('infres') === '1', infAmmo: qp('infammo') === '1', oneshot: qp('oneshot') === '1'};
  if(qp('res')) Object.keys(state.res).forEach(k => state.res[k] = +(qp('res') || 99999));
  if(qp('up')) Object.keys(MAX_UP).forEach(k => state.up[k] = MAX_UP[k]);
  if(qp('crew')) state.up.crew = +qp('crew');
  if(qp('day')) {day = +qp('day');ensureDayLog(day)}
  if(qp('cannon')) state.up.cannon = Math.max(state.up.cannon, MAX_UP.cannon);
  if(qp('angle') !== null) boat.angle = (+qp('angle') || 0)*Math.PI/180;
  if(qp('warp') !== null){
    const wi = Math.min(islands.length-1, Math.max(0, +qp('warp')));
    boat.x = islands[wi].x + islands[wi].R + 20;
    boat.y = islands[wi].y;
  }
  if(qp('warpbay') !== null){ // 直接传进月牙湾/潟湖中心（验证湾内通航）
    const wi = Math.min(islands.length-1, Math.max(0, +qp('warpbay')));
    const o = islands[wi];
    boat.x = o.x + (o.carve ? o.carve.dx*0.9 : 0);
    boat.y = o.y + (o.carve ? o.carve.dy*0.9 : 0);
  }
  if(qp('trophy')){ MONSTER_TYPES.forEach(m => state.trophies[m.id] = true);state.tech.researched.arkAnalysis=true;awakenFinalBoss(); }
  if(qp('bosswarp')){const o=islands.find(x=>x.boss);if(o){boat.x=o.x+o.R+20;boat.y=o.y}}
  if(qp('monster')){
    const id = qp('monster');
    const type = MONSTER_TYPES.concat(NORMAL_MONSTERS).find(t => t.id === id);
    if(id === 'roaming') spawnRoamingBoss(false); else spawnMonster(boat, type);
  }
  if(qp('wind')){
    const w = 'wind' + qp('wind').toUpperCase();
    if(WIND_TYPES.includes(w)){ weather = w; weatherT = 999; }
  }
  if(qp('trade')){
    const card = EVENTS.trader.make();
    ev.active = {id: 'trader', icon: EVENTS.trader.icon, name: EVENTS.trader.name, desc: card.desc,
      choices: card.choices, left: EVENTS.trader.timeLimit, timeLimit: EVENTS.trader.timeLimit,
      defaultChoice: card.defaultChoice};
    refreshEventPanel(true);
  }
  if(qp('sgear')){ for(let i=0;i<Math.max(1,+qp('sgear'));i++) addShipGear(rollShipGear(2)); }
  if(qp('relics'))state.relics={pack:2,boots:2,charm:3,chart:2,heart:2};
  if(qp('garrison')){ islands[0].garrison = Math.max(0, +qp('garrison')); }
  if(qp('showcase')){
    const o = islands[0], kinds = Object.keys(BUILDINGS), rr = Math.min(72, o.R*0.38);
    o.buildings = kinds.map((type,i) => {
      const a = i/kinds.length*Math.PI*2;
      let p = {x:o.x+Math.cos(a)*rr, y:o.y+Math.sin(a)*rr};
      if(!insideIsland(o,p.x,p.y)) p = sampleOn(o,28);
      return {type,level:1+i%4,t:0,pos:p};
    });
    o.smithy = o.armory = o.dock = true;
    o.smithyPos = sampleOn(o,28); o.armoryPos = sampleOn(o,28); o.garrison = 8;
  }
  if(qp('houseLevels')){
    const o=islands[0];o.buildings=[1,2,3,4].map((level,i)=>({type:'house',level,pos:buildingPlot(o),t:0}));
    if(qp('hullLevel'))state.up.hull=Math.max(1,Math.min(8,+qp('hullLevel')));
    if(qp('sailLevel'))state.up.sail=Math.max(1,Math.min(8,+qp('sailLevel')));
    o.garrison=2;syncGarrisonRoster();
  }
  if(qp('raidbuild')||qp('ruins')){
    const o=islands[0];
    if(o.buildings.length<3){
      o.buildings.length=0;
      for(const type of ['house','lumber','quarry'])o.buildings.push(ensureBuildingState({type,pos:buildingPlot(o)}));
    }
    o.garrison=0;syncGarrisonRoster();pirateT=99999;monsterT=99999;
    if(qp('ruins')){
      o.buildings.forEach((b,i)=>{ensureBuildingState(b);if(i<2){b.hp=0;b.ruined=true}else if(i===2)b.hp=Math.round(b.maxHp*.45)});
    }else{
      if(qp('raidfast'))for(const b of o.buildings)b.hp=Math.min(b.hp,4);
      const p={kind:PIRATE_KINDS[2],growth:0,raidIsland:o,raided:false,x:o.x+o.R,y:o.y};
      deployRaiders(p,o);
    }
  }
  if(qp('debug')){
    window.__dbg = [];
    const log = m => { window.__dbg.push((performance.now()/1000).toFixed(1) + ' ' + m); if(window.__dbg.length > 12) window.__dbg.shift(); };
    window.__dbgLog = log;
    setInterval(() => {
      const ps = pirates.map(p => p.kind.id + '@' + Math.hypot(boat.x-p.x, boat.y-p.y).toFixed(0) +
        (p.retreat ? 'R' : '') + (p.boarding ? 'B' : '') + (p.hook ? 'hook' : '') + 'hp' + p.hp).join(' ');
      document.title = 'hp' + boat.hp.toFixed(0) + ' teth' + (boatStatus.tether ? boatStatus.tether.t.toFixed(1) : '-') +
        ' board' + (boarding ? boarding.enemies.filter(e => e.hp > 0).length + 'v' + boarding.ours.filter(o => o.hp > 0).length : '-') +
        ' [' + ps + '] ' + window.__dbg.slice(-3).join(' | ');
    }, 500);
  }
  if(qp('pirate')){
    const pk = qp('pkind');
    for(let i = 0; i < Math.max(1, +qp('pirate')); i++){
      spawnPirate(boat);
      if(pk){ const k = PIRATE_KINDS.find(k => k.id === pk); if(k) pirates[pirates.length-1].kind = k; }
    }
  }
  if(qp('raid')){
    const k = PIRATE_KINDS.find(k => k.id === qp('raid')) || PIRATE_KINDS[1];
    spawnPirate(boat);
    const p = pirates[pirates.length-1];
    Object.assign(p,{kind:k,hp:k.hp,maxHp:k.hp,dmg:k.dmg,speed:k.speed,size:k.size,x:boat.x+90,y:boat.y,
      hookT:999,volleyT:999,fireT:999});
  }
  if(qp('board')){
    const k = PIRATE_KINDS.find(k => k.id === qp('board')) || PIRATE_KINDS[2];
    spawnPirate(boat);
    const p = pirates[pirates.length-1];
    Object.assign(p, {kind: k, hp: k.hp, maxHp: k.hp, dmg: k.dmg, speed: k.speed, size: k.size,
      x: boat.x+32, y: boat.y, event: qp('event') === '1'});
    startBoarding(p);
  }
  window.CHEAT = {
    res(n){ Object.keys(state.res).forEach(k => state.res[k] = n || 99999); },
    up(){ Object.keys(MAX_UP).forEach(k => state.up[k] = MAX_UP[k]); boat.hp = maxHp(); },
    crew(n){ state.up.crew = n; if(state.docked) syncMainCrewRoster(); },
    day(n){ day = n; }, god(v){ state._dev.god = v !== false; boat.hp = maxHp(); },
    speed(m){ state._dev.speed = m || 6; }, aim(v){ state._dev.aim = v !== false; },
    monster(k){ const t = MONSTER_TYPES.concat(NORMAL_MONSTERS).find(t => t.id === k); spawnMonster(boat, t); }, boss(){ state.tech.researched.arkAnalysis=true;awakenFinalBoss(); },
    pirate(k){ spawnPirate(boat); if(k){ const t = PIRATE_KINDS.find(t => t.id === k); if(t) pirates[pirates.length-1].kind = t; } },
    sgear(n){ for(let i=0;i<(n||3);i++) addShipGear(rollShipGear(2)); },
    trophy(){ MONSTER_TYPES.forEach(m => state.trophies[m.id] = true); },
    warp(x, y){ boat.x = x; boat.y = y; },
    infRes(v){ state._dev.infRes = v !== false; },
    infAmmo(v){ state._dev.infAmmo = v !== false; },
    oneshot(v){ state._dev.oneshot = v !== false; }
  };
  banner('⚙ dev 模式开启（按 ~ 呼出面板）');
  const devPanel = document.createElement('div');
  devPanel.id = 'devPanel';
  devPanel.style.cssText = 'position:absolute;top:40%;left:8px;z-index:40;background:rgba(7,22,38,.95);border:2px solid #ffd94a;border-radius:8px;padding:10px 12px;display:none;font-size:13px;line-height:1.8;color:#edf6ff;pointer-events:auto;';
  document.getElementById('stage').appendChild(devPanel);
  function renderDevPanel(){
    const d = state._dev;
    const rows = [
      ['infRes', '无限资源（锁满消耗不掉）', d.infRes],
      ['infAmmo', '无限连射（冷却0+自动开火）', d.infAmmo],
      ['oneshot', '一击必杀', d.oneshot],
      ['god', '无敌（不沉船）', d.god],
      ['aim', '自动瞄准', d.aim],
      ['speed', '移速 ×' + d.speed, d.speed > 1]
    ];
    devPanel.innerHTML = '<b style="color:#ffd94a">⚙ DEV 面板（普通玩家不可见）</b><br>' +
      rows.map(r => '<label style="cursor:pointer"><input type="checkbox" data-dev="' + r[0] + '" ' +
        (r[2] ? 'checked' : '') + '> ' + r[1] + '</label><br>').join('') +
      '<span style="color:#7f9db8;font-size:11px">存档独立键 island-boat-save-dev，不污染正式档 · ?cleardata=1 清档</span>';
    devPanel.querySelectorAll('input[data-dev]').forEach(inp => inp.onchange = () => {
      const k = inp.dataset.dev;
      if(k === 'god'){ state._dev.god = inp.checked; if(inp.checked) boat.hp = maxHp(); }
      else if(k === 'speed'){ state._dev.speed = inp.checked ? 6 : 1; }
      else state._dev[k] = inp.checked;
      renderDevPanel();
    });
  }
  addEventListener('keydown', e => {
    if(e.code === 'Backquote'){
      devPanel.style.display = devPanel.style.display === 'none' ? 'block' : 'none';
      if(devPanel.style.display === 'block') renderDevPanel();
    }
  });
}

