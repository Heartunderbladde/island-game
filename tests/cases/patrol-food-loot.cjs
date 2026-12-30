module.exports=async({run,dock})=>{
  await dock();
  await run(()=>{
    suppressSave=true;
    const o=state.docked;
    o.beasts=[];o.boss=null;o.deferredBeasts=[];
    state.up.crew=12;
    for(const k in state.res)state.res[k]=500;
    check(build(o,'ranch'),'production');updateConstruction(2.1);
    o.garrison=3;syncGarrisonRoster();
    const [worker,a,b]=o.garrisonCrew;
    const step=(n=1)=>{for(let i=0;i<n;i++)updateGWorkers(o,.05)};
    const all=()=>pickups.filter(p=>p.isl===o && p.kind==='meat');
    const total=()=>all().reduce((sum,p)=>sum+p.amount,0);
    const drain=()=>{
      for(let i=0;i<1800 && all().length;i++){
        step();
        check(!a.meatTarget || b.meatTarget!==a.meatTarget,'no duplicate claims');
      }
      check(!all().length,'all reachable drops collected');
    };
    // 选深处落点，保留真实死亡偏移、掉落数量和装备生成。
    const deep=o.buildSites.filter(p=>Array.from({length:16},(_,i)=>i*Math.PI/8)
      .every(t=>insideIsland(o,p.x+21*Math.cos(t),p.y+21*Math.sin(t))));
    const far=deep.sort((p,q)=>Math.hypot(q.x-b.x,q.y-b.y)-Math.hypot(p.x-b.x,p.y-b.y))[0];
    check(far && Math.hypot(far.x-b.x,far.y-b.y)>30,'real route');
    const death=flags=>beastDeath(o,{x:far.x,y:far.y,hp:0,...flags});
    const food=state.res.food,stock=o.stock.food;
    death({});
    const [pk]=all(),amount=total();
    check(amount>=2 && amount<=3 && all().length===1,'ordinary drop');
    a.st='rest';step();a.st='work';step();
    check(b.meatTarget===pk && !a.meatTarget,'keep second patrol reservation');
    b.repair={};step();
    check(a.meatTarget===pk && !b.meatTarget && state.res.food===food,'repair releases');
    b.repair=null;
    o.beasts=[{x:far.x,y:far.y,isRaider:true,hp:50}];
    updateGarrison(.05);
    check(a.st==='fight' && !a.meatTarget && pickups.includes(pk),'raid first');
    o.beasts=[];updateGarrison(.05);
    check(a.st==='rest' && !a.meatTarget,'rest first');
    for(const g of o.garrisonCrew)g.hp=crewMaxHp(g);
    updateGarrisonCombat(o,3);
    // 暂时封住这条路，恢复后必须从巡逻中重新选中同一份掉落。
    b.st='rest';
    const route=landRoute;
    try{
      landRoute=(island,g,x,y,...args)=>x===pk.x && y===pk.y?null:route(island,g,x,y,...args);
      step(15);
      check(!a.meatTarget && pickups.includes(pk) && state.res.food===food,'temporarily unreachable');
    }finally{landRoute=route}
    drain();b.st='work';
    check(state.res.food===food+amount && o.stock.food===stock,'shared food exactly once');
    undock();
    death({isBoss:true});
    check(all().length===4,'island boss');
    death({isFinal:true,isBoss:true});
    check(all().length===12,'final boss');
    const loot=total(),atSea=state.res.food;
    for(const kind of ['food','wood'])dropPickup(o,a.x,a.y,kind,50);
    const keep=pickups.filter(p=>p.kind!=='meat');
    drain();step(400);
    check(keep.every(p=>pickups.includes(p)) && atProductionPost(worker),'non-animal items and production untouched');
    check(o.stock.food===stock+loot && state.res.food===atSea,'remote ledger');
    collectPickup(pk,o);
    check(o.stock.food===stock+loot,'stale claim cannot double credit');
  });
};
