const LASSO_RANGE=84;
const LASSO_TIME={cast:.22,hit:.62,pull:.78,land:1.52,end:1.7};
let activeLasso=null;
function lassoTarget(pointer=false){
  if(activeLasso || !captainControllable() || boarding || caveRun || captainNameModalOpen || over) return null;
  const c=captainUnit();
  if(c.st!=='shore' || c.battleWound) return null;
  let best=null,distance=Infinity;
  for(const box of crates){
    if(box.shore || box.life<=0 || box.lasso) continue;
    const d=Math.hypot(c.x-box.x,c.y-box.y);
    if(d>LASSO_RANGE) continue;
    const hit=pointer?Math.hypot(mouse.wx-box.x,mouse.wy-box.y):d;
    if(pointer && hit>(mobileMode?16:10)) continue;
    if(hit<distance){best=box;distance=hit}
  }
  return best;
}
function castLasso(pointer=false){
  const box=lassoTarget(pointer);
  if(!box) return false;
  const c=captainUnit(),o=state.docked;
  c.faceDir=box.x<c.x?-1:1;
  c.aimAngle=Math.atan2(box.y-c.y,box.x-c.x);
  c.st='lasso';c.swing=c.punch=null;c.walking=false;
  captainPauses.delete(c);
  // 从箱子朝船长逐像素找第一段岸线，避免穿过凹岸或桥面。
  const steps=Math.max(1,Math.ceil(Math.hypot(c.x-box.x,c.y-box.y)));
  let end={x:c.x,y:c.y};
  for(let i=1;i<=steps;i++){
    const x=box.x+(c.x-box.x)*i/steps,y=box.y+(c.y-box.y)*i/steps;
    if(insideIsland(o,x,y)){end={x,y};break}
  }
  activeLasso={c,o,box,age:0,hp:c.hp,x:box.x,y:box.y,end};
  box.lasso=true;
  return true;
}
function validLasso(a){
  const {c,o,box}=a;
  return state.docked===o && captainUnit()===c && captainOnIsland() && c.st==='lasso' &&
    !rally.active && !boarding && !caveRun && !c.battleWound && c.hp>=a.hp && c.hp>0 &&
    crates.includes(box) && !box.shore && box.life>0 && Math.hypot(c.x-box.x,c.y-box.y)<=LASSO_RANGE;
}
function releaseLasso(){
  const {c,box}=activeLasso;
  delete box.lasso;
  if(c.st==='lasso') c.st='shore';
  activeLasso=null;
}
// 由 updateCrates 在扣寿命后推进，成功与船只拾取在同一处移除和结算。
function reelCrate(dt){
  const a=activeLasso;
  if(!validLasso(a)){releaseLasso();return false}
  a.age+=dt;
  const u=Math.min(1,Math.max(0,(a.age-LASSO_TIME.pull)/(LASSO_TIME.land-LASSO_TIME.pull)));
  const f=u*u*(3-2*u);
  a.box.x=a.x+(a.end.x-a.x)*f;
  a.box.y=a.y+(a.end.y-a.y)*f;
  if(a.age<LASSO_TIME.end) return false;
  releaseLasso();
  return true;
}
