module.exports=async({dock,p,width,run})=>{
  await dock();
  const touch=width===390;
  const click=async s=>touch?p.locator(s).tap():p.locator(s).click();
  await run(()=>{
    const area=o=>o.shape.cells.length*o.islandScale**2;
    const o=state.docked=islands.filter(o=>o.shape && o.buildSites.some(s=>s.type==='lumber'))
      .sort((a,b)=>area(b)-area(a))[0];
    window.moveIndex=islands.indexOf(o);
    Object.assign(boat,o.jetty.raw);
    for(const c of crew)Object.assign(c,o.jetty.landing);
    o.beasts=[];o.boss=null;state.up.crew=110;
    for(const k in state.res)state.res[k]=5000;
    for(const k of ['carpentry','fieldKitchen','rainCapture','medicine','lighthouse'])state.tech.researched[k]=true;
    for(const type of ['lumber','house','laboratory','kitchen','collector','clinic','beacon'])check(build(o,type),type);
    buildWorkshop(o,'smithy');buildWorkshop(o,'armory');
    check(!movableBuilding(o,o.buildings[1]),'construction');
    updateConstruction(3);
    const b=o.buildings[2];upgradeBuilding(o,2);updateConstruction(3);
    b.ruined=true;check(!movableBuilding(o,b),'ruins');b.ruined=false;
    updateDockPanel(true);
    check(!document.querySelector('[data-move="0"]')&&!movableBuilding(o,o.buildings[0]),'slot fixed');
    check(!movableBuilding(o,'dock'),'dock fixed');
    const q=o.buildings[3];
    o.garrison=1;syncGarrisonRoster();
    const w=o.garrisonCrew[0];w.assignment=q;syncGarrisonDuties(o);
    for(let j=0;j<1500&&!w.working;j++)updateGWorkers(o,.05);
    check(w.post===q&&w.working,'staff kitchen');
    window.moveWorker=w;
    window.movedPositions={};
    window.targetForMove=kind=>{
      const {o,b,pos,hints}=buildingMove;
      if(kind==='coast'){
        const p=islandCellPoint(o,o.shape.shore[0]);
        check(insideIsland(o,p.x,p.y)&&!islandCoversPlot(o,p.x,p.y,23,14),'land centre only');
        return p;
      }
      if(kind==='slot')return o.buildSites[0];
      if(kind==='port')return o.portSite;
      if(kind==='other')return o.smithyPos;
      const d=p=>Math.hypot(p.x-pos.x,p.y-pos.y);
      const points=hints.filter(p=>d(p)>20);
      const safe=points.find(p=>[-3,0,3].every(x=>[-3,0,3].every(y=>!relocationProblem(o,b,{x:p.x+x,y:p.y+y}))));
      check(safe,'available plot '+(b.type||b)+' '+hints.length);
      return safe;
    };
  });
  const action=async kind=>{
    await p.evaluate(kind=>{
      const q=targetForMove(kind),f=camFocus();
      window.moveTestPoint=q;viewScale=1;
      pan.x=q.x-f.x;pan.y=q.y-f.y;
      window.beforeMove={...buildingMove.pos};
    },kind);
    // 大视口慢帧时固定等待可能仍在用上一个地块的镜头。
    await p.waitForFunction(()=>{
      const q=moveTestPoint;
      return Math.abs(cam.x-Math.max(0,Math.min(WORLD_W-viewW(),q.x-viewW()/2)))<=1 &&
        Math.abs(cam.y-Math.max(0,Math.min(WORLD_H-viewH(),q.y-viewH()/2)))<=1;
    });
    const {x,y}=await run(()=>{
      const r=canvas.getBoundingClientRect(),q=moveTestPoint;
      const x=r.left+(q.x-cam.x)*r.width/viewW(),y=r.top+(q.y-cam.y)*r.height/viewH();
      check(document.elementFromPoint(x,y)===canvas,'placement exposed '+x+','+y);
      return {x,y};
    });
    if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
  };
  await click('[data-move="1"]');
  await p.keyboard.press('Escape');
  await run(()=>check(!buildingMove,'escape'));
  await click('[data-move="1"]');
  await click('#cancelBuildingMove');
  await run(()=>check(!buildingMove,'button cancel'));
  await click('[data-move="1"]');
  for(const kind of ['coast','slot','port','other']){
    await action(kind);
    await run(()=>check(buildingMove && buildingMove.pos.x===beforeMove.x && buildingMove.pos.y===beforeMove.y,'invalid plot'));
  }
  for(const key of [1,2,3,4,5,6,'smithy','armory']){
    if(key===2)await run(()=>{state.docked.buildings[2].hp-=5});
    if(key!==1)await click('[data-move="'+key+'"]');
    await action('valid');
    await p.evaluate(key=>{
      const o=state.docked,b=o.buildings[key],pos=b?b.pos:o[key+'Pos'];
      check(!buildingMove && Math.hypot(pos.x-moveTestPoint.x,pos.y-moveTestPoint.y)<4,'placed '+key);
      movedPositions[key]={...pos};
      if(key===2){check(b.level===2 && b.hp===b.maxHp-5,'keep upgrade and damage');b.hp=b.maxHp}
      if(key===3){
        check(moveWorker.post===b && moveWorker.assignment===b && o.garrison===1,'assignment '+[moveWorker.st,moveWorker.post?.type,moveWorker.assignment?.type,o.garrison]);
        for(let j=0;j<2000&&!moveWorker.working;j++)updateGWorkers(o,.05);
        check(atProductionPost(moveWorker)&&Math.hypot(pos.x-moveWorker.x,pos.y-moveWorker.y)<20,'work at new site');
      }
    },key);
  }
  const moved=await run(()=>{save();return {moveIndex,movedPositions}});
  await p.reload();
  await p.evaluate(({moveIndex,movedPositions})=>{
    const o=islands[moveIndex];
    for(const [key,q] of Object.entries(movedPositions)){
      const pos=o.buildings[key]?.pos||o[key+'Pos'];
      check(pos?.x===q.x && pos?.y===q.y,'saved '+key);
    }
  },moved);
};
