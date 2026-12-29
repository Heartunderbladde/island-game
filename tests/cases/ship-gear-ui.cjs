module.exports=async({p,run,shot,width})=>{
  const ids=await run(()=>{
    state.up.cannon=2;
    const list=['plate','plate','sails','shipcannon'].map((type,i)=>makeShipGear(type,i===1?1:3));
    list.forEach(addShipGear);
    for(let i=0;i<8;i++)addGear(makeGear('armor',1));
    window.baseStats=[maxHp(),maxSpeed(),cannonDmg(),cannonCd()];
    toggleGearPanel();
    $('gearPanel').addEventListener('click',()=>window.scrollBefore=$('gearPanel').scrollTop,true);
    return list.map(g=>g.id);
  });
  const click=async(key,value)=>{
    const el=p.locator('[data-'+key+'="'+value+'"]');
    if(width===390)await el.tap();else await el.click();
    await p.evaluate(async({value,key})=>{
      await new Promise(requestAnimationFrame);
      const panel=$('gearPanel'),on=key==='sequip';
      check(gearOpen&&Math.abs(panel.scrollTop-scrollBefore)<2,'open and scroll '+value);
      const g=state.shipGear.find(g=>g.id===value),slot=g?.slot||value;
      check(!!panel.querySelector('[data-sunequip="'+slot+'"]')===on,'slot');
      check(!panel.querySelector('[data-'+key+'="'+value+'"]'),'button removed');
      if(on)check(shipEquipOf(slot)===g&&panel.innerText.includes('已装备')&&
        panel.querySelector('[data-sunequip="'+slot+'"]').parentElement.textContent.includes(g.name),'equipped');
      const durability=$('shipStats').querySelector('[data-stat="heart"]');
      check(durability.querySelector('img').alt==='耐久上限'&&durability.innerText===String(maxHp())&&
        boat.hp<=maxHp(),'equipment durability');
      const [hp,speed,dmg,cd]=baseStats;
      const plate=shipEquipOf('plate'),sail=shipEquipOf('sails'),cannon=shipEquipOf('shipcannon');
      check(maxHp()===hp+(plate?.hp||0)&&shipPlateDef()===(plate?.def||0)&&
        maxSpeed()===speed*(sail?.spdMul||1)&&cannonDmg()===dmg+(cannon?.atk||0)&&
        cannonCd()===cd*(cannon?.cdMul||1),'live stats');
      const expected={shield:shipPlateDef(),sails:maxSpeed().toFixed(1),attack:cannonDmg(),clock:cannonCd().toFixed(2)+'s'};
      for(const [stat,value] of Object.entries(expected)){
        const metric=$('shipStats').querySelector('[data-stat="'+stat+'"]');
        check(metric.innerText===String(value)&&metric.querySelector('img').alt,'summary '+stat);
      }
    },{key,value});
  };
  for(const i of [0,1,0,2,3]){
    await click('sequip',ids[i]);
    if(i===0)await run(()=>{boat.hp=maxHp()});
  }
  await shot('ship-gear-ui');
  for(const slot of ['plate','sails','shipcannon'])await click('sunequip',slot);
  await p.keyboard.press('u');
  await run(()=>check($('upPanel').innerText.includes('耐久 '+Math.ceil(boat.hp)+' / '+maxHp()),'current hull durability'));
};
