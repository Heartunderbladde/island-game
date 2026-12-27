module.exports=async({p,width,run,dock,shot})=>{
  const tap=s=>width===390?p.locator(s).tap():p.locator(s).click();
  const pages=['#btnGarr','#dockPanel .pick','#upPanel [data-k]','#techPanel .blueprintCard','#gearClose','#journalList'];
  const key=i=>p.keyboard.press('hbutgl'[i]);
  await p.keyboard.press('Tab');
  await run(()=>{
    const bar=$('mMenuPanel'),cards=[...bar.querySelectorAll('.mMenuGrid canvas')];
    check(bar.offsetWidth && cards.length===6 && new Set(cards.map(c=>c.toDataURL())).size===6,'distinct art');
    check(cards.every(c=>c.offsetWidth>80 && c.offsetHeight>50),'large illustrations');
    check(!$('btnTorch')&&!$('mTorch')&&!document.querySelector('.actionRow'),'removed actions');
    check(bar.scrollWidth<=bar.clientWidth+1,'no overflow');
    if(mobileMode)check(bar.getBoundingClientRect().bottom<=$('touchStick').getBoundingClientRect().top,'stick');
  });
  await shot('tab-nav');
  await p.keyboard.press('Tab');
  await run(()=>check(!$('mMenuPanel').offsetWidth,'Tab closes'));
  for(let i=0;i<6;i++){
    await key(i);
    if(i<2)await run(()=>check(!$('dockPanel').offsetHeight && $('banner').innerText.includes('先停靠'),'dock only'));
    else{
      await p.locator(pages[i]).first().waitFor({state:'visible',timeout:2000});
      await key(i);
      await run(()=>check(!mobileModalOpen(),'toggle off'));
    }
  }
  await dock();
  await p.keyboard.press('Escape');
  for(let i=0;i<6;i++){
    await tap('#mMenuBtn');
    await tap('[aria-keyshortcuts="'+('HBUTGL'[i])+'"]');
    await p.locator(pages[i]).first().waitFor({state:'visible',timeout:2000});
    if(i===0){
      await run(()=>check($('btnGarrOut').disabled && $('btnGarrison').offsetHeight,'guard controls'));
      await tap('#btnGarr');
      await run(()=>check(state.docked.garrison===1&&!$('btnGarrOut').disabled,'station'));
      await tap('#btnGarrOut');
      await run(()=>check(state.docked.garrison===0,'withdraw'));
    }
    if(i===1){
      await run(()=>{
        const txt=$('dockPanel').innerText;
        check(['已建建筑','营地与生产建筑','工坊','人口 35'].every(t=>txt.includes(t)),'dock content');
        check(!$('btnGarr')&&!$('btnTechDock')&&!txt.includes('点按切换')&&!document.querySelector('.dockStats'),'clean');
      });
      await tap('.pick[data-k="wood"]');
      await run(()=>check(prio.wood==='top','priority'));
    }
    await tap(['#dockClose','#dockClose','#upClose','#techClose','#gearClose','#loreClose'][i]);
  }
  await run(()=>{state.items.medkit=1;state.tech.researched.telescope=true;updateHUD();window.soundBefore=$('btnAudio').textContent});
  await tap('#mMenuBtn');
  await tap('#btnAudio');
  await run(()=>check(soundBefore!==$('btnAudio').textContent && ['itFix','itMed','itKeg','btnIntel'].every(k=>$(k).offsetWidth),'utilities'));
  await tap('#btnIntel');
  await run(()=>{
    check(intelOpen,'intel');
    mobileCloseModals();
    const o=state.docked;
    o.beasts=[];o.boss=null;dayTime=.81;
    state.torchMode=true;
    const c=crew.find(c=>!c.isCaptain);
    Object.assign(c,{st:'gather',pick:'wood',t:.01,delay:0,hidden:false,aboard:false});
    const wood=state.res.wood,trees=o.res.wood;
    for(let i=0;i<400;i++){updateTorch(.05);updateCrew(.05)}
    check(c.st==='wait' && wood===state.res.wood && trees===o.res.wood,'night rest');
    dayTime=.35;refreshGatherers();
    check(c.st==='shore','resume at dawn');
    save();suppressSave=true;
  });
  await p.reload();
  await run(()=>check(!state.torchMode && SAVE_KEY==='island-boat-save-v5','legacy torch ignored'));
};
