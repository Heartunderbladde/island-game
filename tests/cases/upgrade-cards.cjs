module.exports=async({p,run,width,shot})=>{
  const press=sel=>width===390?p.locator(sel).tap():p.locator(sel).click();
  await run(()=>{
    if(!story.seen)closePrologue();
    tutorial.active=false;tutorial.done=true;updateTutorialUI();
    for(const k in state.res)state.res[k]=1000;
    boat.hp=maxHp()-15;boat.leak=true;
    state.relics[Object.keys(RELICS)[0]]=1;
  });
  await p.keyboard.press('u');
  await run(async()=>{
    check(upOpen,'U opens upgrade');
    const panel=$('upPanel'),prints=new Set();
    for(const k in UP_INFO){
      const row=panel.querySelector('[data-upitem="'+k+'"]'),img=row.querySelector('img.upgradeCover');
      await img.decode();
      const c=document.createElement('canvas'),g=c.getContext('2d');
      g.drawImage(img,0,0);
      const pixels=g.getImageData(0,0,32,28).data;
      let n=0;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i])n++;
      check(n>90&&n<750&&img.clientWidth>35,'painted transparent cover '+k);
      prints.add(c.toDataURL());
      check(row.innerText.includes('Lv.'+state.up[k])&&row.querySelectorAll('.chips .chip').length===Object.keys(upCost(k)).length,'level and price');
      check(row.querySelector('[data-k]:enabled')&&row.querySelector('[data-g]')&&row.scrollWidth<=row.clientWidth,'actions fit '+k);
    }
    check(prints.size===4&&panel.scrollWidth<=panel.clientWidth,'four covers fit');
    const size=upgradeCovers.size;renderUpPanel(true);check(size===upgradeCovers.size,'cached');
  });
  await shot('upgrade-cards');
  for(const k of ['hull','sail','tools','cannon']){
    await press('[data-card-info="ship:'+k+'"]');
    await p.evaluate(k=>{
      const t=$('cardInfo').innerText;
      check($('cardInfo').open&&t.includes(UP_INFO[k].desc(state.up[k]))&&t.includes('库存 / 需要'),'effect and costs '+k);
      check($('cardInfoBody').querySelector('.nextCover img').naturalWidth>0,'next cover');
      if(k==='hull'||k==='sail')check(t.includes('下一形态'),'stage');
    },k);
    await press('#cardInfoClose');
  }
  await press('#btnWoodRepair');
  await run(()=>check(!boat.leak&&boat.hp<=maxHp()-15 && $('btnWoodRepair').disabled,'patched without healing'));
  await run(()=>{state.res.wood=0;renderUpPanel(true)});
  await press('#upPanel [data-g="tools"]');
  await run(()=>{check(goal==='tools','goal set');state.res.wood=1000;renderUpPanel(true)});
  await press('#upPanel [data-k="tools"]');
  await press('#upPanel [data-k="cannon"]');
  await run(()=>{
    check(state.up.tools===2&&state.up.cannon===1,'buy and install');
    state.up.hull=MAX_UP.hull;state.up.sail=4;state.res.wood=0;renderUpPanel(true);
    check(!$('upPanel').querySelector('[data-k="hull"]')&&$('btnWoodRepair'),'max retains repair');
    check($('upPanel').querySelector('[data-k="sail"]:disabled').innerText==='需研究','research lock');
    check($('upPanel').querySelector('[data-k="tools"]:disabled'),'short');
  });
  await press('[data-card-info="ship:sail"]');
  await run(()=>check($('cardInfo').innerText.includes(upgradeLock('sail')),'reason'));
  await p.keyboard.press('Escape');
  await press('[data-card-info="voyage"]');
  await run(()=>check($('cardInfo').innerText.includes('潮汐密钥')&&$('cardInfo').innerText.includes(RELICS[Object.keys(RELICS)[0]].name),'keys and relics'));
  await press('#cardInfoClose');
  await press('#btnTechUp');
  await run(()=>check(techOpen,'blueprint'));
  await p.keyboard.press('Escape');
};
