// 普通洞穴只在内存中保留队伍和战利品。守卫洞穴仍由 boarding.cave 结算。
let caveRun=null;
// 四段行进共 112 秒，加上战斗和开箱约 2–3 分钟。仍可手动跳过行进。
const CAVE_TRAVEL=28;
const CAVE_ROOMS={beast:'猛兽巢穴',chest:'遗落宝箱',merchant:'地精商人',boss:'巨熊巢穴'};
const CAVE_BEASTS={
  bat:{name:'洞窟蝙蝠',hp:11,atk:2,cd:.8,speed:28,range:9},
  lizard:{name:'岩甲蜥',hp:20,atk:3,cd:1.1,speed:13,range:10},
  spider:{name:'毒囊蛛',hp:14,atk:3,cd:1,speed:15,range:45,ranged:true},
  bear:{name:'洞穴巨熊',hp:78,atk:6,cd:1.2,speed:14,range:13}
};
const CAVE_ITEMS={medkit:'药包',keg:'火药桶',fixkit:'修理包'};
const CAVE_SHOP={
  heal:{name:'治疗',cost:{food:8,water:8},effect:'存活队员各回复最大生命的 50%'},
  supply:{name:'补给包',cost:{wood:12,stone:8},effect:'随机道具 ×1（药包、火药桶或修理包）'},
  gear:{name:'神秘装备',cost:{wood:25,stone:15},effect:'船员装备 ×1（中级抽取，品质随机）'}
};
function caveRooms(random=Math.random){
  const rooms=[];
  let beasts=0;
  for(let i=0;i<3;i++){
    const r=random();
    let type=r<.5?'beast':r<.75?'chest':'merchant';
    if(type==='beast'){
      if(beasts===2)type=random()<.5?'chest':'merchant';
      else beasts++;
    }
    rooms.push(type);
  }
  return rooms.concat('boss');
}
function caveEnemies(alive,final){
  const n=alive<=2?2:3,group=ri(0,2);
  const kinds=['bat','lizard','spider'];
  return Array.from({length:n},(_,i)=>{
    const kind=final?(i===0?'bear':kinds[ri(0,2)]):group===2&&i>0?'bat':kinds[group];
    const def=CAVE_BEASTS[kind],hp=Math.round(def.hp*(.8+.1*(alive-1)));
    const row=final && n===3?[1,0,2][i]:i;
    return {...def,kind,side:1,hp,maxHp:hp,x:def.ranged?220:kind==='bear'?211:190+(i%2)*12,y:formationY(row,n),
      atkT:.4,flash:0,lunge:0};
  });
}
function startCaveRun(o,team){
  resetInputState();closePanels();
  caveRun={island:o,team:makeBattleTeam(team),rooms:caveRooms(),floor:0,bag:[],purchases:[],phase:'start'};
  showCaveView(true);
  nextCaveFloor();
}
function nextCaveFloor(){
  const r=caveRun;
  if(!r || !['start','cleared'].includes(r.phase) || r.floor>=4)return;
  r.room=r.rooms[r.floor++];
  r.phase='walk';r.walk=0;r.note='';
  renderCaveRoom();
}
function enterCaveRoom(){
  const r=caveRun;
  if(r?.phase!=='walk')return;
  if(r.room==='merchant' || r.room==='chest'){
    r.phase=r.room;
  }else{
    r.phase='fight';
    // 留下同一批临时战士和伤势，只重排存活者。倒下者仍显示在队伍栏中。
    const ours=r.team.filter(f=>f.hp>0);
    ours.forEach((f,i)=>Object.assign(f,{x:f.ranged?12:22+(i%2)*26,y:formationY(i,ours.length),target:null,
      flash:0,lunge:0,atkT:rnd(.25,.75)}));
    boarding={caveRun:true,ours,enemies:caveEnemies(ours.length,r.room==='boss'),orders:[],
      intro:.7,t:0,shots:[],texts:[],result:null,resultT:0};
  }
  renderCaveRoom();
}
function updateCaveRun(dt){
  if(caveRun.phase==='walk'){
    caveRun.walk+=dt;
    if(caveRun.walk>=CAVE_TRAVEL)enterCaveRoom();
  }else if(caveRun.phase==='fight')updateBoarding(dt);
}
function caveResources(min,max){
  const keys=Object.keys(RES_CN),count=ri(min,max),amounts={};
  for(let i=0;i<count;i++){
    const k=keys[ri(0,keys.length-1)];
    amounts[k]=(amounts[k]||0)+1;
  }
  return {kind:'resources',amounts};
}
function caveItem(){
  const items=Object.keys(CAVE_ITEMS);
  return {kind:'item',id:items[ri(0,items.length-1)]};
}
function caveChestLoot(final){
  if(!final){
    const r=Math.random();
    if(r<.6)return [caveResources(4,8)];
    if(r<.85)return [caveItem()];
    return [{kind:r<.95?'gear':'shipGear'}];
  }
  const loot=[caveResources(8,14)];
  if(Math.random()<.5)loot.push(caveItem());
  if(Math.random()<.3)loot.push({kind:'gear'});
  if(Math.random()<.2)loot.push({kind:'shipGear'});
  if(Math.random()<.3)loot.push({kind:'relic'});
  return loot;
}
function caveLootText(drop){
  if(drop.kind==='resources')return plainCost(drop.amounts);
  if(drop.kind==='item')return CAVE_ITEMS[drop.id];
  return {gear:'中级船员装备',shipGear:'中级船用装备',relic:'遗物'}[drop.kind];
}
// 在实际入库时才生成装备 ID，沿用原有库存上限及折返规则。
function grantCaveLoot(drop){
  switch(drop.kind){
    case 'resources':
      for(const [key,n] of Object.entries(drop.amounts))gainRes(key,n);
      return caveLootText(drop);
    case 'item':return addItem(drop.id)?CAVE_ITEMS[drop.id]:'道具栏满，木材+5';
    case 'gear':{
      const g=rollGear(1);
      return addGear(g)?gearTitle(g):'装备库满，木材+12';
    }
    case 'shipGear':{
      const g=rollShipGear(1);
      return addShipGear(g)?shipGearTitle(g):'船装库满，木材+12';
    }
    case 'relic':{
      const before=state.items.medkit,id=addRelic();
      return id?RELICS[id].name:state.items.medkit>before?'遗物已集齐，药包+1':'遗物和道具已满，木材+5';
    }
  }
}
function finishCaveBattle(win){
  const r=caveRun;
  const timeout=boarding.ours.some(f=>f.hp>0);
  settleBattleFalls(boarding);
  boarding=null;
  if(!win)return settleCaveRun(false,timeout?'战斗超时':'全队倒下');
  if(r.room==='boss'){
    r.phase='treasure';
  }else{
    const loot=caveResources(2,4);
    r.bag.push(loot);
    r.phase='cleared';
    r.note='猛兽已击退，收获 '+caveLootText(loot);
  }
  renderCaveRoom();
}
function openCaveChest(){
  const r=caveRun;
  if(!r || !['chest','treasure'].includes(r.phase))return;
  const final=r.phase==='treasure',loot=caveChestLoot(final);
  r.bag.push(...loot);
  if(final)return settleCaveRun(true);
  r.phase='cleared';
  r.note='装入背包 · '+caveLootText(loot[0]);
  renderCaveRoom();
}
function caveShopBlock(id){
  if(id==='heal' && !caveRun.team.some(f=>f.hp>0 && f.hp<f.maxHp))return '存活队员已满血';
  if(id==='supply' && itemCount()>=itemSlots())return '道具栏已满';
  if(id==='gear' && state.gear.length>=GEAR_CAP)return '装备库已满';
  const missing=Object.entries(CAVE_SHOP[id].cost).filter(([k,n])=>state.res[k]<n)
    .map(([k,n])=>RES_CN[k]+' '+Math.ceil(n-state.res[k]));
  return missing.length?'缺少：'+missing.join(' + '):'';
}
function tradeInCave(id){
  const r=caveRun;
  if(r?.phase!=='merchant')return;
  if(id==='leave'){
    r.note='已离开摊位，继续深入洞穴。';
  }else{
    if(!Object.hasOwn(CAVE_SHOP,id) || caveShopBlock(id) || !pay(CAVE_SHOP[id].cost))return;
    let receipt;
    if(id==='heal'){
      for(const f of r.team)if(f.hp>0)f.hp=Math.min(f.maxHp,f.hp+f.maxHp*.5);
      receipt='队伍治疗';
    }else receipt=grantCaveLoot(id==='supply'?caveItem():{kind:'gear'});
    r.purchases.push(receipt);
    r.note=id==='heal'?'存活队员已接受治疗。':'已收入主船 · '+receipt;
  }
  r.phase='cleared';
  renderCaveRoom();
}
function settleCaveRun(win,reason){
  const r=caveRun;
  if(!r || r.phase==='result')return;
  r.phase='result';r.win=win;
  if(win){
    r.rewards=r.bag.map(grantCaveLoot);
    r.island.caveExplored=true;
    r.island.caveCd=0;
    r.note='已带回全部战利品，本岛洞穴探索完毕。';
  }else{
    r.island.caveCd=120;
    r.note=reason+'，探索背包丢失。幸存队员休整 8 秒，120 秒后可重试。';
    for(const f of r.team){
      if(f.casualty)continue;
      const c=crew.find(c=>c.idx===f.c.idx);
      if(c)Object.assign(c,{st:'rest',t:8,delay:0,caveRest:true,target:null,route:null,walking:false});
    }
  }
  r.bag.length=0;
  save();
  renderCaveRoom();
}
function returnFromCave(){
  if(caveRun?.phase!=='result')return;
  const ice=caveRun.ice;
  caveRun=null;
  showCaveView(false);
  resetInputState();
  $('dockPanel').style.display=ice?'none':'block';
  updateDockPanel(true);updateHUD();updateMobileHud();updatePrompt();
}
