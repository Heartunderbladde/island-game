function drawIsland(o, t){
  const x = Math.round(o.x - cam.x), y = Math.round(o.y - cam.y);
  if(x < -o.R-60 || y < -o.R-60 || x > viewW()+o.R+60 || y > viewH()+o.R+60) return;
  if(o.fortScale){
    drawFortress(o,x,y,t);
    for(const n of o.nodes) if(o.res[n.kind]>0) drawResourceNode(n,t);
  }else drawNaturalIsland(o,x,y,t);
  drawIslandOccupants(o,t);
}
for(const art of [...ISLAND_ART.shapes,...Object.values(ISLAND_ART.sprites)]){
  art.img=new Image();
  art.img.src=art.src;
}
function drawNaturalIsland(o,x,y,t){
  const {img,w,h}=o.shape,s=o.islandScale;
  ensureBuildSites(o);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  if(img.naturalWidth) ctx.drawImage(img,x-w*s/2,y-h*s/2,w*s,h*s);
  for(const q of o.scenery){
    if(q.node){
      if(o.res[q.node.kind]>0) drawResourceNode(q.node,t);
      continue;
    }
    if(!q.id){drawTree(q.tree,o.x,o.y,t);continue}
    const sealed=q.role==='guardian' && state.trophies[o.guardian.id];
    const a=ISLAND_ART.sprites[sealed?'landmark_cave_sealed':q.id];
    if(!a.img.naturalWidth) continue;
    const frame=a.frames>1?Math.floor(t*a.fps)%a.frames:0;
    const dock=q.role==='dock',sc=dock ? .78:o.propScale;
    const dw=Math.round(a.w*sc),dh=Math.round(a.h*sc);
    const px=Math.round(q.x-cam.x-dw/2),py=Math.round(q.y-cam.y-dh*(dock ? .5:.86));
    ctx.drawImage(a.img,frame*a.w,0,a.w,a.h,px,py,dw,dh);
  }
  ctx.restore();
}
function drawIslandOccupants(o,t){
  if(o.guardian){
    const gx=Math.round(o.guardianGate.x-cam.x),gy=Math.round(o.guardianGate.y-cam.y);
    worldLabel(state.trophies[o.guardian.id]?'已封印':o.guardian.name+o.guardian.stars,gx,gy-Math.round(45*o.propScale)-5,'#8fd3ff',7);
  }
  if(!o.shape && o.cave){
    const cx = Math.round(o.cavePos.x - cam.x), cy = Math.round(o.cavePos.y - cam.y);
    ctx.fillStyle = '#5a4a38'; ctx.fillRect(cx-7, cy-5, 14, 9);
    ctx.fillStyle = '#3e3328'; ctx.fillRect(cx-5, cy-4, 10, 8);
    ctx.fillStyle = '#100d0a'; ctx.fillRect(cx-3, cy-2, 7, 6);
    ctx.fillStyle = '#6a5a48'; ctx.fillRect(cx-7, cy-5, 4, 2); ctx.fillRect(cx+4, cy-5, 3, 2);
    ctx.fillStyle = 'rgba(255,217,74,0.8)';
    if(Math.sin(t*2.7 + cx) > 0.55) ctx.fillRect(cx-1, cy+1, 1, 1);
  }
  ensureBuildSites(o);
  for(const s of o.buildSites){ if(!slotBuilding(o, s)) drawBuildSite(o, s, t); }
  const raidThreat = o.beasts.some(b => b.isRaider && b.hp > 0);
  for(const bd of o.buildings){
    ensureBuildingState(bd);
    const bx = Math.round(bd.pos.x - cam.x), by = Math.round(bd.pos.y-cam.y);
    if(bd.ruined) drawRuinedBuilding(bx,by,bd,t);
    else if(bd.construction) drawWorksite(o,bd,bx,by,t);
    else {
      const def=BUILDINGS[bd.type];
      const staffed=o.garrisonCrew?.some(w=>w.post===bd && atProductionPost(w));
      const running=staffed && (!def?.inputs || !recipeMissing(def,o).length);
      drawBuilding(bx,by,bd.type,t,bd.level||1,!!running,bd.type==='ranch'?fishingDirection(o,bd.pos):null);
    }
    if(bd.flashT > 0 && !bd.ruined){
      ctx.save();ctx.globalAlpha=Math.min(.55,bd.flashT*3);ctx.fillStyle='#ff493d';ell(bx,by-7,22,16);ctx.restore();
    }
    if(!bd.ruined && (bd.hp < bd.maxHp || raidThreat)) drawBuildingHealth(bx,by,bd);
    const blv = bd.level || 1;
    for(let li=0;li<blv;li++){ctx.fillStyle=bd.ruined?'#8b8174':'#ffd94a';ctx.fillRect(bx-7+li*4,by+12,3,2)}
    if(!bd.ruined && blv >= 2 && !BUILDINGS[bd.type]?.interval){
      const sy = Math.round(Math.sin(t*2 + bd.pos.x)*1);
      ctx.fillStyle = 'rgba(220,220,230,0.55)';
      ctx.fillRect(bx+6,by-23-sy,2,2);ctx.fillRect(bx+8,by-28-sy,3,3);
    }
    if(!bd.ruined && blv >= 4 && bd.type!=='house'){
      ctx.strokeStyle = 'rgba(255,217,74,'+(0.4+0.3*Math.sin(t*3)).toFixed(2)+')';
      ctx.strokeRect(bx-27,by-32,54,45);
    }
  }
  if(o.smithy && o.smithyPos) drawBuilding(Math.round(o.smithyPos.x-cam.x), Math.round(o.smithyPos.y-cam.y), 'smithy', t);
  if(o.armory && o.armoryPos) drawBuilding(Math.round(o.armoryPos.x-cam.x), Math.round(o.armoryPos.y-cam.y), 'armory', t);
  if(o.dock) drawDock(o, t);

  for(const b of o.beasts){ if(b.isRaider || b.isCampPirate) drawRaider(b,t); else drawBeast(b,t); }
  if(o.boss) drawBeast(o.boss, t);
  if(o.garrison > 0) drawGarrison(o, t);
  // 建筑画完再画驻守者，避免屋顶和工作台挡住手上的动作。
  for(const w of o.garrisonCrew||[]){
    if(insideIsland(o,w._visX??w.x,w._visY??w.y)) drawGWorker(w,t);
  }
  for(const job of constructionJobs) if(job.o===o) drawBuilder(job);
  for(const pk of pickups){
    if(pk.isl !== o) continue;
    const px = Math.round(pk.x - cam.x), py = Math.round(pk.y - cam.y);
    if(px < -20 || px > viewW()+20 || py < -20 || py > viewH()+20) continue;
    const bob = Math.round(Math.sin(t*2.5 + (pk.phase || 0)) * 1);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ell(px, py+3, 5, 2);
    if(pk.kind === 'meat'){
      ctx.fillStyle = '#e05a4a'; ctx.fillRect(px-2, py-2+bob, 5, 3);
      ctx.fillStyle = '#ff8a6a'; ctx.fillRect(px-1, py-2+bob, 2, 1);
      ctx.fillStyle = '#f0e0c8'; ctx.fillRect(px+2, py-3+bob, 1, 1);
    } else if(pk.kind === 'relic'){
      ctx.save();
      ctx.globalAlpha = 0.18 + 0.08*Math.sin(t*4);
      ctx.fillStyle = '#d8b4fe'; ell(px, py-2+bob, 7, 7);
      ctx.restore();
      ctx.fillStyle = '#d8b4fe'; ctx.fillRect(px-1, py-4+bob, 3, 5);
      ctx.fillStyle = '#8a5ad1'; ctx.fillRect(px, py-3+bob, 1, 3);
      ctx.fillStyle = '#fff2ff'; ctx.fillRect(px-1, py-4+bob, 1, 1);
    } else if(pk.kind === 'gear' && pk.gear){
      drawGearSprite(px, py-1, pk.gear, t);
    } else {
      ctx.fillStyle = '#ffd94a'; ctx.fillRect(px-2, py-2+bob, 5, 4);
      ctx.fillStyle = '#fff2b0'; ctx.fillRect(px-2, py-3+bob, 5, 1);
      ctx.fillStyle = '#8a6a1a'; ctx.fillRect(px, py-1+bob, 1, 2);
    }
  }
}
