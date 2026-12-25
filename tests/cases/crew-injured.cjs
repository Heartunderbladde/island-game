module.exports=async({run,dock,shot})=>{
  await dock();
  await run(async()=>{
    await sailorAtlas.decode();
    closePanels();
    const surface=document.createElement('canvas'),g=surface.getContext('2d');
    surface.width=48;surface.height=40;
    function pose(st,t,idx=1,arena=false){
      g.clearRect(0,0,48,40);
      const c={st,idx,phase:0};
      check(arena?paintArenaSailor(g,{c,hp:1,maxHp:10},24,32,t):
        paintHurtSailor(g,c,t,24,32,1,1,!idx),'hurt sprite');
      return surface.toDataURL();
    }
    const sit=pose('injured',.38);
    function tear(x){
      const d=g.getImageData(x,18,10,14).data;
      return d.some((v,i)=>i%4===0 && v===49 && d[i+1]===157 && d[i+2]===226);
    }
    check(tear(12)&&tear(28),'tears on both sides');
    check(sit!==pose('injured',.05)&&sit===pose('injured',.38),'stable sob cycle');
    check(sit!==pose('down',.38)&&sit!==pose('injured',.38,5),'low pose and slot dye');
    check(pose('injured',.38,0,true)!==pose('down',.38,0,true),'arena captain');
    const cap=captainUnit();
    cap.st='injured';
    const draw=(st,x)=>{
      ctx.clearRect(0,0,70,64);
      drawGWorker({st,x:cam.x+x,y:cam.y+40,idx:1,seed:0,patrol:true},.38);
      return ctx.getImageData(0,0,70,64).data;
    };
    const injured=draw('injured',32),healthy=draw('wait',32);
    check(injured.some(v=>v)&&injured.some((v,i)=>v!==healthy[i]),'patrol sits and recovers');
    render(.38);
  });
  await shot('crew-injured');
};
