for(const asset of Object.values(FORT_ASSETS)){
  asset.img = new Image();
  asset.img.src = asset.src;
}
function fortSprite(c,id,x,y,t){
  const {img,w,h,pivot,frames,fps}=FORT_ASSETS[id];
  const frame=Math.floor(t*fps)%frames;
  c.drawImage(img,frame*w,0,w,h,Math.round(x-pivot[0]),Math.round(y-pivot[1]),w,h);
}
// 原纹理每四像素一条高反差接缝，手机缩小后接缝与钉子会轮流消失。
// 八像素宽的板材保留错缝和木纹，坐标只由瓦片决定，三帧水面共用相同纹理。
function fortPlanks(c,tx,ty,vertical){
  c.save();
  c.translate(tx*FORT_TILE,ty*FORT_TILE);
  if(vertical) c.transform(0,1,1,0,0,0);
  for(let i=0;i<4;i++){
    const y=i*8,seed=(tx*37+ty*13+i*19)%31;
    c.fillStyle=['#84593d','#895e40','#8e6142'][seed%3];
    c.fillRect(0,y,32,8);
    c.fillStyle='#67432f';c.fillRect(0,y+6,32,2);
    c.fillStyle='#9f714d';c.fillRect(0,y,32,1);
    c.fillStyle='#775036';c.fillRect(seed%17,y+4,9,1);
    if(seed%2){
      const join=4+seed%24;
      c.fillStyle='#613e2b';c.fillRect(join,y,2,6);
      c.fillRect(join-3,y+2,1,2);c.fillRect(join+4,y+2,1,2);
    }
  }
  c.restore();
}
// 三帧水面共用地形底图缓存，避免每帧重画数百块瓦片。
function fortBackground(o,t){
  const {backgrounds:fortBackgrounds,layers:fortLayers,cells:fortCells}=o.fort;
  const key=Math.floor(t*FORT_ASSETS.tile_water_deep.fps)%3;
  if(fortBackgrounds[key]) return fortBackgrounds[key];
  const canvas=document.createElement('canvas');
  const {width_px,height_px,width_tiles,height_tiles,terrain,legend,bridges,stairs}=o.fort;
  canvas.width=width_px; canvas.height=height_px;
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  const land=(x,y)=>terrain[y]?.[x] && !'.~'.includes(terrain[y][x]);
  for(let y=0;y<height_tiles;y++) for(let x=0;x<width_tiles;x++){
    const ch=terrain[y][x];
    fortSprite(c,legend[ch==='~'?'~':'.'],(x+.5)*FORT_TILE,(y+1)*FORT_TILE,t);
  }
  // 仅在外围深水衔接世界海色，不改变贴图采样。
  c.save();
  c.globalCompositeOperation='destination-in';
  for(const [w,h] of [[width_px,0],[0,height_px]]){
    const fade=c.createLinearGradient(0,0,w,h);
    for(const pos of [0,.13,.87,1]) fade.addColorStop(pos,pos===0 || pos===1?'transparent':'black');
    c.fillStyle=fade; c.fillRect(0,0,width_px,height_px);
  }
  c.restore();
  for(const {tx,ty,x,y} of fortCells){
    if(!land(tx,ty)) continue;
    const ch=terrain[ty][tx];
    if(ch==='P' || ch==='V') fortPlanks(c,tx,ty,ch==='V');
    else fortSprite(c,legend[ch],x,y+FORT_TILE/2,t);
  }
  for(const {tx,ty,x,y} of fortCells){
    if(!land(tx,ty) || land(tx,ty+1)) continue;
    const wood='PV'.includes(terrain[ty][tx]);
    const id=wood ? 'tile_deck_stilt_front' : 'tile_stone_cliff_front';
    fortSprite(c,id,x,y+FORT_TILE*1.5,t);
  }
  for(const {id,tx,ty} of [...bridges,...stairs]) fortSprite(c,id,(tx+.5)*FORT_TILE,(ty+1)*FORT_TILE,t);
  for(const p of [...fortLayers.reef,...fortLayers.water_entity]) fortSprite(c,p.id,p.x,p.y,t);
  for(const {id,tx,ty} of o.fort.walls) fortSprite(c,id,(tx+.5)*FORT_TILE,(ty+1)*FORT_TILE,t);
  return fortBackgrounds[key]=canvas;
}
function drawFortBackground(o,t){
  // 1.5 倍等缩放下，像素中心恰落在相邻纹素边界时，平移会让舍入误差改变采样侧。
  // 仅将缓存底图偏移 1/1024 个源像素，保持整数画布原点和最近邻采样。
  const bias=1/1024;
  ctx.drawImage(fortBackground(o,t),bias,bias);
}
const fortLights={black_sail_armory:22,watchtower_beacon:79,prop_brazier:20,prop_campfire:12,skull_sea_gate:42};
// 缩放级别可为小数。先合成相机和要塞变换，再把整层原点对齐到画布像素。
function fortTransform(o,x,y){
  const m=ctx.getTransform(),s=o.fortScale;
  const left=x-o.fort.width_px*s/2,top=y-o.fort.height_px*s/2;
  ctx.setTransform(m.a*s,0,0,m.d*s,Math.round(m.e+left*m.a),Math.round(m.f+top*m.d));
}
function drawFortress(o,x,y,t){
  if(!Object.values(FORT_ASSETS).every(a=>a.img.naturalWidth)) return;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  fortTransform(o,x,y);
  drawFortBackground(o,t);
  const fortLayers=o.fort.layers;
  const lights=[],structures=campStructures(o);
  for(const q of o.treasure) fortSprite(ctx,q.left?'prop_treasure_chest_closed':'prop_treasure_chest_open',q.u,q.v,t);
  for(const layer of [fortLayers.entity,fortLayers.overhead]) for(const p of layer){
    const b=structures.find(b=>FORT_BUILDINGS[b.type]===p.id);
    const fallen=p.id==='watchtower_beacon' && !o.beasts.some(g=>g.tower===p.role && g.hp>0);
    if(fallen || (b && (b.ruined || b.hp<=0))){
      const x=Math.round(p.x),y=Math.round(p.y);
      ctx.fillStyle='#382b2a';ell(x,y-5,39,11);
      for(let i=0;i<12;i++){
        ctx.fillStyle=['#52505a','#74675d','#483024'][i%3];
        ctx.fillRect(x-36+i*6,y-6-(i*7)%14,9,6+i%6);
      }
      continue;
    }
    fortSprite(ctx,p.id,p.x,p.y,t);
    if(fortLights[p.id]) lights.push(p);
  }
  for(const p of lights){
    const x=p.x,y=p.y-fortLights[p.id];
    const glow=ctx.createRadialGradient(x,y,0,x,y,24);
    glow.addColorStop(0,'rgba(255,162,54,.34)');
    glow.addColorStop(1,'rgba(255,118,24,0)');
    ctx.fillStyle=glow;ctx.fillRect(x-24,y-24,48,48);
  }
  ctx.restore();
  for(const b of structures){
    if(b.ruined || b.hp<=0) continue;
    const bx=Math.round(b.x-cam.x),by=Math.round(b.y-cam.y);
    if(b===o.capturedForge){
      worldLabel('黑帆军械坊 · 已占领',bx,by-Math.round(FORT_ASSETS.black_sail_armory.pivot[1]*o.fortScale)-6,'#9fe08a',6);
      continue;
    }
    drawHitFlash(b,bx,by,12);
    ctx.fillStyle='#281b1e';ctx.fillRect(bx-12,by+4,24,3);
    ctx.fillStyle='#ff8f8f';ctx.fillRect(bx-11,by+5,Math.ceil(22*b.hp/b.maxHp),1);
    worldLabel(CAMP_BUILD_TYPES[b.type].name+' '+b.stock,bx,by-Math.round(FORT_ASSETS[FORT_BUILDINGS[b.type]].pivot[1]*o.fortScale)-6,'#ffe5a0',6);
  }
}
