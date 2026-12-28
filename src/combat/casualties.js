// 洞穴和接舷共用。战斗副本记录结局，只有随船编号和剩余秒数进入存档。
const BATTLE_RECOVERY=60;
function applyBattleWound(c){
  const left=state.battleWounds[c.idx];
  if(!left || c.isCaptain)return false;
  Object.assign(c,{battleWound:true,st:'injured',t:left,delay:0,caveRest:false,
    target:null,route:null,pk:null,pick:null,walking:false,crossing:false});
  return true;
}
function updateBattleWounds(dt){
  for(const idx in state.battleWounds){
    const left=state.battleWounds[idx]-dt;
    const c=crew[+idx];
    if(left>1e-8){
      state.battleWounds[idx]=left;
      if(c && !rally.active)c.t=left;
      continue;
    }
    delete state.battleWounds[idx];
    if(!c)continue;
    delete c.battleWound;
    if(rally.active || c.aboard)continue;
    c.t=0;c.delay=0;c.st=c.carry?'boat':'shore';
    if(!c.carry)newShoreTarget(c);
  }
}
function removeBattleMember(idx,team){
  loseProfile(idx);
  // 在同一次压缩中保留幸存者的配装、岗位和计时。空出的末槽照旧保留，不入库、不掉落。
  const last=crewCount()-1;
  for(const slots of [state.equip,state.roles,state.battleWounds,state.pendingRest]){
    const old=slots[idx];
    for(let i=idx;i<last;i++){
      if(slots[i+1]!==undefined)slots[i]=slots[i+1];
      else delete slots[i];
    }
    if(old!==undefined && (slots===state.equip || slots===state.roles))slots[last]=old;
    else delete slots[last];
  }
  const pos=crew.findIndex(c=>c.idx===idx);
  if(pos!==-1)crew.splice(pos,1);
  for(const c of crew)if(c.idx>idx)c.idx--;
  for(const f of team)if(f.casualty!=='dead' && f.c.idx>idx)f.c.idx--;
  crewDied(1);
  state.stats.crewLost++;
  syncGarrisonRoster();
}
function settleBattleFalls(b){
  const team=b.caveRun?caveRun.team:b.ours;
  const fallen=b.ours.filter(f=>f.hp<=0 && f.c.idx>0 && !f.casualty);
  if(!fallen.length)return;
  for(const f of fallen){
    f.casualty=Math.random()<.5?'dead':'wounded';
    if(f.casualty==='wounded'){
      state.battleWounds[f.c.idx]=BATTLE_RECOVERY;
      const c=crew.find(c=>c.idx===f.c.idx);
      if(c)applyBattleWound(c);
    }
  }
  // 先完成全部掷骰，再从高到低移除战死者，低位编号保持有效。
  for(const f of fallen.filter(f=>f.casualty==='dead').sort((a,b)=>b.c.idx-a.c.idx)){
    removeBattleMember(f.c.idx,team);
  }
  save();updateHUD();
}
function battleLossText(b){
  const dead=b.ours.filter(f=>f.casualty==='dead').length;
  const hurt=b.ours.filter(f=>f.casualty==='wounded').length;
  return [dead && dead+' 人战死',hurt && hurt+' 人战伤，恢复需 60 秒'].filter(Boolean).join('，');
}
