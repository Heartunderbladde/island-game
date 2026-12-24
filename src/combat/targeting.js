// Orders refer to live units, not list positions. Both arenas use 270 × 142 units.
const battleOrigin = {x:15,y:43};
function liveOrders(b){
  b.orders=b.orders.filter(e=>e.hp>0 && b.enemies.includes(e));
  return b.orders;
}
function issueOrder(b,enemy){
  if(!b || b.result) return;
  const order=liveOrders(b);
  if(!enemy) order.length=0;
  else if(order.includes(enemy)) order.splice(order.indexOf(enemy),1);
  else if(enemy.hp>0 && b.enemies.includes(enemy)) order.push(enemy);
  for(const f of b.ours) f.target=order[0]||null;
}
function pickBattleTarget(b,x,y){
  let best=null, distance=14;
  for(const e of b.enemies){
    const d=Math.hypot(x-e.x-battleOrigin.x,y-e.y+8-battleOrigin.y);
    if(e.hp>0 && d<distance){ best=e; distance=d; }
  }
  if(best) issueOrder(b,best);
}
$('battleCanvas').addEventListener('pointerdown',e=>{
  if(!boarding || e.button!==0) return;
  e.preventDefault();
  const rect=e.currentTarget.getBoundingClientRect();
  pickBattleTarget(boarding,(e.clientX-rect.left)*270/rect.width,(e.clientY-rect.top)*142/rect.height);
});
$('clearOrders').onclick=()=>issueOrder(boarding,null);
