function makeIceActions(){
  for(const [id,action] of [['worldIceCave',enterIceCave],['worldPenguin',visitPenguin]]){
    const btn=document.createElement('button');
    btn.id=id;btn.className='iceAction';btn.onclick=action;
    if(id==='worldIceCave')btn.append(document.createElement('b'));
    $('caveActionsLayer').append(btn);
  }
}
function positionIceActions(w,h,blocked){
  const sx=w/viewW(),sy=h/viewH();
  const cave=$('worldIceCave'),bird=$('worldPenguin');
  const message=state.auroraCrystal?'赠送极光冰晶给卷毛企鹅':'和卷毛企鹅打招呼';
  function place(btn,p,label,height){
    const x=(p.x-cam.x)*sx,y=(p.y-cam.y)*sy;
    btn.hidden=!!blocked||x<0||x>w||y<0||y>h;
    if(btn.hidden)return;
    if(btn.getAttribute('aria-label')!==label){
      btn.setAttribute('aria-label',label);
      if(btn.firstChild)btn.firstChild.textContent=label;
    }
    btn.style.left=x+'px';btn.style.top=(y+5)+'px';
    btn.style.height=Math.max(46,Math.round(height*sy+(btn===bird?10:28)))+'px';
  }
  cave.disabled=iceCaveCleared();
  place(cave,antarctica.iceCave,cave.disabled?'冰晶已取':'极光冰洞',32);
  place(bird,antarctica.penguin,message,40);
  if(!cave.hidden&&!bird.hidden){
    const gap=(antarctica.penguin.x-antarctica.iceCave.x)*sx;
    const push=Math.max(0,(92-gap)/2);
    cave.style.marginLeft=-push+'px';bird.style.marginLeft=push+'px';
  }
}
function renderIceRoom(){
  const r=caveRun,{name:room,note,paths,hint}=iceRooms[r.floor-1],done=r.phase==='result';
  $('battleView').dataset.roomPhase='ice';
  $('battleCanvas').setAttribute('aria-label','极光冰洞 · '+room);
  $('caveIsland').textContent='南极 · 极光冰洞';
  $('caveDepth').innerHTML=iceRooms.map(({name},i)=>{
    const past=done||i+1<r.floor,active=!past&&i+1===r.floor;
    return '<li class="'+(past?'past':active?'current':'')+'"><b>'+(past?'✓':i+1)+'</b>'+name+'</li>';
  }).join('');
  $('caveRoom').textContent=done?'极光冰晶已入手':room;
  $('caveNote').textContent=done?'冰晶映出一抹红色。回到冰架，找戴红围巾的企鹅。':note+(r.warning?' '+hint:'');
  $('caveClock').textContent=r.floor+' / '+iceRooms.length;
  $('caveLoot').textContent=done?'关键物品 · 极光冰晶 1/1':
    '体温 '+ '◆'.repeat(r.warmth)+'◇'.repeat(3-r.warmth)+' '+r.warmth+'/3 · 错选扣一格，耗尽安全撤回';
  $('caveRoster').hidden=true;
  $('caveMedkit').hidden=true;
  $('caveActions').innerHTML=done?caveAction('return','返回南极'):
    paths.map((label,i)=>caveAction('ice'+r.floor+'-'+i,label)).join('')+caveAction('back','回到洞口');
  $('caveActions').firstElementChild.focus({preventScroll:true});
}
