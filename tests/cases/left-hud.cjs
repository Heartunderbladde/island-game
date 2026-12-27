module.exports=async({p,width,dock,run,shot})=>{
  const tap=s=>width===390?p.locator(s).tap():p.locator(s).click();
  await run(()=>{
    const rect=id=>$(id).getBoundingClientRect(),hud=$('hud');
    let bottom=0;
    for(const node of hud.querySelectorAll('[data-resource]')){
      const r=node.getBoundingClientRect(),css=getComputedStyle(node);
      check(r.top>=bottom && r.width && css.backgroundColor==='rgba(0, 0, 0, 0)' && css.borderLeftWidth==='0px','vertical');
      bottom=r.bottom;
    }
    const css=getComputedStyle(hud);
    check(css.backgroundImage==='none'&&css.backgroundColor==='rgba(0, 0, 0, 0)'&&css.borderWidth==='0px','transparent');
    check(!document.querySelector('.statusRow,#hullHp,#crewDetail,#omenInfo,#hud button#btnIsland'),'no status');
    check(hud.querySelectorAll('[data-resource]').length===5 && rect('housingHud').top>=bottom &&
      $('housingHud').innerText.includes('人口 2/2') && $('housingState').innerText==='住房已满','housing');
    check(rect('weather').top>=rect('minimap').bottom && $('weather').innerText.includes('第1天') &&
      rect('weather').right<=innerWidth && rect('hud').right<rect('mapWrap').left,'weather below map');
    if(mobileMode)check(rect('hud').bottom<rect('touchStick').top && rect('hud').right<rect('mapWrap').left,'mobile');
  });
  await shot('left-hud');
  await tap('#housingHud [data-card-info]');
  await run(()=>check($('cardInfo').open&&$('cardInfoBody').textContent.includes('基础营地'),'housing rules'));
  await tap('#cardInfoClose');
  await tap('#housingHud [data-house-plan]');
  await run(()=>check($('banner').innerText.includes('停靠岛屿后建造')&&!mobileModalOpen(),'at sea'));
  await dock();
  await p.keyboard.press('Escape');
  await tap('#housingHud [data-house-plan]');
  await run(()=>{
    const b=document.activeElement,r=b.getBoundingClientRect(),d=$('dockPanel').getBoundingClientRect();
    check(b.dataset.b==='house' && r.top>d.top && r.bottom<=d.bottom,'target in view');
    check(!$('dockPanel').querySelector('.housingSummary')&&!state.docked.buildings.length,'only jump');
    b.click();state.housing.growthT=10;updateHUD();
    check($('housingState').textContent==='增长中' && $('housingHud').querySelector('.bar i').offsetWidth>0,'progress');
    state.res.water=0;updateHUD();
    check($('hungerWarn').innerText.includes('采集变慢')&&$('housingState').textContent==='饮水不足','water');
    state.res.food=0;updateHUD();
    check($('housingState').textContent==='食物不足','food');
    toggleUpPanel();check(!$('upPanel').querySelector('.housingSummary')&&$('btnWoodRepair'),'upgrade');
  });
};
