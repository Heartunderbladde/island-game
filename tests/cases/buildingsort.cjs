// Browser regression case: buildingsort.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, shot, dock } = ctx;
  await dock();
  const checkOrder = () => {
    const types = Object.keys(BUILDINGS).sort((a,b)=>BUILDINGS[a].unlock-BUILDINGS[b].unlock);
    const expected = types.map(id=>BUILDINGS[id].unlock);
    const lockedPop = card => Number(card.textContent.match(/人口 (\d+) 解锁/)[1]);
    updateDockPanel(true);
    const previews = [...$("dockPanel").querySelectorAll(".compactCard,.unknown")]
      .filter(c=>c.matches(".unknown") || c.querySelector("[data-b]")).slice(0,types.length);
    const ids = previews.map(c=>c.querySelector("[data-b]")?.dataset.b);
    const pops = previews.map((c,i)=>ids[i] ? BUILDINGS[ids[i]].unlock : lockedPop(c));
    check(pops.join()===expected.join(), "dock unlock order "+pops);
    toggleTechPanel();
    const cards = [...$("techPanel").querySelectorAll(".blueprintGrid > .blueprintCard")];
    const keys = cards.map(c=>c.querySelector("[data-card-info]")?.dataset.cardInfo);
    const blueprintPops = cards.map((c,i)=>{
      if(!keys[i]) return lockedPop(c);
      const [kind,id] = keys[i].split(":");
      return kind==="tech" ? TECHS[id].pop : BUILDINGS[id]?.unlock ?? {smithy:30,dock:35,armory:40}[id];
    });
    check(blueprintPops.every((pop,i)=>!i || pop>=blueprintPops[i-1]),"blueprint unlock order "+blueprintPops);
    const blueprints = keys.filter(k=>k?.startsWith("building:")).map(k=>k.split(":")[1]).filter(id=>BUILDINGS[id]);
    if(crewCount()>=100){
      for(const list of [ids,blueprints]){
        check(list.join()===types.join(),"stable building order "+list);
        check(list.indexOf("laboratory")<list.indexOf("quarry"),"lab before quarry");
      }
      check(keys.indexOf("building:laboratory")<keys.indexOf("tech:carpentry"),"building before tech");
    } else {
      check(ids.includes(undefined) && keys.includes(undefined),"locked cards in both lists");
    }
    toggleTechPanel();
  };
  await run(checkOrder);
  await run(()=>{state.up.crew=100;save()});
  await p.reload();
  await dock();
  await run(()=>check(crewCount()>=100,"restored population"));
  await run(checkOrder);
  await run(() => {
    const o = state.docked;
    state.tech.researched.carpentry = true;
    for (const k of Object.keys(state.res)) state.res[k] = 5000;
    o.buildings = [
      ["ranch", 1],
      ["house", 1],
      ["clinic", 1],
      ["house", 3],
      ["house", 2],
      ["house", 1],
    ].map(([type, level], i) =>
      ensureBuildingState({
        type,
        level,
        pos: { x: o.x - i, y: o.y },
        ruined: i === 4,
      }),
    );
    updateDockPanel(true);
    const q = (s) => Array.from($("dockPanel").querySelectorAll(s));
    check(
      q("[data-group]")
        .map((x) => x.dataset.group)
        .join() === "house,ranch,clinic",
      "groups",
    );
    check(
      q("[data-dem],[data-repair]")
        .map((b) => b.dataset.dem ?? b.dataset.repair)
        .join() === "3,4,5,1,0,2",
      "sort",
    );
    q("[data-group]")[0].scrollIntoView();
  });
  await shot("building-groups");
  await run(() => {
    const bs = state.docked.buildings,
      click = (s) => $("dockPanel").querySelector(s).click();
    click('[data-repair="4"]');
    check(!bs[4].ruined, "repair");
    click('[data-up="5"]');
    check(bs[5].level === 2 && bs[1].level === 1, "upgrade");
    crew[1].hp = 1;
    click('[data-heal="2"]');
    check(crew[1].hp > 1, "heal");
    window.confirm = () => true;
    click('[data-dem="0"]');
    check(bs.length === 5 && bs[0].type === "house", "demolish");
  });
};
