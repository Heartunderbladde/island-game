module.exports=async({p,run,width})=>{
  const ids=await run(()=>{
    state.up.crew=4;
    const list=[['armor',1],['sword',2],['sword',1],['sword',2],['sword',3],['armor',3],['sword',2],['sword',1]];
    const gear=list.map(([type,r])=>makeGear(type,r));
    gear.forEach(addGear);
    toggleGearPanel();
    check(!state.equip[0]&&state.gear.length===gear.length,'no auto equip');
    return gear.map(g=>g.id);
  });
  const sel=i=>p.locator('[data-eqsel="'+ids[i]+'"]');
  const expect=async(i,idx)=>{
    const actual=await sel(i).inputValue();
    if(actual!==String(idx))throw Error('card '+i+' expected '+idx+' got '+actual);
  };
  const equip=async i=>{
    const b=p.locator('[data-equip="'+ids[i]+'"]');
    if(width===390)await b.tap();else await b.click();
  };
  await expect(0,0);await expect(1,0);
  await equip(0);
  await expect(1,0);await expect(5,1);
  await equip(1);
  await expect(2,1);await expect(3,1);await expect(4,0);await expect(5,1);
  for(const [i,target] of [[2,3],[5,0]]){
    await p.click('[data-target-for="'+ids[i]+'"]');
    await p.click('[data-target-idx="'+target+'"]');
  }
  await equip(3);
  await expect(2,3);await expect(5,0);await expect(6,2);
  await equip(2);
  await p.evaluate(ids=>check(state.equip[3].weapon.id===ids[2]&&state.equip[0].weapon.id===ids[1],'honor manual target'),ids);
  await equip(6);
  await expect(7,3);await expect(4,0);
  await equip(4);
  await expect(1,3);
  await p.evaluate(ids=>{
    check(state.equip[0].weapon.id===ids[4]&&state.gear.some(g=>g.id===ids[1]),'upgrade swap');
    check(state.equip[0].armor.id===ids[0],'armor remains');
  },ids);
  await p.keyboard.press('Escape');
  await run(()=>{check(!gearOpen,'closed');toggleGearPanel()});
  const weakest=await run(()=>[1,2,3].sort((a,b)=>combatPower(a)-combatPower(b)||a-b)[0]);
  await expect(5,weakest);
  await p.reload();
  await run(()=>toggleGearPanel());
  await expect(7,3);await expect(5,weakest);
  await run(()=>{
    state.up.crew=1;renderGearPanel(true);
    check([...document.querySelectorAll('[data-eqsel]')].every(s=>s.options.length===1&&s.value==='0'),'captain alone');
  });
};
