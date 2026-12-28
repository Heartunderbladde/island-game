module.exports=async ({p,run,width,shot})=>{
  const click = require('../cave-actions.cjs').caveClick(p,width);
  const land=async (id,n)=>p.evaluate(({id,n})=>{
    closePrologue();tutorial.active=false;tutorial.done=true;updateTutorialUI();
    const o=islands.find(i=>id ? i.guardian?.id===id : i.cave && !i.guardian && !i.pirateBase);
    ensureBuildSites(o);
    if(id){
      const a=o.cavePos,b=o.guardianGate;
      check(o.cave && Math.hypot(a.x-b.x,a.y-b.y)>=38,'separate gates '+id);
      for(const gate of [a,b]){
        check(o.shape.main[islandPixel(o,gate.x,gate.y)] &&
          Math.hypot(gate.x-o.jetty.landing.x,gate.y-o.jetty.landing.y)>=39,'main land clear of dock');
      }
    }
    Math.random=seededRandom(88);
    state.up.tools=12; state.up.crew=n;
    state.tech.researched.engineering=true;
    for(let i=0;i<n;i++)state.equip[i]={weapon:makeGear('sword',1),armor:makeGear('armor',1)};
    o.beasts=[];
    const shore=islandShorePoint(o,o.x+o.R+30,o.y,18);
    Object.assign(boat,{x:shore.x,y:shore.y,vx:0,vy:0});
    findNear();
    check(nearIsl===o,'reachable berth');
    toggleDock();
    check(state.docked===o && !$('worldCave').disabled && (id?!$('worldGuardian').disabled:!$('worldGuardian')),'available entrances');
  },{id,n});
  const explore=async ()=>{
    await click('#worldCave');
    await run(()=>{
      check($('partyDialog').open && !$('exploreBrief').hidden && $('guardianBrief').hidden &&
        $('partyFight').innerText.includes('开始探索'),'exploration party');
    });
    await click('#partyFight');
    await run(()=>{
      const o=state.docked;
      check(caveRun?.island===o && caveRun.rooms.length===4 && caveRun.rooms[3]==='boss' &&
        caveRun.phase==='walk' && !boarding,'ordinary four floors');
      chooseGuardianParty(o);
      check(!$('partyDialog').open,'no second dialog');
      // Exercise the real timeout and return path without waiting for the travel clock.
      caveRun.room='beast';
      enterCaveRoom();
      check(boarding.caveRun && !boarding.cave,'ordinary encounter');
      boarding.intro=0;boarding.t=44.99;
      for(let j=0;j<40;j++)updateCaveRun(.05);
      check(caveRun.phase==='result' && o.caveCd===120 && !o.caveExplored,'independent cooldown');
    });
    await click('[data-cave=return]');
    await run(()=>check(!caveRun && !boarding && !$('wrap').inert && $('worldCave').disabled &&
      (!state.docked.guardian || !$('worldGuardian').disabled),'return to dock'));
  };
  const fight=async (id,n)=>{
    await click('#worldGuardian');
    await run(()=>check($('partyDialog').open && $('exploreBrief').hidden && !$('guardianBrief').hidden &&
      $('partyFight').innerText.includes('进入洞穴'),'guardian party'));
    await click('#partyFight');
    await p.evaluate(({id,n})=>{
      const b=boarding;
      check(b.cave===state.docked && !caveRun && !b.caveRun && b.ours.length===n &&
        b.ours.every(f=>crewWeapon(f.c).rarity===1 && crewArmor(f.c).rarity===1),'green team');
      const [first,boss,last]=b.enemies;
      check(b.enemies.length===3 && boss.guardian===id && !boss.offspring &&
        [first,last].every(e=>e.offspring===id && !e.guardian && !e.kind &&
          e.maxHp<boss.maxHp/10 && e.atk<boss.atk),'guardian and two young only');
      chooseCaveParty(state.docked);
      check(!$('partyDialog').open,'guardian exclusive');
      const paint=paintTideBody,scales=[];
      try{
        paintTideBody=(c,type,pose)=>{
          check(type===id,'same species');
          scales.push(Math.abs(c.getTransform().a));
          return paint(c,type,pose);
        };
        drawBoarding(0);
      }finally{paintTideBody=paint}
      check(scales.length===3 && scales[0]*2===scales[1] && scales[2]===scales[0],'two half-size bodies');
    },{id,n});
    if(n===5)await shot('boss-family-'+id);
    await p.evaluate(({id,n})=>{
      const b=boarding;
      for(let i=0;i<1000 && boarding;i++)updateBoarding(.05);
      check(!boarding && b.t>18 && b.t<=45.1 && b.result===(n===5?'win':'lose'),
        id+' '+n+' '+b.result+' at '+b.t+' hp '+b.enemies[1].hp);
      check(!caveRun && !$('wrap').inert && $('dockPanel').style.display==='block' &&
        $('worldGuardian').disabled===(n===5) && (n===4 ? !$('worldCave').disabled : $('worldCave').disabled),'independent results');
    },{id,n});
  };
  const legacy=await run(()=>{
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    for(const i of d.isl){delete i.caveCd;delete i.caveExplored}
    return JSON.stringify(d);
  });
  const reset=async ()=>{
    await p.evaluate(save=>{suppressSave=true;localStorage.setItem(SAVE_KEY,save)},legacy);
    await p.reload();
  };
  for(const id of ['serpent','crab']){
    await land(id,4);
    await fight(id,4);
    await reset();
    await land(id,5);
    await explore();
    await fight(id,5);
    await p.reload();
    await p.evaluate(id=>{
      const o=islands.find(i=>i.guardian?.id===id);
      check(o.cave && o.caveCd>0 && !o.caveExplored && state.trophies[id],'cooldown and seal saved');
      updateCaveCooldowns(121);
      nearIsl=o;toggleDock();
      check($('worldGuardian').disabled && !$('worldCave').disabled,'normal cave reopens after cooldown');
    },id);
    await reset();
  }
  await land(null,5);
  await explore();
};
