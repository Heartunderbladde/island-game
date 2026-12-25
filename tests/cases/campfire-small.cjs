module.exports = async ({ run }) => {
  await run(()=>{
    const o=startingIsland;
    Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
    o.beasts=[];o.boss=null;pickups.length=0;
    dayTime=.3;state.up.crew=12;
    for(const k in o.res){
      o.res[k]=k==='wood'?1:0;
      o.max[k]=k==='wood'?50:0;
    }
    findNear();toggleDock();
    leaveGarrison();updateGarrison(.05);
    const ai=crew.filter(c=>!c.isCaptain);
    const seated=()=>ai.filter(c=>c.st==='wait' && c.campSeat && c.campAge>0);
    const players=()=>seated().filter(c=>c.ukulele);
    const working=()=>ai.filter(c=>c.st==='shore' || c.st==='gather' || c.st==='boat');
    const tick=()=>updateCrew(.05);
    const settle=()=>{
      for(let i=0;i<1600 && seated().length<10;i++) tick();
      check(seated().length===10 && players().length===2 && !o.res.wood,'ten resting after depletion');
    };
    tick();
    check(ai.length===10 && working().length===10 && !seated().length,'ordinary low stock before camp');
    const initial=state.res.wood;
    settle();
    check(state.res.wood===initial+1,'initial harvest delivered');
    const duo=players();
    regen(8);tick();
    const worker=working()[0];
    check(o.res.wood===1 && worker && !duo.includes(worker),'send non-player');
    const solo=()=>{
      check(working().length===1 && working()[0]===worker && !worker.campSeat,'one trip at a time');
      check(seated().length===9 && players().length===2 && duo.every(c=>c.ukulele),'nine remain with duet');
    };
    solo();
    refreshGatherers();tick();solo();
    for(let i=0;i<1000 && !worker.carry;i++){tick();solo()}
    check(worker.carry?.n===1 && !o.res.wood,'one gathered');
    for(let i=0;i<carryAmt();i++) regen(8);
    check(o.res.wood===carryAmt(),'exact carrying threshold during delivery');
    for(let i=0;i<1000 && worker.carry;i++){
      tick();
      if(worker.carry) solo();
    }
    check(state.res.wood===initial+2 && !worker.carry,'first refill delivered');
    tick();solo();
    settle();
    check(state.res.wood===initial+2+carryAmt(),'second refill delivered once');
    check(o.garrisonCrew[0].patrol && !o.garrisonCrew[0].campSeat,'patrol stays assigned');
    dayTime=.9;state.torchMode=false;
    regen(8);tick();
    check(seated().length===10 && !working().length,'no work at night without torches');
    const builders=ai.filter(c=>!c.ukulele);
    for(const c of builders) c.buildJob={};
    dayTime=.3;tick();
    check(working().length===1 && players().length===1 && seated().length===1 &&
      builders.every(c=>!c.campSeat && c.buildJob),'only musicians available, builders undisturbed');
    for(const c of builders) c.buildJob=null;
    settle();
    for(let i=0;i<=carryAmt();i++) regen(8);
    tick();
    check(working().length===10 && !ai.some(c=>c.campSeat || c.ukulele),'large stock resumes work');
    settle();
    regen(8);tick();
    check(working().length===1 && seated().length===9,'single worker after second depletion');
    o.beasts=[{...o.firePos,hp:100,aggro:true,isRaider:true}];tick();
    check(ai.every(c=>c.st==='fight' && !c.campSeat && !c.ukulele),'threat ends camp');
  });
};
