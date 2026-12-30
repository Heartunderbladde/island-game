module.exports=async({run,pointAtEnemy,p})=>{
  await run(()=>{
    spawnPirate(boat);
    const raider=pirates.at(-1);
    Object.assign(raider,{x:boat.x+12,y:boat.y,target:boat,fireT:5});
    spawnMonster(boat);
    Object.assign(monster,{x:boat.x+14,y:boat.y,target:boat,state:'active',atkT:.06});
    boatStatus.tether={t:2,pirate:raider};
    bossStormT=4;
    Object.assign(state.items,{keg:2,medkit:2,fixkit:2});
    const before=dayTime;
    window.stepBattle=()=>{
      const raf=requestAnimationFrame,previous=last;
      try{window.requestAnimationFrame=()=>0; loop((last+.04)*1000)}
      finally{window.requestAnimationFrame=raf;last=previous}
    };
    stepBattle();
    check(boarding?.p===raider && before===dayTime,'tether stops remaining world tick');
    boarding.ours=makeBattleTeam([{idx:0},{idx:1},{idx:2}]);
    window.outside=()=>JSON.stringify([day,dayTime,weather,weatherT,pirateT,raider.x,raider.fireT,
      monster.x,monster.y,monster.atkT,monster.life,bossStormT,boatStatus,boat.x,boat.y,boat.hp,
      state.items,state.res,ships.map(s=>[s.x,s.y,s.hp]),crew.map(c=>[c.x,c.y,c.t])]);
    window.frozen=outside();
    for(let i=0;i<80;i++)stepBattle();
    check(boarding.t>1 && !boarding.result && outside()===frozen,'only battle advances');
  });
  await pointAtEnemy(1);
  await p.keyboard.press('2');
  await run(()=>{
    check(boarding.orders.length && outside()===frozen,'battle input only');
    boarding.enemies.forEach(f=>f.hp=0);
    stepBattle();
    for(let i=0;i<35;i++)stepBattle();
    check(boarding.result==='win' && boarding.resultT<.3 && outside()===frozen,'result clock only');
    const hp=boat.hp,storm=bossStormT,clock=dayTime,raider=boarding.p;
    while(boarding && boarding.resultT>0)stepBattle();
    check(!boarding && raider.retreat && dayTime===clock && boat.hp===hp,'settled without world tick');
    stepBattle();
    check(dayTime>clock && Math.abs(storm-bossStormT-.04)<1e-6 && boat.hp<hp,'single resumed tick and pending attack');
  });
};
