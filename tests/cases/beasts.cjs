module.exports=async({run})=>{
  await run(()=>{
    const frames=new Set();
    const picture=(b,t)=>{
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,90,90);
      drawBeast(b,t);
      const pixels=ctx.getImageData(0,0,90,90).data;
      ctx.restore();
      check(pixels.some(v=>v),'visible beast');
      return pixels.join(',');
    };
    for(let seed=0;seed<3;seed++){
      const b={x:cam.x+45,y:cam.y+64,seed,flip:1,hp:4,atkT:0,growth:0};
      check(islandBeastPose(b,0).key==='idle','resting');
      const idle=picture(b,0);
      frames.add(idle);
      b.flip=-1;
      check(picture(b,0)!==idle,'mirrored');
      b.x-=2;
      const walk=islandBeastPose(b,.1);
      check(walk.key==='move'&&walk.step!==0,'displacement drives stride');
      picture(b,.1);
      b.aggro=true;
      check(islandBeastPose(b,.3).key==='alert','watching');
      const alert=picture(b,.3);
      b.atkT=.9;
      check(islandBeastPose(b,.3).key==='attack'&&picture(b,.3)!==alert,'bite at hit');
      check(islandBeastPose(b,.6).key==='alert','one bite per hit');
      b.atkT=.1;
      islandBeastPose(b,1);
      b.atkT=.8;
      check(islandBeastPose(b,1.1).key==='attack','next bite');
      b.hp=0;drawBeast(b,1.2);
      b.hp=4;b.growth=1;b.aggro=false;
      check(islandBeastPose(b,3).key==='idle','respawn');
      picture(b,3);
      check(!('stride' in b)&&b.hp===4&&b.atkT===.8,'render only');
      picture({...b,isBoss:true,isFinal:seed===2},3);
    }
    check(frames.size===3,'three species');
  });
  await run(()=>{
    const o=nearIsl=startingIsland;
    state.up.crew=7;
    o.beasts=[];
    Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
    toggleDock();
    const [captain,...ai]=crew,melee=ai.slice(0,5),gunner=ai[5];
    const {x,y}=o.firePos;
    const boss=o.boss={x,y,tx:x,ty:y,isBoss:true,aggro:true,hp:180,maxHp:180,atkT:0,cool:0,seed:1};
    Object.assign(captain,{x:x+21,y,hp:100,delay:0});
    for(const c of ai)Object.assign(c,{x:x-28,y,st:'fight',target:boss,hp:100,atkT:0,delay:0,hidden:false,aboard:false});
    state.equip[gunner.idx]={weapon:makeGear('musket',0)};
    gunner.x=x-60;
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const tick=()=>{updateCrew(.05);updateBeasts(.05)};
    for(let i=0;i<60;i++)tick();
    const front=[...melee,boss,captain];
    const gap=Math.min(...front.flatMap((f,i)=>front.slice(i+1).map(g=>dist(f,g))));
    const slots=melee.map(c=>landCombatSlots.get(c));
    check(slots.every(s=>s?.target===boss) && new Set(slots.map(s=>[s.dx,s.dy].join())).size===5,'five ring slots');
    check(gap>10 && melee.filter(c=>dist(c,boss)<=landCombatSlots.get(c).range+1).length>=4,
      'melee spread '+gap+' distances '+melee.map(c=>dist(c,boss)));
    check(captain.x===x+21 && captain.y===y && dist(gunner,boss)>38 &&
      front.every(f=>insideIsland(o,f.x,f.y)),'captain, back row and shore');
    check(boss.hp<180 && crew.some(c=>c.hp<100),'both sides hit');
    cam.x=x-120;cam.y=y-80;
    spreadIslandPeopleVisuals();
    drawIsland(o,3);for(const c of crew)drawCrew(c,3);
    check(melee.every(c=>c._visX===c.x && c._visY===c.y),'combat art follows feet');
    for(let i=0;i<500 && boss.hp>0;i++)tick();
    check(boss.hp<=0,'melee completes');
  });
};
