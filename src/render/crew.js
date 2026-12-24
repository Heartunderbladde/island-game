function drawRepairTools(w,t,x,y){
  const job=w.repair;
  ctx.save();ctx.translate(x,y);
  if(job.phase==='carry'){
    const bob=Math.round(Math.sin(t*13+w.seed)*.6);
    ctx.translate(2,bob);
    ctx.fillStyle='#583c2a';ctx.fillRect(-3,-6,7,6);
    ctx.fillStyle='#d8994a';ctx.fillRect(-2,-5,5,4);
    ctx.fillStyle='#ffe29c';ctx.fillRect(-2,-5,5,1);ctx.fillRect(0,-5,1,4);
    ctx.fillStyle='#ffd0a1';ctx.fillRect(-4,-4,2,2);ctx.fillRect(3,-4,1,2);
  }else if(job.phase==='fix'){
    const progress=1-job.remaining/REPAIR_SECONDS;
    ctx.fillStyle='#152535';ctx.fillRect(-7,-16,14,3);
    ctx.fillStyle='#ffd86c';ctx.fillRect(-6,-15,Math.ceil(progress*12),1);
    ctx.scale(job.building.pos.x<w.x?-1:1,1);
    const hit=Math.pow(.5-.5*Math.cos(progress*Math.PI*10),2);
    ctx.translate(3,-5);ctx.rotate(-.52+hit*2.1);
    ctx.fillStyle='#633f29';ctx.fillRect(-1,-6,2,8);
    ctx.fillStyle='#c2d6dc';ctx.fillRect(-2,-7,5,3);
    ctx.fillStyle='#536981';ctx.fillRect(-2,-5,5,1);
    ctx.fillStyle='#ffcc91';ctx.fillRect(-1,-1,2,2);
    if(hit>.8){
      ctx.fillStyle='#ffe799';ctx.fillRect(-4,-9,1,2);ctx.fillRect(2,-10,1,2);
    }
  }
  ctx.restore();
}
function drawGWorker(w, t){
  if(atProductionPost(w)){ drawProductionWorker(w,t); return; }
  const x = Math.round((w._visX ?? w.x) - cam.x), y = Math.round((w._visY ?? w.y) - cam.y);
  if(x < -6 || x > viewW()+6 || y < -12 || y > viewH()+6) return;
  const guard=w.patrol && !w.repair;
  const f = w.repair?.phase==='fix'||w.st==='rest'?0:Math.floor(t*8+w.seed)%2;
  ctx.save();ctx.translate(x,y);ctx.scale(PERSON_SCALE,PERSON_SCALE);ctx.translate(-x,-y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ell(x, y+1, 3, 1);
  if(paintWorldSailor(w,t,x,y)){
    if(guard){
      ctx.fillStyle='#ffdc82';ctx.fillRect(x-6,y-7,5,5);ctx.fillRect(x-5,y-2,3,1);
      ctx.fillStyle='#2c689a';ctx.fillRect(x-5,y-6,3,4);
      ctx.fillStyle='#d6f3ff';ctx.fillRect(x-4,y-6,1,3);
    }
    if(w.repair?.phase==='fix'){
      ctx.fillStyle='#152535';ctx.fillRect(x-7,y-25,14,3);
      ctx.fillStyle='#ffd86c';ctx.fillRect(x-6,y-24,Math.ceil(12*(1-w.repair.remaining/REPAIR_SECONDS)),1);
    }
  }else{
    // 腿
    ctx.fillStyle = '#2a3a5a';
    if(w.working || f === 0){ ctx.fillRect(x-2, y-2, 2, 2); ctx.fillRect(x+1, y-2, 2, 2); }
    else { ctx.fillRect(x-2, y-3, 2, 3); ctx.fillRect(x+1, y-1, 2, 1); }
    // 工作服
    ctx.fillStyle = guard?'#264f83':'#7a5a3a'; ctx.fillRect(x-2, y-6, 5, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x-2, y-6, 5, 1);
    ctx.fillStyle='#d8b45a';ctx.fillRect(x-2,y-3,5,.5);
    ctx.fillStyle = '#f0c090';
    ctx.fillRect(x-3, y-5+f, 1, 2); ctx.fillRect(x+2, y-5-f, 1, 2);
    // 头与草帽
    ctx.fillStyle = '#f0c090'; ctx.fillRect(x-2, y-9, 4, 3);
    ctx.fillStyle='#ffd6ac';ctx.fillRect(x-1.5,y-9,3,.5);
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x-1, y-8, 1, 1); ctx.fillRect(x+1, y-8, 1, 1);
    ctx.fillStyle='#a0614e';ctx.fillRect(x-.5,y-6.5,1,.5);
    if(guard){
      // 蓝盔和金边小盾标记巡逻编制，交战时仍能认出驻守者。
      ctx.fillStyle='#244461';ctx.fillRect(x-3,y-10,6,1);ctx.fillRect(x-2,y-12,4,2);
      ctx.fillStyle='#91d6f4';ctx.fillRect(x-2,y-11,4,1);ctx.fillRect(x-1,y-12,1,3);
      ctx.fillStyle='#ffdc82';ctx.fillRect(x-6,y-7,5,5);ctx.fillRect(x-5,y-2,3,1);
      ctx.fillStyle='#2c689a';ctx.fillRect(x-5,y-6,3,4);
      ctx.fillStyle='#d6f3ff';ctx.fillRect(x-4,y-6,1,3);
    }else{
      ctx.fillStyle = '#d8b45a'; ctx.fillRect(x-3, y-10, 6, 1); ctx.fillRect(x-2, y-11, 4, 1);
      if(w.repair) drawRepairTools(w,t,x,y);
    }
  }
  if(w.st==='fight'){
    ctx.fillStyle='#e8f0ff';ctx.fillRect(x+3,y-10,1,7);ctx.fillStyle='#d8b45a';ctx.fillRect(x+2,y-4,3,1);
    ctx.fillStyle='#401a1a';ctx.fillRect(x-5,y-15,10,2);ctx.fillStyle='#6fce62';ctx.fillRect(x-5,y-15,Math.max(0,10*w.hp/crewMaxHp(w)),1);
  }else if(w.st==='rest')worldLabel('休整',x,y-13,'#ffc857',6);
  ctx.restore();
}

