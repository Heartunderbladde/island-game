// 同一外观只绘制一次。裁掉透明边缘，让木棚和高层庄园都能放进同一图框。
const buildingThumbs=new Map();
function buildingThumbnail(kind,level=1,ruined=false){
  const forge=kind==='smithy'||kind==='armory';
  const quality=forge?(forgeReqOk(2)?2:forgeReqOk(1)?1:0):0;
  const key=[ruined?'ruin':kind,level,quality].join(':');
  if(!buildingThumbs.has(key)){
    const canvas=document.createElement('canvas');
    canvas.width=320;canvas.height=300;
    const g=canvas.getContext('2d');
    g.scale(2,2);
    if(ruined)drawRuinedBuilding(80,120,{level,pos:{x:0}},0,g);
    else if(kind==='dock')drawDockShape(g,60,100,-.25,.2);
    else drawBuilding(80,120,kind,.2,level,false,null,g);
    const {width,height}=canvas;
    const pixels=g.getImageData(0,0,width,height);
    let left=width,right=0,top=height,bottom=0;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      if(!pixels.data[(y*width+x)*4+3])continue;
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    canvas.width=right-left+1;canvas.height=bottom-top+1;
    g.putImageData(pixels,-left,-top);
    buildingThumbs.set(key,canvas.toDataURL());
  }
  return '<img class="buildingThumb" alt="" draggable="false" src="'+buildingThumbs.get(key)+'">';
}

function compactCosts(cost){
  return Object.entries(cost).map(([k,n])=>{
    const lack=n-state.res[k],label=RES_CN[k]+' '+n+(lack>0?'，还缺 '+lack:'，已备齐');
    return '<span class="chip '+(lack>0?'bad':'ok')+'" title="'+label+'" aria-label="'+label+'">'+
      RES_CN[k]+' <b class="num">'+n+'</b>'+(lack>0?' !':'')+'</span>';
  }).join('');
}

function cardInfoButton(key,name,recipe){
  const label='查看'+name+'详情';
  const description='recipe-'+key;
  return '<button type="button" class="cardInfoBtn" data-card-info="'+key+'" aria-haspopup="dialog" aria-controls="cardInfo" title="'+label+'" aria-label="'+label+'"'+
    (recipe?' aria-describedby="'+description+'"':'')+'>i</button>'+
    (recipe?'<span id="'+description+'" hidden>'+recipe+'</span>':'');
}

function compactCard({key,name,level='',art,status,tone='ok',cost,actions='',meter='',extra='',classes='card',recipe,upgradeKey}){
  return '<div class="'+classes+' compactCard"'+(upgradeKey?' data-upitem="'+upgradeKey+'"':'')+'>'+
    '<div class="cardArt"'+(meter?'':' aria-hidden="true"')+'>'+art+meter+'</div>'+
    '<div class="compactSummary"><div class="compactHead"><strong class="cardTitle">'+name+'</strong>'+
    (level?'<span class="lvTag">'+level+'</span>':'')+
    '<span class="tag '+tone+'">'+status+'</span>'+
    cardInfoButton(key,name,recipe)+'</div>'+
    (cost?'<div class="chips">'+compactCosts(cost)+'</div>':'')+
    (actions?'<div class="cardActions">'+actions+'</div>':'')+'</div>'+extra+'</div>';
}

// 两面共用一次点击时的快照，不保留列表中的操作按钮或定时刷新的 DOM。
let cardFlipTimer;
function showCardFace(back){
  clearTimeout(cardFlipTimer);
  const dialog=$('cardInfo'),flip=$('cardInfoFlip');
  dialog.dataset.face=back?'back':'front';
  flip.setAttribute('aria-pressed',String(back));
  flip.title=back?'查看正面摘要':'查看背面详解';
  for(const face of [$('cardInfoBody'),$('cardInfoFront')]){
    const hidden=(face.id==='cardInfoBody')!==back;
    if(hidden&&face.contains(document.activeElement))flip.focus({preventScroll:true});
    face.inert=hidden;
    face.setAttribute('aria-hidden',String(hidden));
  }
}
function openCardInfo(card){
  const dialog=$('cardInfo');
  if(dialog.open)return;
  const status='<span class="tag '+(card.tone||'ok')+'">'+card.status+'</span>';
  $('cardInfoTitle').textContent=card.name+(card.level?' · '+card.level:'');
  $('cardInfoArt').innerHTML=card.art;
  $('cardInfoBrief').innerHTML=status+(card.cost?'<h4>'+card.costLabel+'</h4><div class="chips">'+compactCosts(card.cost)+'</div>':'');
  $('cardInfoBody').innerHTML=status+card.details()+
    (card.cost?'<h4>'+card.costLabel+' · 库存 / 需要</h4><div class="chips">'+materialChips(card.cost)+'</div>':'');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  showCardFace(reduced);
  dialog.showModal();
  $('cardInfoBody').scrollTop=$('cardInfoFront').scrollTop=0;
  if(!reduced)cardFlipTimer=setTimeout(()=>{if(dialog.open)showCardFace(true)},280);
}
function bindCardInfo(panel,readCard){
  panel.addEventListener('click',e=>{
    const button=e.target.closest('[data-card-info]');
    if(!button)return;
    e.stopImmediatePropagation();
    const card=readCard(button.dataset.cardInfo);
    if(card)openCardInfo(card);
  },true);
}
$('cardInfoFlip').onclick=()=>showCardFace($('cardInfo').dataset.face!=='back');
$('cardInfoSides').onclick=e=>{
  if(!e.target.closest('.infoFace')||!getSelection().isCollapsed)return;
  $('cardInfoFlip').click();
};
$('cardInfo').onclose=()=>{if(!$('cardInfo').open)clearTimeout(cardFlipTimer)};
$('cardInfoClose').onclick=()=>$('cardInfo').close();
$('cardInfo').onclick=e=>{
  if(e.target!==$('cardInfo'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
};
window.addEventListener('keydown',e=>{
  if(!$('cardInfo').open)return;
  e.stopImmediatePropagation();
  if(e.key==='Escape'){
    e.preventDefault();
    $('cardInfo').close();
  }
},true);
