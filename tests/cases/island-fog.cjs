module.exports = async ({p,run,width}) => {
  const tap = (x,y) => width===390 ? p.touchscreen.tap(x,y) : p.mouse.click(x,y);
  await run(()=>{
    if(!story.seen)closePrologue();
    Object.assign(tutorial,{done:true,active:false});
    updateTutorialUI();
    check(startingIsland.known && islands.filter(o=>o.known).length===1,"only home");
    window.fogTarget=islands.find(o=>o.guardian);
    window.fogPoint=()=>{
      const r=mini.getBoundingClientRect(),v=miniView();
      return [r.left+r.width*(fogTarget.x-v.left)/v.spanW,r.top+r.height*(fogTarget.y-v.top)/v.spanH];
    };
    // Record actual Canvas draws. Dynamic entities can be seen even over unknown land.
    const marks=[],fill=mctx.fill,rect=mctx.fillRect;
    pirates.push(fogTarget); ships.push(fogTarget); crates.push(fogTarget);
    const before=monster;
    monster={x:fogTarget.x,y:fogTarget.y};
    try{
      mctx.fill=function(...a){marks.push(this.fillStyle);return fill.apply(this,a)};
      mctx.fillRect=function(...a){marks.push(this.fillStyle);return rect.apply(this,a)};
      drawMini();
      for(const color of ['#e04040','#5ee0c0','#e0b84a','#b45ae0'])check(marks.includes(color),color);
      for(const color of ['#ffd94a','#8fd3ff','#ff8f8f','#d83949'])check(!marks.includes(color),'hidden '+color);
    }finally{
      mctx.fill=fill;mctx.fillRect=rect;
      pirates.pop();ships.pop();crates.pop();monster=before;
    }
  });
  for(const follow of [false,true]){
    const [x,y]=await p.evaluate(follow=>{
      if(follow){
        $('mapMode').click();
        Object.assign(boat,{x:fogTarget.x+(fogTarget.x<WORLD_W/2?1:-1)*(fogTarget.R+320),y:fogTarget.y});
        findNear();
      }
      check(miniFollow===follow && !fogTarget.known,'unexplored');
      return fogPoint();
    },follow);
    if(width!==390){
      await p.mouse.move(x,y);
      await run(()=>check(!miniHover?.isl && mini.title===MINI_DEFAULT_TITLE,'hidden tooltip'));
    }
    await tap(x,y);
    await run(()=>check(!autoNav && !fogTarget.known,'hidden click'));
  }
  const pt=await run(()=>{
    Object.assign(boat,{x:fogTarget.x+fogTarget.R+120,y:fogTarget.y});
    findNear();
    check(fogTarget.known,'approach');
    $('mapMode').click();
    Object.assign(boat,{x:WORLD_W/2,y:WORLD_H/2});
    return fogPoint();
  });
  await tap(...pt);
  const idx=await run(()=>{
    check(islands[autoNav?.islIdx]===fogTarget,'known click');
    cancelAutoNav(true);
    const [dock,post,a,b,port]=islands.filter(o=>!o.known && !o.pirateBase && !o.boss);
    const sp=islandShorePoint(dock,dock.x+dock.R+30,dock.y,18);
    Object.assign(boat,{x:sp.x,y:sp.y});
    nearIsl=dock;toggleDock();
    check(state.docked===dock && dock.known,'dock');
    undock();
    post.garrison=1;syncGarrisonRoster();
    check(post.known,'garrison');
    startingIsland.dock=true;
    const s={home:startingIsland,a:startingIsland,state:'idle',x:boat.x,y:boat.y,cargo:{},crew:1};
    ships.push(s);
    check(setRoute(s,islands.indexOf(b),'wood','none',islands.indexOf(a)) && a.known && b.known,'route');
    cargoArrival({cargo:{},state:'return',home:port},port);
    check(port.known,'cargo arrival');
    ships.pop();
    state.up.crew=29;
    toggleLore();
    check(!$('seaCoordinates') && $('journalList'),'locked coordinates only');
    state.up.crew=30;updateQuests();
    check($('seaCoordinates')?.textContent.includes('海域守卫坐标'),'unlock at 30');
    state.trophies.kraken=true;updateQuests();
    state.up.crew=20;
    save();
    return [fogTarget,dock,post,a,b,port].map(o=>islands.indexOf(o));
  });
  await p.reload();
  await p.evaluate(idx=>{
    check(idx.every(i=>islands[i].known),'known restored');
    renderLore();
    const rows=document.querySelectorAll('#seaCoordinates .loreEntry');
    check(rows.length===2 && crewCount()<30,'permanent unlock');
    bossLairs.forEach((l,i)=>{
      const text=rows[i].textContent;
      check(text.includes(l.type.name) && text.includes('X '+Math.round(l.x)) && text.includes('Y '+Math.round(l.y))
        && text.includes(i===0?'已封印':'未封印'),'real lair '+l.type.id);
    });
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    d.isl.forEach(r=>{delete r.known});
    d.isl[idx[0]].caveExplored=true;
    d.isl[idx[5]].smithy=true;
    d.ships=[{a:idx[3],b:idx[4],x:boat.x,y:boat.y,res1:'wood'}];
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  },idx);
  await p.reload();
  await p.evaluate(idx=>{
    check(startingIsland.known && [0,2,3,4,5].every(k=>islands[idx[k]].known) &&
      islands.some(o=>!o.known),'selective migration');
  },idx);
};
