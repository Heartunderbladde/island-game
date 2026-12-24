// 同岛 100 人。检查显示锚点和实际绘制次数，不依赖机器帧率。
module.exports=async({run,dock})=>{
  await run(()=>{state.up.crew=100});
  await dock();
  await run(async()=>{
    await sailorAtlas.decode();
    const o=state.docked;
    o.beasts=[];o.boss=null;o.deferredBeasts=[];
    o.garrison=60;
    syncGarrisonRoster();syncMainCrewRoster();
    const people=crew.concat(o.garrisonCrew);
    check(crew.length===40 && people.length===100,'40 crew + 60 garrison');
    const {x,y}=o.campPos;
    cam.x=Math.round(x-viewW()/2);cam.y=Math.round(y-viewH()/2);
    // 同一点出发，保证在镜头内并触发密集排位。
    for(const p of people)Object.assign(p,{x,y,hidden:false,aboard:false});
    spreadIslandPeopleVisuals();
    const spot=p=>[p._visX,p._visY].join(',');
    const original=people.map(spot);
    check(new Set(original).size===100,'distinct visual slots');
    check(people.every(p=>p.x===x && p.y===y && insideIsland(o,p._visX,p._visY)),
      'land anchors without logical changes');
    const paint=paintSailor,draws=[];
    try{
      paintSailor=(c,idx,...args)=>{
        draws.push(idx);
        return paint(c,idx,...args);
      };
      render(1);
    }finally{paintSailor=paint}
    check(draws.length===100 && new Set(draws).size===100,'each person drawn once');

    // 一人移动、一人切换工作阶段，其余站位不得被挤到另一圈。
    const mover=crew[1],worker=o.garrisonCrew.at(-1);
    for(let i=0;i<90;i++){
      worker.repair=i%2?{phase:'fix'}:null;
      const vx=mover._visX,vy=mover._visY;
      mover.x=x+Math.sin(i*.1)*6;
      spreadIslandPeopleVisuals();
      check(Math.hypot(mover._visX-vx,mover._visY-vy)<2,'continuous motion');
      check(people.every((p,j)=>p===mover || spot(p)===original[j]),'no reshuffle');
    }
    worker.repair=null;
    const previous=people.map(spot),cx=cam.x;
    cam.x+=2000;
    spreadIslandPeopleVisuals();
    cam.x=cx;
    spreadIslandPeopleVisuals();
    check(people.every((p,j)=>spot(p)===previous[j]),'stationary slots survive panning');
    mover.hidden=true;
    spreadIslandPeopleVisuals();
    check(mover._visX==null && mover._visY==null,'hidden slot released');
    mover.hidden=false;
    spreadIslandPeopleVisuals();
    previous[1]=spot(mover);
    // 实际沿岸巡逻，船上编制保持静止。
    for(let i=0;i<240;i++){
      updateGWorkers(o,.05);
      spreadIslandPeopleVisuals();
      check(crew.every((c,j)=>spot(c)===previous[j]),'patrol cannot move waiting crew');
      check(people.every(p=>insideIsland(o,p._visX??p.x,p._visY??p.y)),'patrol stays on land');
    }
  });
};
