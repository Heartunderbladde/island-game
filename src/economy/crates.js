// ================= 漂流补给箱 =================
// 资源倍率随统一进度 threatGrowth() 平滑增长：g=0 为 1 倍，g=0.5 为 1.375 倍，g=1 封顶 2 倍（仅资源件数，不改装备/遗物/道具掉率）
function crateResourceMul(){
  const g = Math.max(0, Math.min(1, threatGrowth()));
  return 1 + 0.5*g + 0.5*g*g;
}
const crates = [];
let crateT = 25;
// 船体半径 10。按岛缓存留出船宽后仍与外海相通的水格，排除内湖和细缝后的水池。
const crateSeaMaps = new WeakMap();
const CRATE_SEA_STEP = 6;
function crateClearance(o,x,y,margin){
  if(o.shape){
    const k=islandPixel(o,x,y);
    return (k<0 || o.shape.sea[k]) && !maskContact(o,x,y,margin);
  }
  const dx=x-o.x,dy=y-o.y;
  if(Math.hypot(dx,dy)<coastAt(o,Math.atan2(dy,dx)).rOut+margin) return false;
  // 要塞极坐标岸线在拐角处可能切入墙格。
  if(o.fortScale){
    const a=fortCell(o,x-margin,y-margin), b=fortCell(o,x+margin,y+margin);
    for(let j=a.ty;j<=b.ty;j++) for(let i=a.tx;i<=b.tx;i++) if(o.fort.grid[j]?.[i]) return false;
  }
  return true;
}
function crateSeaMap(o){
  if(crateSeaMaps.has(o)) return crateSeaMaps.get(o);
  const step=CRATE_SEA_STEP, half=Math.ceil((o.R+16)/step), w=2*half+1;
  const sea=new Uint8Array(w*w), queue=new Int32Array(w*w);
  let n=1;
  sea[0]=1;
  for(let i=0;i<n;i++){
    const k=queue[i];
    for(const j of [k-1,k+1,k-w,k+w]){
      if(sea[j]!==0) continue;
      const dx=(j%w-half)*step,dy=(Math.floor(j/w)-half)*step;
      if(dx*dx+dy*dy>(o.R+11)**2 || crateClearance(o,o.x+dx,o.y+dy,11)){
        sea[j]=1;queue[n++]=j;
      }else sea[j]=2;
    }
  }
  const map={half,w,sea};
  crateSeaMaps.set(o,map);
  return map;
}
function crateOpenWater(x,y){
  if(x<30 || y<30 || x>WORLD_W-30 || y>WORLD_H-30) return false;
  for(const o of landmasses){
    const dx=x-o.x,dy=y-o.y;
    if(dx*dx+dy*dy>(o.R+16)**2) continue;
    if(!crateClearance(o,x,y,10)) return false;
    const {half,w,sea}=crateSeaMap(o);
    if(sea[(half+Math.round(dy/CRATE_SEA_STEP))*w+half+Math.round(dx/CRATE_SEA_STEP)]!==1) return false;
  }
  return true;
}
function crateWaterPoint(x,y){
  x=Math.max(30,Math.min(WORLD_W-30,x));
  y=Math.max(30,Math.min(WORLD_H-30,y));
  if(crateOpenWater(x,y)) return {x,y};
  // 从目标向外逐圈找最近的安全格，每个候选都须通过所有相邻岛的检查。
  let best=null,dist=Infinity;
  const limit=Math.max(...islands.map(o=>o.R))*2+32;
  function consider(dx,dy){
    const d=dx*dx+dy*dy;
    if(d<dist && crateOpenWater(x+dx,y+dy)){best={x:x+dx,y:y+dy};dist=d}
  }
  for(let r=4;r<=limit && r*r<dist;r+=4){
    for(let t=-r;t<r;t+=4){
      consider(r,t);consider(-r,-t);consider(-t,r);consider(t,-r);
    }
  }
  return best;
}
function spawnCrate(x, y, tier, marked, shore){
  if(tier === true) tier = 2; else if(tier === false || tier === undefined) tier = 0;
  tier = Math.max(0, Math.min(2, tier|0));
  const loot = {};
  const kindNames = ['基础补给箱','中级走私箱','高级秘宝箱'];
  const totals = [ri(5, 12), ri(12, 22), ri(20, 34)];
  const baseTotal = totals[tier], mul = crateResourceMul();
  const total = Math.max(baseTotal, Math.round(baseTotal * mul));
  const ks = Object.keys(state.res);
  // 高级箱子资源更平均，避免纯运气只出同一种
  for(let i=0;i<total;i++){
    let k;
    if(tier >= 1 && i < 5) k = ks[i % ks.length]; else k = ks[ri(0, 4)];
    loot[k] = (loot[k] || 0) + 1;
  }
  const gearChance = [0.13, 0.44, 0.85][tier];
  const relicChance = [0.03, 0.12, 0.25][tier];
  const itemChance = [0.18, 0.36, 0.6][tier];
  const sgearChance = [0.10, 0.30, 0.55][tier]; // 船用装备独立掉落，不挤占船员装备
  let gear = null;
  if(Math.random() < gearChance) gear = rollGear(tier);
  let sgear = null;
  if(Math.random() < sgearChance) sgear = rollShipGear(tier);
  let item = null;
  const roll = Math.random();
  if(roll < relicChance) item = 'relic';
  else if(roll < relicChance + itemChance) item = 'item';
  const pos=shore ? {x,y,shore} : crateWaterPoint(
    x ?? boat.x + rnd(-1,1)*rnd(200, 500), y ?? boat.y + rnd(-1,1)*rnd(200, 500));
  if(!pos) return null;
  crates.push({
    ...pos,
    vx: shore ? 0 : rnd(-2, 2), vy: shore ? 0 : rnd(-2, 2),
    life: marked ? 120 : [150, 190, 240][tier], tier: tier, name: kindNames[tier], loot: loot,
    item: item, gear: gear, sgear: sgear, seed: Math.random()*10, marked: !!marked
  });
  return crates[crates.length-1];
}
function rollSeaCrateTier(roll){
  // 自然海面刷新：基础 90% / 中级 9.5% / 高级 0.5%；Boss、事件指定箱不走这里
  return roll < 0.90 ? 0 : roll < 0.995 ? 1 : 2;
}
function updateCrates(dt){
  if(activeLasso && !validLasso(activeLasso)) releaseLasso();
  crateT -= dt;
  if(crateT <= 0 && crates.length < 3){
    crateT = rnd(22, 40);
    spawnCrate(undefined, undefined, rollSeaCrateTier(Math.random()));
  }
  for(let i=crates.length-1; i>=0; i--){
    const c = crates[i];
    c.life -= dt;
    if(c.life <= 0){
      if(activeLasso?.box===c) releaseLasso();
      crates.splice(i,1);continue;
    }
    const hooked=activeLasso?.box===c;
    const reeled=hooked && reelCrate(dt);
    if(!c.shore && !reeled){
      const x=hooked ? c.x : c.x+(c.vx??0)*dt, y=hooked ? c.y : c.y+(c.vy??0)*dt;
      if(crateOpenWater(x,y)){
        c.x=x;c.y=y;
      }else if(!hooked && crateOpenWater(c.x,c.y)){
        c.vx=-c.vx;c.vy=-c.vy;
      }else{
        const pos=crateWaterPoint(x,y);
        if(pos) Object.assign(c,pos);
      }
    }
    if(hooked && !reeled) continue;
    const reached=hooked || (c.shore
      ? state.docked===c.shore && crew.some(w=>w.hp>0 && !w.aboard && !w.hidden && !w.rallyBoarded &&
          !w.battleWound && !(w.delay>0) && insideIsland(c.shore,w.x,w.y) && Math.hypot(c.x-w.x,c.y-w.y)<12)
      : Math.hypot(c.x-boat.x,c.y-boat.y)<12);
    if(reached){
      const parts = [], amounts={...c.loot};
      Object.keys(c.loot).forEach(k => { gainRes(k, c.loot[k]); });
      if(c.item === 'relic'){
        const id = addRelic();
        if(id) parts.push(relicGainText(id));
      } else if(c.item === 'item'){
        const kinds = ['medkit', 'keg', 'fixkit'];
        const kind = kinds[ri(0, 2)];
        if(addItem(kind)) parts.push(kind === 'medkit' ? '💊' : kind === 'keg' ? '💣' : '🔧');
        else { amounts.wood=(amounts.wood||0)+5;  }
      }
      if(c.gear){
        if(addGear(c.gear)){
          parts.push(gearTitle(c.gear));
          if(RARITIES[c.gear.rarity].glow){
            sparkBurst(c.x, c.y, RARITIES[c.gear.rarity].color);
            banner('✨ ' + c.name + '开出：' + gearTitle(c.gear));
          }
        } else { amounts.wood=(amounts.wood||0)+12; parts.push('装备库满'); }
      }
      if(c.sgear){
        if(addShipGear(c.sgear)){
          parts.push('⛴ ' + shipGearTitle(c.sgear));
          if(RARITIES[c.sgear.rarity].glow){
            sparkBurst(c.x, c.y, RARITIES[c.sgear.rarity].color);
            banner('✨ ' + c.name + '开出船用装备：' + shipGearTitle(c.sgear));
          }
        } else { amounts.wood=(amounts.wood||0)+12; parts.push('船用装备库满'); }
      }
      floatResources(c.x,c.y-8,amounts,'#ffd94a');
      if(parts.length) floatText(c.x, c.y - 32, '📦 ' + parts.join(' '), '#ffd94a');
      SFX.play('pickup');
      crates.splice(i, 1);
      updateHUD();
    }
  }
}

