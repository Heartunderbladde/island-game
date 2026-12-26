// 同一图框内逐像素画侧影，只在首次看到该等级时栅格化。
const upgradeCovers=new Map();
function upgradeArt(k,l){
  const key=k+':'+l;
  if(!upgradeCovers.has(key)){
    const canvas=document.createElement('canvas');
    canvas.width=32;canvas.height=28;
    const g=canvas.getContext('2d');
    const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const ink='#081423',oak='#934d2f',wood='#dd8a45',sand='#ffe4a4',gold='#efb540',
      steel='#4a6980',silver='#b1d2df',light='#effaff',red='#e3543a';
    const trim=[wood,silver,gold,'#52dfcf'][Math.floor(Math.max(0,l-1)*4/MAX_UP[k])];
    if(k==='hull'){
      const left=l<3?6:3;
      r(left,10,10,6,oak);r(left,10,10,1,sand);r(left+2,12,4,2,'#89c9d9');
      r(10,5,3,5,steel);r(9,4,5,2,red);
      if(l>=3){r(3,7,5,3,wood);r(2,6,7,1,trim)}
      if(l>=6){r(18,8,2,6,gold);r(20,8,6,2,red);r(20,10,4,1,sand)}
      for(let i=0;i<9;i++){
        const x=left-2+Math.floor(i/2),w=30-x-i;
        r(x,14+i,w,1,i===0?sand:i===1||i===6?trim:i>=7?ink:l>=4?steel:oak);
      }
      for(let x=left+1;x<=22;x+=4){r(x,17,3,2,ink);r(x,17,2,1,gold)}
      if(l>=2)r(left-1,16,2,4,trim);
      if(l>=5)r(25,14,3,2,gold);
      if(l>=7)r(13,8,4,2,l===8?gold:silver);
      r(3,23,20,1,'#4696ae');r(8,24,10,1,'#87d8df');r(25,22,4,1,silver);
    }else if(k==='sail'){
      const cloth=['',sand,light,'#fff4d8',light,'#50b9be',sand,'#456eb1',light][l];
      r(14,1,3,26,oak);r(15,1,1,25,wood);
      r(16,1,8,2,red);r(16,3,5,1,gold);
      const tiers=l<4?1:l<6?2:3;
      for(let i=0;i<tiers;i++){
        const y=6+Math.floor(18*i/tiers),h=18/tiers-1,w=10-2*(tiers-i-1);
        r(14-w,y,w*2+3,1,wood);
        for(let j=1;j<h;j++){
          const x=15-w+Math.round(3*Math.sin(Math.PI*j/h));
          r(x,y+j,2*w,1,l>=3&&j===h-1?(l<=4?'#428fb7':trim):cloth);
          r(x,y+j,2,1,l<3?'#bc946a':'#84b5c7');r(x+2,y+j,1,1,light);
        }
      }
      if(l===2)r(11,15,4,4,wood);
      if(l>=7){r(17,13,1,3,gold);r(16,14,3,1,gold)}
    }else if(k==='tools'){
      for(let i=0;i<19;i++){
        r(5+i,5+i,4,3,oak);r(6+i,5+i,2,2,wood);
        r(23-i,5+i,4,3,oak);r(23-i,5+i,2,2,sand);
      }
      for(let i=0;i<12;i++){
        const y=9-Math.round(Math.sin(Math.PI*i/16)*6);
        r(2+i,y,2,3,steel);r(2+i,y,2,1,light);
        r(18+i,2+Math.floor(i*.65),2,6,steel);r(18+i,3+Math.floor(i*.65),2,3,silver);
      }
      r(7,4,5,4,trim);r(20,5,4,4,trim);r(7,4,5,1,sand);
    }else{
      r(5,15,20,5,oak);r(4,15,20,2,wood);
      for(let i=0;i<20;i++){
        const y=10-Math.floor(i/4);
        r(6+i,y,1,7,ink);r(6+i,y,1,5,l?steel:'#405269');r(6+i,y+1,1,1,l?light:silver);
      }
      r(23,5,5,9,l?trim:steel);r(26,6,2,7,ink);r(9,9,2,6,trim);
      for(const x of [9,21]){
        r(x-4,18,8,6,ink);r(x-3,17,6,8,oak);r(x-3,18,6,5,wood);
        r(x-2,19,4,4,ink);r(x-1,20,2,2,sand);
      }
    }
    if(k==='tools'||k==='cannon'){
      for(let i=0;i<l;i++)r(4+i*2,26,1,1,trim);
    }
    upgradeCovers.set(key,canvas.toDataURL());
  }
  return '<img class="buildingThumb upgradeCover" alt="" draggable="false" src="'+upgradeCovers.get(key)+'">';
}
function upgradeCard(k){
  const l=state.up[k],max=l>=MAX_UP[k],lock=!max&&upgradeLock(k),cost=max?null:upCost(k);
  const short=cost&&!canAfford(cost),install=k==='cannon'&&!l;
  const hint=install&&tutorial.active&&tutorial.step===5?tutorialCannonHint(true):'';
  const stage=k==='hull'?hullStageName:k==='sail'?sailStageName:null;
  const reason=lock||(short?'材料不足':'');
  const action=install?'安装':'升级';
  return {key:'ship:'+k,upgradeKey:k,name:UP_INFO[k].name,art:upgradeArt(k,l),
    level:'Lv.'+l+(max?' MAX':' / '+MAX_UP[k]),cost,costLabel:action+'消耗',
    status:max?'已满级':lock|| (short?'缺材料':'可'+action),tone:max?'gold':lock?'lock techReason':short?'lock':'ok',
    classes:'card'+(goal===k?' goalRow':''),
    actions:max?'':goalButton(k)+'<button data-k="'+k+'"'+(reason?' disabled title="'+reason+'"':'')+'>'+(lock?'需研究':action)+'</button>',
    extra:k==='hull'?hullRepairRow():hint?'<div class="goalHint">新手教程 · '+hint+'</div>':'',
    details:()=>'<p>'+(max?UP_INFO[k].current(l):UP_INFO[k].desc(l))+'</p>'+
      (stage?'<p>外观 · '+stage(l)+(max?'':' → 下一形态 '+stage(l+1))+'</p>':'')+
      (max?'':'<div class="nextCover">'+upgradeArt(k,l+1)+'<span>Lv.'+(l+1)+' · '+action+'后</span></div>')+
      (lock?'<p class="infoWarn">'+lock+'</p>':'')+(short?'<p class="infoBad">材料不足</p>':'')+
      (hint?'<p>新手教程 · '+hint+'</p>':'')};
}
function voyageInfoCard(){
  const nm=nextMilestone();
  const relicKeys = Object.keys(RELICS).filter(k => state.relics[k]);
  const relicHtml = relicKeys.length
    ? '<div class="secTitle">🏺 遗物（被动宝物 · 拿到即自动生效）</div>' +
      '<div class="tip dim" style="margin-top:0">遗物会自动加在船和船员属性上，<b>拿到即生效、无需在 G 装备背包手动装备</b>，也不占道具栏；下方的「潮汐密钥」则是集齐后挑战最终 Boss 的解锁道具。</div>' +
      '<div class="chips">' + relicKeys.map(k => '<span class="chip gold" title="' + RELICS[k].desc + '">' + RELICS[k].icon + RELICS[k].name + '×' + state.relics[k] + '</span>').join(' ') + '</div>' +
      relicKeys.map(k => '<div class="cardSub" style="margin:3px 0;color:#e8d6ff">' + RELICS[k].icon + ' <b>' + RELICS[k].name + ' ×' + state.relics[k] + '</b>：' + relicEffectSummary(k, state.relics[k]) + '</div>').join('')
    : '';
  const trophyHtml = '<div class="tip">🗝 潮汐密钥（' + trophyCount() + '/4）：' +
    MONSTER_TYPES.map(m => '<span style="color:' + (state.trophies[m.id] ? '#9fe08a' : '#5a6a7a') + '">' +
      m.trophy + '·' + TROPHY_KEYS[m.id] + (state.trophies[m.id] ? '✓' : '✗') + '</span>').join(' ') +
    (trophyCount() >= 4 ? (islands.some(o=>o.boss&&o.boss.isFinal)?' → '+portArt.crown+' 深渊之主已苏醒！':' → 四钥齐聚，需完成方舟解析') : ' → 集齐可挑战深渊之主') + '</div>';
  return {name:'航行进度',art:'⚓',status:'第 '+day+' 天',details:()=>
    (nm?'<p>下一人口里程碑 · '+crewCount()+' / '+nm.crew+'，缺 '+(nm.crew-crewCount())+' 人。按 T 查看蓝图。</p>':'<p>人口里程碑已全部完成</p>')+
    relicHtml+trophyHtml};
}
bindCardInfo($('upPanel'),key=>{
  if(key==='housing')return housingInfoCard();
  if(key==='voyage')return voyageInfoCard();
  const [type,k]=key.split(':');
  if(type==='ship'&&UP_INFO[k])return upgradeCard(k);
});
function hullRepairRow(){
  const q=hullRepairQuote();
  const status='耐久 '+Math.ceil(boat.hp)+' / '+maxHp()+(boat.leak?' · 漏水':'');
  const label=!q.needed?'船体完好':!q.wood?'修船缺木材':'用 '+q.wood+' 木材修船'+(q.hp?' +'+Number(q.hp.toFixed(1)):'');
  return '<div class="cardHead hullRepair"><span class="cardSub">'+status+'</span>'+
    '<button id="btnWoodRepair" '+(q.wood?'':'disabled')+' title="每份木材修复 2 点耐久，每次最多 20 点，同时堵漏">'+portArt.wrench+label+'</button></div>';
}
function renderUpPanel(force){
  const cannonHint = tutorial.active && tutorial.step===5 && !state.up.cannon ? tutorialCannonHint(true) : '';
  const sig = JSON.stringify(state.res) + JSON.stringify(state.up) + JSON.stringify(state.items) + JSON.stringify(state.relics) + JSON.stringify(state.tech.researched) + goal + housingCap() + Math.floor(state.housing.growthT) + cannonHint + '|' + Math.floor(boat.hp) + '/' + maxHp() + boat.leak;
  if(!force && $('upPanel')._uiPointerDown) return;
  if(!force && sig === upSig) return;
  upSig = sig;
  const nm = nextMilestone();
  const relics=Object.values(state.relics).reduce((sum,n)=>sum+n,0);
  const mileBar='<div class="compactHead voyageSummary"><span>'+(nm?'下一里程碑 · 人口 '+nm.crew:'人口里程碑已完成')+'</span>'+
    '<span>遗物 '+relics+'</span><span>潮汐密钥 '+trophyCount()+'/4</span>'+cardInfoButton('voyage','航行进度、遗物与潮汐密钥')+'</div>';
  const housingHtml=housingSummary(mobileMode?'upMetaCompact':'milestoneBar');
  const upCardsHtml='<div class="upCardsWrap">'+Object.keys(UP_INFO).map(k=>compactCard(upgradeCard(k))).join('')+'</div>';
  $('upPanel').innerHTML =
    '<button class="closeX" id="upClose">×</button>' +
    '<h3>⚓ 船只升级<span class="panelHint">U / Esc</span></h3>' +
    (mobileMode ? upCardsHtml + housingHtml + mileBar
      : mileBar + housingHtml + upCardsHtml) +
    '<div class="tip dim">📅 第' + day + '天 · 道具栏 ' + itemCount() + '/' + itemSlots() + '</div>' +
    '<div class="btnRow"><button id="btnTechUp">方舟蓝图</button><button id="btnReset" style="border-color:#ff8f8f;color:#ff8f8f">重新开局</button></div>';
  $('upPanel').querySelectorAll('button[data-k]').forEach(b =>
    b.onclick = () => buy(b.dataset.k));
  $('upPanel').querySelectorAll('button[data-g]').forEach(b =>
    b.onclick = () => toggleGoal(b.dataset.g));
  $('upClose').onclick = () => toggleUpPanel();
  $('btnWoodRepair').onclick=()=>repairHull(true);
  $('btnTechUp').onclick=()=>toggleTechPanel();
  $('btnReset').onclick = () => {
    if(confirm('确定要重新开局吗？进度、资源和地图都会清空，并生成一张新地图。')){
      suppressSave = true;
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(MAP_SEED_KEY);
      location.reload();
    }
  };
}


