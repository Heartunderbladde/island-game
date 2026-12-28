module.exports=async({p,run,shot})=>{
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    state.up.crew=15;state.res.food=180;
    updateSeal(26);
    check(sealVisit.phase==='swim','milestone approach');
    // Chrome emits a trusted visibilitychange before unloading the old page.
    document.addEventListener('visibilitychange',e=>{
      if(document.hidden&&e.isTrusted)sessionStorage.sealHidden=JSON.parse(localStorage.getItem(SAVE_KEY)).sealVisit?.phase;
    });
  });
  await p.reload();
  await run(()=>{
    check(sessionStorage.sealHidden==='swim'&&sealVisit,'hidden approach saved');
    window.assertWater=({x,y})=>{
      for(const o of islands){
        for(let j=-19;j<=19;j+=2)for(let i=-19;i<=19;i+=2){
          const k=o.shape?islandPixel(o,x+i,y+j):-1;
          check(!insideIsland(o,x+i,y+j)&&(k<0||o.shape.sea[k]),'coast clearance');
        }
      }
    };
    for(const o of islands){
      state.docked=o;
      const inland={x:o.x,y:o.y},shore=islandShorePoint(o,o.x,o.y,1);
      assertWater(sealWaterTarget(inland));
      assertWater(sealWaterTarget({x:shore.cx,y:shore.cy}));
    }
    state.docked=null;
    for(let i=0;i<100&&sealVisit.phase==='swim';i++){
      updateSeal(.1);assertWater(sealVisit);
    }
    check(sealNear(),'boat arrival');
    const old={x:boat.x,y:boat.y};
    Object.assign(boat,islandShorePoint(startingIsland,boat.x,boat.y,1));
    updateSeal(10);assertWater(sealVisit);
    check(sealNear(),'boat by coast');
    Object.assign(boat,old);updateSeal(10);updateSeal(1);
    // Sample the actual game canvas at two physical pixels per logical unit.
    window.sealFrame=(phase,age,t)=>{
      const v=sealVisit,before={...v};
      Object.assign(v,{phase,age});
      ctx.save();ctx.setTransform(2,0,0,2,0,0);
      const x=Math.round(v.x-cam.x),y=Math.round(v.y-cam.y);
      ctx.fillStyle='#071626';ctx.fillRect(x-25,y-28,50,34);
      drawSeal(t);
      const data=ctx.getImageData((x-25)*2,(y-28)*2,100,68).data;
      ctx.restore();Object.assign(v,before);
      return new Uint32Array(data.buffer);
    };
    const a=sealFrame('wait',1,0),pixel=(x,y)=>a[(56+y)*100+50+x];
    const snow=pixel(0,-30);
    check(a.filter(c=>c===snow).length>700&&(snow&255)>240,'round white face');
    check(pixel(-20,-35)!==snow&&pixel(-10,-35)===snow&&pixel(10,-35)===snow,'rounded crown');
    check(pixel(-7,-13)===pixel(1,-13)&&pixel(-7,-13)!==snow&&pixel(-3,-13)!==pixel(1,-13),'two muzzle lobes');
    check((pixel(-15,-21)&255)<40&&(pixel(9,-21)&255)<40,'bean eyes');
    check(pixel(-27,-6)===snow&&pixel(27,-6)===snow,'white flippers');
    for(const phase of ['swim','wait','pet','leave']){
      const b=sealFrame(phase,.6,.2),c=sealFrame(phase,.9,.5);
      check(b.some((px,i)=>px!==c[i])&&a.some((px,i)=>px!==b[i]),'motion '+phase);
    }
    render(0);
  });
  await shot('seal-model');
  await p.emulateMedia({reducedMotion:'reduce'});
  await run(()=>{
    const a=sealFrame('wait',.1,.2),b=sealFrame('wait',1,1);
    check(a.every((px,i)=>px===b[i]),'reduced motion');
  });
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.reload();
  await run(()=>{
    check(sealNear()&&!state.seal.fed,'restore wait');
    const food=state.res.food;
    interactSeal();interactSeal();
    check(state.res.food===food-20&&state.seal.fed===1,'charge once');
  });
  await p.reload();
  await run(()=>{
    check(!sealVisit&&state.seal.fed===1,'completed visit stays completed');
    day=2;dayTime=.65;state.relics.seal=1;state.seal=sealProgress({},state.relics);
    updateSeal(26);updateSeal(10);updateSeal(.05);
    dayTime=.999;updateTime(1);updateSeal(.05);
    check(sealNear()&&day===3&&interactSeal()&&sealVisit.phase==='pet','daily crosses midnight');
    save();
  });
  await p.reload();
  await run(()=>{
    check(sealVisit?.phase==='pet'&&state.relics.seal===1,'resume pet');
    const food=state.res.food;
    interactSeal();updateSeal(2);updateSeal(2);updateSeal(26);
    check(state.res.food===food+30&&state.seal.rewardDay===day&&!sealVisit,'daily reward once');
  });
  await p.reload();
  await run(()=>{
    dayTime=.06;updateSeal(26);
    check(!sealVisit&&state.seal.rewardDay===day&&state.relics.seal===1,'cannot replay reward');
  });
};
