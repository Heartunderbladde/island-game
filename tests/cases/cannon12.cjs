// Browser regression case: cannon12.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, shot } = ctx;
  await run(() => {
    buy("cannon");
    check(!state.up.cannon, "cost");
    for (const k in state.res) state.res[k] = 50000;
    buy("cannon");
    buy("cannon");
    toggleUpPanel();
    $("upPanel")
      .querySelector("[data-upitem=cannon]")
      .scrollIntoView({ block: "center" });
  });
  await shot("cannon-lock");
  await run(() => {
    let cargo;
    for (let i = 1; i <= 12; i++) {
      state.up.cannon = i - 1;
      const t = CANNON_TECH[Math.floor((i - 1) / 2)];
      if (t) {
        delete state.tech.researched[t];
        buy("cannon");
        check(state.up.cannon === i - 1, "gate " + i);
        renderUpPanel(true);
        check($("upPanel").innerText.includes(TECHS[t].name), "reason");
        state.tech.researched[t] = true;
      }
      const w = state.res.wood;
      buy("cannon");
      check(
        state.up.cannon === i &&
          cannonDmg() === Math.ceil(i / 2) &&
          cannonCd() ===
            [
              0, 1.6, 1, 0.7, 0.55, 0.45, 0.42, 0.4, 0.38, 0.36, 0.34,
              0.32, 0.3,
            ][i],
        "curve " + i,
      );
      check(
        w - state.res.wood ===
          [
            0, 20, 40, 75, 120, 190, 280, 400, 560, 760, 1020, 1360,
            1800,
          ][i],
        "cost",
      );
      if (i === 5) cargo = [shipCannonDmg(), shipMaxHp()];
      if (i > 5)
        check(
          cargo[0] === shipCannonDmg() && cargo[1] === shipMaxHp(),
          "cargo",
        );
    }
    buy("cannon");
    check(state.up.cannon === 12, "max");
    toggleUpPanel();
    state.items = { medkit: 1, keg: 1, fixkit: 1 };
    toggleGearPanel();
  });
  await shot("gear-items");
  for (const k of ["medkit", "keg", "fixkit"]) {
    const b = p.locator("[data-discard=" + k + "]");
    await b.click({ timeout: 2500 });
    if (!(await b.isDisabled())) throw Error("discard " + k);
  }
  await p.reload();
  await run(() => {
    check(
      !itemCount() && state.up.cannon === 12 && addItem("keg"),
      "reload",
    );
    state.up.cannon = 5;
    state.tech.researched = {};
    save();
  });
  await p.reload();
  await run(() => {
    buy("cannon");
    check(state.up.cannon === 5, "legacy");
  });
};
