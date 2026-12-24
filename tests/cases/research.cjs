// Browser regression case: research.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, width } = ctx;
  await run(() => {
    state.up.crew=10;
    backfillMilestones();
    Object.keys(state.res).forEach(k=>state.res[k]=1000);
    check(researchBlockReason("carpentry"),"no lab");
    for(const type of ["house","house","laboratory"]) check(build(startingIsland,type),"build "+type);
    updateQuests();
    Object.assign(state.res,{wood:23,stone:110,fiber:42});
    updateLabGuide();toggleTechPanel();updateLabGuide();
    const btn=document.querySelector('[data-research="carpentry"]');
    check(state.labGuide.step===1 && labPower()===1 && housingCap()===10,"screenshot setup");
    check(btn,"carpentry card missing when lab unlocks at 10");
    check(btn.disabled && btn.title.includes("12") && $("labGuideText").textContent.includes("12"),
      "missing twelve wood in both places");
    btn.click();
    check(!state.tech.active && state.res.wood===23,"no charge on insufficient materials");
    gainRes("wood",12);renderTechPanel(false);updateLabGuide();
    check(document.querySelector('[data-research="carpentry"]:enabled.tutorialFocus'),"ready to research");
  });
  const research=p.locator('[data-research="carpentry"]');
  if(width===390) await research.tap(); else await research.click();
  await run(()=>{
    check(state.tech.active==="carpentry" && state.res.wood===0 && state.res.fiber===17,"start from actual button");
    check(!startResearch("carpentry"),"cannot requeue");
    updateResearch(5);save();
  });
  await p.reload();
  await run(()=>{
    check(state.tech.active==="carpentry" && state.tech.progress>=5,"keep research on reload");
    const lab=startingIsland.buildings.find(b=>b.type==="laboratory");
    lab.ruined=true;
    const paused=state.tech.progress;
    updateResearch(10);
    check(state.tech.progress===paused,"pause when laboratory is ruined");
    lab.ruined=false;updateResearch(20);updateLabGuide();
    check(hasTech("carpentry") && state.labGuide.step===2 && !state.tech.active,"unlock upgrade lesson");
    toggleTechPanel();
    for(const [id,t] of Object.entries(TECHS)){
      if(id==="carpentry") continue;
      state.up.crew=t.pop-1;
      check(researchBlockReason(id).includes("人口"),"locked "+id);
      state.up.crew=t.pop;
      Object.keys(state.res).forEach(k=>state.res[k]=1000);
      renderTechPanel(true);
      const btn=document.querySelector('[data-research="'+id+'"]');
      check(btn && !btn.disabled,"button "+id);
      btn.click();
      check(state.tech.active===id,"start "+id);
      updateResearch(t.time);
      check(hasTech(id) && !state.tech.active,"finish "+id);
    }
  });
};
