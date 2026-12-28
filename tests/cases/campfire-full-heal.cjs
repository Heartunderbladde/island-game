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
    const [a,b]=seated();
    b.st='rest';b.t=0;
    for(const c of [a,b])c.hp=crewMaxHp(c)*.61;
    for(let i=0;i<Math.ceil(crewMaxHp(b)*5)+20;i++){
      const prev=[a.hp,b.hp];tick();
      for(const [j,c] of [a,b].entries()){
        check(Math.abs(c.hp-Math.min(crewMaxHp(c),prev[j]+.1))<1e-6,'two per second');
        if(c===b&&c.hp<crewMaxHp(c))check(c.st==='rest'&&c.campSeat,'stay until full');
      }
    }
    a.hp--;a.t=3;b.st='rest';b.hp=crewMaxHp(b)*.7;b.t=0;
    o.res.wood=50;const hp=a.hp;tick();
    check(!a.campSeat&&a.hp===hp&&b.st!=='rest','off fire');
  });
};
