module.exports=async({run,shot})=>{
  await run(async()=>{
    await sailorAtlas.decode();
    state.docked=null;
    const {x,y}=boat;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
      Object.assign(boat,{x,y,angle:a,vx:60*dx,vy:60*dy});
      state.up.hull=i+1;
      const {L,W}=boatHullDims(state.up.hull);
      wake.length=0;wakeT=0;
      updateBoat(.01);
      const p=wake[0];
      check(p&&Math.abs((boat.x-p.x)*dx+(boat.y-p.y)*dy-L/2-3)<.01,'stern distance '+i);
      check(Math.abs((boat.x-p.x)*dy-(boat.y-p.y)*dx)<.01,'stern direction '+i);
      const before=[boat.x,boat.y,boat.angle,boat.vx,boat.vy].join(',');
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,128,128);
      ctx.translate(64,64);ctx.rotate(boat.angle);
      drawBowFoam(L,W,.4);
      ctx.restore();
      const pixels=ctx.getImageData(0,0,128,128).data;
      let left=0,right=0;
      for(let j=0;j<pixels.length;j+=4){
        if(!pixels[j+3])continue;
        const px=(j/4)%128-63.5,py=Math.floor(j/512)-63.5;
        if(px*dx+py*dy>L/2+3){
          if(px*dy-py*dx>0)left++;else right++;
        }
      }
      check(left&&right,'foam on both sides of bow '+i);
      render(.4);
      check(before===[boat.x,boat.y,boat.angle,boat.vx,boat.vy].join(','),'visual only');
    }
    const fast=bowFoamStrength();
    state.docked=startingIsland;
    const p=wake[0];p.life=.24;
    updateBoat(.15);
    check(wake.length===1&&bowFoamStrength()>0&&bowFoamStrength()<fast,'docked fade');
    wake.length=0;
    check(!bowFoamStrength(),'docked at rest');
    state.docked=null;boat.vx=2;boat.vy=0;
    check(!bowFoamStrength(),'coasting below threshold');
    boat.vx=20;
    check(bowFoamStrength()>0&&bowFoamStrength()<fast,'light spray');
    boat.vx=60;boat.angle=0;
    render(.5);
  });
  await shot('ship-wake');
};
