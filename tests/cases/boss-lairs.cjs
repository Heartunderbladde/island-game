module.exports=async({p,width})=>{
  const paint=async legacy=>p.evaluate(legacy=>{
    const sheet=document.createElement('canvas');sheet.width=810;sheet.height=360;
    const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;
    const ids=['serpent','crab',null],halls=new Set(),landmarks=[];
    const original={...cam};
    for(const [i,id] of ids.entries()){
      const o=id?islands.find(q=>q.guardian?.id===id):startingIsland;
      ensureBuildSites(o);
      const before=JSON.stringify([o.nodes,o.jetty,o.firePos,o.buildSites,o.guardianGate,o.res]);
      const random=Math.random;
      let a;
      try{
        Math.random=()=>{throw Error('unexpected random')};
        a=guardianLandscape(o);
      }finally{Math.random=random}
      if(id){
        const p=a.landmark;
        check(a.id===id&&p.r>12&&a.reefs.length>=2,'relic and shore '+id);
        check(insideIsland(o,p.x,p.y),'on land');
        check(o.cave && Math.hypot(o.cavePos.x-o.guardianGate.x,o.cavePos.y-o.guardianGate.y)>=38,'separate gates');
        for(const q of [o.jetty.landing,o.guardianGate,o.cavePos,o.firePos,...o.nodes,...o.buildSites]){
          check(o.shape.main[islandPixel(o,q.x,q.y)]&&Math.hypot(q.x-p.x,q.y-p.y)>=p.r+7,'reachable '+id);
        }
        check(!maskContact(o,islandShorePoint(o,o.x,o.y,10).x,islandShorePoint(o,o.x,o.y,10).y,10),'berth');
        landmarks.push([p.x,p.y,p.r]);
        state.trophies[id]=true;
        check(guardianLandscape(o)===a,'sealed keeps relic');
        c.save();c.translate(i*270,238);drawGuardianHall(c,a.snake,1);c.restore();
        halls.add(c.getImageData(i*270+12,274,246,82).data.join());
      }else check(!a,'ordinary island');
      ctx.save();ctx.setTransform(1,0,0,1,0,0);
      ctx.fillStyle='#145080';ctx.fillRect(0,0,540,540);
      const z=255/o.R;
      cam.x=o.x-270/z;cam.y=o.y-270/z;
      ctx.scale(z,z);drawIsland(o,1);ctx.restore();
      c.drawImage(ctx.canvas,0,0,540,540,i*270,0,270,270);
      check(before===JSON.stringify([o.nodes,o.jetty,o.firePos,o.buildSites,o.guardianGate,o.res]),'unchanged map');
    }
    Object.assign(cam,original);
    check(halls.size===2,'two hall palettes');
    check(islands.filter(o=>guardianLandscape(o)).length===2,'only two islands');
    if(!legacy){
      save();
      const d=JSON.parse(localStorage.getItem(SAVE_KEY));
      delete d.labGuide;delete d.tutorial;
      for(const i of d.isl)delete i.caveExplored;
      suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
    }
    return {landmarks,png:sheet.toDataURL()};
  },legacy);
  const first=await paint(false);
  await p.reload();
  const second=await paint(true);
  if(JSON.stringify(first.landmarks)!==JSON.stringify(second.landmarks))throw Error('unstable landmarks');
  if(process.env.CAPTURE==='1')require('fs').writeFileSync('ui-audit/boss-lairs-'+width+'.png',Buffer.from(first.png.split(',')[1],'base64'));
};
module.exports.seed='75';
