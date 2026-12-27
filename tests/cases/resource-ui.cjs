module.exports=async({p,dock,run,width,shot})=>{
  await dock();
  await run(()=>{
    const o=state.docked;
    for(const [i,k] of Object.keys(RES_CN).entries()){
      state.res[k]=i?1000+i:0;o.res[k]=10+i;o.max[k]=100;
    }
    goal='tools';updateHUD();updateDockPanel(true);
  });
  await run(async()=>{
    const hud=$('hud'),dock=$('dockPanel'),pictures=new Set(),colors=new Set();
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    for(const [k,name] of Object.entries(RES_CN)){
      const row=dock.querySelector('.pick[data-k="'+k+'"]'),b=$('r'+k[0].toUpperCase()+k.slice(1));
      const chip=b.parentElement;
      check(row.tabIndex===0&&row.getAttribute('role')==='button'&&row.getAttribute('aria-label').includes(name),'keyboard '+k);
      check(+b.innerText===state.res[k]&&row.querySelector('.num').textContent===state.docked.res[k]+' / 100','amount '+k);
      const fill=row.querySelector('.bar i'),color=getComputedStyle(fill).backgroundColor;
      colors.add(color);
      check(getComputedStyle(chip).borderLeftColor===color&&fill.style.width===state.docked.res[k]+'%','color and fill '+k);
      check(row.classList.contains('goalRow')===(k==='wood')&&row.innerText.includes('🎯')===(k==='wood'),'target '+k);
      const stamps=[];
      for(const box of [chip,row]){
        const img=box.querySelector('img');await img.decode();
        check(img.clientWidth>=10&&box.textContent.includes(name)&&box.scrollWidth<=box.clientWidth,'label fits '+k);
        g.clearRect(0,0,32,32);g.drawImage(img,0,0,32,32);
        const data=g.getImageData(0,0,32,32).data;
        let count=0;
        for(let i=3;i<data.length;i+=4)if(data[i])count++;
        check(count>100&&count<1000,'icon pixels '+k);
        // 同一组像素在 Chrome 中可能编码为不同的 PNG，直接比较图标的 RGBA 值。
        stamps.push(data.join(','));
      }
      check(stamps[0]===stamps[1],'matching icon '+k);pictures.add(stamps[0]);
    }
    check(pictures.size===5&&colors.size===5,'distinct icons and colors');
    check(hud.scrollWidth<=hud.clientWidth&&hud.scrollHeight<=hud.clientHeight&&dock.scrollWidth<=dock.clientWidth,'HUD and panel fit');
  });
  await shot('resource-ui');
  const wood=p.locator('#dockPanel .pick[data-k="wood"]');
  if(width===390)await wood.tap();else await wood.click();
  await run(()=>check(prio.wood==='top'&&$('dockPanel').querySelector('.pick .top'),'prioritized'));
  await wood.press('Enter');
  await run(()=>check(prio.wood==='ban','banned'));
  await wood.press('Space');
  await run(()=>{
    check(prio.wood==='normal','normal');
    state.res.wood=123;state.res.water=0;updateHUD();updateDockPanel(true);
    check($('rWood').textContent==='123'&&$('rWater').classList.contains('warn'),'HUD refresh');
    check(!$('dockPanel').querySelector('.pick.goalRow'),'stock met');
  });
};
