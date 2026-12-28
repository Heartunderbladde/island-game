module.exports=async ({p})=>{
  await p.evaluate(()=>{
    const o=startingIsland;
    Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
    state.up.crew=5;findNear();toggleDock();leaveGarrison();
    const rect=ctx.fillRect,label=worldLabel;
    let meat,bone,bar;
    try{
      worldLabel=s=>check(s!=='休整','no label');
      ctx.fillRect=function(x,y,w,h){
        if(this.fillStyle==='#df792e')meat=w;
        if(this.fillStyle==='#fff1cf')bone=true;
        if(this.fillStyle==='#ff4a4a')bar=w;
        rect.call(this,x,y,w,h);
      };
      for(const [c,draw] of [[crew[1],drawCrew],[o.garrisonCrew[0],drawGWorker]]){
        Object.assign(c,{st:'rest',hp:2,delay:0,t:10,phase:0});
        cam.x=c.x-100;cam.y=c.y-100;
        const frame=t=>{meat=bar=0;bone=false;draw(c,t);return meat};
        check(frame(0)===3&&bar>0,'meal and bar');
        const before=bar;
        if(c===crew[1])updateCrew(.1);else updateGarrisonCombat(o,.1);
        check(frame(.85)===2&&bar>before,'bite and healing '+[c.idx,c.hp,c.st,bar,before,meat]);
        check(!frame(1.7)&&bone,'bone');
        cam.x=c.x+200;check(!frame(0)&&!bar,'offscreen');
      }
    }finally{ctx.fillRect=rect;worldLabel=label}
  });
};
