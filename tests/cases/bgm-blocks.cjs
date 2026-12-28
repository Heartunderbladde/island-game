module.exports=async({p,width,run,dock})=>{
  const gesture=()=>width===390?p.touchscreen.tap(200,400):p.keyboard.press('Shift');
  await p.evaluate(offline=>{
    const {ukulele,campfire}=SFX.media.slots;
    const expected=(list,files)=>offline
      ?list.length>=files.length&&list.every(s=>s.startsWith('data:audio/mpeg;base64,'))
      :files.every(s=>list.includes('audio/'+s+'.mp3'));
    check(expected(ukulele,['B-Chasing-Waves-Full','D-Wave-Call-Full','E-Island-Hop-Full','F-Barefoot-Tide-Full'])&&
      expected(campfire,['A-Sea-Breeze','C-Afterglow'])&&new Set([...ukulele,...campfire]).size===6&&campfire.length===2&&ukulele.length===4,'local tracks');
    window.songs=[];
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      const src=this.getAttribute('src');
      check(ukulele.includes(src)||campfire.includes(src),'authorized music only');
      check(songs.every(a=>a.paused),'no overlap');
      songs.push(this);
      return play.call(this);
    };
    SFX.setMusic(true);SFX.media.update(1);
    check(!songs.length,'locked');
  },!!process.env.GAME_FILE);
  await gesture();
  const listen=async key=>{
    await p.waitForFunction(key=>{
      const a=songs.at(-1);
      return a&&!a.paused&&!a.error&&a.currentTime>0&&a.volume>0&&
        SFX.media.slots[key].includes(a.getAttribute('src'));
    },key,{timeout:15000});
  };
  const endTrack=async key=>{
    const count=await run(()=>{
      const a=songs.at(-1);
      check(!a.loop&&Number.isFinite(a.duration),'decoded');
      a.currentTime=a.duration-.2;
      return songs.length;
    });
    await p.waitForFunction(n=>songs.length>n,count);
    await listen(key);
    await run(()=>check(songs.at(-1).src!==songs.at(-2).src,'advance on ended'));
  };
  await listen('ukulele');
  await endTrack('ukulele');
  await dock();
  await run(()=>{
    const m=SFX.media,o=state.docked;
    m.update(1);check(songs.length===2,'docking alone keeps main');
    o.beasts=[];pickups.length=0;
    for(const k in o.res)o.max[k]=o.res[k]=0;
    for(let i=0;i<1600&&!crew.some(c=>c.campAge>0);i++)updateCrew(.05);
    check(crew.some(c=>c.campSeat&&c.campAge>0),'crew seated');
    const a=songs.at(-1),before=a.volume;
    m.update(.15);
    check(a.volume>0&&a.volume<before&&songs.length===2,'fade before switching');
  });
  await listen('campfire');
  await endTrack('campfire');
  await run(()=>{
    const o=state.docked;
    o.beasts.push({...o.firePos,hp:100,aggro:true,isRaider:true});
    updateCrew(.05);
    check(!crew.some(c=>c.campSeat),'threat scatters crew');
  });
  await listen('ukulele');
  await run(()=>{
    check(songs.length===5&&songs[4].src!==songs[1].src,'independent main queue');
    SFX.setMusic(false);check(songs.every(a=>a.paused),'mute');
  });

  // 追加第三首后交错切换两组，检查各自整轮、跨轮及解码失败。
  await p.reload();
  await run(()=>{
    const m=SFX.media;
    window.voices=[];
    window.Audio=class{
      play(){
        this.paused=false;voices.push(this);
        return this.src==='broken'?Promise.reject(new Error('decode')):Promise.resolve();
      }
      pause(){this.paused=true}
    };
    m.slots.ukulele.push('extra-main');
    m.slots.campfire.push('extra-camp');
    SFX.setMusic(true);
  });
  await gesture();
  await dock();
  await run(()=>{
    const m=SFX.media,c=crew.find(c=>!c.isCaptain);
    Object.assign(c,{st:'wait',campSeat:{},campAge:0});
    const seen={ukulele:[],campfire:[]};
    for(let i=0;i<18;i++){
      c.campAge=i%2;
      const key=c.campAge?'campfire':'ukulele',list=seen[key],size=m.slots[key].length;
      m.update(1);
      const a=voices.at(-1);
      check(m.slots[key].includes(a.src)&&!a.paused&&voices.filter(v=>!v.paused).length===1,'single active block');
      check(list.at(-1)!==a.src,'no adjacent repeats in '+key);
      list.push(a.src);
      if(list.length%size===0)check(new Set(list.slice(-size)).size===size,'complete shuffle '+key);
    }
    rally.active=true;m.update(1);
    check(m.slots.ukulele.includes(voices.at(-1).src),'rally resumes main');
    m.slots.campfire=['broken'];rally.active=false;m.update(1);
    check(voices.at(-1).src==='broken','attempt bad file');
  });
  await run(()=>{
    const m=SFX.media;
    for(let i=0;i<10;i++)m.update(1);
    check(voices.filter(a=>a.src==='broken').length===1&&m.slots.ukulele.includes(voices.at(-1).src),
      'quarantine and fall back');
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    check(voices.every(a=>a.paused),'hidden');
    delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
    check(voices.filter(a=>!a.paused).length===1,'resume once');
    over=true;m.update(0);check(voices.every(a=>a.paused),'game over');
  });
};
