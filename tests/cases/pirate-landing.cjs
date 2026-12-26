module.exports=async({run})=>{
  await run(()=>{
    tutorial.active=false;
    pirates.length=ships.length=pballs.length=0;
    pirateT=1e6;
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const offset=(a,dir,d)=>({x:a.x+dir.x*d,y:a.y+dir.y*d});
    const axes=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
    function outerEdge(o,dir){
      const cells=o.shape ? o.shape.shore.map(k=>islandCellPoint(o,k)) :
        o.fort.cells.map(c=>fortWorld(o,c.x,c.y));
      return cells.reduce((a,b)=>(a.x-b.x)*dir.x+(a.y-b.y)*dir.y>0?a:b);
    }
    function ship(pos,tier,raidIsland){
      const kind=PIRATE_KINDS[tier];
      const p={...pos,kind,raidIsland,isPirate:true,hp:kind.hp,maxHp:kind.hp,speed:kind.speed,
        size:kind.size,growth:.5,life:70,fireT:999,seed:1,angle:0};
      pirates.push(p);
      return p;
    }
    function raid(o,p,edge){
      const start={x:p.x,y:p.y};
      let lock;
      for(let i=0;i<1200 && !p.retreat;i++){
        updatePirates(.05);
        check(!insideIsland(o,p.x,p.y),'ship stays in water '+o.name);
        if(o.shape) check(!maskContact(o,p.x,p.y,8),'hull clearance');
        if(!lock) lock=p.raidLanding;
        else check(p.raidLanding===lock,'stable approach');
      }
      check(p.raided && p.retreat,'released before retreat '+o.name);
      check(lock && dist(lock,edge)<38 && dist(lock,p)<30,'nearest accessible berth '+o.name);
      if(o.shape){
        const k=islandPixel(o,lock.x,lock.y);
        check(k<0 || o.shape.sea[k],'open water');
      }else{
        const {rOut}=coastAt(o,Math.atan2(lock.y-o.y,lock.x-o.x));
        check(dist(lock,o)>rOut,'outside walls and lagoons');
      }
      check(dist(start,p)<=dist(start,edge)+1,'no detour to distant jetty');
      const men=o.beasts.filter(b=>b.isRaider && b.home===p);
      check(men.length===[2,3,4][p.kind.tier],'party count');
      for(const b of men){
        check(insideIsland(o,b.x,b.y) && dist(b,edge)<40 && dist(b,p)<50,'same shore on land '+o.name);
        if(o.shape) check(o.shape.main[islandPixel(o,b.x,b.y)],'main island');
      }
      for(let i=0;i<340 && pirates.includes(p);i++){
        updatePirates(.05);
        check(!insideIsland(o,p.x,p.y),'retreat on water');
      }
      check(!pirates.includes(p) && o.beasts.filter(b=>b.home===p).length===men.length,'depart once');
    }

    const [large,garrison]=islands.filter(o=>o.shape).sort((a,b)=>b.R-a.R);
    const {dir,edge}=axes.map(dir=>({dir,edge:outerEdge(large,dir)}))
      .sort((a,b)=>dist(b.edge,large.jetty.edge)-dist(a.edge,large.jetty.edge))[0];
    Object.assign(boat,offset(edge,dir,18));
    findNear();
    check(nearIsl===large && dist(boat,large.jetty.edge)>300,'non-jetty shore');
    toggleDock();
    check(state.docked===large && dist(large.landingPos,edge)<24,'player docks here');
    raid(large,ship(offset(edge,dir,86),0),edge);

    const changed=ship(offset(edge,dir,100),1);
    updatePirates(.05);
    const first=changed.raidLanding;
    check(first && dist(first,edge)<20,'lock before retarget');
    garrison.garrison=2;
    for(const [i,d] of axes.entries()){
      const coast=outerEdge(garrison,d);
      // 旗舰从远处航行超过 18 秒，已指定的驻守岛优先于玩家停靠岛。
      if(i===0){
        Object.assign(changed,offset(coast,d,63),{raidIsland:garrison});
        raid(garrison,changed,coast);
        check(changed.raidLanding!==first,'retargeted');
      }else{
        const p=ship(offset(coast,d,i===1?265:76),i===1?2:1,garrison);
        raid(garrison,p,coast);
        if(i===1) check(p.raidApproachT>18,'slow flagship completes long approach');
      }
    }
    state.docked=null;
    for(const fortress of islands.filter(o=>o.fortScale)){
      for(const d of axes){
        const coast=outerEdge(fortress,d);
        raid(fortress,ship(offset(coast,d,80),1,fortress),coast);
      }
      // 在极坐标采样线之间贴墙起步，船坞凹角的格网可能伸出插值海岸。
      state.docked=fortress;
      for(let i=0;i<COAST_K;i++){
        const a=(i+.5)*2*Math.PI/COAST_K, v={x:Math.cos(a),y:Math.sin(a)};
        const start=offset(fortress,v,coastAt(fortress,a).rOut+8.1);
        if(insideIsland(fortress,start.x,start.y)) continue;
        Object.assign(boat,start);
        const before=fortress.beasts.length;
        const t=ship(start,1,fortress);
        for(let j=0;j<600 && pirates.includes(t);j++){
          updatePirates(.05);
          check(!insideIsland(fortress,t.x,t.y),'clear fortress corner '+fortress.name+' '+i);
        }
        check(t.raided && !pirates.includes(t),'fortress departure');
        fortress.beasts.length=before;
      }
      state.docked=null;
    }
    // 用封闭小岛验证湖水不能作为进攻水域。
    const shape={w:24,h:24,spans:[],dock:[12,2],slots:{}};
    for(let y=2;y<22;y++){
      if(y<6 || y>=18) shape.spans.push(y*24+2,20);
      else shape.spans.push(y*24+2,4,y*24+18,4);
    }
    prepareIslandMask(shape);
    const lake={x:600,y:600,R:120,shape,islandScale:6,beasts:[]};
    islands.push(lake);
    const trapped=ship({x:lake.x,y:lake.y},0,lake);
    for(let i=0;i<400 && pirates.includes(trapped);i++) updatePirates(.05);
    check(!trapped.raidLanding && !lake.beasts.length && !pirates.includes(trapped),'no lake raid or endless circling');
    islands.pop();
    const legacy={x:600,y:600,R:130,name:'旧环岛',beasts:[],
      coast:{rOut:Array(COAST_K).fill(130),rIn:Array(COAST_K).fill(65)}};
    islands.push(legacy);
    const shore=offset(legacy,axes[3],legacy.R);
    raid(legacy,ship(offset(shore,axes[3],17),2,legacy),shore);
    const chase=ship(offset(shore,axes[3],62),0);
    state.docked=legacy;
    updatePirates(.05);
    const pending=chase.raidLanding;
    check(pending && !chase.raided,'approaching docked island');
    pending.landing={x:legacy.x,y:legacy.y};
    updatePirates(.05);
    check(chase.raidLanding!==pending && !chase.raided,'invalid land reselected');
    state.docked=null;
    for(let i=0;i<60;i++) updatePirates(.05);
    check(!chase.raidLanding && !chase.raided && !legacy.beasts.some(b=>b.home===chase),'no undocked raid');
    islands.pop();
  });
};
