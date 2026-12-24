// Browser regression case: buildingsort.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { run, shot, dock } = ctx;
  await dock();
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
