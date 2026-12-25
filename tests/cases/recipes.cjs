// Browser regression case: composite production recipes.
module.exports = async (ctx) => {
  const { p, run, dock, shot } = ctx;
  await dock();
  await run(() => {
    const o = state.docked;
    o.beasts = [];
    weather = "sunny"; weatherT = 999;
    o.garrison = 0; syncGarrisonRoster();
    o.buildings = [];
    o.stock = { wood: 0, stone: 0, fiber: 0, food: 0, water: 0 };
    state.up.crew = 20;
    for (const k of Object.keys(state.res)) state.res[k] = 1000;
    check(build(o,'laboratory'),'build actual lab');

    check(TECHS.fieldKitchen.pop === 20 && TECHS.rainCapture.pop === 20, "advanced techs at 20 population");
    check(BUILDINGS.kitchen.unlock === 20 && BUILDINGS.collector.unlock === 20, "advanced buildings at 20 population");

    check(BUILDINGS.kitchen.inputs.food === 2 && BUILDINGS.kitchen.inputs.wood === 1 &&
      BUILDINGS.kitchen.out === 8 && BUILDINGS.kitchen.interval === 7, "kitchen recipe data");
    check(BUILDINGS.collector.inputs.wood === 1 && BUILDINGS.collector.inputs.fiber === 1 &&
      BUILDINGS.collector.out === 6 && BUILDINGS.collector.interval === 7, "collector recipe data");
    check(buildingDesc("kitchen", 1).includes("2 食物 + 1 木材 → 8 食物"), "kitchen recipe text");
    check(buildingDesc("collector", 1).includes("1 木材 + 1 纤维 → 6 水"), "collector recipe text");

    check(!build(o,'kitchen')&&!build(o,'collector'),'research required even at 20');
    toggleTechPanel();
    for(const [id,type] of [['fieldKitchen','kitchen'],['rainCapture','collector']]){
      const button=document.querySelector('[data-research='+id+']');
      check(button && !button.disabled,'research shown');button.click();
      state.up.crew=19;
      updateResearch(TECHS[id].time);
      const go=document.querySelector('[data-blueprint='+type+']');
      check(go && hasTech(id),'completed production blueprint retained');go.click();
      const btn=document.querySelector('[data-b='+type+']');
      check(btn && !btn.disabled,'actual dock button usable after losses');btn.click();
      state.up.crew=20;
      if(type==='kitchen')toggleTechPanel();
    }
    updateConstruction(2.1);
    const kitchen = o.buildings.find(b => b.type === "kitchen");
    const collector = o.buildings.find(b => b.type === "collector");
    check(kitchen && collector, "both converters exist");
    o.garrison = 2; syncGarrisonRoster(); for(let i=0;i<1200&&!o.garrisonCrew.every(atProductionPost);i++)updateGWorkers(o, 0.05);
    check(availableGarrisonWorkers(o).length > 0, "garrison staff available");

    // One cycle each: inputs come from the fleet stock, products go straight back.
    Object.assign(state.res, { wood: 10, stone: 10, fiber: 10, food: 10, water: 10 });
    kitchen.t = 100; collector.t = 100;
    const stockBefore = JSON.stringify(o.stock);
    updateBuildings(0.01);
    check(state.res.food === 16 && state.res.wood === 8 && state.res.water === 16 && state.res.fiber === 9,
      "both recipes consume fleet stock and add product");
    check(JSON.stringify(o.stock) === stockBefore, "converter product bypasses island stock");

    // Missing inputs: the whole cycle waits and nothing is partially deducted.
    state.res.food = 1; state.res.wood = 0; state.res.fiber = 10; state.res.water = 10;
    kitchen.t = 100; collector.t = 0;
    updateBuildings(0.01);
    check(state.res.food === 1 && state.res.wood === 0 && state.res.water === 10 && state.res.fiber === 10,
      "missing inputs pause without partial consumption");
    check(kitchen.t >= BUILDINGS.kitchen.interval, "progress is retained while starved");
    collector.t = 100; kitchen.t = 0;
    updateBuildings(0.01);
    check(state.res.fiber === 10 && state.res.water === 10, "collector waits atomically too");

    // Both resume once the missing materials are supplied.
    Object.assign(state.res, { wood: 2, food: 2, fiber: 1, water: 0 });
    kitchen.t = 100; collector.t = 100;
    updateBuildings(0.01);
    check(state.res.food === 8 && state.res.wood === 0 && state.res.fiber === 0 && state.res.water === 6,
      "both recipes resume after starvation");

    // Level speed-up: kitchen at level 2 fires at 3.5s instead of 7s.
    state.res.food = 2; state.res.wood = 1; state.res.fiber = 0;
    kitchen.level = 2; ensureBuildingState(kitchen);
    kitchen.t = 3.49; collector.t = 0;
    updateBuildings(0.02);
    check(state.res.food === 8 && state.res.wood === 0, "level shortens recipe interval");
    check(kitchen.t === 0, "recipe timer resets after success");

    collector.level=2;ensureBuildingState(collector);
    state.res.wood=state.res.fiber=1;
    collector.t=3.49;updateBuildings(.02);
    check(collector.t===0 && state.res.water===12 && !state.res.wood && !state.res.fiber,"level 2 rain station at 3.5s");
    collector.level=1;ensureBuildingState(collector);

    // UI: recipe text and missing-input status show up on the built cards.
    kitchen.level = 1; ensureBuildingState(kitchen);
    for (const k of Object.keys(state.res)) state.res[k] = 0;
    updateDockPanel(true);
    for(const type of ['kitchen','collector']){
      const btn=document.querySelector('[data-b='+type+']');
      check(btn.disabled && btn.closest('.card').textContent.includes('已解锁 · 缺材料'),'only material gated');
    }
    const panelText = $("dockPanel").textContent;
    check(panelText.includes("配方：2 食物 + 1 木材 → 8 食物"), "kitchen card recipe");
    check(panelText.includes("配方：1 木材 + 1 纤维 → 6 水"), "collector card recipe");
    check(panelText.includes("缺料（船队库存）：食物 2、木材 1"), "kitchen missing-input status");
    check(panelText.includes("缺料（船队库存）：木材 1、纤维 1"), "collector missing-input status");
    for (const k of Object.keys(state.res)) state.res[k] = 100;
    updateDockPanel(true);
    check($("dockPanel").textContent.includes("原料齐备"), "ready status");
    const group = $("dockPanel").querySelector('[data-group="kitchen"]');
    if (group) group.scrollIntoView();
    save();
  });
  await shot("composite-production");
  await p.reload();
  await run(() => {
    check(hasTech('fieldKitchen') && hasTech('rainCapture'),'research persists');
    const types = [];
    for (const o of islands) for (const b of o.buildings) {
      if (b.type === "kitchen" || b.type === "collector") types.push(b.type);
    }
    check(types.sort().join(",") === "collector,kitchen", "converter buildings persist in save");
  });
};
