function renameSailorButton(i){
  return '<button class="btnMini" data-sailor="'+i+'">改名</button>';
}
function bindSailorRename(root){
  root.querySelectorAll('[data-sailor]').forEach(b=>b.onclick=()=>{
    const profile=crewProfiles()[+b.dataset.sailor];
    if(!profile)return;
    const dialog=document.createElement('dialog');
    dialog.className='sailorRename';
    dialog.innerHTML='<form method="dialog"><label>船员姓名 <input maxlength="12" required></label> <button>确定</button> <button type="button">取消</button></form>';
    const input=dialog.querySelector('input');
    input.value=profile.name;
    input.oninput=()=>input.setCustomValidity('');
    dialog.querySelector('[type=button]').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    dialog.firstChild.onsubmit=e=>{
      const name=sanitizeCaptainName(input.value);
      if(!name||name===state.captainName||crewProfiles().some(p=>p&&p!==profile&&p.name===name)){
        e.preventDefault();
        input.setCustomValidity('请输入未被使用的姓名');
        input.reportValidity();
        return;
      }
      profile.name=name;
      save();
      renderGearPanel(true);
      if(root!==$('gearPanel'))renderGarrisonPanel();
    };
    document.body.append(dialog);
    dialog.showModal();
    input.select();
  });
}
const garrisonPortraits=new Map();
function garrisonPortrait(idx){
  const scarves=['#e8b75f','#f08464','#70cabe','#88bafa'];
  const accent=scarves[idx%scarves.length];
  if(!garrisonPortraits.has(accent)){
    const c=document.createElement('canvas');
    c.width=c.height=18;
    const g=c.getContext('2d');
    const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
    box(1,1,16,16,'#12304a');
    box(4,5,10,7,'#503629');box(5,6,8,6,'#e8a569');box(5,6,7,5,'#ffd49a');
    for(const x of [6,10])box(x,8,1,2,'#071626');
    box(5,2,8,1,'#bdd2e2');box(4,3,10,2,'#edf6ff');box(3,5,11,2,'#275776');
    box(8,4,2,2,'#e8b75f');box(5,12,8,2,accent);box(3,14,12,3,'#5482a5');
    box(6,14,6,1,'#edf6ff');box(8,14,2,2,accent);
    garrisonPortraits.set(accent,c.toDataURL());
  }
  return '<img class="guardPortrait" alt="" src="'+garrisonPortraits.get(accent)+'">';
}
function openGarrisonPanel(){
  if(!state.docked) return;
  const panel=$('garrisonPanel');
  syncGarrisonRoster();
  renderGarrisonPanel();
  panel.querySelector('.closeX').onclick=()=>panel.close();
  panel.onkeydown=e=>e.stopPropagation();
  panel.onclose=()=>{ updateDockPanel(true); updateMobileHud(); };
  panel.showModal();
  panel.scrollTop=0;
  updateMobileHud();
}
function renderGarrisonPanel(){
  const o=state.docked, list=$('garrisonRoster');
  const posts=o.buildings.map((b,i)=>isProductionPost(b) ? '#'+(i+1)+' '+BUILDINGS[b.type].name+' Lv.'+(b.level||1) : '');
  const full=state.gear.length>=GEAR_CAP;
  const gearOptions={};
  for(const slot of ['weapon','armor']){
    gearOptions[slot]=state.gear.filter(g=>g.slot===slot).map(g=>
      '<option value="'+escapeCaptainHtml(g.id)+'">'+escapeCaptainHtml(g.name+' · '+gearStatText(g))+'</option>').join('');
  }
  function slotRow(g,slot,label){
    const item=equipOf(g,slot);
    return '<div class="garrisonSlot"><span>'+label+' · '+(item?escapeCaptainHtml(item.name):'空')+'</span>'+
      '<select aria-label="'+label+'" data-gslot="'+slot+'" '+(gearOptions[slot]?'':'disabled')+'>'+
      '<option value="">'+(gearOptions[slot]?'选择'+label:'库中暂无'+label)+'</option>'+gearOptions[slot]+'</select>'+
      (item?'<button class="btnMini" data-goff="'+slot+'" '+(full?'disabled':'')+'>卸下</button>':'')+'</div>';
  }
  list.innerHTML='<div class="sectionTitle">'+escapeCaptainHtml(o.name)+' · '+o.garrison+' 人驻守</div>'+
    (!o.garrison ? '<div class="tip">本岛暂无驻守船员。请在岛屿面板选择「留1人驻守」。</div>' :
    (o.pirateBase?'<div class="tip">驻守者自动翻找宝藏。战斗、休整和维修优先。</div>':'<div class="tip">自动分配生产与巡逻。改派已有人负责的建筑，原负责人将回到自动。战斗、休整和维修优先。</div>')+
    (full?'<div class="tip">装备库已满，腾出空位后才能卸下。</div>':'')+
    o.garrisonCrew.map((g,i)=>{
      const post=g.repair?.building || g.post || g.assignment;
      const duty=o.pirateBase?"":posts[o.buildings.indexOf(post)] || (g.patrol?'巡逻':'');
      return '<div class="card compactCard" data-guard="'+i+'"><div class="cardArt">'+garrisonPortrait(g.idx)+'</div>'+
        '<div class="compactSummary"><strong class="cardTitle">'+escapeCaptainHtml(g.name)+'</strong>'+renameSailorButton(g.idx)+'<span class="tag ok">'+garrisonDuty(g)+'</span>'+
        (duty && duty!==garrisonDuty(g)?'<span class="lvTag">'+duty+'</span>':'')+
        '<div class="chips"><span class="chip">攻击 '+crewAtk(g)+'</span><span class="chip">生命 '+Math.ceil(g.hp)+' / '+crewMaxHp(g)+'</span><span class="chip">护甲 '+crewDefense(g)+'</span></div></div>'+
        '<div class="guardControls">'+
        (o.pirateBase?"":'<label>岗位 <select data-gpost><option value="auto">自动</option>'+
        '<option value="patrol" '+(g.assignment==='patrol'?'selected':'')+'>巡逻</option>'+
        posts.map((name,j)=>name?'<option value="'+j+'" '+(g.assignment===o.buildings[j]?'selected':'')+'>'+name+'</option>':'').join('')+
        '</select></label>')+
        slotRow(g,'weapon','武器')+slotRow(g,'armor','护甲')+'</div></div>';
    }).join(''));
  bindSailorRename(list);
  list.querySelectorAll('[data-guard]').forEach(row=>{
    const g=o.garrisonCrew[+row.dataset.guard];
    if(!o.pirateBase) row.querySelector('[data-gpost]').onchange=({target})=>{
      setGarrisonDuty(o,g,target.value==='auto'?null:target.value==='patrol'?'patrol':o.buildings[+target.value]);
      renderGarrisonPanel();
    };
    row.querySelectorAll('[data-gslot]').forEach(s=>s.onchange=()=>{
      const item=state.gear.find(x=>x.id===s.value && x.slot===s.dataset.gslot);
      if(item && equipGear(item,g.idx)) renderGarrisonPanel();
    });
    row.querySelectorAll('[data-goff]').forEach(b=>b.onclick=()=>{
      if(state.gear.length<GEAR_CAP) unequipGear(g.idx,b.dataset.goff);
      renderGarrisonPanel();
    });
  });
}

