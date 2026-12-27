module.exports=async({run,shot})=>{
  await run(()=>{
    const {width:w,height:h}=ctx.canvas;
    const pixels=()=>ctx.getImageData(0,0,w,h).data;
    // 固定空海面与船心，比较真实渲染中开启、关闭投影的像素差。
    cam.x=-1000;cam.y=-1000;
    boat.x=cam.x+viewW()/2;boat.y=cam.y+viewH()/2;
    const sample=(time,sky)=>{
      dayTime=time;weather=sky;updateCloudCover(2);updateHUD();
      render(5);
      const lit=pixels(),hud=$('weather').textContent;
      const cast=castDayShadow;
      try{castDayShadow=()=>{};render(5)}finally{castDayShadow=cast}
      const base=pixels();
      let min=w,max=0,count=0,red=0,blue=0,left=0,right=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4;
        if(base[i+1]>lit[i+1]+4){min=Math.min(min,x);max=Math.max(max,x);count++}
        red+=lit[i];blue+=lit[i+2];
        if(x<w/2)left+=lit[i];else right+=lit[i];
      }
      return {hud,count,center:(max+min-w)/2,span:Math.max(0,max-min),
        red:red/(w*h),blue:blue/(w*h),bias:(right-left)/(w*h)};
    };
    const rise=sample(.075,'sunny'),noon=sample(.385,'sunny'),set=sample(.685,'windE'),night=sample(.9,'sunny');
    check(rise.center<0 && set.center>0 && rise.span>noon.span+8 && set.span>noon.span+8,
      'ship shadows reverse and shorten '+JSON.stringify([rise,noon,set]));
    check(rise.bias>2 && set.bias<-2 && rise.red>noon.red+20 && set.red>noon.red+20,'warm directional water');
    check(night.blue<noon.blue*.7 && night.blue>night.red && night.count>0,'blue night');
    check([rise,noon,set].every(f=>f.hud.includes('☀')) && night.hud.includes('🌙') && !night.hud.includes('☀'),'phase HUD');
    for(const sky of ['rain','storm']){
      weather=sky;dayTime=.685;
      check(!sceneDaylight().direct,'direct light stops immediately');
      const before=cloudCover;
      updateCloudCover(.1);
      check(cloudCover>before && cloudCover-before<.1,'continuous clouds');
      const wet=sample(.685,sky);
      check(!wet.count && Math.abs(wet.bias)<1 && wet.red<set.red-20,'diffuse coast and water '+sky);
      for(const time of [.075,.385,.685,.9]){
        dayTime=time;updateHUD();
        check(!/[☀🌞🌅🌄]/u.test($('weather').textContent),'no solar HUD '+sky);
      }
    }
    for(const [clock,dark] of [[.049,true],[.05,false],[.72,false],[.721,true]]){
      dayTime=clock;check(isNight()===dark && DAY_LEN===180,'three-minute day, same light thresholds');
    }
    const o=startingIsland,p=o.jetty.landing;
    Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
    cam.x=p.x-viewW()/2;cam.y=p.y-viewH()/2;
    // 同一岸线和建筑前后对照，验证有光的像素随天气消失。
    o.buildings.push({pos:o.firePos,type:'house',level:1,hp:100});
    for(const sky of ['sunny','rain','storm']){
      dayTime=.075;weather=sky;updateCloudCover(2);
      render(5);
      const lit=pixels(),shore=islandDaylight;
      try{islandDaylight=()=>{};render(5)}finally{islandDaylight=shore}
      const base=pixels();
      check(lit.some((v,i)=>v>base[i]+10)===(sky==='sunny'),'lit shore '+sky);
    }
    o.buildings.pop();
    weather='sunny';dayTime=.075;updateCloudCover(2);
    render(5);
  });
  await shot('daylight');
};
