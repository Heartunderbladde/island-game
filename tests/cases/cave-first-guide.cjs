module.exports=async({p,run,width,shot})=>{
  const click=s=>width===390?p.locator(s).tap():p.locator(s).click();
  const land=async kind=>{
    await p.evaluate(kind=>{
      if(state.docked)undock();
      if(!story.seen)closePrologue();
      tutorial.active=false;tutorial.done=true;updateTutorialUI();
      state.announcements.acts=[1,2,3,4,5];state.announcements.pending=[];showingTitle=null;
      state.sectionGuides={seen:['tech','gear'],pending:[]};
      const o=islands.find(i=>kind==='both'?i.guardian?.id==='crab':kind==='plain'?i.cave&&!i.guardian:!i.guardian&&!i.cave&&!i.pirateBase);
      o.beasts=[];o.boss=null;
      Object.assign(boat,islandShorePoint(o,o.x+o.R+30,o.y,18),{vx:0,vy:0});
      findNear();toggleDock();closePanels();
      check(state.docked===o,'actual dock '+kind);
      const pos=o.cavePos||o;
      Object.assign(pan,{x:pos.x-camFocus().x,y:pos.y-camFocus().y-50,zoomHoldT:60});
      updateCaveActions();
    },kind);
    await p.waitForFunction(()=>state.docked===caveActionIsland || !state.docked.cave);
  };
  const visible=()=>p.locator('#caveGuidePanel').waitFor({state:'visible',timeout:12000});
  const hidden=()=>run(async()=>{
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
    check(!$('caveGuidePanel').offsetWidth,'guide hidden');
  });
  await land('none');await hidden();
  await land('both');await visible();
  await run(()=>{
    const text=$('caveGuidePanel').innerText;
    check(['火把','刀盾','探索洞穴','挑战守卫','选择队伍','冷却','已探索','封印','星级','奖励'].every(k=>text.includes(k)),'guide content');
    check(!$('worldCave').hidden && $('worldGuardian') && !state.caveGuideSeen,'icons and unread');
    const x=cam.x;
    cam.x=state.docked.cavePos.x+viewW();
    updateCaveActions();scheduleGuides(0);
    check($('caveGuidePanel').hidden && !state.caveGuideSeen,'offscreen waits');
    cam.x=x;updateCaveActions();
    pirates.push({retreat:false});
    scheduleGuides(0);
    check($('caveGuidePanel').hidden && !state.caveGuideSeen,'battle waits');
    pirates.pop();
    tutorial.active=true;tutorial.done=false;
  });
  await hidden();
  await run(()=>{
    tutorial.active=false;tutorial.done=true;
    state.up.crew=5;state.garrisonGuide.done=false;
    check(garrisonGuidePending(),'garrison takes priority');
  });
  await hidden();
  await run(()=>{
    state.garrisonGuide.done=true;
    const e=EVENTS.drifter;
    ev.active={...e,...e.make(),left:35,id:'drifter'};
  });
  await hidden();
  await run(()=>closeEventCard());
  await visible();
  await run(()=>{
    const r=$('caveGuidePanel').getBoundingClientRect(),b=$('worldCave'),a=b.getBoundingClientRect();
    check(r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight,'guide fits');
    check(b.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2)),'torch clickable');
  });
  await shot('cave-first-guide');
  await click('#worldCave');await hidden();
  await run(()=>check($('partyDialog').open && !state.caveGuideSeen,'nonblocking'));
  await click('#partyCancel');await visible();
  await land('none');await hidden();await land('plain');await visible();
  await run(()=>check($('caveGuideHeading').textContent.endsWith('火把') && !$('worldGuardian'),'ordinary entrance'));
  await click('#caveGuideClose');await hidden();
  await run(()=>check(JSON.parse(localStorage.getItem(SAVE_KEY)).caveGuideSeen,'ack saved'));
  await p.reload();await land('both');await hidden();
  await run(()=>{
    check(state.caveGuideSeen,'ack restored');
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete d.caveGuideSeen;
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();await land('both');await visible();await click('#caveGuideClose');
  await p.reload();await land('both');await hidden();
  await run(()=>check(state.caveGuideSeen,'legacy ack restored'));
};
module.exports.seed='75';
