module.exports=async({run,p,shot})=>{
  const verify=async()=>{
    const shapes=new Set();
    for(const o of islands.filter(o=>o.shape)){
      const t=o.shape;
      if(shapes.has(t))continue;
      shapes.add(t);await t.img.decode();
      const {ground,water,pad}=naturalCoast(t);
      const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const g=pixels(ground),w=pixels(water);
      let shallow=0,clear=0;
      for(let k=0;k<t.land.length;k++){
        const j=((Math.floor(k/t.w)+pad)*ground.width+k%t.w+pad)*4+3;
        check(!!g[j]===!!t.land[k],'ground mask '+t.id+' '+k);
        if(t.land[k])check(!w[j],'dry land');
        else if(w[j]){check(w[j]<175,'transparent sea');shallow++}
        else clear++;
      }
      check(shallow&&clear,'coast fades '+t.id);
      const q=o.jetty.landing,sp=islandShorePoint(o,o.x,o.y,12);
      check(t.main[islandPixel(o,q.x,q.y)]&&!maskContact(o,sp.x,sp.y,10),'jetty');
      cam.x=q.x-viewW()/2;cam.y=q.y-viewH()/2;
      for(const time of [.35,.84]){
        dayTime=time;const light=sceneDaylight();
        drawDaylitSea(2,light);drawNaturalCoast(o,2,light);
        const before=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
        drawDaylitSea(6,light);drawNaturalCoast(o,6,light);
        const after=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
        check(before.some((v,i)=>v!==after[i]),'live shore');
      }
    }
    check(shapes.size===8,'all shapes');render(3);
  };
  await run(verify);
  await run(()=>{
    save();const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    check(d.isl.length===16,'new');
    d.isl.push({stock:{wood:27}});suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  });
  await p.reload();await run(()=>check(islands.length===17,'legacy'));
  await run(verify);await shot('island-water');
};
