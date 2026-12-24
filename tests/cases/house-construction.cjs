module.exports=async({run,dock})=>{
  await dock();
  await run(()=>{
    const o=state.docked;
    o.beasts=[];o.boss=null;
    state.up.crew=10;
    for(const k in state.res)state.res[k]=1000;
    state.tech.researched.carpentry=true;
    window.realBuildTick=updateConstruction;updateConstruction=()=>{};
    check(build(o,'house'),'build house');
    const b=o.buildings.find(x=>x.type==='house');
    check(b&&b.construction&&b.construction.age===0,'house construction job');
    realBuildTick(2.1);
    check(!b.construction&&!constructionJobs.size,'house construction finishes');
    upgradeBuilding(o,o.buildings.indexOf(b));
    check(b.level===2&&b.construction&&b.construction.age===0,'house upgrade job');
    realBuildTick(2.1);
    check(!b.construction&&!constructionJobs.size,'house upgrade finishes');
    updateConstruction=realBuildTick;
  });
};
