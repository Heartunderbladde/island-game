module.exports=async({p,run,width,shot})=>{
  const click=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    window.visited=(x,y)=>{
      const n=Math.floor(y/200)*TRAIL_COLS+Math.floor(x/200);
      return !!(seaTrail[n>>3]&(1<<(n&7)));
    };
    window.trailPixel=(big,x,y)=>{
      const c=big?chartCtx:mctx,v=big?chartView():miniView();
      const px=big?v.X(x):(x-v.left)*v.sx,py=big?v.Y(y):(y-v.top)*v.sy;
      const k=c.getTransform().a;
      return [...c.getImageData(Math.floor(px*k),Math.floor(py*k),1,1).data].slice(0,3).join();
    };
    check(seaTrail.some(Boolean)&&seaTrail.filter(Boolean).length<20,'small start');
    drawMini();
    check(trailPixel(false,700,700)==='18,60,94'&&!visited(700,700),'unexplored');
    Object.assign(boat,{x:500,y:700,vx:0,vy:0,angle:0});
  });
  await p.waitForFunction(()=>visited(300,700));
  await p.keyboard.down('ArrowRight');
  await run(()=>{for(let i=0;i<100;i++)updateBoat(.05)});
  await p.keyboard.up('ArrowRight');
  await p.waitForFunction(()=>boat.x>600 && visited(900,700));
  await run(()=>{
    check(setAutoNavDestination(1900,700,0,false)||autoNav,'auto sail');
  });
  await click('#expandMap');
  await p.waitForFunction(()=>boat.x>1420 && visited(1700,700));
  await run(()=>{
    check(trailPixel(true,1500,900)==='82,159,200','new water while open '+trailPixel(true,1500,900));
    cancelAutoNav(true);
    for(let x=700;x<=1700;x+=200)check(visited(x,700),'continuous '+x);
    check(trailPixel(false,300,700)==='82,159,200','full mini');
    check(trailPixel(true,700,700)==='82,159,200','full chart');
    check(trailPixel(true,2700,700)==='13,42,66','distant water');
    Object.assign(chart,{zoom:4,x:2200,y:1700});drawBigMap();
    check(trailPixel(true,700,700)==='82,159,200','panned and zoomed');
  });
  await shot('chart-trail');
  await click('#chartClose');
  await click('#mapMode');
  const idx=await run(()=>{
    drawMini();
    check(miniFollow&&trailPixel(false,700,700)==='82,159,200','follow mini');
    const o=islands.find(o=>!o.known&&!o.boss&&!o.pirateBase);
    Object.assign(boat,islandShorePoint(o,o.x+o.R+30,o.y,18));
    nearIsl=o;toggleDock();
    check(state.docked===o,'dock');
    return islands.indexOf(o);
  });
  await p.waitForFunction(()=>visited(boat.x,boat.y)||visited(boat.x+200,boat.y));
  const bits=await run(()=>{
    save();
    const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
    check(saved.seaTrail.length===800,'packed 80x60');
    return saved.seaTrail;
  });
  await p.reload();
  await p.evaluate(bits=>{
    check(btoa(String.fromCharCode(...seaTrail))===bits,'restored exact trail');
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    delete d.seaTrail;d.pos=[3500,500];
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  },bits);
  await p.reload();
  await p.evaluate(idx=>{
    const o=islands[idx];
    check(o.known&&seaTrail.filter(Boolean).length<60,'sparse legacy');
    drawMini();
    check(trailCtx.getImageData(17,2,1,1).data[3]&&!trailCtx.getImageData(3,3,1,1).data[3],'position only, no invented route');
    const r=Math.ceil(o.R/200)+1;
    check(trailCtx.getImageData(Math.floor(o.x/200)-r,Math.floor(o.y/200)-r,2*r+1,2*r+1).data.some(Boolean),'known coast');
  },idx);
};
