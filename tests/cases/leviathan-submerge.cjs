module.exports=async({p,run,shot,width})=>{
  // 用战斗时钟精确跨过半秒边界，浏览器仍处理真实的鼠标和触屏事件。
  await run(()=>new Promise(resolve=>{
    requestAnimationFrame(()=>resolve());
    window.requestAnimationFrame=()=>0;
  }));
  const point=await run(()=>{
    suppressSave=true;
    // 让开场标题完成淡出，避免它截获画布点击。
    for(let i=0;i<3;i++)updateCenterTitle(4);
    Math.random=seededRandom(88);
    weather='sunny';
    const lair=bossLairs.find(l=>l.type.id==='leviathan');
    Object.assign(boat,{x:lair.x,y:lair.y,hp:1000,vx:0,vy:0});
    check(spawnSeaBoss('leviathan'),'spawn at lair');
    const m=monster;
    for(let i=0;i<600 && !m.submergeT;i++){
      updateMonster(.05);updateZones(.05);updateBoatStatus(.05);
    }
    check(m.submergeT===4.5 && !m.charge && !bossStormT && !bossZones.length,'natural cast after other attacks');
    for(const type of MONSTER_TYPES.filter(t=>t!==m.type)){
      const other={...m,type,submergeT:0,skills:null};
      fireMonsterSkill(other,'submerge');
      check(!other.submergeT && !MONSTER_SKILLS[type.id].includes('submerge'),'exclusive '+type.id);
    }
    clearBossFx();
    monster=null;
    Object.assign(state.up,{sail:1,hull:1,cannon:1});
    Object.assign(boat,{x:600,y:600,hp:maxHp(),vx:0,vy:0,leak:false});
    check(landmasses.every(o=>Math.hypot(o.x-boat.x,o.y-boat.y)>o.R+160),'clear test waters');
    spawnMonster(boat,lair.type);
    const b=monster;
    Object.assign(b,{state:'active',x:boat.x+64,y:boat.y,hp:140,atkT:0});
    monsterSkills(b,0);
    for(const s of b.skills)s.ready=s.id==='submerge'?0:90;
    const cargo={x:b.x+12,y:b.y,hp:50};
    ships.push(cargo);
    b.target=cargo;
    monsterSkills(b,.01);
    check(!b.submergeT && nearestShipTarget(cargo)===b,'no cargo dive');
    fireShipShell(cargo,b);
    check(shipballs.length===1,'shell in flight');
    b.target=boat;
    monsterSkills(b,.01);
    check(b.submergeT===4.5 && !nearestShipTarget(cargo),'dive breaks cargo targeting');
    updateShipBalls(.05);
    fireShipShell(cargo,b);
    check(!shipballs.length && b.hp===140,'discard and refuse tracking shells');
    ships.length=0;
    cam.x=boat.x-viewW()/2;cam.y=boat.y-viewH()/2;
    Object.assign(mouse,{x:b.x-cam.x,y:b.y-cam.y,wx:b.x,wy:b.y,inside:true});
    cannonT=0;aimActiveT=aimFireT=.45;
    render(1);
    check($('aimHud').textContent.includes('炮击就绪') && !monsterInSight(b,b.x,b.y),'reticle unlocked');
    const r=canvas.getBoundingClientRect();
    return {x:r.left+mouse.x*r.width/viewW(),y:r.top+mouse.y*r.height/viewH()};
  });
  await shot('leviathan-shadow');
  if(width===390)await p.touchscreen.tap(point.x,point.y);
  else await p.mouse.click(point.x,point.y);
  await run(()=>{
    const m=monster,hp=boat.hp;
    check(cannonballs.length===1 && cannonballs[0].dx>.99,'aim through shadow');
    for(let i=0;i<16;i++)updateCannonballs(.05);
    check(cannonballs[0]?.x>m.x+16 && m.hp===140 && !m.flashT,'shell passes through');
    cannonballs.length=0;
    const dev=state._dev;
    state._dev={aim:true,speed:1};
    pirates.push({x:boat.x,y:boat.y+100,hp:20});
    cannonT=0;fireCannon();
    check(cannonballs[0].dy>.99,'auto aim skips nearer shadow');
    state._dev=dev;pirates.pop();cannonballs.length=0;
    state.items.keg=2;useKeg();
    check(m.hp===140 && !m.flashT && !monsterHitDamage(m,99,false) && !monsterHitDamage(m,99,true),'keg and damage guard');
    const x=m.x,y=m.y;
    for(let i=0;i<10;i++)updateMonster(.05);
    check(Math.abs((x-m.x)/.5-38*1.15)<1e-8 && m.y===y,'base speed x1.15 even enraged');
    boat.x=m.x;boat.y+=45;
    for(let i=0;i<10;i++)updateMonster(.05);
    check(Math.abs((m.y-y)/.5-38*1.15)<1e-8 && m.x===boat.x,'follow new heading');
    for(const id of ['submerge','charge','storm','waveLine','waterJets'])fireMonsterSkill(m,id);
    check(Math.abs(m.submergeT-3.5)<1e-8 && !bossStormT && !bossZones.length,'no refresh or other casts');
    for(let i=0;i<59;i++)updateMonster(.05);
    check(m.submergeT>.5 && m.x===boat.x && m.y===boat.y && boat.hp===hp,'3.95s still tracking, no slap');
    updateMonster(.05);
    check(Math.abs(m.submergeT-.5)<1e-8 && boat.hp===hp,'warning at 4s');
    mouse.inside=false;
    cam.x=boat.x-viewW()/2;cam.y=boat.y-viewH()/2;
    tickKegBursts(2);tickCannonBursts(2);
    render(5);
  });
  await shot('leviathan-warning');
  await p.emulateMedia({reducedMotion:'reduce'});
  await run(()=>{
    const m=monster,hp=boat.hp;
    check(sealMotion.matches,'reduced motion');
    // 比较清空后的画布像素，确认没有名称、血条、躯干或其它轮廓。
    const pixels=draw=>{
      ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,96,96);
      ctx.translate(48-Math.round(m.x-cam.x),48-Math.round(m.y-cam.y));
      draw();ctx.restore();
      return ctx.getImageData(0,0,96,96).data.join();
    };
    const shadow=pixels(()=>drawMonster(m,1));
    check(shadow===pixels(()=>drawSubmergeShadow(m,Math.round(m.x-cam.x),Math.round(m.y-cam.y))) &&
      shadow!==pixels(()=>{}),'only shadow');
    const danger=pixels(()=>drawSubmergeWarning(m));
    updateMonster(.49);
    check(danger!==pixels(()=>{}) && danger===pixels(()=>drawSubmergeWarning(m)) &&
      m.submergeT>0 && boat.hp===hp && !seaMonsterTargetable(m),'static warning and immunity until 4.50s');
    updateMonster(.01);
    const sk=m.skills.find(s=>s.id==='submerge');
    check(boat.hp===hp-10 && !boat.leak && !m.submergeT && sk.ready===22,'one hull hit and full cooldown');
    check(pixels(()=>drawMonster(m,1))!==shadow && monsterInSight(m,m.x,m.y) && nearestShipTarget(boat)===m,'visible and selectable');
    Object.assign(mouse,{x:m.x-cam.x,y:m.y-cam.y,wx:m.x,wy:m.y,inside:true});
    aimActiveT=aimFireT=.45;cannonT=0;render(6);
    check($('aimHud').textContent.includes('目标锁定'),'reticle relocks');
    useKeg();check(m.hp===137,'keg restored');
    fireCannon();updateCannonballs(.01);
    check(m.hp<137,'cannon restored');
    fireMonsterSkill(m,'submerge');
    m.hp=m.maxHp;
    const x=m.x,y=m.y;
    boat.x+=60;
    updateMonster(.05);
    check(!m.submergeT && Math.abs(Math.hypot(m.x-x,m.y-y)-38*.05)<1e-8 && boat.hp===hp-10,'normal movement, no repeat hit');
    for(let i=0;i<438;i++)monsterSkills(m,.05);
    check(!m.submergeT && sk.ready>0 && sk.ready<.051,'still cooling down at 21.95s');
    monsterSkills(m,.05);
    check(m.submergeT===4.5,'casts again after cooldown');
    for(let i=0;i<80;i++)updateMonster(.05);
    check(Math.hypot(boat.x-m.x,boat.y-m.y)<1e-8,'caught up with ship');
    const sx=m.x,sy=m.y;
    keys.KeyD=true;
    for(let i=0;i<30;i++){updateBoat(1/60);updateMonster(1/60)}
    keys.KeyD=false;
    check(m.x===sx && m.y===sy && boat.x-sx>8 && !m.submergeT && sk.ready===22 && boat.hp===hp-10,'level one boat dodges from rest');
    fireMonsterSkill(m,'waveLine');check(bossZones.length===1,'normal skills restored');
    clearBossFx();
  });
  await run(()=>{
    const type=monster.type;
    const dive=(x=600,y=600)=>{
      Object.assign(boat,{x,y,hp:maxHp(),vx:0,vy:0});
      spawnMonster(boat,type);
      Object.assign(monster,{x,y,state:'active',atkT:0});
      fireMonsterSkill(monster,'submerge');
      check(monster.submergeT===4.5,'fresh dive');
      return monster;
    };
    // 帧跨过 4 秒边界时只追到预警点，恰好压线算命中，同位置货船无伤。
    let m=dive();
    boat.x+=200;
    for(let i=0;i<133;i++)updateMonster(.03);
    updateMonster(.04);
    check(Math.abs(m.x-600-38*1.15*4)<1e-8 && Math.abs(m.submergeT-.47)<1e-8,'split frame');
    const cargo={x:m.x,y:m.y,hp:50};
    ships.push(cargo);
    boat.x=m.x+8;
    updateMonster(.47);
    fireMonsterSkill(m,'submerge');
    check(boat.hp===maxHp()-10 && cargo.hp===50 && !m.submergeT,'edge hit and cooldown');
    ships.pop();

    m=dive();
    updateMonster(4);
    m.target=null;
    updateMonster(.5);
    check(!m.submergeT && m.target===boat && boat.hp===maxHp(),'invalidated target cancels before retarget');
    m=dive();
    m.hp=100;
    updateMonster(4.49);
    boat.x=m.homeX+m.leashR+1;
    updateMonster(.01);
    check(!m.submergeT && m.state==='leash' && !m.skills && boat.hp===maxHp(),'leash cancels warning');
    updateMonster(.05);updateMonster(.05);
    check(m.state==='idle' && m.hp>100 && !seaMonsterTargetable(m),'home and healing');
    m=dive();
    m.life=4.5;
    updateMonster(4.5);
    check(!monster && !m.submergeT && !monsterFalls.length && boat.hp===maxHp(),'timeout wins over surfacing');
    m=dive();
    over=true;
    loop(last*1000);
    over=false;
    check(!m.submergeT && boat.hp===maxHp(),'game over clears shadow while simulation stopped');

    m=dive(14,600);
    m.x=55;
    for(let i=0;i<30;i++)updateMonster(.05);
    check(m.x===monsterBody(m).r,'world edge');
    const o=startingIsland;
    const east=o.shape.shore.map(k=>islandCellPoint(o,k)).reduce((a,b)=>a.x>b.x?a:b);
    m=dive(o.x-o.R-20,east.y);
    m.x=east.x+40;
    m.homeX=o.x;
    for(let i=0;i<80;i++){
      updateMonster(.05);
      check(!maskContact(o,m.x,m.y,monsterBody(m).r),'island clearance');
    }
    check(m.submergeT>0 && m.x>east.x && m.x<east.x+40,'stopped by island');
    nearIsl=o;
    toggleDock();
    updateMonster(.5);
    check(state.docked===o && !monster && !bossZones.length && boat.hp===maxHp(),'dock cancels warning');
  });
};
