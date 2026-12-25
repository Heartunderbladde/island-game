module.exports=async({p,run})=>{
  await run(()=>{
    state.up.crew=8;
    state.housing.legacy=8;
    state.res.food=state.res.water=100;
    const dock=()=>{
      nearIsl=islands.find(o=>o.guardian?.id==='crab');
      nearIsl.beasts=[];
      boat.x=nearIsl.x+nearIsl.R+30;boat.y=nearIsl.y;
      toggleDock();
    };
    dock();
    const o=state.docked;
    const roll=(act)=>{
      const random=Math.random,draws=[.499,.5];
      Math.random=()=>draws.shift()??.9;
      try{act()}finally{Math.random=random}
      check(!draws.length,'both non-captains rolled');
    };
    const drop=()=>{
      const b=boarding;
      for(const f of b.ours)if(f.c.idx<=2)f.hp=0;
      return b;
    };
    const before=growthCost();
    state.equip[2]={weapon:makeGear('musket',2)};
    const survivor=crew[2],gun=crewWeapon(survivor);
    startCaveRun(o,crew.slice(0,4));
    caveRun.room='beast';enterCaveRoom();
    const b=drop();
    roll(()=>finishCaveBattle(true));
    check(crewCount()===7 && state.stats.crewLost===1 && crew.length===7 &&
      crew[1]===survivor && crewWeapon(survivor)===gun && survivor.battleWound && survivor.t===60 &&
      b.ours[3].c.idx===2 && !crew[0].battleWound,'cave mixed result, compacted slots');
    settleBattleFalls(b);
    const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
    check(saved.up.crew===7 && saved.battleWounds[1]===60 && !saved.caveRun && saved.stats.crewLost===1,
      'save once before leaving cave');
    check(growthCost().food===before.food-1 && growthCost().water===before.water-1,'cheaper next resident');
    settleCaveRun(false,'战斗超时');
    check(crew[2].caveRest && crew[2].t===8 && !survivor.caveRest,'only survivors rest');
    returnFromCave();
    state.items.medkit=1;useMedkit();
    check(survivor.st==='injured' && !availableFighters().some(f=>f.idx===1),'medkit cannot skip recovery');
    updateCrew(59.99);
    check(survivor.battleWound && survivor.st==='injured','full duration');
    updateCrew(.01);
    check(!survivor.battleWound && !['rest','injured'].includes(survivor.st) &&
      availableFighters().some(f=>f.idx===1),'immediate return');
    const cost=growthCost(),{food,water}=state.res;
    state.housing.growthT=29;updatePopulation(1);
    check(crewCount()===8 && state.res.food===food-cost.food && state.res.water===water-cost.water,'actual reduced cost');
    delete state.equip[1];
    chooseGuardianParty(o);$('partyFight').click();
    drop();
    roll(()=>finishGuardianFight(false));
    check(crewCount()===7 && state.stats.crewLost===2 && crew[1].battleWound && !crew[0].battleWound,'guardian mixed defeat');
    chooseGuardianParty(o);
    check(!$('partyList').querySelector('[value="1"]'),'guardian cannot reselect');
    $('partyCancel').click();
    undock();
    updateCrew(60);
    const pirate={kind:{id:'sloop'},x:boat.x,y:boat.y,hp:50};
    pirates.push(pirate);startBoarding(pirate);drop();
    roll(()=>endBoarding(true));
    check(crewCount()===6 && state.stats.crewLost===3 && !crew.length && state.battleWounds[1]===60 &&
      !availableFighters().some(f=>f.idx===1),'at sea mixed result');
    updateCrew(17);save();
  });
  await p.reload();
  await run(()=>{
    check(crewCount()===6 && state.stats.crewLost===3 && state.battleWounds[1]>42 &&
      state.battleWounds[1]<=43,'permanent losses and remaining seconds');
    nearIsl=islands.find(o=>o.guardian?.id==='crab');
    nearIsl.beasts=[];toggleDock();
    const hurt=crew[1];
    check(hurt.battleWound && hurt.t===state.battleWounds[1] && !crew[2].battleWound,'correct sailor after docking');
    updateCrew(hurt.t);
    check(!hurt.battleWound && !state.battleWounds[1] && !['rest','injured'].includes(hurt.st),'recovered on land');
    // A lethal hit must persist even if the tab closes before the result panel.
    startCaveRun(state.docked,crew.slice(0,3));
    caveRun.room='beast';enterCaveRoom();
    const b=boarding;
    b.intro=0;
    const victim=b.ours[1],enemy=b.enemies[0];
    victim.hp=1;
    Object.assign(enemy,{x:victim.x+3,y:victim.y,atkT:0,target:victim});
    const random=Math.random;Math.random=()=>.1;
    try{updateBoarding(.05)}finally{Math.random=random}
    check(!b.result && victim.casualty==='dead' && crewCount()===5,'mid-fight loss');
  });
  await p.reload();
  await run(()=>{
    check(!caveRun && crewCount()===5 && state.stats.crewLost===4,'mid-fight death persists');
    state.up.crew=3;
    const pirate={kind:{id:'sloop'},x:boat.x,y:boat.y,hp:50};
    pirates.push(pirate);startBoarding(pirate);
    for(const f of boarding.ours)f.hp=0;
    const random=Math.random;Math.random=()=>0;
    try{endBoarding(false)}finally{Math.random=random}
    check(crewCount()===1 && availableFighters()[0].idx===0 && state.stats.crewLost===6,'captain floor');
  });
};
module.exports.seed=75;
