function tutorialTargetIsland(){
  let best = islands[0] || null, bd = Infinity;
  for(const o of islands){ const d = Math.hypot(o.x - boat.x, o.y - boat.y); if(d < bd){ bd = d; best = o; } }
  return best;
}
function setupTutorialBeastDelay(){
  for(const o of islands) o.deferredBeasts = [];
  if(!tutorial.active) return;
  const starter = tutorialTargetIsland();
  if(!starter) return;
  let kept = 0;
  starter.beasts = starter.beasts.filter(b => {
    if(b.isRaider || kept >= 2) return true;
    kept++; starter.deferredBeasts.push(b); return false;
  });
}
setupTutorialBeastDelay();

