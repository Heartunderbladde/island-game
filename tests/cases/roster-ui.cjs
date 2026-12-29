module.exports=async ({p,run,shot,dock})=>{
  await run(()=>{
    state.up.crew=6;ensureProfiles();
    state.equip[3]={weapon:makeGear('sword',4),armor:makeGear('armor',3)};
    toggleGearPanel();
    window.checkRoster=async(root,idx,c)=>{
      const row=document.querySelector(root),img=row.querySelector('.guardPortrait');
      await img.decode();
      const person={idx,look:crewProfiles()[idx]?.look};
      const {w,h}=sailorStrips.idle,canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      canvas.getContext('2d').drawImage(sailorStripImage(person,'idle',idx===0).image,0,0,w,h,0,0,w,h);
      check(img.src===canvas.toDataURL()&&img.clientWidth>=32&&img.alt,'world portrait');
      const stats={attack:crewAtk(c),heart:(c.hp==null?'':Math.ceil(c.hp)+'/')+crewMaxHp(c),shield:crewDefense(c)};
      for(const [key,value] of Object.entries(stats)){
        const metric=row.querySelector('[data-stat='+key+']'),icon=metric.querySelector('img');
        await icon.decode();
        check(icon.alt&&icon.clientWidth>=16&&metric.innerText===String(value),key);
      }
      check(!/战力|攻击|生命|护甲：|武器：/.test(row.innerText)&&row.scrollWidth<=row.clientWidth+1,'compact');
    };
    check(!$('gearPanel').innerText.includes('战力'),'power hidden');
    const selected=availableFighters().slice(0,5).map(f=>f.idx);
    [...$('crewRoster').children].forEach((row,i)=>check(row.innerText.includes('接舷')===selected.includes(i),'boarding rank'));
    $('crewRoster').scrollIntoView({block:'center'});
  });
  await p.evaluate(async()=>{
    for(let idx=0;idx<6;idx++)await checkRoster('#crewRoster>div:nth-child('+(idx+1)+')',idx,{idx});
  });
  await shot('roster-ui');
  await run(()=>toggleGearPanel());
  await dock();
  await run(()=>{leaveGarrison();openGarrisonPanel()});
  await p.evaluate(async()=>{
    const g=state.docked.garrisonCrew[0];
    await checkRoster('[data-guard="0"]',g.idx,g);
    check($('garrisonPanel').scrollWidth<=$('garrisonPanel').clientWidth+1,'guard fits');
  });
  await shot('roster-guards');
};
