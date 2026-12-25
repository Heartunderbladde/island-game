module.exports = async ({ p }) => {
  await p.addInitScript(()=>localStorage.setItem('island-boat-map-seed-v1',window.name));
  for(const seed of [71431, 987321]){
    await p.evaluate(s=>{window.name=String(s)},seed);
    await p.reload();
    await p.evaluate(s=>{
      check(mapSeed===s,'map seed '+mapSeed+' expected '+s);
      function atSea(c){
        check(c && !c.shore && c.x>=30 && c.x<=WORLD_W-30 && c.y>=30 && c.y<=WORLD_H-30,'world bounds');
        for(const o of islands){
          if(Math.hypot(c.x-o.x,c.y-o.y)>o.R+16) continue;
          check(!insideIsland(o,c.x,c.y),'no land or fort wall');
          if(o.shape){
            const k=islandPixel(o,c.x,c.y);
            check((k<0 || o.shape.sea[k]) && !maskContact(o,c.x,c.y,10),'open sea, boat clearance');
          }else{
            const dx=c.x-o.x,dy=c.y-o.y;
            check(Math.hypot(dx,dy)>=coastAt(o,Math.atan2(dy,dx)).rOut+10,'outside fort');
          }
        }
      }
      for(const o of islands){
        crates.length=0;
        const berth=islandShorePoint(o,o.x+o.R,o.y,15);
        boat.x=berth.x;boat.y=berth.y;
        crateT=0;updateCrates(.05);
        for(let n=0;n<20;n++) atSea(spawnCrate());
        const land=o.shape ? maskLandPoint(o,12) : o.campCenter;
        const drop=spawnCrate(land.x,land.y,2,true);
        atSea(drop);
        check(drop.marked && drop.life===120 && drop.tier===2,'marked reward');
        if(o.shape){
          const lake=o.shape.land.findIndex((v,k)=>!v && !o.shape.sea[k]);
          if(lake>=0){
            const q=islandCellPoint(o,lake);
            atSea(spawnCrate(q.x,q.y));
          }
        }
        Object.assign(drop,land,{vx:0,vy:0});
        boat.x=boat.y=50;
        updateCrates(.05);
        atSea(drop);
        crates.length=0;
        for(let n=0;n<8;n++){
          const a=n*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
          let r=o.R+20;
          while(r>2 && crateOpenWater(o.x+(r-2)*dx,o.y+(r-2)*dy)) r-=2;
          const c=spawnCrate(o.x+r*dx,o.y+r*dy);
          Object.assign(c,{vx:-2*dx,vy:-2*dy});
          atSea(c);
        }
        for(let i=0;i<100;i++){
          updateCrates(.05);
          check(crates.length===8,'no deletion');
          crates.forEach(atSea);
        }
        check(crates.every(c=>Math.abs(Math.hypot(c.vx,c.vy)-2)<1e-6),'retain drift speed');
      }
      crates.length=0;
      const box=spawnCrate(120,120);
      box.vx=1;updateCrates(.05);
      check(box.x>120,'ordinary drift');
      boat.x=box.x;boat.y=box.y;
      updateCrates(.05);
      check(!crates.includes(box),'ship pickup');
      const o=islands.find(i=>i.pirateBase);
      state.up.crew=3;nearIsl=o;boat.x=o.x+o.R+20;boat.y=o.y;toggleDock();
      for(const g of o.beasts) g.hp=0;
      checkStrongholdClear(o);
      const chests=crates.filter(c=>c.shore===o);
      check(chests.length===2,'shore rewards');
      updateCrates(.05);
      for(const c of chests){
        const q=fortTilePoint(o,o.fort.rewards[c.tier-1]);
        check(c.x===q.x && c.y===q.y && insideIsland(o,c.x,c.y),'stay on pier');
        Object.assign(crew[1],q,{aboard:false,delay:0});
        updateCrates(.05);
        check(!crates.includes(c),'sailor pickup');
      }
      suppressSave=true;localStorage.removeItem(SAVE_KEY);
    },seed);
  }
};
