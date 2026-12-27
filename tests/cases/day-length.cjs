module.exports=async({run,p})=>{
  const savedDay=await run(()=>{
    check(DAY_LEN===180,'three minutes per day');
    const start=day,time=state.stats.time,wood=state.res.wood;
    dayTime=0;dayUpgrades=1;gainRes('stone',2);
    for(let i=0;i<179;i++)updateTime(1);
    check(day===start&&Math.abs(dayTime-179/180)<1e-12&&dayUpgrades===1&&isNight(),'179 seconds');
    updateTime(1);
    check(day===start+1&&Math.abs(dayTime)<1e-12&&isNight(),'midnight at 180 seconds');
    check(state.res.wood===wood+5&&!dayUpgrades&&!dayGained.stone,'one daily settlement');
    const data=JSON.parse(localStorage.getItem('island-boat-save-v5'));
    check(data.day===day&&data.dayTime===dayTime&&Math.abs(data.stats.time-time-180)<1e-8,
      'rollover saved');
    updateTime(9);
    check(!isNight(),'sunrise at five percent');
    updateTime(171);
    check(day===start+2&&state.res.wood===wood+5,'no duplicate bonus');
    dayTime=.37;updateTime(180);
    check(day===start+3&&Math.abs(dayTime-.37)<1e-12,'full cycle retains fraction');
    suppressSave=true;
    return day;
  });
  await p.reload();
  await p.evaluate(savedDay=>{
    check(day===savedDay&&dayTime>=.37-1e-12&&dayTime<.39&&!isNight(),'restored daylight');
  },savedDay);
};
