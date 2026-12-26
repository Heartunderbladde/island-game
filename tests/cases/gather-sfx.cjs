module.exports=async({run,dock})=>{
  await run(()=>{state.up.crew=8});
  await dock();
  await run(()=>{
    tutorial.active=false;dayTime=.4;weather='sunny';
    const o=state.docked,workers=crew.filter(c=>!c.isCaptain),c=workers[0];
    o.beasts=[];o.boss=null;pickups.length=crates.length=0;
    for(const w of workers)w.delay=100;
    const clock={state:'running',currentTime:1},sounds=[],calls=[],other=[];
    const {ctx:audio,tone,noise,gather,play}=SFX;
    SFX.setMusic(false);SFX.setSfx(true);
    SFX.ctx=clock;
    SFX.tone=(...args)=>sounds.push(['tone',...args]);
    SFX.noise=(...args)=>sounds.push(['noise',...args]);
    SFX.play=name=>other.push(name);
    SFX.gather=function(kind,stationed){
      calls.push({kind,stationed});
      gather.call(this,kind,stationed);
    };
    const ready=(w,kind)=>Object.assign(w,{...o.firePos,st:'gather',pick:kind,delay:0,
      carry:null,target:null,atkT:0,t:.08,hidden:false,aboard:false,crossing:false,route:null});
    try{
      const kinds=['wood','stone','fiber','food','water'];
      const voices=[];
      for(const k of kinds){
        check(k in o.res,'resource '+k+' in '+Object.keys(o.res));
        clock.currentTime++;o.res[k]=20;ready(c,k);
        updateCrew(.05);
        check(c.st==='gather'&&!calls.length,'no early sound');
        updateCrew(.05);
        check(c.carry?.k===k&&c.carry.n===20-o.res[k]&&c.carry.n>0,'took '+k);
        check(calls.length===1&&calls.pop().kind===k&&sounds.length,'one sound '+k);
        voices.push(sounds[0].slice(0,4));
        if(k==='stone'){
          const [impact,grit]=sounds;
          check(impact[0]==='tone'&&impact[3]==='triangle'&&impact[1]<300&&impact[5]<120&&impact[2]<.07,'short low impact');
          check(grit[0]==='noise'&&grit[3]==='bandpass'&&grit[4]<1100&&grit[6]<450&&grit[1]<.08,'low gravel');
          clock.currentTime+=.159;
          SFX.gather('stone',true);
          check(sounds.length===2,'stationed hit shares cooldown');
          clock.currentTime+=.002;
          SFX.gather('stone',true);
          check(sounds.length===4&&sounds[2][4]<impact[4]&&sounds[3][2]<grit[2],'quieter after 160ms');
          calls.length=0;
        }
        sounds.length=0;
      }
      check(new Set(voices.map(v=>v[0]+v[2])).size===5,'different envelopes');
      clock.currentTime++;o.res.wood=0;ready(c,'wood');updateCrew(.1);
      check(!calls.length&&!c.carry,'empty');
      const foe={x:c.x+1,y:c.y,hp:100,seed:1};
      o.beasts=[foe];c.st='fight';c.target=foe;c.atkT=0;
      updateCrew(.05);
      check(foe.hp<100&&other.includes('hit')&&!calls.length,'combat');
      c.delay=100;o.beasts=[];
      const captain=captainUnit();
      $('dockPanel').style.display='none';
      const box=spawnCrate(captain.x+55,captain.y,2),before=state.res.wood;
      Object.assign(box,{vx:0,vy:0,gear:null,sgear:null,item:null,loot:{wood:7}});
      check(castLasso(),'hook');
      updateCrates(2);
      check(state.res.wood===before+7&&!calls.length,'chest payout');
      o.res.wood=1000;
      for(const w of workers)ready(w,'wood');
      updateCrew(.1);
      check(calls.length===workers.length&&workers.every(w=>w.carry?.n>0),'simultaneous harvest');
      check(sounds.length===2&&sounds[0][1]!==voices[0][1],'one wood voice with pitch variation');
      sounds.length=calls.length=0;
      for(const w of workers)w.delay=100;
      clock.currentTime+=.08;ready(c,'water');updateCrew(.1);
      check(c.carry&&!sounds.length,'global cooldown');
      clock.currentTime++;SFX.setSfx(false);ready(c,'wood');updateCrew(.1);
      check(c.carry&&!sounds.length,'muted');
      SFX.setSfx(true);calls.length=0;
      for(const k in o.res)o.res[k]=k==='wood'?100:0;
      for(const k in state.res)state.res[k]=3000;
      check(build(o,'ranch'),'build production post');
      updateConstruction(2.1);
      o.garrison=3;syncGarrisonRoster();
      for(let j=0;j<1600&&!o.garrisonCrew.some(atProductionPost);j++)updateGWorkers(o,.05);
      check(o.garrisonCrew.some(atProductionPost),'staffed producer');
      const food=state.res.food;
      updateBuildings(10);
      check(state.res.food>food,'fishery still produces');
      cam.x=o.x-100;cam.y=o.y-100;
      const cycle=()=>{o.prodT=30;updateGarrison(.05)};
      cycle();
      check(o.res.wood<100&&calls.length===1&&calls[0].stationed&&sounds.length===2,'one local batch');
      clock.currentTime++;calls.length=sounds.length=0;
      cam.x=o.x+o.R+200;cycle();
      check(!calls.length,'off camera');
      cam.x=o.x-100;state.docked=null;
      const stock=o.res.wood;cycle();
      check(o.res.wood<stock&&!calls.length,'remote island silent');
      state.docked=o;o.res.wood=0;cycle();
      check(!calls.length,'empty island');
    }finally{
      Object.assign(SFX,{ctx:audio,tone,noise,gather,play,gatherNext:0});
    }
  });
};
