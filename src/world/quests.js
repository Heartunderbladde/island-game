// The closest suitable island can be outside the target quadrant. Read it after map setup.
function guardianCaveHint(id){
  const o=islands.find(i=>i.guardian?.id===id);
  const direction=(o.x<WORLD_W/2?'西':'东')+(o.y<WORLD_H/2?'北':'南');
  return '探索'+direction+'部，靠近后点海图蓝菱形「'+o.name+'」，停靠后选择队伍，在洞中击败'+o.guardian.name+' '+o.guardian.stars+'。';
}

// Only the number of paid quests is persisted. Journal trimming cannot repeat rewards.
const voyageQuests = [
  ['初具规模', '建造居民房屋，保持食物和水充足。', {wood:15,food:10}, 10, crewCount],
  ['方舟研究所', '建造或修复一座方舟实验室。建造需要 60 木、50 石、30 纤维。', {stone:15,fiber:10}, 1, hasActiveLab],
  ['聚落成长', '建房或升级房屋，储备新居民的口粮和淡水。', {food:15,water:15}, 20, crewCount],
  ['暗潮之钥', ()=>guardianCaveHint('serpent'), {wood:20,stone:10}, 1, ()=>state.trophies.serpent],
  ['涡潮之钥', '前往深海巨章 ★★ 的领地，避开涡流。人口达到 30 后可查航海日志坐标。', {wood:20,fiber:10}, 1, ()=>state.trophies.kraken],
  ['甲潮之钥', ()=>guardianCaveHint('crab'), {stone:20,food:10}, 1, ()=>state.trophies.crab],
  ['冰潮之钥', '挑战利维坦 ★★★★。升级船体与船炮，带足修理包和木材。人口达到 30 后可查航海日志坐标。', {water:20,wood:20}, 1, ()=>state.trophies.leviathan],
  ['清剿海盗岛', '寻找海图上标红旗的黑帆寨，击败一名驻岛守卫。', {stone:15,fiber:15}, 1, ()=>state.stats.guardKills],
  ['岛屿之主', '在王冠标记的岛上击败巨兽或深渊之主。', {wood:25,stone:25}, 1, ()=>state.stats.islandBossKills]
].map(([name,hint,reward,need,read])=>({
  name,reward,need,
  get hint(){ return typeof hint==='function' ? hint() : hint; },
  progress:()=>Math.min(need,need===1 ? Number(!!read()) : read()),
  prize:Object.entries(reward).map(([k,n])=>RES_CN[k]+' +'+n).join(' · ')
}));

function updateQuests(){
  if(!story.seen) return;
  if(hasSeaCoordinates() && loreOpen){
    const section=$('seaCoordinates');
    if(!section)renderLore();
    else if(+section.dataset.seals!==trophyCount())section.outerHTML=seaCoordinatesHtml();
  }
  const paid=[];
  let q;
  while((q=voyageQuests[state.questsDone]) && q.progress()>=q.need){
    for(const [k,n] of Object.entries(q.reward)) gainRes(k,n);
    state.questsDone++;
    addJournalEvent('quest-'+state.questsDone,'quest','任务完成 · '+q.name,'已领取 '+q.prize);
    paid.push(q.name);
  }
  if(paid.length){
    save();updateHUD();
    toast('✓ '+paid.join('、')+' · 奖励已入舱');
    if(loreOpen) renderLore();
  }else if(loreOpen && q){
    const shown=$('questProgress'),value=q.progress(),progress=value+' / '+q.need;
    if(shown && shown.textContent!==progress){
      shown.textContent=progress;
      $('questMeter').value=value;
    }
  }
}
