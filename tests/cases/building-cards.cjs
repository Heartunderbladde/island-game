module.exports=async({dock,p,width,run})=>{
  await dock();
  const tap=async selector=>width===390?p.locator(selector).tap():p.locator(selector).click();
  const info=key=>'#dockPanel [data-card-info="'+key+'"]';
  const open=async key=>{
    await p.locator(info(key)).evaluate(el=>el.scrollIntoView({block:'center'}));
    await run(()=>document.addEventListener('click',()=>{
      window.dockTop=$('dockPanel').scrollTop;
    },{capture:true,once:true}));
    await tap(info(key));
    await run(()=>{
      check($('cardInfo').open && $('cardInfoArt').querySelector('img').naturalWidth>0,'illustrated detail');
      check($('cardInfoBody').scrollWidth<=$('cardInfoBody').clientWidth,'detail fits');
    });
  };
  const close=async method=>{
    if(method==='mask'){
      if(width===390)await p.touchscreen.tap(8,8);else await p.mouse.click(8,8);
    }else if(method==='esc')await p.keyboard.press('Escape');
    else await tap('#cardInfoClose');
    await run(()=>check(!$('cardInfo').open && $('dockPanel').offsetHeight && $('dockPanel').scrollTop===dockTop,'return to same place'));
  };
  await run(()=>{
    const o=state.docked;
    o.beasts=[];o.boss=null;
    const unknown=$('dockPanel').querySelectorAll('.unknown');
    check(unknown.length && [...unknown].every(c=>/^🔒 人口 \d+ 解锁$/.test(c.textContent)&&!c.children.length),'no population spoilers');
    state.up.crew=45;
    for(const k in state.res)state.res[k]=5000;
    o.buildings=[['house',1],['house',4],['ranch',2],['clinic',1],['kitchen',1]].map(([type,level],i)=>
      ensureBuildingState({type,level,pos:{x:o.x-i,y:o.y},ruined:i===2}));
    updateDockPanel(true);
    const card=key=>$('dockPanel').querySelector('[data-card-info="'+key+'"]').closest('.compactCard');
    const first=card('built:0'),last=card('built:1');
    check(first.querySelector('.buildingThumb').src!==last.querySelector('.buildingThumb').src,'distinct level art');
    check(first.querySelector('.bar')&&first.querySelector('[data-up]').disabled&&first.textContent.includes('需研究'),'upgrade locked');
    check(last.textContent.includes('已满级')&&last.querySelector('[data-move]')&&last.querySelector('[data-dem]'),'max actions');
    check(card('built:3').querySelector('[data-heal]'),'heal');
    check(card('build:collector').querySelector('[data-b]').disabled,'tech lock');
    check(card('build:lumber').querySelector('.chips .chip')&&card('build:lumber').querySelector('[data-g]'),'cost and goal');
    check(card('workshop:smithy').querySelector('[data-ws]')&&!card('workshop:smithy').querySelector('[data-ws]').disabled,'smithy ready');
    check(!$('dockPanel').querySelector('.compactCard .cardSub'),'long text only in detail');
    for(const el of $('dockPanel').querySelectorAll('.compactCard'))check(el.scrollWidth<=el.clientWidth,'card fits '+el.textContent);
  });
  await open('built:0');
  await run(()=>{
    const txt=$('cardInfo').textContent;
    check(txt.includes(buildingDesc('house',1))&&txt.includes('当前容量+')&&txt.includes('耐久')&&txt.includes(TECHS.carpentry.name),'house info');
    state.docked.buildings[0].hp-=7;updateDockPanel(true);
    check($('cardInfo').textContent===txt,'snapshot');
  });
  await close('esc');
  await run(()=>{
    const o=state.docked;
    o.garrison=1;syncGarrisonRoster();
    o.buildings[0].hp=80;
    state.res.wood=o.stock.wood=0;
    updateDockPanel(true);
    const el=document.querySelector('[data-up="0"]').closest('.compactCard');
    check(el.innerText.includes('维修缺料')&&!el.innerText.includes('耗材'),'compact repair warning');
  });
  const meter=p.getByRole('meter',{name:'居民房屋耐久'}).last();
  await meter.evaluate(el=>check(document.getElementById(el.getAttribute('aria-describedby'))?.textContent.includes('还缺木材'),'accessible repair warning'));
  await open('built:0');
  await run(()=>check($('cardInfoBody').innerText.includes('自动维修 · 还缺木材')&&$('cardInfoBody').innerText.includes('耗材'),'repair details'));
  await close();
  await run(()=>{
    state.docked.garrison=0;syncGarrisonRoster();
    state.res.wood=5000;updateDockPanel(true);
  });
  await open('built:1');
  await run(()=>check($('cardInfo').textContent.includes(houseStageName(4)),'manor'));
  await close('mask');
  await open('build:collector');
  await run(()=>check($('cardInfo').textContent.includes(TECHS.rainCapture.name)&&$('cardInfo').textContent.includes(buildingDesc('collector')),'prerequisite'));
  await close();
  await run(()=>{
    state.res.wood=0;updateDockPanel(true);
    const button=document.querySelector('[data-card-info="built:4"]');
    const description=document.getElementById(button.getAttribute('aria-describedby'));
    check(description.textContent.includes(buildingRecipeLine('kitchen'))&&description.textContent.includes('缺料'),'accessible recipe');
    check(!button.closest('.compactCard').innerText.includes('配方'),'recipe shown in detail only');
  });
  await open('built:4');
  await run(()=>check($('cardInfo').textContent.includes('缺料（船队库存）')&&$('cardInfo').textContent.includes('本岛驻守'),'recipe and staff'));
  await close();
  await run(()=>{state.res.wood=5000;updateDockPanel(true)});
  await open('built:2');
  await run(()=>check(state.docked.buildings[2].ruined&&$('cardInfo').textContent.includes('手动修复'),'repair details only'));
  await close();
  await tap('#dockPanel [data-repair="2"]');
  await run(()=>{
    check(!state.docked.buildings[2].ruined,'repaired');
    buildWorkshop(state.docked,'smithy');buildWorkshop(state.docked,'armory');
    updateDockPanel(true);
    check(document.querySelectorAll('[data-forge]').length===9,'forge recipes');
    check(document.querySelector('[data-move="armory"]')&&document.querySelector('[data-ws-dem="smithy"]'),'workshop actions');
  });
  await open('workshop:smithy');
  await run(()=>{
    const box=$('cardInfoBody');
    check(box.textContent.includes('打造长剑与护甲')&&box.textContent.includes(FORGE_QUALITY[2].req),'forge info');
    box.scrollTop=box.scrollHeight;
    check(box.scrollHeight<=box.clientHeight||box.scrollTop>0,'detail scroll');
    window.gearBefore=state.gear.length;
  });
  await close();
  await tap('[data-forge="sword:0"]');
  await run(()=>check(state.gear.length===gearBefore+1,'forged'));
  await open('build:lumber');
  await run(()=>check($('cardInfo').textContent.includes('本岛资源点')&&$('cardInfo').textContent.includes(buildingDesc('lumber')),'site info'));
  await close();
  await tap('#dockPanel [data-b="lumber"]');
  await run(()=>check(state.docked.buildings.at(-1).type==='lumber','build after detail'));
};
