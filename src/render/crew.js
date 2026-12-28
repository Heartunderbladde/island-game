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
// 在人物局部坐标系绘制，作业工具留在前侧。绘制不参与火把计时。
function drawHandTorch(c,t,x,y,side=-1,building=false){
  if(!torchAvailable() || !isNight() || c.hidden || c.aboard ||
     c.isCaptain || c.patrol || c.campSeat || sailorHurt(c) || c.st==='fight' || c.st==='flee')return;
  if(!building && !['shore','boat','toPickup','explore','gather','rally','work'].includes(c.st) && !c.repair)return;
  const flicker=Math.sin(t*11+(c.seed??c.phase??0)*6);
  ctx.save();ctx.translate(x,y);ctx.scale(side,1);
  ctx.fillStyle='rgba(255,153,51,.15)';ell(6,-11,9,8);
  ctx.fillStyle='rgba(255,187,68,.22)';ell(6,-11,5,5);
  ctx.fillStyle='#482918';ctx.fillRect(4,-10,2,7);
  ctx.fillStyle='#c9843b';ctx.fillRect(5,-9,1,5);
  ctx.fillStyle='#ffc490';ctx.fillRect(2,-7,4,2);
  ctx.fillStyle='#ae4220';ctx.fillRect(4,-11,3,2);
  ctx.fillStyle='#ff8729';ctx.fillRect(4,-13,3,3);ctx.fillRect(flicker>0?6:5,-14,1,2);
  ctx.fillStyle='#fff4a6';ctx.fillRect(5,-12,1,3);
  if(flicker>.4)ctx.fillRect(7,-15,1,1);
  ctx.restore();
}
function drawGWorker(w, t){
  if(w.hidden || w.aboard || (w.buildJob && !sailorHurt(w)))return;
  const x = Math.round((w._visX ?? w.x) - cam.x), y = Math.round((w._visY ?? w.y) - cam.y);
  castDayShadow(x,y,7,14);
  if(!sailorHurt(w) && atProductionPost(w)){ drawProductionWorker(w,t); return; }
  if(x < -48 || x > viewW()+48 || y < -48 || y > viewH()+48) return;
  const guard=w.patrol && !w.repair;
  const f = w.repair?.phase==='fix'||w.st==='rest'?0:Math.floor(t*8+w.seed)%2;
  ctx.save();ctx.translate(x,y);ctx.scale(PERSON_SCALE,PERSON_SCALE);ctx.translate(-x,-y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ell(x, y+1, 3, 1);
  if(sailorHurt(w)){
    paintWorldSailor(w,t,x,y);
  }else if(paintWorldSailor(w,t,x,y)){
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
    const look=sailorLookFor(w);
    // 腿
    ctx.fillStyle = '#2a3a5a';
    if(w.working || f === 0){ ctx.fillRect(x-2, y-2, 2, 2); ctx.fillRect(x+1, y-2, 2, 2); }
    else { ctx.fillRect(x-2, y-3, 2, 3); ctx.fillRect(x+1, y-1, 2, 1); }
    // 工作服
    ctx.fillStyle = sailorColor(sailorDyes[look.dye][3]); ctx.fillRect(x-2, y-6, 5, 4);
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
      ctx.fillStyle = sailorColor(sailorHair[look.hair][1]); ctx.fillRect(x-3, y-10, 6, 1); ctx.fillRect(x-2, y-11, 4, 1);
      if(w.repair) drawRepairTools(w,t,x,y);
    }
  }
  drawHandTorch(w,t,x,y);
  if(w.battleWound)worldLabel('战伤',x,y-17,'#ffc857',6);
  else if(w.st==='fight'){
    ctx.fillStyle='#e8f0ff';ctx.fillRect(x+3,y-10,1,7);ctx.fillStyle='#d8b45a';ctx.fillRect(x+2,y-4,3,1);
    ctx.fillStyle='#401a1a';ctx.fillRect(x-5,y-15,10,2);ctx.fillStyle='#6fce62';ctx.fillRect(x-5,y-15,Math.max(0,10*w.hp/crewMaxHp(w)),1);
  }else if(w.st==='rest' && !sailorHurt(w) && !w.caveRest && w.hp<crewMaxHp(w)){
    drawRestMeal(w,t,x,y);
    drawSailorBar(w,t,x,y-17,crewMaxHp(w),true);
  }
  ctx.restore();
}

