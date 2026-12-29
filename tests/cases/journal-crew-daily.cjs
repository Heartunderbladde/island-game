module.exports=async({p,width,run,dock,shot})=>{
  const click=s=>width===390?p.tap(s):p.click(s);
  await dock();
  const expected=await run(()=>{
    check(state.journal.entries.some(e=>e.key==='departure')&&!state.journal.entries.some(e=>e.type==='day'),'opening');
    const name=mainProfiles[1].name,island=state.docked.name;
    crew[1].carry={k:'wood',n:7};deliverGathered(crew[1]);deliverGathered(crew[1]);
    const gear=makeGear('musket',1);
    state.gear.push(gear);check(equipGear(gear,1),'equip');
    for(const k in state.res)state.res[k]=200;
    const event=EVENTS.trader;
    ev.active={id:'trader',...event,...event.make(),left:event.timeLimit};
    evChoice(2);check(!journalDay().trades.length,'refusal');
    ev.active={id:'trader',...event,...event.make(),left:event.timeLimit};
    evChoice(0);
    const transaction=Object.keys(state.res).filter(k=>state.res[k]!==200).map(k=>Math.abs(state.res[k]-200)+'份'+RES_CN[k]);
    check(transaction.length>=2,'settled');
    spawnEventFleet(['sloop','brig']);
    sinkPirate(pirates[0]);
    check(journalDay().incoming===2&&journalDay().sunk===1,'real attacks');
    save();
    return {name,island,weapon:gear.name,transaction};
  });
  await p.reload();
  const first=await p.evaluate(({name,island,weapon,transaction})=>{
    check(day===1&&dayGained.wood>=7&&!state.journal.entries.some(e=>e.type==='day'),'unfinished day restored');
    dayTime=.9999;updateTime(.1);
    const e=state.journal.entries.find(e=>e.key==='day-1');
    for(const word of [island,'7份木材','商队','换回',...transaction,'2艘海盗船来袭','击退了1艘',weapon,'交给了我'])
      check(e.text.includes(word),word+' '+e.text);
    check(e.text.endsWith('—— 船员·'+name)&&!e.text.includes('南极')&&!e.text.includes('四海的动向'),'signature');
    check(!ensureDayLog(1)&&day===2&&!dayGained.wood,'only once');
    toggleLore();toggleLore();toggleLore();
    const row=document.querySelector('[data-journal-key="day-1"]');
    row.scrollIntoView({block:'center'});
    check(row.innerText.includes(name)&&row.scrollWidth<=row.clientWidth+1,'readable entry');
    return e.text;
  },expected);
  await shot('daily-letter');
  await click('#loreClose');
  await p.reload();
  await p.evaluate(first=>{
    const logs=state.journal.entries.filter(e=>e.key==='day-1');
    check(logs.length===1&&logs[0].text===first,'stable');
    fallenNames.add(mainProfiles[1].name);
    state.captainName='<i>舟</i>';
    dayTime=.9999;updateTime(.1);
    const quiet=state.journal.entries.find(e=>e.key==='day-2');
    check(quiet.text.endsWith('—— 船长·<i>舟</i>')&&!/商队|采回|海盗|装备|南极/.test(quiet.text),'quiet captain entry');
    toggleLore();
    check(!$('journalList').querySelector('i')&&$('journalList').textContent.includes('<i>舟</i>'),'plain text');
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete d.journal.daily;delete d.dayGained;delete d.profiles.dead;
    d.journal.entries.push({key:'day-3',day:3,title:'旧日',text:'旧手记',type:'day',seq:81});
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  },first);
  await p.reload();
  await run(()=>{
    dayTime=.9999;updateTime(.1);
    gainRes('stone',17);dayTime=.9999;updateTime(.1);
    const old=state.journal.entries.filter(e=>e.key==='day-3');
    check(old.length===1&&old[0].text==='旧手记','legacy kept');
    check(state.journal.entries.find(e=>e.key==='day-4').text.includes('17份石料'),'new format');
  });
};
