module.exports=async({run,shot})=>{
  await run(()=>{
    const random=seededRandom(812);
    weather='sunny';bossStormT=0;viewScale=1;cam.x=260;cam.y=260;
    Object.assign(boat,{x:cam.x+viewW()/2,y:cam.y+viewH()/2});
    updateRainImpacts(0,random);
    check(!rainImpacts.length,'sun');
    weather='rain';updateCloudCover(2);updateRainImpacts(1,random);
    const count=rainImpacts.length;
    check(count>=20,'rain on open sea');
    const d=rainImpacts.find(d=>d.age<.2&&d.x>cam.x+45&&d.y>cam.y+35);
    const {x,y,age}=d;
    cam.x+=20;cam.y+=10;viewScale=.8;
    updateRainImpacts(1.1,random);
    check(rainImpacts.includes(d)&&x===d.x&&y===d.y&&d.age>age,'world anchor');
    updateRainImpacts(1.7,random);
    check(!rainImpacts.includes(d),'expired');
    const old=rainImpacts.slice();
    cam.x+=viewW();updateRainImpacts(1.7,random);
    check(old.length&&!rainImpacts.length,'outside view');
    const o=startingIsland;
    const shore=islandCellPoint(o,o.shape.shore[0]);
    const dry=p=>!rainOpenWater(p.x,p.y,islands);
    check(dry(shore)&&dry(o.jetty.edge)&&dry(o.jetty.raw),'beach and jetty');
    const beach=o.shape.shore.find(k=>o.shape.sea[k+1]);
    check(beach!==undefined&&dry(islandCellPoint(o,beach+1)),'shallow sea next to land');
    check(dry(islandCellPoint(o,o.shape.cells[Math.floor(o.shape.cells.length/2)])),'inland');
    const lake=islands.find(i=>i.shape&&i.shape.sea.some((v,k)=>!v&&!i.shape.land[k]));
    check(lake&&dry(islandCellPoint(lake,lake.shape.sea.findIndex((v,k)=>!v&&!lake.shape.land[k]))),'inland water');
    cam.x=shore.x-viewW()/2;cam.y=shore.y-viewH()/2;
    weather='storm';dayTime=.9;updateCloudCover(2);
    for(let i=0;i<100;i++){
      updateRainImpacts(2+i*.05,random);
      check(rainImpacts.length<=(mobileMode?64:RAIN_LIMIT),'bounded');
      for(const q of rainImpacts){
        const k=islandPixel(o,q.x,q.y);
        check(k<0||o.shape.sea[k],'sea mask');
        check(q.x>=cam.x&&q.x<cam.x+viewW()&&q.y>=cam.y&&q.y<cam.y+viewH(),'in view');
      }
    }
    check(rainImpacts.length,'coastal storm');
    viewScale=1;cam.x=260;cam.y=260;
    updateRainImpacts(9,random);
    check(rainImpacts.length>count&&rainImpacts.every(q=>q.size>=6),'stronger storm');
    const pixels=()=>ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;
    render(9);
    const storm=pixels(),draw=drawRainRipples;
    try{
      drawRainRipples=()=>{};render(9);
      const without=pixels();
      check(storm.reduce((n,v,i)=>n+(Math.abs(v-without[i])>10),0)>900,'visible impacts at night');
    }finally{drawRainRipples=draw}
    const q=rainImpacts[0];
    rainImpacts.length=1;
    q.x=cam.x+40;q.y=cam.y+40;
    const bounds=phase=>{
      ctx.clearRect(0,0,80,80);
      q.age=phase*q.life;drawRainRipples(9,{cloud:1});
      const data=ctx.getImageData(0,0,80,80).data;
      let left=80,top=80;
      for(let i=0;i<6400;i++)if(data[4*i+3]){
        left=Math.min(left,i%80);top=Math.min(top,Math.floor(i/80));
      }
      return {left,top};
    };
    const splash=bounds(.18),ring=bounds(.8);
    check(splash.top<ring.top&&ring.left<splash.left,'droplets fall and ring expands');
    weather='windN';updateRainImpacts(9.1,random);check(!rainImpacts.length,'stops');
    weather='storm';updateRainImpacts(10,random);render(10);
  });
  await shot('rain-particles');
};
