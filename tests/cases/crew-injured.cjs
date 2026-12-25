module.exports=async({run,dock,shot})=>{
  await dock();
  await run(async()=>{
    await sailorAtlas.decode();
    closePanels();
    const surface=document.createElement('canvas'),g=surface.getContext('2d');
    surface.width=48;surface.height=40;
    function pose(st,t,idx=1,arena=false,battleWound=false){
      g.clearRect(0,0,48,40);
      const c={st,idx,phase:0,battleWound};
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
    const wrapped=pose('injured',.38,1,false,true);
    check(!tear(12) && !tear(28) && wrapped!==sit,'bandages replace tears');
    check(wrapped!==pose('injured',.38,5,false,true) && wrapped!==pose('down',.38),'dye and silhouette');
    check(pose('injured',.38,0,true,true)!==pose('injured',.38,0,true),'captain in arena');
    const healthy=pose('shore',.38,1,true);
    check(healthy!==pose('shore',.38,1,true,true) && healthy===pose('shore',.38,1,true),'flag alone toggles');
    const cap=captainUnit();
    cap.st='injured';
    const draw=(st,x,battleWound=false)=>{
      ctx.clearRect(0,0,70,64);
      drawGWorker({st,battleWound,x:cam.x+x,y:cam.y+40,idx:1,seed:0,patrol:true},.38);
      return ctx.getImageData(0,0,70,64).data;
    };
    const injured=draw('injured',32),patrol=draw('wait',32);
    check(injured.some(v=>v)&&injured.some((v,i)=>v!==patrol[i]),'patrol sits and recovers');
    check(draw('injured',32,true).some((v,i)=>v!==injured[i]),'bandaged patrol');
    render(.38);
    const board=document.createElement('canvas');
    board.width=720;board.height=270;
    board.style='position:fixed;left:0;top:0;max-width:100vw;z-index:9999';
    document.body.append(board);
    const pen=board.getContext('2d');pen.scale(5,5);
    pen.fillStyle='#25435a';pen.fillRect(0,0,144,54);
    for(let idx=0;idx<4;idx++){
      paintHurtSailor(pen,{idx,st:'injured',battleWound:true},.38,16+idx*36,23,1,1,!idx);
      paintHurtSailor(pen,{idx,st:idx%2?'down':'injured'},.38,16+idx*36,50,1,1,!idx);
    }
  });
  await shot('crew-injured');
};
