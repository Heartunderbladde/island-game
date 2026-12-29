module.exports = async ({p,run}) => {
  await run(()=>{
    check(!EVENTS.monsterTracks && !eventSceneKinds.monsterTracks,'retired event');
    ev.lastId='monsterTracks';
    ev.cool.monsterTracks=80;
    ev.seen={monsterTracks:1,bottle:2};
    save();
  });
  await p.reload();
  await run(()=>{
    check(!ev.lastId && !ev.cool.monsterTracks && !ev.seen.monsterTracks && ev.seen.bottle===2,'old director data');
    day=10; state.up.crew=16;
    ev.cool={merchant:20,bottle:20};
    check(!eventReady('monsterTracks') && !familyHasEvents('opportunity'),'no hidden boss event');
    delete ev.cool.bottle;
    check(familyHasEvents('opportunity') && pickEventIn('opportunity')==='bottle','other opportunities');
    check(EVENTS.bottle.make().choices.length>0,'live choices');
  });
};
