module.exports=async({dock,run,shot})=>{
  await dock();
  await run(()=>{
    const o=state.docked;
    o.beasts=[];state.up.crew=30;
    state.tech.researched.fieldKitchen=state.tech.researched.rainCapture=true;
    for(const k in state.res)state.res[k]=3000;
    for(const type of ['distillery','kitchen','collector'])check(build(o,type),type);
    updateConstruction(2.1);o.garrison=3;syncGarrisonRoster();
    for(let i=0;i<1600&&!o.garrisonCrew.every(atProductionPost);i++)updateGWorkers(o,.05);
    const draw=drawStationTool;
    try{
      for(const w of o.garrisonCrew){
        check(atProductionPost(w),'staffed');
        cam.x=w.x-60;cam.y=w.y-60;w.seed=0;
        const samples=[];
        drawStationTool=pose=>{samples.push(pose);draw(pose)};
        for(const t of [0,1.2,2.3,2.4])drawGWorker(w,t);
        check(samples.map(a=>a.phase).join()==='approach,operate,return,approach','cycle');
        check(samples.every(a=>a.active&&a.hand[0]>=3&&a.hand[1]>=-6&&a.end.every(Number.isFinite)),'hand below face');
        check(String(samples[0].hand)!==String(samples[1].hand)&&String(samples[0].hand)===String(samples[3].hand),'return');
        state.res.wood=0;drawGWorker(w,1.2);
        check(samples.at(-1).active===(w.post.type==='distillery'),'only input recipes stop');
        state.res.wood=100;
        w.working=false;drawGWorker(w,1.2);
        check(samples.length===5&&!stationPose(w,1.2).active,'off duty');
        w.working=true;
      }
    }finally{drawStationTool=draw}
    $('dockPanel').style.display='none';render(2);
  });
  await shot('production-anim');
};
