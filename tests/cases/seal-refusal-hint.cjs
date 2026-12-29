module.exports=async({p,run,width})=>{
  const press=id=>width===390?p.tap(id):p.click(id);
  const visit=async()=>{
    await run(()=>{updateSeal(4);updateSeal(26);updateSeal(10);drawSeal(0)});
    await run(()=>{
      const b=$('sealReject');
      check(sealNear()&&b.getClientRects().length&&b.innerText==='Q · 拒绝','neutral choice');
      check(b.getAttribute('aria-keyshortcuts')==='Q','shortcut retained');
      check(!b.children.length,'no progress markers');
    });
  };
  const reject=async n=>{
    // 跳过来访、喂食提示的排队时间，让本次拒绝直接显示在真实横幅上。
    await run(()=>{toastQ.length=0;toastBusy=false});
    if(n===2)await p.keyboard.press('q');else await press('#sealReject');
    await p.evaluate(n=>{
      check(state.seal.refusals===n&&state.seal.gone===(n===3),'internal count');
      const banner=$('banner');
      check(banner.getClientRects().length&&banner.innerText===(n===3?'小海豹伤心地离开了，以后不会再来':'小海豹哭了'),'neutral until final refusal');
      for(const el of [$('sealChoices'),$('sealReject'),banner]){
        check(!/\d|连续|再次|再拒|次数|还剩|[一二三]次|[●○]/.test([el.title,el.ariaLabel].join('')),'no hint in attributes');
      }
      check(!/拒绝.*(\d|次数|[一二三]次|[●○])/.test(document.body.innerText),'no refusal progress');
    },n);
  };
  await run(()=>{state.res.food=300;state.seal=sealProgress({earned:3,refusals:2});save()});
  await p.reload();
  await run(()=>check(state.seal.refusals===2,'old save'));
  await visit();await press('#sealAction');
  await run(()=>check(state.seal.refusals===0&&state.seal.fed===1,'feed resets'));
  await visit();await reject(1);
  await p.reload();
  await run(()=>check(state.seal.refusals===1,'refusal saved'));
  await visit();await reject(2);
  await visit();await reject(3);
  await p.reload();
  await run(()=>{
    day++;updateSeal(99);check(state.seal.gone&&!sealVisit,'permanent after reload');
    day=2;dayTime=.65;state.relics.seal=1;state.seal=sealProgress({refusals:2},state.relics);
  });
  await visit();await press('#sealAction');
  await run(()=>{updateSeal(3);check(state.seal.refusals===0&&state.seal.rewardDay===day,'pet resets')});
};
