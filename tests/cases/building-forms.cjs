module.exports=async({dock,p,width,run})=>{
  await dock();
  await run(()=>{
    state.docked.beasts=[];
    state.tech.researched={};state.up.crew=29;
    state.up.crew+=29-crewCount();
    for(const k in state.res)state.res[k]=8000;
    buildWorkshop(state.docked,'smithy');
    check(!state.docked.smithy,'population required');
    state.up.crew++;
    state.res.stone=0;updateDockPanel(true);
    check(crewCount()===30 && document.querySelector('[data-ws=smithy]').disabled,'materials required');
    state.res.stone=8000;toggleTechPanel();
  });
  const click=async selector=>width===390?p.locator(selector).tap():p.locator(selector).click();
  await click('[data-blueprint=smithy]');
  await run(()=>check(!techOpen && document.activeElement.dataset.ws==='smithy','workshop shortcut'));
  await click('[data-ws=smithy]');
  await run(()=>{
    const o=state.docked;
    check(o.smithy && o.smithyPos && !Object.keys(state.tech.researched).length,'no research');
    state.up.crew=45;buildWorkshop(o,'armory');check(o.armory,'armory');
    // Count opaque pixels with no scaling so changes must come from new structures.
    function paint(type,lv=1,running=true,bank=null){
      ctx.save();ctx.resetTransform();ctx.clearRect(0,0,80,80);
      drawBuilding(40,54,type,.4,lv,running,bank);
      const data=ctx.getImageData(0,0,80,80).data;
      ctx.restore();
      let area=0,sum=0;
      for(let i=3;i<data.length;i+=4){
        if(data[i]===255)area++;
        sum+=data[i-1]+data[i-2]+data[i-3];
      }
      return {area,sum};
    }
    for(const kind of ['smithy','armory']){
      state.trophies={};state.up.tools=1;
      const basic=paint(kind);
      state.up.tools=2;
      const good=paint(kind);
      state.trophies=Object.fromEntries(Object.keys(TROPHY_KEYS).slice(0,2).map(k=>[k,true]));
      const master=paint(kind);
      check(basic.area<good.area && good.area<master.area && forgeReqOk(2),kind+' quality');
    }
    state.tech.researched.fieldKitchen=state.tech.researched.rainCapture=true;
    for(const type of ['lumber','quarry','ranch','fiberworks','distillery','kitchen','collector']){
      check(build(o,type),type);
      const b=o.buildings.at(-1);
      let last=0;
      for(let lv=1;lv<=4;lv++){
        if(lv>1)upgradeBuilding(o,o.buildings.indexOf(b));
        check(b.construction && b.level===lv,'construction '+type);
        updateConstruction(2.1);
        const now=paint(type,b.level);
        check(now.area>last,type+' expansion '+lv);
        last=now.area;
      }
      if(type==='ranch'){
        check(paint(type,4,true,{x:0,y:1}).sum!==paint(type,4).sum,'bank direction');
      }else check(paint(type,4).sum!==paint(type,4,false).sum,type+' running');
    }
  });
};
