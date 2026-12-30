// 起航时会清空 crew。保留实际缺血和休整进度，船长和战伤计时仍各走原流程。
function naturalRestSnapshot(c){
  if(!c || c.isCaptain || c.hp>=crewMaxHp(c))return;
  if(c.rallyRest)return {...c.rallyRest,hp:c.hp};
  if(c.st==='down')return {hp:c.hp,st:'injured',t:15};
  if(!c.battleWound && !c.caveRest && (c.st==='injured' || c.st==='rest' || (c.st==='wait' && c.campSeat)))
    return {hp:c.hp,t:c.t,st:c.st};
  return {hp:c.hp,st:'rest',t:2};
}
function savedCrewRest(){
  if(!state.docked)return state.pendingRest;
  const rest={};
  for(const c of crew){
    const entry=naturalRestSnapshot(c);
    if(entry)rest[c.idx]=entry;
  }
  return rest;
}
function restoreNaturalRest(c,r){
  if(!r || !['rest','wait','injured'].includes(r.st) || !Number.isFinite(r.hp) || !Number.isFinite(r.t))return false;
  c.hp=Math.max(0,Math.min(crewMaxHp(c),r.hp));
  c.st=r.st;c.t=Math.max(0,r.t);c.delay=0;
  return true;
}
function save(){
  if(suppressSave) return;
  try{
    hasSeaCoordinates();
    markSeaTrail(boat);
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      profiles:saveProfiles(),
      mapVersion:savedMap.version,
      auroraCrystal:state.auroraCrystal,
      seaTrail:btoa(String.fromCharCode(...seaTrail)),
      res: state.res, up: state.up, items: state.items, gear: state.gear,
      healFoodRemainder: state.healFoodRemainder || undefined,
      crewRest: savedCrewRest(),
      battleWounds: Object.keys(state.battleWounds).length?state.battleWounds:undefined,
      captainRestLeft: captainRestLeft || undefined,
      equip: state.equip, gearSeq: gearSeq, relics: state.relics, seal: state.seal, sealVisit:savedSealVisit(),
      shipGear: state.shipGear, shipEquip: state.shipEquip,
      trophies: state.trophies, pos: [boat.x, boat.y], hp: boat.hp, leak: boat.leak,
      day: day, dayTime: dayTime, dayGained, stats: state.stats,
      isl: islands.map(i => ({known:!!i.known, sites: i.buildSites, res: i.res, garrison: i.garrison, stock: i.stock, caveCd: i.caveCd, caveExplored: !!i.caveExplored,
        garrisonRest: i.garrison ? i.garrisonCrew?.map(naturalRestSnapshot) : undefined,
        healFoodRemainder: i.healFoodRemainder || undefined,
        garrisonPosts: i.garrison ? i.garrisonCrew?.map(g =>
          g.assignment==='patrol' ? 'patrol' : g.assignment ? i.buildings.indexOf(g.assignment) : null) : undefined,
        dock: i.dock, dockPos: i.dockPos, smithy: !!i.smithy, smithyPos: i.smithyPos,
        armory: !!i.armory, armoryPos: i.armoryPos,
        bossFinal: !!(i.boss && i.boss.isFinal),
        buildings: i.buildings.map(b => ({type: b.type, level: b.level || 1, pos: b.pos,
          hp: b.hp, maxHp: b.maxHp, ruined: !!b.ruined,
          t: BUILDINGS[b.type]?.item ? b.t : undefined})),
        campLoot: i.pirateBase ? i.treasure.map(q=>q.loot) : undefined,
        campChestDone: !!i.campChestDone,
        capturedForge: i.capturedForge ? true : undefined,
        campB: i.pirateBase && i.campBuildings ? campStructures(i).map(b => [Math.round(b.hp), b.ruined ? 1 : 0, b.stock || 0, +(b.prodT || 0).toFixed(2)]) : null,
        campDefense: i.pirateBase ? {rank:i.campRank, engaged:!!i.campEngaged,
          towers:Object.fromEntries(i.fort.placements.filter(p=>p.id==='watchtower_beacon').map(p=>
            [p.role,Math.max(0,i.beasts.find(g=>g.tower===p.role)?.hp||0)]))} : undefined,
        campG: i.pirateBase ? i.beasts.filter(b => b.isCampPirate && !b.tower && b.hp > 0).map(b => Math.ceil(b.hp)) : null})),
      ships: ships.map(s => ({a: islands.indexOf(s.a), b: s.b ? islands.indexOf(s.b) : -1,
        home:islands.indexOf(s.home||s.a), captain:!!s.captain, waitT:s.waitT||0,
        res1: s.res1, res2: s.res2, x: s.x, y: s.y, cargo: s.cargo, leg: s.leg,
        state: s.state, name: s.name, crew: s.crew, hp: s.hp, maxHp: s.maxHp, leak: !!s.leak})),
      prio: prio, goal: goal, won: state.won, ev: {...ev,active:null}, finalWon: state.finalWon,
      tutorial: {version: 5, step: tutorial.step, done: tutorial.done, skipped: tutorial.skipped,
        target: tutorial.target, gathered: tutorial.gathered}, storySeen: story.seen,
      sectionGuides: state.sectionGuides,
      caveGuideSeen: state.caveGuideSeen,
      announcements: trimAnnouncements(),
      garrisonGuide: state.garrisonGuide,
      nextIslandGuide: state.nextIslandGuide,
      labGuide: {dismissedStep: labGuideDismissedStep, unlocked: state.labGuide.unlocked, active: state.labGuide.active, done: state.labGuide.done,
        skipped: state.labGuide.skipped, step: state.labGuide.step, houseUpgraded: state.labGuide.houseUpgraded},
      housing: {legacy: state.housing.legacy, growthT: state.housing.growthT},
      tech: {researched: state.tech.researched, active: state.tech.active, progress: state.tech.progress}, roles: state.roles, journal: state.journal, questsDone: state.questsDone,
      captainName: state.captainName, captainNamePrompted: state.captainNamePrompted
    }));
  }catch(e){}
}
function load(){
  resetPenguinSail();
  try{
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if(!d){restoreSeaTrail();return}
    if(d.tutorial){
      tutorial.done = !!d.tutorial.done;
      tutorial.skipped = !!d.tutorial.skipped;
      tutorial.active = !tutorial.done && !tutorial.skipped;
      const version = Number.isFinite(d.tutorial.version) ? d.tutorial.version : 1;
      let step = Math.max(0,Math.floor(d.tutorial.step || 0));
      if(version < 2 && tutorial.active && step >= 2) step++;
      if(version < 3) step = [0,1,4,5,5,6][Math.min(5,step)];
      // v3 先木、石再建房。保留已经过关的采集项，建房后跳过它们。
      for(const k of ['wood','stone']){
        const n = d.tutorial.gathered?.[k];
        tutorial.gathered[k] = version >= 4
          ? (Number.isFinite(n) ? Math.max(0,Math.min(TUTORIAL_GATHER,Math.floor(n))) : 0)
          : (step > (k==='wood'?2:3) ? TUTORIAL_GATHER : 0);
      }
      if(version < 4 && step >= 2 && step <= 4) step = 2;
      tutorial.step = Math.max(0,Math.min(version>=5?7:6,step));
      tutorial.target = d.tutorial.target && Number.isFinite(d.tutorial.target.x) && Number.isFinite(d.tutorial.target.y)
        ? {x:d.tutorial.target.x,y:d.tutorial.target.y} : null;
    } else {
      tutorial.active = false; tutorial.done = true; // 老存档没有教程字段时默认跳过
    }
    story.seen = typeof d.storySeen === 'boolean' ? d.storySeen : true;
    Object.keys(state.res).forEach(k => { if(typeof d.res[k] === 'number') state.res[k] = Math.max(0, d.res[k]); });
    Object.keys(state.up).forEach(k => { if(typeof d.up[k] === 'number') state.up[k] = d.up[k]; });
    state.up.cannon=Math.min(12,Math.max(0,Math.floor(state.up.cannon)));
    state.up.crew=Math.max(1,Math.min(100,Math.floor(state.up.crew)));
    hideGarrisonGuide();
    const guide=d.garrisonGuide;
    state.garrisonGuide={
      started:!!guide?.started, productionSeen:!!guide?.productionSeen, skipped:!!guide?.skipped,
      done:guide ? !!(guide.done || guide.skipped) : state.up.crew>=BUILDINGS.ranch.unlock
    };
    state.housing.legacy=d.housing&&Number.isFinite(d.housing.legacy)?Math.max(0,d.housing.legacy):Math.max(0,state.up.crew-2);
    state.housing.growthT=d.housing&&Number.isFinite(d.housing.growthT)?Math.max(0,Math.min(30,d.housing.growthT)):0;
    if(d.tech){state.tech.researched=d.tech.researched&&typeof d.tech.researched==='object'?d.tech.researched:{};
      state.tech.active=typeof d.tech.active==='string'?d.tech.active:null;state.tech.progress=Number.isFinite(d.tech.progress)?Math.max(0,d.tech.progress):0}
    if(d.labGuide&&typeof d.labGuide==='object'){
      const g=d.labGuide;
      state.labGuide={unlocked:!!g.unlocked,active:!!g.active,done:!!g.done,skipped:!!g.skipped,
        step:Math.max(0,Math.min(2,Math.floor(Number(g.step)||0))),houseUpgraded:!!g.houseUpgraded};
      labGuideDismissedStep=Number.isInteger(g.dismissedStep)?g.dismissedStep:-1;
      if(state.labGuide.done)state.labGuide.active=false;
    }
    if(d.roles&&typeof d.roles==='object')state.roles=d.roles;
    state.captainName = sanitizeCaptainName(d.captainName || '');
    state.captainNamePrompted = !!d.captainNamePrompted || !!state.captainName;
    state.questsDone = Number.isInteger(d.questsDone) ? Math.min(9,Math.max(0,d.questsDone)) : 0;
    state.journal.seaCoordinates=!!d.journal?.seaCoordinates || crewCount()>=30;
    state.journal.iceVisited=d.journal?.iceVisited===true;
    if(d.journal&&Array.isArray(d.journal.entries)){
      const seen=new Set();state.journal.entries=d.journal.entries.filter(e=>e&&typeof e.key==='string'&&!seen.has(e.key)&&seen.add(e.key)).map(e=>({key:e.key,day:Number(e.day)||1,seq:Number(e.seq)||1,type:String(e.type||'day'),title:String(e.title||''),text:String(e.text||'')})).slice(-JOURNAL_LIMIT);
      state.journal.seq=Math.max(Number(d.journal.seq)||1,...state.journal.entries.map(e=>e.seq+1),1);
    }
    if(d.items) Object.keys(state.items).forEach(k => { if(typeof d.items[k] === 'number') state.items[k] = d.items[k]; });
    if(d.relics) state.relics = d.relics;
    if(state.relics.penguin)state.relics.penguin=1;
    state.auroraCrystal=d.auroraCrystal===true&&!state.relics.penguin;
    state.seal=sealProgress(d.seal,state.relics);
    if(d.trophies) state.trophies = d.trophies;
    if(Array.isArray(d.gear)) state.gear = d.gear;
    if(d.equip && typeof d.equip === 'object') state.equip = d.equip;
    if(Array.isArray(d.shipGear)) state.shipGear = d.shipGear;
    if(d.shipEquip && typeof d.shipEquip === 'object'){
      // 校验槽位引用还在装备库里
      Object.keys(d.shipEquip).forEach(k => {
        const id = d.shipEquip[k];
        if(state.shipGear.some(g => g.id === id && g.slot === k)) state.shipEquip[k] = id;
      });
    }
    if(typeof d.gearSeq === 'number') gearSeq = d.gearSeq;
    boat.x = d.pos[0]; boat.y = d.pos[1];
    if(typeof d.hp === 'number') boat.hp = Math.min(d.hp,maxHp());
    boat.leak = !!d.leak;
    state.healFoodRemainder=Number.isFinite(d.healFoodRemainder) && d.healFoodRemainder>=0 &&
      d.healFoodRemainder<1 ? d.healFoodRemainder:0;
    captainRestLeft=Number.isFinite(d.captainRestLeft)&&d.captainRestLeft>0
      ? Math.min(CAPTAIN_REST_SECONDS,d.captainRestLeft) : null;
    if(d.isl)
      d.isl.slice(0, islands.length).forEach((r,i) => {
        const o=islands[i];
        // 旧档的天然资源点、洞口和海盗建筑本身不代表曾到访。
        o.known=o===startingIsland || !!r.known || (r.known===undefined && !!(
          r.garrison || r.dock || r.smithy || r.armory || r.buildings?.length || r.caveExplored ||
          r.caveCd>0 || r.campChestDone || r.capturedForge || r.campDefense?.engaged ||
          (o.guardian && state.trophies[o.guardian.id]) || Object.values(r.stock||{}).some(n=>n>0)));
        islands[i].sitesReady = false;
        if(Array.isArray(r.sites) && r.sites.length) islands[i].buildSites = r.sites.map(s => ({type: s.type, x: Number(s.x), y: Number(s.y)}));
        if(r.res) islands[i].res = r.res;
        if(typeof r.garrison === 'number') islands[i].garrison = r.garrison;
        for(const k in RES_CN) islands[i].stock[k]=Math.max(0,Math.floor(Number(r.stock?.[k])||0));
        o.healFoodRemainder=Number.isFinite(r.healFoodRemainder) && r.healFoodRemainder>=0 &&
          r.healFoodRemainder<1 ? r.healFoodRemainder:0;
        if(islands[i]!==startingIsland){
          islands[i].caveExplored = !!r.caveExplored;
          if(Number.isFinite(r.caveCd)) islands[i].caveCd = r.caveExplored ? 0 : Math.max(0,r.caveCd);
        }
        if(r.dock){ islands[i].dock = true; islands[i].dockPos = r.dockPos || null; }
        if(r.smithy){ islands[i].smithy = true; islands[i].smithyPos = r.smithyPos || sampleOn(islands[i], 20); }
        if(r.armory){ islands[i].armory = true; islands[i].armoryPos = r.armoryPos || sampleOn(islands[i], 20); }
        if(r.buildings) islands[i].buildings = r.buildings.map(b => ensureBuildingState({
          type: b.type, level: b.level || 1, pos: b.pos, hp: b.hp, ruined: !!b.ruined,
          t: BUILDINGS[b.type]?.item && !b.ruined && Number.isFinite(b.t) ? Math.max(0,b.t) : 0
        }));
        // 旧港口与聚落不生成敌军，避免向旧存档中途投放袭击者。
        if(islands[i].pirateBase && !r.campB && (r.dock || r.armory || r.smithy || r.garrison || r.buildings?.length)){
          const co = islands[i];
          Object.assign(co,co.originalTerrain);
          delete co.fortScale;
          co.pirateBase = false;
          co.name=co.name.slice(('黑帆寨·'+co.fort.title+' · ').length);
          delete co.fort;delete co.campPos;delete co.treasure;
          co.beasts = co.originalBeasts;
          co.campBuildings = [];
          addResourceNodes(co);
          setIslandShape(co,i%ISLAND_ART.shapes.length,i);
        }
        if(islands[i].pirateBase){
          const co=islands[i];
          // 旧海岸上的建造位可能位于新内港，保留原有建筑和工位绑定。
          for(const pos of [...(co.buildSites||[]),...(co.buildings||[]).map(b=>b.pos),co.smithyPos,co.armoryPos,co.dockPos]){
            if(pos && !insideIsland(co,pos.x,pos.y)) Object.assign(pos,fortNearest(co,pos.x,pos.y));
          }
          co.campChestDone=!!r.campChestDone;
          co.nodes=[];co.trees=[];
          setupFortTreasure(co,r.campLoot);
        }
        if(islands[i].pirateBase && r.campB){
          const co = islands[i];
          r.campB.forEach((a, bi) => {
            const cb = co.campBuildings[bi];
            if(!cb || !Array.isArray(a)) return;
            cb.maxHp = CAMP_BUILD_TYPES[cb.type].hp;
            cb.hp = Math.max(0, Math.min(cb.maxHp, Number(a[0]) || 0));
            cb.ruined = !!a[1] || cb.hp <= 0;
            if(cb.ruined) cb.hp = 0;
            cb.stock = Math.max(0, Math.min(30, Math.floor(Number(a[2]) || 0)));
            cb.prodT = Math.max(0, Number(a[3]) || 0);
          });
        }
        if(islands[i].pirateBase && (Array.isArray(r.campG) || r.campChestDone)){
          const co=islands[i], def=r.campDefense;
          scaleCampDefenses(co,Math.max(0,Math.min(1,Number(def?.rank)||0)));
          co.beasts=co.beasts.filter(b=>!b.isCampPirate);
          if(!co.campChestDone){
            co.campEngaged=!!def?.engaged || (!def && (r.campG.length<co.campGuardSpots.length || r.campG.some(hp=>hp<14)));
            r.campG.forEach((hp,gi)=>{
              if(!(hp>0)) return;
              const sp=co.campGuardSpots[gi%co.campGuardSpots.length];
              const b=makeCampGuardObject(sp.x,sp.y,hp,(i*31+gi*7)%10);
              setCampStrength(b,co.campRank,hp,co);
              co.beasts.push(b);
            });
            addCampTowers(co,def?.towers);
          }
        }
        if(islands[i].shape) ensureBuildSites(islands[i]);
        if(r.capturedForge) takeCampForge(islands[i]);
        if(r.bossFinal && islands[i].boss){
          islands[i].boss.isFinal = true;
          islands[i].boss.maxHp = FINAL_BOSS_HP;
          islands[i].boss.hp = FINAL_BOSS_HP;
          islands[i].name = '👑 深渊之主';
        }
      });
    if(d.ships) d.ships.forEach(s => {
      if(s.a < 0 || !islands[s.a]) return;
      if(s.b !== undefined && s.b !== -1 && s.b !== null && !islands[s.b]) return;
      const maxHp = typeof s.maxHp === 'number' ? s.maxHp : 60 + 5*state.up.hull + 5*Math.min(5,state.up.cannon);
      const hasRoute = !!s.captain || (s.b !== undefined && s.b !== -1 && s.b !== null);
      for(const idx of [s.home,s.a,s.b])if(islands[idx])islands[idx].known=true;
      ships.push({x: s.x, y: s.y, angle: 0, a: islands[s.a], b: islands[s.b] || null,
        home:islands[s.home]||islands[s.a], captain:!!s.captain,
        res1: s.res1, res2: s.res2, cargo: s.cargo || {}, leg: s.leg || 'toB',
        state: s.state || (hasRoute ? 'sail' : 'idle'), waitT: Math.max(0,Number(s.waitT)||0), seed: Math.random()*10,
        name: s.name || ('货船' + (ships.length + 1)),
        crew: typeof s.crew === 'number' ? s.crew : 0,
        legacy: typeof s.crew !== 'number',
        hp: typeof s.hp === 'number' ? s.hp : maxHp, maxHp: maxHp, leak: !!s.leak,
        fireT: rnd(0, 1.5), repairT: 0});
    });
    // 旧存档货船没有船员字段：在不占用最后一名的前提下补 1 名船员
    let freeCrew = state.up.crew - totalGarrison() - totalShipCrew();
    for(const s of ships){
      if(s.legacy && !s.crew && freeCrew > 1){ s.crew = 1; freeCrew--; }
      delete s.legacy;
    }
    if(d.prio) Object.keys(prio).forEach(k => { if(d.prio[k]) prio[k] = d.prio[k]; });
    goal = goalInfo(d.goal) ? d.goal : null;
    if(typeof d.day === 'number') day = d.day;
    const daily=state.journal.daily=newJournalDay(day),pending=d.journal?.daily;
    const count=n=>Number.isFinite(n)&&n>0?n:0;
    for(const k in dayGained)dayGained[k]=count(d.dayGained?.[k]);
    if(pending?.day===day){
      for(const k of ['visits','trades']){
        if(Array.isArray(pending[k]))daily[k]=pending[k].filter(s=>typeof s==='string'&&s);
      }
      if(Array.isArray(pending.gear))daily.gear=pending.gear.filter(g=>typeof g?.name==='string'&&typeof g.item==='string');
      for(const k of ['incoming','sunk'])daily[k]=count(pending[k]);
      daily.defended=pending.defended===true;
      for(const k in dayGained)for(const field of ['gathered','barter'])
        daily[field][k]=count(pending[field]?.[k]);
    }
    if(d.weather==='storm' && day<=2) weather='rain';
    weather=safeWeather(weather);
    if(typeof d.dayTime === 'number') dayTime = d.dayTime;
    if(d.stats) Object.assign(state.stats, d.stats);
    state.torchMode = true; // 不沿用旧档中的夜间停工选项
    state.won = !!d.won;
    if(d.ev){ const de = defaultEv(); Object.keys(de).forEach(k => { if(d.ev[k] !== undefined) de[k] = d.ev[k]; }); ev = de; }
    ev.nextT = rnd(30, 55); // 读档后首次事件延后
    ev.active = null;
    // 退役事件不再参与冷却、统计或连续抽取。
    for(const table of [ev.cool, ev.seen]){
      for(const id of Object.keys(table)) if(!EVENTS[id]) delete table[id];
    }
    if(!EVENTS[ev.lastId]) ev.lastId = null;
    eventScene = null;
    rescueCaptain(); // 旧档保底：船上不能没人
    state.pendingRest={};
    for(const [id,r] of Object.entries(d.crewRest||{})){
      const idx=Number(id),c={idx};
      if(Number.isInteger(idx) && idx>0 && idx<activeCrew() && restoreNaturalRest(c,r))
        state.pendingRest[idx]=c;
    }
    state.battleWounds={};
    for(const [id,left] of Object.entries(d.battleWounds||{})){
      const idx=Number(id);
      if(Number.isInteger(idx) && idx>0 && idx<activeCrew() && Number.isFinite(left) && left>0)
        state.battleWounds[idx]=Math.min(left,BATTLE_RECOVERY);
    }
    loadProfiles(d.profiles);
    if(d.isl?.some(r=>Array.isArray(r.garrisonPosts))){
      syncGarrisonRoster();
      islands.forEach((o,i)=>{
        const posts=d.isl[i]?.garrisonPosts;
        if(!Array.isArray(posts)) return;
        o.garrisonCrew.forEach((g,j)=>{
          restoreNaturalRest(g,d.isl[i].garrisonRest?.[j]);
          const v=posts[j];
          g.assignment=v==='patrol' ? v : Number.isInteger(v) ? o.buildings[v] : null;
        });
        syncGarrisonDuties(o);
      });
    }
    state.finalWon = !!d.finalWon;
    if(state.finalWon && !state.stats.islandBossKills) state.stats.islandBossKills = 1;
    if(!state.stats.guardKills && islands.some(i=>i.pirateBase && (i.campChestDone ||
        i.beasts.filter(b=>b.isCampPirate && !b.tower).length < i.campGuardSpots.length))) state.stats.guardKills = 1;
    if(state.finalWon||(d.isl||[]).some(r=>r.bossFinal))state.tech.researched.arkAnalysis=true;
    // 旧存档如果已经集齐四件战利品，补唤醒最终 Boss
    const bo0 = islands.find(o => o.boss);
    if(bo0 && bo0.boss && !bo0.boss.isFinal && trophyCount() >= 4 && hasTech('arkAnalysis')){
      bo0.boss.isFinal = true;
      bo0.boss.maxHp = FINAL_BOSS_HP;
      bo0.boss.hp = FINAL_BOSS_HP;
      bo0.name = '👑 深渊之主';
    }
    // 旧存档的地图可能洗过牌：把落在海里/岛外的建筑与船拉回有效位置
    for(const o of islands){
      for(const b of o.buildings){
        if(!b.pos || !insideIsland(o, b.pos.x, b.pos.y)) b.pos = shorePointNear(o);
      }
      if(o.smithy && o.smithyPos && !insideIsland(o, o.smithyPos.x, o.smithyPos.y))
        o.smithyPos = shorePointNear(o);
      if(o.armory && o.armoryPos && !insideIsland(o, o.armoryPos.x, o.armoryPos.y))
        o.armoryPos = shorePointNear(o);
    }
    for(const o of islands){
      if(!o.shape) continue;
      const k=islandPixel(o,boat.x,boat.y);
      if(k>=0 && !o.shape.sea[k]) Object.assign(boat,maskShorePoint(o,boat.x,boat.y,20));
    }
    if(landmasses.some(o => insideIsland(o, boat.x, boat.y))) collideIslands(boat, 20);
    const next=d.nextIslandGuide;
    const validIndex=i=>Number.isInteger(i)&&safeGuideIsland(islands[i]);
    const target=validIndex(next?.target)?next.target:null;
    const seen=Array.isArray(next?.seen)?[...new Set(next.seen.filter(validIndex))]:[];
    // 旧版 seen 只记出发地，恢复时也补记已指引但尚未停靠的目标。
    const from=validIndex(next?.from)?next.from:next?.from===undefined?seen.at(-1)??null:null;
    state.nextIslandGuide={target,from,seen};
    if(target!==null){
      rememberGuideIsland(islands[target]);
      islands[target].known=true;
    }
    restoreAnnouncements(d.announcements);
    restoreSectionGuides(d.sectionGuides);
    // 旧档已有的道具视为已了解。新档在战斗中入库的道具仍按原顺序等候展示。
    const guides=state.sectionGuides;
    for(const k of Object.keys(state.items)){
      if(state.items[k]>0 && !guides.pending.includes(k) && !guides.seen.includes(k))guides.seen.push(k);
    }
    state.caveGuideSeen=d.caveGuideSeen===true;
    $('caveGuidePanel').hidden=true;
    restoreSeaTrail(d.seaTrail);
    restoreSealVisit(d.sealVisit);
  }catch(e){console.error('存档恢复中断',e)}
}
const ships = [];
