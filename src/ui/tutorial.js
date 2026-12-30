// ================= 新手教程（真实新档内引导，v3.27） =================
function sanitizeCaptainName(s){
  return String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/[<>\u0000-\u001f\u007f]/g, '').trim().slice(0, 12);
}
function captainDisplayName(){ return state.captainName || '船长'; }
function escapeCaptainHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
let captainNameModalOpen = false;
function openCaptainNameModal(fromRename=false){
  captainNameModalOpen = true;
  state.captainNamePrompted = true;
  if(typeof pan !== 'undefined') pan.dragging = false;
  if(typeof resetInputState === 'function') resetInputState();
  save();
  $('captainNameTip').textContent = fromRename
    ? '输入新的船长名字，确认后船旁标签与装备面板立即更新。'
    : (tutorial.skipped ? '给船上的船长取个名字吧，之后船旁就会显示他的名字。' : '新手教程完成！给你的船长取个名字吧，之后船旁就会显示他的名字。');
  $('captainNameInput').value = state.captainName || '';
  $('captainNameBackdrop').style.display = 'block';
  $('captainNamePanel').style.display = 'block';
  setTimeout(() => { const i = $('captainNameInput'); try{ i.focus(); i.select(); }catch(_){} }, 30);
}
function closeCaptainNameModal(applyName){
  if(!captainNameModalOpen) return;
  if(applyName){
    const v = sanitizeCaptainName($('captainNameInput').value);
    if(v){ state.captainName = v; toast('船长名字已设为「' + v + '」'); }
  }
  state.captainNamePrompted = true;
  captainNameModalOpen = false;
  $('captainNameBackdrop').style.display = 'none';
  $('captainNamePanel').style.display = 'none';
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  save(); updateHUD();
  if(typeof renderGearPanel === 'function') renderGearPanel(true);
}
$('captainNameOk').onclick = () => closeCaptainNameModal(true);
$('captainNameLater').onclick = () => closeCaptainNameModal(false);
$('captainNameInput').addEventListener('keydown', e => {
  e.stopPropagation();
  if(e.key === 'Enter' || e.code === 'Enter'){ e.preventDefault(); closeCaptainNameModal(true); }
  else if(e.key === 'Escape' || e.code === 'Escape'){ e.preventDefault(); closeCaptainNameModal(false); }
});

