module.exports=async({dock,run,p})=>{
  await dock();
  await run(()=>{
    const a=state.docked,b=islands.find(o=>o!==a && o.shape);
    state.up.crew=40;
    for(const k in state.res)state.res[k]=5000;
    buildDock(a);buildShip(a);
    const s=ships[0];
    check(setRoute(s,islands.indexOf(b),'stone','wood'),'route');
    check(cargoPanelHtml(a).includes('攒满 100 件才出航'),'batch instructions');
    undock();
    a.stock.stone=99;a.stock.water=200;b.stock.wood=110;
    const until=fn=>{
      for(let i=0;i<6500&&!fn();i++)updateCargoRoute(s,.1);
      check(fn(),'arrived');
    };
    until(()=>s.waitT>0);
    const {x,y}=s;
    for(let i=0;i<60;i++)updateCargoRoute(s,.1);
    check(s.leg==='toA'&&!s.cargo.stone&&a.stock.stone===99&&Math.hypot(s.x-x,s.y-y)<2,'99 waits even with return cargo');
    a.stock.stone++;
    until(()=>s.leg==='toB');
    check(s.cargo.stone===100 && !a.stock.stone,'load 100');
    b.stock.wood=99;
    until(()=>b.stock.stone===100);
    for(let i=0;i<60;i++)updateCargoRoute(s,.1);
    check(s.leg==='toB'&&!s.cargo.wood&&b.stock.wood===99,'return waits');
    check(cargoPanelHtml().includes('等待装货')&&cargoPanelHtml().includes('货舱上限 100 件'),'return pickup status');
    b.stock.wood+=10;
    until(()=>s.leg==='toA');
    check(s.cargo.wood===100&&b.stock.wood===9,'return limit');
    until(()=>a.stock.wood===100);
    s.captain=true;s.res1='all';s.res2=null;s.b=null;
    a.stock.wood=60;a.stock.water=39;
    for(let i=0;i<40;i++)updateCargoRoute(s,.1);
    check(!s.cargo.wood && a.stock.wood===60 && s.leg==='toA','mixed 99 waits');
    a.stock.water++;
    until(()=>s.leg==='toB');
    check(s.cargo.wood===60&&s.cargo.water===40,'mixed 100');
    // Simulate a save made under the old limit, en route with a partial load.
    Object.assign(s,{b,captain:false,res1:'stone',res2:null,cargo:{stone:9},waitT:0});
    a.stock.stone=99;
    save();
  });
  await p.reload();
  await run(()=>{
    const s=ships[0],{a,b}=s;
    check(s.cargo.stone===9 && b.stock.stone===100,'legacy cargo retained');
    for(let i=0;i<6500&&s.leg==='toB';i++)updateCargoRoute(s,.1);
    check(b.stock.stone===109 && s.leg==='toA' && !s.cargo.stone,'unload and empty return');
    check(!cargoPanelHtml().includes('等待装货'),'empty return needs no cargo');
    for(let i=0;i<6500;i++)updateCargoRoute(s,.1);
    check(s.leg==='toA' && a.stock.stone===99 && islandShorePoint(a,s.x,s.y,20).dist<3,'next trip waits at A');
  });
};
