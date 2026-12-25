// 清剿双箱由战斗结算独立发放。这里只分配旧岛资源池，不生成额外掉落。
function setupFortTreasure(o,saved){
  const blocked=[...o.fort.rewards.map(pt=>fortTilePoint(o,pt)),...o.buildings.map(b=>b.pos),o.dockPos,o.cavePos,o.smithyPos,o.armoryPos].filter(Boolean);
  const cells=o.fort.cells.filter(c=>{
    if(!'PSMGD'.includes(o.fort.terrain[c.ty][c.tx])) return false;
    if(o.fort.placements.some(p=>{
      if(p.id.startsWith('prop_treasure_chest') || p.layer==='reef') return false;
      const a=FORT_ASSETS[p.id];
      return Math.abs(c.x-p.x)<a.w/2+12 && c.y>p.y-a.pivot[1]-6 && c.y<p.y+24;
    })) return false;
    const p=fortWorld(o,c.x,c.y);
    return blocked.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>20);
  });
  const spots=[];
  for(let i=0;i<6;i++){
    let best,score=-1;
    for(const c of cells){
      const d=Math.min(900,...spots.map(q=>Math.hypot(c.x-q.u,c.y-q.v)));
      if(d>score){best=c;score=d}
    }
    if(!best || !score) break;
    spots.push({...fortWorld(o,best.x,best.y),u:best.x,v:best.y,loot:{},left:0});
  }
  // 存档只存各点剩余量。逐类核对总账，兼容缺字段的旧档与空库存。
  for(const k of Object.keys(o.max)){
    const total=Math.max(0,Math.floor(Number(o.res[k])||0));
    o.res[k]=total;
    const valid=saved?.length===spots.length && saved.every(a=>Number.isSafeInteger(a?.[k]) && a[k]>=0) &&
      saved.reduce((sum,a)=>sum+a[k],0)===total;
    spots.forEach((q,i)=>{
      const n=valid?saved[i][k]:Math.floor(total/spots.length)+Number(i<total%spots.length);
      q.loot[k]=n;q.left+=n;
    });
  }
  o.treasure=spots;
}
function seekFortTreasure(o,w){
  w.pick=w.pk=w.route=null;
  w.digging=false;
  const n=o.treasure.length;
  let spot=null;
  for(let i=0;i<n;i++){
    const q=o.treasure[(w.idx+i)%n];
    if(q.left){spot=q;break}
  }
  w.treasure=spot;
  if(w.st!=='work') w.st=spot?'shore':'wait';
  if(!spot){w.t=3;return}
  const p=islandSpreadSpot(o,spot.x,spot.y,w.idx%6,7);
  w.tx=p.x;w.ty=p.y;
  w.digTime=2.4;
}
function searchFortTreasure(o,w,dt){
  if(!w.treasure?.left) seekFortTreasure(o,w);
  const q=w.treasure;
  if(!q) return;
  if(!moveTo(w,w.tx,w.ty,crewSpd(),dt,o)){
    w.digging=false;
    return;
  }
  w.digging=true;
  w.digTime-=dt;
  if(w.digTime>0) return;
  const k=Object.keys(q.loot).sort((a,b)=>q.loot[b]-q.loot[a])[0];
  const n=Math.min(3,q.loot[k],o.res[k]);
  if(n>0){
    q.loot[k]-=n;q.left-=n;o.res[k]-=n;
    creditIsland(o,k,n);
    if(state.docked===o) floatText(w.x,w.y-13,RES_CN[k]+' +'+n,'#ffe5a0');
  }
  seekFortTreasure(o,w);
}
