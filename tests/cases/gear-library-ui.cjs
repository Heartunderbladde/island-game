module.exports=async({p,run,width,shot})=>{
  const hit=selector=>width===390?p.tap(selector):p.click(selector);
  const id=await run(()=>{
    state.up.crew=10;ensureProfiles();
    mainProfiles[1].name='海上航行十二个字名字测试';
    const sword=makeGear('sword',1);
    sword.atk=6;
    addGear(sword);addGear(makeGear('musket',1));addGear(makeGear('armor',2));
    for(const type of ['plate','sails','shipcannon'])addShipGear(makeShipGear(type,2));
    toggleGearPanel();
    const cards=[...document.querySelectorAll('.gearCard')];
    for(const card of cards){
      check(!/近战|远程|攻击|射程|冷却|战力/.test(card.innerText),'icons only');
      check(card.querySelector('.gico img').alt&&card.querySelector('.gearRarity').innerText,'gear and rarity');
      check(card.scrollWidth<=card.clientWidth+1,'fit');
    }
    const card=cards[3],target=card.querySelector('.gearTarget');
    check(target.innerText.includes(captainDisplayName())&&target.querySelector('img').src===$('crewRoster').querySelector('img').src,'captain portrait');
    window.verifyMetric=(card,key,value)=>{
      const m=card.querySelector('[data-stat='+key+']');
      check(m.innerText===value&&m.querySelector('img').naturalWidth===16&&m.querySelector('img').title,'icon '+key);
    };
    card.scrollIntoView({block:'center'});
    return sword.id;
  });
  await run(()=>{
    const cards=document.querySelectorAll('.gearCard');
    verifyMetric(cards[3],'attack','+6');verifyMetric(cards[3],'range','6');verifyMetric(cards[3],'clock','0.75s');
    verifyMetric(cards[2],'attack','+'+state.shipGear[2].atk);
    verifyMetric(cards[2],'clock','×'+state.shipGear[2].cdMul.toFixed(2));
    verifyMetric(cards[5],'heart','+'+state.gear[2].hp);
    verifyMetric(cards[5],'shield','+'+state.gear[2].def);
  });
  const target='[data-target-for="'+id+'"]';
  await shot('library-cards');
  await hit(target);
  await run(()=>{
    const panel=document.querySelector('.gearTargets');
    check(panel.querySelectorAll('[data-target-idx]').length===10&&!panel.innerText.includes('战力')&&panel.scrollWidth<=panel.clientWidth+1,'valid choices');
    check(document.activeElement.dataset.targetIdx==='0','default focus');
  });
  await shot('library-picker');
  await p.keyboard.press('Escape');
  await run(()=>check(gearOpen&&document.activeElement.classList.contains('gearTarget'),'cancel'));
  if(width===390){
    await hit(target);await hit('[data-target-idx="1"]');
  }else{
    await p.keyboard.press('Enter');await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');
  }
  await run(()=>{
    renderGearPanel(true);
    const btn=document.querySelector('.gearTarget'),row=$('crewRoster').children[1];
    check(btn.innerText.includes(mainProfiles[1].name)&&btn.querySelector('img').src===row.querySelector('img').src&&
      btn.previousElementSibling.value==='1','manual sync');
    check($('gearPanel').scrollWidth<=$('gearPanel').clientWidth+1,'long name fits');
  });
  await hit('[data-equip="'+id+'"]');
  await run(()=>check(state.equip[1]?.weapon?.atk===6&&state.gear.length===2,'equipped'));
  await hit('[data-unequip="1:weapon"]');
  await run(()=>{
    check(!crewWeapon({idx:1})&&state.gear.length===3,'unequipped');
    while(state.gear.length<GEAR_CAP)addGear(makeGear('sword',1));
    renderGearPanel(true);
    check(document.querySelectorAll('.gearTarget').length===GEAR_CAP,'full library');
  });
  const discard='[data-gear-discard="'+id+'"]';
  await hit(discard);
  await run(()=>check(state.gear.length===GEAR_CAP&&$('gearPanel').innerText.includes('确认丢弃'),'confirm first'));
  await hit(discard);
  await p.evaluate(id=>check(state.gear.length===GEAR_CAP-1&&!state.gear.some(g=>g.id===id),'removed'),id);
};
