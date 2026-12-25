module.exports=async ({run})=>{
  await run(()=>{
    for(const o of islands.filter(o=>o.pirateBase)){
      const b=o.beasts[0];
      const shore=fortWorld(o,705,449);
      const targets=[shore,fortWorld(o,944,496),fortWorld(o,48,496),fortWorld(o,512,432)];
      const start=fortWorld(o,208,496);
      Object.assign(b,start,{homeX:start.x,homeY:start.y,route:null});
      function step(defenders){
        const {x,y}=b;
        updateCampPirateGuard(o,b,defenders,.05);
        check(Math.hypot(b.x-x,b.y-y)<=b.raidSpeed*.05+.001,'no warp');
        check(!b.crossing && insideIsland(o,b.x,b.y),'guard walked over harbour');
      }
      for(const pos of targets){
        const enemy={...pos,hp:999,isCaptain:true};
        for(let i=0;i<1300 && Math.hypot(b.x-pos.x,b.y-pos.y)>6;i++) step([enemy]);
        check(Math.hypot(b.x-pos.x,b.y-pos.y)<=6,'reach across port and bridges');
      }
      const water={...fortWorld(o,512,480),hp:100};
      for(let i=0;i<1300;i++) step([water]);
      check(!b.target && Math.hypot(b.x-start.x,b.y-start.y)<26,'ignore water, return and patrol');
    }
  });
};
