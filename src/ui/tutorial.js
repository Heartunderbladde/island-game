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

const TUTORIAL_TEXT = [
  '用 WASD / 方向键把船开到最近的小岛；按住鼠标右键或中键拖动可临时平移屏幕，松手后缓回船位',
  '按 E 停靠小岛，船员会自动下船采集',
  '点岛屿资源行的「木材」设为优先，船舱存够 38 木材',
  '改点「石料」设为优先，船舱存够 31 石料',
  '在建造区建一间居民房屋，提高人口上限',
  '按 U 打开升级面板，安装船炮（20木+25石）',
  '按 E 起航，瞄准教练浮标，按空格或左键开炮'
];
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
  const focus=(key,el,scroll=true)=>{
    if(!el)return;
    const target=el.closest('.card')||el;target.classList.add('tutorialFocus');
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
    if(tutorial.step===4)focus('house',$('dockPanel').querySelector('[data-b="house"]'));
    else{
      const k=tutorial.step===2?'wood':'stone';
      focus('gather-'+k,$('dockPanel').querySelector('.row.pick[data-k="'+k+'"]'));
    }
  }else if(tutorial.step===5){
    if(upOpen)focus('cannon',$('upPanel').querySelector('[data-upitem="cannon"]'));
    else if(mobileMode){
      if($('mMenuPanel').classList.contains('open'))focus('menuup',$('mMenuPanel').querySelector('[data-mmenu="up"]'),false);
      else focus('mmenu',$('mMenuBtn'),false);
    }
  }
}
function updateTutorialUI(){
  const panel=$('tutorialPanel');
  const dockHint=mobileMode && tutorial.active && state.docked && $('dockPanel').style.display==='block' &&
    !upOpen && !gearOpen && !loreOpen && !techOpen && !intelOpen;
  document.body.classList.toggle('dock-tutorial',!!dockHint);
  if(upOpen || gearOpen || loreOpen || techOpen || intelOpen){ panel.style.display='none'; return; }
  if(!tutorial.active && tutorialFadeT <= 0){ panel.style.display='none'; return; }
  const house=tutorialHasHouse(),dockClosed=!!state.docked&&$('dockPanel').style.display!=='block';
  const sig=tutorial.step+'|'+tutorial.active+'|'+tutorial.panTried+'|'+state.res.stone+'|'+state.res.wood+'|'+state.res.fiber+'|'+house+'|'+!!state.docked+'|'+dockClosed+'|'+mobileMode+'|'+tutorialFadeT.toFixed(1);
  panel.style.display='block';panel.classList.toggle('done',!tutorial.active);
  if(sig===tutorialUiSig)return;tutorialUiSig=sig;
  $('tutorialStep').textContent=(tutorial.step+1)+'/7';
  const mobileTips=[
    '用左下摇杆把船开到最近的小岛（电脑上可按住右键或中键拖动平移屏幕）',
    '靠近沙滩后，点右下角冒出的「停靠」',
    '点岛屿资源行的「木材」设为优先，船舱存够 38 木材',
    '改点「石料」设为优先，船舱存够 31 石料',
    '在建造区建一间居民房屋，提高人口上限',
    '关掉岛屿面板，点「☰ 菜单」→「升级」安装船炮',
    state.docked?'关闭岛屿面板，点右下「起航」':'点海面的教练浮标开炮'
  ];
  let text=mobileMode?mobileTips[tutorial.step]:TUTORIAL_TEXT[tutorial.step];
  if((tutorial.step>=2&&tutorial.step<=4)&&dockClosed)text=mobileMode?'点右下「岛屿」重开面板，再继续教程':'按 Tab 或点「岛屿」重开面板，再继续教程';
  else if(tutorial.step>=2&&tutorial.step<=4&&!state.docked)text=mobileMode?'靠近沙滩后点「停靠」，继续采集和建造':'按 E 停靠小岛，继续采集和建造';
  $('tutorialText').textContent=text;
  $('tutorialProgress').textContent=tutorial.step===0?(mobileMode?'双指缩放地图 · 右键/中键拖拽为电脑端操作':(tutorial.panTried?'✓ 已体验右键/中键拖拽平移（松手后缓回船位）':'可按住右键或中键试拖屏幕 · 开船靠近小岛继续')):
    tutorial.step===2?'木材 '+state.res.wood+'/38':
    tutorial.step===3?'石料 '+state.res.stone+'/31':
    tutorial.step===4?'居民房屋 '+(house?1:0)+'/1 · 木 '+state.res.wood+'/18 · 石 '+state.res.stone+'/6 · 纤维 '+state.res.fiber+'/8':
    tutorial.step===5?'船炮 '+(state.up.cannon>=1?1:0)+'/1 · 20木 + 25石':
    tutorial.step===6?(state.docked?'等待起航':'教练靶命中 0/1'):'';
}
function updateTutorial(dt){
  if(tutorialFadeT>0)tutorialFadeT=Math.max(0,tutorialFadeT-dt);
  if(tutorial.active){
    if(tutorial.step===0&&nearIsl)setTutorialStep(1);
    if(tutorial.step===1&&state.docked)setTutorialStep(2);
    if(tutorial.step===2&&(state.res.wood>=38||tutorialHasHouse()))setTutorialStep(3);
    if(tutorial.step===3&&(state.res.stone>=31||tutorialHasHouse()))setTutorialStep(4);
    if(tutorial.step===4&&tutorialHasHouse())setTutorialStep(5);
    if(tutorial.step===5&&state.up.cannon>=1)setTutorialStep(6);
    if(tutorial.step===6&&!state.docked)spawnTutorialBuoy();
    pirateT=Math.max(pirateT,60);monsterT=Math.max(monsterT,60);ev.nextT=Math.max(ev.nextT,15);
  }
  updateTutorialUI();applyTutorialFocus();
}
function drawTutorial(t){
  if(!tutorial.active)return;
  if(tutorial.step<=1){
    let o=islands[0],bd=Infinity;for(const q of islands){const d=Math.hypot(q.x-boat.x,q.y-boat.y);if(d<bd){bd=d;o=q}}
    const sp=islandShorePoint(o,boat.x,boat.y,10),x=Math.round(sp.x-cam.x),y=Math.round(sp.y-cam.y);
    ctx.strokeStyle='rgba(255,217,122,'+(0.55+0.35*Math.sin(t*4)).toFixed(2)+')';ctx.setLineDash([4,3]);
    ctx.beginPath();ctx.arc(x,y,15+Math.sin(t*3)*2,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    worldLabel('目标岛',x,y-20,'#ffe5a0',8);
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

