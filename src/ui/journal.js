// ================= 《冰海上的灯》 =================
const PROLOGUE=[
'大融冰那年，海水漫过了图书馆二楼。最后一条船开走时，管理员还在往船上递书。有人喊：「够啦！」她说：「这本教人种土豆。」',
'许多年后，你从旧汽船「拾潮号」的座椅底下，摸出半张借书卡。背面画着四座灯塔，一条虚线绕过冰海，尽头写着「方舟」。',
'船上有人问：「借了这么久，书要还给谁呀？」你把卡片夹进航海日志。先找个小岛补给，再沿着灯塔的方向，去找另一半。'];
const STORY_ACTS=[
  ['第一幕·余潮','先把小船安顿好，再给后来的人留个座。'],
  ['第二幕·黑帆','黑帆也在找一盏肯等他们的灯。'],
  ['第三幕·深潮','守卫身后，藏着一座漂流的图书馆。'],
  ['第四幕·旧世','四枚密钥，四座灯塔，还有半封信。'],
  ['第五幕·新岸','灯往海上照，好让远处的船看见。']
];
const LIGHTHOUSE_NOTES={
  serpent:'暗潮灯塔的值夜簿上，有人把「末班船」划掉了。旁边补了三个小字，等一等。',
  kraken:'涡潮灯塔的看守者画了两条小船。沿着灯光往前描，两条航线在避风湾碰了头。',
  crab:'甲潮灯塔的图纸折成了信封。里面夹着一张种植卡，教人把第一茬豆子留作种子。',
  leviathan:'冰潮灯塔的灯罩上刻着一行字，「遇到大雾，记得把灯擦亮。有人在看。」'
};
const LIGHTHOUSE_END='lighthouse-epilogue';
const TROPHY_KEYS={kraken:'涡潮之钥',leviathan:'冰潮之钥',serpent:'暗潮之钥',crab:'甲潮之钥'};
const JOURNAL_TYPES={quest:'航海任务',day:'当天记录',trophy:'潮汐密钥',research:'科技研究',final:'最终胜利',milestone:'重要里程碑',epilogue:'结局手记'};
function trimJournal(){
  const entries=state.journal.entries.sort((a,b)=>a.seq-b.seq);
  // 后日谈随存档保留，日常记录轮换时也不会因丢失去重键而重写。
  while(entries.length>JOURNAL_LIMIT)entries.splice(entries[0].key===LIGHTHOUSE_END?1:0,1);
  state.journal.seq=Math.max(state.journal.seq,...entries.map(e=>e.seq+1),1);
}
function addJournalEntry(key,type,title,text,dayValue=day){
  if(state.journal.entries.some(e=>e.key===key))return false;
  state.journal.entries.push({key,day:dayValue,seq:state.journal.seq++,type,title,text});trimJournal();return true;
}
function addJournalEvent(key,type,title,text){
  if(type==='trophy'){
    const id=key.slice('trophy-'.length);
    if(LIGHTHOUSE_NOTES[id]){
      title=TROPHY_KEYS[id]+' · 灯塔的来信';
      text+='\n'+LIGHTHOUSE_NOTES[id];
    }
  }
  if(key==='research-arkAnalysis'){
    title='方舟解析 · 借书卡的另一半';
    text='拼好借书卡，背面的小字终于连成了一行。「书读完了，请借给下一艘船。种子发了芽，也请分给邻居。」四枚密钥能接通四座灯塔的灯路。\n'+text;
  }
  const added=addJournalEntry(key,type,title,text);
  if(added&&type==='trophy'&&trophyCount()===4){
    addJournalEntry('four-lights','milestone','四钥齐聚 · 守灯人的交班簿',
      '四枚潮汐密钥拼成了一幅海图。四座灯塔的光圈刚好相接，漂流的人只要循着光走，就能找到彼此。'+
      (hasTech('arkAnalysis')?'方舟解析已经完成，去方舟之心接班吧。':'人口达到 80 后，在实验室完成「方舟解析」，再去方舟之心。'));
  }
  return added;
}
function ensureLighthouseEnding(){
  if(!state.finalWon||state.journal.entries.some(e=>e.key===LIGHTHOUSE_END))return false;
  const penguin=state.journal.iceVisited||state.auroraCrystal||state.relics.penguin;
  const soup=penguin?'红围巾企鹅挨着海豹坐好，阿潮和我把一锅热汤分了个干净。':'阿潮和我分着一锅热汤，海豹在一旁把湿漉漉的胡子翘得老高。';
  return addJournalEntry(LIGHTHOUSE_END,'epilogue','后日谈 · 冰海上的灯',
    '四座灯塔依次亮起。第一盏亮时我还在数，数到第四盏，眼前就有点模糊了。新岸很小，但灯很亮。\n'+soup+
    '我借来那本教人种土豆的书，书页里掉出一封旧看守者的信。\n「你们总算到了。欢迎回家。临睡前，记得给晚到的人留一盏灯。」\n'+
    '远处有船靠近，船头的小灯眨了两下。我赶紧去喊阿潮，再煮一锅！\n'+journalAuthor().signature);
}
// 航行途中只积累已发生的事实。跨日时才从仍在册的船员里选执笔人。
function newJournalDay(d){
  return {day:d,visits:[],trades:[],gear:[],incoming:0,sunk:0,gathered:{},barter:{}};
}
function journalDay(){
  if(state.docked?.antarctica)state.journal.iceVisited=true;
  if(state.journal.daily?.day!==day)state.journal.daily=newJournalDay(day);
  return state.journal.daily;
}
function journalResources(goods){
  return Object.keys(RES_CN).filter(k=>goods[k]>0).map(k=>goods[k]+'份'+RES_CN[k]).join('、');
}
function rememberTrade(cost,goods,item){
  const log=journalDay();
  if(goods)for(const [k,n] of Object.entries(goods))log.barter[k]=(log.barter[k]||0)+n;
  const seller=goods?'岛民商队':'远洋商船';
  log.trades.push('我们把'+journalResources(cost)+'交给了'+seller+'，换回了'+(goods?journalResources(goods):'「'+item+'」一件')+'。');
}
function rememberEquipment(idx,gear){
  ensureProfiles();
  const log=journalDay(),name=idx===0?'船长':crewProfiles()[idx]?.name||crewAssignments()[idx]+'的船员';
  if(!log.gear.some(g=>g.name===name&&g.item===gear.name))log.gear.push({name,item:gear.name,captain:idx===0});
}
function journalAuthor(){
  const names=crewProfiles().slice(1).map(p=>p?.name).filter(n=>n&&!fallenNames.has(n));
  if(!names.length)return {captain:true,signature:state.captainName?'—— 船长·'+state.captainName:'—— 船长'};
  const name=names[Math.floor(nameRandom()*names.length)];
  return {name,signature:'—— 船员·'+name};
}
function ensureDayLog(d){
  const log=state.journal.daily;
  if(!log||log.day!==d||d>=day||state.journal.entries.some(e=>e.key==='day-'+d))return false;
  const pick=lines=>lines[Math.floor(nameRandom()*lines.length)];
  const lines=[],author=journalAuthor();
  if(log.visits.length)lines.push('今天靠过「'+log.visits.join('」、「')+'」。'+pick(['我喜欢念这些地名，念着念着，海就没那么大了。','我把名字写得大大的，免得以后想家，翻半天找不着。']));
  // 采回的物资和商队换来的货也在 dayGained 中，不能再算一遍。
  const other={};
  for(const [k,n] of Object.entries(dayGained))other[k]=n-(log.gathered[k]||0)-(log.barter[k]||0);
  const gathered=journalResources(log.gathered),extra=journalResources(other);
  if(gathered)lines.push('大伙儿采回来'+gathered+'。我最喜欢听货物落进舱里那声「咚」。');
  if(extra)lines.push('今天船上还收了'+extra+'，我看着就踏实。');
  if(log.trades.length)lines.push(...log.trades,pick(['我得把这笔账写清楚，省得梦里还在数。','要我说，讨价还价也挺费口粮的。']));
  if(log.incoming)lines.push('有'+log.incoming+'艘海盗船来袭，我的心一下子提到了嗓子眼。');
  if(log.sunk)lines.push('我们击退了'+log.sunk+'艘海盗船。我这才发觉，方才一直攥着拳头。');
  if(log.defended)lines.push('登岛的海盗都被击退了。我总算能松口气了。');
  for(const g of log.gear){
    const mine=author.name===g.name;
    const captain=author.captain?'我':'船长';
    if(g.captain)lines.push(captain+'装备上了「'+g.item+'」。');
    else lines.push(captain+'把「'+g.item+'」交给了'+(mine?'我。我得好好保管，连个磕碰都舍不得。':g.name+'。'));
  }
  if(log.gear.length&&!author.captain&&!log.gear.some(g=>g.name===author.name))lines.push('我也跟着高兴。');
  if(!lines.length)lines.push(pick([
    '我在想，海浪整夜拍着船舷，是不是也想听个睡前故事？明晚我来讲。',
    '今晚我想念一碗热汤。要是能把暖意装进口袋，明早就给每个人分一点。',
    '我喜欢船板轻轻响的声音。闭上眼，像有人踮着脚，怕吵醒一船的梦。'
  ]));
  return addJournalEntry('day-'+d,'day','第'+d+'天 · 船员手记',lines.join('')+'\n'+author.signature,d);
}
function initializeJournal(){
  journalDay();
  if(ensureLighthouseEnding())save();
  if(story.seen&&day===1&&!state.journal.entries.length)
    addJournalEvent('departure','milestone','起航','我在第一页留了点空白。以后有新伙伴上船，就请他们把名字也写在这里。');
}
function closePrologue(){story.seen=true;$('prologuePanel').style.display='none';document.body.classList.remove('prologue-open');initializeJournal();save();}
$('prologueNext').onclick=()=>{if(prologuePage<2){prologuePage++;renderPrologue()}else closePrologue()};
$('prologueSkip').onclick=closePrologue;
function renderPrologue(){if(story.seen){$('prologuePanel').style.display='none';document.body.classList.remove('prologue-open');return}$('prologuePanel').style.display='block';document.body.classList.add('prologue-open');$('prologueText').textContent=PROLOGUE[prologuePage];$('prologueNext').textContent=prologuePage===2?'起航':'继续'}
function questPanelHtml(){
  const n=state.questsDone,q=voyageQuests[n],total=voyageQuests.length;
  const number=i=>String(i+1).padStart(2,'0');
  const current=q?'<article class="questCurrent"><div class="questHead"><strong>'+number(n)+'　'+q.name+
    '</strong><span>'+(q.need>1?'人口':'进度')+' <b id="questProgress">'+q.progress()+' / '+q.need+'</b></span></div>'+
    '<progress id="questMeter" aria-label="当前任务进度" max="'+q.need+'" value="'+q.progress()+'"></progress>'+
    '<p>'+q.hint+'</p><div class="chips">奖励 '+Object.entries(q.reward).map(([k,count])=>
      '<span class="chip ok">'+RES_CN[k]+' +'+count+'</span>').join('')+'</div></article>':
    '<div class="questCurrent">✓ 航海任务全部完成，奖励已入舱。</div>';
  const route=voyageQuests.map((task,i)=>{
    const status=i<n?'✓ 已完成':i===n?'▶ 当前':'待解锁';
    return '<li class="'+(i<n?'paid':i===n?'active':'future')+'"'+(i===n?' aria-current="step"':'')+'>'+
      '<span>'+number(i)+'</span><b>'+task.name+(i>=3&&i<=6?' '+ '★'.repeat(i-2):'')+'</b><span>'+status+'</span></li>';
  }).join('');
  return '<section id="questBoard" aria-label="航海任务"><div class="questHead"><strong>航海任务</strong>'+
    '<span>已完成 '+n+' / '+total+'</span></div><progress aria-label="航海任务总进度" max="'+total+'" value="'+n+'"></progress>'+
    current+'<h4>任务路线</h4><ol>'+route+'</ol></section>';
}
function hasSeaCoordinates(){
  if(crewCount()>=30)state.journal.seaCoordinates=true;
  return state.journal.seaCoordinates;
}
function seaCoordinatesHtml(){
  if(!hasSeaCoordinates())return '';
  return '<section id="seaCoordinates" data-seals="'+trophyCount()+'"><div class="secTitle">海域守卫坐标</div>'+
    bossLairs.map(l=>{
      const direction=(l.x<WORLD_W/2?'西':'东')+(l.y<WORLD_H/2?'北':'南');
      const status=l.sealed||state.trophies[l.type.id]?'已封印':'未封印';
      return '<div class="loreEntry"><b>'+l.type.name+' · '+direction+' · '+status+
        '</b><p>X '+Math.round(l.x)+'　Y '+Math.round(l.y)+'</p></div>';
    }).join('')+'</section>';
}
function renderLore(){
 const top=$('lorePanel').scrollTop,progress=$('questProgress');
 const entries=[
   ['大融冰','冰盖崩解，海平面上升了七十多米。旧城沉入海里，露出水面的山脊成了岛。人们又从山顶的第一畦菜地开始，学着过日子。'],
   ['拾潮号与黑帆','拾潮号是艘旧汽船。黑帆里有失去港口的水手，也有曾经的海岸警卫。他们会拦船索贡，也在打听那条传说中的航路。'],
   ['方舟的借书卡','旧世界留下的方舟是一座移动图书馆，也是一座种子库。它从前沿岸停靠，送去书和种子，回程捎上读者的信。'],
   ['潮汐守卫','深海的潮汐守卫一直守着方舟，守着书架和一袋袋还没发芽的春天。人口达到 30 后可查深海巨章和利维坦的巢穴坐标。幽灵海蛇、远古巨蟹藏在海图蓝菱形标出的洞穴里，停靠后可组队挑战。'],
   ['四枚潮汐密钥','巨章吸盘藏着涡潮之钥，利维坦之牙藏着冰潮之钥，海蛇毒牙和巨蟹巨螯分别藏着暗潮之钥与甲潮之钥。每把钥匙都配一座灯塔。'],
   ['深渊之主与方舟之心','集齐四枚密钥并在实验室完成「方舟解析」，最后的守卫深渊之主就会在方舟之心苏醒。击败它，便能接手旧看守者的灯。'],
   ['新岸','云顶高原托着一小块干地。四座灯塔连成一条航路，让散落在海上的人能找到彼此。']
 ];
 const sorted=state.journal.entries.slice().sort((a,b)=>b.day-a.day||b.seq-a.seq);
 const logs=sorted.map((e,i)=>{
   const row=document.createElement('div');
   row.className='loreEntry journalItem'+(i===0?' latest':'');
   row.dataset.journalKey=e.key;
   row.innerHTML='<div class="journalDate"></div><b></b><p></p>';
   row.firstChild.textContent='第'+e.day+'天 · '+(JOURNAL_TYPES[e.type]||'航海记录');
   row.children[1].textContent=e.title;
   row.lastChild.textContent=e.text;
   return row.outerHTML;
 }).join('');
 $('lorePanel').innerHTML='<button class="closeX" id="loreClose">×</button><h3>航海日志 · 冰海上的灯</h3><div class="tip">每天收笔时，由一名船员写下手记。最新记录在最上方，世界设定与序章附在末尾。</div>'+questPanelHtml()+seaCoordinatesHtml()+'<div class="secTitle">航海记录</div><div id="journalList">'+(logs||'<div class="tip dim">序章结束后开始记录。</div>')+'</div>'+
  '<div class="secTitle">世界与幕 · 资料附录</div><div id="worldAppendix">'+STORY_ACTS.map(a=>'<div class="loreEntry journalAppendix"><b>'+a[0]+'</b><p>'+a[1]+'</p></div>').join('')+entries.map(e=>'<div class="loreEntry journalAppendix"><b>'+e[0]+'</b><p>'+e[1]+'</p></div>').join('')+'<div class="loreEntry journalAppendix"><b>音乐授权与署名 · CC BY 4.0</b><p>日常曲：Pippin the Hunchback；战斗曲：Five Armies · Kevin MacLeod（incompetech.com）· Licensed under Creative Commons: By Attribution 4.0 License · https://creativecommons.org/licenses/by/4.0/ · 音频原样使用，未修改。</p></div></div>'+
  '<div id="prologueAppendix" class="loreEntry"><b>序章 · 冰海上的灯</b>'+PROLOGUE.map(p=>'<p>'+p+'</p>').join('')+'</div>';
 if(progress&&$('questProgress')){
   progress.textContent=$('questProgress').textContent;
   $('questProgress').replaceWith(progress);
 }
 const ending=$('journalList').querySelector('[data-journal-key="'+LIGHTHOUSE_END+'"]');
 if(ending){
   const link=document.createElement('button');
   link.id='readEpilogue';link.className='btnMini';link.textContent='读结局手记 · 冰海上的灯';
   link.onclick=()=>{
     ending.tabIndex=-1;
     ending.focus({preventScroll:true});
     ending.scrollIntoView({block:'center'});
   };
   $('questBoard').before(link);
 }
 $('loreClose').onclick=toggleLore;$('lorePanel').scrollTop=top;
}
function toggleLore(){loreOpen=!loreOpen;$('lorePanel').style.display=loreOpen?'block':'none';if(loreOpen){upOpen=false;gearOpen=false;techOpen=false;intelOpen=false;$('upPanel').style.display='none';$('gearPanel').style.display='none';$('techPanel').style.display='none';$('intelPanel').style.display='none';renderLore()}refreshEventPanel(true)}




