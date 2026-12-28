module.exports=async({run})=>run(()=>{
  const first=nearestExplorableIsland(startingIsland);
  function verify(o,target){
    for(const k of target?['fiber','stone','food','water']:['food','water']){
      check(o.max[k]>0 && o.nodes.some(n=>n.kind===k && insideIsland(o,n.x,n.y)),k);
    }
    for(const type of target?['quarry','ranch','distillery']:['ranch','distillery']){
      check(o.buildSites.some(s=>s.type===type),type);
    }
  }
  check(!startingIsland.buildings.some(b=>b.type==='quarry'),'no starting quarry');
  verify(first,true);
  for(const o of islands){
    if(o!==startingIsland && o.ring===1 && !o.guardian && !o.pirateBase && !o.boss && !o.fort)verify(o,false);
  }
  const random=Math.random;
  try{
    for(const seed of [1,26,1337]){
      Math.random=seededRandom(seed);
      const arr=makeRingIslands(ringMapPlan(seed));
      const o=arr.find((v,i)=>i && v.shape && !v.guardian && !v.boss && !v.pirateBase && !v.fort);
      o.max.stone=o.res.stone=0;o.nodes=o.nodes.filter(n=>n.kind!=='stone');
      layoutNaturalIsland(o,['lumber']);
      const pos={...o.buildSites[0]},b={type:'lumber',pos:{...pos},level:3};
      o.buildings.push(b);
      supplyIslandNodes(o,o);
      layoutNaturalIsland(o,supplyIslandSites(o,[],o));
      verify(o,true);
      check(o.res.stone===0 && b.pos.x===pos.x && b.pos.y===pos.y && slotBuilding(o,o.buildSites[0])===b,'saved site');
    }
  }finally{Math.random=random}
});
