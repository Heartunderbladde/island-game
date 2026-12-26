module.exports=async({run,dock,shot})=>{
  await run(()=>{state.up.crew=6});
  await dock();
  await run(()=>{
    const o=state.docked;
    state.up.crew=30;o.beasts=[];weather='sunny';updateCloudCover(2);
    for(const k in state.res)state.res[k]=1000;
    check(build(o,'quarry'),'quarry');
    updateConstruction(2.1);o.garrison=1;syncGarrisonRoster();
    const w=o.garrisonCrew[0];
    for(let i=0;i<1500&&!atProductionPost(w);i++)updateGWorkers(o,.05);
    check(atProductionPost(w),'posted');
    const c=crew.find(c=>!c.isCaptain);
    Object.assign(c,{...o.jetty.landing,aboard:false,hidden:false,delay:0,pick:'stone',_visX:null,_visY:null});
    dayTime=.71;updateTime(.1*DAY_LEN);state.torchMode=true;
    // 逐像素对比有无手持图层，涵盖人物实际绘制路径。
    const compare=(person,expect)=>{
      cam.x=person.x-80;cam.y=person.y-80;
      const draw=person===w?drawGWorker:drawCrew;
      const sample=()=>{
        ctx.clearRect(0,0,160,160);draw(person,1);
        return ctx.getImageData(0,0,160,160).data;
      };
      const lit=sample(),torch=drawHandTorch;
      try{
        drawHandTorch=()=>{};
        const base=sample();
        check(lit.some((v,i)=>v>base[i]+50)===expect,'torch '+person.st+' '+expect);
      }finally{drawHandTorch=torch}
    };
    for(const st of ['shore','boat','toPickup','gather','explore','wait','rest','fight','flee']){
      c.st=st;c.campSeat=st==='wait'?campfireSeats(o)[0]:null;c.campAge=st==='wait'?1:0;
      compare(c,!['wait','rest','fight','flee'].includes(st));
    }
    c.st='shore';c.aboard=true;compare(c,false);c.aboard=false;
    for(const person of [c,w]){
      dayTime=.81;state.res.wood=2;state.torchMode=true;compare(person,true);
      state.torchMode=false;compare(person,false);
      state.torchMode=true;state.res.wood=0;compare(person,false);
      dayTime=.4;state.res.wood=2;compare(person,false);
    }
    const sample=(time,sky)=>{
      dayTime=time;weather=sky;updateCloudCover(2);
      const light=sceneDaylight();
      drawDaylitSea(5,light);
      const data=ctx.getImageData(0,0,Math.floor(viewW()),Math.floor(viewH())).data;
      let bias=0;
      for(let i=0;i<data.length;i+=4)bias+=data[i]*(i/4%Math.floor(viewW())<viewW()/2?-1:1);
      return {...light,bias};
    };
    const a=sample(.8,'sunny'),b=sample(.98,'sunny'),wet=sample(.8,'rain');
    check(a.shadowX<0&&b.shadowX>0&&a.bias>wet.bias&&b.bias<wet.bias,'moon path and sea');
    check(!wet.moon&&!wet.direct&&a.moon>0,'diffuse rain');
    day++;check(sample(.8,'sunny').moonPhase!==a.moonPhase,'phase');
    cam.x=w.x-viewW()/2;cam.y=w.y-viewH()/2;
    $('dockPanel').style.display='none';render(5);
  });
  await shot('night-light');
};