function captainSailorPose(c,t,moving){
  if(c.st==='lasso' && activeLasso){
    const age=activeLasso.age;
    const frame=age<LASSO_TIME.cast?4:age<LASSO_TIME.pull?0:Math.round(3-Math.sin(age*19));
    return {key:'punch',frame};
  }
  if(c.st==='shore'){
    const weapon=crewWeapon(c);
    if(weapon?.type==='sword' && (c.swing || (c.atkT>0 && (mouseLeftHeld||keys.Space)))){
      return {key:'attack',frame:sailorAttackFrame(c.atkT,weapon.cd)};
    }
    if(!weapon && c.punch)return {key:'punch',frame:sailorPunchFrame(c.punch.age)};
  }
  const key=moving?'walk':'idle';
  return {key,frame:sailorFrame(key,t),pastime:moving?null:captainPausePose(c)};
}
const captainSwingMotion=matchMedia('(prefers-reduced-motion: reduce)');
function drawCaptainSwing(s){
  const progress=s.age/CAPTAIN_SWING.duration;
  if(progress>=1)return;
  const x=s.x-cam.x,y=s.y-cam.y,r=s.reach,h=CAPTAIN_SWING.halfAngle;
  const start=s.ang-h,end=s.ang+h;
  const fade=Math.min(1,(1-progress)*2.4);
  ctx.save();
  // 整个命中扇区立即可见，后续刀锋与残影都裁在边界内。
  ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,start,end);ctx.closePath();
  ctx.clip();
  ctx.globalAlpha=fade*.24;ctx.fillStyle=s.color;ctx.fill();
  ctx.globalAlpha=fade*.86;ctx.strokeStyle='#ffe5a0';ctx.lineWidth=1.6;ctx.stroke();
  if(!captainSwingMotion.matches){
    const sweep=1-Math.pow(1-Math.min(1,progress/.78),2);
    const tip=s.ang+s.direction*h*(2*sweep-1);
    for(let i=2;i>=0;i--){
      const tail=tip-s.direction*(.42+i*.35);
      ctx.beginPath();
      ctx.arc(x,y,r-1.2-i*1.5,tail,tip,s.direction<0);
      ctx.lineWidth=i?1.5:2.4;ctx.strokeStyle=i?s.color:'#fff9df';
      ctx.globalAlpha=fade*(1-i*.29);ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x+Math.cos(tip)*5,y+Math.sin(tip)*5);
    ctx.lineTo(x+Math.cos(tip)*r,y+Math.sin(tip)*r);
    ctx.lineWidth=1.3;ctx.stroke();
  }
  ctx.restore();
}
function drawCaptainAshore(c, t){
  const x = Math.round(c.x - cam.x), y = Math.round(c.y - cam.y);
  const down = sailorHurt(c);
  const moving = (c.walking || c.st === 'rally') && !down;
  const bob = moving ? -Math.abs(Math.sin(t*9 + (c.phase||0))) * 1.5 : 0;
  const pose=captainSailorPose(c,t,moving);
  const swing=pose.key==='attack'&&c.swing;
  const gun=!down && c.st==='shore' && !pose.pastime && isRangedWeapon(crewWeapon(c)) &&
    musketPose(c,c.atkT<=.32 && (mouseLeftHeld || keys.Space || mouse.inside));
  if(gun?.phase==='aim' && mouse.inside){
    gun.face=mouse.wx<c.x?-1:1;gun.angle=Math.atan2(mouse.wy-c.y+2,Math.abs(mouse.wx-c.x));
  }
  const face = gun?.face ?? (swing ? swing.direction : c.punch?.direction ?? c.faceDir ?? 1), cs = PERSON_SCALE * 0.95;
  ctx.save();
  if(down)paintHurtSailor(ctx,c,t,x,y,face,.95,true);
  else {
    ctx.translate(x, Math.round(y + bob));ctx.scale(face * cs, cs);
    if(c.st==='lasso' && activeLasso){
      const a=activeLasso.age;
      ctx.rotate(a<LASSO_TIME.cast?-.13:a<LASSO_TIME.pull ? .16:-.18-.07*Math.sin(a*19));
    }
    drawCaptainFigure(t,pose);
    if(gun || pose.pastime){
      ctx.scale(1/PERSON_SCALE,1/PERSON_SCALE);
      if(gun)paintMusket(ctx,gun);
      else paintCaptainPastime(ctx,pose.pastime,pose.frame);
    }
  }
  ctx.restore();
  if(swing)drawCaptainSwing(swing);
  const maxHp = crewMaxHp(c), ratio = Math.max(0, c.hp)/Math.max(1, maxHp), barY = y - 28;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x-9, barY-1, 18, 4);
  ctx.fillStyle = '#4a1a1a'; ctx.fillRect(x-8, barY, 16, 2);
  ctx.fillStyle = ratio > 0.55 ? '#5ee05a' : ratio > 0.28 ? '#ffb04a' : '#ff4a4a';
  ctx.fillRect(x-8, barY, Math.max(1, Math.round(16*ratio)), 2);
  if(c.atkT > 0){ ctx.fillStyle = '#8fd3ff'; ctx.fillRect(x-8, barY + 3, Math.max(1, Math.round(16*(1 - c.atkT/1.45))), 1); }
  worldLabel(typeof captainDisplayName === 'function' ? captainDisplayName() : '船长', x, barY - 4, '#ffe08a', 6);
}
function drawSailorBar(c,t,x,barY,maxHpCrew,healing){
  const ratio = Math.max(0, c.hp) / Math.max(1, maxHpCrew);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x-6, barY-1, 13, 3);
  ctx.fillStyle = '#4a1a1a'; ctx.fillRect(x-5, barY, 11, 1);
  ctx.fillStyle = ratio > 0.55 ? '#5ee05a' : ratio > 0.28 ? '#ffb04a' : '#ff4a4a';
  const width=healing?11*ratio:Math.max(1,Math.round(11*ratio));
  ctx.fillRect(x-5,barY,width,1);
  if(healing){
    const tip=Math.min(width,1+.4*Math.sin(t*6));
    ctx.fillStyle='#afff90';ctx.fillRect(x-5+width-tip,barY,tip,1);
  }
  return ratio;
}
function drawRestMeal(c,t,x,y){
  const beat=(t*1.25+(c.phase??c.seed??0))%3, stage=Math.floor(beat);
  const lift=stage<2 && beat-stage>.55;
  ctx.save();
  ctx.translate(x,y+(c.campAge?2:0));
  ctx.scale(c.campSeat?.face||1,1);
  ctx.translate(lift?1:3,lift?-8:-6);
  ctx.fillStyle='#553323';ctx.fillRect(0,0,6,2);
  ctx.fillStyle='#fff1cf';ctx.fillRect(0,0,6,1);ctx.fillRect(5,-.5,1,2);
  if(stage<2){
    ctx.fillStyle='#813c21';ctx.fillRect(0,-1,4,3);
    ctx.fillStyle='#df792e';ctx.fillRect(stage,-2,3-stage,3);
    ctx.fillStyle='#ffcb70';ctx.fillRect(stage,-2,2-stage,1);
  }
  ctx.restore();
}

