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

// 面板会周期性重建。只委托一次，在点按时重新读取状态，弹层独立保留此次快照。
function bindCardInfo(panel,readCard){
  panel.addEventListener('click',e=>{
    const button=e.target.closest('[data-card-info]');
    if(!button)return;
    e.stopImmediatePropagation();
    const card=readCard(button.dataset.cardInfo);
    if(!card)return;
    $('cardInfoArt').innerHTML=card.art;
    $('cardInfoTitle').textContent=card.name+(card.level?' · '+card.level:'');
    $('cardInfoBody').innerHTML='<span class="tag '+(card.tone||'ok')+'">'+card.status+'</span>'+
      card.details()+(card.cost?'<h4>'+card.costLabel+' · 库存 / 需要</h4><div class="chips">'+materialChips(card.cost)+'</div>':'');
    $('cardInfo').showModal();
    $('cardInfoBody').scrollTop=0;
  },true);
}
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
