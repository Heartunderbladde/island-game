module.exports=async({dock,p,width,run})=>{
  await dock();
  const tap=async selector=>width===390?p.locator(selector).tap():p.locator(selector).click();
  const open=async key=>{
    const selector='#techPanel [data-card-info="'+key+'"]';
    await p.locator(selector).evaluate(el=>el.scrollIntoView({block:'center'}));
    await run(()=>document.addEventListener('click',()=>{
      window.techTop=$('techPanel').scrollTop;
    },{capture:true,once:true}));
    await tap(selector);
    await run(()=>{
      window.infoTop=$('techPanel').scrollTop;check(techOpen&&$('cardInfo').open,'shared dialog over blueprints');
      check($('cardInfoBody').scrollWidth<=$('cardInfoBody').clientWidth,'detail fits');
    });
  };
  const close=async esc=>{
    if(esc)await p.keyboard.press('Escape');else await tap('#cardInfoClose');
    await run(()=>check(techOpen&&!$('cardInfo').open&&$('techPanel').scrollTop===techTop,'return to panel '+[techOpen,$('cardInfo').open,$('techPanel').scrollTop,techTop,infoTop]));
  };
  await run(()=>{
    state.up.crew=40;
    for(const k in state.res)state.res[k]=1000;
    state.docked.beasts=[];state.docked.boss=null;
    // 引导自行滚动到教学目标，先结束它再检查蓝图跳转定位。
    updateLabGuide();$('labGuideSkip').click();
    $('garrisonGuideSkip').click();
    updateDockPanel(true);
  });
  await p.keyboard.press('t');
  await run(()=>{
    window.techCard=key=>$('techPanel').querySelector('[data-card-info="'+key+'"]')?.closest('.compactCard');
    window.detailText=()=>$('cardInfo').textContent;
    const locked=[...$('techPanel').querySelectorAll('.unknown')];
    check(locked.length&&locked.every(c=>/^🔒 人口 \d+ 解锁$/.test(c.textContent)&&!c.children.length),'unknown only');
    check(!$('techPanel').textContent.includes(TECHS.tactics.name)&&!techCard('tech:tactics'),'hidden tech');
    check(!$('techPanel').textContent.includes('人口揭示蓝图'),'rules moved');
    const c=techCard('tech:carpentry'),b=techCard('building:smithy');
    check(c.querySelector('.cardArt').textContent===TECHS.carpentry.icon&&c.textContent.includes('20 秒')&&
      !c.textContent.includes(TECHS.carpentry.desc)&&c.querySelector('.chips .chip'),'compact research');
    check(b.querySelector('.buildingThumb').naturalWidth>0&&b.querySelector('[data-blueprint]')&&
      b.querySelector('.chip')&&!b.textContent.includes('无需研究'),'compact blueprint');
    check(!techCard('building:kitchen').querySelector('[data-blueprint]'),'not yet linked');
    check(techCard('building:dock').querySelector('.buildingThumb').naturalWidth>0,'dock thumbnail');
    check($('techPanel').scrollWidth<=$('techPanel').clientWidth,'panel width');
    check(c.querySelector('[data-research]').disabled,'no lab');
  });
  await open('rules');
  await run(()=>check(detailText().includes('人口揭示蓝图')&&detailText().includes('研究速度 ×'),'rules'));
  await close(true);
  await open('tech:carpentry');
  await run(()=>check(detailText().includes(researchBlockReason('carpentry')),'missing lab'));
  await close();
  await open('building:kitchen');
  await run(()=>check(detailText().includes(TECHS.fieldKitchen.name)&&detailText().includes('已建 0'),'blueprint prerequisites'));
  await close();
  await open('building:lumber');
  await run(()=>check(detailText().includes('本岛资源点')&&detailText().includes('橙色光点'),'site rules'));
  await close();
  await open('building:smithy');
  await run(()=>check(detailText().includes('无需研究')&&techOpen&&!state.docked.smithy,'no navigation or construction'));
  await close();
  await tap('[data-blueprint="smithy"]');
  await run(()=>{
    const btn=$('dockPanel').querySelector('[data-ws="smithy"]'),rect=btn.getBoundingClientRect();
    check(!techOpen&&document.elementFromPoint(rect.left+10,rect.top+10)===btn,'land on smithy');
  });
  await p.keyboard.press('t');
  await run(()=>{
    // 直接放置已建实验室，避免触发手机端建造动画自动返回岛屿面板。
    const o=state.docked;
    o.buildings.push(ensureBuildingState({type:'laboratory',level:1,pos:{x:o.x,y:o.y}}));
    check(labPower()===1,'lab');
    state.res.wood=0;renderTechPanel(true);
  });
  await open('tech:lowLight');
  await run(()=>check(detailText().includes(TECHS.lowLight.desc)&&detailText().includes('需先研究「潮汐望远镜」'),'prerequisite text'));
  await close();
  await open('tech:carpentry');
  await run(()=>{
    check(detailText().includes('还缺')&&detailText().includes(researchBlockReason('carpentry')),'full shortfall');
    check(!state.tech.active&&techCard('tech:carpentry').querySelector('button[data-research]').disabled,'blocked');
    state.res.wood=1000;renderTechPanel(true);
    check(detailText().includes('还缺'),'refresh preserves snapshot');
  });
  await close();
  await open('tech:carpentry');
  await run(()=>{
    const t=TECHS.carpentry;
    check(detailText().includes(t.desc)&&detailText().includes('需人口 '+t.pop)&&detailText().includes('研究速度 ×1.00')&&
      detailText().includes('可研究')&&!state.tech.active,'ready detail only');
    window.woodBefore=state.res.wood;
    window.gainedBefore=dayGained.wood;
  });
  await close();
  await tap('[data-research="carpentry"]');
  await run(()=>{
    // 详情关闭和点击研究之间，船员仍会交回木材。扣费只计算这段时间的净支出。
    const delivered=dayGained.wood-gainedBefore;
    check(state.tech.active==='carpentry'&&state.res.wood===woodBefore+delivered-TECHS.carpentry.cost.wood,'paid once');
    updateResearch(5);renderTechPanel(true);
    const summary=$('techPanel').querySelector('.researchSummary');
    check(summary.textContent.includes(TECHS.carpentry.name)&&summary.textContent.includes('剩余')&&
      parseFloat(summary.querySelector('.bar i').style.width)>=25,'live project');
  });
  await open('tech:carpentry');
  await run(()=>{
    const text=detailText();
    const lab=state.docked.buildings.find(b=>b.type==='laboratory');
    lab.ruined=true;renderTechPanel(true);
    check($('techPanel').textContent.includes('无实验室，已暂停')&&detailText()===text,'paused behind detail');
    lab.ruined=false;updateResearch(20);
    check(hasTech('carpentry')&&$('cardInfo').open&&detailText()===text,'finish behind detail');
  });
  await close(true);
  await open('tech:carpentry');
  await run(()=>check(detailText().includes('已研究')&&detailText().includes(TECHS.carpentry.desc),'completed effect'));
  await close();
  await run(()=>{
    state.up.crew=110;renderTechPanel(true);
    for(const c of $('techPanel').querySelectorAll('.compactCard'))check(c.scrollWidth<=c.clientWidth,'fits '+c.textContent);
  });
};
