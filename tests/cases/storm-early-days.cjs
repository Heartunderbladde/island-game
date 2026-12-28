module.exports=async ({p})=>{
  await p.evaluate(()=>{
    const random=Math.random;
    try{
      Math.random=()=>.3;
      for(day=1;day<=3;day++){
        weather='rain'; weatherT=0; updateWeather(.01);
        check(weather===(day<=2?'rain':'storm'),'weather day '+day);
      }
    }finally{Math.random=random}
    save();
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    suppressSave=true;
    localStorage.setItem(SAVE_KEY,JSON.stringify({...d,day:2,weather:'storm'}));
  });
  await p.reload();
  await p.evaluate(()=>{
    check(day===2&&weather!=='storm','old storm save');
  });
};
