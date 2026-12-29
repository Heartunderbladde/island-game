module.exports=async({p,run})=>{
  await run(()=>{
    state.up.crew=15;state.res.food=100;
    // 在开阔海面留出 410 像素，避免绕过海岬的潜水逻辑影响计时。
    Object.assign(boat,{x:478,y:100,vx:0,vy:0});
    Object.assign(cam,{x:124,y:100-viewH()*.65});
    updateSeal(26);
    const v=sealVisit;
    check(v.phase==='swim' && v.x<cam.x,'off-screen arrival');
    const start={x:v.x,y:v.y};
    for(let i=0;i<20;i++)updateSeal(.05);
    check(Math.abs(Math.hypot(v.x-start.x,v.y-start.y)-82)<.01,'one second swim');
    const partial=savedSealVisit();
    let frames=20;
    while(v.phase==='swim' && frames<120){updateSeal(.05);frames++}
    check(frames===100 && sealNear(),'410 pixels in five seconds');
    restoreSealVisit({phase:'swim',x:partial.x,y:partial.y,age:partial.age});
    check(sealVisit.x===partial.x && sealVisit.age===partial.age,'old swim progress');
    save();
  });
  await p.reload();
  await run(()=>{
    const v=sealVisit;
    check(v?.phase==='swim' && v.age>=1 && v.x>=182 && !state.seal.fed,'resume without reward');
    const x=v.x;
    updateSeal(.5);
    check(Math.abs(v.x-x-41)<.01,'resumed speed');
    updateSeal(4);
    const food=state.res.food;
    check(sealNear() && interactSeal() && v.phase==='leave','feed after arrival');
    updateSeal(1.1);
    check(!sealVisit && state.seal.fed===1 && state.res.food===food-20,'one feeding');
  });
};