function buy(k){
  if(!UP_INFO[k]||state.up[k] >= MAX_UP[k]) return;
  if(k==='cannon'&&tutorial.active&&tutorial.step<5&&!tutorialHasHouse()){banner('🏠 新手教程：先建造一间居民房屋再安装船炮');return}
  if(upgradeLock(k)){banner('⚙ '+upgradeLock(k));return}
  const c = upCost(k);
  if(!canAfford(c)) return;
  pay(c,k);
  state.up[k]++;
  dayUpgrades++;
  SFX.play('upgrade');
  buildBurst(boat.x, boat.y); // 合成动画
  if(k === 'hull'){ boat.hp=maxHp(); boat.leak=false; }
  save();
  if(k==='cannon' && tutorial.active && tutorial.step===5 && upOpen) toggleUpPanel();
  else renderUpPanel(true);
  updateHUD();
  checkWin();
}
function checkWin(){
  if(!state.won && Object.keys(MAX_UP).every(k => state.up[k] >= MAX_UP[k])){
    state.won = true;
    banner('🏆 传奇之舟！所有升级已满级！');
    save();
  }
}
let bannerLockUntil = 0, bannerHideTimer = 0, bannerFadeTimer = 0;
function hideBanner(){
  const b = $('banner');
  if(!b || b.style.display === 'none' || b.classList.contains('fading')) return;
  clearTimeout(bannerHideTimer);
  bannerHideTimer = 0;
  clearTimeout(bannerFadeTimer);
  b.classList.add('fading');
  bannerFadeTimer = setTimeout(() => {
    b.style.display = 'none';
    b.classList.remove('fading');
    bannerFadeTimer = 0;
  }, 260);
}
function banner(msg, priority){
  const now = performance.now();
  priority = priority || 1;
  if(priority < 3 && now < bannerLockUntil) return;
  if(priority >= 3) bannerLockUntil = now + 12000;
  const b = $('banner');
  if(!b) return;
  clearTimeout(bannerHideTimer);
  clearTimeout(bannerFadeTimer);
  b.classList.remove('fading');
  b.textContent = msg;
  b.style.display = 'block';
  bannerHideTimer = setTimeout(hideBanner, priority >= 3 ? 12000 : 5000);
}
function dismissBannerOnPointer(e){
  if(e && e.type === 'pointerdown' && typeof e.button === 'number' && e.button !== 0) return;
  hideBanner();
}
window.addEventListener('pointerdown', dismissBannerOnPointer, {passive: true, capture: true});
