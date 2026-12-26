module.exports=async({p,run,width,shot})=>{
  const click=s=>width===390?p.locator(s).tap():p.locator(s).click();
  const guardian=async()=>{
    await click('#btnGuardian');
    await run(()=>{
      const d=$('partyDialog'),rows=[...$('partyList').querySelectorAll('input')];
      check(d.open && d.dataset.mode==='guardian' && $('partyHeading').textContent.includes(state.docked.guardian.name)
        && !$('guardianBrief').hidden && $('exploreBrief').hidden,'guardian only');
      check(rows.length===7 && rows.filter(i=>i.checked).length===5 && rows[5].disabled,'full party');
    });
  };
  const fight=async()=>{
    await guardian();
    await click('#partyList label:first-child');
    await click('#partyList label:nth-child(6)');
    await click('#partyFight');
    await run(()=>{
      const o=state.docked,b=boarding,id=o.guardian.id;
      check(b?.cave===o&&!caveRun&&b.ours.length===5&&b.ours.some(f=>f.c.idx===5),'chosen team');
      check(b.enemies.length===3&&b.enemies.filter(e=>e.guardian===id).length===1&&
        b.enemies.filter(e=>e.offspring===id).length===2,'guardian family');
      finishGuardianFight(false);
      check(!$('btnGuardian').disabled,'retry');
    });
  };
  for(const id of ['serpent','crab']){
    await p.evaluate(id=>{
      if(!story.seen)closePrologue();
      tutorial.active=false;tutorial.done=true;updateTutorialUI();
      state.up.crew=7;
      const o=islands.find(i=>i.guardian?.id===id);
      o.beasts=[];
      const s=islandShorePoint(o,o.x+o.R+30,o.y,18);
      Object.assign(boat,{x:s.x,y:s.y,vx:0,vy:0});
      findNear();updateMobileHud();
      check(nearIsl===o,'near guardian');
    },id);
    if(width===390)await click('#mDock');else await p.keyboard.press('e');
    await run(()=>{
      window.checkEntrances=()=>{
        const g=$('btnGuardian'),e=$('btnCave'),r=$('dockPanel').getBoundingClientRect();
        check(g.textContent==='挑战守卫'&&!g.disabled&&g.getBoundingClientRect().top>=r.top&&
          e.getBoundingClientRect().bottom<=r.bottom,'both entrances in view');
      };
      checkEntrances();
      check(!$('btnCave').disabled,'unexplored');
    });
    await shot('both-caves-'+id);
    await guardian();
    await click('#partyCancel');
    await click('#btnCave');
    await run(()=>check($('partyDialog').dataset.mode==='explore'&&$('guardianBrief').hidden,'ordinary mode'));
    await click('#partyCancel');
    await fight();
    await click('#btnCave');
    await click('#partyFight');
    await run(()=>{
      check(caveRun?.rooms.length===4&&!boarding,'ordinary route');
      caveRun.room='beast';enterCaveRoom();boarding.intro=0;boarding.t=44.99;
      for(let j=0;j<40;j++)updateCaveRun(.05);
      check(caveRun.phase==='result','timeout');
    });
    await click('[data-cave=return]');
    await run(()=>{
      checkEntrances();
      check(state.docked.caveCd>0&&$('btnCave').disabled,'ordinary cooldown');
    });
    await fight();
    await run(()=>{
      Object.assign(state.docked,{caveExplored:true,caveCd:0});updateDockPanel(true);
      check($('btnCave').disabled,'explored');
    });
    await fight();
    await run(()=>{
      $('btnGuardian').addEventListener('click',()=>{
        window.beforeParty=crew.map(c=>c.st);
        crew.forEach(c=>c.st='injured');
      },{once:true});
    });
    await click('#btnGuardian');
    await run(()=>{
      check($('partyList').textContent.includes('受伤')&&$('partyFight').disabled&&!boarding,'explained empty roster');
      crew.forEach((c,i)=>c.st=beforeParty[i]);
    });
    await click('#partyCancel');
    await run(()=>undock());
  }
};
