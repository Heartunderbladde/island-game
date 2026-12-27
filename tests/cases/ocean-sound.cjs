module.exports=async({p,width,run})=>{
  const offline=!!process.env.GAME_FILE?.includes('island-game.html');
  await p.evaluate(offline=>{
    const slots=SFX.media.slots,src=slots.waves[0];
    check(slots.waves.length===1&&(offline?src.startsWith('data:audio/ogg;base64,')&&src.length<3000000:src==='audio/waves-BV1hi4y187jn.ogg'),'local source');
    const play=HTMLMediaElement.prototype.play;
    window.surfVoices=[];
    HTMLMediaElement.prototype.play=function(){
      if(this.getAttribute('src')===src)surfVoices.push(this);
      return play.call(this);
    };
    weather='sunny';weatherT=90;bossStormT=0;
    SFX.setSfx(true);SFX.setMusic(true);SFX.media.update(1);
    check(!surfVoices.length,'cold start waits for gesture');
  },offline);
  if(width===390)await p.touchscreen.tap(200,400);
  else await p.keyboard.press('Shift');
  await p.waitForFunction(()=>surfVoices[0]?.currentTime>0&&surfVoices[0].volume>0);
  await run(()=>{
    const [a]=surfVoices;
    check(a.loop&&Math.abs(a.duration-180)<.1&&!a.error&&a.volume<=.075&&surfVoices.length===1,'one decoded waves loop');
    a.currentTime=a.duration-.25;
  });
  await p.waitForFunction(()=>!surfVoices[0].seeking&&surfVoices[0].currentTime<3&&!surfVoices[0].paused);
  await run(()=>{
    const [a]=surfVoices;
    $('btnAudio').click();SFX.media.update(2);
    check(!SFX.pref.music&&SFX.pref.sfx&&surfVoices.length===1&&!a.paused&&a.volume===.075,
      'effects only keeps the same waves loop');
    $('btnAudio').click();SFX.media.update(2);
    check(!SFX.pref.music&&!SFX.pref.sfx&&surfVoices.every(v=>v.paused),'full mute');
    SFX.setMusic(true);SFX.media.update(2);
    check(surfVoices.length===1&&a.paused,'music alone cannot start waves');
    SFX.setMusic(false);SFX.setSfx(true);
  });
  await p.waitForFunction(()=>surfVoices.at(-1).currentTime>0&&!surfVoices.at(-1).paused);
  await run(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    check(surfVoices.every(a=>a.paused),'hidden');
    delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.waitForFunction(()=>surfVoices.at(-1).currentTime>0&&!surfVoices.at(-1).paused);
  await run(()=>{
    check(!SFX.pref.music&&surfVoices.filter(a=>!a.paused).length===1,'effects only resumes once');
    over=true;SFX.media.update(0);
    check(surfVoices.every(a=>a.paused),'game over stops waves');
  });
};
