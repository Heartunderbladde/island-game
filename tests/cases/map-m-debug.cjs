module.exports=async({p,dock,run,width})=>{
  const click=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  const toggle=async(label,close='m')=>{
    await p.keyboard.down('m');
    await p.keyboard.down('m');
    await p.keyboard.up('m');
    await p.evaluate(label=>check($('bigMap').open&&!keys.KeyM&&!buildingMove&&!$('cardInfo').open,'clean map open '+label),label);
    if(close==='button')await click('#chartClose');
    else await p.keyboard.press(close);
    await run(()=>check(!$('bigMap').open&&!keys.KeyM,'closed'));
  };
  await run(()=>{
    check(!state.docked && story.seen,'at sea');
    document.activeElement.blur();
    check(document.activeElement===document.body,'body focus');
  });
  await toggle('sea','button');
  await run(()=>{
    $('game').tabIndex=0;$('game').focus();
    check(document.activeElement===$('game'),'canvas focus');
    tutorial.done=false;tutorial.active=true;updateTutorialUI();
    check(tutorial.active && $('tutorialPanel').offsetHeight,'tutorial');
  });
  await toggle('tutorial','Escape');
  await run(()=>{
    tutorial.done=true;tutorial.active=false;updateTutorialUI();
    const e=EVENTS.drifter;
    ev.active={...e,...e.make(),left:35,id:'drifter'};refreshEventPanel(true);
    document.querySelector('#eventPanel .evChoice').focus();
  });
  await toggle('event');
  await run(()=>{
    check(ev.active,'event preserved');
    ev.active=null;refreshEventPanel(true);
    state.tech.researched.telescope=true;updateHUD();
  });
  for(const name of ['up','gear','tech','intel','lore']){
    await p.evaluate(name=>{
      $('btn'+name[0].toUpperCase()+name.slice(1)).click();
      const panel=$(name+'Panel');
      check(panel.offsetHeight,'visible '+name);
      panel.querySelector('button:not(:disabled)').focus();
      check(panel.contains(document.activeElement),'panel focus '+name);
    },name);
    await toggle(name);
    await p.evaluate(name=>{
      check($(name+'Panel').offsetHeight,'preserve '+name);
      $('btn'+name[0].toUpperCase()+name.slice(1)).click();
    },name);
  }
  await dock();
  await toggle('dock');
  await run(()=>{
    const o=state.docked;
    o.buildings=[ensureBuildingState({type:'house',level:1,pos:{x:o.x,y:o.y}})];
    updateDockPanel(true);
  });
  await click('#dockPanel [data-card-info="built:0"]');
  await run(()=>check($('cardInfo').open,'detail'));
  await toggle('detail');
  for(const via of ['key','button']){
    await click('#dockPanel [data-move="0"]');
    await run(()=>{
      check(buildingMove,'moving');
      window.moveBeforeMap={...buildingMove.pos,scale:buildingMove.scale};
    });
    if(via==='key')await toggle('move');
    else{
      await click('#expandMap');
      await run(()=>check($('bigMap').open&&!buildingMove,'button cancels move'));
      await p.keyboard.press('m');
    }
    await run(()=>{
      const {x,y,scale}=moveBeforeMap,pos=state.docked.buildings[0].pos;
      check(pos.x===x&&pos.y===y&&viewScale===scale&&!$('cancelBuildingMove')&&$('dockPanel').offsetHeight,'restore move');
    });
  }
  await run(()=>{story.seen=false});
  await p.keyboard.press('m');
  await run(()=>{check(!$('bigMap').open,'prologue');story.seen=true;over=true});
  await p.keyboard.press('m');
  await run(()=>{check(!$('bigMap').open,'game over');over=false});
};
