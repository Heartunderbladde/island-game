function crewEquipIdx(c){ return c && typeof c.idx === 'number' ? c.idx : null; }
function equipOf(c, slot){
  const idx = crewEquipIdx(c);
  if(idx === null) return null;
  const e = state.equip[idx];
  return e ? (e[slot] || null) : null;
}
function crewWeapon(c){ return equipOf(c, 'weapon'); }
function isRangedWeapon(w){ return w?.type==='musket'||w?.type==='watergun'; }
function crewArmor(c){ return equipOf(c, 'armor'); }
function crewRole(c){const r=c&&state.roles[c.idx];return hasTech('tactics')&&['guard','damage'].includes(r)?r:'balanced'}
function crewRoleLabel(c){return {guard:'🛡抗伤',damage:'⚔输出',balanced:'均衡'}[crewRole(c)]}
function crewMaxHp(c){ const a = crewArmor(c); return CREW_HP + (a ? a.hp : 0)+(crewRole(c)==='guard'?14:0); }
function crewDefense(c){ const a = crewArmor(c); return (a ? a.def : 0)+(crewRole(c)==='guard'?2:0); }
function crewAtkRange(c){ const w = crewWeapon(c); return w ? w.range : 6; }
function crewAtkCd(c){ const w = crewWeapon(c); return w ? w.cd : 0.8; }
function crewAtk(c){
  const w=crewWeapon(c);
  if(w?.type==='watergun')return 1;
  const raw=crewDmg()+(w?w.atk:0),role=crewRole(c);
  return Math.max(1,Math.round(raw*(role==='damage'?1.2:role==='guard' ? 0.75 : 1)));
}
// Rank by expected weapon output and survivability, with the original slot as tie-break.
function combatPower(idx){
  const c={idx};
  return Math.round(10*crewAtk(c)/crewAtkCd(c)+crewMaxHp(c)+4*crewDefense(c)+crewAtkRange(c)/8);
}
function availableFighters(){
  return Array.from({length:activeCrew()},(_,idx)=>({idx,power:combatPower(idx)}))
    .filter(f=>!state.battleWounds[f.idx] && (f.idx!==0 || captainRestLeft===null))
    .sort((a,b)=>b.power-a.power || a.idx-b.idx);
}
function crewAssignments(){
  const labels=Array.from({length:activeCrew()},(_,i)=>state.battleWounds[i]?'战伤恢复中':'随船');
  for(const o of islands) for(let i=0;i<o.garrison;i++){
    const g=o.garrisonCrew?.[i];
    labels.push('驻守'+(g?' · '+garrisonDuty(g):'')+' · '+o.name);
  }
  for(const ship of ships) for(let i=0;i<ship.crew;i++) labels.push('货船 · '+ship.name);
  return labels;
}
function equippedPeople(){
  return crew.concat(islands.flatMap(o=>o.garrisonCrew||[]));
}
function equipGear(gear, crewIdx){
  if(!gear || crewIdx === null || crewIdx === undefined) return false;
  if(!Number.isInteger(crewIdx) || crewIdx<0 || state.up.crew < crewIdx+1) return false;
  const gi = state.gear.indexOf(gear);
  if(gi < 0) return false;
  state.gear.splice(gi, 1);
  state.equip[crewIdx] = state.equip[crewIdx] || {};
  const old = state.equip[crewIdx][gear.slot];
  if(old) state.gear.push(old);
  state.equip[crewIdx][gear.slot] = gear;
  rememberEquipment(crewIdx,gear);
  if(gear.slot === 'armor'){
    const delta = gear.hp - (old ? old.hp : 0);
    for(const c of equippedPeople()){
      if(c.idx === crewIdx && c.hp > 0)
        c.hp = Math.max(1, Math.min(crewMaxHp(c), c.hp + delta));
    }
  }
  updateCaptainRest(0);
  save(); updateHUD(); renderGearPanel(true);
  return true;
}
function unequipGear(crewIdx, slot){
  const e = state.equip[crewIdx];
  if(!e || !e[slot]) return;
  if(state.gear.length < GEAR_CAP) state.gear.push(e[slot]);
  else state.res.wood += 12;
  delete e[slot];
  if(!Object.keys(e).length) delete state.equip[crewIdx];
  if(slot === 'armor'){
    for(const c of equippedPeople()){
      if(c.idx === crewIdx) c.hp = Math.min(c.hp, crewMaxHp(c));
    }
  }
  updateCaptainRest(0);
  save(); updateHUD(); renderGearPanel(true);
}

