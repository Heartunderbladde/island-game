// 四枚潮汐密钥沿用原存档 ID。洞穴守卫不参与海上遭遇。
const MONSTER_TYPES = [
  {id: 'kraken',    name: '深海巨章', trophy: '巨章吸盘',   hp: 230, dmg: 16, speed: 36, color: '#2a6a4a'},
  {id: 'leviathan', name: '利维坦',   trophy: '利维坦之牙', hp: 300, dmg: 19, speed: 38, color: '#3a5a8a'},
  {id: 'serpent',   name: '幽灵海蛇', trophy: '海蛇毒牙',   hp: 800, dmg: 9, youngHp:28, youngDmg:3, stars: '★',   caveTarget: [2800, 9500]},
  {id: 'crab',      name: '远古巨蟹', trophy: '巨蟹巨螯',   hp: 960, dmg: 8, youngHp:40, youngDmg:4, stars: '★★★', caveTarget: [13200, 9500]}
];
// 保留原选岛顺序和地图随机流，普通洞口由自然岛布局单独预留。
function setupGuardianCaves(islands,startingIsland){
  for(const guardian of MONSTER_TYPES){
    if(!guardian.caveTarget) continue;
    const [x,y]=guardian.caveTarget;
    const distance=o=>Math.hypot(o.x-x,o.y-y);
    const ring=guardian.id==='serpent'?2:3;
    const o=islands.filter(i=>i!==startingIsland && !i.boss && !i.pirateBase && !i.guardian && (!i.ring || i.ring===ring))
      .sort((a,b)=>Number(a.cave)-Number(b.cave) || distance(a)-distance(b))[0];
    o.guardian=guardian;
    o.cave=true;
    o.name=guardian.name+'洞 · '+o.name;
  }
}
function chooseGuardianParty(o){
  if(caveRun || boarding || !o.guardian || state.trophies[o.guardian.id] || rally.active || state.docked!==o) return;
  showCaveParty(o,'guardian');
}
function chooseCaveParty(o){
  if(!o?.cave || o.caveExplored || o.caveCd>0 || caveRun || boarding || rally.active || state.docked!==o)return;
  showCaveParty(o,'explore');
}
function showCaveParty(o,mode){
  // 岸上遇袭后可能有空缺编号，出战前按现有随船名单对齐。
  if(crew.some((c,i)=>c.idx!==i))syncMainCrewRoster();
  const dialog=$('partyDialog');
  if(dialog.open)return;
  const exploring=mode==='explore';
  dialog.dataset.mode=mode;
  $('guardianBrief').hidden=exploring;
  $('exploreBrief').hidden=!exploring;
  resetInputState();
  $('partyHeading').textContent=exploring?'普通洞穴探索 · 选择探险队':'挑战守卫 · '+o.guardian.name+' '+o.guardian.stars+' · 选择出战船员';
  const eligible=availableFighters().filter(({idx})=>{
    const c=crew.find(person=>person.idx===idx);
    return c && c.hp>0 && !c.hidden && !['down','injured','explore'].includes(c.st);
  });
  $('partyList').innerHTML=eligible.map(({idx,power},i)=>{
    const name=idx===0?escapeCaptainHtml(captainDisplayName()):'船员 '+(idx+1);
    const c={idx};
    return '<label><input type="checkbox" value="'+idx+'" '+(i<5?'checked':'')+'><span><b>'+name+
      ' · 战力 '+power+'</b><br>'+crewRoleLabel(c)+' · '+(crewWeapon(c)?.name||'空手')+' · '+(crewArmor(c)?.name||'无护甲')+'</span></label>';
  }).join('') || '<p>暂无可出战船员。'+[
    crew.some(c=>c.st==='injured'||c.st==='down'||c.hp<=0)&&'有船员受伤，请等待恢复。',
    crew.some(c=>c.st==='explore')&&'有船员仍在洞中。',
    crew.some(c=>c.hidden)&&'有船员尚未上岸。'
  ].filter(Boolean).join('')+'请返回岛屿后重试。</p>';
  const inputs=Array.from($('partyList').querySelectorAll('input'));
  function refresh(){
    const chosen=inputs.filter(i=>i.checked);
    inputs.forEach(i=>i.disabled=!i.checked && chosen.length>=5);
    $('partyFight').disabled=!chosen.length || chosen.length>5;
    $('partyFight').textContent=(exploring?'开始探索 · ':'进入洞穴挑战守卫 · ')+chosen.length+'/5';
    return chosen.map(i=>({idx:Number(i.value)}));
  }
  $('partyList').onchange=refresh;
  $('partyCancel').onclick=()=>dialog.close();
  $('partyFight').onclick=()=>{
    const team=refresh();
    if(!dialog.open || dialog.dataset.mode!==mode || team.length<1 || team.length>5 || state.docked!==o || boarding || caveRun || rally.active) return;
    if(exploring ? (!o.cave || o.caveExplored || o.caveCd>0) : state.trophies[o.guardian.id])return;
    dialog.close();
    if(exploring)return startCaveRun(o,team);
    const guardian=o.guardian;
    const enemies=[0,1,2].map(i=>{
      const boss=i===1,hp=boss?guardian.hp:guardian.youngHp;
      return {side:1,guardian:boss?guardian.id:null,offspring:boss?null:guardian.id,
        hp,maxHp:hp,atk:boss?guardian.dmg:guardian.youngDmg,
        x:i===0?220:boss?211:184,y:formationY(i,3),range:i===0?38:10,ranged:i===0,speed:boss?12:15,
        cd:boss?1.3:1,atkT:.4,flash:0,lunge:0};
    });
    boarding={cave:o,ours:makeBattleTeam(team),enemies,orders:[],intro:.7,t:0,shots:[],texts:[],result:null,resultT:0};
    $('wrap').inert=true;
    $('caveBackdrop').hidden=false;
    $('dockPanel').style.display='none';
    updateCaveMedkit();
    drawBoarding(0);
  };
  refresh();
  dialog.showModal();
}
function finishGuardianFight(win){
  const o=boarding.cave;
  settleBattleFalls(boarding);
  const losses=battleLossText(boarding);
  boarding=null;
  updateCaveMedkit();
  $('wrap').inert=false;
  $('caveBackdrop').hidden=true;
  if(win){
    const point=islandShorePoint(o,boat.x,boat.y,28);
    grantGuardianTrophy({type:o.guardian},point.x,point.y);
    updateQuests();
  }else{
    crewSlowT=Math.max(crewSlowT,10);
    banner('队伍撤回，行动减速 10 秒。调整配装后可重新挑战。');
  }
  if(losses)banner((win?'守卫已击败。':'队伍撤回，减速 10 秒。')+losses);
  $('dockPanel').style.display='block';
  updateDockPanel(true);updateHUD();save();
}
