function updatePirates(dt){
  if(tutorial.active) return;
  if(!sealVisit) pirateT -= dt;
  if(!sealVisit && pirateT <= 0){
    pirateT = rnd(90, 150);
    if(pirates.length < 2 && !pirateSpawnBlocked()){
      let center = null;
      const garr=islands.filter(o=>o.garrison>0);
      if(garr.length&&Math.random()<0.35){
        const isl=garr[ri(0,garr.length-1)],sp=islandShorePoint(isl,isl.x+isl.R,isl.y,30);
        spawnPirate({x:sp.x,y:sp.y,name:isl.name,island:isl});pirates[pirates.length-1].raidIsland=isl;
        toast('☠ 海盗船正在逼近 '+isl.name+' 的驻守队！');
      }else{
        if(ships.length && (state.docked || Math.random() < 0.65)) center = ships[ri(0, ships.length-1)];
        else if(!state.docked?.antarctica) center = boat;
        if(center) spawnPirate(center);
      }
    }
  }
  for(let pi=pirates.length-1; pi>=0; pi--){
    const p = pirates[pi];
    if(p.maxArmor){p.armorRegenT=Math.max(0,(p.armorRegenT||0)-dt);if(p.armorRegenT<=0)p.armor=Math.min(p.maxArmor,(p.armor||0)+p.maxArmor*dt/12)}
    if(p.hp<p.maxHp*.35&&!p.retreat){p.retreat=true;setPirateEscape(p)}
    if(p.retreat){
      if(!p.escape)setPirateEscape(p);
      const ox=p.x,oy=p.y;p.retreatT=(p.retreatT||0)+dt;
      p.x+=p.escape.dx*p.speed*1.35*dt;p.y+=p.escape.dy*p.speed*1.35*dt;p.angle=Math.atan2(p.escape.dy,p.escape.dx);
      // 凹岸和要塞墙角可能挡住退路，留在水面，沿用下方受阻转向。
      if(p.raidLanding && !pirateRaidWater(p.raidLanding.island,p.x,p.y)){p.x=ox;p.y=oy}
      collideIslands(p,8);
      if(Math.hypot(p.x-ox,p.y-oy)<p.speed*dt*.15){const a=Math.atan2(p.escape.dy,p.escape.dx)+Math.PI/2;p.escape={dx:Math.cos(a),dy:Math.sin(a)}}
      pirateSupportFire(p,dt);
      if(p.retreatT>16||Math.hypot(p.x-boat.x,p.y-boat.y)>700){pirates.splice(pi,1);continue}
      continue;
    }
    if((p.raidIsland || (state.docked&&!state.docked.antarctica)) && !p.raided){
      updateShoreRaid(p, dt);pirateSupportFire(p,dt);collideIslands(p,8);continue;
    }
    p.raidLanding=null;
    if(!pirateTargetValid(p.target)) pickPirateTarget(p);
    const t = p.target;
    // 追太久没结果就放弃（没有有效目标时同样计时，防止近海漂浮海盗永久卡住事件导演）
    if(!p.boarding) p.life -= dt;
    if(p.life <= 0 && !p.retreat){
      p.retreat = true;
      banner('☠ ' + p.kind.name + '追不上你，放弃了追逐');
    }
    if(t){
      const anchored = (boatStatus.tether && boatStatus.tether.pirate === p) || p.boarding;
      const dx = t.x-p.x, dy = t.y-p.y, d = Math.hypot(dx, dy);
      const cur = Math.atan2(dy, dx);
      const des = d > 90 ? cur : cur + 0.35;
      const td = 70 + (p.size - 1)*12;
      const tx = t.x - Math.cos(des)*td, ty = t.y - Math.sin(des)*td;
      const tdx = tx-p.x, tdy = ty-p.y, tdd = Math.hypot(tdx, tdy);
      if(!anchored && tdd > 3){
        const s = Math.min(tdd, p.speed*dt);
        p.x += tdx/tdd*s; p.y += tdy/tdd*s;
        p.angle = Math.atan2(tdy, tdx);
      }
      pirateSkills(p, t, dt);
    collideIslands(p, 8); // 海盗船也不能上岸
      p.fireT -= dt;
      if(!p.boarding && d < 110 + (p.size-1)*15 && p.fireT <= 0){
        p.fireT = p.kind.fireCD + rnd(-0.3, 0.3);
        // 瞄的是开炮瞬间的目标位置，可以扭开
        pballs.push({x: p.x, y: p.y, tx: t.x, ty: t.y, target: t,
          targetIsBoat: p.targetIsBoat, dmg: p.dmg});
      }
    } else {
      collideIslands(p, 8);
    }
  }
  for(let i=pballs.length-1; i>=0; i--){
    const b = pballs[i];
    const d = Math.hypot(b.tx-b.x, b.ty-b.y);
    b.speed ??= ordinaryCannonSpeed(85,b.target);
    const s = b.speed*dt;
    if(d <= Math.max(3, s)){
      pballs.splice(i, 1);
      const t = b.target;
      const hit = pirateTargetValid(t) && Math.hypot(b.tx-t.x, b.ty-t.y) < 10;
      if(hit){
        cannonBurst('hull',b.tx,b.ty,{lethal:t.hp<=(b.dmg||4)});
        if(t === boat){
          const dmg = b.dmg || 4;
          boat.hp -= dmg;
          flashes.push({x: boat.x, y: boat.y, r: 4, life: 0.25, color: '255,80,80'});
          if(!boat.leak && Math.random() < 0.25){
            boat.leak = true;
            banner(hullLeakHint());
            SFX.play('leak');
          }
          if(boat.hp <= 0){breach();return}
        } else {
          damageShip(t, b.dmg || 4, '海盗船');
        }
      } else {
        cannonBurst('water',b.tx,b.ty);
        flashes.push({x: b.tx, y: b.ty, r: 3, life: 0.2, color: '200,220,255'});
      }
      continue;
    }
    b.x += (b.tx-b.x)/d*s;
    b.y += (b.ty-b.y)/d*s;
  }
}
let over = false;
function breach(){
  if(state._dev && state._dev.god){ boat.hp = Math.max(boat.hp, Math.floor(maxHp()*0.5)); return; }
  if(boat.hp>0)return;
  const {o,sp}=revivalBerth();
  endObservation(false);
  if($('bigMap').open)closeBigMap();
  if($('cardInfo').open)$('cardInfoClose').click();
  if(buildingMove)endBuildingMove(true);
  if(activeLasso)releaseLasso();
  closePanels();clearManualControls();clearMiniAim();cancelAutoNav(true);
  Object.assign(pan,{x:0,y:0,dragging:false,zoomHoldT:0});
  // 终止主船遭遇，保留货船的在途炮弹和岛上驻军。
  for(const p of pirates){
    if(p.target===boat || p===boarding?.p || p===boatStatus.tether?.pirate){
      p.hook=null;p.boarding=false;p.retreat=true;p.target=null;p.targetIsBoat=false;
    }
  }
  boarding=null;
  $('battleView').hidden=true;
  for(let i=pballs.length-1;i>=0;i--)if(!ships.includes(pballs[i].target))pballs.splice(i,1);
  cannonballs.length=0;
  cannonT=lastFireT=aimActiveT=aimFireT=hitMarkerT=0;
  clearBossFx();
  boatStatus.tether=null;
  coilDpsT=coilAcc=crewSlowT=0;
  Object.assign(state.up,{hull:1,sail:1,cannon:1});
  Object.assign(boat,{hp:20,leak:false});
  dockMainBoat(o,sp,true);
  updateHUD();updatePrompt();updateMobileHud();
  banner('⚓ 沉船后在'+(o.garrison?'驻守岛':'')+'「'+o.name+'」复活 · 船体、帆、船炮均为 1 级 · 耐久 20',3,true);
  SFX.play('breach');
  save();
}