function drawCaptainSwing(s,x,y){
  const p=s.age/CAPTAIN_SWING.duration, r=s.reach, half=CAPTAIN_SWING.halfAngle;
  const u=Math.min(1,p/0.78), a=half*(2*u*u*(3-2*u)-1);
  const tail=Math.max(-half,a-1.65+Math.max(0,p-0.78)*6);
  const fade=Math.min(1,(1-p)*5);
  ctx.save();
  ctx.translate(x,y-2); ctx.rotate(s.ang); ctx.scale(1,s.direction);
  // 从刀尖往后收细的弧形残影，颜色沿用武器品质。
  ctx.fillStyle=s.color; ctx.globalAlpha=fade*0.48;
  ctx.beginPath(); ctx.arc(0,0,r,tail,a);
  for(let i=0;i<=12;i++){
    const f=i/12, angle=a+(tail-a)*f, radius=r-7*(1-f);
    ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
  }
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha=fade; ctx.lineWidth=1.25; ctx.strokeStyle='#fff7ca';
  ctx.beginPath(); ctx.arc(0,0,r,tail,a); ctx.stroke();
  ctx.rotate(a);
  ctx.fillStyle='#17314a'; ctx.fillRect(3,-2,r-5,4);
  ctx.fillStyle='#e9aa75'; ctx.fillRect(3,-1.5,4,3);
  ctx.fillStyle='#ffd064'; ctx.fillRect(7,-3.5,1.5,7);
  ctx.fillStyle=s.color; ctx.fillRect(9,-1,r-10,2);
  ctx.fillStyle='#ffffff'; ctx.fillRect(9,0,r-9,1);
  ctx.restore();
}
function drawCaptainAshore(c, t){
  const x = Math.round(c.x - cam.x), y = Math.round(c.y - cam.y);
  const down = c.st === 'down' || c.st === 'injured';
  const moving = (c.walking || c.st === 'rally') && !down;
  const bob = moving ? -Math.abs(Math.sin(t*9 + (c.phase||0))) * 1.5 : 0;
  const swing = !down && c.st==='shore' && c.swing;
  const face = swing ? swing.direction : (c.faceDir === -1 ? -1 : 1), cs = PERSON_SCALE * 0.95;
  ctx.save();
  if(down){ ctx.translate(x, y - 2); ctx.rotate(Math.PI/2); ctx.scale(1.05, 1.05); drawCaptainFigure(t); }
  else { ctx.translate(x, Math.round(y + bob)); ctx.scale(face * cs, cs); drawCaptainFigure(t,!!swing); }
  ctx.restore();
  if(swing) drawCaptainSwing(swing,x,y);
  const maxHp = crewMaxHp(c), ratio = Math.max(0, c.hp)/Math.max(1, maxHp), barY = y - 28;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x-9, barY-1, 18, 4);
  ctx.fillStyle = '#4a1a1a'; ctx.fillRect(x-8, barY, 16, 2);
  ctx.fillStyle = ratio > 0.55 ? '#5ee05a' : ratio > 0.28 ? '#ffb04a' : '#ff4a4a';
  ctx.fillRect(x-8, barY, Math.max(1, Math.round(16*ratio)), 2);
  if(c.atkT > 0){ ctx.fillStyle = '#8fd3ff'; ctx.fillRect(x-8, barY + 3, Math.max(1, Math.round(16*(1 - c.atkT/1.45))), 1); }
  worldLabel(typeof captainDisplayName === 'function' ? captainDisplayName() : '船长', x, barY - 4, '#ffe08a', 6);
}
function drawCrew(c, t){
  if(c.hidden || c.aboard || c.buildJob) return;
  const o = state.docked;
  if(o){
    const vx = c._visX ?? c.x, vy = c._visY ?? c.y;
    if(!insideIsland(o, c.x, c.y) || !insideIsland(o, vx, vy)) return;
  }
  if(c.isCaptain){ drawCaptainAshore(c, t); return; }
  const x = Math.round((c._visX ?? c.x) - cam.x), y = Math.round((c._visY ?? c.y) - cam.y);
  ctx.save();ctx.translate(x,y);ctx.scale(PERSON_SCALE,PERSON_SCALE);ctx.translate(-x,-y);
  const down = c.st === 'down' || c.st === 'injured';
  const moving = c.st === 'shore' || c.st === 'boat' || c.st === 'flee' ||
    c.st === 'toPickup' || c.st === 'explore' || c.st === 'fight' || c.st === 'rally';
  const f = moving ? Math.floor(t*(c.st === 'rally' ? 13 : 7) + c.phase) % 2 : 0;
  const w = crewWeapon(c), a = crewArmor(c);
  const topR = Math.max(w ? w.rarity : 0, a ? a.rarity : 0);
  const glowDef = RARITIES[topR];
  const base = CREW_COLORS[c.idx % CREW_COLORS.length];
  const hair = HAIR_COLORS[c.idx % HAIR_COLORS.length];
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ell(x, y+1, 4, 1.5);
  if(topR >= 2 && !down){
    ctx.save();
    ctx.globalAlpha = 0.10 + 0.05*Math.sin(t*4 + c.phase);
    ctx.fillStyle = glowDef.color; ell(x, y-6, 8, 10);
    ctx.restore();
  }
  if(down){
    ctx.fillStyle = hair; ctx.fillRect(x-5, y-2, 2, 2);
    ctx.fillStyle = '#f0c090'; ctx.fillRect(x-4, y-2, 2, 2);
    ctx.fillStyle = base; ctx.fillRect(x-2, y-2, 4, 2);
    ctx.fillStyle = '#2a3a5a'; ctx.fillRect(x+2, y-1, 3, 1);
    if(a){ ctx.fillStyle = glowDef.color; ctx.fillRect(x-2, y-3, 4, 1); }
  } else if(paintWorldSailor(c,t,x,y)){
    if(c.carry){
      ctx.fillStyle=RES_COLOR[c.carry.k];ctx.fillRect(x-2,y-20,5,3);
    }
  } else {
    // 腿
    ctx.fillStyle = '#2a3a5a';
    if(f === 0){ ctx.fillRect(x-2, y-2, 2, 2); ctx.fillRect(x+1, y-3, 2, 3); }
    else       { ctx.fillRect(x-2, y-3, 2, 3); ctx.fillRect(x+1, y-2, 2, 2); }
    ctx.fillStyle = '#182238';
    ctx.fillRect(x-2, y-1, 2, 1); ctx.fillRect(x+1, y-1, 2, 1);
    // 手臂
    ctx.fillStyle = base;
    ctx.fillRect(x-3, y-6, 1, 2); ctx.fillRect(x+2, y-6, 1, 2);
    ctx.fillStyle = '#f0c090';
    ctx.fillRect(x-3, y-4, 1, 1); ctx.fillRect(x+2, y-4, 1, 1);
    // 躯干与护甲
    ctx.fillStyle = base; ctx.fillRect(x-2, y-7, 5, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x-2, y-7, 5, 1);
    if(a){
      ctx.fillStyle = RARITIES[a.rarity].color;
      ctx.fillRect(x-2, y-7, 5, 2); ctx.fillRect(x-3, y-7, 1, 1); ctx.fillRect(x+2, y-7, 1, 1);
      ctx.fillStyle = '#e8f0f8'; ctx.fillRect(x-1, y-7, 2, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x-1, y-5, 3, 1);
    }
    // 头与头发/帽子
    ctx.fillStyle = '#f0c090'; ctx.fillRect(x-2, y-10, 4, 3);
    ctx.fillStyle = '#d8a070'; ctx.fillRect(x-2, y-8, 4, 1);
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(x-1, y-9, 1, 1); ctx.fillRect(x+1, y-9, 1, 1);
    ctx.fillStyle='#ffd6ac';ctx.fillRect(x-1.5,y-10,3,.5);
    ctx.fillStyle='#a0614e';ctx.fillRect(x-.5,y-8.5,1,.5);
    if(c.idx % 4 === 0){ // 草帽
      ctx.fillStyle = '#d8b45a'; ctx.fillRect(x-3, y-11, 6, 1); ctx.fillRect(x-2, y-12, 4, 1);
    } else if(c.idx % 4 === 1){ // 红头巾
      ctx.fillStyle = '#b83a3a'; ctx.fillRect(x-2, y-11, 4, 2); ctx.fillRect(x+2, y-11, 1, 1);
    } else {
      ctx.fillStyle = hair; ctx.fillRect(x-2, y-11, 4, 1); ctx.fillRect(x-3, y-10, 1, 2);
    }
    // 武器 / 工具
    if(c.st === 'fight' || c.st === 'flee'){
      if(w && w.type === 'musket'){
        ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x+2, y-6, 5, 2);
        ctx.fillStyle = '#2f333b'; ctx.fillRect(x+6, y-7, 6, 2);
        ctx.fillStyle = '#aab0b8'; ctx.fillRect(x+7, y-7, 4, 1);
        ctx.fillStyle = RARITIES[w.rarity].color; ctx.fillRect(x+11, y-7, 1, 1);
        if(Math.sin(t*8 + c.phase) > 0.55){
          ctx.fillStyle = '#fff0a0'; ctx.fillRect(x+12, y-7, 2, 2);
          ctx.fillStyle = 'rgba(255,200,80,0.7)'; ctx.fillRect(x+14, y-8, 1, 3);
        }
      } else if(w && w.type === 'sword'){
        ctx.fillStyle = RARITIES[w.rarity].color; ctx.fillRect(x+3, y-10, 1, 6);
        ctx.fillStyle = '#f4fbff'; ctx.fillRect(x+3, y-10, 1, 4);
        ctx.fillStyle = '#d8b45a'; ctx.fillRect(x+2, y-5, 3, 1);
        ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x+3, y-4, 1, 2);
        if(Math.sin(t*10 + c.phase) > 0.6){
          ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x+4, y-9, 1, 2);
        }
      } else {
        ctx.fillStyle = state.up.tools >= 6 ? '#ffd94a' : state.up.tools >= 3 ? '#c8c8d0' : '#8a8a92';
        ctx.fillRect(x+3, y-8, 1, 5); ctx.fillRect(x+2, y-9, 3, 1);
      }
    } else if(c.st === 'gather' || c.st === 'wait' || c.st === 'explore'){
      if(c.pick === 'wood' || c.pick === 'stone'){
        ctx.fillStyle = state.up.tools >= 6 ? '#ffd94a' : state.up.tools >= 3 ? '#c8c8d0' : '#8a8a92';
        ctx.fillRect(x+3, y-8, 1, 6); ctx.fillRect(x+2, y-9, 3, 1);
      } else if(c.pick === 'fiber' || c.pick === 'food'){
        ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x+3, y-7, 1, 4);
        ctx.fillStyle = state.up.tools >= 6 ? '#ffd94a' : '#d8d8e0';
        ctx.fillRect(x+4, y-8, 2, 1); ctx.fillRect(x+4, y-7, 1, 2);
      } else if(c.pick === 'water'){
        ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x+2, y-6, 4, 1);
        ctx.fillStyle = '#6a8aa8'; ctx.fillRect(x+2, y-8, 4, 2);
        ctx.fillStyle = '#4aa8e0'; ctx.fillRect(x+3, y-8, 2, 1);
      }
    }
    // 背上的资源包
    if(c.carry){
      ctx.fillStyle = RES_COLOR[c.carry.k]; ctx.fillRect(x+2, y-14, 4, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x+2, y-14, 3, 1);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x+3, y-12, 2, 1);
    }
  }
  if(isNight() && c.st === 'gather'){ // 火把光
    ctx.save();
    ctx.globalAlpha = 0.16 + 0.06*Math.sin(t*5 + c.phase);
    ctx.fillStyle = '#ffd94a'; ell(x-5, y-7, 8, 8);
    ctx.restore();
    ctx.fillStyle = '#ffd94a'; ctx.fillRect(x-5, y-8, 1, 2);
    ctx.fillStyle = '#ff9a3a'; ctx.fillRect(x-5, y-9, 1, 1);
  }
  // 血条（一直显示，濒死时闪烁）
  const maxHpCrew = crewMaxHp(c);
  const barY = y - (c.carry?25:c.st==='fight'||c.st==='gather'?21:17);
  const ratio = Math.max(0, c.hp) / Math.max(1, maxHpCrew);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x-6, barY-1, 13, 3);
  ctx.fillStyle = '#4a1a1a'; ctx.fillRect(x-5, barY, 11, 1);
  ctx.fillStyle = ratio > 0.55 ? '#5ee05a' : ratio > 0.28 ? '#ffb04a' : '#ff4a4a';
  ctx.fillRect(x-5, barY, Math.max(1, Math.round(11*ratio)), 1);
  const combatLabel = c.st === 'fight' && c.target && c.target.coverTarget === c ? '🛡 掩护' :
    c.st === 'fight' && ratio <= 0.45 ? '⚔ 死战' : c.st === 'flee' && c.coverBy ? '↩ 撤退' : '';
  if(combatLabel)worldLabel(combatLabel,x,barY-3,combatLabel.includes('死战')?'#ff8f8f':combatLabel.includes('掩护')?'#8fd3ff':'#9fe08a',6);
  // 高稀有装备的流光粒子
  if(topR >= 2 && !down){
    ctx.fillStyle = glowDef.color;
    const ph = Math.floor(t*6 + c.phase);
    ctx.fillRect(x-7 + (ph % 5), y-13 + (ph % 3), 1, 1);
    ctx.fillRect(x+5 - (ph % 4), y-8 - (ph % 2), 1, 1);
  }
  ctx.restore();
}
