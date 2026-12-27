module.exports=async({p,width,run,shot})=>{
  const phase=async name=>p.waitForFunction(n=>!titleLayer.hidden&&titleLayer.dataset.phase===n,name,{timeout:5000});
  const {width:w,height:h}=p.viewportSize();
  const tap=()=>width===390?p.touchscreen.tap(w/2,h/2):p.mouse.click(w/2,h/2);
  await run(()=>{
    updateStory();updateCenterTitle(.1);
    check(tutorial.active&&titleLayer.hidden&&state.announcements.pending[0].act===1,'wait for tutorial');
    finishTutorial(true);
    state.up.cannon=1;cannonT=0;
    updateEvents(0);updateCenterTitle(.1);
    check(captainNameModalOpen&&titleLayer.hidden,'wait for naming');
    closeCaptainNameModal(false);
  });
  await phase('in');
  await tap();
  await run(()=>{
    const el=$('centerTitle'),box=el.getBoundingClientRect();
    check(titleLayer.dataset.phase==='in'&&+titleLayer.style.opacity<1&&!cannonT&&!cannonballs.length,'no early dismissal or fire');
    check(Math.abs(box.left+box.width/2-innerWidth/2)<1 && Math.abs(box.top+box.height/2-innerHeight/2)<1,'center');
    check(el.innerText.includes(STORY_ACTS[0][1]) && getComputedStyle(el).backgroundColor.startsWith('rgba(0, 0, 0'),'dark');
    check(!$('actInfo')&&!$('omenInfo'),'no labels');
  });
  await phase('hold');
  await shot('center-title');
  await tap();
  await phase('out');
  await run(()=>check(!cannonT&&!cannonballs.length,'title consumes pointer'));
  await phase('hold');
  await run(()=>{
    check($('centerTitle').innerText.includes(OMENS[ev.omenId].name),'omen');
    banner('普通操作提示');
    check($('banner').innerText.includes('普通操作提示'),'ordinary banner');
    rollOmen();updateStory();
    check(!state.announcements.pending.length,'daily dedup');
  });
  await tap();
  await p.waitForFunction(()=>titleLayer.hidden);
  await run(()=>{
    state.garrisonGuide.done=true;
    toggleLore();
    dayTime=.999;updateTime(.01*DAY_LEN);
    state.up.crew=5;updateStory();updateCenterTitle(.1);
    check(day===2&&titleLayer.hidden&&state.announcements.pending.length===2,'modal queue');
    check(!$('banner').textContent.includes('潮讯'),'no duplicate calendar');
    save();
  });
  await p.reload();
  await phase('hold');
  await run(()=>check($('centerTitle').innerText.includes('第2天'),'pending survives reload'));
  await tap();
  await phase('hold');
  await run(()=>{
    check($('centerTitle').innerText.includes(STORY_ACTS[1][0]),'new act');
    state.up.crew=2;updateStory();state.up.crew=5;updateStory();
    check(!state.announcements.pending.length,'no replay after downturn');
    for(let i=0;i<80;i++)updateCenterTitle(.05);
    check(titleLayer.hidden,'auto fade');
  });
  await p.reload();
  await run(()=>{
    updateStory();updateCenterTitle(.1);
    check(titleLayer.hidden&&!state.announcements.pending.length,'seen after reload');
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete d.announcements;d.up.crew=15;d.day=8;
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await run(()=>{
    updateStory();rollOmen();
    check(!state.announcements.pending.length&&state.announcements.omenDay===8,'legacy caught up');
    day++;rollOmen();
    check(state.announcements.pending[0].day===9,'next day eligible');
  });
};
module.exports.setup='tutorial';
