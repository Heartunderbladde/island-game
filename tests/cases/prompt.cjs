// Browser regression case: the docked captain-control prompt fades out after the tutorial.
module.exports = async (ctx) => {
  const { p, run, dock, width } = ctx;
  await dock();
  if (width === 390) {
    await run(() => {
      check(getComputedStyle($("prompt")).display === "none", "mobile prompt stays hidden");
    });
    return;
  }
  await run(() => {
    const o = state.docked;
    o.beasts = []; o.deferredBeasts = [];
    const cap = crew.find(c => c.isCaptain);
    check(cap, "captain present");
    cap.st = "shore"; cap.hp = crewMaxHp(cap); cap.hidden = false; cap.aboard = false; cap.rallyBoarded = false;

    tutorial.active = true; tutorial.done = false;
    updatePrompt();
    const prompt = $("prompt");
    check(prompt.style.display === "block" && prompt.textContent.includes("WASD 移动船长"),
      "dock control hint visible during tutorial");

    tutorial.active = false; tutorial.done = true;
    updatePrompt();
    check(prompt.classList.contains("fading"), "prompt starts fading when the tutorial ends");
  });
  await p.waitForFunction(() => $("prompt").style.display === "none", null, { timeout: 3000 });
  await run(() => {
    const prompt = $("prompt");
    check(prompt.style.display === "none", "prompt hidden after fade");
    updatePrompt();
    check(prompt.style.display === "none", "prompt does not return after the tutorial");
  });
};
