module.exports=async({p,width})=>{
  const sheet=await p.evaluate(()=>{
    closePrologue();tutorial.active=false;tutorial.done=true;updateTutorialUI();
    suppressSave=true;state.up.cannon=12;
    const x=boat.x,y=boat.y;
    const atlas=document.createElement('canvas');atlas.width=9*72;atlas.height=3*72;
    const g=atlas.getContext('2d'),samples=[];
    const noNumbers=()=>check(!floaters.some(f=>/[-−]\d/.test(f.text)),'damage numbers');
    const sounds=[],play=SFX.play;
    SFX.play=function(name,...args){sounds.push(name);return play.call(this,name,...args)};
    const capture=(e,col)=>{
      const old={...cam};
      cam.x=e.x-36;cam.y=e.y-36;
      ctx.save();ctx.setTransform(1,0,0,1,0,0);
      for(let row=0;row<3;row++){
        ctx.fillStyle='#124060';ctx.fillRect(0,0,72,72);
        drawCannonBursts();
        g.drawImage(ctx.canvas,0,0,72,72,col*72,row*72,72,72);
        const pixels=ctx.getImageData(0,0,72,72).data;
        check(pixels.some((v,i)=>i%4===0&&v!==18),'visible burst '+col+'/'+row);
        if(row===1)samples[col]=pixels;
        tickCannonBursts(row===0 ? .075 : .17);
      }
      ctx.restore();Object.assign(cam,old);
      tickCannonBursts(.6);check(!cannonBursts.length,'cleanup');
    };
    const shoot=(tx,ty)=>{
      Object.assign(mouse,{wx:tx,wy:ty,inside:true});
      const before=[boat.x,boat.y,boat.vx,boat.vy].join();
      sounds.length=0;
      fireCannon();fireCannon();
      const m=cannonBursts.at(-1),ball=cannonballs[0];
      check(cannonT===.3&&lastFireT===.12&&cannonballs.length===1&&cannonBursts.length===1&&
        m.kind==='muzzle'&&sounds.join()==='cannon','one shot');
      check(ball.speed===110&&ball.range===150&&ball.x===boat.x&&ball.y===boat.y,'ball unchanged');
      check(Math.abs(ball.dx-Math.cos(m.angle))<1e-6&&
        Math.hypot(m.x-boat.x,m.y-boat.y)>5,'muzzle');
      const picture=()=>{
        ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,100,100);
        drawBoat(1);ctx.restore();return ctx.getImageData(0,0,100,100).data;
      };
      const saveCam={...cam};cam.x=boat.x-50;cam.y=boat.y-50;
      const recoiled=picture();lastFireT=0;
      check(picture().some((v,i)=>v!==recoiled[i])&&
        [boat.x,boat.y,boat.vx,boat.vy].join()===before,'pure visual recoil');
      Object.assign(cam,saveCam);
      capture(m,0);
      for(let i=0;i<150&&cannonballs.length;i++)updateCannonballs(.01);
      check(!cannonballs.length&&cannonBursts.length===1,'impact');
      noNumbers();
      while(cannonT>0)updateCannonballs(.01);
      return cannonBursts.at(-1);
    };
    const water=shoot(x+160,y);
    check(water.kind==='water'&&water.x>=x+150&&sounds.includes('splash'),'miss');
    capture(water,1);
    const pirate={x:x+64,y,hp:100,isPirate:true,kind:PIRATE_KINDS[0]};
    pirates.push(pirate);
    const hull=shoot(x+64,y);
    check(hull.kind==='hull'&&pirate.hp===94&&pirate.flashT>0&&pirate.hpFlashT>0&&
      hitMarkerT>0&&sounds.includes('hit'),'pirate');
    capture(hull,2);pirates.pop();
    spawnMonster(boat,MONSTER_TYPES.find(m=>m.id==='kraken'));
    Object.assign(monster,{state:'active',x:x+65,y:y+12});
    const sea=shoot(x+70,y);
    check(sea.kind==='sea'&&sea.strong&&monster.hp===monster.maxHp-6,'boss flank');
    capture(sea,3);monster=null;
    const o=startingIsland;
    const beast={x:x+64,y,hp:25};
    o.beasts.push(beast);
    const hide=shoot(x+64,y);
    check(hide.kind==='hide'&&beast.hp===19&&beast.aggro,'beast');
    capture(hide,4);o.beasts.pop();
    const island=islands.find(q=>q.boss),boss=island.boss;
    island.boss={...boss,x:x+64,y:y-monsterBody(boss).cy};
    const giant=shoot(x+64,y);
    check(giant.kind==='hide'&&giant.strong&&island.boss.hp===boss.hp-6,'island boss');
    capture(giant,8);island.boss=boss;
    spawnMonster(boat,NORMAL_MONSTERS[0]);
    Object.assign(monster,{state:'active',x:x+66,y});
    const wood=state.res.wood;
    for(let i=0;i<2;i++){
      const hit=shoot(x+66,y);
      check(!hit.lethal&&monster.hp===13-6*(i+1),'ordinary hit');
      tickCannonBursts(1);
    }
    const kill=shoot(x+66,y);
    check(kill.lethal&&!monster&&state.res.wood===wood+4&&sounds.includes('goal'),'one kill and reward');
    capture(kill,5);
    const wall=islands.find(q=>q.pirateBase).campBuildings.find(b=>b.hp>6);
    const old={x:wall.x,y:wall.y,hp:wall.hp};Object.assign(wall,{x:x+60,y});
    const stone=shoot(x+60,y);
    check(stone.kind==='stone'&&wall.hp<old.hp,'camp impact');capture(stone,6);
    Object.assign(wall,old);
    const hp=boat.hp;
    pballs.push({target:boat,x,y,tx:x,ty:y,dmg:4});
    updatePirates(.025);
    check(boat.hp===hp-4&&cannonBursts.at(-1).kind==='hull','incoming');
    capture(cannonBursts.at(-1),7);
    SFX.play=play;
    noNumbers();
    // 海盗船和我方船体共用碎木；其余类型在相同帧应有可见差异。
    for(const i of [0,1,2,3,4,5,6,8]){
      for(let j=0;j<i;j++)check(samples[i].some((v,k)=>v!==samples[j][k]),'distinct '+i+'/'+j);
    }
    for(let i=0;i<250;i++)cannonBurst('water',x,y);
    check(cannonBursts.length<=20,'bound');updateCannonballs(.6);
    check(!cannonBursts.length,'expired');
    return atlas.toDataURL();
  });
  const pt=await p.evaluate(()=>{
    // 先播完开场报幕。淡入、展示和淡出期间的点击都不能触发船炮。
    updateEvents(0);updateStory();
    for(let i=0;i<200;i++)scheduleGuides(.05);
    check(titleLayer.hidden && !state.announcements.pending.length,'ready for pointer fire');
    cannonT=0;
    const r=canvas.getBoundingClientRect();
    return [r.left+r.width*.63,r.top+r.height*.52];
  });
  if(width===390)await p.touchscreen.tap(...pt);
  else await p.mouse.click(...pt);
  await p.evaluate(()=>check(cannonT>0&&cannonBursts.some(e=>e.kind==='muzzle'),'pointer muzzle'));
  await p.keyboard.down('Space');
  await p.evaluate(()=>{
    check(keys.Space,'space held');
    Object.assign(mouse,{wx:boat.x+160,wy:boat.y});
    let fired=0,peak=0;
    for(let i=0;i<360;i++){
      const cd=cannonT;
      updateCannonballs(1/60);
      if(cannonT>cd){
        fired++;
        check(cannonBursts.some(e=>e.kind==='muzzle'&&e.age===0),'repeat muzzle');
      }
      peak=Math.max(peak,cannonBursts.length);
    }
    check(fired>=18&&fired<=21&&peak<=5,'held fire and expiry '+fired+'/'+peak);
  });
  await p.keyboard.up('Space');
  await p.evaluate(()=>{
    for(let i=0;i<120;i++)updateCannonballs(1/60);
    check(!cannonBursts.length&&!cannonballs.length&&!lastFireT,'release and cleanup');
  });
  if(process.env.CAPTURE==='1')require('fs').writeFileSync('ui-audit/cannon-feedback-'+width+'.png',Buffer.from(sheet.split(',')[1],'base64'));
};
