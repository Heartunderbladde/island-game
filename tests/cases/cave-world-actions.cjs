const {focusEntrance}=require('../cave-actions.cjs');
module.exports=async({p,width,run,shot})=>{
  const click=s=>width===390?p.locator(s).tap():p.locator(s).click();
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    const o=islands.find(i=>i.guardian?.id==='crab');
    o.beasts=[];
    Object.assign(boat,islandShorePoint(o,o.x+o.R+30,o.y,18),{vx:0,vy:0});
    findNear();updateMobileHud();
    check(nearIsl===o&&!$('caveActionsLayer').children.length,'hidden at sea');
  });
  if(width===390)await click('#mDock');else await p.keyboard.press('e');
  await run(()=>{
    check(state.docked?.guardian && !$('dockPanel').querySelector('#btnCave,#btnGuardian,#worldCave,#worldGuardian') &&
      !/挑战守卫|探索洞穴/.test($('dockPanel').innerText),'entrances removed from construction');
  });
  for(const [id,mode] of [['worldGuardian','guardian'],['worldCave','explore']]){
    for(const scale of [.8,1.6]){
      await focusEntrance(p,'#'+id,scale);
      await p.waitForFunction(id=>{
        // 刚收起停靠面板时首幕报幕可能还没显示，等它真正结束再检查命中区。
        if(!state.announcements.acts.includes(evAct()) || state.announcements.pending.length ||
           showingTitle || !$('announcementLayer').hidden)return false;
        const b=$(id),r=b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      },id);
      await p.evaluate(id=>{
        const b=$(id),o=state.docked,g=id==='worldGuardian',pt=g?o.guardianGate:o.cavePos;
        const r=b.getBoundingClientRect(),s=$('game').getBoundingClientRect();
        const x=s.left+(pt.x-cam.x)*s.width/viewW(),y=s.top+(pt.y-cam.y)*s.height/viewH();
        check(Math.abs(r.left+r.width/2-x)<r.width/2+2 && r.bottom<y && y-r.bottom<50*s.height/viewH()+5,'above gate');
        check(getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)' && r.width>=44 && r.height>=44 &&
          b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),'transparent hit target');
        const pixels=b.querySelector('canvas').getContext('2d').getImageData(0,0,16,16).data;
        check(pixels.some((v,i)=>i%4===3&&v!==0) && (!g||b.dataset.stars===o.guardian.stars),'pixel art and stars');
      },id);
    }
    await shot(id);
    await click('#'+id);
    await p.evaluate(mode=>check($('partyDialog').open && $('partyDialog').dataset.mode===mode,'world party'),mode);
    await click('#partyCancel');
  }
  await run(()=>{
    const o=state.docked;
    o.caveCd=12;state.trophies[o.guardian.id]=true;updateDockPanel(true);
    check($('worldGuardian').disabled && $('worldGuardian').textContent==='已封印' &&
      $('worldCave').disabled && $('worldCave').textContent.includes('12'),'sealed and cooling');
    updateCaveCooldowns(13);updateCaveActions();
    check(!$('worldCave').disabled,'cooldown ended');
    o.caveExplored=true;updateCaveActions();
    check($('worldCave').disabled && $('worldCave').textContent==='已探索','explored');
    cam.x=o.cavePos.x+viewW();updateCaveActions();
    check(!$('caveActionsLayer').querySelector('button:not([hidden])'),'offscreen');
    undock();
  });
  await p.waitForFunction(()=>!$('caveActionsLayer').children.length);
};
module.exports.seed="75";
