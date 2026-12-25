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
  // 岛心、要塞、资源池和节点数已经按原地图生成。只放大自然岛的世界坐标。
  o.baseRadius??=o.R;
  // 在上一版 1.3 倍的长宽上再放大 20%，读档时始终从原半径计算。
  o.R=o.baseRadius*1.56;
  o.islandScale=o.R/t.radius;
  o.propScale=Math.min(.78,.38+o.baseRadius/t.radius*.16);
  // 给初始船和目标圈留出水面，避免岛屿扩张后开局就在停靠范围内。
  const cx=WORLD_W/2,cy=WORLD_H/2,d=Math.hypot(o.x-cx,o.y-cy),gap=48;
  if(d<o.R+gap && maskContact(o,cx,cy,gap)){
    o.x=cx+(o.x-cx)*(o.R+gap)/d;
    o.y=cy+(o.y-cy)*(o.R+gap)/d;
  }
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
  const fixed=[o.jetty.landing,o.portSite,o.guardianGate,o.campPos,o.firePos,...occupied].filter(Boolean);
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
    // 小岛上最后几棵树可能错过余下的空位，必放物件再沿主岛格点查漏。
    if(!optional && gap(best,r)<0){
      for(const k of t.cells){
        if(t.depth[k]*o.islandScale<inset) continue;
        const p=islandCellPoint(o,k);
        if(gap(p,r)>=0){best=p;break}
      }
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
  // 给火堆和第一圈座位预留一整片空地，树、工位与资源点随后避让。
  o.firePos=place(39,worldSlot('camp'));
  o.campSeats=null;
  prop('landmark_campfire_camp',o.firePos,10,'camp');
  o.campPos=place(13);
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
  // 已保存的建筑/工位可跳过寻位，不影响树木与资源随机流。
  const density=Math.min(.85,.32+o.baseRadius/850);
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
    for(let i=0;i<Math.round(biome[count]*density*.5);i++){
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
