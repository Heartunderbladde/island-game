module.exports=async({p,width,run})=>{
  await p.evaluate(offline=>{
    const {rainAmbience,waves}=SFX.media.slots;
    check(rainAmbience.length===1&&(offline
      ? rainAmbience[0].startsWith('data:audio/ogg;base64,')&&rainAmbience[0].length<3000000
      : rainAmbience[0]==='audio/rain-BV1MSwWeyEjB.ogg'),'local rain recording');
    const play=HTMLMediaElement.prototype.play;
    window.loops=[];
    window.live=()=>loops.filter(v=>!v.a.paused);
    window.only=key=>live().length===1&&live()[0].key===key&&live()[0].a.volume>0;
    HTMLMediaElement.prototype.play=function(){
      const src=this.getAttribute('src');
      const key=src===rainAmbience[0]?'rain':src===waves[0]?'waves':null;
      if(key){
        check(!live().length,'no overlapping weather loops');
        loops.push({key,a:this});
      }
      return play.call(this);
    };
    weather='sunny';weatherT=90;bossStormT=0;
    SFX.setMusic(false);SFX.setSfx(true);SFX.media.update(2);
    check(!loops.length,'gesture required');
  },!!process.env.GAME_FILE?.includes('island-game.html'));
  if(width===390)await p.touchscreen.tap(200,400);
  else await p.keyboard.press('Shift');
  await p.waitForFunction(()=>only('waves')&&live()[0].a.currentTime>0);
  await run(()=>{
    weather='rain';SFX.media.update(.1);
    check(live().length<=1,'rain transition');
  });
  await p.waitForFunction(()=>only('rain')&&live()[0].a.currentTime>0);
  await run(()=>{
    const a=live()[0].a;
    check(a.loop&&!a.error&&Math.abs(a.duration-170)<.1,'decoded rain');
    a.currentTime=a.duration-.25;
  });
  await p.waitForFunction(()=>only('rain')&&!live()[0].a.seeking&&live()[0].a.currentTime<3);
  await run(()=>{
    const m=SFX.media,a=live()[0].a;
    m.update(2);check(a.volume===.15,'rain level');
    weather='storm';m.update(1);
    check(only('rain')&&a.volume===.21,'storm strengthens same loop');
    weather='sunny';bossStormT=20;m.update(2);
    check(only('rain')&&!a.paused,'boss storm');
    SFX.setMusic(true);SFX.setMusic(false);
    check(only('rain')&&!a.paused,'music toggle preserves the same rain loop');
    SFX.setSfx(false);m.update(2);
    check(!live().length,'muting rain does not turn surf on');
    SFX.setSfx(true);m.update(2);check(only('rain'),'unmute');
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    check(!live().length,'hidden');
    delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
  });
  // 恢复可见后播放进度可能已非零，但音量仍在淡入。先等雷暴雨声恢复，再验证转晴时的尾音。
  await p.waitForFunction(()=>only('rain')&&live()[0].a.currentTime>0&&live()[0].a.volume===.21);
  await run(()=>{
    bossStormT=0;SFX.media.update(.1);
    check(only('rain'),'rain tail before surf');
  });
  await p.waitForFunction(()=>only('waves')&&live()[0].a.currentTime>0);
  await run(()=>{
    const m=SFX.media;
    check(!SFX.pref.music&&SFX.pref.sfx,'surf returns in effects only mode');
    const [src]=m.slots.rainAmbience;
    weather='rain';m.slots.rainAmbience=[];m.update(2);
    check(only('waves'),'missing rain falls back to waves');
    m.slots.rainAmbience=[src];m.update(2);
    check(only('rain'),'rain restored');
    m.slots.waves=[];weather='sunny';m.update(2);
    check(!live().length,'missing waves leaves clear sky quiet');
    weather='storm';m.update(2);
    check(only('rain'),'storm without waves');
  });
};
