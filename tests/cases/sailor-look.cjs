module.exports = async ({run,dock,p})=>{
  await run(async()=>{
    await sailorAtlas.decode();
    state.up.crew=11;
  });
  await dock();
  await run(()=>{
    const o=state.docked, people=crew.slice(1), cap=captainUnit();
    check(people.length===10 && people.every(c=>c.look && Object.isFrozen(c.look)),'profiles created before drawing');
    check(!cap.look && sailorLookFor(cap)===captainLook,'captain is independent');
    const surface=document.createElement('canvas');
    surface.width=80;surface.height=48;
    const c=surface.getContext('2d',{willReadFrequently:true});
    const frame=(w,key,n,face=1)=>{
      c.clearRect(0,0,80,48);
      check(paintSailor(c,w,key,n,32,36,face),'paint '+key);
      return surface.toDataURL();
    };
    const signature=w=>JSON.stringify(sailorLookFor(w));
    const profiles=people.map(signature),portraits=people.map(w=>frame(w,'idle',0));
    check(new Set(profiles).size>=8 && new Set(portraits).size>=8,'distinct profiles and portraits');
    const w=people[0], look=w.look;
    // 验证头巾、帽子、发色、眼罩、胡须和衣装都影响像素，且不移动轮廓。
    const base={row:2,hat:0,hair:0,dye:1,beard:false,patch:false};
    const variants=[{}, {hat:1}, {hat:2}, {hair:3}, {dye:7}, {patch:true}, {beard:true}];
    const masks=new Set();
    const drawn=variants.map(v=>{
      const image=frame({look:{...base,...v}},'idle',0);
      masks.add(c.getImageData(0,0,80,48).data.filter((_,i)=>i%4===3).join());
      return image;
    });
    check(new Set(drawn).size===variants.length && masks.size===1,'visible parts inside silhouette');
    const frames=()=>Object.entries(sailorStrips).flatMap(([key,s])=>
      Array.from({length:s.frames},(_,n)=>frame(w,key,n,n%2?-1:1)));
    const before=frames(), random=Math.random;
    crew.push(crew.splice(1,1)[0]);syncMainCrewRoster();
    check(w.idx===10 && w.look===look,'main roster reindexed');
    state.equip[w.idx]={weapon:makeGear('sword',1)};
    const strip=sailorStripImage;
    let calls=0;
    function uses(expected,draw,label){
      calls=0;
      sailorStripImage=(person,key,captain)=>{
        check(typeof person==='object' && sailorLookFor(person,captain)===expected,label+' profile');
        calls++;
        return strip(person,key,captain);
      };
      draw();
      check(calls>0,label+' rendered');
      sailorStripImage=strip;
    }
    const oldCam={x:cam.x,y:cam.y};
    try{
      Math.random=()=>{throw Error('random during rendering')};
      check(frames().every((f,i)=>f===before[i]),'every frame unchanged after reindex and equipment');
      for(let i=0;i<people.length;i++){
        const a=people[i];
        check(signature(a)===profiles[i] && frame(a,'idle',0)===portraits[i],'stable person '+i);
      }
      cam.x=w.x-80;cam.y=w.y-70;
      for(const st of ['shore','gather','fight','down','injured','wait']){
        Object.assign(w,{st,pick:'wood',target:st==='fight'?{x:w.x+2,y:w.y,hp:20}:null});
        if(st==='wait')Object.assign(w,{campSeat:{face:-1},campAge:3,ukulele:true});
        for(let i=0;i<6;i++){
          if(st==='shore')w.x+=i%2?-.1:.1;
          uses(look,()=>drawCrew(w,i*.2),st);
        }
      }
      Object.assign(w,{campSeat:null,campAge:0,ukulele:false,st:'shore',battleWound:true});
      uses(look,()=>drawCrew(w,1),'bandages');
      w.battleWound=false;
      uses(look,()=>drawBuilder({worker:w,b:{pos:w},x:w.x,y:w.y,age:BUILD_WALK+.1}),'builder');
      const f={c:{idx:w.idx},x:5,y:5,hp:10,maxHp:10,cd:1,atkT:.2,range:8,side:0};
      uses(look,()=>paintArenaSailor(c,f,32,36,1),'boarding proxy');
      f.c.idx=2;
      f.casualty='wounded';
      uses(look,()=>paintArenaSailor(c,f,32,36,2),'wounded proxy');
      f.casualty=null;
      caveRun={phase:'walk'};
      uses(look,()=>drawCaveSailor(c,f,32,36,1,1,false),'cave walk');
      uses(look,()=>drawCaveSailor(c,f,32,36,1,1,true),'cave battle');
    }finally{
      caveRun=null;sailorStripImage=strip;Math.random=random;
    }
    leaveGarrison();
    const g=o.garrisonCrew.at(-1);
    check(g.look===look,'profile goes with transfer');
    const slot=g.idx;
    leaveGarrison();
    check(g.idx!==slot && g.look===look && frame(g,'idle',0)===portraits[0],'reindex garrison');
    cam.x=g.x-80;cam.y=g.y-70;
    uses(look,()=>drawGWorker(g,1),'patrol');
    g.post={type:'lumber',pos:g};
    uses(look,()=>drawProductionWorker(g,1),'production');
    g.post=null;
    withdrawGarrison();withdrawGarrison();
    check(crew.at(-1).look===look,'profile returns to ship');
    Object.assign(cam,oldCam);
    save();
    check(!localStorage.getItem(SAVE_KEY).includes('"look":'),'no profile in save');
  });
  await p.reload();
  await run(async()=>{
    await sailorAtlas.decode();
    if(!state.docked){
      const o=startingIsland;
      Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
      findNear();toggleDock();
    }
    check(crew.length===11 && crew.slice(1).every(w=>w.look),'recreated profiles after load');
    render(1);
  });
};
