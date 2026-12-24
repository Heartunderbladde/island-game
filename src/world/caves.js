// ================= 洞穴探索 =================
function exploringCave(o){
  return o===state.docked && crew.some(c=>c.st==='explore');
}
function caveStatus(o){
  if(o.caveExplored) return '已探索';
  if(exploringCave(o)) return '探索中';
  return o.caveCd>0 ? '冷却 '+Math.ceil(o.caveCd)+'s' : '可探索';
}
function updateCaveCooldowns(dt){
  for(const o of islands) if(o.caveCd>0) o.caveCd=Math.max(0,o.caveCd-dt);
}
function exploreCave(){
  const o = state.docked;
  if(!o || !o.cave || o.caveExplored || o.caveCd > 0 || exploringCave(o) || rally.active) return;
  const c = crew.find(c => !c.isCaptain && c.hp > 10 && !c.hidden && !c.aboard &&
    c.st !== 'explore' && c.st !== 'injured' && c.st !== 'down');
  if(!c){ banner('🕳 没有健康的船员可以探索'); return; }
  c.st = 'explore';
  c.carry = null;
  c.target=null; c.route=null;
  SFX.play('explore');
  updateDockPanel();
}
function finishExplore(c, o){
  if(o.caveExplored || c.st !== 'explore') return;
  c.hidden = false;
  c.x = boat.x; c.y = boat.y;
  if(Math.random() < 0.85){
    o.caveExplored = true; o.caveCd = 0;
    const total = ri(10, 20);
    const ks = Object.keys(state.res);
    const cnt = {};
    for(let i=0;i<total;i++){
      const k = ks[ri(0,4)];
      gainRes(k, 1);
      cnt[k] = (cnt[k]||0)+1;
    }
    let msg = '🕳 探索成功：' + Object.keys(cnt).map(k => RES_CN[k] + '+' + cnt[k]).join(' ');
    if(Math.random() < 0.5){
      const g = rollGear(1);
      if(addGear(g)) msg += ' · ' + gearTitle(g);
    }
    if(Math.random() < 0.3){ // 船用装备独立掉落
      const sg = rollShipGear(1);
      if(addShipGear(sg)) msg += ' · ⛴ ' + shipGearTitle(sg);
    }
    const roll = Math.random();
    if(roll < 0.40){
      const id = addRelic();
      if(id) msg += ' ' + relicGainText(id);
    } else if(roll < 0.70){
      const kinds = ['medkit', 'keg', 'fixkit'];
      const kind = kinds[ri(0, 2)];
      if(addItem(kind)) msg += ' ' + (kind === 'medkit' ? '💊' : kind === 'keg' ? '💣' : '🔧');
    }
    banner(msg);
    c.st = 'rest'; c.t = 1;
  } else {
    o.caveCd = 120;
    c.hp = 4;
    banner('🕳 洞穴里有野兽！船员受伤逃回');
    c.st = 'rest'; c.t = 3;
  }
  save();
  updateDockPanel();
}

