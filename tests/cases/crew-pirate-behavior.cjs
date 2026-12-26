module.exports=async({run,dock})=>{
  await run(()=>{state.up.crew=5});
  await dock();
  await run(()=>{
    tutorial.active=false;pirateT=1e6;
    pirates.length=ships.length=pballs.length=0;
    const o=state.docked,kind=PIRATE_KINDS[0],hp=boat.hp;
    o.beasts=[];
    const edge=o.shape.shore.map(k=>islandCellPoint(o,k)).reduce((a,b)=>a.y>b.y?a:b);
    Object.assign(boat,{x:edge.x+40,y:edge.y+18});
    const p={x:edge.x,y:edge.y+85,kind,isPirate:true,hp:kind.hp,maxHp:kind.hp,
      speed:kind.speed,size:kind.size,growth:.5,life:70,fireT:0,seed:1,angle:0,dmg:4};
    pirates.push(p);
    pballs.push({x:boat.x,y:boat.y,tx:boat.x,ty:boat.y,target:boat,dmg:4});
    for(let i=0;i<1000&&!p.raided;i++){
      updatePirates(.05);
      check(!pballs.some(b=>b.target===boat)&&boat.hp===hp,'no docked shots');
    }
    check(p.retreat&&o.beasts.filter(b=>b.isRaider).length===2,'normal landing');
    const cargo={x:p.x+25,y:p.y,hp:50};
    ships.push(cargo);p.fireT=0;updatePirates(.05);
    check(pballs.some(b=>b.target===cargo),'cargo eligible');
    ships.length=pballs.length=0;
    const [c,other]=crew.filter(c=>!c.isCaptain);
    for(const person of [c,other])Object.assign(person,{...o.firePos,delay:0,st:'shore',hp:crewMaxHp(person)});
    other.x+=5;
    updateCrew(.05);
    const alert=c.target;
    check(alert?.isRaider&&other.target?.isRaider,'responding');
    const b={x:c.x,y:c.y,hp:2,seed:1,atkT:0,cool:0,wt:0};
    o.beasts.push(b);
    updateBeasts(.01);
    check(b.target===c&&b.aggro,'locked on');
    c.atkT=.15;updateCrew(.05);
    check(c.target===b&&other.target.isRaider,'individual defense');
    for(let i=0;i<120&&b.hp>0;i++)updateCrew(.05);
    updateCrew(.05);
    check(b.hp<=0&&c.target===alert,'back to alert');
    state.docked=null;p.fireT=0;
    updatePirates(.05);
    check(pballs.some(b=>b.target===boat),'after departure');
    for(let i=0;i<70&&boat.hp===hp;i++)updatePirates(.05);
    check(boat.hp<hp,'damage at sea');
  });
};
