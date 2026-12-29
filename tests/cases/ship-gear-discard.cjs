module.exports=async({p,run,width,shot})=>{
  const ids=await run(()=>{
    state.up.cannon=2;
    state.items.medkit=1;
    for(const type of ['sword','armor'])addGear(makeGear(type,2));
    equipGear(state.gear[0],1);
    window.shipValues=()=>[maxHp(),shipPlateDef(),maxSpeed(),cannonDmg(),cannonCd()];
    window.base=shipValues();
    const list=['plate','plate','sails','shipcannon','sails'].map(slot=>makeShipGear(slot,3));
    list.forEach(addShipGear);
    for(const i of [0,2,3])equipShipGear(list[i]);
    boat.hp=maxHp();
    toggleGearPanel();
    window.keptGear=()=>JSON.stringify([state.gear,state.equip,state.items,state.res]);
    window.kept=keptGear();window.fullStats=shipValues();
    check(document.querySelectorAll('[data-ship-gear-discard]').length===list.length,'every card');
    return list.map(g=>g.id);
  });
  const button=i=>p.locator('[data-ship-gear-discard="'+ids[i]+'"]');
  const click=async i=>width===390?button(i).tap():button(i).click();
  const label=async(i,expected)=>{
    if(await button(i).textContent()!==expected)throw Error('discard confirmation '+i);
  };
  await click(0);await label(0,'确认丢弃');
  const scrolled=await run(()=>{
    const panel=$('gearPanel'),before=panel.scrollTop;
    panel.scrollTop+=before>0?-40:40;
    return panel.scrollTop!==before;
  });
  if(scrolled){
    await p.waitForFunction(()=>document.querySelector('[data-ship-gear-discard]').textContent==='丢弃');
    await click(0);await label(0,'确认丢弃');
  }
  await click(1);await label(0,'丢弃');await label(1,'确认丢弃');
  await p.locator('[data-target-for]').first().click();
  await p.click('[data-target-idx="1"]');await label(1,'丢弃');
  await click(0);await p.keyboard.press('Escape');
  await run(()=>{check(!gearOpen,'escape');toggleGearPanel()});
  await label(0,'丢弃');
  await click(1);
  await run(()=>{
    check(state.shipGear.length===5&&shipEquipOf('plate')===state.shipGear[0],'first click safe');
    check($('gearPanel').scrollWidth<=$('gearPanel').clientWidth+1,'no overflow');
  });
  await shot('ship-gear-discard');
  await click(1);
  await run(()=>check(state.shipGear.length===4&&shipValues().join()===fullStats.join(),'unequipped removal'));
  for(const [i,slot] of [[0,'plate'],[2,'sails'],[3,'shipcannon']]){
    await click(i);await label(i,'确认丢弃');
    await p.evaluate(slot=>check(shipEquipOf(slot),'first click keeps slot'),slot);
    if(width===2048)await button(i).press('Enter');else await click(i);
    await p.evaluate(({slot,id})=>{
      const d=JSON.parse(localStorage.getItem(SAVE_KEY));
      check(!shipEquipOf(slot)&&!state.shipEquip[slot]&&!d.shipEquip[slot]&&!d.shipGear.some(g=>g.id===id),'cleared and saved');
      const [hp,def,speed,dmg,cd]=shipValues(),summary=$('shipStats').textContent;
      check(boat.hp<=hp&&hp===base[0]&&def===base[1]&&
        speed===(shipEquipOf('sails')?fullStats:base)[2]&&
        dmg===(shipEquipOf('shipcannon')?fullStats:base)[3]&&cd===(shipEquipOf('shipcannon')?fullStats:base)[4],'stats');
      check([hp,def,speed.toFixed(1),dmg,cd.toFixed(2)].every(n=>summary.includes(n)),'summary');
      check(kept===keptGear(),'no refund or collateral deletion');
    },{slot,id:ids[i]});
  }
  await p.reload();
  await p.evaluate(id=>{
    check(state.shipGear.length===1&&state.shipGear[0].id===id&&!Object.values(state.shipEquip).some(Boolean),'reload ship');
    check(state.gear.length===1&&state.equip[1]?.weapon&&state.items.medkit===1,'reload inventory');
  },ids[4]);
};
