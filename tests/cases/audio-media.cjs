module.exports=async({run,p,width})=>{
  await run(()=>{
    const m=SFX.media;
    window.originalAudio=window.Audio;
    window.mediaLog=[];
    window.Audio=class extends EventTarget{
      constructor(src){
        super();
        if(src)return new originalAudio(src); // 原有 BGM 仍走浏览器
        this.paused=true;
      }
      play(){
        mediaLog.push(this);this.paused=false;
        return this.src.startsWith('broken')?Promise.reject(new Error('decode')):Promise.resolve();
      }
      pause(){this.paused=true}
    };
    SFX.setSfx(true);SFX.setMusic(true);
    weather='rain';weatherT=90;bossStormT=0;
    m.update(1);SFX.rainImpact(false);
    check(SFX.media.slots.ukulele.length===4&&SFX.media.slots.campfire.length===2,'music pools');
    check(!mediaLog.length&&!m.playUkulele(),'cold start');
    Object.assign(m.slots,{waves:['surf'],rainAmbience:['rain'],ukulele:['A','B','C']});
    m.update(1);
    check(!mediaLog.length&&!m.playUkulele(),'wait for gesture');
  });
  if(width===390)await p.touchscreen.tap(200,400);
  else await p.keyboard.press('Shift');
  await run(()=>{
    const m=SFX.media;
    const find=src=>mediaLog.find(a=>a.src===src);
    const rain=find('rain');
    check(rain?.loop&&mediaLog.length===2&&m.slots.ukulele.includes(mediaLog[0].src),'rain and music');
    const start=rain.volume;m.update(.25);
    check(rain.volume>start,'fade in');
    for(let i=0;i<100;i++)m.update(.05);
    check(rain.volume===.15&&mediaLog.length===2,'quiet single loop');
    const wet=rain.volume;
    SFX.bossMode='normal';weather='storm';m.update(1);
    check(!find('surf')&&rain.volume>wet,'boss and storm');
    SFX.bossMode=null;
    m.slots.rainImpact=['drop'];
    window.drops=()=>mediaLog.filter(a=>a.src==='drop');
    cam.x=260;cam.y=260;updateRainImpacts(0,seededRandom(111));
    for(let i=0;i<50;i++)SFX.rainImpact(true);
    check(drops().length===1&&!drops()[0].loop,'particle triggers throttled sample');
  });
  await p.waitForTimeout(150);
  await run(()=>SFX.rainImpact(true));
  await p.waitForTimeout(150);
  await run(()=>{
    const m=SFX.media;
    SFX.rainImpact(true);
    check(drops().length===2,'two voices max');
    const rain=mediaLog.find(a=>a.src==='rain');
    weather='sunny';m.update(.3);
    check(rain.volume>0&&rain.volume<.21&&drops().every(a=>a.paused),'rain tail');
    m.update(2);
    const wave=mediaLog.find(a=>a.src==='surf');
    check(rain.paused&&wave.loop&&!wave.paused&&wave.volume===.016,'rain stops, music ducks waves');
    SFX.setMusic(false);m.update(1);
    const normal=wave.volume;
    check(normal===.075&&mediaLog[0].paused,'waves recover without music');
    SFX.cbOn=true;m.update(1);
    check(wave.volume<normal,'combat');SFX.cbOn=false;
    weather='rain';m.update(1);SFX.setMusic(false);
    check(wave.paused&&!mediaLog.at(-1).paused&&!m.playUkulele(),'effects only');
    SFX.setSfx(false);
    check(mediaLog.every(a=>a.paused),'full mute');
    SFX.setSfx(true);SFX.setMusic(true);
    check(JSON.parse(localStorage.getItem('island-boat-audio')).music,'preferences');
    const daily=SFX.devAudio;
    check(m.playUkulele({gap:.3}),'explicit play');
    const tracks=[mediaLog[0].src];
    for(let i=0;i<9;i++){
      const a=mediaLog.at(-1);tracks.push(a.src);
      check(!a.loop&&a.src!==tracks.at(-2),'no consecutive repeat');
      if(tracks.length%3===0)check(new Set(tracks.slice(-3)).size===3,'shuffle bag');
      a.onended();m.update(.1);
      check(mediaLog.at(-1)===a,'gap');
      m.update(.25);
    }
    const song=mediaLog.at(-1);m.update(1);
    const max=song.volume;m.stopUkulele(1);m.update(.5);
    check(song.volume>0&&song.volume<max,'song fade');
    m.update(1);m.update(2);
    check(song.paused&&mediaLog.at(-1)===song&&SFX.devAudio===daily,'stop and preserve BGM');
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    check(mediaLog.every(a=>a.paused),'hidden');
    delete document.hidden;m.update(1);
    check(mediaLog.filter(a=>!a.paused).length===1,'resume');
    over=true;m.update(.05);check(mediaLog.every(a=>a.paused),'game over');
    over=false;
    for(const key in m.slots)m.slots[key]=[];
    const before=mediaLog.length;
    m.update(1);SFX.rainImpact(true);
    check(!m.playUkulele()&&mediaLog.length===before,'empty slots after gesture');
    m.slots.rainAmbience=['broken-rain'];
    m.slots.waves=['surf'];
    m.update(1);
  });
  await run(()=>{
    const m=SFX.media;
    m.update(1);
    check(mediaLog.filter(a=>a.src==='broken-rain').length===1&&
      mediaLog.at(-1).src==='surf'&&!mediaLog.at(-1).paused,'decode failure falls back to waves');
    SFX.setSfx(false);
    m.slots.waves=['broken'];
    SFX.setSfx(true);
  });
  await run(()=>{
    for(let i=0;i<40;i++)SFX.media.update(.05);
    check(mediaLog.filter(a=>a.src==='broken').length===1&&mediaLog.every(a=>a.paused),'failed file quarantined');
    window.Audio=originalAudio;
  });
};
