module.exports = async ({p, run}) => {
  await run(()=>{
    toastBusy=true;
    const show=id=>{
      const event=EVENTS[id];
      ev.active={id,...event,...event.make(),left:event.timeLimit};
      refreshEventPanel(true);
      return [...$('eventPanel').querySelectorAll('.evChoice')];
    };
    const verify=(reward,apply,button)=>{
      const before={...state.res};
      const expected=Object.entries(reward).map(([k,n])=>RES_CN[k]+' +'+n).join(' ');
      if(button) check(button.innerText.includes(expected),'hint '+expected);
      toastQ.length=0;
      apply();
      for(const k in reward) check(state.res[k]===before[k]+reward[k],'gain '+expected);
      check(toastQ.some(m=>m.includes(expected)),'toast '+expected);
    };
    const findSpot=findTreasureSpot;
    try {
      findTreasureSpot=()=>null;
      for(const [start,food,water,wood] of [[1,8,4,12],[11,10,5,14],[51,16,8,24],[201,24,12,36]]){
        day=start;
        verify({food,water},()=>EVENTS.fishing.run());
        for(const [id,index,reward] of [['stranded',0,{wood,fiber:water}],['stranded',1,{food,water}],['bottle',0,{wood:food}]]){
          day=start;
          const button=show(id)[index];
          if(id==='stranded') check(ev.active.choices[index].risk.chance===.35 && button.innerText.includes('35%'),'risk');
          day+=50;
          verify(reward,()=>button.click(),button);
        }
      }
    } finally { findTreasureSpot=findSpot; }
    check(eventResourceReward({wood:.1}).text.endsWith('+1'),'minimum');
    // 固定抽签，同一章节的报价、成本与实际交换不受天数影响。
    const trade=d=>{
      day=d;
      for(const k in state.res) state.res[k]=100;
      const random=Math.random;
      try { Math.random=()=>.7; show('trader'); } finally { Math.random=random; }
      const {label,cost}=ev.active.choices[0];
      evChoice(0);
      check(!ev.active && Object.values(state.res).some(n=>n>100),'trade completed');
      return JSON.stringify([label,cost,state.res]);
    };
    check(trade(1)===trade(151),'unchanged barter');
    const fleet=show('fleet');
    check(fleet.length===3 && fleet[2].innerText.includes('避其锋芒') && ev.active.defaultChoice===2,'fleet');
    const tribute=show('tribute');
    check(tribute.length===2 && tribute[0].innerText.includes('迎战') && tribute[1].innerText.includes('交贡品') &&
      tribute[1].querySelector('.badge') && ev.active.defaultChoice===1,'tribute choices');
    const {wood,food}=state.res;
    evChoice(eventDefaultChoice(ev.active));
    check(!ev.active && ev.piratePeaceUntil===day+1 && state.res.wood===wood-15 && state.res.food===food-10,'fixed tribute');
    state.res.wood=0;
    const poor=show('tribute');
    check(poor[1].disabled && poor[0].querySelector('.badge') && eventDefaultChoice(ev.active)===0,'valid fallback');
  });
  await p.locator('#eventPanel [data-i="0"]').click({timeout:3000});
  await run(()=>check(!ev.active && pirates.length>0,'fight available'));
};
