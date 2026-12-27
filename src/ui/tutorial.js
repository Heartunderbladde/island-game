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
    ? ($('dockPanel').style.display==='block'?'关闭岛屿面板，':'')+'点「菜单 → 升级」，'
    : '按 U 打开升级面板，';
  if(canAfford(cost)) return '船炮材料已齐，'+open+'点「安装」。';
  if(goal==='cannon') return goalBlockHint(cost) || '船员正在自动采集材料。'+(inPanel?'集齐后点「安装」。':'集齐后再打开升级面板。');
  return open+'点船炮旁的「◎ 目标」，船员会自动采齐缺少的材料。';
}
function tutorialCost(cost){
  return Object.keys(cost).map(k=>RES_CN[k]+' '+state.res[k]+'/'+cost[k]).join(' · ');
}
let tutorialFocusKey = '';
function tutorialHasHouse(){
  return islands.some(o=>o.buildings.some(b=>b.type==='house'&&!b.ruined));
}
function clearTutorialTarget(){ tutorialBuoy = null; tutorial.target = null; }
function setTutorialStep(n){
  n = Math.max(tutorial.step,Math.min(6,n));
  if(n === tutorial.step) return;
  tutorial.step = n; tutorialUiSig = ''; tutorialFocusKey = ''; save();
}
function finishTutorial(skipped){
  if(!tutorial.active) return;
  tutorial.active = false; tutorial.done = true; tutorial.skipped = !!skipped;
  clearTutorialTarget(); tutorialFadeT = skipped ? 0 : 1.2; tutorialUiSig = ''; tutorialFocusKey = '';
  save(); updateHUD();
  toast(skipped ? '已跳过新手教程 · 继续自由航行' : '教程完成 · 下一步：研究方舟蓝图，升级营地并探索更远海域');
  if(!state.captainNamePrompted) openCaptainNameModal(false);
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
  finishTutorial(false); return true;
}
function applyTutorialFocus(){
  document.querySelectorAll('.tutorialFocus').forEach(el=>el.classList.remove('tutorialFocus'));
  if(!tutorial.active){tutorialFocusKey='';return}
  const focus=(key,el,scroll=true,button=false)=>{
    if(!el)return;
    const target=el.closest('.card')||el;
    (button ? el : target).classList.add('tutorialFocus');
    if(!scroll) tutorialFocusKey=key;
    if(scroll&&tutorialFocusKey!==key){
      tutorialFocusKey=key;
      const scroller=target.closest('.panel');
      if(scroller){
        const r=target.getBoundingClientRect(),p=scroller.getBoundingClientRect();
        scroller.scrollTop=Math.max(0,scroller.scrollTop+r.top-p.top-(scroller.clientHeight-r.height)/2);
      }
    }
  };
  if((tutorial.step>=2&&tutorial.step<=4)&&state.docked){
    if($('dockPanel').style.display!=='block'){focus('panel',mobileMode?$('mIsland'):$('btnIsland'),false);return}
    if(tutorial.step===2){
      const ready=canAfford(BUILDINGS.house.cost);
      const selector=ready?'[data-b="house"]':'.goalBtn[data-g="build:house"]';
      focus('house', $('dockPanel').querySelector(selector),true,ready || goal!=='build:house');
    }
    else{
      const k=tutorialGatherKey();
      focus('gather-'+k,$('dockPanel').querySelector('.row.pick[data-k="'+k+'"]'));
    }
  }else if(tutorial.step===5){
    if(upOpen){
      const ready=canAfford(upCost('cannon'));
      const selector=ready?'[data-k="cannon"]':'[data-g="cannon"]';
      focus(ready?'install':'cannon',$('upPanel').querySelector(selector),true,ready || goal!=='cannon');
    }else if(goal==='cannon' && !canAfford(upCost('cannon'))){
      tutorialFocusKey='';
    }else if(mobileMode){
      if($('dockPanel').style.display==='block')focus('close-dock',$('dockClose'),false);
      else if($('mMenuPanel').classList.contains('open'))focus('menuup',$('mMenuPanel').querySelector('[data-mmenu="up"]'),false);
      else focus('mmenu',$('mMenuBtn'),false);
    }else focus('open-up',$('btnUp'),false);
  }
}
function updateTutorialUI(){
  const panel=$('tutorialPanel');
  const dockHint=mobileMode && (tutorial.active || !nextIslandPanel.hidden) && state.docked && $('dockPanel').style.display==='block' &&
    !upOpen && !gearOpen && !loreOpen && !techOpen && !intelOpen;
  document.body.classList.toggle('dock-tutorial',!!dockHint);
  if(upOpen || gearOpen || loreOpen || techOpen || intelOpen){ panel.style.display='none'; return; }
  if(!tutorial.active && tutorialFadeT <= 0){ panel.style.display='none'; return; }
  const k=tutorialGatherKey(),dockClosed=!!state.docked&&$('dockPanel').style.display!=='block';
  const sig=[tutorial.step,tutorial.active,tutorial.panTried,state.res.stone,state.res.wood,state.res.fiber,
    !!state.docked,dockClosed,mobileMode,tutorialFadeT.toFixed(1),tutorial.gathered[k],prio.wood,prio.stone,
    goal,prio.fiber,state.docked?.res.wood>0,state.docked?.res.stone>0,state.docked?.res.fiber>0].join('|');
  panel.style.display='block';panel.classList.toggle('done',!tutorial.active);
  if(sig===tutorialUiSig)return;tutorialUiSig=sig;
  $('tutorialStep').textContent=(tutorial.step+1)+'/7';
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
  }else{
    text=mobileMode?(state.docked?(dockClosed?'':'关闭岛屿面板，')+'点右下「起航」':'点海面的教练浮标开炮'):
      (state.docked?'按 E 起航，准备试射船炮':'瞄准教练浮标，按空格或左键开炮');
    progress=state.docked?'等待起航':'教练靶命中 0/1';
  }
  if((tutorial.step>=2&&tutorial.step<=4)&&dockClosed)text=mobileMode?'点右下「岛屿」重开面板，再继续教程':'按 Tab 或点「岛屿」重开面板，再继续教程';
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
    pirateT=Math.max(pirateT,60);monsterT=Math.max(monsterT,60);ev.nextT=Math.max(ev.nextT,15);
  }
  updateTutorialUI();applyTutorialFocus();
}
// 驻守进度随航程保存，人物、岗位引用和镜头只在当前画面有效。
let garrisonView=null, garrisonHintButton=null, garrisonHintKey='';
function garrisonGuidePending(){
  // 已经开始的教程先讲完，避免读档或直接进入研究所时被尚未显示的驻守提示抢占。
  if(state.labGuide.active && !state.garrisonGuide.started)return false;
  return !state.garrisonGuide.done && crewCount()>=BUILDINGS.ranch.unlock &&
    (tutorial.done || tutorial.skipped) && !tutorial.active;
}
function canShowGarrisonGuide(){
  return !nextIslandTarget() && garrisonGuidePending() && story.seen && !tutorialFadeT && !captainNameModalOpen &&
    !over && !boarding && !caveRun && !observation && !$('partyDialog').open &&
    !$('garrisonPanel').open && !gearOpen && !intelOpen && !loreOpen && !upOpen && !techOpen;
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
  restoreGarrisonCamera();
  garrisonView=null;
  garrisonHintButton?.classList.remove('garrisonFocus');
  garrisonHintButton=null;
  garrisonHintKey='';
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
  const key=button?.id || button?.dataset.b || '';
  if(button!==garrisonHintButton){
    garrisonHintButton?.classList.remove('garrisonFocus');
    garrisonHintButton=button;
    button?.classList.add('garrisonFocus');
  }
  if(button && key!==garrisonHintKey && button.closest('#dockPanel')){
    const panel=$('dockPanel');
    panel.scrollTop+=button.getBoundingClientRect().top-panel.getBoundingClientRect().top-panel.clientHeight*.35;
  }
  garrisonHintKey=key;
}
function updateGarrisonGuide(dt){
  if(!canShowGarrisonGuide())return;
  const o=state.docked, guide=state.garrisonGuide;
  guide.started=true;
  const jobs=o?.buildings.filter(isProductionPost) || [];
  const slots=Math.min(2,jobs.length);
  const workers=(o?.garrisonCrew || []).filter(w=>atProductionPost(w) && jobs.includes(w.post));
  const building=o?.buildings.some(b=>b.construction && BUILDINGS[b.type].interval);
  const full=slots>0 && (slots===2 || !building) && new Set(workers.map(w=>w.post)).size>=slots;
  const patrolling=w=>w.patrol && w.st==='work' && w.hp>0 && !w.repair && !w.post;
  if(garrisonView){
    const v=garrisonView;
    if(!full || v.island!==o || !o.garrisonCrew.includes(v.person) ||
       (v.post ? !workers.includes(v.person) || v.person.post!==v.post : !patrolling(v.person))){
      hideGarrisonGuide();
    }else if((v.left-=dt)<=0){
      if(!v.post)return finishGarrisonGuide(false);
      guide.productionSeen=true;
      hideGarrisonGuide();
      save();
      return showGarrisonHint(3,'生产岗位满后，多余人手会自动巡逻守卫。');
    }else return;
  }
  if(!o || o.pirateBase)return showGarrisonHint(1,'停靠可建造的岛屿，开设捕鱼场和蒸馏厂。');
  const panel=$('dockPanel'), open=panel.style.display==='block';
  const islandButton=$(mobileMode?'mIsland':'btnIsland');
  if(slots<2 && building)return showGarrisonHint(1,'正在建造。完工后，每座生产建筑需要 1 人驻守。');
  if(!slots){
    const target=panel.querySelector('[data-b="ranch"]:enabled,[data-b="distillery"]:enabled') ||
      panel.querySelector('[data-b="ranch"],[data-b="distillery"]');
    return showGarrisonHint(1,'在「岛屿」建捕鱼场和蒸馏厂，先建一座也可以。',open?target:islandButton);
  }
  const patrol=o.garrisonCrew.find(w=>patrolling(w) && w.patrolPoint);
  if(full && (!guide.productionSeen || patrol)){
    const person=guide.productionSeen ? patrol : workers[0];
    garrisonView={island:o,person,post:person.post,left:3};
    return guide.productionSeen ? showGarrisonHint(3,'船员正在巡逻守卫') :
      showGarrisonHint(2,'船员们正在生产 · '+BUILDINGS[person.post.type].name);
  }
  const button=open?$('btnGarr'):islandButton;
  if(!full){
    const need=o.garrisonCrew.filter(w=>!w.patrol).length<slots;
    return showGarrisonHint(2,'生产到岗 '+workers.length+'/'+slots+'。'+(need?
      '在「岛屿」点「留1人驻守」，每座建筑需要 1 人。':'等待船员抵达生产岗位。'),need?button:null);
  }
  const extra=o.garrisonCrew.some(w=>w.patrol);
  showGarrisonHint(3,extra?'多余人手会自动巡逻守卫，等待守卫出发。':
    '在「岛屿」点「留1人驻守」。生产岗位满后，多余人手会自动巡逻守卫。',extra?null:button);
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
function nearestExplorableIsland(from){
  const others=islands.filter(o=>o!==from);
  const dist=o=>Math.hypot(o.x-from.x,o.y-from.y);
  others.sort((a,b)=>dist(a)-dist(b));
  return others.find(o=>!o.pirateBase&&!o.guardian&&!o.boss&&!o.fort)||others[0];
}
const nextIslandPanel=document.createElement('aside');
nextIslandPanel.id='nextIslandPanel';
nextIslandPanel.className='panel';
nextIslandPanel.hidden=true;
nextIslandPanel.style.cssText='position:fixed;z-index:45;padding:6px 9px;max-width:68vw;font-size:14px;pointer-events:auto';
nextIslandPanel.innerHTML='<strong id="nextIslandLabel" style="color:var(--ui-gold)"></strong>'+
  '<div class="btnRow" style="margin-top:3px;gap:4px"><button id="nextIslandGo">一键导航</button>'+
  '<button id="nextIslandManual">手动前往</button><button id="nextIslandClose">关闭引导</button></div>';
document.body.append(nextIslandPanel);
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
  if(here && here===nextIslandTarget()){
    g.target=null;
    save();
  }
  if(!here && g.target===null){if(!nextIslandPanel.hidden)nextIslandPanel.hidden=true;return}
  // 已领到的航程先走完。途中解锁的教程不能在接舷结束后抢走面板。
  const ready=canUseMap()&&!tutorial.active&&!tutorialFadeT&&
    (g.target!==null||(!state.labGuide.active&&!garrisonGuidePending()));
  if(ready && here && !rally.active && g.target===null && !g.seen.includes(islands.indexOf(here)) &&
    ['wood','stone','fiber','food','water'].every(k=>(here.res[k]??0)===0)){
    const o=nearestExplorableIsland(here);
    if(o){
      g.seen.push(islands.indexOf(here));
      g.target=islands.indexOf(o);
      o.known=true;
      save();
    }
  }
  const target=nextIslandTarget();
  const hidden=!ready||!target||upOpen||gearOpen||loreOpen||techOpen||intelOpen||!!buildingMove;
  if(nextIslandPanel.hidden!==hidden)nextIslandPanel.hidden=hidden;
  if(nextIslandPanel.hidden)return;
  const dx=target.x-boat.x,dy=target.y-boat.y;
  const direction=['东','东南','南','西南','西','西北','北','东北'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
  const label='下一岛 · '+target.name+' · '+direction+' '+Math.round(Math.hypot(dx,dy));
  const style=nextIslandPanel.style;
  style.left=mobileMode?'2vw':'auto';
  style.right=mobileMode?'auto':'20%';
  style.top=mobileMode?'calc(98px + env(safe-area-inset-top))':'8px';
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

