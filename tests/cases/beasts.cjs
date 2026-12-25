module.exports=async({run})=>{
  await run(()=>{
    const frames=new Set();
    const picture=(b,t)=>{
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,90,90);
      drawBeast(b,t);
      const pixels=ctx.getImageData(0,0,90,90).data;
      ctx.restore();
      check(pixels.some(v=>v),'visible beast');
      return pixels.join(',');
    };
    for(let seed=0;seed<3;seed++){
      const b={x:cam.x+45,y:cam.y+64,seed,flip:1,hp:4,atkT:0,growth:0};
      check(islandBeastPose(b,0).key==='idle','resting');
      const idle=picture(b,0);
      frames.add(idle);
      b.flip=-1;
      check(picture(b,0)!==idle,'mirrored');
      b.x-=2;
      const walk=islandBeastPose(b,.1);
      check(walk.key==='move'&&walk.step!==0,'displacement drives stride');
      picture(b,.1);
      b.aggro=true;
      check(islandBeastPose(b,.3).key==='alert','watching');
      const alert=picture(b,.3);
      b.atkT=.9;
      check(islandBeastPose(b,.3).key==='attack'&&picture(b,.3)!==alert,'bite at hit');
      check(islandBeastPose(b,.6).key==='alert','one bite per hit');
      b.atkT=.1;
      islandBeastPose(b,1);
      b.atkT=.8;
      check(islandBeastPose(b,1.1).key==='attack','next bite');
      b.hp=0;drawBeast(b,1.2);
      b.hp=4;b.growth=1;b.aggro=false;
      check(islandBeastPose(b,3).key==='idle','respawn');
      picture(b,3);
      check(!('stride' in b)&&b.hp===4&&b.atkT===.8,'render only');
      picture({...b,isBoss:true,isFinal:seed===2},3);
    }
    check(frames.size===3,'three species');
  });
};