function tutorialGatherKey(){
  return tutorial.step===3 ? 'wood' : tutorial.step===4 ? 'stone' : null;
}
function tutorialCannonHint(inPanel){
  const cost=upCost('cannon');
  const open=inPanel?'':mobileMode
    ? ($('dockPanel').style.display==='block'?'关闭建筑面板，':'')+'点「功能栏 → 升级」，'
    : '按 U 打开升级面板，';
  if(canAfford(cost)) return '船炮材料已齐，'+open+'点「安装」。';
  if(goal==='cannon') return goalBlockHint(cost) || '船员正在自动采集材料。'+(inPanel?'集齐后点「安装」。':'集齐后再打开升级面板。');
  return open+'点船炮旁的「◎ 目标」，船员会自动采齐缺少的材料。';
}
function tutorialCost(cost){
  return Object.keys(cost).map(k=>RES_CN[k]+' '+state.res[k]+'/'+cost[k]).join(' · ');
}
// 功能栏、停靠页和引导每帧都可能刷新。只在目标变化时换描边、滚动到卡片。
let guideFocus=null;
function clearGuideFocus(owner){
  if(!guideFocus || (owner && owner!==guideFocus.owner))return;
  guideFocus.el?.classList.remove(guideFocus.cls);
  // 详情只临时遮住原面板，返回列表时保留玩家滚动到的位置。
  if($('cardInfo').open)guideFocus.el=null;
  else guideFocus=null;
}
function focusGuide(owner,el){
  if(!el)return clearGuideFocus(owner);
  if(guideFocus?.el===el && guideFocus.owner===owner)return;
  const key=el.id || el.dataset.b || el.dataset.g || el.dataset.k || el.dataset.up || el.dataset.research ||
    el.querySelector('[data-card-info]')?.dataset.cardInfo;
  const same=guideFocus?.owner===owner && key && guideFocus.key===key;
  const start=same?guideFocus.start:performance.now();
  clearGuideFocus();
  const cls=owner==='garrison'?'garrisonFocus':'tutorialFocus';
  guideFocus={owner,el,cls,key,start};
  el.classList.add(cls);
  // 资源交付会重建整张卡片，延续同一目标的动画进度。
  if(same){
    const rim=el.getAnimations().find(a=>a.animationName==='guideRim');
    if(rim)rim.currentTime=performance.now()-start;
    return;
  }
  const card=el.closest('.compactCard,.row.pick');
  const scroller=card?.closest('.panel');
  if(scroller){
    const r=card.getBoundingClientRect(), p=scroller.getBoundingClientRect();
    scroller.scrollTop+=r.top-p.top-(scroller.clientHeight-r.height)/2;
  }
}
function guideMenuOpen(){return $('mMenuPanel').classList.contains('open')}
function guideEntry(kind){
  if(guideMenuOpen())return $('mMenuPanel').querySelector('[data-mmenu="'+kind+'"]');
  if(mobileMode && $('dockPanel').style.display==='block')return $('dockClose');
  return mobileMode && kind==='island'?$('mIsland'):$('mMenuBtn');
}
function tutorialHasHouse(){
  return islands.some(o=>o.buildings.some(b=>b.type==='house'&&!b.ruined));
}
function clearTutorialTarget(){ tutorialBuoy = null; tutorial.target = null; }
function setTutorialStep(n){
  n = Math.max(tutorial.step,Math.min(7,n));
  if(n === tutorial.step) return;
  tutorial.step = n; tutorialUiSig = ''; clearGuideFocus('tutorial'); save();
}
function finishTutorial(skipped){
  if(!tutorial.active) return;
  tutorial.active = false; tutorial.done = true; tutorial.skipped = !!skipped;
  clearTutorialTarget(); tutorialFadeT = skipped ? 0 : 1.2; tutorialUiSig = ''; clearGuideFocus('tutorial');
  $('help').hidden=true;
  $('tutorialPanel').style.display='none';
  save(); updateHUD();
  toast(skipped ? '已跳过新手教程 · 继续自由航行' : '教程完成 · 下一步：研究方舟蓝图，升级营地并探索更远海域');
  if(!state.captainNamePrompted && !$('mMenuPanel').classList.contains('open'))openCaptainNameModal(false);
}
function spawnTutorialBuoy(){
  if(tutorialBuoy || !tutorial.active || tutorial.step !== 6 || state.docked) return;
  if(!tutorial.target){
    for(let i=0;i<16;i++){
      const a = boat.angle + (i===0?0:(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8);
      const x = Math.max(30,Math.min(WORLD_W-30,boat.x+Math.cos(a)*75));
      const y = Math.max(30,Math.min(WORLD_H-30,boat.y+Math.sin(a)*75));
      if(!islands.some(o=>insideIsland(o,x,y))){ tutorial.target={x,y}; break; }
    }
    if(!tutorial.target) tutorial.target={x:boat.x+60,y:boat.y};
  }
  tutorialBuoy = {x:tutorial.target.x,y:tutorial.target.y,seed:2.4};
  save();
}
function hitTutorialBuoy(x,y){
  if(!tutorial.active || tutorial.step !== 6 || !tutorialBuoy) return false;
  if(Math.hypot(x-tutorialBuoy.x,y-tutorialBuoy.y) > 10) return false;
  flashes.push({x:tutorialBuoy.x,y:tutorialBuoy.y,r:12,life:0.4,color:'255,220,120'});
  clearTutorialTarget();
  setTutorialStep(7);
  return true;
}
function tutorialFocusTarget(){
  const dock=$('dockPanel');
  if(tutorial.step===7)return $('mMenuBtn');
  if(tutorial.step>=2 && tutorial.step<=4 && state.docked){
    if(dock.style.display!=='block')return guideEntry('island');
    if(tutorial.step===2){
      if(canAfford(BUILDINGS.house.cost))return dock.querySelector('[data-b="house"]');
      const btn=dock.querySelector('.goalBtn[data-g="build:house"]');
      return goal==='build:house'?btn?.closest('.card'):btn;
    }
    return dock.querySelector('.row.pick[data-k="'+tutorialGatherKey()+'"]');
  }
  if(tutorial.step===5){
    const ready=canAfford(upCost('cannon'));
    if(!upOpen)return goal==='cannon'&&!ready?null:guideEntry('up');
    const btn=$('upPanel').querySelector(ready?'[data-k="cannon"]':'[data-g="cannon"]');
    return !ready && goal==='cannon'?btn?.closest('.card'):btn;
  }
}
function updateTutorialUI(){
  const panel=$('tutorialPanel'), turn=guideTurn()==='tutorial';
  $('help').hidden=!turn || mobileMode || mobileModalOpen() || guideMenuOpen();
  focusGuide('tutorial',turn?tutorialFocusTarget():null);
  if(!turn || guideMenuOpen() || upOpen){panel.style.display='none';return}
  const k=tutorialGatherKey(),dockClosed=!!state.docked&&$('dockPanel').style.display!=='block';
  const sig=[tutorial.step,tutorial.active,tutorial.panTried,state.res.stone,state.res.wood,state.res.fiber,
    !!state.docked,dockClosed,mobileMode,tutorialFadeT.toFixed(1),tutorial.gathered[k],prio.wood,prio.stone,
    goal,prio.fiber,state.docked?.res.wood>0,state.docked?.res.stone>0,state.docked?.res.fiber>0].join('|');
  panel.style.display='block';
  if(sig===tutorialUiSig)return;tutorialUiSig=sig;
  $('tutorialStep').textContent=(tutorial.step+1)+'/8';
  let text='',progress='';
  if(tutorial.step===0){
    text=mobileMode?'用左下摇杆把船开到最近的小岛':'用 WASD / 方向键把船开到最近的小岛';
    progress=mobileMode?'双指缩放地图':tutorial.panTried?'✓ 已体验拖拽平移':'按住鼠标右键或中键拖动可平移屏幕';
  }else if(tutorial.step===1){
    text=mobileMode?'靠近沙滩后，点右下角的「停靠」':'按 E 停靠小岛，船员会自动下船采集';
  }else if(tutorial.step===2){
    const {cost,capacity}=BUILDINGS.house;
    if(canAfford(cost)) text='点居民房屋旁的「建造」。人口上限增加 '+capacity+'，补给充足时每 '+GROWTH_PERIOD+' 秒加入 1 人。';
    else if(goal==='build:house') text=goalBlockHint(cost) || '船员正在备料，集齐后点「建造」。';
    else text='点居民房屋旁的「◎ 目标」自动备料，集齐后点「建造」。';
    progress=tutorialCost(cost);
  }else if(k){
    const name=RES_CN[k];
    text=prio[k]==='top'?'已优先采集'+name+'，等船员把材料送回船上。':
      '点「'+name+'」设为 ★ 优先，采回 '+TUTORIAL_GATHER+' 个即可。';
    if(state.docked && !state.docked.res[k]) text='本岛没有'+name+'，请到其他小岛采集。';
    progress='已采回'+name+' '+tutorial.gathered[k]+'/'+TUTORIAL_GATHER;
  }else if(tutorial.step===5){
    text=tutorialCannonHint(false);
    progress='船炮 · '+tutorialCost(upCost('cannon'));
  }else if(tutorial.step===7){
    text='Tab 开合功能栏。H 驻守 · B 建筑 · U 升级 · T 蓝图 · G 装备 · L 航海日志。';
    progress=mobileMode?'点下方「功能栏」完成教程':'按 Tab 或点「功能栏」完成教程';
  }else{
    text=mobileMode?(state.docked?(dockClosed?'':'关闭建筑面板，')+'点右下「起航」':'点海面的教练浮标开炮'):
      (state.docked?'按 E 起航，准备试射船炮':'瞄准教练浮标，按空格或左键开炮');
    progress=state.docked?'等待起航':'教练靶命中 0/1';
  }
  if((tutorial.step>=2&&tutorial.step<=4)&&dockClosed)text=mobileMode?'点右下「建筑」继续教程':'按 B 或在功能栏点「建筑」继续教程';
  else if(tutorial.step>=2&&tutorial.step<=4&&!state.docked)text=mobileMode?'靠近沙滩后点「停靠」，继续采集和建造':'按 E 停靠小岛，继续采集和建造';
  $('tutorialText').textContent=text;
  $('tutorialProgress').textContent=progress;
}
function updateTutorial(dt){
  if(tutorialFadeT>0)tutorialFadeT=Math.max(0,tutorialFadeT-dt);
  if(tutorial.active){
    if(tutorial.step===0&&nearIsl)setTutorialStep(1);
    if(tutorial.step===1&&state.docked)setTutorialStep(2);
    if(tutorial.step===2&&tutorialHasHouse())setTutorialStep(3);
    if(tutorial.step===3&&tutorial.gathered.wood>=TUTORIAL_GATHER)setTutorialStep(4);
    if(tutorial.step===4&&tutorial.gathered.stone>=TUTORIAL_GATHER)setTutorialStep(5);
    if(tutorial.step===5&&state.up.cannon>=1)setTutorialStep(6);
    if(tutorial.step===6&&!state.docked)spawnTutorialBuoy();
    if(tutorial.step===7 && $('mMenuPanel').classList.contains('open'))finishTutorial(false);
    pirateT=Math.max(pirateT,60);monsterT=Math.max(monsterT,60);ev.nextT=Math.max(ev.nextT,15);
  }
  if(tutorial.done && tutorial.step===7 && !tutorial.skipped && !state.captainNamePrompted &&
     !$('mMenuPanel').classList.contains('open') && !mobileModalOpen() && !guideBlocked())openCaptainNameModal(false);
  updateTutorialUI();
}
// 驻守进度随航程保存，人物、岗位引用和镜头只在当前画面有效。
let garrisonView=null;
function labGuidePending(){
  return state.labGuide.active && state.labGuide.step!==labGuideDismissedStep;
}
function garrisonGuidePending(){
  // 已经开始的教程先讲完，避免读档或直接进入研究所时被尚未显示的驻守提示抢占。
  if(labGuidePending() && !state.garrisonGuide.started)return false;
  return !state.garrisonGuide.done && crewCount()>=BUILDINGS.ranch.unlock &&
    (tutorial.done || tutorial.skipped) && !tutorial.active;
}
function canShowGarrisonGuide(){
  return guideTurn()==='garrison';
}
function restoreGarrisonCamera(){
  if(!garrisonView?.home)return;
  Object.assign(cam,garrisonView.home);
  viewScale=garrisonView.scale;
  garrisonView.home=null;
}
function focusGarrisonCamera(){
  const v=garrisonView;
  if(!v || v.home)return;
  v.home={...cam};
  v.scale=viewScale;
  viewScale=Math.max(1.6,viewScale);
  const a=v.person, b=v.post?.pos || a;
  cam.x=Math.round((a.x+b.x-viewW())/2);
  cam.y=Math.round((a.y+b.y-viewH())/2);
}
function hideGarrisonGuide(){
  clearGuideFocus('garrison');
  if(!garrisonView && $('garrisonGuidePanel').style.display==='none')return;
  restoreGarrisonCamera();
  garrisonView=null;
  $('garrisonGuidePanel').style.display='none';
  document.body.classList.remove('garrison-hint','garrison-view');
}
function finishGarrisonGuide(skipped){
  Object.assign(state.garrisonGuide,{done:true,skipped});
  hideGarrisonGuide();
  save();
}
$('garrisonGuideSkip').onclick=()=>finishGarrisonGuide(true);
function showGarrisonHint(step,text,button){
  $('garrisonGuidePanel').style.display='block';
  const counter=$('garrisonGuideStep');
  if(counter.textContent!==step+'/3')counter.textContent=step+'/3';
  const label=$('garrisonGuideText');
  if(label.textContent!==text)label.textContent=text;
  document.body.classList.add('garrison-hint');
  document.body.classList.toggle('garrison-view',!!garrisonView);
  focusGuide('garrison',button);
}
function updateGarrisonGuide(dt){
  if(!canShowGarrisonGuide())return hideGarrisonGuide();
  const o=state.docked, guide=state.garrisonGuide;
  const jobs=o?.buildings.filter(isProductionPost) || [];
  const slots=Math.min(2,jobs.length);
  const roster=o?.garrisonCrew || [];
  const workers=roster.filter(w=>atProductionPost(w) && jobs.includes(w.post));
  const building=o?.buildings.find(b=>b.construction && BUILDINGS[b.type].interval);
  const free=o && !o.pirateBase && !slots && !building ? slotTypeCounts(o).free : null;
  const types=free ? ['ranch','distillery'].filter(k=>free[k]>0) : [];
  const full=slots>0 && (slots===2 || !building) && new Set(workers.map(w=>w.post)).size>=slots;
  const patrolling=w=>w.patrol && w.st==='work' && w.hp>0 && !w.repair && !w.post;
  const need=slots>0 && roster.filter(w=>!w.patrol).length<slots;
  const extra=roster.some(w=>w.patrol);
  if(guideMenuOpen()){
    if(garrisonView || $('garrisonGuidePanel').style.display==='block')hideGarrisonGuide();
    // 施工、等待到岗或需要换岛时，功能栏里没有下一步操作。
    const staff=!o?.pirateBase && !(slots<2 && building) && (need || (full && guide.productionSeen && !extra));
    return focusGuide('garrison',types.length?guideEntry('island'):staff?guideEntry('guard'):null);
  }
  guide.started=true;
  if(garrisonView){
    const v=garrisonView;
    if(!full || v.island!==o || !roster.includes(v.person) ||
       (v.post ? !workers.includes(v.person) || v.person.post!==v.post : !patrolling(v.person))){
      hideGarrisonGuide();
    }else if((v.left-=dt)<=0){
      if(!v.post)return finishGarrisonGuide(false);
      guide.productionSeen=true;
      hideGarrisonGuide();
      save();
      return showPatrolHint(extra);
    }else return;
  }
  if(!o || o.pirateBase)return showGarrisonHint(1,'先停靠有鱼群的小岛，再按 B 或从 Tab 功能栏打开「建筑」，建造捕鱼场。');
  if(slots<2 && building)return showGarrisonHint(1,'正在建造'+BUILDINGS[building.type].name+'。完工后，在「驻守」（H）为每座生产建筑留 1 人。');
  if(!slots){
    if(!types.length)return showGarrisonHint(1,'这里没有空闲的捕鱼场或蒸馏厂资源点，请换岛停靠。');
    const type=types.find(k=>canAfford(BUILDINGS[k].cost)) || types[0];
    const name=BUILDINGS[type].name;
    const panel=$('dockPanel');
    if(panel.style.display!=='block' || dockSection!=='island'){
      const close=mobileMode && panel.style.display==='block'?'先关驻守页，':'';
      return showGarrisonHint(1,close+'按 B 或从 Tab 功能栏打开「建筑」，找到'+name+'的建造卡。',close?$('dockClose'):$('mMenuBtn'));
    }
    if(canAfford(BUILDINGS[type].cost)){
      return showGarrisonHint(1,'在「建筑」页（B）点'+name+'旁的「建造」。'+(types.length>1?'捕鱼场和蒸馏厂先建一座即可。':''),
        panel.querySelector('[data-b="'+type+'"]'));
    }
    const key='build:'+type;
    if(goal===key)return showGarrisonHint(1,'正在为'+name+'备料。材料齐了，在「建筑」页（B）点「建造」。');
    return showGarrisonHint(1,'在「建筑」页（B）点'+name+'旁的「◎ 目标」备料，再点「建造」。',
      panel.querySelector('[data-g="'+key+'"]'));
  }
  const patrol=roster.find(w=>patrolling(w) && w.patrolPoint);
  if(full && (!guide.productionSeen || patrol)){
    const person=guide.productionSeen ? patrol : workers[0];
    garrisonView={island:o,person,post:person.post,left:3};
    return guide.productionSeen ? showGarrisonHint(3,'船员正在巡逻守卫') :
      showGarrisonHint(2,'船员们正在生产 · '+BUILDINGS[person.post.type].name);
  }
  if(!full){
    return showGarrisonHint(2,'生产到岗 '+workers.length+'/'+slots+'。'+(need?
      garrisonActionText()+'每座生产建筑需要 1 人。':'等待船员抵达生产岗位。'),need?garrisonActionButton():null);
  }
  showPatrolHint(extra);
}
function showPatrolHint(extra){
  if(extra)return showGarrisonHint(3,'生产岗位已满，等待多余的船员出发巡逻。');
  const open=$('dockPanel').style.display==='block' && dockSection==='guard';
  const text=open?'在「驻守」页（H）再点「留1人驻守」派人巡逻。可在「驻守管理」改派，或点「撤回1人」召回。':
    '生产岗位已满。'+garrisonActionText()+'多余人手会自动巡逻。';
  showGarrisonHint(3,text,garrisonActionButton());
}
function garrisonActionButton(){
  return $('dockPanel').style.display==='block' && dockSection==='guard'?$('btnGarr'):guideEntry('guard');
}
function garrisonActionText(){
  if($('dockPanel').style.display==='block' && dockSection==='guard')return '在「驻守」页（H）点「留1人驻守」。';
  const close=mobileMode && $('dockPanel').style.display==='block'?'先关建筑页，':'';
  return close+'按 H 或从 Tab 功能栏打开「驻守」，点「留1人驻守」。';
}

function drawTutorialGuideLine(sx,sy,tx,ty,t){
  const dx=tx-sx,dy=ty-sy,d=Math.hypot(dx,dy);
  if(d<24)return;
  const ux=dx/d,uy=dy/d,tipX=tx-ux*18,tipY=ty-uy*18;
  if(Math.hypot(tipX-sx,tipY-sy)<8)return;
  ctx.save();
  ctx.lineCap='round';
  ctx.setLineDash([6,4]);
  ctx.lineDashOffset=-((t*18)%10);
  ctx.strokeStyle='rgba(8,27,42,0.6)';ctx.lineWidth=3.2;
  ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(tipX,tipY);ctx.stroke();
  ctx.strokeStyle='rgba(255,229,160,0.95)';ctx.lineWidth=1.7;
  ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(tipX,tipY);ctx.stroke();
  ctx.setLineDash([]);
  const baseX=tipX-ux*8,baseY=tipY-uy*8,wingX=-uy*4.6,wingY=ux*4.6;
  ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.lineTo(baseX+wingX,baseY+wingY);ctx.lineTo(baseX-wingX,baseY-wingY);ctx.closePath();
  ctx.fillStyle='rgba(255,229,160,0.98)';ctx.fill();
  ctx.strokeStyle='rgba(8,27,42,0.6)';ctx.lineWidth=1.1;ctx.stroke();
  ctx.restore();
}
function drawTutorial(t){
  if(!tutorial.active)return;
  if(tutorial.step<=1){
    const o=nearIsl || tutorialTargetIsland();
    const sp=o && playerDockPoint(o);
    if(!sp)return;
    const x=Math.round(sp.x-cam.x),y=Math.round(sp.y-cam.y);
    const bx=boat.x-cam.x,by=boat.y-cam.y;
    drawTutorialGuideLine(bx,by,x,y,t);
    ctx.strokeStyle='rgba(255,217,122,'+(0.55+0.35*Math.sin(t*4)).toFixed(2)+')';ctx.setLineDash([4,3]);
    ctx.beginPath();ctx.arc(x,y,15+Math.sin(t*3)*2,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    // 靠岸后避开船体、血条与船长名字，只挪文字，圈心仍是实际泊位。
    const beside=Math.abs(x-bx)<36 && y>by-24 && y<by+56;
    worldLabel('目标岛',beside?x+(x<bx?-34:34):x,beside?y+3:y-20,'#ffe5a0',8);
  }
  if(tutorial.step===6&&tutorialBuoy){
    const x=Math.round(tutorialBuoy.x-cam.x),y=Math.round(tutorialBuoy.y-cam.y);
    if(x>=0&&x<=viewW()&&y>=0&&y<=viewH()){
      ctx.strokeStyle='#ffe5a0';ctx.beginPath();ctx.arc(x,y,10+Math.sin(t*4)*2,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#6a4a2a';ctx.fillRect(x-3,y-3,7,7);ctx.fillStyle='#d8b45a';ctx.fillRect(x-3,y-3,7,1);
      ctx.fillStyle='#b52e2e';ctx.fillRect(x,y-12,6,3);worldLabel('教练靶',x,y-16,'#ffe5a0',7);
    }else{
      const ax=Math.max(12,Math.min(viewW()-12,x)),ay=Math.max(12,Math.min(viewH()-12,y));
      worldLabel('➤ 教练靶',ax,ay,'#ffe5a0',8);
    }
  }
}
$('tutorialSkip').onclick=()=>finishTutorial(true);

// 目标和已提示过的岛随航程保存。手动路线只作绘制，不给船输入方向。
function nextIslandTarget(){
  return islands[state.nextIslandGuide.target] || null;
}
function safeGuideIsland(o){
  return !!o && !o.antarctica && !o.pirateBase && !o.guardian && !o.boss && !o.fort;
}
function rememberGuideIsland(o){
  const g=state.nextIslandGuide,i=islands.indexOf(o);
  if(i>=0 && safeGuideIsland(o) && !g.seen.includes(i))g.seen.push(i);
}
// 资源生成也调用此函数，不传排除表时不读取玩家的航程。
function nearestExplorableIsland(from,exclude=[]){
  const others=islands.filter((o,i)=>o!==from && safeGuideIsland(o) && !exclude.includes(i));
  const dist=o=>Math.hypot(o.x-from.x,o.y-from.y);
  others.sort((a,b)=>dist(a)-dist(b));
  return others[0];
}
function chooseGuideIsland(here){
  const g=state.nextIslandGuide;
  const next=nearestExplorableIsland(here,g.seen);
  if(next)return next;
  // 走完全轮才清空，首段避开刚驶来的岛和手动改道前最后指过的岛。
  const last=g.seen.findLast(i=>islands[i]!==here);
  const first=nearestExplorableIsland(here,[g.from,last]) || nearestExplorableIsland(here,[last]);
  if(first){
    g.seen=[];
    rememberGuideIsland(here);
  }
  return first;
}
const nextIslandPanel=document.createElement('aside');
nextIslandPanel.id='nextIslandPanel';
nextIslandPanel.innerHTML='<strong id="nextIslandLabel" style="color:var(--ui-gold)"></strong>'+
  '<div class="btnRow" style="margin-top:3px;gap:4px"><button id="nextIslandGo">一键导航</button>'+
  '<button id="nextIslandManual">手动前往</button><button id="nextIslandClose">关闭引导</button></div>';
$('stage').append(nextIslandPanel);
$('nextIslandGo').onclick=()=>{
  const o=nextIslandTarget();
  if(o)setAutoNavDestination(o.x,o.y,0,o,true);
};
$('nextIslandManual').onclick=()=>{
  cancelAutoNav(true);
  if(state.docked&&!rally.active){
    if($('dockPanel').style.display==='block')toggleDockPanel();
    banner(mobileMode?'点「起航」后，用摇杆沿虚线航行':'按 E 起航，用方向键沿虚线航行');
  }else banner(mobileMode?'用摇杆沿虚线航行':'用方向键沿虚线航行');
};
$('nextIslandClose').onclick=()=>{
  state.nextIslandGuide.target=null;
  nextIslandPanel.hidden=true;
  save();
};
function updateNextIslandGuide(){
  const g=state.nextIslandGuide,here=state.docked;
  if(here)rememberGuideIsland(here);
  if(here && here===nextIslandTarget()){
    g.target=null;
    save();
  }
  if(!here && g.target===null){if(!nextIslandPanel.hidden)nextIslandPanel.hidden=true;return}
  // 已领到的航程先走完。途中解锁的教程不能在接舷结束后抢走面板。
  const ready=canUseMap()&&!tutorial.active&&!tutorialFadeT&&
    (g.target!==null||(!labGuidePending()&&!garrisonGuidePending()));
  if(ready && here && !here.antarctica && !rally.active && g.target===null && g.from!==islands.indexOf(here) &&
    ['wood','stone','fiber','food','water'].every(k=>(here.res[k]??0)===0)){
    const o=chooseGuideIsland(here);
    if(o){
      g.from=islands.indexOf(here);
      g.target=islands.indexOf(o);
      rememberGuideIsland(o);
      o.known=true;
      save();
    }
  }
  const target=nextIslandTarget();
  const hidden=!ready||!target||guideTurn()!=='next';
  if(nextIslandPanel.hidden!==hidden)nextIslandPanel.hidden=hidden;
  if(nextIslandPanel.hidden)return;
  const dx=target.x-boat.x,dy=target.y-boat.y;
  const direction=['东','东南','南','西南','西','西北','北','东北'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
  const label='下一岛 · '+target.name+' · '+direction+' '+Math.round(Math.hypot(dx,dy));
  if($('nextIslandLabel').textContent!==label)$('nextIslandLabel').textContent=label;
  const navigating=autoNav?.islIdx===g.target;
  if($('nextIslandGo').disabled!==navigating)$('nextIslandGo').disabled=navigating;
}
let nextIslandRoute=null;
function drawNextIslandRoute(){
  const goal=nextIslandTarget();
  if(!goal||autoNav||observation||boarding||over||tutorial.active)return;
  // 缓存手动航路，转向驶离原位置后再寻路。海岸、船体和敌人在其上层绘制。
  if(nextIslandRoute?.goal!==goal || Math.hypot(boat.x-nextIslandRoute.x,boat.y-nextIslandRoute.y)>36){
    const end=resolveAutoNavTarget(goal.x,goal.y,0,goal);
    nextIslandRoute={goal,x:boat.x,y:boat.y,points:computeNavWaypoints(boat.x,boat.y,end.x,end.y)};
  }
  ctx.save();
  ctx.setLineDash([6,4]);
  ctx.beginPath();
  ctx.moveTo(boat.x-cam.x,boat.y-cam.y);
  for(const p of nextIslandRoute.points)ctx.lineTo(p.x-cam.x,p.y-cam.y);
  ctx.lineWidth=3;ctx.strokeStyle='#071626';ctx.stroke();
  ctx.lineWidth=1.5;ctx.strokeStyle='#ffe5a0';ctx.stroke();
  ctx.restore();
}


// 教程、场景讲解和一次性通知共用显示位置。长任务仍按原条件推进，
// 只在实际展示时标记一次性提示，面板和战斗不消耗等待时间。
let sectionGuide=null;
const sectionHints={
  tech:['蓝图 · T','新科技已揭示。按 T 或点「功能栏 → 蓝图」，查看研究条件和所需材料。'],
  gear:['装备 · G','获得了装备。按 G 或点「功能栏 → 装备」，选择船员或船只，为其配装。'],
  medkit:['💊 药包 · 1','按 1 或点「功能栏 → 药包」，消耗 1 个，立即治疗全员。洞穴中只治疗存活的队员。'],
  keg:['💣 炸药 · 2','按 2 或点「功能栏 → 炸药」，消耗 1 个，对船附近的敌人各造成 3 点伤害。'],
  fixkit:['🔧 修理包 · 3','船体漏水时按 3 或点「功能栏 → 堵漏」。优先消耗 1 个修理包，没有修理包时才用木材。']
};
function sectionUnlocked(kind){
  if(kind==='tech')return Object.keys(TECHS).some(technologyVisible);
  return state.gear.length>0 || state.shipGear.length>0 ||
    Object.values(state.equip).some(slots=>slots&&Object.values(slots).some(Boolean)) ||
    Object.values(state.shipEquip).some(Boolean);
}
function restoreSectionGuides(data){
  sectionGuide=null;
  $('sectionGuidePanel').hidden=true;
  const kinds=Object.keys(sectionHints);
  const seen=kinds.filter(k=>data ? Array.isArray(data.seen)&&data.seen.includes(k) :
    !(k in state.items) && sectionUnlocked(k));
  const pending=Array.isArray(data?.pending)?[...new Set(data.pending.filter(k=>kinds.includes(k)&&!seen.includes(k)))]:[];
  state.sectionGuides={seen,pending};
  $('help').hidden=!tutorial.active;
}
function queueSectionGuide(kind){
  const {seen,pending}=state.sectionGuides;
  if(!seen.includes(kind)&&!pending.includes(kind))pending.push(kind);
}
function markSectionSeen(kind){
  const q=state.sectionGuides;
  if(q.seen.includes(kind))return;
  q.seen.push(kind);
  q.pending=q.pending.filter(k=>k!==kind);
  save();
}
function dismissSectionGuide(){
  sectionGuide=null;
  $('sectionGuidePanel').hidden=true;
}
$('sectionGuideClose').onclick=dismissSectionGuide;
$('caveGuideClose').onclick=()=>{
  $('caveGuidePanel').hidden=true;
  state.caveGuideSeen=true;
  save();
};
function showCaveGuide(){
  const panel=$('caveGuidePanel'),o=state.docked;
  const heading='本岛 · '+[o.cave && '火把',o.guardian && '刀盾'].filter(Boolean).join('与');
  if($('caveGuideHeading').textContent!==heading)$('caveGuideHeading').textContent=heading;
  panel.hidden=false;
  // 镜头平移或缩放后也要留出洞口、星级和船身的位置。
  const stage=$('game').getBoundingClientRect();
  const x=stage.left+(boat.x-cam.x)*stage.width/viewW(),y=stage.top+(boat.y-cam.y)*stage.height/viewH();
  const icons=Array.from($('caveActionsLayer').children).filter(b=>!b.hidden).map(b=>b.getBoundingClientRect());
  const dock=$('dockPanel').getBoundingClientRect();
  if(icons.every(i=>i.right<=dock.right && i.top>=dock.top && i.bottom<=dock.bottom)){
    panel.hidden=true;
    return;
  }
  const intersects=r=>icons.some(i=>i.right>r.left && i.left<r.right && i.bottom>r.top && i.top-14<r.bottom) ||
    (x>r.left-40 && x<r.right+40 && y>r.top-40 && y<r.bottom+40);
  if(intersects(panel.getBoundingClientRect())){
    panel.classList.toggle('lower');
    if(intersects(panel.getBoundingClientRect()))panel.hidden=true;
  }
}
function guideBlocked(){
  return !story.seen || over || boarding || caveRun || observation || buildingMove || captainNameModalOpen ||
    ev.active || pirates.some(p=>!p.retreat) || monster?.state==='active' || bossFight() ||
    crew.some(c=>c.st==='fight') || document.querySelector('dialog[open]');
}
function guideTurn(){
  if(guideBlocked() || gearOpen || intelOpen || loreOpen)return null;
  const dockOpen=$('dockPanel').style.display==='block';
  // 功能栏和相关的操作页只需要描边，不在面板上叠放讲解。
  if(tutorial.active){
    if(techOpen || (upOpen && tutorial.step!==5) || (dockOpen && dockSection!=='island'))return null;
    return 'tutorial';
  }
  if(upOpen)return null;
  if(techOpen)return labGuidePending() && state.labGuide.step===1 && !garrisonGuidePending() && !nextIslandTarget()?'lab':null;
  if(tutorialFadeT>0)return null;
  const menu=guideMenuOpen();
  if(nextIslandTarget())return menu?null:'next';
  // 已经显示的分步讲解先讲完。停靠页只保留与当前岛操作相关的引导。
  if(garrisonGuidePending() && $('garrisonGuidePanel').style.display==='block')return 'garrison';
  const lab=labGuidePending() && (!dockOpen || dockSection==='island');
  if(lab && $('labGuidePanel').style.display==='block')return 'lab';
  if(!menu && !dockOpen && !garrisonView){
    if(showingTitle)return 'title';
    if(sectionGuide || state.sectionGuides.pending.length)return 'section';
    if(state.announcements.pending.length)return 'title';
  }
  if(garrisonGuidePending())return 'garrison';
  if(lab)return 'lab';
  if(!state.caveGuideSeen && state.docked && !state.docked.antarctica && state.docked===caveActionIsland && !rally.active &&
     !menu && !garrisonView && !eventScene && !$('banner').offsetWidth && !(mobileMode && dockOpen) &&
     $('caveActionsLayer').querySelector('button:not([hidden])'))return 'cave';
  return null;
}
function scheduleGuides(dt){
  const q=state.sectionGuides;
  // 等候期间用完或丢弃的道具不弹提示，下次实际入库仍可引导。
  if(!boarding && !caveRun && q.pending.length){
    for(let i=q.pending.length-1;i>=0;i--)if(state.items[q.pending[i]]===0)q.pending.splice(i,1);
  }
  if(!boarding && !caveRun)for(const kind of ['tech','gear']){
    if(!q.seen.includes(kind)&&!q.pending.includes(kind)&&sectionUnlocked(kind))queueSectionGuide(kind);
    if(kind==='gear'?gearOpen:techOpen){
      if(q.pending.includes(kind))markSectionSeen(kind);
      if(sectionGuide?.kind===kind)dismissSectionGuide();
    }
  }
  const turn=guideTurn();
  // 配装、洞穴、队伍选择会提前返回主循环，因此在这些分支之前收起旧内容。
  if(guideFocus && guideFocus.owner!==turn)clearGuideFocus();
  if(turn!=='tutorial')$('tutorialPanel').style.display='none';
  if(turn!=='garrison' && $('garrisonGuidePanel').style.display==='block')hideGarrisonGuide();
  if(turn!=='lab')$('labGuidePanel').style.display='none';
  if(turn!=='next')nextIslandPanel.hidden=true;
  if(turn==='cave')showCaveGuide();
  else $('caveGuidePanel').hidden=true;
  $('help').hidden=turn!=='tutorial'||mobileMode||mobileModalOpen()||guideMenuOpen();
  if(turn==='title')updateCenterTitle(dt);
  else titleLayer.hidden=true;
  const panel=$('sectionGuidePanel');
  panel.hidden=turn!=='section';
  if(panel.hidden)return;
  if(!sectionGuide){
    const kind=q.pending[0];
    sectionGuide={kind,left:9};
    const [heading,description]=sectionHints[kind];
    $('sectionGuideHeading').textContent=heading;
    $('sectionGuideText').textContent=description;
    markSectionSeen(kind);
  }
  sectionGuide.left-=dt;
  if(sectionGuide.left<=0)dismissSectionGuide();
}
