module.exports = async ({ run, shot }) => {
  await run(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 810; canvas.height = 426;
    canvas.style = "position:fixed;top:0;left:0;max-width:100vw;z-index:9999";
    document.body.append(canvas);
    const c = canvas.getContext("2d");
    c.scale(3, 3);
    c.fillStyle = "#223346"; c.fillRect(0, 0, 270, 142);
    for (const [i, kind] of Object.keys(CAVE_BEASTS).entries()) {
      const f = { ...CAVE_BEASTS[kind], kind, x: 50, y: 0, maxHp: CAVE_BEASTS[kind].hp, atkT: .3 };
      const x = 35 + i * 64, frames = new Set();
      for (const [row, action] of ["idle", "move", "alert", "attack"].entries()) {
        const y = 33 + 35 * row;
        if (row) f.target = { x: row === 1 ? 120 : 45, y: 0 };
        if (row === 3) { f.atkT = f.cd; f.lunge = f.ranged ? 0 : .2; }
        const pose = caveBeastPose(f, .1);
        check(pose.action === action && pose.dir === (row === 1 ? -1 : 1), kind + action);
        const before = JSON.stringify(f);
        drawCaveBeast(c, f, x, y, .1);
        const pixels = c.getImageData((x-22)*3, (y-32)*3, 132, 102).data;
        frames.add(pixels.join());
        check(JSON.stringify(f) === before && pixels.includes(255), "render only");
      }
      check(frames.size === 4, kind + " distinct poses");
    }
  });
  await shot("cave-beasts");
};
