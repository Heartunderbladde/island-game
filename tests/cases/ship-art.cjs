module.exports=async({run,shot})=>{
  await run(async()=>{
    await sailorAtlas.decode();
    for(let i=1;i<=8;i++)for(let j=0;j<8;j++){
      const a=j*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
      state.up.hull=i;state.up.sail=i;state.docked=null;
      Object.assign(boat,{angle:a,vx:c*70,vy:s*70});
      const {L,W}=boatHullDims(i),{bow,stern}=mainShipWaterline(L,W);
      wake.length=0;wakeT=0;emitMainWake(70,.1);
      check(Math.hypot(wake[0].x-boat.x+c*stern,wake[0].y-boat.y+s*stern)<.01,'wake');
      cannonMuzzle(a);
      const m=cannonBursts.pop();
      check(Math.hypot(m.x-boat.x-c*bow,m.y-boat.y-s*bow)<.01,'bow muzzle');
      const {x,y,top}=mainRig(i,L,W,a);
      const draw=()=>{
        ctx.clearRect(0,0,200,200);ctx.save();ctx.translate(100,100);
        ctx.rotate(a);drawBowFoam(L,W,1);ctx.restore();
        const alpha=(x,y)=>ctx.getImageData(100+Math.round(x),100+Math.round(y),1,1).data[3];
        const foam=alpha(c*bow,s*bow)||alpha(c*(bow-1),s*(bow-1));
        ctx.save();ctx.translate(100,100);drawBoatSailArt(i,L,W,1,a);ctx.restore();
        check(y-top>W&&alpha(x,top+1)&&alpha(x,y-1),'upright mast '+i);
        drawBoat(1);return foam;
      };
      check(draw(),'moving foam '+i+'/'+j);
      wake.length=0;state.docked=startingIsland;
      check(!draw(),'still water');
    }
    state.docked=null;render(2);
  });
  await shot('ship-art');
};
