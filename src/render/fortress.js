for(const asset of Object.values(FORT_ASSETS)){
  asset.img = new Image();
  asset.img.src = asset.src;
}
const fortLayers = {};
for(const layer of ['reef','water_entity','entity','overhead']){
  fortLayers[layer]=FORT_LAYOUT.placements.filter(p=>p.layer===layer).sort((a,b)=>a.y-b.y);
}
function fortSprite(c,id,x,y,t){
  const {img,w,h,pivot,frames,fps}=FORT_ASSETS[id];
  const frame=Math.floor(t*fps)%frames;
  c.drawImage(img,frame*w,0,w,h,Math.round(x-pivot[0]),Math.round(y-pivot[1]),w,h);
}
// 三帧水面共用地形底图缓存，避免每帧重画数百块瓦片。
const fortBackgrounds=[];
function fortBackground(t){
  const key=Math.floor(t*FORT_ASSETS.tile_water_deep.fps)%3;
  if(fortBackgrounds[key]) return fortBackgrounds[key];
  const canvas=document.createElement('canvas');
  const {width_px,height_px,width_tiles,height_tiles,terrain,legend,bridges,stairs}=FORT_LAYOUT;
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
    fortSprite(c,ch==='P' && (tx+3*ty)%5===0?'tile_deck_planks_h_alt':legend[ch],x,y+FORT_TILE/2,t);
  }
  for(const {tx,ty,x,y} of fortCells){
    if(!land(tx,ty) || land(tx,ty+1)) continue;
    const wood='PV'.includes(terrain[ty][tx]);
    const id=wood ? (tx%2 ? 'tile_deck_stilt_front' : 'tile_deck_stilt_front_alt') : 'tile_stone_cliff_front';
    fortSprite(c,id,x,y+FORT_TILE*1.5,t);
  }
  for(const {id,tx,ty} of [...bridges,...stairs]) fortSprite(c,id,(tx+.5)*FORT_TILE,(ty+1)*FORT_TILE,t);
  for(const p of [...fortLayers.reef,...fortLayers.water_entity]) fortSprite(c,p.id,p.x,p.y,t);
  for(const {id,tx,ty} of FORT_LAYOUT.walls) fortSprite(c,id,(tx+.5)*FORT_TILE,(ty+1)*FORT_TILE,t);
  return fortBackgrounds[key]=canvas;
}
const fortLights={black_sail_armory:22,watchtower_beacon:79,prop_brazier:20,prop_campfire:12,skull_sea_gate:42};
function drawFortress(o,x,y,t){
  if(!Object.values(FORT_ASSETS).every(a=>a.img.naturalWidth)) return;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(x,y);
  ctx.scale(o.fortScale,o.fortScale);
  ctx.translate(-FORT_LAYOUT.width_px/2,-FORT_LAYOUT.height_px/2);
  ctx.drawImage(fortBackground(t),0,0);
  const lights=[],structures=campStructures(o);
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
