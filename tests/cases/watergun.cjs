module.exports=async({p,run,dock,shot})=>{
  await dock();
  const ids=await run(()=>{
    state.up.crew=2;
    syncMainCrewRoster();
    state.tech.researched.tactics=true;
    const random=Math.random;
    try{
      Math.random=()=>.01;
      check(rollGear(0).type==='watergun','basic drop');
      for(const tier of [1,2])check(rollGear(tier).type!=='watergun','higher tier');
      check(rollGear(0,null,1).type!=='watergun','quality floor');
    }finally{Math.random=random}
    const gear=[makeGear('watergun',4),rollGear(0,'watergun',3),makeGear('armor',0)];
    gear.forEach(addGear);
    toggleGearPanel();
    check(gear.slice(0,2).every(g=>g.rarity===0),'white only');
    check([...document.querySelectorAll('[data-eqsel]')].every(s=>s.value==='0') &&
      !crewWeapon(crew[0]) && !crewArmor(crew[0]),'default only');
    check($('gearPanel').innerText.includes('固定 1 伤害'),'stats');
    return gear.map(g=>g.id);
  });
  const button=id=>p.locator('[data-equip="'+id+'"]');
  const sailor=p.locator('[data-eqsel="'+ids[1]+'"]');
  await p.click('[data-target-for="'+ids[1]+'"]');
  await p.click('[data-target-idx="1"]');
  await shot('watergun');
  await button(ids[0]).click({timeout:3000});
  if(await sailor.inputValue()!=='1')throw Error('manual lost');
  await button(ids[1]).click({timeout:3000});
  await run(()=>{
    toggleGearPanel();
    const o=state.docked,c=captainUnit(),s=crew[1];
    check([c,s].every(u=>crewWeapon(u)?.type==='watergun'),'both equipped');
    mouse.inside=false;
    c.x=o.x;c.y=o.y;
    cam.x=c.x-80;cam.y=c.y-80;
    for(const [role,extra] of [['balanced',{}],['guard',{isRaider:true,raiderArmor:99}],['damage',{isFinal:true,isBoss:true}]]){
      state.up.tools=role==='balanced'?1:MAX_UP.tools;
      state.roles[0]=state.roles[1]=role;
      const b={...extra,hp:99,maxHp:100,x:c.x+25,y:c.y};
      o.beasts=[b];
      c.atkT=0;
      check(captainAttack() && !captainAttack() && b.hp===98,'captain '+role);
      Object.assign(s,{x:c.x,y:c.y,aboard:false,st:'fight',target:b,atkT:0,delay:0,hidden:false,hp:crewMaxHp(s)});
      updateCrew(.01);
      check(b.hp===97 && s.atkT===crewAtkCd(s),'sailor '+[role,b.hp,s.st,s.atkT]);
      check(crewHitEnemy(b,999,crewWeapon(s),s)===1,'fixed hit');
    }
    const tr=traces.at(-1);
    check(tr.water && tr.hit && musketPose(c).water,'water shot');
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    paintWaterJet(g,10,40,45,40,tr);
    const cyan=(x,y,w,h)=>g.getImageData(x,y,w,h).data.some((v,i,a)=>i%4===0&&v===85&&a[i+1]===223&&a[i+2]===255);
    check(cyan(10,38,26,5)&&cyan(41,34,10,5),'jet and splash');
    check(makeBattleTeam([s])[0].ranged,'boarding');
    save();
  });
  await p.reload();
  await run(()=>check(crewWeapon({idx:1})?.type==='watergun','saved'));
};
