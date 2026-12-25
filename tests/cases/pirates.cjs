module.exports=async({run,shot})=>{
  await run(async()=>{
    await sailorAtlas.decode();
    const p={hp:100,kind:{id:'brig'},growth:.8};
    pirates.push(p);startBoarding(p);
    const b=boarding;
    b.intro=0;
    const [fighter,regular,gunner]=b.enemies;
    Object.assign(fighter,{x:120,y:12,atkT:.04});
    regular.growth=0;regular.y=38;
    Object.assign(gunner,{x:150,y:64,atkT:.04});
    b.ours=makeBattleTeam([{idx:0},{idx:1}]);
    Object.assign(b.ours[0],{x:111,y:12});
    Object.assign(b.ours[1],{x:110,y:64});
    updateBoarding(.05);
    check(piratePose(fighter,0,false).hook==='sweep' && fighter.lunge>0,'melee hook');
    const gun=piratePose(gunner,0,false);
    check(!gun.hook && gun.gun.phase==='fire','shared gun');
    b.orders=[fighter,gunner];drawBoarding(.2);
    for(const camp of [true,false]){
      const raider={x:cam.x+70,y:cam.y+60,seed:1,isCampPirate:camp,isRaider:!camp,growth:.9,
        hp:25,maxHp:30,aggro:true,atkT:1,target:{x:cam.x+80,y:cam.y+60}};
      drawRaider(raider,.1);
      check(piratePose(raider,.1,true).hook==='sweep','land hook');
      drawRaider(raider,.5);
      check(piratePose(raider,.5,true).hook==='rest','land recovery');
    }
    // Hold the impact frame while the browser captures the canvas.
    b.intro=0;
    updateBoarding=()=>{};
  });
  await shot('pirate-strike');
};
