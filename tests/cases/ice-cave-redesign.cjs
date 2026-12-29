module.exports=async({p,width,run,shot,dock})=>{
  const click=s=>width===390?p.tap(s):p.click(s);
  const choose=route=>click('[data-cave='+route+']');
  await p.emulateMedia({reducedMotion:'reduce'});
  await run(()=>{enterIceCave();check(!caveRun,'at sea')});
  await dock();
  await run(()=>{
    enterIceCave();check(!caveRun,'ordinary dock');
    state.docked=null;
    boat.x=antarctica.x;boat.y=antarctica.y-123;
    findNear();toggleDock();hideBanner();
    check(state.docked===antarctica&&sealMotion.matches,'shelf');
  });
  await click('#worldIceCave');
  await run(()=>{
    check(caveRun.warmth===3&&$('caveDepth').children.length===5&&$('caveNote').textContent.includes('青灯'),'start');
    window.iceCargo=JSON.stringify([state.res,state.relics,state.items,state.gear]);
    iceChoice('ice5-1');check(caveRun.floor===1,'no skip');
  });
  await choose('ice1-0');
  await run(()=>check(caveRun.warmth===2&&$('caveNote').textContent.includes('滑走'),'hint'));
  await choose('ice1-1');
  await choose('ice2-2');
  await run(()=>check(caveRun.floor===2&&caveRun.warmth===1&&!boarding,'limited retries'));
  await shot('ice-hint');
  await choose('ice2-1');
  await run(()=>check(!caveRun&&state.docked===antarctica&&!iceCaveCleared()&&$('banner').textContent.includes('安全撤回'),'safe'));
  await click('#worldIceCave');
  await run(()=>check(caveRun.warmth===3&&caveRun.floor===1,'restart'));
  await choose('ice1-1');
  if(width===390)await choose('ice2-0');
  else await p.keyboard.press('Enter');
  await choose('ice3-1');
  await choose('ice4-2');
  await run(()=>check(caveRun.floor===5&&caveRun.warmth===3&&!iceCaveCleared(),'before last'));
  await choose('ice5-0');
  await choose('ice5-1');
  await run(()=>{
    check(state.auroraCrystal&&!boarding&&iceCargo===JSON.stringify([state.res,state.relics,state.items,state.gear]),'crystal only');
    iceChoice('ice5-1');check(caveRun.phase==='result','done');
  });
  await choose('return');
  await p.reload();
  await run(()=>{
    findNear();toggleDock();enterIceCave();
    check(state.docked===antarctica&&state.auroraCrystal&&!caveRun,'persisted');
  });
};
