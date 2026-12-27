module.exports=async({p,run,shot})=>{
  await run(()=>{
    state.up.crew=10;
    for(const k in state.res)state.res[k]=1000;
    const a=startingIsland,b=islands.find(o=>o!==a && !o.pirateBase);
    check(build(a,'laboratory'),'first');
    toggleTechPanel();
    document.querySelector('[data-research="carpentry"]').click();
    check(state.tech.active==='carpentry','start');
    const advance=rate=>{
      const prev=state.tech.progress;
      updateResearch(1);
      renderTechPanel(false);
      check(Math.abs(state.tech.progress-prev-rate)<1e-9,'progress '+rate);
      check(document.querySelector('.researchSummary').innerText.includes('研究速度 ×'+rate.toFixed(2)),'rate '+rate);
    };
    advance(1);
    check(build(a,'laboratory'),'second');
    advance(2);
    const lab=a.buildings.pop();
    b.buildings.push(lab);
    advance(2);
    lab.level=2;
    advance(2.35);
    lab.ruined=true;
    advance(1);
    lab.ruined=false;
    save();
  });
  await p.reload();
  await run(()=>{
    toggleTechPanel();
    check(state.tech.progress>=8.35 && document.querySelector('.researchSummary').innerText.includes('研究速度 ×2.35'),'restored');
  });
  await shot('research-speed');
};
