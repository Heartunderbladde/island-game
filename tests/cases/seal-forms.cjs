module.exports=async({p,run,width,shot})=>{
  await run(()=>{
    state.up.crew=25;
    state.res.food=300;
    state.seal={fed:0,earned:3};
    save();
  });
  await p.reload();
  await run(()=>{
    check(!state.seal.gone&&state.seal.refusals===0,'legacy default');
    Object.assign(boat,islandShorePoint(startingIsland,startingIsland.x,startingIsland.y,12));
    findNear();
    updateSeal(26);updateSeal(10);
    check(sealNear()&&nearIsl===startingIsland&&sealPose(sealVisit).form===0,'ready to dock');
  });
  await p.keyboard.press('e');
  await run(()=>{
    check(state.docked===startingIsland&&!state.seal.fed,'E docks');
    updateSeal(10);
    check(sealNear(),'still nearby');
  });
  await p.keyboard.press('e');
  await run(()=>check((rally.active||!state.docked)&&!state.seal.fed,'E departs'));
  await p.waitForFunction(()=>!state.docked&&sealNear());
  await shot('seal-controls');
  await p.keyboard.press('q');
  await run(()=>{
    const v=sealVisit;
    check(v.phase==='reject'&&state.seal.refusals===1,'Q refuses');
    window.poseAt=t=>{
      sealVisit.age=sealVisit.duration*t;
      drawSeal(0);
      return sealPose(sealVisit);
    };
    check(poseAt(.1).action==='cry'&&poseAt(.7).action==='break','tears then broken heart');
    window.returnSeal=()=>{
      updateSeal(4);updateSeal(26);updateSeal(10);
      check(sealNear(),'returns');
    };
    returnSeal();
    window.beforeFeed=state.res.food;
  });
  await p.keyboard.press('r');
  await p.keyboard.press('r');
  await run(()=>{
    check(state.seal.fed===1&&state.seal.refusals===0&&beforeFeed-state.res.food===20,'R once and reset');
    for(const [t,name] of [[.1,'throw'],[.3,'catch'],[.42,'chew'],[.6,'grow'],[.9,'happy']])
      check(poseAt(t).action===name,name);
    check(poseAt(.1).form===0&&poseAt(.6).form>0&&poseAt(.6).form<1&&poseAt(.9).form===1,'rounded gradually');
    returnSeal();
  });
  const press=id=>width===390?p.tap(id):p.click(id);
  await press('#sealAction');
  await run(()=>{
    check(state.seal.fed===2&&poseAt(.95).form===2,'plump');
    returnSeal();
  });
  for(let i=1;i<=3;i++){
    await press('#sealReject');
    await p.evaluate(i=>{
      check(state.seal.refusals===i&&state.seal.gone===(i===3),'refusal '+i);
      if(i<3)returnSeal();
    },i);
  }
  await p.reload();
  await run(()=>{
    updateSeal(99);day++;updateSeal(99);
    check(state.seal.fed===2&&state.seal.gone&&!sealVisit,'permanent');
  });
};
