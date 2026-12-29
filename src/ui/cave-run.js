const CAVE_TRAIL=[
  ['潮水漫过入口，石阶通向地下。','火把照亮了第一段岩壁。','沿着旧绳索向下，前方渐渐开阔。'],
  ['越过地下河，石壁上留着前人的刻痕。','队员的伤势会保留到下一层。','远处的晶石照亮了第二层。'],
  ['矿轨在这里断了，队伍沿岸前行。','商人只收主船物资，每处摊位限购一件。','前面的矿道豁然开朗。'],
  ['脚下的岩石在震动。','石阶尽头传来一声低吼。','洞穴巨熊守着秘宝，先选定集火目标。']
];
$('caveMedkit').onclick=()=>useMedkit();
function updateCaveMedkit(){
  const btn=$('caveMedkit'),team=caveHealingTeam();
  btn.hidden=!team;
  if(!team)return;
  const row=$(caveRun?'caveBag':'battleOrders');
  if(btn.parentNode!==row)row.append(btn);
  setTxt(btn,'1 药包 ×'+state.items.medkit);
  const disabled=!canHealCave(team);
  if(btn.disabled!==disabled)btn.disabled=disabled;
}
function showCaveView(open){
  const panel=$('battleView');
  panel.hidden=!open;
  panel.classList.toggle('dungeon',open);
  panel.setAttribute('aria-label',open?'洞穴探索':'战斗指挥');
  $('wrap').inert=open;
  document.body.classList.toggle('inCave',open);
  for(const id of ['caveHeader','caveRoster','caveBag','caveControls'])$(id).hidden=!open;
  $('battleOrders').hidden=open;
  if(open){
    $('caveIsland').textContent='洞穴探索 · '+caveRun.island.name;
    panel.scrollTop=0;
  }else{
    delete panel.dataset.roomPhase;
    $('battleCanvas').setAttribute('aria-label','点选敌人安排集火顺序');
  }
}
function caveAction(action,label){
  return '<button data-cave="'+action+'">'+label+'</button>';
}
function caveShopHtml(){
  return Object.keys(CAVE_SHOP).map(id=>{
    const p=CAVE_SHOP[id],why=caveShopBlock(id);
    const price=Object.entries(p.cost).map(([k,n])=>RES_CN[k]+' '+n).join(' + ');
    return '<button data-cave="'+id+'" '+(why?'disabled':'')+'><b>'+p.name+'</b>'+
      '<span>消耗：'+price+'</span><small>获得：'+p.effect+'</small>'+
      (why?'<small class="shopReason">'+why+'</small>':'')+'</button>';
  }).join('')+caveAction('leave','离开摊位');
}
function renderCaveRoom(){
  const r=caveRun,phase=r.phase;
  $('battleView').dataset.roomPhase=phase;
  $('caveDepth').innerHTML=r.rooms.map((type,i)=>{
    const n=i+1,active=n===r.floor,done=n<r.floor||active&&(phase==='cleared'||r.win);
    const title=n===4?'巨熊巢穴':n>r.floor||active&&phase==='walk'?'未探明':CAVE_ROOMS[type];
    return '<li class="'+(done?'past':active?'current':'')+'" '+(active?'aria-current="step"':'')+
      '><b>'+(done?'✓':n)+'</b>'+title+'</li>';
  }).join('');
  let title=CAVE_ROOMS[r.room],note=r.note,actions='';
  if(phase==='walk'){
    title=['沿阶入洞','穿过暗河','废弃矿道','巢穴深处'][r.floor-1];
    actions=caveAction('skip','跳过行进');
  }else if(phase==='fight'){
    actions=boarding.enemies.map((e,i)=>'<button data-target="'+i+'">'+e.name+'<small></small></button>').join('');
  }else if(phase==='merchant'){
    note='每处限购一件 · 主船剩余 '+['food','water','wood','stone'].map(k=>RES_CN[k]+' '+state.res[k]).join(' / ');
    actions=caveShopHtml();
  }else if(phase==='chest'||phase==='treasure'){
    const last=phase==='treasure';
    if(last)title='最终秘宝';
    note=last?'巨熊已被击败，打开秘宝箱带回全部收获。':'箱中物资暂存探索背包，通关后带回主船。';
    actions=caveAction('open',last?'打开最终秘宝箱':'打开宝箱');
  }else if(phase==='cleared'){
    actions=caveAction('next','进入第 '+(r.floor+1)+' 层  ›');
  }else if(phase==='result'){
    title=r.win?'探索成功':'探索失败';
    actions=caveAction('return','返回岛屿');
  }
  $('caveRoom').textContent='第 '+r.floor+' 层 · '+title;
  $('caveClock').textContent=r.floor+' / 4 层';
  $('caveNote').textContent=note;
  $('caveActions').innerHTML=actions;
  $('caveLoot').textContent=phase==='result'?
    (r.win?'带回主船 · '+r.rewards.join('、'):'探索背包 · 已清空')+
      (r.purchases.length?'　商人交易 · '+r.purchases.join('、'):''):
    '探索背包 · '+(r.bag.map(caveLootText).join('、')||'空');
  $('battleOrders').hidden=phase!=='fight';
  $('battleCanvas').setAttribute('aria-label',phase==='fight'?'点选敌人安排集火顺序':title);
  $('caveRoster').innerHTML=r.team.map(f=>{
    const name=f.originalIdx===0?escapeCaptainHtml(captainDisplayName()):'船员 '+(f.originalIdx+1);
    return '<div><span>'+name+'</span><b></b><i></i></div>';
  }).join('');
  updateCaveInfo();
}
function updateCaveInfo(){
  updateCaveMedkit();
  const r=caveRun,roster=$('caveRoster').children;
  r.team.forEach((f,i)=>{
    const row=roster[i],hp=Math.ceil(f.hp);
    if(row.dataset.hp===String(hp))return;
    row.dataset.hp=hp;
    row.classList.toggle('fallen',!hp);
    row.querySelector('b').textContent=hp?hp+' / '+f.maxHp:f.casualty==='dead'?'战死':f.casualty==='wounded'?'战伤 60 秒':'倒下';
    row.querySelector('i').style.width=(100*f.hp/f.maxHp)+'%';
  });
  if(r.phase==='walk'){
    setTxt($('caveClock'),'行进中 · '+Math.ceil(CAVE_TRAVEL-r.walk)+' 秒');
    setTxt($('caveNote'),CAVE_TRAIL[r.floor-1][Math.min(2,Math.floor(3*r.walk/CAVE_TRAVEL))]);
  }else if(r.phase==='fight'){
    const b=boarding,order=liveOrders(b);
    setTxt($('caveClock'),'剩余 '+Math.max(0,Math.ceil(45-b.t))+' 秒');
    setTxt($('caveNote'),order.length?'集火 · '+order.map(e=>e.name).join(' → '):'自动选敌');
    b.enemies.forEach((e,i)=>{
      const btn=$('caveActions').children[i],pos=order.indexOf(e);
      const disabled=e.hp<=0||!!b.result,pressed=String(pos>=0);
      if(btn.disabled!==disabled)btn.disabled=disabled;
      if(btn.getAttribute('aria-pressed')!==pressed)btn.setAttribute('aria-pressed',pressed);
      setTxt(btn.querySelector('small'),e.hp<=0?'已击败':(pos>=0?'第 '+(pos+1)+' 位 · ':'')+e.hp+' / '+e.maxHp);
    });
  }
}
$('caveActions').addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!caveRun || !btn || btn.disabled)return;
  if(caveRun.ice&&btn.dataset.cave!=='return')return iceChoice(btn.dataset.cave);
  if(btn.dataset.target!==undefined && boarding?.caveRun){
    issueOrder(boarding,boarding.enemies[+btn.dataset.target]);return;
  }
  switch(btn.dataset.cave){
    case 'skip':return enterCaveRoom();
    case 'open':return openCaveChest();
    case 'next':return nextCaveFloor();
    case 'return':return returnFromCave();
    default:return tradeInCave(btn.dataset.cave);
  }
});
