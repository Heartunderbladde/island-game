module.exports=async({p,width,run,shot})=>{
  const open=async()=>{
    if(width===390){
      await p.locator('#mMenuBtn').tap();
      await p.locator('[data-mmenu="lore"]').tap();
    }else{
      await p.keyboard.press('Tab');
      await p.locator('#btnLore').click();
    }
  };
  await open();
  await run(()=>{
    const list=[...$('questBoard').querySelectorAll('li')];
    check(loreOpen&&list.length===9&&list.every((el,i)=>el.querySelector('b').textContent.startsWith(voyageQuests[i].name)),'ordered route');
    check(list[0].ariaCurrent==='step'&&list.slice(1).every(el=>el.classList.contains('future')),'current and future');
    const chips=document.querySelectorAll('.questCurrent .chip');
    check(chips.length===2&&chips[0].textContent==='木材 +15'&&chips[1].textContent==='食物 +10','rewards');
    window.progressNode=$('questProgress');
    state.up.crew=7;updateQuests();
    check(progressNode===$('questProgress')&&progressNode.textContent==='7 / 10'&&$('questMeter').value===7,'live progress');
    if(mobileMode)check(list[1].offsetTop>list[0].offsetTop,'single column');
    check($('lorePanel').scrollWidth<=$('lorePanel').clientWidth,'panel width');
  });
  await shot('quest-board');
  if(width===390){
    const touch=await p.context().newCDPSession(p);
    for(const [i,y] of [555,505,455,405,355].entries()){
      await touch.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:175,y}]});
      await p.waitForTimeout(60);
    }
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
    await p.locator('.questCurrent').hover();await p.mouse.wheel(0,160);
  }
  await p.waitForFunction(()=>$('lorePanel').scrollTop>20);
  await run(()=>{
    const top=$('lorePanel').scrollTop,w=state.res.wood;
    state.up.crew=10;updateQuests();updateQuests();
    check(state.res.wood===w+15&&state.questsDone===1,'paid once');
    check(Math.abs($('lorePanel').scrollTop-top)<=1&&progressNode===$('questProgress'),'kept position and progress');
    check(document.querySelector('#questBoard li.paid + li[aria-current=step]')&&$('questMeter').max===1&&$('questBoard').querySelector('progress').value===1,'next stage');
    save();
  });
  await p.reload();await open();
  await run(()=>{
    check(document.querySelector('#questBoard li.active b').textContent==='方舟研究所','restored');
    state.questsDone=9;renderLore();
    check(document.querySelectorAll('#questBoard li.paid').length===9&&!$('questProgress')&&$('questBoard').querySelector('progress').value===9,'completed');
  });
};
