module.exports=async({p,run,shot})=>{
  const [a,b]=await run(()=>{
    const o=startingIsland,empty=islands.find(i=>i!==o&&!i.pirateBase);
    o.known=empty.known=true;
    const pos={x:o.x,y:o.y};
    state.up.crew=4;
    Object.assign(o,{smithy:true,smithyPos:pos,armory:true,armoryPos:pos,dock:true,dockPos:pos,garrison:2});
    o.buildings.push({type:'house',level:2,hp:10,pos},{type:'house',level:2,hp:10,pos},{type:'laboratory',level:1,hp:10,pos});
    openBigMap();
    const r=chartCanvas.getBoundingClientRect(),v=chartView();
    return [o,empty].map(i=>[r.left+v.X(i.x),r.top+v.Y(i.y)]);
  });
  const hidden=()=>run(()=>check($('chartBuildings').hidden&&!observation&&!chart.selected,'hidden and read only'));
  await p.mouse.move(...a);
  await run(()=>{
    const tip=$('chartBuildings'),t=tip.innerText;
    check(!tip.hidden && !chart.selected && !observation,'hover only');
    for(const s of [startingIsland.name,'房屋 Lv2 ×2','实验室 Lv1','铁匠铺','武器铺','船坞','驻守 2 人'])check(t.includes(s),s);
    const r=tip.getBoundingClientRect(),c=chartCanvas.getBoundingClientRect();
    check(r.left>=c.left-1 && r.right<=c.right+1 && r.top>=c.top-1 && r.bottom<=c.bottom+1,'inside chart');
  });
  await shot('map-buildings-hover');
  await run(()=>{
    startingIsland.buildings.pop();
    drawBigMap();
    check(!$('chartBuildings').innerText.includes('实验室'),'live redraw');
  });
  await p.mouse.move(...b);
  await hidden();
  await p.mouse.move(...a);
  await p.mouse.down();
  await hidden();
  await p.mouse.move(a[0]+12,a[1]);
  await p.mouse.up();
  await hidden();
  await p.mouse.move(...a);
  await p.mouse.wheel(0,-100);
  await p.waitForFunction(()=>chart.zoom>1);
  await hidden();
  await p.keyboard.press('Escape');
  await hidden();
};
