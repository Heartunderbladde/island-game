module.exports=async({p,width,run,shot})=>{
  const visit=()=>width===390?p.tap('#worldPenguin'):p.click('#worldPenguin');
  await run(()=>{
    boat.x=antarctica.x;boat.y=antarctica.y-123;findNear();toggleDock();hideBanner();
    window.perch=JSON.stringify(antarctica.penguin);
  });
  await p.waitForSelector('#worldPenguin:visible');
  await run(()=>{
    const bird=$('worldPenguin');
    check(!bird.textContent&&!bird.title&&bird.getAttribute('aria-label').includes('卷毛企鹅'),'accessible name only');
    const canvas=document.createElement('canvas');
    canvas.width=48;canvas.height=48;
    const c=canvas.getContext('2d');
    drawScarfPenguin(c,24,44);
    const colors=(top,h)=>{
      const data=c.getImageData(0,top,48,h).data;
      const pixels=new Set();
      for(let i=0;i<data.length;i+=4)if(data[i+3])pixels.add((data[i]<<16)+(data[i+1]<<8)+data[i+2]);
      return pixels;
    };
    check(colors(4,11).has(0x607588)&&colors(4,11).has(0x8da7bb),'curl highlights');
    check(colors(15,10).has(0xff9a99)&&colors(15,10).has(0x79c5e8),'cheeks and eyes');
    check(colors(25,15).has(0xff4847)&&colors(25,15).has(0xffcf78)&&colors(39,6).has(0xffab31),'scarf knot and feet');
  });
  await shot('penguin-new');
  await visit();
  await run(()=>{
    check($('banner').textContent.includes('冰洞')&&!state.relics.penguin,'hint');
    state.auroraCrystal=true;updateDockPanel(true);
  });
  await p.emulateMedia({reducedMotion:'reduce'});
  await visit();await visit();
  await run(()=>check(!$('worldPenguin').textContent&&state.relics.penguin===1&&!state.auroraCrystal&&
    JSON.stringify(antarctica.penguin)===perch&&$('banner').textContent.includes('欢迎'),'gift and return'));
};
