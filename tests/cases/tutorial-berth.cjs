module.exports=async({run,p,width,shot})=>{
  await run(()=>{
    check(tutorial.active && tutorial.step===0 && !nearIsl,'initial sailing step');
    const o=startingIsland;
    // Inspect the rendered circle and arrow, including after moving the camera.
    window.checkGuide=()=>{
      const expected=maskPlayerBerth(o,boat.x,boat.y);
      check(expected && !maskContact(o,expected.x,expected.y,10),'clear berth');
      let circle,arrow,label;
      const arc=ctx.arc,line=drawTutorialGuideLine,drawLabel=worldLabel;
      try{
        ctx.arc=function(x,y,...args){circle={x,y};return arc.call(this,x,y,...args)};
        drawTutorialGuideLine=(sx,sy,x,y,t)=>{arrow={x,y};line(sx,sy,x,y,t)};
        worldLabel=(text,x,y,...args)=>{label={x,y};drawLabel(text,x,y,...args)};
        drawTutorial(0);
      }finally{ctx.arc=arc;drawTutorialGuideLine=line;worldLabel=drawLabel}
      if(nearIsl)check(Math.abs(label.x+cam.x-boat.x)>32,'label clears the ship health bar');
      check(circle && arrow && circle.x===arrow.x && circle.y===arrow.y &&
        circle.x===Math.round(expected.x-cam.x) && circle.y===Math.round(expected.y-cam.y),
        'circle and arrow must match the player berth');
      return expected;
    };
    checkGuide();
    // Approach each side, well away from the fixed cargo jetty.
    const jetty=islandShorePoint(o,o.x,o.y,10);
    let far=0;
    for(let j=0;j<8;j++){
      const dx=Math.cos(j*Math.PI/4),dy=Math.sin(j*Math.PI/4);
      const dot=p=>p.x*dx+p.y*dy;
      const edge=o.shape.shore.map(k=>islandCellPoint(o,k)).reduce((a,b)=>dot(a)>dot(b)?a:b);
      boat.x=edge.x+dx*28;boat.y=edge.y+dy*28;
      findNear();
      check(nearIsl===o && dot(checkGuide())>dot(edge),'near berth on approach '+j);
    }
    for(const dx of [1,-1]){
      const edge=o.shape.shore.map(k=>islandCellPoint(o,k)).reduce((a,b)=>dx*a.x>dx*b.x?a:b);
      boat.x=edge.x+dx*95;boat.y=edge.y;
      cam.x=boat.x-206;cam.y=boat.y-100;
      findNear();
      check(!nearIsl,'approaching');
      const q=checkGuide();
      if(Math.hypot(q.x-jetty.x,q.y-jetty.y)>60)far++;
      check((q.x-o.x)*dx>0 && Math.abs(q.x-boat.x)<95,'facing coast');
    }
    check(far>0,'at least one non-jetty approach');
  });
  await shot('tutorial-approach');
  await run(()=>{
    const q=checkGuide();
    boat.x=q.x-16;boat.y=q.y;
    findNear();updateTutorial(0);
    check(nearIsl===startingIsland && tutorial.step===1,'dock prompt');
    window.expectedBerth=checkGuide();
  });
  await shot('tutorial-near');
  if(width===390)await p.locator('#mDock').tap();
  else await p.keyboard.press('e');
  await run(()=>{
    check(state.docked===startingIsland &&
      Math.hypot(boat.x-expectedBerth.x,boat.y-expectedBerth.y)<.01,'land at the marked position');
  });
};
module.exports.setup='tutorial';
