module.exports = async ({p,run,shot})=>{
  await p.evaluate(()=>Promise.all(Object.values(FORT_ASSETS).map(a=>a.img.decode())));
  await run(()=>{
    const bases=islands.filter(o=>o.pirateBase);
    check(bases.length===4 && bases.every(o=>o.fort.grid.length===24 && o.fort.grid.every(r=>r.length===32)),'layout');
    check(FORT_BUILDINGS.forge==='black_sail_armory' && FORT_BUILDINGS.depot==='pirate_loot_warehouse','replacements');
    for(const a of Object.values(FORT_ASSETS)) check(a.img.naturalWidth===a.w*a.frames && a.img.naturalHeight===a.h,'strip');
    for(const o of bases){
      for(const b of o.campBuildings){
        const pos=o.fort.placements.find(a=>a.id===FORT_BUILDINGS[b.type]);
        const q=fortWorld(o,pos.x,pos.y);
        check(q.x===b.x && q.y===b.y && insideIsland(o,b.x,b.y),'building anchor');
      }
      for(const b of [...o.beasts,...o.nodes]) check(insideIsland(o,b.x,b.y),'land');
      const {tx,ty}=o.fort.bridges[0];
      const bridge=fortTilePoint(o,[tx+.5,ty+.5]),port=fortTilePoint(o,o.fort.harbour);
      check(insideIsland(o,bridge.x,bridge.y) && !insideIsland(o,port.x,port.y),'bridge / harbour');
    }
    const o=bases[0], forge=o.campBuildings.find(b=>b.type==='forge');
    cam.x=forge.x-viewW()/2; cam.y=forge.y-viewH()/2;
    // 不混入火盆、灯或角色动画，比较相机平移后同一块甲板的实际像素。
    for(const base of bases){
      const {x,y}=base.fort.cells.find(c=>base.fort.terrain[c.ty][c.tx]==='P');
      for(const zoom of [.5,1,2,.83]){
        let prev;
        const s=.75*RENDER_SCALE*zoom;
        for(let n=0;n<7;n++){
          ctx.save();
          ctx.setTransform(zoom*RENDER_SCALE,0,0,zoom*RENDER_SCALE,0,0);
          ctx.imageSmoothingEnabled=false;
          fortTransform({fortScale:.75,fort:base.fort},240/zoom-(x-512)*.75-n,135/zoom-(y-384)*.75-n);
          const {e,f}=ctx.getTransform();
          check(Number.isInteger(e)&&Number.isInteger(f),'pixel aligned');
          ctx.drawImage(fortBackground(base,n/12),0,0);
          ctx.restore();
          const pixels=ctx.getImageData(e+Math.round((x-10)*s),f+Math.round((y-5)*s),Math.round(20*s),Math.round(10*s)).data;
          if(prev) check(pixels.every((x,j)=>x===prev[j]),'moving deck '+zoom);
          prev=pixels;
        }
      }
    }
    const draw=ctx.drawImage, frames=[];
    ctx.drawImage=function(img,...args){
      if(img===FORT_ASSETS.black_sail_armory.img){
        check(!this.imageSmoothingEnabled,'nearest neighbour');
        frames.push(args[0]);
      }
      return draw.call(this,img,...args);
    };
    try{
      for(let i=0;i<4;i++) drawIsland(o,i/6);
      forge.ruined=true;forge.hp=0;
      drawIsland(o,1);
      check(frames.join()==='0,96,192,288','armory animation / ruins');
    }finally{ctx.drawImage=draw}
    o.campBuildings.find(b=>b.type==='depot').stock=9;
    render(1);
    save();
  });
  await shot('pirate-fortress');
  await p.reload();
  await run(()=>{
    const o=islands.find(o=>o.pirateBase);
    check(o.campBuildings.find(b=>b.type==='forge').ruined && o.campBuildings.find(b=>b.type==='depot').stock===9,'save');
    check(o.beasts.every(b=>insideIsland(o,b.x,b.y)),'loaded guards');
  });
};
