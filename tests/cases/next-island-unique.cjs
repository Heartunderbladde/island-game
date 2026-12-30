module.exports=async({p,run,dock})=>{
  await dock();
  await run(()=>{
    state.garrisonGuide.done=true;
    const a=state.docked,list=islands.filter(safeGuideIsland);
    const [b,c,d]=list.filter(o=>o!==a),index=o=>islands.indexOf(o);
    const g=state.nextIslandGuide;
    const old=[b,c,d].map(o=>[o.x,o.y]);
    const arrive=o=>{
      state.docked=o;
      for(const k in o.res)o.res[k]=0;
      updateNextIslandGuide();
      return nextIslandTarget();
    };
    suppressSave=true;
    try{
      [b,c,d].forEach((o,i)=>{o.x=a.x+[10,35,55][i];o.y=a.y});
      check(nearestExplorableIsland(b)===a && arrive(a)===b,'mutually closest');
      check(g.seen.join()===[index(a),index(b)].join() && b.known,'both endpoints recorded');
      check(arrive(b)===c,'skip A on departure from B');
      const visited=new Set([a,b,c]);
      let prev=b,here=c;
      while(visited.size<list.length){
        const target=arrive(here);
        check(list.includes(target) && !visited.has(target),'only fresh safe islands');
        visited.add(target);prev=here;here=target;
      }
      check(g.seen.length===list.length,'whole cycle');
      const first=arrive(here);
      check(first && first!==prev && first!==here && g.seen.length===2,'cycle boundary');
      $('nextIslandClose').click();
      updateNextIslandGuide();
      check(!nextIslandTarget() && g.seen.includes(index(first)),'dismiss remembers both ends');
      const detour=list.find(o=>o!==here && o!==first);
      detour.res.food=1;state.docked=detour;updateNextIslandGuide();
      check(g.seen.includes(index(detour)) && !nextIslandTarget(),'manual visit before depletion');
      check(![here,first,detour].includes(arrive(detour)),'manual visit skips dismissed target');
    }finally{
      [b,c,d].forEach((o,i)=>[o.x,o.y]=old[i]);
      state.docked=a;
    }
    suppressSave=false;save();
    const data=JSON.parse(localStorage.getItem(SAVE_KEY));
    data.nextIslandGuide={target:index(c),seen:[index(a),index(a),index(b),-1,99999,null,'1',
      islands.findIndex(o=>o.guardian),islands.findIndex(o=>o.pirateBase)]};
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(data));
  });
  await p.reload();
  await run(()=>{
    const g=state.nextIslandGuide;
    check(g.seen.length===3 && g.seen[1]===g.from && g.seen[2]===g.target && nextIslandTarget().known,'legacy guide');
    check(g.seen.every(i=>safeGuideIsland(islands[i])) && !safeGuideIsland(antarctica),'sanitized cycle');
  });
};
