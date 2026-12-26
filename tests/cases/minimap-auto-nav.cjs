module.exports=async({p,run,width,dock})=>{
  const tap=([x,y])=>width===390?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  const point=(kind='sea')=>p.evaluate(kind=>{
    const r=mini.getBoundingClientRect(),v=miniView();
    const xy=(x,y)=>[r.left+r.width*x,r.top+r.height*y];
    if(kind==='island')return xy((startingIsland.x-v.left)/v.spanW,(startingIsland.y-v.top)/v.spanH);
    for(const x of [.81,.68,.9,.55])for(const y of [.36,.67,.2,.8]){
      const wx=v.left+x*v.spanW,wy=v.top+y*v.spanH;
      if(!islands.some(o=>Math.hypot(o.x-wx,o.y-wy)<(o.known?Math.max(o.R*1.2,19*v.spanW/r.width):o.R+180)))return xy(x,y);
    }
    throw Error('no sea point');
  },kind);
  async function sail(label,kind='sea'){
    const pt=await point(kind);
    const start=await p.evaluate(([x,y])=>{
      boat.vx=boat.vy=0;
      return {x:boat.x,y:boat.y,hit:document.elementFromPoint(x,y).id};
    },pt);
    await tap(pt);
    const nav=await run(()=>[!!autoNav,autoNavPaused(),autoNav?.islIdx,rally.active]);
    if(!nav[0]||nav[1]&&!nav[3])throw Error(label+' hit '+start.hit+' nav,paused,island,rally '+nav);
    await p.waitForFunction(({x,y})=>autoNav&&!autoNavPaused()&&!state.docked&&Math.hypot(boat.x-x,boat.y-y)>3,start,{timeout:12000});
    await p.evaluate(kind=>{
      check(kind==='sea'?autoNav.islIdx===-1:islands[autoNav.islIdx]===startingIsland,'correct destination');
      check(!mobileModalOpen()&&!$('cardInfo').open,'panels yielded');
    },kind);
    await p.keyboard.press('ArrowDown');
    await run(()=>check(!autoNav,'manual cancel'));
  }
  await run(()=>{
    state.tech.researched.telescope=true;
    Object.assign(tutorial,{done:true,active:false});updateTutorialUI();
  });
  await sail('open sea');
  for(const name of ['up','gear','tech','intel','lore','card','tutorial','lab'])for(const kind of ['sea','island']){
    await p.evaluate(name=>{
      Object.assign(boat,{x:WORLD_W/2,y:WORLD_H/2,vx:0,vy:0});
      if(name==='tutorial')Object.assign(tutorial,{active:true,done:false,step:0});
      else if(name==='lab'){
        Object.assign(tutorial,{active:false,done:true});
        Object.assign(state.labGuide,{active:true,unlocked:true,step:0});
        renderLabGuideUI();
      }else{
        ({up:toggleUpPanel,gear:toggleGearPanel,tech:toggleTechPanel,intel:toggleIntelPanel,lore:toggleLore,card:toggleUpPanel})[name]();
        updateMobileHud();check(mobileModalOpen(),name+' opened');
      }
    },name);
    if(name==='card'){
      await p.locator('#upPanel [data-card-info]').first().click();
      await p.locator('#cardInfoFlip').click();
      await run(()=>check($('cardInfo').open,'detail open'));
    }
    await sail(name+' '+kind,kind);
  }
  await run(()=>{state.labGuide.active=false;$('mapMode').click();});
  await sail('follow','island');
  await dock();
  for(const id of ['partyDialog','garrisonPanel']){
    await p.evaluate(id=>$(id).showModal(),id);
    await tap(await point());
    await p.evaluate(id=>{check(!autoNav&&state.docked&&!rally.active,'modal guard');$(id).close()},id);
  }
  await sail('depart');
  await run(()=>save());
  await p.reload();
  await sail('reload');
  const pt=await point();
  await tap(pt);await tap(pt);
  await run(()=>check(autoNav&&!autoNavPaused(),'repeated tap still sailing'));
  if(width!==390){
    await p.mouse.move(...pt);await p.mouse.down();await p.waitForTimeout(150);await p.mouse.up();
    await p.keyboard.press('w');
  }else{
    const r=await p.locator('#touchStick').boundingBox();
    await p.mouse.move(r.x+r.width*.82,r.y+r.height/2);await p.mouse.down();
    await p.waitForFunction(()=>!autoNav);await p.mouse.up();
  }
  await run(()=>check(!autoNav,'repeated clicks and manual takeover'));
};
