// 地图随机流到此已经生成了旧档所需的索引、资源池、树木与节点数。
// 模板选择与摆放用独立流，避免一次补位改变后续岛屿。
function assignIslandShapes(arr,start,boss){
  const rng=seededRandom(mapSeed^0xb051ad), natural=arr.filter(o=>!o.fortScale);
  const shapes=ISLAND_ART.shapes;
  const simple=shapes.reduce((best,t,j)=>t.startScore<shapes[best].startScore?j:best,0);
  const preferred=new Map([[start,simple],[boss,6]]);
  const caves=shapes.map((t,j)=>j).filter(j=>shapes[j].slots.cave && j!==simple && j!==6);
  if(rng()<.5) caves.reverse();
  for(const o of natural) if(o.guardian) preferred.set(o,caves.pop());
  const used=new Set(preferred.values());
  function choose(i,prev){
    if(i===natural.length) return used.size===8;
    const o=natural[i],fixed=preferred.get(o);
    const order=fixed!==undefined?[fixed]:ISLAND_ART.shapes.map((t,j)=>{
      const affinity=o.cave && t.slots.cave ? 2 :
        (t.slots.wood && o.max.wood>300 || t.slots.ore && o.max.stone>160) ? 1 : 0;
      return {j,score:rng()+affinity-(used.has(j)?4:0)};
    }).sort((a,b)=>b.score-a.score).map(v=>v.j);
    for(const j of order){
      if(j===prev) continue;
      const was=used.has(j);
      used.add(j);
      if(8-used.size<natural.length-i && choose(i+1,j)){
        setIslandShape(o,j,arr.indexOf(o));
        return true;
      }
      if(!was) used.delete(j);
    }
    return false;
  }
  if(!choose(0,-1)) throw Error('无法分配岛屿模板');
}
function setIslandShape(o,j,index){
  const t=o.shape=ISLAND_ART.shapes[j];
  o.layoutSeed=mapSeed^Math.imul(index+1,0x13a5ba1d);
  o.islandScale=o.R/t.radius;
  o.propScale=Math.min(.78,.38+o.islandScale*.16);
  o.coast=o.carve=o.lagoon=null;
  o.patches=[];o.ground=[];o.deco=[];
  o.jetty=maskDock(o);
  const rng=seededRandom(o.layoutSeed);
  for(const b of [...o.beasts,o.boss].filter(Boolean)){
    const p=maskLandPoint(o,14,rng);
    Object.assign(b,p,{tx:p.x,ty:p.y});
  }
}
function naturalBuildingPlot(o,occupied){
  const fixed=[o.jetty.landing,o.portSite,o.guardianGate,o.campPos,...occupied].filter(Boolean);
  let best,score=-Infinity;
  for(let i=0;i<90;i++){
    const p=sampleOn(o,21);
    const gap=Math.min(...fixed.map(q=>Math.hypot(q.x-p.x,q.y-p.y)));
    const clearance=Math.min(...o.scenery.map(q=>Math.hypot(q.x-p.x,q.y-p.y)-q.r));
    const value=Math.min(60,gap)+Math.min(26,clearance);
    if(value>score){score=value;best=p}
  }
  return best;
}
function layoutNaturalIsland(o,types){
  const t=o.shape,occupied=[],props=[],scale=o.propScale;
  let rng=seededRandom(o.layoutSeed);
  const worldSlot=key=>t.slots[key] && islandWorld(o,...t.slots[key]);
  const reserve=(p,r)=>{occupied.push({x:p.x,y:p.y,r});return {x:p.x,y:p.y}};
  const gap=(p,r)=>occupied.reduce((g,q)=>Math.min(g,Math.hypot(p.x-q.x,p.y-q.y)-r-q.r),Infinity);
  function place(r,target,inset=r,optional=false){
    const valid=p=>t.main[islandPixel(o,p.x,p.y)] && t.depth[islandPixel(o,p.x,p.y)]*o.islandScale>=inset;
    if(target && valid(target) && gap(target,r)>=0) return reserve(target,r);
    let best,score=-Infinity;
    for(let i=0;i<(target?160:65);i++){
      const p=maskLandPoint(o,inset,rng), d=gap(p,r);
      if(d<0 && optional) continue;
      const value=target && d>=0 ? 10000-Math.hypot(target.x-p.x,target.y-p.y) : d;
      if(value>score){score=value;best=p}
      if(!target && d>=2) break;
    }
    return best && reserve(best,r);
  }
  function prop(id,p,r,role){
    if(p) props.push({...p,id,r,role});
  }
  const jet=o.jetty;
  reserve(jet.landing,21);
  prop('landmark_wooden_jetty',jet.edge,18,'dock');
  // 单独保留造船坞位置，避免与登陆栈桥、捕鱼场共用一个锚点。
  o.portSite=reserve(maskBank(o,occupied),20);
  if(o.dock) o.dockPos={...o.portSite};
  if(o.guardian){
    o.guardianGate=place(20,worldSlot('cave'));
    prop('landmark_cave_open',o.guardianGate,20,'guardian');
  }
  o.cavePos=o.cave?place(18,worldSlot('cave')||worldSlot('ruin')):null;
  prop('landmark_cave_open',o.cavePos,18,'cave');
  o.campPos=place(13,worldSlot('camp'));
  if(o.smithy) o.smithyPos=place(19,o.smithyPos);
  if(o.armory) o.armoryPos=place(19,o.armoryPos);
  const saved=[...(o.buildSites||[])],remaining=o.buildings.slice();
  o.buildSites=types.map(type=>{
    const b=remaining.find(b=>b.type===type);
    if(b) remaining.splice(remaining.indexOf(b),1);
    const s=saved.find(s=>s.type===type && (!b || slotBuilding(o,s)===b)) || saved.find(s=>s.type===type);
    if(s) saved.splice(saved.indexOf(s),1);
    const target=b?.pos||s;
    const p=type==='ranch'?reserve(fishingDirection(o,target) && gap(target,19)>=0 &&
      t.main[islandPixel(o,target.x,target.y)] ? target : maskBank(o,occupied),19):place(19,target,14);
    if(b) b.pos={...p};
    return {type,...p};
  });
  for(const b of remaining){
    b.pos=b.type==='ranch'?reserve(maskBank(o,occupied),18):place(18,b.pos,12);
  }
  // 已保存的建筑/工位可跳过寻位，不影响下一阶段的地标、树木与资源随机流。
  rng=seededRandom(o.layoutSeed^0x6bb3a51);
  const density=Math.min(.85,.32+o.R/850);
  const marks={wreck:'shipwreck_ribs',ruin:rng()<.5?'ruin_arch':'ruin_obelisk',chest:'treasure_mound',tidepool:'tidepool_lush'};
  let budget=o.R<235 && !t.slots.wreck?1:2;
  if(t.slots.camp && (o.R>230 || o===startingIsland)){
    prop('landmark_tent_canvas',o.campPos,13,'camp');
    prop('landmark_campfire_camp',place(10,{x:o.campPos.x+25,y:o.campPos.y+5},8,true),10,'camp');
    budget--;
  }
  const order=t.biome==='sandbar'?['tidepool','wreck','chest']:Object.keys(marks);
  for(const key of order){
    if(!budget || !t.slots[key]) continue;
    const p=place(15,worldSlot(key),10,true);
    if(p){prop('landmark_'+marks[key],p,15,key);budget--}
  }
  rng=seededRandom(o.layoutSeed^0x51ff19);
  const biome=ISLAND_ART.scatter[t.biome],pick=list=>list[Math.floor(rng()*list.length)];
  let ore=0;
  for(const node of o.nodes){
    const slot=node.kind==='stone'?worldSlot(++ore===1?'ore':'ore2'):null;
    Object.assign(node,place(8,slot,9));
    props.push({node,x:node.x,y:node.y,r:8,role:'node'});
  }
  let largeTrees=Math.round(biome.tree_count*density);
  for(const tree of o.trees){
    const large=largeTrees-->0,r=large?11:7,p=place(r,null,8);
    tree.dx=p.x-o.x;tree.dy=p.y-o.y;
    props.push({...p,r,tree,id:large?pick(biome.trees):null,role:'trees'});
  }
  for(const [group,count] of [['rocks','rock_count'],['foliage','foliage_count'],['shore','shore_count']]){
    for(let i=0;i<Math.round(biome[count]*density);i++){
      const id=pick(biome[group]),r=Math.ceil(ISLAND_ART.sprites[id].w*scale/2)+1;
      if(group!=='shore'){prop(id,place(r,null,6,true),r,group);continue}
      for(let j=0;j<70;j++){
        const p=islandCellPoint(o,pick(t.shore));
        if(gap(p,r)>=0){prop(id,reserve(p,r),r,group);break}
      }
    }
  }
  o.scenery=props.sort((a,b)=>a.y-b.y);
  return o.buildSites;
}
