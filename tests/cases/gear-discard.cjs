module.exports = async ({p, run, shot}) => {
  const [id,other]=await run(()=>{
    state.up.crew=4;
    for(const type of ['sword','armor']){
      const equipped=makeGear(type,2);
      addGear(equipped);
      equipGear(equipped,1);
    }
    while(state.gear.length<GEAR_CAP) addGear(makeGear(state.gear.length%2?'armor':'sword',1));
    toggleGearPanel();
    check(document.querySelectorAll('[data-gear-discard]').length===GEAR_CAP,'only unequipped cards');
    window.protectedState=()=>JSON.stringify([state.res,state.equip,state.shipGear,state.shipEquip,state.items,state.up]);
    window.remaining=state.gear.slice(1).map(g=>g.id);
    return state.gear.slice(0,2).map(g=>g.id);
  });
  const button=k=>p.locator('[data-gear-discard="'+k+'"]');
  const click=k=>button(k).click({timeout:3000});
  await click(id);
  await click(other);
  await run(()=>{
    const buttons=document.querySelectorAll('[data-gear-discard]');
    check(buttons[0].textContent==='丢弃' && buttons[1].textContent==='确认丢弃' && state.gear.length===GEAR_CAP,'switch target');
    check($('gearPanel').scrollWidth<=$('gearPanel').clientWidth+1,'no horizontal overflow');
    check(!document.querySelector('#crewRoster [data-gear-discard]'),'no equipped action');
  });
  await p.keyboard.press('Escape');
  await run(()=>{
    check(!gearOpen,'closed');
    toggleGearPanel();
    check([...document.querySelectorAll('[data-gear-discard]')].every(b=>b.textContent==='丢弃'),'reopen clears');
    window.kept=protectedState();
  });
  await click(id);
  await run(()=>check(state.gear.length===GEAR_CAP,'first click safe'));
  await shot('gear-discard');
  await click(id);
  await run(()=>{
    check(state.gear.length===GEAR_CAP-1 && state.gear.map(g=>g.id).join()===remaining.join(),'only target deleted');
    check(kept===protectedState() && $('gearPanel').innerText.includes('未装备的装备（29/30）'),'count and no refund');
    check(JSON.parse(localStorage.getItem(SAVE_KEY)).gear.length===GEAR_CAP-1,'saved immediately');
  });
  await p.reload();
  await p.evaluate(id=>{
    check(!state.gear.some(g=>g.id===id) && state.gear.length===GEAR_CAP-1,'deletion persists');
    check(state.equip[1].weapon && state.equip[1].armor,'equipped intact');
    check(addGear(makeGear('armor',1)) && state.gear.length===GEAR_CAP,'reclaimed capacity');
    toggleGearPanel();
  },id);
  await click(other);
  await p.locator('[data-equip="'+other+'"]').click();
  await p.evaluate(id=>{
    check(!crewArmor({idx:0}) && crewArmor({idx:2})?.id===id &&
      !document.querySelector('[data-gear-discard="'+id+'"]'),'equip cancels confirmation');
  },other);
};
