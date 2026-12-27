// 在 media.json 对应数组填入 "audio/..." 本地路径，然后重新构建。
// 普通版按需播放，离线版由构建脚本注入 data URL。独立随机流不影响玩法。
SFX.media=(()=>{
  const slots=/* @media */{};
  const failed=new Set(),hits=new Set();
  let unlocked=false,random,rain=null,waves=null,song=null,nextHit=0;
  let gull=null,nextGull=0;
  let playing=false,queue=[],previous=null,gap=1,wait=0,fadeRate=0;
  function pick(key){
    const list=slots[key].filter(src=>!failed.has(src));
    return list[Math.floor(random()*list.length)];
  }
  function release(v){
    if(!v)return;
    v.audio.onended=v.audio.onerror=null;
    v.audio.pause();
    hits.delete(v);
    if(v===gull)gull=null;
    if(v===rain)rain=null;
    if(v===waves)waves=null;
    if(v===song){song=null;wait=gap}
  }
  function start(src,loop,volume){
    if(!src)return null;
    try{
      const audio=new Audio(),v={audio,src};
      audio.loop=loop;audio.volume=volume;
      audio.onended=()=>release(v);
      const fail=err=>{
        if(!audio.onerror)return;
        if(err?.name==='NotAllowedError')unlocked=false;
        else failed.add(src);
        release(v);
      };
      audio.onerror=fail;
      audio.src=src;
      audio.play()?.catch(fail);
      return v;
    }catch{failed.add(src);return null}
  }
  function adjust(v,target,step){
    if(!v)return;
    const a=v.audio;
    a.volume+=Math.max(-step,Math.min(step,target-a.volume));
    if(!target&&!a.volume)release(v);
  }
  function rainImpact(storm){
    if(!unlocked||!slots.rainImpact.length||!SFX.pref.sfx||document.hidden||over||
       !overcastWeather()||hits.size>=2||performance.now()<nextHit)return;
    nextHit=performance.now()+(storm?110:180);
    const hit=start(pick('rainImpact'),false,.12);
    if(hit)hits.add(hit);
  }
  function seagull(){
    if(!unlocked||!slots.seagull.length||!SFX.pref.sfx||document.hidden||over||
       overcastWeather()||gull||performance.now()<nextGull)return;
    gull=start(pick('seagull'),false,.14);
    if(gull)nextGull=performance.now()+20000;
  }
  function nextTrack(){
    if(!queue.length){
      queue=[...new Set(slots.ukulele.filter(src=>!failed.has(src)))];
      for(let i=queue.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [queue[i],queue[j]]=[queue[j],queue[i]];
      }
      const last=queue.length-1;
      if(last>0&&queue[last]===previous)[queue[0],queue[last]]=[queue[last],queue[0]];
    }
    return queue.pop();
  }
  // 手势后调用 SFX.media.playUkulele({gap:1})，曲间间隔和停止淡出均以秒计。
  function playUkulele(options={}){
    if(!unlocked||!SFX.pref.music||over||document.hidden||!slots.ukulele.length)return false;
    gap=Number.isFinite(options.gap)?Math.max(0,options.gap):1;
    if(!playing){playing=true;wait=0;update(0)}
    return playing;
  }
  function stopUkulele(fade=.5){
    playing=false;queue=[];wait=0;
    if(song&&fade>0&&song.audio.volume)fadeRate=song.audio.volume/fade;
    else release(song);
  }
  function update(dt){
    if(!unlocked&&!gull&&!rain&&!waves&&!song&&!hits.size)return;
    const active=unlocked&&!document.hidden&&!over;
    const wet=active&&overcastWeather();
    // 天气决定环境音，开关只控制各自的声道。雨声缺失或解码失败才回退到海浪。
    const useRain=wet&&slots.rainAmbience.some(src=>!failed.has(src));
    if(!active||!SFX.pref.sfx||wet)release(gull);
    if(!wet||!SFX.pref.sfx)for(const hit of hits)release(hit);
    // 先淡出并释放上一段，再启动下一段，快速变天时也不会叠播。
    if(!active||!SFX.pref.music)release(waves);
    else if(useRain)adjust(waves,0,dt*.3);
    if(!active||!SFX.pref.sfx)release(rain);
    else{
      if(useRain&&!rain&&!waves)rain=start(pick('rainAmbience'),true,0);
      const level=weather==='storm'||bossStormT>0 ? .21 : .15;
      adjust(rain,useRain?level:0,dt*.18);
    }
    if(!active||!SFX.pref.music){
      if(playing||song)stopUkulele(0);
      return;
    }
    if(!useRain&&!rain){
      if(!waves&&slots.waves.length)waves=start(pick('waves'),true,0);
      adjust(waves,SFX.bossMode||SFX.cbOn||playing ? .016 : .075,dt*.08);
    }
    if(playing&&!song){
      wait-=dt;
      if(wait<=0){
        const src=nextTrack();
        if(!src){playing=false;return}
        song=start(src,false,0);
        if(song)previous=src;
      }
    }
    adjust(song,playing ? .26 : 0,dt*(playing ? .5 : fadeRate));
  }
  function unlock(e){
    if(!e.isTrusted||unlocked)return;
    random??=seededRandom(Date.now()>>>0);
    unlocked=true;update(0);
  }
  for(const type of ['keydown','mousedown','touchend'])
    addEventListener(type,unlock,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>update(0));
  return {slots,update,rainImpact,seagull,playUkulele,stopUkulele};
})();
SFX.rainImpact=SFX.media.rainImpact;
