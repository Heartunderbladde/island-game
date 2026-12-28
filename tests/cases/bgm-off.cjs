module.exports=async({p,run,dock,width,errors})=>{
  // 在页面脚本之前记录预载、播放和循环请求，离线内嵌的旧曲也必须保持冷启动。
  p.on('request',req=>{
    if(/\/audio\/(mondstadt-|dev-bgm)/.test(req.url()))errors.push('legacy BGM requested');
  });
  await p.addInitScript(()=>{
    window.legacyRequests=[];
    window.mediaPlays=[];
    const oldTrack=src=>{
      if(/mondstadt-|dev-bgm/.test(src))return true;
      if(!/\.mp3$|^data:audio\/mpeg/.test(src))return false;
      const slots=SFX.media.slots;
      return !slots.ukulele.includes(src)&&!slots.campfire.includes(src);
    };
    const AudioElement=window.Audio,play=HTMLMediaElement.prototype.play;
    window.Audio=function(...args){
      if(oldTrack(args[0]))legacyRequests.push('preload');
      return new AudioElement(...args);
    };
    HTMLMediaElement.prototype.play=function(){
      if(oldTrack(this.getAttribute('src')))legacyRequests.push('play');
      mediaPlays.push(this);
      return play.call(this);
    };
  });
  await p.reload();
  const unmute=()=>run(()=>{SFX.setSfx(true);SFX.setMusic(true)});
  await unmute();
  const gesture=()=>width===390?p.touchscreen.tap(200,400):p.keyboard.press('Shift');
  await gesture();
  await run(()=>check(SFX.ctx&&SFX.sfxGain,'gesture initialized effects'));
  await run(()=>{
    check(SFX.media.slots.ukulele.length===4&&SFX.media.slots.campfire.length===2,'music pools');
    check(!LEGACY_BGM_ENABLED&&!legacyRequests.length&&!SFX.devAudio,'legacy daily disabled');
    check(mediaPlays.filter(a=>SFX.media.slots.ukulele.includes(a.getAttribute('src'))&&!a.paused).length===1,
      'one authorized daily track after gesture');
    weather='sunny';weatherT=90;bossStormT=0;SFX.media.update(2);
    check(mediaPlays.some(a=>a.getAttribute('src')===SFX.media.slots.waves[0]&&!a.paused),'surf');
  });
  await dock();
  await run(()=>{
    const o=state.docked,interval=window.setInterval,osc=SFX.ctx.createOscillator;
    let timers=0,notes=0;
    window.setInterval=(...args)=>{timers++;return interval(...args)};
    SFX.ctx.createOscillator=function(){notes++;return osc.call(this)};
    const silent=()=>check(!legacyRequests.length&&!SFX.devAudio&&!SFX.cbAudio&&
      !SFX.cbOn&&!SFX.cbTimer&&!SFX.bossTimer&&!SFX.bossMode&&!timers&&!notes,'no old player or synth');
    SFX.updateBgm(1);silent();
    const pirate={hp:5,isRaider:true,aggro:true};
    o.beasts.push(pirate);
    check(isBgmCombat(),'pirate combat');
    SFX.updateBgm(1);SFX.combatBgm(true,true);silent();
    o.beasts.pop();SFX.combatBgm(false);SFX.updateBgm(1);silent();
    for(const mode of ['normal','final']){
      o.boss={hp:5,isFinal:mode==='final'};
      SFX.bossMusic(mode);SFX.updateBgm(1);silent();
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
      SFX.setMusic(false);SFX.setMusic(true);SFX.bossMusic(mode);silent();
      o.boss=null;SFX.bossMusic(false);SFX.updateBgm(1);silent();
    }
    window.setInterval=interval;
    SFX.play('pickup');SFX.play('hit');
    check(notes>=2&&SFX.sfxGain.gain.value>0,'short effects still synthesize');
    SFX.ctx.createOscillator=osc;
    weather='rain';SFX.media.update(2);
    check(mediaPlays.some(a=>a.getAttribute('src')===SFX.media.slots.rainAmbience[0]&&!a.paused),'rain');
    for(const [music,sfx] of [[false,true],[false,false],[true,true]]){
      $('btnAudio').click();
      check(SFX.pref.music===music&&SFX.pref.sfx===sfx&&!legacyRequests.length,'audio cycle');
    }
    save();
  });
  await p.reload();
  await unmute();
  await run(()=>{
    weather='sunny';weatherT=90;bossStormT=0;SFX.media.update(2);
    check(tutorial.done&&!mediaPlays.length&&!legacyRequests.length,'loaded save waits for gesture');
  });
  await gesture();
  await run(()=>{
    SFX.setMusic(false);SFX.media.update(2);
    const live=mediaPlays.filter(a=>!a.paused);
    check(live.length===1&&live[0].getAttribute('src')===SFX.media.slots.waves[0],'only surf after reload');
    check(!legacyRequests.length&&!SFX.devAudio&&!SFX.cbAudio&&!SFX.bossTimer,'no restart on reload');
  });
};
