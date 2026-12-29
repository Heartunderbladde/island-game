// 只读已完成的地图。不调用 makeIsland、sampleOn 或任何游戏随机源。
function antarcticaSite(land,lairs){
  const y=WORLD_H-360,R=150;
  for(let i=0;i*40<WORLD_W/2-320;i++){
    for(const sign of [1,-1]){
      const x=WORLD_W/2+sign*i*40;
      if(land.some(o=>Math.hypot(x-o.x,y-o.y)<R+o.R+700))continue;
      if(lairs.some(l=>Math.hypot(x-l.x,y-l.y)<R+1200))continue;
      return {x,y,R};
    }
  }
  throw Error('南极冰架缺少水道');
}
function makeAntarctica(){
  const {x,y,R}=antarcticaSite(islands,bossLairs);
  const rOut=Array.from({length:COAST_K},(_,i)=>{
    const a=i*Math.PI*2/COAST_K;
    return Math.round(118+18*Math.cos(2*a)+6*Math.sin(5*a)+5*Math.cos(9*a));
  });
  const empty={wood:0,stone:0,fiber:0,food:0,water:0};
  return {x,y,R,name:'南极',antarctica:true,special:'ice',known:true,type:'ice',lobes:[],
    coast:{rOut,rIn:Array(COAST_K).fill(0),hasInner:false},
    iceCave:{x:x-54,y:y+9},penguin:{x:x+54,y:y+12},
    res:{...empty},max:{...empty},stock:{...empty},nodes:[],trees:[],beasts:[],
    buildings:[],buildSites:[],sitesReady:true,garrison:0,garrisonCrew:[],cave:false};
}
const antarctica=makeAntarctica();
landmasses.push(antarctica);

// 三种互斥进度：未取、携带、已赠。遗物本身也是永久的赠礼凭证。
function iceCaveCleared(){return state.auroraCrystal||!!state.relics.penguin}
function atIceShelf(){
  return state.docked===antarctica&&!boarding&&!caveRun&&!rally.active&&!over&&!observation;
}
let penguinThanksUntil=0;
function visitPenguin(){
  if(!atIceShelf())return;
  if(state.relics.penguin){banner('卷毛企鹅挥了挥翅膀，欢迎你回来！');return}
  if(!state.auroraCrystal){banner('冰洞里似乎有发光的东西');return}
  state.auroraCrystal=false;
  state.relics.penguin=1;
  penguinThanksUntil=performance.now()+1700;
  save();updateDockPanel(true);
  banner(relicGainText('penguin'));
}
const iceRooms=[
  {name:'冰桥',note:'桥桩上刻着「走逆流，记灯色」。碎冰往右漂，桥尾亮着一盏青灯。',
    paths:['向右走','向左走'],answer:1,hint:'差点滑走！脚步得跟碎冰反着来。'},
  {name:'冰缝',note:'三条冰缝各有一道光。桥尾那盏灯的颜色，指着背风的路。',
    paths:['青光','白光','金光'],answer:0,hint:'好冷！桥上的灯像刚冒头的嫩芽。'},
  {name:'冻湖',note:'木牌写着「踏双影，记鼓声」。左岸一重倒影，右岸两重。冰下传来咚、咚——咚。',
    paths:['走左岸','走右岸'],answer:1,hint:'冰面咔嚓一响。再数数岸边的倒影。'},
  {name:'回声冰廊',note:'冰门上的小锤等着你敲回湖底的节奏。门楣刻着一弯月，月尖朝上。',
    paths:['慢一快二','三下均匀','快二慢一'],answer:2,hint:'回声散了。湖底最后一声来得有点迟。'},
  {name:'极光厅',note:'极光把冰晶映成了三颗。转动月盘，让月尖与冰门上的刻痕同向。',
    paths:['月尖朝下','月尖朝上','月尖朝左'],answer:1,hint:'手里只剩雪花。门上的月牙像一只小船。'}
];
function enterIceCave(){
  if(!atIceShelf()||iceCaveCleared())return;
  resetInputState();closePanels();
  caveRun={ice:true,island:antarctica,phase:'ice',floor:1,warmth:3};
  showCaveView(true);
  renderIceRoom();
}
function iceChoice(action){
  const r=caveRun;
  if(!r?.ice||r.phase!=='ice'||iceCaveCleared())return;
  if(action==='back'){
    r.phase='result';returnFromCave();return;
  }
  const room=iceRooms[r.floor-1];
  const choice=room.paths.findIndex((_,i)=>action==='ice'+r.floor+'-'+i);
  if(choice<0)return;
  if(choice!==room.answer){
    r.warning=true;
    if(--r.warmth===0){
      r.phase='result';
      returnFromCave();
      banner('体温耗尽，已安全撤回冰架。物品都在，暖一暖就能再出发。');
      return;
    }
  }else{
    r.warning=false;
    if(r.floor<iceRooms.length)r.floor++;
    else{
      state.auroraCrystal=true;
      r.phase='result';
      save();
    }
  }
  renderIceRoom();
}
