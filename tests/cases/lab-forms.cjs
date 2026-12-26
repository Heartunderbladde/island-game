module.exports=async({dock,run})=>{
  await dock();
  await run(()=>{
    const o=state.docked;
    state.up.crew=20;
    for(const k in state.res)state.res[k]=5000;
    check(build(o,'laboratory') && startResearch('carpentry'),'build and research');
    updateResearch(5);
    const b=o.buildings.at(-1),heights=[],progress=state.tech.progress;
    // Measure painted pixels in world units, including both bars and the scaffold.
    function paint(){
      const rect=ctx.fillRect,draw=drawBuilding,label=worldLabel;
      const fills=[],layers=[],labels=[];
      ctx.fillRect=function(x,y,w,h){
        fills.push([this.fillStyle,y,w,h]);
        return rect.apply(this,arguments);
      };
      drawBuilding=function(...args){layers.push(args[4]);return draw(...args)};
      worldLabel=function(...args){labels.push(args[0]);return label(...args)};
      try{
        if(b.construction)drawWorksite(o,b,80,100,1);
        else drawBuilding(80,100,b.type,1,b.level);
        drawBuildingHealth(80,100,b);drawLabProgress(80,100,b);
      }finally{ctx.fillRect=rect;drawBuilding=draw;worldLabel=label}
      const health=fills.find(f=>f[0]==='#401d20')[1];
      const bar=fills.find(f=>f[0]==='#8fd3ff' && f[3]===3 && f[2]===8);
      check(bar && bar[1]+5<health,'research track above health');
      return {layers,labels,health,top:Math.min(...fills.map(f=>f[1]))};
    }
    for(let lv=1;lv<=4;lv++){
      if(lv>1)upgradeBuilding(o,o.buildings.indexOf(b));
      check(b.construction?.hits===0 && constructionJobs.has(b.construction),'scaffold '+lv);
      const start=paint();
      check(start.labels.includes(lv===1?'建造中':'升级中') && start.layers[0]===(lv===1?1:lv-1),'old stage');
      updateConstruction(1.25);
      check(b.construction.hits===1 && paint().layers.at(-1)===lv,'walls');
      updateConstruction(.52);
      check(b.construction.hits===2 && paint().layers.join()===String(lv),'roof');
      updateConstruction(.3);
      const finished=paint();
      check(!b.construction && !finished.labels.length && finished.health+5<100+finished.top,'clear bars');
      heights.push(-finished.top);
      check(state.tech.progress===progress && labPower()===1+(lv-1)*.35,'research unchanged');
    }
    check(heights.join()==='18,30,33,46','distinct painted roofs '+heights);
  });
};
