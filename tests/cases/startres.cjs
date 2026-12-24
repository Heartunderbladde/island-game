// Browser regression case: startres.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run } = ctx;
  await run(() => {
    check(Object.values(state.res).join() === "20,10,10,50,50", "new");
    state.res.food = 7;
    state.res.water = 9;
    save();
  });
  await p.reload();
  await run(() => {
    check(state.res.food === 7 && state.res.water === 9, "existing");
    suppressSave = true;
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(MAP_SEED_KEY);
  });
  await p.reload();
  await run(() =>
    check(state.res.food === 50 && state.res.water === 50, "restart"),
  );
};
module.exports.setup = "none";
