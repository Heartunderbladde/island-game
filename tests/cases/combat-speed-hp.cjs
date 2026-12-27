module.exports=async({run})=>run(()=>{
  tutorial.active=false;
  state.up.cannon=1;
  state.docked=null;
  pirateT=100;
  spawnEventFleet(PIRATE_KINDS.map(k=>k.id));
  for(const p of pirates){
    const k=p.kind;
    check(p.hp===Math.round(k.hp*1.18) && p.hp===p.maxHp,'event '+k.id);
    for(const g of [0,.35,.5,1]){
      check(pirateGrowthStats(k,g).hp===Math.round(k.hp*(1+1.7*g)*1.18),'growth '+k.id+g);
    }
  }
  const [enemy]=pirates;
  pirates.length=1;
  for(let level=1;level<=MAX_UP.sail;level++){
    state.up.sail=state.up.hull=level;
    for(const rarity of [-1,0,4]){
      state.shipGear=[];
      if(rarity>=0){
        const sail=makeShipGear('sails',rarity);
        addShipGear(sail);
        state.shipEquip.sails=sail.id;
      }
      weather=rarity===4?'windE':'clear';
      const limit=1.5*maxSpeed()*windSpeedMul(1,0);
      cannonT=0;
      fireCannon();
      const shot=cannonballs.pop();
      check(shot.speed>=limit && shot.range===150,'player '+level+'/'+rarity);
      Object.assign(enemy,{x:boat.x+85,y:boat.y,fireT:0});
      updatePirates(.01);
      const b=pballs.pop();
      check(b.target===boat && b.speed>=limit,'pirate '+level+'/'+rarity);
    }
  }
  const cargo={x:boat.x+80,y:boat.y,hp:20};
  ships.push(cargo);
  Object.assign(enemy,{x:boat.x+160,y:boat.y,fireT:0,target:cargo,targetIsBoat:false});
  updatePirates(.01);
  check(pballs.pop().speed>=1.5*cargoCruiseSpeed()*1.25,'cargo');
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  for(const m of [{},{boss:true},{isBoss:true},{isBoss:true,isFinal:true}]){
    ctx.clearRect(0,0,240,240);
    monsterHealth({...m,hp:5,maxHp:8},120,150,'#ffff00','测试');
    const [r,g,b]=ctx.getImageData(120,144-Math.ceil(monsterBody(m).h/2),1,1).data;
    check(r>200 && g<110 && b<110,'monster red');
  }
  ctx.restore();
});
