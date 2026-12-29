module.exports=async({p,run,shot})=>{
  await run(()=>{
    check(!randomRelicAvailable('penguin')&&!state.relics.penguin,'exclusive');
    Object.assign(boat,{x:350,y:150,vx:0,vy:0});
    state.relics.chart=1;weather='windE';
    window.cruise=shipCruiseSpeed()*windSpeedMul(1,0);
    window.baseline=[cargoCruiseSpeed(),ordinaryCannonSpeed(1),maxSpeed(),cannonCd(),windSpeedMul(1,0)];
  });
  await p.keyboard.down('d');
  await run(()=>{
    window.sailFrames=n=>{
      while(n-->0){findNear();updateAutoNav(.05);updateBoat(.05)}
    };
    sailFrames(220);
    check(Math.abs(boat.vx-cruise)<.01&&!penguinSailTime&&!penguinLeap,'baseline');
    state.relics.penguin=1;
    let prev=1;
    for(let i=1;i<=200;i++){
      sailFrames(1);
      const m=penguinSpeedMul();
      check(m>=prev&&m<=1.3&&m-prev<.003,'smooth');
      if(i===100)check(Math.abs(m-1.15)<.002&&boat.vx>cruise*1.1,'midway');
      prev=m;
    }
    check(prev===1.3&&penguinLeap&&boat.vx>cruise*1.29,'ten seconds');
    const first=penguinLeap;
    sailFrames(29);check(!penguinLeap,'splash gone');
    sailFrames(51);
    check(penguinLeap&&penguinLeap!==first&&Math.abs(boat.vx-cruise*1.3)<.01,'repeated leap and cap');
    check(JSON.stringify(baseline)===JSON.stringify([cargoCruiseSpeed(),ordinaryCannonSpeed(1),maxSpeed(),cannonCd(),windSpeedMul(1,0)]),'unchanged shared stats');
    updateHUD();
    check($('penguinSpeed').textContent.includes('企鹅加速 130%'),'status');
    const n=crew.length+ships.length+pirates.length+crates.length;
    for(const age of [.1,.5,1.04]){
      penguinLeap.age=age;
      drawPenguinLeap();
    }
    check(n===crew.length+ships.length+pirates.length+crates.length&&!monster,'visual only');
    penguinLeap.age=.35;
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    check(!('penguinLeap' in d)&&!('penguinSailTime' in d),'no transient save');
  });
  await shot('penguin-leap');
  await p.keyboard.up('d');
  await p.reload();
  await run(()=>{
    check(state.relics.penguin===1&&penguinSpeedMul()===1&&!penguinLeap,'load reset');
    Object.assign(boat,{x:300,y:110,vx:0,vy:0});weather='sunny';
    check(setAutoNavDestination(3900,110,0,false),'start auto');
    for(let i=0;i<225;i++){findNear();updateAutoNav(.05);updateBoat(.05)}
    check(autoNav&&penguinSpeedMul()===1.3&&boat.vx>shipCruiseSpeed()*1.29,'auto boost');
    monster={state:'active',target:boat};updateBoat(.05);monster=null;
    check(penguinSpeedMul()===1&&!penguinLeap,'combat');
    updateBoat(.05);check(penguinSailTime>0,'resume');
    cancelAutoNav(true);
    for(let i=0;i<100;i++)updateBoat(.05);
    check(!penguinSailTime,'coast to a stop');
  });
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.keyboard.down('d');
  await run(()=>{
    for(let i=0;i<210;i++)updateBoat(.05);
    check(penguinSpeedMul()===1.3&&!penguinLeap,'reduced motion');
    nearIsl=startingIsland;toggleDock();
    check(state.docked===startingIsland&&penguinSpeedMul()===1,'immediate dock reset');
  });
  await p.keyboard.up('d');
};
