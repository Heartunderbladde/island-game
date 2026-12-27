// 在 media.json 对应数组填入 "audio/..." 本地路径，然后重新构建。
// 普通版按需播放，离线版由构建脚本注入 data URL。独立随机流不影响玩法。
SFX.media=(()=>{
  const slots=/* @media */{};
  const failed=new Set(),hits=new Set();
  let unlocked=false,random,rain=null,waves=null,song=null,nextHit=0;
  let gull=null,nextGull=0;
  const bags=new Map();
  let stopped=false,block=null,gap=1,wait=0,fadeRate=0;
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
    if(v===song)song=null;
  }
  function start(src,loop,volume){
    if(!src)return null;
    try{
      const audio=new Audio(),v={audio,src};
      audio.loop=loop;audio.volume=volume;
      audio.onended=()=>{if(v===song)wait=gap;release(v)};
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
  function nextTrack(key){
    if(!bags.has(key))bags.set(key,{queue:[],previous:null});
    const bag=bags.get(key),queue=bag.queue;
    while(queue.length&&failed.has(queue.at(-1)))queue.pop();
    if(!queue.length){
      queue.push(...new Set(slots[key].filter(src=>!failed.has(src))));
      for(let i=queue.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [queue[i],queue[j]]=[queue[j],queue[i]];
      }
      const last=queue.length-1;
      if(last>0&&queue[last]===bag.previous)[queue[0],queue[last]]=[queue[last],queue[0]];
    }
    return bag.previous=queue.pop();
  }
  function musicBlock(){
    const available=src=>!failed.has(src);
    if(state.docked&&!rally.active&&crew.some(c=>c.st==='wait'&&c.campSeat&&c.campAge>0)&&
       slots.campfire.some(available))return 'campfire';
    return slots.ukulele.some(available)?'ukulele':null;
  }
  // 两套曲序共用一个播放器。切换时先释放旧曲，再按当下场景选新曲。
  function updateMusic(dt,active){
    if(!active||!SFX.pref.music){
      release(song);block=null;wait=0;
      return;
    }
    const next=stopped?null:musicBlock();
    if(next!==block){
      adjust(song,0,dt*(stopped?fadeRate:.36));
      if(song)return;
      block=next;wait=0;
    }
    if(!block)return;
    if(!song){
      wait-=dt;
      if(wait<=0)song=start(nextTrack(block),false,0);
    }
    adjust(song,.18,dt*.3);
  }
  function playUkulele(options={}){
    if(!unlocked||!SFX.pref.music||over||document.hidden||!slots.ukulele.length)return false;
    gap=Number.isFinite(options.gap)?Math.max(0,options.gap):1;
    stopped=false;update(0);
    return !!block;
  }
  function stopUkulele(fade=.5){
    stopped=true;wait=0;
    if(song&&fade>0&&song.audio.volume)fadeRate=song.audio.volume/fade;
    else release(song);
  }
  function update(dt){
    if(!unlocked&&!gull&&!rain&&!waves&&!song&&!hits.size)return;
    const active=unlocked&&!document.hidden&&!over;
    updateMusic(dt,active);
    const effects=active&&SFX.pref.sfx;
    const wet=effects&&overcastWeather();
    if(!effects||wet)release(gull);
    if(!wet)for(const hit of hits)release(hit);
    // 海浪和雨声共用音效开关。先淡出上一段再切换，雨声不可用时回退到海浪。
    if(!effects){
      release(waves);release(rain);
    }else if(wet&&slots.rainAmbience.some(src=>!failed.has(src))){
      adjust(waves,0,dt*.3);
      if(!rain&&!waves)rain=start(pick('rainAmbience'),true,0);
      const level=weather==='storm'||bossStormT>0 ? .21 : .15;
      adjust(rain,level,dt*.18);
    }else{
      adjust(rain,0,dt*.18);
      if(!rain){
        if(!waves&&slots.waves.length)waves=start(pick('waves'),true,0);
        adjust(waves,SFX.bossMode||SFX.cbOn||song ? .016 : .075,dt*.08);
      }
    }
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
