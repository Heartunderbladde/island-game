// ================= 洞穴探索 =================
function caveStatus(o){
  if(o.caveExplored) return '已探索';
  return o.caveCd>0 ? '冷却 '+Math.ceil(o.caveCd)+'s' : '可探索';
}
function updateCaveCooldowns(dt){
  for(const o of islands) if(o.caveCd>0) o.caveCd=Math.max(0,o.caveCd-dt);
}
