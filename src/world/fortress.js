// 地形与装饰分离。四座要塞共用同一份局部网格，世界坐标只做平移和等比缩放。
const FORT_BUILDINGS = {still:'pirate_tavern',forge:'black_sail_armory',depot:'pirate_loot_warehouse'};
const FORT_TILE = FORT_LAYOUT.tile_size;
const fortGrid = FORT_LAYOUT.terrain.map(row => Array.from(row, ch => ch!=='.' && ch!=='~'));
for(const {tx,ty} of FORT_LAYOUT.bridges) fortGrid[ty][tx] = true;
const fortCells = [];
fortGrid.forEach((row,ty)=>row.forEach((land,tx)=>{
  if(land) fortCells.push({tx,ty,x:(tx+.5)*FORT_TILE,y:(ty+.5)*FORT_TILE});
}));
function fortWorld(o,x,y){
  return {x:o.x+(x-FORT_LAYOUT.width_px/2)*o.fortScale,y:o.y+(y-FORT_LAYOUT.height_px/2)*o.fortScale};
}
function fortCell(o,x,y){
  return {tx:Math.floor(((x-o.x)/o.fortScale+FORT_LAYOUT.width_px/2)/FORT_TILE),
          ty:Math.floor(((y-o.y)/o.fortScale+FORT_LAYOUT.height_px/2)/FORT_TILE)};
}
function fortNearest(o,x,y,cells=fortCells){
  let best, distance=Infinity;
  for(const cell of cells){
    const p=fortWorld(o,cell.x,cell.y), d=(x-p.x)**2+(y-p.y)**2;
    if(d<distance){best=p;distance=d}
  }
  return best;
}
function setupFortress(o){
  o.fortScale = Math.min(1,Math.max(.5,Math.floor(o.R/128)/4));
  // 航行沿用极坐标外岸接口，步行始终查真实瓦片，包括内港和两座吊桥。
  o.carve=null; o.lagoon=null;
  o.coast.hasInner=false;
  for(let i=0;i<COAST_K;i++){
    const a=i/COAST_K*Math.PI*2;
    let r=520;
    while(r>0 && !insideIsland(o,o.x+Math.cos(a)*r*o.fortScale,o.y+Math.sin(a)*r*o.fortScale)) r--;
    o.coast.rOut[i]=(r+1)*o.fortScale;
    o.coast.rIn[i]=0;
  }
  o.R=512*o.fortScale;
  o.campCenter=fortWorld(o,512,320);
  for(const b of o.campBuildings){
    const p=FORT_LAYOUT.placements.find(p=>p.id===FORT_BUILDINGS[b.type]);
    Object.assign(b,fortWorld(o,p.x,p.y));
  }
  const posts=[[480,336],[304,400],[720,400],[544,272]];
  o.campGuardSpots=o.beasts.map((b,i)=>{
    const p=fortWorld(o,...posts[i]);
    Object.assign(b,p,{tx:p.x,ty:p.y,homeX:p.x,homeY:p.y});
    return p;
  });
  // 保留岛上资源和建造位，避开建筑及通道；不消耗新的地图随机数。
  const open=fortCells.filter(c=>!FORT_LAYOUT.placements.some(p=>p.role &&
    Math.abs(c.x-p.x)<FORT_ASSETS[p.id].w/2+12 && c.y>p.y-FORT_ASSETS[p.id].pivot[1] && c.y<p.y+20));
  const placed=[];
  for(const pt of [o.cavePos,o.smithyPos,o.armoryPos,o.campPos,...(o.buildSites||[]),...o.nodes].filter(Boolean)){
    const available=open.filter(c=>{
      const p=fortWorld(o,c.x,c.y);
      return placed.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=24);
    });
    Object.assign(pt,fortNearest(o,pt.x,pt.y,available.length?available:open));
    placed.push(pt);
  }
}
