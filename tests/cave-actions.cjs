// Teleported boats can be hundreds of world pixels from the entrance.
async function focusEntrance(p,selector,scale=1.3){
  await p.evaluate(({selector,scale})=>{
    if($('dockPanel').style.display==='block')$('dockClose').click();
    const o=state.docked,point=selector==='#worldGuardian'?o.guardianGate:o.cavePos;
    viewScale=scale;
    const f=camFocus();
    Object.assign(pan,{x:point.x-f.x,y:point.y-f.y-30,zoomHoldT:30});
    cam.x=Math.round(point.x-viewW()/2);
    cam.y=Math.round(point.y-30-viewH()/2);
    updateCaveActions();
    updateMobileHud();
  },{selector,scale});
}
function caveClick(p,width){
  return async selector=>{
    if(selector==='#worldCave'||selector==='#worldGuardian')await focusEntrance(p,selector);
    if(width===390)await p.locator(selector).tap();
    else await p.locator(selector).click();
  };
}
module.exports={focusEntrance,caveClick};
