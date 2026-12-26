module.exports=async({run,shot,p})=>{
  await run(()=>{
    const hud=$('weather').textContent,boatXY=[boat.x,boat.y].join();
    cam.x=-1013;cam.y=-977;
    const sample=(t,time=.38,sky='sunny',dx=0)=>{
      dayTime=time;weather=sky;updateCloudCover(2);
      drawDaylitSea(t,sceneDaylight());
      return ctx.getImageData(25+dx,20,270,135).data;
    };
    const diff=(a,b)=>a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length;
    const a=sample(3);
    check(!diff(a,sample(3)),'repeatable');
    check(diff(a,sample(3.01))<1&&diff(a,sample(6))>.08,'gentle motion');
    for(const b of [sample(3,.38,'rain'),sample(3,.85),sample(3,.68)])
      check(diff(a,b)>2,'weather and time');
    const flat=sample(3,.38,'rain');
    cam.x+=19;
    check(diff(flat,sample(3,.38,'rain',-19))<.01,'continuous across world cells');
    check($('weather').textContent===hud&&boatXY===[boat.x,boat.y].join(),'HUD and boat unchanged');
    render(3);
  });
  await shot('sea-look');
  await p.locator('canvas').first().evaluate(el=>{
    const r=el.getBoundingClientRect();
    check(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el,'canvas hit');
  });
};
