module.exports=async({dock,p,width,run})=>{
  await dock();
  const press=selector=>width===390?p.locator(selector).tap():p.locator(selector).click();
  const info='#housingHud [data-card-info="housing"]';
  await press('#dockClose');
  await run(()=>{
    state.up.crew=2;
    state.housing.legacy=0;
    for(const o of islands)o.buildings=[];
    updateHUD();
    const summary=$('housingHud');
    check(summary.innerText.includes('住房已满')&&summary.querySelector('.bar')&&!summary.innerText.includes('每人'),'camp summary');
  });
  await press(info);
  await run(()=>{
    const t=$('cardInfo').innerText;
    check($('cardInfo').open&&t.includes('基础营地容量 2')&&t.includes('人口 2/2')&&!t.includes('Lv.')&&!t.includes('当前容量+'),'camp fallback');
    check(t.includes('食物 5、水 4')&&t.includes('共耗食物 1.2、水 1.7'),'camp cost');
  });
  await press('#cardInfoClose');
  await run(()=>{
    const o=state.docked;
    o.buildings=[ensureBuildingState({type:'house',level:3,pos:{x:o.x,y:o.y}})];
    state.up.crew=6;state.res.food=0;state.housing.growthT=12;
    updateHUD();
    check($('housingHud').querySelector('.bar i').style.width==='40%','growth meter');
  });
  for(const key of ['housing','built:0','build:house']){
    if(key==='built:0')await p.keyboard.press('b');
    await press(key==='housing'?info:'#dockPanel [data-card-info="'+key+'"]');
    await run(()=>{
      const t=$('cardInfo').innerText;
      check(t.includes('人口 6/10')&&t.includes('食物不足')&&t.includes('每 30 秒增长 1 人')&&t.includes('无需驻守'),'growth');
      check(t.includes('食物 9、水 8')&&t.includes('共耗食物 3.6、水 5.0')&&t.includes('50 秒')&&t.includes('36 秒'),'upkeep');
    });
    if(key!=='build:house')await run(()=>check($('cardInfo').innerText.includes(houseStageName(3))&&$('cardInfo').innerText.includes('当前容量+8'),'stage'));
    await press('#cardInfoClose');
  }
  await press('#dockClose');
  await run(()=>{
    state.res.food=state.res.water=100;
    updateHUD();
    const el=$('housingHud');
    check(el.innerText.includes('增长中')&&$('birth-food').innerText==='9'&&!el.innerText.includes('每人')&&el.querySelector('.bar'),'HUD summary');
  });
  await press(info);
  await run(()=>check($('cardInfo').innerText.includes('6/10 · 增长中'),'fresh housing'));
  await press('#cardInfoClose');
};
