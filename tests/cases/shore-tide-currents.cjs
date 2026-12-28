module.exports=async({run})=>run(()=>{
  const o=startingIsland,rect=ctx.fillRect,move=ctx.moveTo;
  cam.x=o.x-200;cam.y=o.y-120;
  let points=[];
  try{
    ctx.fillRect=function(...a){points.push(a);rect.apply(this,a)};
    const shore=d=>{
      points=[];dayTime=d;drawNaturalCoast(o,1,{cloud:0,night:0});
      return JSON.stringify(points);
    };
    const low=shore(.385);
    check(points.length>10 && tideLevel()<.01 && low!==shore(.885) && tideLevel()>.99 && low===shore(.385),'tidal wash');
    ctx.moveTo=function(x,y){points.push([x,y]);move.call(this,x,y)};
    for(weather of WIND_TYPES){
      points=[];drawWindCurrents(0);drawWindCurrents(.1);
      const w=windVector();
      check(points.slice(0,44).some(([x,y],i)=>{
        const [a,b]=points[i+44];
        return (a-x)*w.x+(b-y)*w.y>0;
      }),'current '+weather);
    }
    weather='sunny';points=[];drawWindCurrents(1);check(!points.length,'calm');
  }finally{ctx.fillRect=rect;ctx.moveTo=move}
});
