// Browser regression case: orders.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, pointAtEnemy, shot } = ctx;
  await run(() => {
    state.up.crew = 6;
    viewScale = 1.8;
    spawnPirate();
    startBoarding(pirates.at(-1));
    boarding.intro = 0;
    drawBoarding(0);
  });
  await pointAtEnemy(1);
  await pointAtEnemy(2);
  await pointAtEnemy(0);
  await run(() => {
    const b = boarding;
    check(
      b.orders.length === 3 &&
        b.ours.every((f) => f.target === b.enemies[1]),
      "priority",
    );
    drawBoarding(0);
  });
  await shot("orders");
  await pointAtEnemy(2);
  await run(() => {
    const b = boarding;
    check(b.orders.length === 2, "cancel");
    b.enemies[1].hp = 0;
    updateBoarding(0.01);
    check(
      b.orders.length === 1 &&
        b.ours.every((f) => f.target === b.enemies[0]),
      "next",
    );
    drawBoarding(0);
  });
  await p.locator("#clearOrders").click({ timeout: 2500 });
  await run(() => {
    check(!boarding.orders.length, "clear");
    updateBoarding(0.01);
    check(
      boarding.ours.every((f) => f.target?.hp > 0),
      "auto",
    );
    endBoarding(true);
    drawBoarding(0);
    check($("battleView").hidden, "close");
  });
};
