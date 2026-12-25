// 主题坐标以瓦片为单位。地形块 [左,顶,宽,高,材质] 按顺序覆盖。
// 各主题从同一份素材索引取图，行走格、分层、背景帧只在主题内复用。
function makeFortLayout(spec){
  const {width_tiles:w,height_tiles:h}=FORT_LAYOUT;
  const layout={...FORT_LAYOUT,...spec,backgrounds:[],layers:{}};
  if(!spec.blocks){
    // 原黑市摊的脚点刚好在码头缺口边界，退到相邻的实心甲板上。
    layout.placements=FORT_LAYOUT.placements.map(p=>p.id==='market_stall_black'?{...p,y:10.85*FORT_TILE}:p);
  }else{
    const tiles=Array.from({length:h},()=>Array(w).fill('.'));
    for(const [x,y,width,height,ch] of spec.blocks){
      for(let j=y;j<y+height;j++) tiles[j].fill(ch,x,x+width);
    }
    layout.terrain=tiles.map(row=>row.join(''));
    layout.bridges=spec.ropes.map(([tx,ty])=>({id:'bridge_rope_h',tx,ty}));
    layout.stairs=spec.steps.map(([tx,ty])=>({id:'stairs_timber',tx,ty}));
    layout.walls=spec.ramparts.flatMap(([x,ty,count,id='wall_stone_h'])=>
      Array.from({length:count},(_,i)=>({id,tx:x+i,ty})));
    layout.placements=[];
    function add(id,[x,y],role,layer='entity'){
      layout.placements.push({id,x:x*FORT_TILE,y:y*FORT_TILE,role,layer});
    }
    for(const [key,pt] of Object.entries(spec.facilities)) add(FORT_BUILDINGS[key],pt,key);
    add('watchtower_beacon',spec.towers[0],'beacon_west');
    add('watchtower_beacon',spec.towers[1],'beacon_east');
    for(const [id,...points] of spec.scenery){
      const layer=id.startsWith('ship_') || id.startsWith('boat_') || id==='prop_shipwreck_bow'?'water_entity':
        id.startsWith('prop_reef')?'reef':id==='skull_sea_gate'?'overhead':'entity';
      for(const point of points) add(id,point,id.startsWith('prop_')?null:id,layer);
    }
  }
  layout.grid=layout.terrain.map(row=>Array.from(row,ch=>!'.~'.includes(ch)));
  for(const {tx,ty} of layout.bridges) layout.grid[ty][tx]=true;
  layout.cells=[];
  layout.grid.forEach((row,ty)=>row.forEach((land,tx)=>{
    if(land) layout.cells.push({tx,ty,x:(tx+.5)*FORT_TILE,y:(ty+.5)*FORT_TILE});
  }));
  for(const layer of ['reef','water_entity','entity','overhead']){
    layout.layers[layer]=layout.placements.filter(p=>p.layer===layer && !p.id.startsWith('prop_treasure_chest'))
      .sort((a,b)=>a.y-b.y);
  }
  return layout;
}

