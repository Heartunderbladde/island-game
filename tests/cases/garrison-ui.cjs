module.exports=async({dock,p,width,run})=>{
  const tap=s=>width===390?p.locator(s).tap():p.locator(s).click();
  const cta='#housingHud [data-house-plan]';
  await run(()=>{
    state.up.crew=2;updateHUD();
    check(crewCount()===2&&populationStatus().reason==='住房已满','full housing');
  });
  await tap(cta);
  await run(()=>{
    check($('banner').textContent.includes('停靠岛屿后建造')&&!mobileModalOpen(),'at sea');
  });
  await dock();
  await run(()=>{
    state.res.wood=0;
    mobileCloseModals();
  });
  await tap(cta);
  await run(()=>{
    const b=document.querySelector('[data-b="house"]'),r=b.getBoundingClientRect(),panel=$('dockPanel').getBoundingClientRect();
    check(!upOpen&&b.disabled&&r.top>panel.top&&r.bottom<panel.bottom&&b.closest('.compactCard').contains(document.activeElement),'focus even if short');
    check(!state.docked.buildings.length,'no free house');
    for(const k of Object.keys(state.res))state.res[k]=900;
    updateDockPanel(true);
  });
  await tap('#dockClose');
  await tap(cta);
  const id=await run(()=>{
    const o=state.docked;
    check(document.activeElement.matches('[data-b="house"]')&&!o.buildings.length&&state.res.wood>=900,'go without spending');
    for(const n of [1,POPULATION_CAP]){
      state.up.crew=n;
      updateHUD();
      check($('housingHud').querySelector('[data-house-plan]').hidden,'hide at '+n);
    }
    state.garrisonGuide.done=true;
    state.up.crew=30;
    check(build(o,'lumber'),'mill');updateConstruction(3);
    o.garrison=2;updateGarrison(.05);
    const w=makeGear('sword',2);addGear(w);updateDockPanel(true);
    check(!$('dockPanel').innerText.includes('多余人手巡逻')&&!/驻守 \d+ 人 · 生产/.test($('dockPanel').innerText),'clutter removed');
    return w.id;
  });
  await p.keyboard.press('h');
  await p.locator('#btnGarrison').evaluate(el=>el.scrollIntoView({block:'center'}));
  await tap('[data-card-info="garrison"]');
  await run(()=>{
    const body=$('cardInfoBody').textContent;
    check($('cardInfo').open&&['驻守 2 人','生产','巡逻','货船','维修','库存','停靠'].every(t=>body.includes(t)),'rules in detail');
    window.detailPortrait=$('cardInfoArt').querySelector('.guardPortrait').src;
  });
  await tap('#cardInfoClose');
  await tap('#btnGarrison');
  const guard='[data-guard="0"] ';
  await p.locator(guard+'[data-gpost]').selectOption('0');
  await p.locator(guard+'[data-gslot="weapon"]').selectOption(id);
  await run(()=>{
    const g=state.docked.garrisonCrew[0];
    check(g.assignment===state.docked.buildings[0]&&crewWeapon(g),'post and weapon');
    const portraits=[...document.querySelectorAll('[data-guard].compactCard .guardPortrait')];
    check(portraits.length===2&&portraits[0].src===detailPortrait&&
      portraits.every((img,i)=>img.alt===state.docked.garrisonCrew[i].name+'的头像'),'guard cards');
  });
  await tap(guard+'[data-goff="weapon"]');
  await run(()=>check(!crewWeapon(state.docked.garrisonCrew[0]),'weapon removed'));
};
