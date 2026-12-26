module.exports=async ({run,dock,shot})=>{
  await dock();
  await run(()=>{
    const o=state.docked;
    state.up.crew=20;
    for(const k in state.res) state.res[k]=1000;
    check(build(o,'laboratory') && build(o,'laboratory'),'two laboratories');
    const labs=o.buildings.filter(b=>b.type==='laboratory');
    // Capture the actual fill widths at the two roofs, including an empty track at 0%.
    function bars(){
      const fills=[],rect=ctx.fillRect;
      ctx.fillRect=function(x,y,w,h){
        if(h===3 && labs.some(b=>x===Math.round(b.pos.x-cam.x)-15 && y===Math.round(b.pos.y-cam.y)-43))
          fills.push(w);
        return rect.apply(this,arguments);
      };
      try{drawIslandOccupants(o,1)}finally{ctx.fillRect=rect}
      return fills.join();
    }
    check(!bars() && startResearch('carpentry') && bars()==='30,0,30,0','start empty');
    updateResearch(5);
    check(bars()==='30,15,30,15','shared half');
    labs[1].ruined=true;updateResearch(2);
    check(bars()==='30,18','only working lab');
    updateResearch(10);
    check(!bars() && startResearch('fieldKitchen') && bars()==='30,0','finish and reset');
    updateResearch(10);
    check(bars()==='30,12','next project duration');
    const c=captainUnit();
    delete state.equip[0];
    Object.assign(mouse,{inside:true,wx:c.x+80,wy:c.y-2});
    const targets=xs=>o.beasts=xs.map(dx=>({x:c.x+dx,y:c.y,hp:100}));
    targets([19,20.5,21,21.01]);
    check(captainAttack() && o.beasts.every((b,i)=>(b.hp<100)===(i<3)),'bare boundary');
    check(Math.abs(traces.at(-1).x2-c.x-21*.85)<.01,'punch length');
    for(const type of ['sword','musket']){
      const weapon=makeGear(type,0);state.equip[0]={weapon};c.atkT=0;
      const range=type==='sword'?(weapon.range||6)+17:weapon.range+4;
      targets([range+1]);o.beasts[0].y-=2;
      check(captainAttack() && o.beasts[0].hp===100,type+' outside');
      c.atkT=0;o.beasts[0].x-=1;
      check(captainAttack() && o.beasts[0].hp<100,type+' boundary');
    }
    o.beasts=[];
  });
  await shot('lab-bar');
};