const fortLayouts=[
  makeFortLayout({
    id:'citadel',title:'军械主堡',center:[16,10],
    guards:[[15,10.5],[9.5,12.5],[22.5,12.5],[17,8.5]],
    reserves:[[6.5,13.5],[25.5,12.5]],rewards:[[15,12.5],[17,12.5]],
    harbour:[16,15]
  }),
  makeFortLayout({
    id:'market',title:'黑市港',center:[13,11.5],
    guards:[[12.5,12.5],[6.5,13.5],[21.5,10.5],[17.5,9.5]],
    reserves:[[10.5,17.5],[23.5,13.5]],rewards:[[12.5,14.5],[14.5,14.5]],
    harbour:[18,16],
    blocks:[
      [3,5,25,14,'~'],[5,4,8,5,'M'],[3,6,12,7,'S'],[6,8,20,5,'P'],
      [4,12,11,4,'P'],[5,16,6,4,'P'],[11,13,5,2,'V'],[13,6,8,3,'P'],
      [21,10,7,5,'S'],[23,14,4,4,'P'],[27,7,4,4,'M'],[28,11,2,2,'P'],
      [1,14,2,3,'M'],[12,17,4,2,'P'],[10,17,3,1,'P']
    ],
    ropes:[[3,15],[26,9]],steps:[[8,7.5],[22,11.5]],ramparts:[[4,6,3],[27,10,4],[5,19,6,'wall_timber_h']],
    facilities:{still:[8.4,10.8],forge:[24.4,12.5],depot:[17.7,8.2]},
    towers:[[6.5,18.4],[28.8,9.4]],
    scenery:[
      ['captains_citadel',[9,6.8]],['market_stall_red',[11.6,10.4],[16.5,11.5],[7.6,15.3]],
      ['market_stall_black',[13.9,10.4],[18.8,11.5],[10,15.3]],
      ['pirate_dock_shed',[24.5,16.5]],['cannon_bastion_w',[2,16.4],[4.3,9.5]],
      ['cannon_bastion_e',[26.8,13.4]],['ship_pirate_sloop_w',[18.8,17.6]],
      ['ship_pirate_galleon',[21,22]],['boat_rowboat_cargo',[16.9,15],[12.6,16.7],[27.9,16.5]],
      ['boat_rowboat',[4,18.8]],['prop_crane_timber',[21.5,12.5],[15.2,14.4]],
      ['prop_skull_flag_tall',[5.5,5.6],[20.4,7.1],[27.4,8.8]],
      ['prop_lantern_post',[5.6,12.2],[10.3,11.6],[14.9,11.5],[19.7,12.7],[22.9,14.2],[11.5,14.7]],
      ['prop_crate_stack',[16,8.5],[19.6,8.7],[26,16.6],[10.2,18.6]],
      ['prop_barrel_cluster',[6.6,11.2],[9.8,11.6],[22.3,11.5],[13.6,14.7]],
      ['prop_campfire',[8.4,17.2],[14.5,18.7]],['prop_rum_table',[8,12],[5.4,14.1],[18,12.5]],
      ['prop_mooring_bollard',[11.5,17.8],[15.4,18.7],[23.5,17.8]],
      ['prop_banner_crimson',[6.7,6.4],[11.2,6.4]],['prop_reef_rock_lg',[2.5,6.1],[22.6,5.5],[29,19.3]],
      ['prop_reef_rock_md',[3.5,21],[13,21.6],[26.8,6.2],[29.6,15.3]]
    ]
  }),
  makeFortLayout({
    id:'shipyard',title:'船坞要塞',center:[16,9.5],
    guards:[[15.5,11.5],[8.5,8.5],[24.5,12.5],[16.5,16.5]],
    reserves:[[5.5,15.5],[26.5,16.5]],rewards:[[15.5,18.5],[17.5,18.5]],
    harbour:[10,15],
    blocks:[
      [3,7,26,14,'~'],[3,6,25,4,'S'],[2,8,6,9,'P'],[4,15,3,5,'V'],
      [13,5,6,14,'P'],[14,13,4,7,'V'],[23,8,6,11,'P'],[24,4,5,5,'M'],
      [9,10,4,2,'P'],[19,10,3,2,'P'],[7,13,2,2,'P'],[22,15,2,2,'P'],
      [9,3,3,3,'M'],[29,10,2,3,'M']
    ],
    ropes:[[8,10],[22,10]],steps:[[5,9.2],[16,8.6],[25,8.5]],ramparts:[[3,6,4],[13,5,6],[24,18,5,'wall_timber_h']],
    facilities:{still:[26,7.5],forge:[15.8,8.6],depot:[6.2,8.9]},
    towers:[[5,16.3],[25.8,17.5]],
    scenery:[
      ['shipyard_drydock',[5.2,12.6],[16,13.7],[25.6,12.4]],
      ['pirate_dock_shed',[10.8,11.5],[20.7,11.4]],
      ['cannon_bastion_w',[3.1,9],[10.4,5.7]],['cannon_bastion_e',[27.6,6.5],[29.7,12.6]],
      ['ship_pirate_galleon',[10.9,17.8],[20.3,20.4]],['ship_pirate_sloop_e',[20.4,15]],
      ['ship_pirate_sloop_w',[8.5,21.8]],['boat_rowboat_cargo',[11.8,19.7],[22.1,13.2]],
      ['boat_rowboat',[2.7,19.2],[27,20.9]],['prop_shipwreck_bow',[25,22.4]],
      ['prop_crane_timber',[7.9,14.6],[13.6,11.4],[18.1,15.3],[22.6,16.1],[28.4,14.1]],
      ['prop_anchor_heavy',[15,18.2],[6,19.6],[25.3,14.5]],['prop_rope_coil',[7.1,13.6],[17,16.1],[23.7,12.9]],
      ['prop_skull_flag_tall',[9.3,4.4],[24.4,5.3],[17.9,6.5]],
      ['prop_banner_crimson',[13.8,7],[23.6,9.1]],['prop_crate_stack',[4.6,9.4],[7.6,9.7],[19.7,9.6],[10.2,8.7]],
      ['prop_brazier',[14.4,8.6],[17.6,8.6],[11.5,5.6]],['prop_campfire',[20.8,8.3],[11.9,8.4]],
      ['prop_lantern_post',[4.1,18.2],[14.3,17.2],[17.8,17.2],[27.8,17.8]],
      ['prop_reef_rock_lg',[2,4.6],[21,4.2],[29.5,20.6]],['prop_reef_rock_md',[13,3.8],[2.8,22],[15.7,22.1],[30,7.6]]
    ]
  }),
  makeFortLayout({
    id:'beacons',title:'烽火堡垒',center:[16,15.6],
    guards:[[13.5,13.5],[10.5,11.5],[21.5,11.5],[17.5,15.5]],
    reserves:[[6.5,8.5],[25.5,8.5]],rewards:[[14.5,16.5],[17.5,16.5]],
    harbour:[16,8],
    blocks:[
      [4,5,24,14,'~'],[4,4,7,9,'S'],[21,4,7,9,'S'],[5,3,5,3,'M'],[22,3,5,3,'M'],
      [9,9,4,6,'P'],[19,9,4,6,'P'],[12,11,8,7,'S'],[14,10,4,2,'P'],
      [1,7,2,4,'M'],[29,7,2,4,'M'],[5,13,5,5,'P'],[22,13,5,5,'P'],
      [7,17,5,3,'S'],[20,17,5,3,'S'],[11,17,3,2,'P'],[18,17,3,2,'P'],
      [14,18,4,2,'V'],[3,11,2,2,'S'],[27,11,2,2,'S']
    ],
    ropes:[[3,9],[28,9]],steps:[[10.6,12.5],[20.5,12.5]],ramparts:[[5,5,5],[22,5,5],[7,19,5],[20,19,5]],
    facilities:{still:[23.8,12.8],forge:[8.2,12.8],depot:[16,14.6]},
    towers:[[7.4,7.3],[24.5,7.3]],
    scenery:[
      ['cannon_bastion_w',[2,10.4],[4.5,12.6],[8.2,19.3]],
      ['cannon_bastion_e',[30,10.4],[27.6,12.6],[23.8,19.3]],
      ['skull_sea_gate',[16,11.4]],['pirate_dock_shed',[6.8,16.6],[25.2,16.6]],
      ['ship_pirate_sloop_e',[12.8,8.4]],['ship_pirate_sloop_w',[19.2,8.4]],
      ['boat_rowboat',[10.8,16.7],[21.3,16.7]],['prop_shipwreck_bow',[3.5,18.8],[28.7,19]],
      ['prop_skull_flag_tall',[5.3,4.4],[9.6,4.4],[22.4,4.4],[26.7,4.4],[15.8,19.4]],
      ['prop_brazier',[5.8,7.2],[8.9,7.2],[23.1,7.2],[26.1,7.2],[13.5,12.5],[18.4,12.5],[14.5,18.9],[17.5,18.9]],
      ['prop_banner_crimson',[11,10.2],[21,10.2],[13,15.5],[19,15.5]],
      ['prop_campfire',[10.8,18.9],[21.3,18.9]],['prop_weapon_rack',[6.3,12.8],[9.9,12.8],[14,14.8]],
      ['prop_cannonball_pile',[4.9,9.5],[27.1,9.5],[8.8,17.9],[23.2,17.9]],
      ['prop_hanging_cage',[11.5,14.3],[20.5,14.3]],['prop_crate_stack',[17.8,14.9],[25.6,12.9]],
      ['prop_reef_rock_lg',[2.3,5.7],[16.2,5.7],[29.7,5.7],[5,21.1],[27,21.1]],
      ['prop_reef_rock_md',[12.8,4.8],[19.2,4.8],[2,14.2],[30,14.2],[12.5,22],[19.5,22]]
    ]
  })
];
function shuffledForts(){
  const pool=fortLayouts.slice(),rng=seededRandom(mapSeed^0x26fc1a7b);
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  return pool;
}
