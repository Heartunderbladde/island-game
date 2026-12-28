// Browser regression case: crew-land.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, dock, width } = ctx;
  await run(() => {
    state.up.crew = 8;
  });
  await dock();
  await p.waitForTimeout(80);
  await run(() => {
    const o = state.docked;
    check(crew.length === 8, "crew count");
    spreadIslandPeopleVisuals();
    for (const c of crew) {
      check(insideIsland(o, c.x, c.y), "crew logical off land " + c.idx);
      check(
        insideIsland(o, c._visX ?? c.x, c._visY ?? c.y),
        "crew drawn off land " + c.idx,
      );
    }
    // 登陆时附近野兽可能刚把船长切到 fight。清场后等正常帧恢复，再测试套索。
    o.beasts=[];
  });
  await p.waitForFunction(()=>captainUnit()?.st==='shore',null,{timeout:3000});
  await run(()=>{
    const o=state.docked,c=captainUnit();
    crates.length=0;
    $('dockPanel').style.display='none';
    const q=spawnCrate(c.x+60,c.y,2);
    Object.assign(q,{vx:0,vy:0,gear:null,sgear:null,item:null,loot:{wood:7}});
    c.aboard=true;check(!castLasso(),'not ashore');c.aboard=false;
    q.shore=o;check(!castLasso(),'shore chest');delete q.shore;
    q.x=c.x+90;check(!castLasso(),'range');
    q.x=c.x+60;
    check(castLasso() && !castLasso() && !captainAttack(),'exclusive action');
    const x=c.x;
    keys.KeyD=true;updateCaptainAshore(c,o,.05);keys.KeyD=false;
    check(c.x===x && c.st==='lasso','movement locked');
    c.hp--;updateCrates(.05);c.hp++;
    check(!activeLasso && !q.lasso && captainControllable(),'interrupted');
    castLasso();q.x=c.x+100;updateCrates(.05);
    check(!activeLasso && !q.lasso,'range lost');
    q.x=c.x+60;castLasso();q.life=.01;updateCrates(.05);
    check(!activeLasso && !crates.includes(q),'expired');
    q.life=60;crates.push(q);castLasso();crates.pop();updateCrates(.01);
    check(!activeLasso && captainControllable(),'target removed');
    crates.push(q);
    // 从陆地向海面找一个远离主船的测试点。
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,x=c.x+62*Math.cos(a),y=c.y+62*Math.sin(a);
      if(!insideIsland(o,x,y) && Math.hypot(boat.x-x,boat.y-y)>30){q.x=x;q.y=y;break}
    }
  });
  await p.keyboard.press('f');
  await run(()=>{
    const c=captainUnit(),q=crates[0];
    check(q.lasso && activeLasso?.box===q,'F key');
    const before=state.res.wood,d=Math.hypot(q.x-c.x,q.y-c.y),x=boat.x,y=boat.y;
    boat.x=q.x;boat.y=q.y;
    updateCrates(.1);
    check(crates.includes(q)&&state.res.wood===before,'no ship pickup while hooked');
    boat.x=x;boat.y=y;
    while(activeLasso && activeLasso.age<1.35)updateCrates(.05);
    check(Math.hypot(q.x-c.x,q.y-c.y)<d && crates.includes(q),'visible pull');
    updateCrates(.5);updateCrates(.5);
    check(!crates.includes(q)&&state.res.wood===before+7&&captainControllable(),'once');
    q.x=c.x+54;q.y=c.y+8;crates.push(q);
  });
  const point=await run(()=>{
    const r=canvas.getBoundingClientRect(),q=crates[0];
    return {x:r.left+(q.x-cam.x)*r.width/viewW(),y:r.top+(q.y-cam.y)*r.height/viewH()};
  });
  if(width===390) await p.touchscreen.tap(point.x,point.y);
  else await p.mouse.click(point.x,point.y);
  await run(()=>{
    check(!!activeLasso,'direct mouse or touch cast');
    const wood=state.res.wood;
    updateCrates(2);
    check(!activeLasso && state.res.wood===wood+7,'direct payout');
    captainUnit().atkT=0;
  });
  await p.keyboard.down('Space');
  await run(()=>{
    const c=captainUnit();
    updateCaptainAshore(c,state.docked,.01);
    check(c.atkT>0,'space attack resumes');
    c.atkT=0;
  });
  await p.keyboard.up('Space');
  if(width!==390){
    await p.mouse.click(point.x,point.y);
    await run(()=>check(captainUnit().atkT>0,'normal click attack'));
  }
  await run(()=>{
    undock();
    const o=startingIsland,t=o.shape;
    for(let i=0;i<8;i++){
      const dx=Math.cos(i*Math.PI/4),dy=Math.sin(i*Math.PI/4);
      const dot=p=>dx*(p.x-o.x)+dy*(p.y-o.y);
      const edge=t.shore.map(k=>islandCellPoint(o,k)).reduce((a,b)=>dot(a)>dot(b)?a:b);
      boat.x=edge.x+dx*18;boat.y=edge.y+dy*18;
      findNear();
      check(nearIsl===o,'near coast '+i);
      toggleDock();
      check(state.docked===o && !maskContact(o,boat.x,boat.y,10),'safe berth '+i);
      const lp=crewLanding(o);
      check(t.main[islandPixel(o,lp.x,lp.y)] && Math.hypot(lp.x-edge.x,lp.y-edge.y)<26,'same shore '+i);
      check(crew.every(c=>insideIsland(o,c.x,c.y) && Math.hypot(c.x-lp.x,c.y-lp.y)<24),'local crew '+i);
      o.landingPos=o.jetty.landing;
      const restored=crewLanding(o);
      check(Math.hypot(restored.x-boat.x,restored.y-boat.y)<30,'stale landing');
      undock();
    }
    boat.x=o.x+o.R+100;boat.y=o.y;
    findNear();toggleDock();
    check(!nearIsl && !state.docked,'too far');
    const lake=islands.find(a=>a.shape?.land.some((v,k)=>!v&&!a.shape.sea[k]));
    const k=lake.shape.land.findIndex((v,j)=>!v&&!lake.shape.sea[j]);
    Object.assign(boat,islandCellPoint(lake,k));
    findNear();toggleDock();
    check(!nearIsl && !state.docked && !maskPlayerBerth(lake,boat.x,boat.y),'no inland lake');
  });
  await run(async()=>{
    const o=startingIsland;
    await sailorAtlas.decode();
    Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
    o.beasts=[];o.boss=null;pickups.length=0;
    state.up.crew=12;
    findNear();toggleDock();
    leaveGarrison();updateGarrison(.05);
    const ai=crew.filter(c=>!c.isCaptain);
    check(ai.length===10 && o.garrisonCrew[0].patrol,'ten free plus patrol');
    const tick=n=>{for(let i=0;i<n;i++) updateCrew(.05)};
    tick(3);
    check(crew.every(c=>!c.campSeat),'work before rest');
    for(const k in o.res)o.res[k]=0;
    refreshGatherers();
    for(let i=0;i<1400 && !ai.every(c=>c.campAge>1);i++)tick(1);
    check(ai.every(c=>c.campAge>1 && c.st==='wait' && !c.carry && insideIsland(o,c.x,c.y) &&
      Math.hypot(c.x-o.firePos.x,c.y-o.firePos.y)<34),'ten gathered');
    check(!captainUnit().campSeat && !o.garrisonCrew[0].campSeat,'no captain or patrol');
    const players=()=>ai.filter(c=>c.ukulele).map(c=>c.idx);
    const duo=players();
    tick(20);
    check(duo.length===2 && duo.join()===players().join(),'stable duet');
    check(ai.every(c=>ai.every(b=>b===c || Math.hypot(b.x-c.x,b.y-c.y)>17)),'separate seats');
    const before={x:cam.x,y:cam.y},paint=paintCaptainPastime;
    let instruments=0;
    try{
      cam.x=o.firePos.x-90;cam.y=o.firePos.y-90;
      spreadIslandPeopleVisuals();
      paintCaptainPastime=(ctx,pose,frame)=>{
        if(pose.action==='ukulele')instruments++;
        paint(ctx,pose,frame);
      };
      drawIsland(o,1);for(const c of ai)drawCrew(c,1);
      check(instruments===2,'only two instruments drawn');
    }finally{paintCaptainPastime=paint;Object.assign(cam,before)}
    ai[0].st='explore';ai[0].hidden=true;
    ai[1].hp--;ai[2].buildJob={};
    tick(1);
    check(ai[1].campSeat && [ai[0],ai[2]].every(c=>!c.campSeat && !c.ukulele),'busy excluded, low hp seated');
    o.res.wood=8;tick(1);
    check(!ai.some(c=>c.campSeat || c.ukulele) && ai[4].pick==='wood','resources return');
    o.res.wood=0;refreshGatherers();tick(2);
    check(ai[4].campSeat,'rest again');
    o.beasts=[{...o.firePos,hp:100,aggro:true,isRaider:true}];tick(1);
    check(!ai.some(c=>c.campSeat || c.ukulele) && ai[4].st==='fight','danger interrupts');
  });
};
