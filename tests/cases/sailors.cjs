module.exports=async({run,shot,dock})=>{
  await run(async()=>{
    await sailorAtlas.decode();
    for(const [key,{frames,row,w,h}] of Object.entries(sailorStrips)){
      check(frames*w<=sailorAtlas.naturalWidth && row+4*h<=sailorAtlas.naturalHeight,key+' atlas bounds');
    }
    const c={x:3,y:2,idx:1,st:'shore'};
    check(sailorPose(c,0).key==='idle','waiting for departure');
    c.x--;
    const walk=sailorPose(c,.1);
    check(walk.face===-1 && walk.key==='walk','walk left');
    c.x++;c.st='rally';
    check(sailorPose(c,.2).key==='run','rally');
    c.st='gather';
    for(const [pick,key] of Object.entries({wood:'axe',stone:'mining',food:'dig',fiber:'doing'})){
      c.pick=pick;
      check(sailorPose(c,1).key===key,'gather '+pick);
    }
    c.st='boat';c.carry={k:'wood',n:1};
    check(sailorPose(c,2).key==='carry','delivery');
    check(BUILD_HITS.every(t=>builderFrame(t)===18),'hammer aligned with construction');
    for(let t=BUILD_WALK;t<BUILD_FINISH;t+=.001)
      check(builderFrame(t)>=0 && builderFrame(t)<23,'hammer frame range');
    state.up.crew=8;
  });
  await dock();
  await run(()=>{
    const o=state.docked;
    o.beasts=[];o.boss=null;
    closePanels();
    const c=crew[1];
    for(let i=0;i<40;i++)updateCrew(.05);
    check(insideIsland(o,c.x,c.y) && !c.aboard,'on shore');
    const surface=document.createElement('canvas');
    surface.width=96;surface.height=64;
    const context=surface.getContext('2d');
    function frame(n){
      context.clearRect(0,0,96,64);
      check(paintSailor(context,c.idx,'hamering',n,48,39),'render game sprite');
      return surface.toDataURL();
    }
    check(frame(16)!==frame(18),'raise and strike differ');
    const portrait=idx=>{
      context.clearRect(0,0,96,64);
      paintSailor(context,idx,'idle',0,48,39);
      return surface.toDataURL();
    };
    const first=portrait(1);
    check(first!==portrait(5) && first===portrait(1),'stable variation within a hair style');
    const cap=captainUnit();
    cap.st='shore';
    const sword=makeGear('sword',1);
    state.equip[0]={weapon:sword};
    cap.atkT=sword.cd;cap.swing={age:0,direction:-1};
    const hit=captainSailorPose(cap,0,false);
    check(hit.key==='attack' && hit.frame===6,'shared impact frame');
    cap.swing=null;
    delete state.equip[0];
    cap.punch={age:0,direction:1};
    const punches=new Set();
    for(let i=0;i<5;i++){
      cap.punch.age=i*.05;
      const pose=captainSailorPose(cap,0,false);
      check(pose.key==='punch','no sword in unarmed animation');
      context.clearRect(0,0,96,64);
      paintSailor(context,0,pose.key,pose.frame,48,39,1,1,false,false,true);
      punches.add(surface.toDataURL());
    }
    check(punches.size===5,'distinct punch frames');
    cap.punch=null;cap.atkT=0;
  });
  await shot('sailors-ashore');
};
