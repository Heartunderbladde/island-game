module.exports=async({dock,run,p})=>{
  await dock();
  await run(()=>{
    const a=state.docked,b=islands.find(o=>o!==a && o.shape);
    state.up.crew=40;
    for(const k in state.res)state.res[k]=5000;
    buildDock(a);buildShip(a);buildDock(b);buildShip(b);
    check(ships.length===2 && ships[0].name==='海燕号','launch two ships');
    undock();
    for(const s of ships)check(setRoute(s,islands.indexOf(b),'stone',null,islands.indexOf(a)),'launch');
    save();
  });
  for(const phase of ['new','loaded']){
    if(phase==='loaded')await p.reload();
    const rows=await run(()=>{
      check(ships.length===2 && ships.every(s=>s.state==='sail'),'routes');
      state.relics.chart=0;state.up.hull=1;
      check(!shipEquipOf('sails'),'standard sail');
      check(lineBoatClear(100,100,1000,100,10),'open sea');
      Object.assign(boat,{x:1000,y:100});
      const rows=[];
      for(const sail of [1,8])for(const wind of ['sunny','windE','windW']){
        state.up.sail=sail;weather=wind;
        const speeds=[];
        for(const s of ships)for(const mode of ['toB','toA','return','captain','docked']){
          const captain=mode==='captain'||mode==='docked',leg=mode==='toA'?'toA':'toB';
          state.docked=mode==='docked'?s.b:null;
          const target=captain?(state.docked||boat):mode==='return'?s.home:leg==='toA'?s.a:s.b;
          const samples=[];
          for(const frames of [10,30,60]){
            const port={x:1000,y:100};
            Object.assign(s,{x:100,y:100,captain,leg,state:mode==='return'?'return':'sail',waitT:0,
              voyage:{target,port,path:[{x:121,y:100},{x:132,y:100},port]}});
            for(let i=0;i<frames;i++)updateCargoRoute(s,1/frames);
            samples.push(Number(Math.hypot(s.x-100,s.y-100).toFixed(3)));
          }
          check(new Set(samples).size===1,'frame rate');
          speeds.push(samples[0]);
        }
        rows.push({sail,wind,speeds});
      }
      state.docked=null;
      for(const s of ships)Object.assign(s,{captain:false,leg:'toB',voyage:null});
      state.up.sail=1;save();
      return rows;
    });
    for(const {sail,wind,speeds} of rows){
      const expected=(sail===1?90:129.6)*({sunny:1,windE:1.25,windW:.75}[wind]);
      if(speeds.some(v=>Math.abs(v-expected)>.001))throw Error([phase,sail,wind,expected,speeds].join(' '));
    }
  }
  await run(()=>{
    weather='sunny';weatherT=60;
    const s=ships[0],port={x:1000,y:100};
    Object.assign(s,{x:100,y:100,voyage:{target:s.b,port,path:[port]}});
    toggleGearPanel();
  });
  await p.waitForTimeout(150);
  await run(()=>{
    check(gearOpen && ships[0].x===100,'pause freezes cargo');
    toggleGearPanel();openBigMap();
    check($('bigMap').open,'chart opened');
    window.cruiseTime=0;
    const move=updateCargoRoute;
    updateCargoRoute=(s,dt)=>{
      if(s===ships[0])cruiseTime+=dt;
      move(s,dt);
    };
  });
  await p.waitForFunction(()=>window.cruiseTime>=.1);
  await run(()=>{
    check(Math.abs(ships[0].x-100-90*cruiseTime)<.01,'chart keeps world speed');
    closeBigMap();
  });
};
