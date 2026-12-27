module.exports = async ({ p, run, dock, shot }) => {
  await dock();
  const touch=p.viewportSize().width===390 && await p.context().newCDPSession(p);
  const click = async selector => {
    const loc=p.locator(selector);
    if(!touch) return loc.click();
    await loc.scrollIntoViewIfNeeded();
    const box=await loc.boundingBox();
    const point={x:box.x+box.width/2,y:box.y+box.height/2};
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const post=i=>p.locator('[data-guard="'+i+'"] [data-gpost]');
  await p.keyboard.press('h');
  await click('#btnGarrison');
  await run(()=>{
    check($('garrisonPanel').open && $('garrisonRoster').innerText.includes('暂无驻守'),'empty roster');
  });
  await click('#garrisonPanel .closeX');
  const ids=await run(()=>{
    const o=state.docked;
    o.beasts=[]; o.boss=null;
    for(const k in state.res) state.res[k]=900;
    state.up.crew=30;
    for(const k of ['house','lumber','quarry']) check(build(o,k),'build '+k);
    updateConstruction(2.1);
    o.garrison=3;
    updateGarrison(.05);
    const {x,y}=cam,label=worldLabel;
    const pixels=()=>ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
    try{
      cam.x=o.campPos.x-120;cam.y=o.campPos.y-90;
      drawIsland(o,0);
      let count=0;
      worldLabel=(text,...args)=>{
        if(text==='驻守×3') count++;
        else label(text,...args);
      };
      drawIsland(o,0);
      check(count===1,'visible guard count');
      const before=pixels();
      drawGarrison(o);
      check(pixels().every((v,i)=>v===before[i]),'no hut, flag or shadow behind label');
      worldLabel=label;
      drawGarrison(o);
      check(pixels().some((v,i)=>v!==before[i]),'count paints on island');
      worldLabel=(text,...args)=>{
        check(!text.startsWith('驻守×'),'no empty guard marker');
        label(text,...args);
      };
      o.garrison=0;
      drawIsland(o,0);
    }finally{worldLabel=label;cam.x=x;cam.y=y;o.garrison=3}
    const w=makeGear('sword',2), a=makeGear('armor',3);
    addGear(w); addGear(a);
    updateDockPanel(true);
    return [w.id,a.id];
  });
  await click('#btnGarrison');
  await run(()=>{
    window.pausedAt=dayTime;
    window.firstRow=$('garrisonRoster').querySelector('[data-guard]');
    check(state.docked.garrisonCrew.every(g=>g.idx>0) && document.querySelectorAll('[data-guard]').length===3,'guards only');
    check(!firstRow.querySelector('option[value="0"]'),'no housing job');
  });
  await p.waitForTimeout(150);
  await run(()=>check(dayTime===pausedAt && firstRow.isConnected,'paused and stable'));
  await post(0).selectOption('1');
  await post(2).selectOption('1');
  await post(1).selectOption('patrol');
  await post(0).selectOption('patrol');
  await run(()=>{
    const o=state.docked, g=o.garrisonCrew[2];
    for(let j=0;j<1000;j++) updateGarrison(.05);
    check(g.post===o.buildings[1] && atProductionPost(g),'no rotation into vacancy');
  });
  await post(0).selectOption('auto');
  await run(()=>{
    const o=state.docked, [a,b,c]=o.garrisonCrew, mill=o.buildings[1];
    check(!a.assignment && c.assignment===mill && b.patrol,'reassigned');
    for(let i=0;i<1300;i++) updateGarrison(.05);
    check(atProductionPost(c) && c.post===mill && b.patrol && a.post===o.buildings[2],'distinct posts');
    for(const st of ['fight','rest']){
      c.st=st; updateGWorkers(o,.05);
      check(!c.post && c.assignment===mill && !atProductionPost(c),'priority '+st);
    }
    c.hp=crewMaxHp(c); c.t=0; updateGarrison(.05);
    check(c.post===mill,'return to chosen job');
    window.countGear=()=>state.gear.length+Object.values(state.equip).reduce((n,e)=>n+Object.keys(e).length,0);
    window.gearTotal=countGear();
  });
  for(const [i,slot] of ['weapon','armor'].entries()){
    const sel=p.locator('[data-guard="2"] [data-gslot="'+slot+'"]');
    await sel.selectOption(ids[i]);
    await click('[data-guard="2"] [data-goff="'+slot+'"]');
    await p.evaluate(slot=>check(countGear()===gearTotal && !equipOf(state.docked.garrisonCrew[2],slot),'unequipped once'),slot);
    await sel.selectOption(ids[i]);
  }
  await run(()=>{
    const panel=$('garrisonPanel'),g=state.docked.garrisonCrew[2];
    check(crewWeapon(g) && crewArmor(g) && countGear()===gearTotal,'equipped once');
    check(panel.scrollWidth<=panel.clientWidth+1,'panel width');
  });
  await shot('garrison-panel');
  await p.keyboard.press('Escape');
  await run(()=>check(!$('garrisonPanel').open,'esc'));
  await p.waitForFunction(()=>dayTime!==pausedAt);
  await click('#btnGarrison');
  await run(()=>{
    check(document.querySelector('[data-guard="2"] [data-gpost]').value==='1','reopen');
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    const r=d.isl[islands.indexOf(state.docked)];
    check(JSON.stringify(r.garrisonPosts)==='[null,"patrol",1]','compact posts');
    r.garrisonPosts[0]=999;
    r.garrisonPosts.push(2);
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();
  await p.evaluate(ids=>{
    syncGarrisonRoster();
    const o=startingIsland,[a,b,c]=o.garrisonCrew;
    check(!a.assignment && b.patrol && c.assignment===o.buildings[1] && o.garrisonCrew.length===3,'restored jobs');
    check(crewWeapon(c)?.id===ids[0] && crewArmor(c)?.id===ids[1],'restored loadout');
    c.assignment.hp=0; c.assignment.ruined=true;
    updateGarrison(.05);
    check(!c.assignment && !c.post?.ruined,'ruin resets job');
  },ids);
};
