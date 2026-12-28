// Seed 75 has a normal cave and the crab guardian on the same island.
module.exports = async ({ p, run, width, pointAtEnemy, shot }) => {
  const click = require('../cave-actions.cjs').caveClick(p,width);
  const action = (name) => click('[data-cave="' + name + '"]');
  const dock = () => run(() => {
    nearIsl = islands.find((o) => o.guardian?.id === "crab");
    nearIsl.beasts = [];
    boat.x = nearIsl.x + nearIsl.R + 30;
    boat.y = nearIsl.y;
    toggleDock();
    check(state.docked.cave && !$("worldCave").disabled, "ordinary entrance");
  });
  const start = async (rooms, solo = false) => {
    await click("#worldCave");
    await p.evaluate(({ rooms, solo }) => {
      const inputs = [...$("partyList").querySelectorAll("input")];
      check($("partyHeading").textContent.includes("洞穴探索") &&
        $("guardianBrief").hidden && inputs.filter(i => i.checked).length === 5 &&
        inputs[5].disabled && +inputs[0].value === 6, "top five by power");
      if (solo) {
        for (const i of inputs) if (i.checked) i.click();
        check($("partyFight").disabled, "no empty team");
        inputs[0].click();
      }
      window.routeForTest = rooms.concat("boss");
      window.tickBefore = state.stats.time;
      window.saveBefore = localStorage.getItem(SAVE_KEY);
    }, { rooms, solo });
    await click("#partyFight");
    await run(() => {
      check(caveRun.phase === "walk" && !$("partyDialog").open &&
        $("wrap").inert && $("dockPanel").style.display === "none", "start");
      check($("caveDepth").children.length === 4 && caveRun.rooms[3] === "boss", "four floors");
    });
  };
  const setupRoute = () => run(() => {
    caveRooms = () => window.routeForTest;
    window.inventory = () => JSON.stringify([state.res, state.items, state.gear,
      state.shipGear, state.relics, state.equip, state.up.crew, crew.map(c => c.hp)]);
    window.finishFight = () => {
      for (let i = 0; boarding && i < 1050; i++) updateCaveRun(.05);
      check(!boarding, "battle finished");
    };
  });
  await run(() => {
    const plan = (...draws) => caveRooms(() => draws.shift()).join();
    check(plan(.499, .5, .75) === "beast,chest,merchant,boss" &&
      plan(.5, .74, .5) === "chest,chest,chest,boss" &&
      plan(.75, .8, .9) === "merchant,merchant,merchant,boss" &&
      plan(0, 0, 0, .499) === "beast,beast,chest,boss" &&
      plan(0, 0, 0, .5) === "beast,beast,merchant,boss", "room weights and reroll");
    const random = Math.random;
    try {
      for (const [roll, kind] of [[.599, "resources"], [.6, "item"], [.85, "gear"], [.95, "shipGear"]]) {
        Math.random = () => roll;
        check(caveChestLoot(false)[0].kind === kind, "chest " + kind);
      }
      Math.random = () => .99;
      check(caveChestLoot(true).length === 1, "final extras optional");
      const two = caveEnemies(2, false);
      check(two.length === 2 && two[0].ranged && two[0].hp === 13 &&
        two[1].kind === "bat" && two[1].hp === 10, "two survivors");
      Math.random = () => .4;
      check(caveEnemies(3, false).every(e => e.kind === "lizard" && e.hp === 20), "lizard group");
    } finally { Math.random = random; }
    state.labGuide.done = true;
    state.labGuide.active = false;
    state.up.crew = 9;
    backfillMilestones();
    Object.assign(state.res, { wood: 100, stone: 100, food: 60, water: 60 });
    state.gear = [];
    state.items = { medkit: 0, keg: 0, fixkit: 0 };
    state.equip[6] = { weapon: makeGear("musket", 2), armor: makeGear("armor", 2) };
    save();
  });
  await dock();
  await setupRoute();
  await run(() => {
    const excluded=crew.slice(1,6);
    const restoreCrew=excluded.map(({hp,hidden,st})=>({hp,hidden,st}));
    excluded[0].hidden=true;
    excluded[1].hp=0;
    excluded[2].st="injured";
    excluded[3].st="down";
    excluded[4].st="explore";
    chooseCaveParty(state.docked);
    const choices=[...$("partyList").querySelectorAll("input")];
    check(choices.length===crew.length-5 && choices.every(i=>+i.value===0 || +i.value>5),
      "ineligible crew excluded");
    excluded.forEach((c,i)=>Object.assign(c,restoreCrew[i]));
  });
  await click("#partyCancel");
  await click("#worldCave");
  await shot("cave-party");
  await click("#partyCancel");
  await start(["chest", "merchant", "chest"], true);
  await p.keyboard.press("Escape");
  await p.keyboard.press("e");
  await p.keyboard.press("g");
  await run(() => {
    check(caveRun.team.length === 1 && caveRun.team[0].ranged &&
      caveRun.team[0].maxHp === crewMaxHp(crew[6]), "solo with equipment");
    check(state.stats.time === tickBefore && !rally.active && !gearOpen, "world paused");
    updateCaveRun(CAVE_TRAVEL/2);
    check(caveRun.phase==="walk" && state.stats.time===tickBefore, "travel uses its own clock");
    updateCaveRun(CAVE_TRAVEL/2);
    check(caveRun.phase === "chest", "walk arrives automatically");
    window.beforeChest = inventory();
  });
  await action("open");
  await run(() => {
    check(caveRun.bag.length === 1 && inventory() === beforeChest, "bag withheld");
  });
  await action("next");
  await action("skip");
  await run(() => {
    check(document.querySelector('[data-cave="heal"]').disabled, "full health");
    const shop=id=>document.querySelector('[data-cave="'+id+'"]');
    for(const id of ["heal","gear","supply"]){
      const b=shop(id);
      check(b.innerText.includes("消耗：") && b.innerText.includes("获得：") &&
        b.scrollWidth<=b.clientWidth+1 && b.getBoundingClientRect().right<=innerWidth,"shop fit "+id);
    }
    check(shop("heal").innerText.includes("已满血") && shop("heal").innerText.includes("50%"),"heal reason");
    state.items.medkit=itemSlots();state.gear.length=GEAR_CAP;
    renderCaveRoom();
    check(shop("supply").innerText.includes("道具栏已满") && shop("gear").innerText.includes("装备库已满"),"full");
    state.items.medkit=0;state.gear.length=0;
    const wood = state.res.wood;
    state.res.wood = 0;
    renderCaveRoom();
    check(document.querySelector('[data-cave="gear"]').disabled &&
      document.querySelector('[data-cave="supply"]').disabled, "cannot afford");
    check(shop("gear").innerText.includes("缺少：木材 25") && shop("supply").innerText.includes("缺少：木材 12"),"shortfall");
    state.res.wood = wood;
    renderCaveRoom();
  });
  await action("gear");
  await run(() => {
    tradeInCave("supply");
    check(state.res.wood === 75 && state.res.stone === 85 && state.gear.length === 1 &&
      !itemCount() && caveRun.purchases.length === 1, "one immediate purchase");
    check(localStorage.getItem(SAVE_KEY) === saveBefore, "no run save");
    window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));
    check(localStorage.getItem(SAVE_KEY)===saveBefore && caveRun.bag.length===1,
      "cached page still owns the run");
  });
  await p.reload();
  await run(() => {
    const o = islands.find(o => o.guardian?.id === "crab");
    check(!caveRun && !o.caveExplored && !o.caveCd && !boarding &&
      state.res.wood === 75 && state.res.stone === 85 && state.gear.length === 1 &&
      !itemCount(), "reload aborts run, keeps merchant purchase");
  });

  await dock();
  await setupRoute();
  await start(["merchant", "chest", "beast"], true);
  await action("skip");
  await action("supply");
  await run(() => {
    check(itemCount() === 1 && state.res.wood === 63 && state.res.stone === 77, "supply");
    window.beforeLoss = inventory();
  });
  await action("next");
  await action("skip");
  await action("open");
  await action("next");
  await action("skip");
  await run(() => {
    const b = boarding;
    check(b.caveRun && !b.cave && b.enemies.length === 2, "solo encounter");
    b.intro = 0;
    const target=b.enemies[0], hp=target.hp;
    Object.assign(b.ours[0],{x:target.x-20,y:target.y,atkT:0,target});
    updateCaveRun(.05);
    check(target.hp<hp && target.flash>0 && !b.texts.length,'cave gun hit without damage number');
    check(!b.result, "no pirate retreat");
    b.t = 44.99;
    updateCaveRun(.05);
    updateCaveRun(1.7);
    check(caveRun.phase === "result" && caveRun.note.includes("超时") &&
      !caveRun.bag.length && beforeLoss === inventory(), "timeout forfeits only bag");
    check(!state.docked.caveExplored && state.docked.caveCd === 120 &&
      crew[6].st === "rest" && crew[6].t === 8 && crew[0].st !== "rest", "cooldown and rest");
    const save = JSON.parse(localStorage.getItem(SAVE_KEY));
    check(save.isl[islands.indexOf(state.docked)].caveCd === 120 && !("caveRun" in save), "saved loss");
  });
  await shot("cave-fail");
  await action("return");
  await run(() => {
    check(!caveRun && !$("wrap").inert && $("dockPanel").style.display === "block" &&
      $("worldCave").disabled && !$("worldGuardian").disabled, "dock after loss");
    updateCrew(8);
    check(!crew[6].caveRest, "rest expires");
    const o = state.docked;
    state.docked = null;
    updateCaveCooldowns(119);
    check(o.caveCd > 0 && o.caveCd <= 1, "off-island cooldown");
    updateCaveCooldowns(1);
    state.docked = o;
    updateDockPanel(true);
  });
  await start(["beast", "beast", "chest"]);
  await action("skip");
  await run(() => {
    for (const f of boarding.ours) f.hp = 0;
    const random=Math.random;
    Math.random=()=>.75;
    try{finishFight()}finally{Math.random=random}
    check(caveRun.team.every(f=>!f.c.idx || f.casualty==='wounded'),"individual wound rolls");
    check(caveRun.note.includes("全队倒下") && !state.docked.caveExplored &&
      state.docked.caveCd === 120 && inventory() === beforeLoss, "wounds preserve inventory");
    returnFromCave();
    updateCrew(60);
    updateCaveCooldowns(120);
    for (let i = 0; i < 4; i++) state.equip[i] = {
      weapon: makeGear("musket", 1), armor: makeGear("armor", 1)
    };
    updateDockPanel(true);
  });

  await start(["beast", "merchant", "chest"]);
  await shot("cave-walk");
  await action("skip");
  await run(() => {
    check(boarding.ours.length === 5 && boarding.enemies.length === 3, "five-person battle");
    const original=boarding;
    const mixed=makeBattleTeam([6,4,5,7,8].map(idx=>({idx})));
    const arena=boarding={...original,ours:mixed,enemies:caveEnemies(5,true),shots:[],orders:[]};
    const bear=arena.enemies[0],gunner=arena.ours[0];
    arena.orders.push(bear);
    for(let i=0;i<200 && !arena.ours.some(f=>f.lunge>0);i++)updateCaveRun(.05);
    const fighters=arena.ours.concat(arena.enemies);
    const gap=Math.min(...fighters.flatMap((f,i)=>fighters.slice(i+1).map(g=>Math.hypot(f.x-g.x,f.y-g.y))));
    check(bear.hp<bear.maxHp && arena.ours.some(f=>f.lunge>0) && gap>10 &&
      fighters.every(f=>f.x>=5 && f.x<=225 && f.y>=5 && f.y<=71) &&
      gunner.ranged && gunner.x+10<Math.max(...arena.ours.map(f=>f.x)),'5v3 bear, front and rear rows '+gap);
    boarding=original;
    window.beforeWin = inventory();
    boarding.ours[4].hp = 0;
    const random=Math.random;
    Math.random=()=>.75;
    try{settleBattleFalls(boarding)}finally{Math.random=random}
    // Set a precise wound at the end of combat so a random spider cannot kill the healer's target.
    for (let i = 0; i < 1000 && !boarding.result; i++) updateCaveRun(.05);
    check(boarding.result === "win", "automatic beast victory");
    boarding.ours[0].hp = 1;
    finishFight();
    check(caveRun.phase === "cleared" && caveRun.bag.length === 1 &&
      inventory() === beforeWin && caveRun.team[0].hp === 1, "beast loot and wounds");
    const count = Object.values(caveRun.bag[0].amounts).reduce((a, b) => a+b, 0);
    check(count >= 2 && count <= 4, "beast resource count");
  });
  await action("next");
  await action("skip");
  await shot("cave-merchant");
  await action("heal");
  await run(() => {
    const [lead] = caveRun.team;
    check(lead.hp === 1 + lead.maxHp / 2 && !caveRun.team[4].hp &&
      state.res.food === 52 && state.res.water === 52, "heal survivors only");
    window.afterHeal = inventory();
  });
  await action("next");
  await action("skip");
  await shot("cave-chest");
  await run(() => {
    const random = Math.random;
    Math.random = () => .6;
    try { openCaveChest(); } finally { Math.random = random; }
  });
  await action("next");
  await action("skip");
  await pointAtEnemy(0);
  await click('[data-target="1"]');
  await run(() => {
    const b = boarding, bear = b.enemies[0];
    check(b.ours.length === 4 && b.ours[0].hp === 1 + b.ours[0].maxHp / 2 &&
      b.enemies.length === 3 && bear.kind === "bear" && bear.hp === 86 &&
      bear.atk === 6 && bear.cd === 1.2, "boss scaled to survivors");
    check(b.orders[0] === bear && b.orders[1] === b.enemies[1], "canvas and button focus");
    check($("caveActions").getBoundingClientRect().bottom <= innerHeight, "visible actions");
  });
  await shot("cave-boss");
  await click("#clearOrders");
  await run(() => {
    check(!boarding.orders.length, "clear focus");
    finishFight();
    check(caveRun.phase === "treasure" && inventory() === afterHeal &&
      !state.docked.caveExplored && caveRun.bag.length === 2, "boss waits for final chest");
  });
  await shot("cave-treasure");
  await run(() => {
    const random = Math.random, gathered = state.stats.gathered;
    const beast = Object.values(caveRun.bag[0].amounts).reduce((a, b) => a + b, 0);
    const relics = JSON.stringify(state.relics), ships = state.shipGear.length;
    Math.random = () => 0;
    try { $("caveActions").querySelector("button").click(); } finally { Math.random = random; }
    check(caveRun.win && state.docked.caveExplored && !state.docked.caveCd &&
      !state.trophies.crab && state.stats.gathered === gathered + beast + 8 &&
      itemCount() === 3 && state.gear.length === 2 && state.shipGear.length === ships + 1 &&
      JSON.stringify(state.relics) !== relics, "all independent drops and bag paid");
    const paid = inventory();
    openCaveChest();
    check(inventory() === paid && state.stats.time === tickBefore, "once, world still paused");
    const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
    check(saved.isl[islands.indexOf(state.docked)].caveExplored && saved.gear.length===2 &&
      !("caveRun" in saved), "victory saved before leaving result screen");
  });
  await shot("cave-done");
  await action("return");
  await click("#worldGuardian");
  await run(() => {
    check($("worldCave").disabled && $("worldCave").textContent === "已探索" &&
      !$("guardianBrief").hidden && $("partyHeading").textContent.includes("巨蟹") &&
      $("partyFight").textContent.includes("进入洞穴"), "independent guardian party");
    $("partyFight").click();
    check(boarding.cave === state.docked && !boarding.caveRun &&
      !$("caveControls").getClientRects().length && !$("caveRoster").getClientRects().length,
      "guardian arena restored");
    finishGuardianFight(false);
  });
  await p.reload();
  await run(() => {
    const o = islands.find(o => o.guardian?.id === "crab");
    check(o.caveExplored && !o.caveCd && !state.trophies.crab && state.gear.length === 2, "reload victory");
    state.tech.researched.telescope = true;
    toggleIntelPanel();
    check($("intelPanel").innerText.includes("已探索"), "intel");
  });
};
module.exports.seed = 75;
