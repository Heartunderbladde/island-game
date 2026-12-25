module.exports=async({run,shot})=>{
  await run(async()=>{
    // 在正常战斗倍率下读回实际绘制的帆、船心与血条。
    await Promise.all([pirateSloopImage.decode(),pirateGalleonImage.decode()]);
    const side=128*RENDER_SCALE, mid=side/2;
    ctx.save();
    ctx.scale(RENDER_SCALE,RENDER_SCALE);
    function sample(p){
      ctx.clearRect(0,0,128,128);
      drawPirate(p,0);
      const data=ctx.getImageData(0,0,side,side).data;
      let white=0,sx=0,sy=0,hpY=-1;
      for(let i=0;i<data.length;i+=4){
        const x=i/4%side, y=Math.floor(i/4/side);
        if(data[i]===240 && data[i+1]===236 && data[i+2]===224){
          white++;sx+=x-mid;sy+=y-mid;
        }
        if(x===mid && data[i]===224 && data[i+1]===64 && data[i+2]===64) hpY=y;
      }
      const center=(mid*side+mid)*4;
      check(!data[3] && data[center+3]===255,'transparent corners and solid hull');
      return {white,x:sx/white,y:sy/white,hpY,red:data[center]};
    }
    let previous=0;
    for(const kind of PIRATE_KINDS){
      const p={kind,x:cam.x+64,y:cam.y+64,seed:0,angle:0,hp:kind.hp,size:kind.size};
      const east=sample(p), west=sample({...p,angle:Math.PI});
      check(east.white>[100,190,440][kind.tier] && west.white===east.white,'large white skull '+kind.id);
      check(east.y < -12 && west.y < -12 && Math.abs(east.x+west.x)<2,'upright east/west sails');
      check(east.hpY>0 && east.hpY<mid+east.y-16 && east.hpY===west.hpY,'clear health bar');
      check(-east.y>previous,'three distinct ship sizes');
      previous=-east.y;
      const elite=pirateGrowthStats(kind,1);
      const tilted=sample({...p,...elite,growth:1,maxArmor:elite.armor,angle:-Math.PI/4});
      check(tilted.x < -8 && tilted.y < -8 && tilted.hpY<east.hpY,'rotated elite and armor clearance');
      check(sample({...p,flashT:.2}).red>east.red+50,'hit flash follows hull');
    }
    ctx.restore();
  });
  await run(async()=>{
    await sailorAtlas.decode();
    const p={x:boat.x+8,y:boat.y,hp:100,isPirate:true,kind:{id:'brig'},growth:.8};
    pirates.push(p);
    const hp=boat.hp;
    damageBoat(3,'海盗船',0);
    fireShipShell(boat,p);
    updateShipBalls(.05);
    cannonHitFeedback(p,3,p.x,p.y);
    check(boat.hp<hp && p.hp<100 && p.flashT>0 && floaters.some(f=>f.text==='重炮') &&
      !floaters.some(f=>/-\d/.test(f.text)),'hull and cannon hits retain event and flash only');
    startBoarding(p);
    const b=boarding;
    const battle={...b,ours:makeBattleTeam(Array.from({length:5},(_,idx)=>({idx}))),
      enemies:b.enemies.map(f=>({...f})),intro:0,orders:[],shots:[]};
    boarding=battle;
    for(const f of [...battle.ours,...battle.enemies]) f.atkT=.4;
    battle.orders.push(battle.enemies[0]);
    let sampled=false;
    for(let i=0;i<900 && !battle.result;i++){
      updateBoarding(.05);
      const alive=[...battle.ours,...battle.enemies].filter(f=>f.hp>0);
      check(alive.every(f=>f.x>=5 && f.x<=225 && f.y>=5 && f.y<=71),'arena bounds');
      if(!sampled && battle.enemies[0].hp<battle.enemies[0].maxHp){
        const gap=Math.min(...alive.flatMap((f,i)=>alive.slice(i+1).map(g=>Math.hypot(f.x-g.x,f.y-g.y))));
        const [left,right,rear]=battle.enemies;
        check(gap>9 && rear.x>Math.min(left.x,right.x)+10 && new Set(battle.ours.map(f=>Math.round(f.y))).size>=4,
          '5v3 lanes and rear gunner '+gap);
        sampled=true;
      }
    }
    check(sampled && battle.result && battle.t<45,'boarding settles before timeout');
    boarding=b;
    b.intro=0;
    const [fighter,regular,gunner]=b.enemies;
    Object.assign(fighter,{x:120,y:12,atkT:.04});
    regular.growth=0;regular.y=38;
    Object.assign(gunner,{x:150,y:64,atkT:.04});
    b.ours=makeBattleTeam([{idx:0},{idx:1}]);
    Object.assign(b.ours[0],{x:111,y:12});
    Object.assign(b.ours[1],{x:110,y:64});
    const health=b.ours.map(f=>f.hp);
    updateBoarding(.05);
    check(b.ours.every((f,i)=>f.hp<health[i] && f.flash>0) && !b.texts.length,'boarding hits without damage numbers');
    check(piratePose(fighter,0,false).hook==='sweep' && fighter.lunge>0,'melee hook');
    const gun=piratePose(gunner,0,false);
    check(!gun.hook && gun.gun.phase==='fire','shared gun');
    b.orders=[fighter,gunner];drawBoarding(.2);
    for(const camp of [true,false]){
      const raider={x:cam.x+70,y:cam.y+60,seed:1,isCampPirate:camp,isRaider:!camp,growth:.9,
        hp:25,maxHp:30,aggro:true,atkT:1,target:{x:cam.x+80,y:cam.y+60}};
      drawRaider(raider,.1);
      check(piratePose(raider,.1,true).hook==='sweep','land hook');
      drawRaider(raider,.5);
      check(piratePose(raider,.5,true).hook==='rest','land recovery');
    }
    // Hold the impact frame while the browser captures the canvas.
    b.intro=0;
    updateBoarding=()=>{};
  });
  await shot('pirate-strike');
};
