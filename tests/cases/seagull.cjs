module.exports=async({p,run,dock,shot})=>{
  await p.keyboard.press('Shift');
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.done=true;tutorial.active=false;updateTutorialUI();
    SFX.pref.sfx=true;
    const media=SFX.media,AudioClass=window.Audio,calls=[];
    const snapshot=()=>JSON.stringify([boat,state.res,crew.length,monster?.hp,pirates.length,cannonballs.length,pickups.length]);
    drawMini();const map=mini.toDataURL(),before=snapshot();
    save();const saved=localStorage.getItem(SAVE_KEY);
    const random=()=>.85;
    seagulls.length=0;
    for(weather of ['rain','storm','sunny']){
      bossStormT=weather==='sunny'?2:0;
      seagullWait=0;updateSeagulls(120,random);
      check(!seagulls.length,'no flock during rain or boss storm');
    }
    bossStormT=0;
    try{
      window.Audio=class{play(){calls.push(this)}pause(){}};
      seagullWait=0;updateSeagulls(.1,random);
      check(!calls.length&&seagulls.length===3&&seagullWait>=30,'silent slot and flock');
      check(seagulls[2].age<seagulls[1].age&&seagulls[1].age<0,'stagger');
      const b=seagulls[0];
      check(seagullPose(b).x>480,'from right');
      const poses=new Set();
      for(let i=0;i<90;i++){
        updateSeagulls(.05,random);
        const pose=seagullPose(b);
        check(pose.y>8&&pose.y<65,'upper band');poses.add(pose.flap);
      }
      check(poses.size===3&&seagullPose(b).x<300,'flap and glide');
      const pixels=()=>{
        ctx.save();ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
        ctx.scale(viewScale,viewScale);drawSeagulls();ctx.restore();
        const data=ctx.getImageData(0,0,480,270).data;
        let n=0;
        for(let i=3;i<data.length;i+=4)if(data[i]){check(i<70*480*4,'no low pixels');n++}
        return n;
      };
      check(pixels()>20,'visible birds');
      updateSeagulls(8,random);
      check(!seagulls.length&&!pixels()&&seagullWait>0,'clear and cool down');
      media.slots.seagull.push('gull-a.wav','gull-b.wav');
      weather='windE';seagullWait=0;updateSeagulls(.1,()=>.1);
      check(seagulls.length===1&&seagullPose(seagulls[0]).x<0,'from left');
      check(calls.length===1&&media.slots.seagull.includes(calls[0].src),'sample');
      calls[0].onended();media.seagull();check(calls.length===1,'rate limit');
      weather='rain';updateSeagulls(.1);
      check(!seagulls.length&&!pixels(),'rain clears flock');
    }finally{window.Audio=AudioClass;media.slots.seagull.length=0}
    weather='sunny';drawMini();save();
    check(map===mini.toDataURL()&&saved===localStorage.getItem(SAVE_KEY)&&before===snapshot(),'no map, save or gameplay changes');
  });
  await dock();
  await run(()=>{
    $('dockClose').click();viewScale=.85;dayTime=.9;
    seagullWait=0;updateSeagulls(.1,()=>.8);updateSeagulls(5);render(7);
    check(state.docked&&seagulls.length===3,'docked night flight');
  });
  await shot('seagull');
};
