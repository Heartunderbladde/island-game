const approachAndDock=require('./tutorial-berth.cjs');
const {playFromDock}=require('./tutorial-gather.cjs');

module.exports=async ctx=>{
  const {p,run,width,shot}=ctx;
  const press=s=>width===390?p.locator(s).tap():p.locator(s).click();
  const only=async id=>{
    await p.waitForSelector('#'+id+':visible');
    await p.evaluate(id=>{
      const guides=['tutorialPanel','sectionGuidePanel','garrisonGuidePanel','labGuidePanel','nextIslandPanel','announcementLayer'];
      check(guides.filter(k=>$(k).offsetHeight).join()===id,'one guide at a time '+id);
      if(id==='announcementLayer')return;
      const panel=$(id),r=panel.getBoundingClientRect();
      check(r.left>=$('hud').getBoundingClientRect().right && r.right<=innerWidth &&
        r.top>=0 && r.bottom<=innerHeight && panel.scrollWidth<=panel.clientWidth,'guide bounds '+id);
      for(const k of ['mapWrap','touchStick','mMenuBtn','mMenuPanel','dockPanel']){
        const a=$(k).getBoundingClientRect();
        check(!a.width || a.left>=r.right || a.right<=r.left || a.top>=r.bottom || a.bottom<=r.top,id+' overlaps '+k);
      }
      check(document.documentElement.scrollWidth<=innerWidth,'no horizontal scroll');
    },id);
  };
  await only('tutorialPanel');
  await run(()=>{
    check(!!$('help').offsetHeight===!mobileMode,'initial desktop help');
    if(!mobileMode)check($('help').offsetHeight<32,'help fits one line');
    window.shortcuts=['Tab','H 驻守','B 建筑','U 升级','T 蓝图','G 装备','L 航海日志'];
    check(shortcuts.every(s=>$('help').textContent.includes(s)),'new keys');
  });
  await approachAndDock(ctx);
  await only('tutorialPanel');
  await playFromDock(ctx,async()=>{
    await only('tutorialPanel');
    await run(()=>{
      check(shortcuts.every(s=>$('tutorialText').innerText.includes(s)),'all six cards');
      check($('mMenuBtn').classList.contains('tutorialFocus') && !document.querySelector('#upPanel .tutorialFocus'),'new focus');
      check(addGear(makeGear('sword',0)),'first drop');
      scheduleGuides(0);
      check($('sectionGuidePanel').hidden && $('tutorialPanel').offsetHeight,'tutorial takes priority');
      save();
    });
    await p.reload();
    await only('tutorialPanel');
    await run(()=>check($('tutorialStep').innerText==='8/8' && !tutorialBuoy,'resume tour without a second shot'));
    await shot('guide-tour');
  });
  await run(()=>{
    check(!$('help').offsetHeight && !$('tutorialPanel').offsetHeight && !$('sectionGuidePanel').offsetHeight &&
      !document.querySelector('.tutorialFocus'),'name first, no leftover rim');
    spawnEventFleet(['brig']);
    state.garrisonGuide.done=true;
    state.up.crew=TECHS.carpentry.pop-1;
    state.housing.legacy=10;
    state.res.food=state.res.water=100;
    scheduleGuides(0);
    check(!state.sectionGuides.pending.includes('tech'),'no early blueprint');
    updatePopulation(GROWTH_PERIOD);
    check(crewCount()===TECHS.carpentry.pop && !hasTech('carpentry') && !labPower(),'first reveal without research');
  });
  await press('#captainNameLater');
  await run(()=>{
    scheduleGuides(0);
    check($('sectionGuidePanel').hidden && titleLayer.hidden && state.sectionGuides.pending.join()==='gear,tech','combat queues both');
    pirates.length=0;
    for(const id of ['partyDialog','bigMap']){
      $(id).showModal();scheduleGuides(0);
      check($('sectionGuidePanel').hidden && titleLayer.hidden,'deferred during '+id);
      $(id).close();
    }
    toggleLore();
    scheduleGuides(0);
    check($('sectionGuidePanel').hidden && !state.sectionGuides.seen.length,'panel leaves queue intact');
  });
  await p.keyboard.press('Escape');
  await only('sectionGuidePanel');
  await run(()=>{
    const label=$('sectionGuidePanel').innerText;
    check(label.includes('装备') && label.includes('G') && label.includes('功能栏') && !gearOpen && !state.equip[0]?.weapon,'gear hint only');
    check(!$('help').offsetWidth && !techOpen,'help finished');
    cannonT=0;
  });
  await p.keyboard.down('w');
  await p.keyboard.press('Space');
  await run(()=>check(keys.KeyW && cannonT>0,'steer and fire during hint'));
  await p.keyboard.up('w');
  await p.keyboard.press('g');
  await p.waitForFunction(()=>gearOpen && $('sectionGuidePanel').hidden);
  await p.keyboard.press('Escape');
  await only('sectionGuidePanel');
  await run(()=>{
    const label=$('sectionGuidePanel').innerText;
    check(label.includes('蓝图') && label.includes('T') && label.includes('功能栏') &&
      !techOpen && !state.tech.active && !hasTech('carpentry'),'blueprint hint only');
  });
  await shot('guide-blueprint');
  await press('#sectionGuideClose');
  await only('announcementLayer');
  await run(()=>{
    for(let i=0;i<400;i++)scheduleGuides(.05);
    check(titleLayer.hidden && !state.sectionGuides.pending.length,'pending titles finish');
    updateLabGuide();
  });
  await only('labGuidePanel');
  await press('#labGuideClose');
  await run(()=>check(!document.querySelector('.tutorialFocus') && !$('labGuidePanel').offsetHeight,'close clears lab focus'));
  await p.reload();
  await run(()=>{
    addGear(makeGear('armor',0));scheduleGuides(0);updateLabGuide();
    check(!$('help').offsetWidth && !$('labGuidePanel').offsetWidth && !$('sectionGuidePanel').offsetWidth &&
      !state.sectionGuides.pending.length && state.sectionGuides.seen.length===2,'seen and dismissed after reload');
    check(SAVE_KEY==='island-boat-save-v5','save key');
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete d.sectionGuides;
    d.tutorial={version:4,done:true,step:6};
    d.labGuide={done:true};
    d.tech.researched.carpentry=true;
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await run(()=>{
    scheduleGuides(0);updateTutorial(0);
    check(hasTech('carpentry') && state.gear.length && !tutorial.active && !$('help').offsetWidth &&
      !$('tutorialPanel').offsetWidth && !$('sectionGuidePanel').offsetWidth && !state.sectionGuides.pending.length,'no legacy replay');
  });
};
module.exports.setup='tutorial';
