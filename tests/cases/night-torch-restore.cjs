// 旧档关过夜间出工也应自动点火。用真实帧跨过第一次扣木的边界。
module.exports=async({run,dock,p})=>{
  await run(()=>{
    check(SAVE_KEY==='island-boat-save-v5','save key');
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    d.up.crew=4;d.res.wood=2;d.dayTime=.76;d.torchMode=false;
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await dock();
  await run(()=>{
    check(isNight() && state.res.wood===2 && crew.length===4,'legacy night save');
    save();
    check(!('torchMode' in JSON.parse(localStorage.getItem(SAVE_KEY))),'no saved switch');
    check(!document.querySelector('[id*="torch" i],[data-tab="torch"],[data-mmenu="torch"]') &&
      !/夜间出工|打火把出工|火把[:：]/.test(document.body.textContent),'no night controls');
    const o=state.docked;
    o.beasts=[];o.boss=null;pickups.length=0;
    for(const k in o.res)o.res[k]=0;
    o.res.stone=500;
    o.nodes=[{...crewLanding(o),kind:'stone'}];
    spawnCrew();
    for(const c of crew)c.delay=0;
    const stone=state.res.stone;
    // 固定步长推进实际工作与游戏时钟，保留最后一帧给主循环。
    window.advanceWork=frames=>{
      for(let i=0;i<frames;i++){
        updateCrew(.05);updateTorch(.05);updateTime(.05);
      }
    };
    dayTime=.76;torchT=0;
    advanceWork(299);
    check(state.res.stone>stone && o.res.stone<500,'night gathering and delivery');
    check(state.res.wood===2,'no early or per-worker charge');
  });
  await p.waitForFunction(()=>state.res.wood===1,null,{timeout:3000});
  await run(()=>{
    const o=state.docked,workers=crew.filter(c=>!c.isCaptain);
    for(let i=0;i<300 && state.res.wood;i++)advanceWork(1);
    check(state.res.wood===0 && isNight(),'second shared torch');
    const remaining=o.res.stone;
    advanceWork(100);
    check(workers.every(c=>c.st==='wait') && o.res.stone===remaining,'no wood stops work');
    dayTime=.76;
    gainRes('wood',1);
    advanceWork(150);
    check(o.res.stone<remaining && state.res.wood===1,'refuel resumes work');
    state.res.wood=0;
    advanceWork(100);
    const stopped=o.res.stone;
    dayTime=.049;
    advanceWork(160);
    check(!isNight() && o.res.stone<stopped,'sunrise resumes work without wood');
    state.res.wood=2;
    advanceWork(320);
    check(state.res.wood===2,'daytime work is free');

    // 岛上采空，只有船长待命和篝火旁休息的船员。
    o.res.stone=0;
    advanceWork(100);
    dayTime=.76;
    advanceWork(320);
    check(workers.every(c=>c.st==='wait') && state.res.wood===2,'idle crew uses no wood');
    o.res.stone=1;
    advanceWork(1);
    check(workers.filter(c=>c.st==='shore' && c.pick==='stone').length===1,'night campfire dispatch');
    advanceWork(360);
    check(!o.res.stone && isNight(),'one worker gathers the refill at night');

    // 探索时人物会隐藏，仍然属于原有的出工状态。
    dayTime=.76;
    advanceWork(100);
    const explorer=workers[0],wood=state.res.wood;
    explorer.st='explore';explorer.hidden=true;
    advanceWork(300);
    check(explorer.st==='explore' && state.res.wood===wood-1,'exploration shares the torch');
  });
};
