// ================= 遗物 =================
const RELICS = {
  penguin: {name:'企鹅企鹅企鹅鹅鹅',icon:'🐧',max:1,desc:'主船持续航行 10 秒，航速逐渐升至 130%，停船、靠岸或战斗后重置'},
  seal: {name:'海豹的报恩',icon:'🦭',max:1,desc:'每天清晨或夕阳抚摸来访的小海豹，获得30食物'},
  pack:  {name: '挑夫扁担', icon: '🎽', max: 2, desc: '每件搬运量+1'},
  boots: {name: '风行之靴', icon: '👢', max: 2, desc: '每件船员移速+8%'},
  charm: {name: '龙骨护符', icon: '🐉', max: 3, desc: '每件船耐久+8'},
  chart: {name: '海图残卷', icon: '🗺', max: 2, desc: '每件航速+5%'},
  heart: {name: '海妖之心', icon: '💜', max: 2, desc: '每件炮冷却-7%'}
};
function relicEffectSummary(k, n){
  switch(k){
    case 'heart': return '船炮冷却共 -' + (7*n) + '%（炮击射速更快，需装有船炮）';
    case 'pack':  return '船员单次搬运量 +' + n;
    case 'boots': return '船员移动速度 +' + (8*n) + '%';
    case 'charm': return '船体耐久上限 +' + (8*n);
    case 'chart': return '主船航行速度 +' + (5*n) + '%';
  }
  return RELICS[k].desc;
}
function relicGainText(id){
  return RELICS[id].icon + ' ' + RELICS[id].name + '（' + RELICS[id].desc + '，自动生效）';
}
function randomRelicAvailable(k){
  return k!=='seal'&&k!=='penguin'&&(state.relics[k]||0)<RELICS[k].max;
}
function addRelic(){
  const avail = Object.keys(RELICS).filter(randomRelicAvailable);
  if(!avail.length){ addItem('medkit'); return null; }
  const id = avail[ri(0, avail.length-1)];
  state.relics[id] = (state.relics[id]||0) + 1;
  return id;
}

