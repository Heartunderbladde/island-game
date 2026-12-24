// ================= 海盗技能与接舷战（v3.6） =================
// 齐射/钩索（仅对主船）
function pirateSkills(p, t, dt){
  if(t !== boat) return; // 目标是货船时保持原单发逻辑
  if(p.retreat || p.hp <= 0 || boarding) return;
  const k = p.kind;
  // 集炮齐射（有射程，太远不放）
  p.volleyT = (p.volleyT || 0) - dt;
  const volleyRange = 210;
  if(p.volleyT <= 0 && Math.hypot(boat.x - p.x, boat.y - p.y) < volleyRange){
    const cd = k.id === 'sloop' ? 7 : k.id === 'brig' ? 9 : 11;
    p.volleyT = cd;
    const n = k.id === 'sloop' ? 2 : k.id === 'brig' ? 3 : 5;
    const dmg = k.id === 'sloop' ? 3 : k.id === 'brig' ? 3 : 4;
    const base = Math.atan2(boat.y - p.y, boat.x - p.x) + rnd(-0.1, 0.1);
    for(let i = 0; i < n; i++){
      const a = base + (i - (n-1)/2)*0.1;
      bossShots.push({x: p.x, y: p.y, dx: Math.cos(a), dy: Math.sin(a),
        speed: 85, dmg: dmg, color: '255,160,80', r: 7, src: k.name + '齐射', leak: 0, life: 4});
    }
    floatText(p.x, p.y - 10, '集炮齐射！', '#ffa050');
    SFX.play('pirate');
  }
  // 钩索（brig/galleon）
  if(k.id !== 'sloop' && !boatStatus.tether && !p.boarding){
    p.hookT = (p.hookT || 0) - dt;
    const range = (k.id === 'brig' ? 140 : 170)+Math.round(50*(p.growth||0));
    if(p.hookT <= 0){
      p.hookT = k.id === 'brig' ? 14 : 12;
      if(Math.hypot(boat.x - p.x, boat.y - p.y) < range){
        p.hook = {t: 1.0, a: Math.atan2(boat.y - p.y, boat.x - p.x)};
        if(window.__dbgLog) window.__dbgLog('hook');
        floatText(p.x, p.y - 10, '钩索！', '#ff8f8f');
        SFX.play('eventBad');
      }
    }
    if(p.hook){
      p.hook.t -= dt;
      if(p.hook.t <= 0){
        const d = Math.hypot(boat.x - p.x, boat.y - p.y);
        if(d < range + 25 && !p.boarding){
          boatStatus.tether = {px: p.x, py: p.y, t: Math.min(5, d/40 + 1), pirate: p};
          if(window.__dbgLog) window.__dbgLog('tether d=' + d.toFixed(0));
          floatText(boat.x, boat.y - 10, '被钩住了！', '#ff8f8f');
          SFX.play('eventBad');
        }
        p.hook = null;
      }
    }
  }
}

// 接舷战
let boarding = null;
