module.exports=async ({p,run,dock,shot})=>{
  const touch=p.viewportSize().width<500;
  const hit=selector=>touch?p.tap(selector):p.click(selector);
  const input='.sailorRename input';
  const verify=()=>run(()=>{
    const modal=document.querySelector('.sailorRename'),r=modal.getBoundingClientRect();
    check(modal.tagName!=='DIALOG'&&Math.abs(r.x+r.width/2-innerWidth/2)<2&&Math.abs(r.y+r.height/2-innerHeight/2)<2,'centered');
    check(getComputedStyle(modal).backgroundImage===getComputedStyle($('captainNamePanel')).backgroundImage,'captain frame');
    check(document.activeElement===modal.querySelector('input')&&r.width<innerWidth,'focus');
  });
  await run(()=>{
    state.up.crew=5;state.captainName='领航者';ensureProfiles();
    mainProfiles[2].name='舵手';toggleGearPanel();
  });
  const edit='#crewRoster [data-sailor="1"]';
  await hit(edit);await verify();await shot('rename-gear');
  for(const value of ['   ','领航者','舵手','<b>']){
    await p.fill(input,value);await p.keyboard.press('Enter');
    await run(()=>check($('sailorNameError')?.textContent,'invalid name rejected'));
  }
  await p.keyboard.press('Escape');
  await run(()=>check(gearOpen&&!document.querySelector('.sailorRename')&&document.activeElement.dataset.sailor==='1','escape and return'));
  await hit(edit);await hit('.sailorRename [type=button]');
  await hit(edit);await p.mouse.click(4,4);
  await hit(edit);await p.fill(input,'十二三四五六七八九十甲乙丙丁');
  await p.keyboard.press('Enter');
  await run(()=>{
    check(mainProfiles[1].name==='十二三四五六七八九十甲乙'&&$('crewRoster').innerText.includes(mainProfiles[1].name),'trim and refresh');
    toggleGearPanel();
  });
  await dock();
  await run(()=>{leaveGarrison();openGarrisonPanel()});
  const guard='#garrisonRoster [data-sailor]';
  await hit(guard);await verify();await shot('rename-guard');
  await p.keyboard.press('Escape');
  await run(()=>check($('garrisonPanel').open&&!document.querySelector('.sailorRename'),'only cancel rename'));
  await hit(guard);await p.fill(input,' <b>守岛人</b> ');await hit('.sailorRename [type=submit]');
  await run(()=>check($('garrisonRoster').innerText.includes('守岛人')&&$('crewRoster').textContent.includes('守岛人')&&
    document.activeElement.closest('#garrisonRoster'),'guard saved, focus and both lists refreshed'));
};
