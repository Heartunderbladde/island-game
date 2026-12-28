module.exports=async({p,run,dock})=>{
  await dock();
  await run(()=>{
    const c=captainUnit(),o=state.docked;
    const sword=makeGear('sword',2);
    state.equip[0]={weapon:sword};
    const damage=crewAtk(c),r=sword.range+17,h=1.2;
    const eq=(a,b)=>Math.abs(a-b)<1e-7;
    check(CAPTAIN_SWING.duration===.26 && CAPTAIN_SWING.halfAngle===h,'original timing and angle');
    for(const aim of [.54,Math.PI-.07,-Math.PI/2]){
      const x=c.x,y=c.y-2;
      const target=(offset,d)=>({hp:100,x:x+d*Math.cos(aim+offset),y:y+d*Math.sin(aim+offset)});
      o.beasts=[target(0,8),target(h-.001,r-.001),target(-h+.001,17),
        target(h+.001,9),target(-h-.001,6),target(Math.PI,4),target(0,r+.001)];
      o.campBuildings=[target(.8,r-.01),target(-.6,13),target(-1.3,10),target(0,r+1)];
      for(const b of o.campBuildings)b.isCampBuilding=true;
      Object.assign(mouse,{inside:true,wx:x+60*Math.cos(aim),wy:y+60*Math.sin(aim)});
      check(captainAttack() && !captainAttack() && c.atkT===sword.cd,'cooldown');
      const verify=()=>check(o.beasts.every((b,i)=>b.hp===100-(i<3?damage:0)) &&
        o.campBuildings.every((b,i)=>b.hp===100-(i<2?damage:0)),'exact enemy and structure damage');
      verify();
      // 人物移动不会使已经结算的刀光平移。截取真实绘制调用和淡出透明度。
      c.x+=3;
      const frame=dt=>{
        updateCaptainAshore(c,o,dt);
        const arcs=[],strokes=[],{arc,stroke}=ctx;
        ctx.arc=function(...args){arcs.push(args);return arc.apply(this,args)};
        ctx.stroke=function(...args){strokes.push(this.globalAlpha);return stroke.apply(this,args)};
        try{drawCaptainAshore(c,1)}finally{ctx.arc=arc;ctx.stroke=stroke}
        const bounds=arcs.filter(a=>a[2]===r);
        if(!c.swing){check(!bounds.length,'expired arc removed');return}
        check(bounds.length===1,'one full sector');
        const [cx,cy,,lo,hi]=bounds[0];
        check(eq(cx,x-cam.x)&&eq(cy,y-cam.y)&&eq(lo,aim-h)&&eq(hi,aim+h),'origin, reach, facing and angle');
        return {tip:arcs.at(-1)[4],alpha:strokes[0]};
      };
      const a=frame(.03),b=frame(.08),f=frame(.13);
      check(a.tip!==b.tip && f.alpha>0 && f.alpha<a.alpha,'moving edge and fade');
      frame(.03);check(!c.swing,'lifetime');verify();
      c.x=x;c.atkT=0;
    }
    o.beasts=[];o.campBuildings=[];
    captainAttack();state.equip[0].weapon=makeGear('musket',0);
    updateCaptainAshore(c,o,.01);check(!c.swing,'weapon switch clears swing');
  });
  await p.emulateMedia({reducedMotion:'reduce'});
  await run(()=>{
    const c=captainUnit();
    state.equip[0].weapon=makeGear('sword',0);c.atkT=0;
    captainAttack();
    const arc=ctx.arc,arcs=[];
    ctx.arc=function(...args){arcs.push(args);return arc.apply(this,args)};
    try{drawCaptainSwing(c.swing)}finally{ctx.arc=arc}
    check(arcs.length===1 && arcs[0][2]===c.swing.reach,'reduced motion keeps static bounds');
  });
};