function drawCrew(c, t){
  if(c.hidden || c.aboard || (c.buildJob && !sailorHurt(c))) return;
  const vx = c._visX ?? c.x, vy = c._visY ?? c.y;
  if(vx < cam.x-48 || vx > cam.x+viewW()+48 || vy < cam.y-48 || vy > cam.y+viewH()+48)return;
  const o = state.docked;
  if(o){
    if(!insideIsland(o, c.x, c.y) || !insideIsland(o, vx, vy)) return;
  }
  castDayShadow(vx-cam.x,vy-cam.y,8,15);
  if(c.isCaptain){ drawCaptainAshore(c, t); return; }
  const x = Math.round(vx - cam.x), y = Math.round(vy - cam.y);
  ctx.save();ctx.translate(x,y);ctx.scale(PERSON_SCALE,PERSON_SCALE);ctx.translate(-x,-y);
  const down = sailorHurt(c);
  const moving = c.st === 'shore' || c.st === 'boat' || c.st === 'flee' ||
    c.st === 'toPickup' || c.st === 'explore' || c.st === 'fight' || c.st === 'rally';
  const f = moving ? Math.floor(t*(c.st === 'rally' ? 13 : 7) + c.phase) % 2 : 0;
  const w = crewWeapon(c), a = crewArmor(c);
  const topR = Math.max(w ? w.rarity : 0, a ? a.rarity : 0);
  const glowDef = RARITIES[topR];
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ell(x, y+1, 4, 1.5);
  if(topR >= 2 && !down){
    ctx.save();
    ctx.globalAlpha = 0.10 + 0.05*Math.sin(t*4 + c.phase);
    ctx.fillStyle = glowDef.color; ell(x, y-6, 8, 10);
    ctx.restore();
  }
  if(down){
    paintWorldSailor(c,t,x,y);
  } else if(paintWorldSailor(c,t,x,y)){
    if(c.carry){
      ctx.fillStyle=RES_COLOR[c.carry.k];ctx.fillRect(x-2,y-20,5,3);
    }
  } else {
    const look=sailorLookFor(c);
    const base=sailorColor(sailorDyes[look.dye][3]),hair=sailorColor(sailorHair[look.hair][1]);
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
    if(look.hat===2){
      ctx.fillStyle = '#d8b45a'; ctx.fillRect(x-3, y-11, 6, 1); ctx.fillRect(x-2, y-12, 4, 1);
    } else if(look.hat===1){
      ctx.fillStyle = sailorColor(sailorDyes[look.dye][0]); ctx.fillRect(x-2, y-11, 4, 2); ctx.fillRect(x+2, y-11, 1, 1);
    } else {
      ctx.fillStyle = hair; ctx.fillRect(x-2, y-11, 4, 1); ctx.fillRect(x-3, y-10, 1, 2);
    }
    // 武器 / 工具
    if(c.st === 'fight' || c.st === 'flee'){
      if(isRangedWeapon(w)){
        ctx.save();ctx.translate(x,y);ctx.scale((c.target?.x<c.x?-1:1)/PERSON_SCALE,1/PERSON_SCALE);
        paintMusket(ctx,musketPose(c,c.st==='fight' && c.atkT<.32));ctx.restore();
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
  drawHandTorch(c,t,x,y,c.carry||c.st==='gather'||c.st==='explore'?-1:1);
  // 围坐时满血条会遮住后排的脸和琴，受伤仍立即显示。
  if(!c.battleWound && (c.st==='rest'||c.st==='wait' && c.campAge>0) && c.hp>=crewMaxHp(c)){ctx.restore();return}
  const maxHpCrew = crewMaxHp(c);
  const healing=(c.st==='rest'||(c.st==='wait'&&c.campSeat&&c.campAge>0)) && !down && !c.battleWound && !c.caveRest && c.hp<maxHpCrew;
  if(healing)drawRestMeal(c,t,x,y);
  const barY = y - (c.battleWound?19:c.carry?25:c.st==='fight'||c.st==='gather'?21:17);
  const ratio=drawSailorBar(c,t,x,barY,maxHpCrew,healing);
  const combatLabel = c.battleWound?'战伤 '+Math.ceil(c.t)+'s':c.st === 'fight' && c.target && c.target.coverTarget === c ? '🛡 掩护' :
    c.st === 'fight' && ratio <= 0.45 ? '⚔ 死战' : c.st === 'flee' && c.coverBy ? '↩ 撤退' : '';
  if(combatLabel)worldLabel(combatLabel,x,barY-3,c.battleWound?'#ffc857':combatLabel.includes('死战')?'#ff8f8f':combatLabel.includes('掩护')?'#8fd3ff':'#9fe08a',6);
  // 高稀有装备的流光粒子
  if(topR >= 2 && !down){
    ctx.fillStyle = glowDef.color;
    const ph = Math.floor(t*6 + c.phase);
    ctx.fillRect(x-7 + (ph % 5), y-13 + (ph % 3), 1, 1);
    ctx.fillRect(x+5 - (ph % 4), y-8 - (ph % 2), 1, 1);
  }
  ctx.restore();
}

function drawCaptainLasso(){
  const a=activeLasso;
  if(!a){
    const q=lassoTarget();
    if(q) worldLabel(mobileMode?'点按套索':'F 套索',Math.round(q.x-cam.x),Math.round(q.y-cam.y)-12,'#ffe5a0',8);
    return;
  }
  const {c,box,age}=a,{cast,hit,pull,land,end}=LASSO_TIME;
  const flight=Math.max(0,Math.min(1,(age-cast)/(hit-cast)));
  const tension=Math.max(0,Math.min(1,(age-hit)/(pull-hit)));
  const off=Math.max(0,(age-land)/(end-land));
  const arm=age<cast?3:age<pull?10:5+2*Math.sin(age*19);
  const x=c.x-cam.x+arm*c.faceDir,y=c.y-cam.y-10;
  const px=x+(box.x-cam.x-x)*flight,py=y+(box.y-cam.y-y)*flight-20*Math.sin(Math.PI*flight);
  const r=(age<cast?4+age*16:9-4*tension)*(1-off);
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const [color,width] of [['#392336',2.4],['#ffdc89',1.2]]){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo((x+px)/2,(y+py)/2+7*(1-tension),px,py);
    ctx.stroke();
    ctx.beginPath();ctx.ellipse(px,py,r,.56*r,age<cast?age*14:0,0,Math.PI*2);ctx.stroke();
  }
  if(age>=hit && age<pull){
    ctx.fillStyle='#beefff';
    for(let i=-2;i<=2;i++) ctx.fillRect(Math.round(px+i*(5+tension*3)),Math.round(py-Math.sin(tension*Math.PI)*7+Math.abs(i)),2,2);
  }
  ctx.restore();
}
