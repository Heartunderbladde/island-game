module.exports=async({run,p,shot})=>{
  await run(()=>{
    const summon=id=>{
      const lair=bossLairs.find(l=>l.type.id===id);
      Object.assign(boat,{x:lair.x,y:lair.y,vx:0,vy:0,hp:maxHp()});
      monster=null;
      check(spawnSeaBoss(id),'summon '+id);
      Object.assign(monster,{state:'active',target:boat,targetIsBoat:true});
      monsterSkills(monster,.01);
      check(monster.skills[0].ready===2.49,'opening cooldown');
      monsterSkills(monster,2.5);
      return monster;
    };
    const levi=summon('leviathan');
    check(levi.skills.map(s=>s.id).join()==='charge,storm,waveLine,waterJets,submerge','water skills');
    updateZones(1.3);
    check(levi.charge,'leviathan still charges');
    clearBossFx();
    const m=summon('kraken'),sk=m.skills[0],hp=boat.hp;
    check(m.skills.map(s=>s.id).join()==='tentacleGrab,shockRings,vortex,inkFan' &&
      sk.ready===17 && !m.charge,'kraken loadout');
    const z=bossZones[0];
    check(z.grabTarget===boat && z.t===1.5 && z.x===boat.x,'stationary warning');
    keys.KeyD=true;
    for(let i=0;i<31;i++){updateBoat(.05);updateZones(.05)}
    keys.KeyD=false;
    check(z.fired && !z.caught && boat.hp===hp && !boatStatus.rootT,'dodge by sailing');
    updateZones(.4);
    m.hp=m.maxHp/2;sk.ready=.01;
    monsterSkills(m,.02);
    check(sk.ready===17*.8 && bossZones.length===1,'enraged cooldown');
    updateZones(1.49);
    check(hp===boat.hp && !boatStatus.rootT,'warning harmless');
    updateZones(.02);
    check(boat.hp===hp-5 && !boat.leak && boatStatus.rootT===.95 && maxSpeed()===0,'single gentle catch');
    updateZones(.22);
    updateBoatStatus(.22);
    cam.x=boat.x-viewW()/2;cam.y=boat.y-viewH()/2;
    render(3);
    window.grabRaf=requestAnimationFrame;
    window.requestAnimationFrame=()=>0;
  });
  await shot('kraken-grab');
  await run(()=>{
    window.requestAnimationFrame=window.grabRaf;
    const hp=boat.hp,m=monster;
    updateZones(.8);updateBoatStatus(.8);
    check(boat.hp===hp && maxSpeed()>0 && !bossZones.length,'release without extra damage');
    const cargo={x:boat.x,y:boat.y,hp:50,leak:true,alertT:2};
    ships.push(cargo);m.target=cargo;
    fireMonsterSkill(m,'tentacleGrab');m.target=boat;
    updateZones(1.51);
    check(cargo.hp===46 && boat.hp===hp && !boatStatus.rootT,'only original cargo');
    ships.pop();
    fireMonsterSkill(m,'tentacleGrab');
    startBossLeash(m);
    check(!bossZones.length && !boatStatus.rootImmT && !m.skills,'leash cancels attacks');
    m.target=boat;fireMonsterSkill(m,'tentacleGrab');
    save();
  });
  await p.reload();
  await run(()=>check(!bossZones.length && !boatStatus.rootT,'no persisted grip'));
};