// 队列只存幕序号和潮讯日期/类型，文案始终取自原有定义。
let showingTitle=null;
function restoreAnnouncements(saved){
  showingTitle=null;
  $('announcementLayer').hidden=true;
  const validAct=n=>Number.isInteger(n)&&n>=1&&n<=STORY_ACTS.length;
  const acts=Array.isArray(saved?.acts)?saved.acts.filter(validAct):
    Array.from({length:evAct()},(_,i)=>i+1);
  const omenDay=Number.isInteger(saved?.omenDay)?Math.max(0,Math.min(day,saved.omenDay)):day;
  const pending=[];
  if(Array.isArray(saved?.pending))for(const item of saved.pending){
    if(validAct(item?.act)){
      if(!acts.includes(item.act)&&!pending.some(p=>p.act===item.act))pending.push({act:item.act});
    }else if(Number.isInteger(item?.day)&&item.day>omenDay&&item.day<=day&&Object.hasOwn(OMENS,item.id)&&
      !pending.some(p=>p.day===item.day))pending.push({day:item.day,id:item.id});
  }
  state.announcements={acts,omenDay,pending};
  trimAnnouncements();
}
function trimAnnouncements(){
  const q=state.announcements,act=evAct();
  q.omenDay=Math.max(q.omenDay,day-1);
  const stale=item=>item.act?item.act!==act:item.day!==day;
  for(let i=q.pending.length-1;i>=0;i--){
    const item=q.pending[i];
    if(!stale(item))continue;
    if(item.act&&!q.acts.includes(item.act))q.acts.push(item.act);
    q.pending.splice(i,1);
  }
  if(showingTitle&&stale(showingTitle.item)){
    showingTitle=null;
    titleLayer.hidden=true;
  }
  return q;
}
function updateStory(){
  trimAnnouncements();
  if(!story.seen)return;
  const act=evAct(),{acts,pending}=state.announcements;
  if(!acts.includes(act)&&!pending.some(p=>p.act===act)){
    pending.push({act});
    save();
  }
}
function queueOmenTitle(){
  updateStory();
  const {pending,omenDay}=state.announcements;
  if(ev.omenId && day>omenDay && !pending.some(p=>p.day===day))pending.push({day,id:ev.omenId});
}
function canShowCenterTitle(){
  return story.seen && !tutorial.active && !captainNameModalOpen && !evPaused() && !boarding &&
    !observation && !caveRun && !buildingMove && !ev.active && !mobileModalOpen() &&
    !$('mMenuPanel').classList.contains('open') && !document.querySelector('dialog[open]') &&
    !$('tutorialPanel').offsetHeight && !$('labGuidePanel').offsetHeight &&
    !$('garrisonGuidePanel').offsetHeight && nextIslandPanel.hidden &&
    !crew.some(c=>c.st==='fight') && !mouseLeftHeld && !pan.dragging && !touchPts.size;
}
const titleLayer=$('announcementLayer');
titleLayer.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.preventDefault();
  e.stopPropagation();
  if(showingTitle?.phase==='hold')startTitleFade();
});
function startTitleFade(){
  showingTitle.phase='out';
  showingTitle.elapsed=0;
  titleLayer.dataset.phase='out';
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)titleLayer.hidden=true;
  else updateCenterTitle(0);
});
function updateCenterTitle(dt){
  const q=trimAnnouncements();
  if(!showingTitle&&!q.pending.length)return;
  if(document.hidden||!canShowCenterTitle()){
    titleLayer.hidden=true;
    return;
  }
  if(!showingTitle){
    const item=q.pending[0],title=$('centerTitle');
    const [headline,sub]=item.act?STORY_ACTS[item.act-1]:
      [OMENS[item.id].icon+' '+OMENS[item.id].name,'第'+item.day+'天 · 潮讯'];
    title.firstElementChild.textContent=headline;
    title.lastElementChild.textContent=sub;
    showingTitle={item,phase:'in',elapsed:0};
  }
  titleLayer.hidden=false;
  const current=showingTitle;
  current.elapsed+=dt;
  if(current.phase==='in' && current.elapsed>=.45){
    current.phase='hold';current.elapsed=0;
    const item=q.pending.shift();
    if(item.act)q.acts.push(item.act);
    else q.omenDay=item.day;
    save();
  }else if(current.phase==='hold' && current.elapsed>=3.2)startTitleFade();
  else if(current.phase==='out' && current.elapsed>=.5){
    showingTitle=null;titleLayer.hidden=true;return;
  }
  titleLayer.dataset.phase=current.phase;
  titleLayer.style.opacity=current.phase==='in'?current.elapsed/.45:current.phase==='out'?1-current.elapsed/.5:1;
}
