module.exports=async({p,width})=>{
  const sheet=await p.evaluate(()=>{
    const atlas=document.createElement('canvas');
    atlas.width=480;atlas.height=638;
    const g=atlas.getContext('2d');
    g.fillStyle='#23506c';g.fillRect(0,0,480,318);
    const frame=(paint,col,row)=>{
      ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,80,78);
      paint();
      ctx.restore();
      const data=ctx.getImageData(10,26,60,49).data;
      check(data.some(v=>v),'body visible');
      if(col!=null)g.drawImage(ctx.canvas,0,0,80,78,col*80,row*80,80,78);
      return data.join(',');
    };
    const poses=new Set();
    let i=0;
    for(const type of [...NORMAL_MONSTERS,...MONSTER_TYPES]){
      const m={type,x:cam.x+40,y:cam.y+46,hp:type.hp,maxHp:type.hp,seed:1,boss:!!type.trophy,
        target:{x:cam.x+70,y:cam.y+45},state:'active',atkT:1};
      const render=(n,t=1)=>frame(()=>drawMonster(m,t),n,i);
      const rest=render(0);
      poses.add(rest);
      check(render(null,1.5)!==rest,'swim '+type.id);
      m.state='warn';m.t=2;check(render(1)!==rest,'warning');
      m.state='active';cueMonsterAction(m,'bite');check(render(2)!==rest,'bite');
      tickMonsterAction(m,.5);m.flashT=.12;check(render(3)!==rest,'hurt');m.flashT=0;
      for(const id of MONSTER_SKILLS[type.id]||[]){
        m.skills=[{id,ready:.2}];
        const delay=monsterWarnTime[id]||0;
        if(delay)cueMonsterAction(m,id);
        const prep=render(null);
        m.skills=[];
        if(!delay)cueMonsterAction(m,id);
        tickMonsterAction(m,delay+.01);
        check(prep!==rest&&render(null)!==prep,id+' release');
        tickMonsterAction(m,1);
      }
      if(type.caveTarget){
        const f={guardian:type.id,hp:100,maxHp:100,lunge:0,atkT:1,x:0,y:0};
        check(monsterBody(f).r===combatRadius(f),'arena radius');
        const guardian=n=>frame(()=>drawCaveGuardian(ctx,f,40,56,1),n,i);
        const stand=guardian(4);f.lunge=.2;
        check(stand!==guardian(5),'lunge');
        f.hp=0;f.flash=.06;check(guardian(null)!==stand,'fall');
      }else{
        m.state='leash';m.homeX=m.x-10;check(render(4)!==rest,'return');
        sinkMonster(m,true);drawMonsterFalls(1);
        const fall=frame(()=>drawMonsterFalls(1.3),5,i);
        check(fall!==rest,'sink');drawMonsterFalls(2);
        check(!monsterFalls.length,'retired');
      }
      i++;
    }
    check(poses.size===6,'unique silhouettes');
    for(const isFinal of [false,true]){
      const b={isBoss:true,isFinal,flip:1,x:cam.x+40,y:cam.y+60,hp:80,maxHp:80,phase:1,atkT:0};
      check(combatRadius(b)===monsterBody(b).r,'land radius');
      const pose=(n,t=1)=>frame(()=>drawBeast(b,t),n,i);
      const idle=pose(0);b.x+=2;check(pose(1,1.1)!==idle,'stride');
      b.aggro=true;b.atkT=1;check(pose(2,1.2)!==idle,'strike');
      b.phase=isFinal?2:1;cueMonsterAction(b,isFinal?'abyssRing':'slamGround');
      const prep=pose(3,2);
      tickMonsterAction(b,1.41);check(prep!==pose(4,2),'impact');
      if(isFinal){b.phase=3;check(pose(5,2)!==prep,'rage')}
      b.hp=0;drawBossFx(2);check(monsterFalls.length,'death');drawBossFx(3);
      i++;
    }
    return atlas.toDataURL();
  });
  if(process.env.CAPTURE==='1')require('fs').writeFileSync('ui-audit/monster-models-'+width+'.png',Buffer.from(sheet.split(',')[1],'base64'));
};
