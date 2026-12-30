// 旧→新 HP/单击：礁鲨 10/3→13/4，盲鳗 12/2→15/3，海蛇 730/11→800/9，巨蟹 1200/15→960/8。
// 5 人绿装挑战两座守卫洞，子嗣各 2 只（海蛇 28/3，巨蟹 40/4），另保留高装巨蟹回归。
// 巨章 96/12→230/16（环 5→8、漩涡 2→3、墨 3→5），利维坦 108/13→300/19（浪 9→14、水柱 6→10）。
// 深渊 1800→2160，近战 13/15/17→15/17/19，巨浪 12/14/16→13/15/17，环与水柱 10→14。
module.exports=async({p,width})=>{
  const results=[];
  for(const [id,n,rarity] of [['serpent',4,1],['serpent',5,1],['crab',5,1],['crab',5,3],['crab',4,1]]){
    results.push(await p.evaluate(({id,n,rarity})=>{
      closePrologue();tutorial.active=false;tutorial.done=true;updateTutorialUI();
      suppressSave=true;Math.random=seededRandom(88);
      state.up.tools=12;state.up.crew=n;
      state.tech.researched.engineering=true;
      const o=nearIsl=islands.find(o=>o.guardian?.id===id);
      for(let i=0;i<n;i++)state.equip[i]={weapon:makeGear('sword',rarity),armor:makeGear('armor',rarity)};
      toggleDock();chooseGuardianParty(o);$('partyFight').click();
      const fight=boarding,boss=fight.enemies[1];
      check(fight.ours.length===n && fight.ours.some(f=>f.c.idx===0) && fight.ours.every(f=>
        crewRole(f.c)==='balanced' && crewWeapon(f.c).rarity===rarity && crewArmor(f.c).rarity===rarity),
        'captain included, no extra roles or fighters');
      check(!Object.keys(state.relics).length&&!itemCount(),'no buffs');
      for(let i=0;i<960&&!fight.result;i++)updateBoarding(.05);
      check(!!fight.result,'actual result');
      check(fight.result===(n===4?'lose':'win'),id+' '+n+' '+fight.result+' '+boss.hp);
      if(rarity===1 && n===5)check(fight.t>18 && fight.t<45 && fight.ours.some(f=>f.hp<f.maxHp/2),'guardian pressure');
      return [id,n,rarity,boss.maxHp,boss.atk,fight.result,+fight.t.toFixed(2),boss.hp];
    },{id,n,rarity}));
    await p.reload();
  }
  if(results[2][6]<=results[1][6])throw Error('crab too easy');
  results.push(...await p.evaluate(()=>{
    closePrologue();tutorial.active=false;tutorial.done=true;updateTutorialUI();
    Math.random=seededRandom(88);suppressSave=true;
    const sea=(id,level)=>{
      const type=[...NORMAL_MONSTERS,...MONSTER_TYPES].find(q=>q.id===id);
      const lair=bossLairs.find(q=>q.type===type);
      const boss=!!lair;
      if(boss)for(const k of ['engineering','ballistics','tactics','cartography'])state.tech.researched[k]=true;
      Object.assign(state.up,{cannon:level,hull:boss?8:1,sail:boss?8:1});
      state.shipEquip=boss?{shipcannon:makeShipGear('shipcannon',3),plate:makeShipGear('plate',3),sails:makeShipGear('sails',3)}:{};
      state.shipGear=Object.values(state.shipEquip);
      for(const k in state.shipEquip)state.shipEquip[k]=state.shipEquip[k].id;
      Object.assign(boat,{x:lair?.x||WORLD_W/2,y:lair?.y||WORLD_H/2,hp:maxHp(),leak:false,vx:0,vy:0});
      cannonT=0;cannonballs.length=0;
      if(boss)spawnSeaBoss(id);else spawnMonster(boat,type);
      let m=monster,n=0,fired=0,hits=0,skills=0,hp=m.hp,min=boat.hp;
      const dt=.025;
      for(;n<4000&&monster;n++){
        const dx=boat.x-m.x,dy=boat.y-m.y,d=Math.hypot(dx,dy)||1;
        if(m.state==='active'){
          const a=Math.atan2(boat.y-m.homeY,boat.x-m.homeX);
          if(boss){
            const angle=Math.hypot(boat.y-m.homeY,boat.x-m.homeX)>220?a+1.8:Math.atan2(dy,dx)+(d>100?1.25:.7);
            keys.a=Math.cos(angle)<-.38;keys.d=Math.cos(angle)>.38;
            keys.w=Math.sin(angle)<-.38;keys.s=Math.sin(angle)>.38;
            if(d>120)keys.a=keys.d=keys.w=keys.s=false;
            Object.assign(keys,{ArrowLeft:keys.a,ArrowRight:keys.d,ArrowUp:keys.w,ArrowDown:keys.s,KeyA:keys.a,KeyD:keys.d,KeyW:keys.w,KeyS:keys.s});
            updateBoat(dt);
          }
          Object.assign(mouse,{wx:m.x,wy:m.y,inside:true});
          if(cannonT<=0&&d<150){fireCannon();fired++}
        }
        updateMonster(dt);updateZones(dt);updateRings(dt);updateVortexes(dt);updateShots(dt);updateCannonballs(dt);
        if(m.hp<hp){hits++;hp=m.hp}
        min=Math.min(min,boat.hp);
        if(m.skills)skills=Math.max(skills,m.skills.filter(s=>s.ready>6).length);
        if(boat.hp<=0||boat.hp>min||m.state==='leash')break;
      }
      check(m.hp<=0&&min>0&&hits>0&&!monster,id+' outcome '+m.hp+' '+min+' '+hits);
      if(boss)check(state.trophies[id]&&skills>0&&hits>20&&n*dt>14,'real boss pressure '+[id,skills,min,hits,n*dt]);
      return [id,type.hp,type.dmg,min,fired,hits,+(n*dt).toFixed(3)];
    };
    return [sea('shark',1),sea('eel',1),sea('kraken',10),sea('leviathan',10)];
  }));
  await p.reload();
  results.push(await p.evaluate(()=>{
    closePrologue();tutorial.active=false;tutorial.done=true;updateTutorialUI();
    suppressSave=true;Math.random=seededRandom(88);
    for(const k in TECHS)state.tech.researched[k]=true;
    for(const o of islands.filter(i=>!i.pirateBase&&!i.boss).slice(0,6))
      o.buildings.push(ensureBuildingState({type:'beacon',level:1,pos:fixedCampPoint(o)}));
    const finalFight=()=>{
      Object.assign(state.up,{tools:12,crew:5,hull:8});
      state.equip={};state.roles={};state.battleWounds={};state.items.medkit=18;
      for(let i=0;i<5;i++){
        state.equip[i]={weapon:makeGear('sword',4),armor:makeGear('armor',4)};
        state.roles[i]='guard';
      }
      const o=nearIsl=islands.find(i=>i.boss);
      state.trophies={kraken:true,serpent:true,leviathan:true,crab:true};
      awakenFinalBoss();toggleDock();
      const b=o.boss,{x,y}=o.firePos;
      Object.assign(b,{x,y,tx:x,ty:y});
      for(const [i,c] of crew.entries())Object.assign(c,{x:x+(i===0?20:-22),y:y+(i-2)*4,st:'fight',target:b,delay:0,hidden:false,aboard:false,atkT:0});
      check(b.isFinal&&b.maxHp===2160&&crew.length===5,'final deployed');
      let ticks=0;const phases=new Set();
      for(let i=0;i<2200&&b.hp>0&&crew.some(c=>!c.aboard);i++){
        if(!crew[0].aboard)captainAttack();
        updateCrew(.05);updateBeasts(.05);updateZones(.05);updateRings(.05);
        if(crew.some(c=>c.hp<=crewMaxHp(c)*.57)&&state.items.medkit && i%5===0)useMedkit();
        phases.add(b.phase);ticks++;
      }
      check(b.hp<=0&&state.finalWon&&phases.size===3,'final result '+b.hp+' '+state.finalWon+' '+phases.size);
      return ['abyss',b.maxHp,+(ticks*.05).toFixed(2),18-state.items.medkit,crew.length];
    };
    const outcome=finalFight();
    suppressSave=false;save();
    return outcome;
  }));
  await p.reload();
  await p.evaluate(()=>{
    const b=islands.find(o=>o.boss).boss;
    check(b.isFinal&&b.maxHp===FINAL_BOSS_HP&&b.hp===FINAL_BOSS_HP,'bossFinal old flag uses new hp');
  });
  if(width===1280)console.log('boss-balance',JSON.stringify(results));
};
