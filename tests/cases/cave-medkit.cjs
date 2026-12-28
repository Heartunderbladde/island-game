module.exports=async ({p,run,width,shot})=>{
  const click = require('../cave-actions.cjs').caveClick(p,width);
  await run(()=>{
    const plan=(...seq)=>caveRooms(()=>seq.shift()).join();
    check(plan(.499,.5,.75)==='beast,chest,merchant,boss' &&
      plan(.49,.49,.49,.5)==='beast,beast,merchant,boss','room thresholds and cap');
    check(Array.from({length:100},(_,i)=>plan(i/100,.9,.9)).filter(r=>r.startsWith('beast')).length===50,'50%');
    check(Object.values(CAVE_BEASTS).map(b=>[b.hp,b.atk].join('/')).join()==='11/2,20/3,14/3,78/6','stats');
  });
  for(const guardian of [false,true]){
    if(guardian)await p.reload();
    await run(()=>{
      state.up.crew=8;state.items.medkit=2;
      nearIsl=islands.find(o=>o.guardian?.id==='crab');
      nearIsl.beasts=[];
      Object.assign(boat,islandShorePoint(nearIsl,nearIsl.x+nearIsl.R+30,nearIsl.y,18));
      toggleDock();
      caveRooms=()=>['beast','chest','merchant','boss'];
    });
    await click(guardian?'#worldGuardian':'#worldCave');
    await p.keyboard.press('1');
    await click('#partyFight');
    if(!guardian)await click('[data-cave="skip"]');
    await run(()=>{
      boarding.intro=100;
      const team=boarding.ours;
      check(team.length===5 && $('caveMedkit').disabled && state.items.medkit===2,'full, party input protected');
      useMedkit();check(state.items.medkit===2,'full no-op');
      crew.at(-1).hp=1;
      window.outside=crew.map(c=>c.hp).join();
      team[1].hp=0;team[0].hp=team[2].hp=1;
      window.verifyHeal=n=>{
        check(team.every((f,i)=>f.hp===(i===1?0:f.maxHp)) && crew.map(c=>c.hp).join()===outside,'only survivors');
        check(state.items.medkit===n && JSON.parse(localStorage.getItem(SAVE_KEY)).items.medkit===n &&
          $('caveMedkit').disabled && $('caveMedkit').textContent.endsWith(String(n)),'save and disable '+n);
      };
    });
    await p.keyboard.press('1');
    await run(()=>{verifyHeal(1);boarding.ours[3].hp=1});
    await shot(guardian?'guardian-medkit':'cave-medkit');
    await click('#caveMedkit');
    await run(()=>{
      verifyHeal(0);boarding.ours[3].hp=1;
      useMedkit();check(boarding.ours[3].hp===1 && $('caveMedkit').disabled,'empty');
      if(boarding.cave){
        finishGuardianFight(false);
        check($('caveMedkit').hidden && JSON.parse(localStorage.getItem(SAVE_KEY)).items.medkit===0,'settled');
      }
    });
  }
};
module.exports.seed=75;
