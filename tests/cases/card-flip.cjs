module.exports=async({dock,p,width,run,shot})=>{
  await dock();
  const tap=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  await run(()=>{
    state.up.crew=40;
    for(const k in state.res)state.res[k]=1000;
    state.docked.beasts=[];state.docked.boss=null;
    updateLabGuide();$('labGuideSkip').click();$('garrisonGuideSkip').click();
    updateDockPanel(true);
    for(const c of document.querySelectorAll('.unknown'))check(!c.children.length,'no unknown controls');
    window.primaryClicks=0;
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-b],[data-research],[data-upitem] [data-k],[data-up],[data-g]'))primaryClicks++;
    },true);
    window.readActions=()=>JSON.stringify([primaryClicks,state.up,state.tech.active,state.docked.buildings.length]);
    window.flipEnds=0;
    $('cardInfoSides').addEventListener('transitionend',e=>{
      if(e.propertyName==='transform')flipEnds++;
    });
  });
  const waitFace=async (face,ends)=>{
    await p.waitForFunction(([face,ends])=>$('cardInfo').dataset.face===face&&flipEnds>=ends,[face,ends],{timeout:4000});
    await p.evaluate(face=>{
      const back=face==='back',shown=$(back?'cardInfoBody':'cardInfoFront'),hidden=$(back?'cardInfoFront':'cardInfoBody');
      check(!shown.inert&&hidden.inert&&hidden.getAttribute('aria-hidden')==='true','one accessible side');
      check($('cardInfoFlip').getAttribute('aria-pressed')===String(back),'toggle status');
      const box=shown.getBoundingClientRect();
      check(shown.contains(document.elementFromPoint(box.x+20,box.y+20)),'visible face '+face);
      check(shown.scrollWidth<=shown.clientWidth&&$('cardInfo').scrollWidth<=$('cardInfo').clientWidth,'fits');
    },face);
  };
  for(const [panel,key] of [['dockPanel','build:house'],['upPanel','ship:hull'],['techPanel','tech:carpentry']]){
    if(panel==='upPanel')await p.keyboard.press('u');
    if(panel==='techPanel')await p.keyboard.press('t');
    const sel='#'+panel+' [data-card-info="'+key+'"]';
    await p.locator(sel).evaluate(el=>el.scrollIntoView({block:'center'}));
    await p.evaluate(panel=>{
      window.flipEnds=0;
      document.addEventListener('click',()=>{
        window.beforeTop=$(panel).scrollTop;
        window.beforeActions=readActions();
        queueMicrotask(()=>requestAnimationFrame(()=>{
          window.openedFront=$('cardInfo').open&&$('cardInfo').dataset.face==='front'&&!$('cardInfoFront').inert;
        }));
      },{once:true,capture:true});
      window.openedFront=false;
    },panel);
    await tap(sel);
    await waitFace('back',1);
    await p.evaluate(key=>{
      const text=$('cardInfoBody').innerText;
      check(openedFront&&$('cardInfoBrief').querySelectorAll('.chip').length>0,'front then automatic turn');
      check(!$('cardInfoSides').querySelector('button'),'no primary actions');
      check(text.includes('库存 / 需要')&&text.includes(key==='build:house'?'基础营地容量':key==='ship:hull'?UP_INFO.hull.desc(state.up.hull):TECHS.carpentry.desc),'full detail '+key);
    },key);
    await tap('#cardInfoFlip');
    await waitFace('front',2);
    await run(()=>{
      const art=$('cardInfoArt');
      check((art.querySelector('img')?.naturalWidth||art.textContent.trim())&&art.offsetHeight>90,'large cover');
      check(!$('cardInfoBrief').innerText.includes('库存 / 需要'),'summary only');
    });
    if(panel==='dockPanel')await shot('card-flip-front');
    await tap('#cardInfoArt');
    await waitFace('back',3);
    if(panel==='dockPanel')await p.keyboard.press('Escape');
    else if(panel==='upPanel')await tap('#cardInfoClose');
    else if(width===390)await p.touchscreen.tap(5,5);
    else await p.mouse.click(5,5);
    await p.evaluate(panel=>{
      check(!$('cardInfo').open&&$(panel).offsetHeight&&$(panel).scrollTop===beforeTop,'restore '+panel);
      check(readActions()===beforeActions,'no purchase, building or research');
    },panel);
    if(panel!=='dockPanel')await p.keyboard.press('Escape');
  }
  await p.emulateMedia({reducedMotion:'reduce'});
  // 关闭蓝图后回到游戏，重新打开建筑页查看铁匠铺。
  if(width===390)await tap('#mIsland');else await p.keyboard.press('b');
  await run(()=>{
    buildWorkshop(state.docked,'smithy');updateDockPanel(true);
  });
  await tap('#dockPanel [data-card-info="workshop:smithy"]');
  await run(()=>{
    const body=$('cardInfoBody');
    check($('cardInfo').dataset.face==='back'&&!$('cardInfoSides').getAnimations().length,'reduced motion');
    check(body.innerText.includes('锻造耗材'),'recipe list');
    body.scrollTop=body.scrollHeight;
    check(body.clientHeight<=$('cardInfoSides').clientHeight&&$('cardInfo').scrollHeight<=$('cardInfo').clientHeight,'no clipped recipes');
    if(innerWidth===390)check(body.scrollHeight>body.clientHeight&&body.scrollTop>0,'scroll to last recipe');
    check(body.lastElementChild.getBoundingClientRect().bottom<=body.getBoundingClientRect().bottom+1,'bottom visible');
    window.detailTop=body.scrollTop;
  });
  await p.locator('#cardInfoFlip').press('Enter');
  await run(()=>check($('cardInfo').dataset.face==='front','keyboard turn'));
  await p.keyboard.press('Space');
  await run(()=>check($('cardInfo').dataset.face==='back'&&$('cardInfoBody').scrollTop===detailTop,'retain scroll'));
  await tap('#cardInfoClose');
};
