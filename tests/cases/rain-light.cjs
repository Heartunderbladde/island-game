module.exports=async({run,shot})=>{
  await run(()=>{
    Math.random=seededRandom(331);
    const w=ctx.canvas.width,h=ctx.canvas.height;
    cam.x=260;cam.y=260;
    Object.assign(boat,{x:cam.x+viewW()/2,y:cam.y+viewH()/2,angle:0});
    const pixels=()=>ctx.getImageData(0,0,w,h).data;
    const change=(a,b)=>a.reduce((s,v,i)=>s+(Math.abs(v-b[i])>5),0);
    const avg=(a,c=1)=>{let s=0;for(let i=c;i<a.length;i+=4)s+=a[i];return s/(w*h)};
    const frame=(sky,clock,flash=0)=>{
      weather=sky;dayTime=clock;updateCloudCover(2);
      lightningFlash=flash;
      render(7);
      return pixels();
    };
    const noon=frame('sunny',.385);
    check(sceneDaylight().direct>.9,'sun');
    const night=frame('sunny',.9);
    check(sceneDaylight().moon>0&&avg(night)<avg(noon),'moon');
    const wet=frame('rain',.385);
    check(!sceneDaylight().direct&&avg(wet)>avg(night)&&avg(wet,2)>avg(wet,0),'cool readable rain');
    const ripples=drawRainRipples,rain=drawRain,hull=drawWetHull,cloud=drawCloudLight;
    try{
      drawRainRipples=()=>{};
      check(change(wet,frame('rain',.385))>500,'water impacts');
      drawRainRipples=ripples;drawRain=()=>{};
      check(change(wet,frame('rain',.385))>1500,'rain layers');
      drawRain=rain;drawWetHull=()=>{};
      check(change(wet,frame('rain',.385))>50,'wet rail');
      drawWetHull=hull;drawCloudLight=()=>{};
      check(change(wet,frame('rain',.385))>w*h/2,'diffuse veil');
    }finally{drawRainRipples=ripples;drawRain=rain;drawWetHull=hull;drawCloudLight=cloud}
    const dark=frame('storm',.9);
    check(!sceneDaylight().moon&&!sceneDaylight().direct,'no moon under clouds');
    const peak=frame('storm',.9,.35),tail=frame('storm',.9,.15),after=frame('storm',.9,0);
    check(avg(peak)>avg(tail)+15&&avg(peak)<175&&avg(tail)>avg(dark)+3&&
      !change(dark,after),'short flash fades to baseline');
    const gain=(x,y)=>{const i=(y*w+x)*4+1;return peak[i]-dark[i]};
    check(gain(w/2+80,h/2)>gain(10,10)+20,'localized illumination');
    weather='sunny';updateCloudCover(.3);
    check(cloudCover>0&&cloudCover<1,'clears gradually');
    // 船上人物有独立动作，允许少量局部像素变化。
    check(change(noon,frame('sunny',.385))<w*h*.001&&cloudCover===0,'clear baseline restored');
    const building=(cloud,flash)=>{
      ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,100,100);
      frameLight={cloud,flash};drawBuilding(50,60,'house',7,2);frameLight=null;
      ctx.restore();return ctx.getImageData(30,30,40,17).data;
    };
    const roof=building(1,0);
    check(change(roof,building(0,0))>50&&change(roof,building(1,1))>50,'wet roof reflects lightning');
    const p=startingIsland.jetty.landing;
    cam.x=p.x-viewW()/2;cam.y=p.y-viewH()/2;
    lightningBolt={x:p.x,y:p.y,seed:3,life:.35};
    frame('storm',.9,.35);
  });
  await shot('rain-light');
};
