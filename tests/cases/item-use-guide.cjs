module.exports=async({p,run,width,shot})=>{
  const tap=s=>width===390?p.locator(s).tap():p.locator(s).click();
  await run(()=>{
    check(!itemCount() && !state.sectionGuides.pending.length,'empty start');
    ev.active=true;
    const rand=Math.random;
    try{
      dropPickup(islands[0],boat.x,boat.y,'item');
      Math.random=()=>0;
      collectPickup(pickups.at(-1));
    }finally{Math.random=rand}
    check(produceBuilding(islands[0],'powderworks'),'production');
    grantCaveLoot({kind:'item',id:'fixkit'});
    addItem('medkit');
    check(!addItem('keg'),'full slots');
    scheduleGuides(.1);
    check($('sectionGuidePanel').hidden && state.sectionGuides.pending.join()==='medkit,keg,fixkit','event defers, deduplicated');
    ev.active=null;
    spawnPirate(boat);scheduleGuides(.1);
    check($('sectionGuidePanel').hidden,'combat defers');
    pirates.length=0;
    save();suppressSave=true;
  });
  await p.reload();
  for(const [kind,number,name,effect] of [['medkit',1,'药包','治疗全员'],['keg',2,'炸药','附近'],['fixkit',3,'堵漏','木材']]){
    await p.waitForFunction(kind=>sectionGuide?.kind===kind && !$('sectionGuidePanel').hidden,kind);
    await p.evaluate(([number,name,effect])=>{
      const panel=$('sectionGuidePanel'),r=panel.getBoundingClientRect();
      check([number,name,effect,'功能栏','1 个'].every(x=>panel.innerText.includes(x)),'copy '+name);
      check(r.left>=$('hud').getBoundingClientRect().right && r.right<=innerWidth && r.bottom<=innerHeight &&
        panel.scrollWidth<=panel.clientWidth,'fits '+name);
      check(itemCount()===4,'no automatic use');
    },[number,name,effect]);
    if(number===1)await shot('item-hint');
    if(number===1)await p.reload();
    else await tap('#sectionGuideClose');
  }
  await tap('#mMenuBtn');
  await tap('#itMed');
  await run(()=>{
    check(state.items.medkit===1 && addItem('medkit'),'real use then reacquire');
    scheduleGuides(.1);
    check(!sectionGuide && !state.sectionGuides.pending.length,'no repeats');
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    d.sectionGuides={seen:[],pending:[]};
    d.items={medkit:1,keg:1,fixkit:0};
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await run(()=>{
    const q=state.sectionGuides;
    check(q.seen.includes('medkit') && q.seen.includes('keg') && !q.seen.includes('fixkit') && !sectionGuide,'legacy stock');
    addItem('medkit');addItem('fixkit');
    check(q.pending.join()==='fixkit','new item after migration');
  });
};