function refreshShipGearPanel(){
  const panel=$('gearPanel'),scroll=panel.scrollTop;
  updateHUD();
  renderGearPanel(true);
  panel.scrollTop=scroll;
}
// UI suggestion only. Ties keep the earlier roster position.
function defaultGearTarget(g){
  const captain=state.equip[0],n=crewCount();
  if(n<=1||(!captain?.weapon&&!captain?.armor))return 0;
  if(g.slot==='weapon'&&(!captain.weapon||g.rarity>captain.weapon.rarity))return 0;
  let best=1;
  const quality=i=>state.equip[i]?.[g.slot]?.rarity??-1;
  for(let i=2;i<n;i++){
    if(quality(i)<quality(best)||(quality(i)===quality(best)&&combatPower(i)<combatPower(best)))best=i;
  }
  return best;
}
function renderGearPanel(force){
  ensureProfiles();
  const profiles=crewProfiles();
  const sailorLabel=i=>profiles[i]?escapeCaptainHtml(profiles[i].name):'船员 '+(i+1);
  const posts=crewAssignments();
  const sig = JSON.stringify(state.items) + itemSlots() + JSON.stringify(state.gear) + JSON.stringify(state.equip) +
    JSON.stringify(state.shipGear) + JSON.stringify(state.shipEquip) +
    state.up.crew + totalGarrison() + ships.length + state.up.tools + JSON.stringify(state.roles) + hasTech('tactics') + '|' + state.captainName + JSON.stringify(posts)+JSON.stringify(profiles.map(p=>p?.name));
  if(!force && $('gearPanel')._uiPointerDown) return;
  if(!force && sig === gearSig) return;
  gearSig = sig;
  const n = crewCount();
  const top=availableFighters().slice(0,5).map(f=>f.idx);
  const powerLabel=i=>escapeCaptainHtml(posts[i]||'随船')+' · 战力 '+combatPower(i);
  const gearName = g => g ? '<span style="color:' + RARITIES[g.rarity].color + '">' +
    g.icon + ' ' + g.name + '</span>' : '<span style="color:#5a6a7a">无</span>';
  let crewRows = '';
  for(let i=0;i<n;i++){
    const e = state.equip[i] || {};
    const w = e.weapon, a = e.armor;
    crewRows += '<div class="crewRow">' +
      '<div class="crewLine1"><b>' + (i === 0 ? escapeCaptainHtml(captainDisplayName()) : sailorLabel(i)) + '</b> · '+powerLabel(i)+(top.includes(i)?' · 接舷':'')+
        ' · 攻击 ' + crewAtk({idx:i}) +
        ' · 生命 ' + crewMaxHp({idx:i}) +
        ' · 护甲 ' + crewDefense({idx:i}) + (w ? ' · ⚔战斗型' : '') + (i === 0 ? ' <button class="btnMini" data-renamecap="1" title="给船长改名字">改名</button>' : profiles[i]?renameSailorButton(i):'') + '</div>' +
      '<div class="crewLine2">武器：' + gearName(w) + ' · 护甲：' + gearName(a) +
        (w ? ' <button class="btnMini" data-unequip="' + i + ':weapon">卸下武器</button>' : '') +
        (a ? ' <button class="btnMini" data-unequip="' + i + ':armor">卸下护甲</button>' : '') +
      '</div>' + (hasTech('tactics')?'<div class="crewLine2">战术分工：<select data-role="'+i+'">'+
        [['balanced','均衡'],['guard','🛡 抗伤（生命/防御，吸引敌人）'],['damage','⚔ 输出（攻击+20%）']].map(r=>'<option value="'+r[0]+'"'+(crewRole({idx:i})===r[0]?' selected':'')+'>'+r[1]+'</option>').join('')+'</select></div>':'')+'</div>';
  }
  // 同一次打开面板期间只保留手动改过的选项。
  const manual=new Map();
  for(const sel of $('gearPanel').querySelectorAll('[data-eqsel][data-manual]')){
    if(+sel.value<n)manual.set(sel.dataset.eqsel,sel.value);
  }
  const crewOptions = Array.from({length: n}, (_, i) =>
    '<option value="' + i + '">' + (i === 0 ? escapeCaptainHtml(captainDisplayName()) : sailorLabel(i)) + ' · '+powerLabel(i)+'</option>').join('');
  const discardButton=(kind,id)=>'<button class="btnMini" data-'+kind+'-discard="'+id+'" title="永久丢弃，不返还资源" '+
    'style="min-width:6em;min-height:40px;color:#ff8f8f;border-color:#ff8f8f">丢弃</button>';
  const cards = state.gear.map(g => {
    const r = RARITIES[g.rarity];
    return '<div class="gearCard' + (r.glow ? ' glow' : '') + '" style="--rar:' + r.color + '">' +
      '<span class="gico">' + g.icon + '</span>' +
      '<span><span class="gname">' + g.name + '</span> ' +
      '<span style="color:' + r.color + ';font-size:.8em">[' + r.name + ']</span><br>' +
      '<span class="gstat">' + gearStatText(g) + '</span></span>' +
      '<span class="gearAssign">' +
      (n > 0 ? ('<select data-eqsel="' + g.id + '">' + crewOptions + '</select>' +
        '<button class="btnMini" data-equip="' + g.id + '">装备</button>') :
        '<span class="tip">无空闲船员</span>') +
      discardButton('gear',g.id)+
      '</span></div>';
  }).join('');
  // 船体装备槽与船用装备库
  const sgName = g => g ? '<span style="color:' + RARITIES[g.rarity].color + '">' +
    g.icon + ' ' + g.name + '</span>' : '<span style="color:#5a6a7a">空</span>';
  const slotRows = [['shipcannon', '💣 火炮位'], ['plate', '⛨ 钢板位'], ['sails', '⛵ 帆位']].map(([slot, label]) => {
    const g = shipEquipOf(slot);
    return '<div class="crewRow"><div class="crewLine1"><b>' + label + '</b> · ' + SHIP_GEAR_TYPES[slot].name + '</div>' +
      '<div class="crewLine2">' + sgName(g) +
      (g ? ' <span class="gstat">' + shipGearStatText(g) + '</span> <button class="btnMini" data-sunequip="' + slot + '">卸下</button>' : '') +
      '</div></div>';
  }).join('');
  const sgCards = state.shipGear.map(g => {
    const r = RARITIES[g.rarity];
    const equipped = state.shipEquip[g.slot] === g.id;
    return '<div class="gearCard' + (r.glow ? ' glow' : '') + '" style="--rar:' + r.color + '">' +
      '<span class="gico">' + g.icon + '</span>' +
      '<span><span class="gname">' + g.name + '</span> ' +
      '<span style="color:' + r.color + ';font-size:.8em">[' + r.name + ']</span><br>' +
      '<span class="gstat">' + SHIP_GEAR_TYPES[g.slot].name + ' · ' + shipGearStatText(g) + '</span></span>' +
      '<span class="gearAssign">' +
      (equipped ? '<span class="tag ok">已装备</span>' : '<button class="btnMini" data-sequip="' + g.id + '">装备</button>') +
      discardButton('ship-gear',g.id)+
      '</span></div>';
  }).join('');
  const rosterScroll=$('crewRoster')?.scrollTop||0;
  $('gearPanel').innerHTML =
    '<button class="closeX" id="gearClose">×</button>' +
    '<h3>⚔ 装备库与船员配装<span class="panelHint">G / Esc</span></h3>' +
    '<div class="tip">在船 ' + activeCrew() + ' 人 · 装备库 ' + state.gear.length + '/' + GEAR_CAP +
      ' · 工具伤害+武器攻击，护甲提高生命并减伤</div>' +
    '<div class="tip dim">💜 遗物（如海妖之心、风行之靴等）是<b>被动宝物，拿到即自动生效</b>，不放进这个装备背包里；按 U 在「遗物」栏可查看具体效果。</div>' +
    '<div class="sectionTitle">随身道具 '+itemCount()+' / '+itemSlots()+'</div>' +
    Object.entries({medkit:'药包',keg:'火药桶',fixkit:'修理包'}).map(([k,label])=>
      '<div class="cardHead"><span>'+label+' × '+state.items[k]+'</span><button style="min-height:40px" data-discard="'+k+'" '+(state.items[k]?'':'disabled')+'>丢弃1个</button></div>'
    ).join('') +
    '<div class="sectionTitle">全员配装 · '+n+' 人</div><div class="tip">接舷自动选择随船战力最高的 5 人。驻守与货船岗位随调配更新。</div>' +
    '<div id="crewRoster" tabindex="0" aria-label="全员配装">'+crewRows+'</div>' +
    '<div class="sectionTitle">🚢 船体装备</div>' +
    '<div class="tip" id="shipStats">耐久上限 '+maxHp()+' · 减伤 '+shipPlateDef()+
      ' · 航速 '+maxSpeed().toFixed(1)+' · '+(state.up.cannon?'炮击 '+cannonDmg()+' · 冷却 '+cannonCd().toFixed(2)+' 秒':'未安装船炮')+'</div>'+
    slotRows +
    '<div class="sectionTitle">船用装备库（' + state.shipGear.length + '/' + SHIP_GEAR_CAP + '）</div>' +
    (sgCards || '<div class="tip">暂无船用装备。打开宝箱、探索洞穴、远洋商船购买可获得。</div>') +
    '<div class="sectionTitle">未装备的装备（' + state.gear.length + '/' + GEAR_CAP + '）</div>' +
    (cards || '<div class="tip">暂无装备。探索洞穴、打开海盗/海怪宝箱，或建造铁匠铺/武器铺打造。</div>') +
    '<div class="tip dim">已沉货船 ' + (state.stats.shipsLost || 0) +
    ' · 损失船员 ' + (state.stats.crewLost || 0) +
    ' · 潮汐密钥 ' + trophyCount() + '/4</div>';
  $('crewRoster').scrollTop=rosterScroll;
  // 确认仅属于本次渲染的这一张卡片。换装、重新开面板时不继承。
  let pendingDiscard=null,discardScroll=0;
  function cancelDiscard(){
    if(pendingDiscard) pendingDiscard.textContent='丢弃';
    pendingDiscard=null;
  }
  $('gearPanel').onscroll=()=>{
    if(pendingDiscard?.hasAttribute('data-ship-gear-discard')&&$('gearPanel').scrollTop!==discardScroll)cancelDiscard();
  };
  $('gearPanel').querySelectorAll('[data-ship-gear-discard]').forEach(b=>{
    b.onblur=cancelDiscard;
    b.onkeydown=e=>{if(e.repeat&&e.key==='Enter')e.preventDefault()};
  });
  $('gearPanel').querySelectorAll('[data-gear-discard],[data-ship-gear-discard]').forEach(b=>b.onclick=()=>{
    if(!gearOpen || !b.isConnected) return;
    if(pendingDiscard!==b){
      cancelDiscard();
      pendingDiscard=b;
      discardScroll=$('gearPanel').scrollTop;
      b.textContent='确认丢弃';
      return;
    }
    cancelDiscard();
    const shipId=b.dataset.shipGearDiscard;
    if(shipId!==undefined){
      const index=state.shipGear.findIndex(g=>g.id===shipId);
      if(index<0)return;
      const gear=state.shipGear[index];
      if(state.shipEquip[gear.slot]===shipId)unequipShipGear(gear.slot);
      state.shipGear.splice(index,1);
      toast('已丢弃 '+gear.name);
      save();refreshShipGearPanel();
      return;
    }
    const id=b.dataset.gearDiscard;
    const i=state.gear.findIndex(g=>g.id===id);
    if(i<0 || Object.values(state.equip).some(e=>e?.weapon?.id===id || e?.armor?.id===id)) return;
    const [removed]=state.gear.splice(i,1);
    toast('已丢弃 '+removed.name);
    save(); updateHUD(); renderGearPanel(true);
  });
  $('gearPanel').querySelectorAll('[data-discard]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.discard;
    if(!(state.items[k]>0)) return;
    state.items[k]--;
    toast('已丢弃 1 个'+({medkit:'药包',keg:'火药桶',fixkit:'修理包'})[k]);
    save();updateHUD();renderGearPanel(true);
  });
  $('gearPanel').querySelectorAll('select[data-eqsel]').forEach((sel,i)=>{
    const id=sel.dataset.eqsel;
    sel.value=manual.get(id)??defaultGearTarget(state.gear[i]);
    if(manual.has(id))sel.dataset.manual='1';
    sel.onchange=()=>{cancelDiscard();sel.dataset.manual='1'};
  });
  $('gearPanel').querySelectorAll('button[data-equip]').forEach(b => b.onclick = () => {
    const g = state.gear.find(x => x.id === b.dataset.equip);
    const sel = $('gearPanel').querySelector('select[data-eqsel="' + b.dataset.equip + '"]');
    if(g && sel) equipGear(g, +sel.value);
  });
  $('gearPanel').querySelectorAll('button[data-sequip]').forEach(b => b.onclick = () => {
    const g = state.shipGear.find(x => x.id === b.dataset.sequip);
    if(g){equipShipGear(g);refreshShipGearPanel()}
  });
  $('gearPanel').querySelectorAll('button[data-sunequip]').forEach(b => b.onclick = () => {
    unequipShipGear(b.dataset.sunequip);refreshShipGearPanel();
  });
  $('gearPanel').querySelectorAll('button[data-unequip]').forEach(b => b.onclick = () => {
    const parts = b.dataset.unequip.split(':');
    unequipGear(+parts[0], parts[1]);
  });
  bindSailorRename($('gearPanel'));
  $('gearPanel').querySelectorAll('button[data-renamecap]').forEach(b => b.onclick = () => openCaptainNameModal(true));
  $('gearPanel').querySelectorAll('select[data-role]').forEach(s=>s.onchange=()=>{state.roles[s.dataset.role]=s.value;save();renderGearPanel(true);if(state.docked)syncMainCrewRoster()});
  $('gearClose').onclick = () => toggleGearPanel();
}

