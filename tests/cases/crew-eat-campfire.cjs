module.exports = async ({ run }) => {
  await run(()=>{
    const o=startingIsland;
    Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
    o.beasts=[];o.boss=null;pickups.length=0;
    dayTime=.3;state.up.crew=12;
    for(const k in o.res){
      o.res[k]=k==='wood'?1:0;
      o.max[k]=k==='wood'?50:0;
    }
    findNear();toggleDock();
    leaveGarrison();updateGarrison(.05);
    const ai=crew.filter(c=>!c.isCaptain);
    const seated=()=>ai.filter(c=>c.st==='wait' && c.campSeat && c.campAge>0);
    const players=()=>seated().filter(c=>c.ukulele);
    const working=()=>ai.filter(c=>c.st==='shore' || c.st==='gather' || c.st==='boat');
    const tick=()=>updateCrew(.05);
    const settle=()=>{
      for(let i=0;i<1600 && seated().length<10;i++) tick();
      check(seated().length===10 && players().length===2 && !o.res.wood,'ten resting after depletion');
    };
    tick();
    check(ai.length===10 && working().length===10 && !seated().length,'ordinary low stock before camp');
    settle();
    const [a,b]=ai;
    Object.assign(a,{st:'rest',hp:3,t:10,phase:0,campSeat:null,campAge:0});
    b.hp=5;b.campSeat=null;b.campAge=0;
    tick();
    check(a.campSeat && b.campSeat && !a.ukulele,'low hp seats');
    a.x=a.campSeat.x;a.y=a.campSeat.y;
    cam.x=a.x-100;cam.y=a.y-100;
    const rect=ctx.fillRect,label=worldLabel;
    const frames=[],bars=[];
    let meat;
    try{
      worldLabel=(s)=>check(s!=='??','no rest label');
      ctx.fillRect=function(x,y,w,h){
        if(this.fillStyle==='#df792e')meat=w;
        if(this.fillStyle==='#ff4a4a')bars.push(w);
        rect.call(this,x,y,w,h);
      };
      for(const t of [0,.9,1.7,2.5]){
        meat=0;drawCrew(a,t);frames.push(meat);tick();
      }
    }finally{ctx.fillRect=rect;worldLabel=label}
    check(frames.join()==='3,2,0,3' && bars[3]>bars[0],'meal and filling');
    o.res.wood=1;tick();
    check(a.campAge>0 && !a.ukulele && a.st==='rest' && Math.abs(a.hp-3.6)<.001,'seated recovery');
  });
};
