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
    SFX.setMusic(true);SFX.media.update(1);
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
    SFX.setMusic(false);SFX.media.update(.1);
    check(surfVoices.every(a=>a.paused),'muted');
    SFX.setMusic(true);SFX.media.update(.1);
  });
  await p.waitForFunction(()=>surfVoices.at(-1).currentTime>0&&!surfVoices.at(-1).paused);
  await run(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    check(surfVoices.every(a=>a.paused),'hidden');
    delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.waitForFunction(()=>surfVoices.at(-1).currentTime>0&&!surfVoices.at(-1).paused);
  await run(()=>check(surfVoices.filter(a=>!a.paused).length===1,'resumed without duplicates'));
};
