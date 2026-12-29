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
  ['冰桥','薄冰下水流湍急，桥边的积雪下露出一列脚印。','循脚印过桥','踏上薄冰','冰面裂开了！退回桥头，沿脚印再试一次。'],
  ['冻湖','冰下的蓝光照出一条裂隙，右岸的冰脊一直通往洞口。','沿右岸绕行','横穿湖心','湖心传来碎裂声。折回岸边，另寻一条路。'],
  ['极光厅','极光穿过冰穹，一颗冰晶悬在光束中央。','取下极光冰晶']
];
function enterIceCave(){
  if(!atIceShelf()||iceCaveCleared())return;
  resetInputState();closePanels();
  caveRun={ice:true,island:antarctica,phase:'ice',floor:1,purchases:[]};
  showCaveView(true);
  renderIceRoom();
}
function iceChoice(action){
  const r=caveRun;
  if(!r?.ice||r.phase!=='ice'||iceCaveCleared())return;
  if(action==='back'){
    r.phase='result';returnFromCave();return;
  }
  if(action==='retry'){r.warning=true}
  else if(action==='advance'){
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
