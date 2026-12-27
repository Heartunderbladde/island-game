// Browser regression case: roster.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { p, run, shot } = ctx;
  await run(() => {
    state.up.crew = 12;
    islands[0].garrison = 2;
    ships.push({ crew: 1, name: "星河", a: islands[1], b: islands[2] });
    syncGarrisonRoster();
    state.tech.researched.tactics = true;
    addGear(makeGear("sword", 4));
    toggleGearPanel();
    check(
      $("crewRoster").children.length === 12 &&
        document.querySelector("[data-eqsel]").options.length === 12,
      "full",
    );
    check(
      $("crewRoster").innerText.includes("驻守") &&
        $("crewRoster").innerText.includes("货船"),
      "assigned",
    );
    const choice=()=>document.querySelector("[data-eqsel]");
    check(choice().value==="0" && !crewWeapon({idx:0}),"captain, no auto-equip");
    const original=state.equip;
    state.equip={};
    for(let i=0;i<12;i++)state.equip[i]={weapon:makeGear("sword",1),armor:makeGear("armor",1)};
    delete state.equip[2].weapon;
    delete state.equip[5];
    renderGearPanel(true);
    check(choice().value==="0","captain despite empty sailor");
    state.equip[5]={weapon:makeGear("musket",1)};
    renderGearPanel(true);
    check(choice().value==="0","captain despite free slot");
    state.equip[2].weapon=makeGear("sword",1);
    renderGearPanel(true);
    check(choice().value==="0","captain even when full");
    state.equip=original;
    renderGearPanel(true);
    choice().value="7";
    choice().dispatchEvent(new Event("change"));
    gearSig="";
    renderGearPanel(false);
    check(choice().value==="7","remember manual choice on refresh");
    const sel=choice();
    sel.value = "8";
    document.querySelector("[data-equip]").click();
    check(
      crewWeapon({ idx: 8 }) && availableFighters()[0].idx === 8,
      "rank",
    );
    const a = makeGear("armor", 4);
    addGear(a);
    equipGear(a, 9);
    check(crewArmor(islands[0].garrisonCrew[0]) === a, "garrison");
    $("crewRoster").children[8].scrollIntoView({ block: "center" });
    check(
      $("gearPanel").scrollWidth <= $("gearPanel").clientWidth + 1,
      "overflow",
    );
  });
  await shot("crew-all");
  await run(() => {
    toggleGearPanel();
    ships.length = 0;
    startBoarding({ hp: 20, kind: { id: "sloop" } });
    check(
      boarding.ours.length === 5 &&
        boarding.ours.some((f) => f.c.idx === 8),
      "top",
    );
    boarding = null;
    save();
  });
  await p.reload();
  await run(() => {
    check(crewWeapon({ idx: 8 }), "equipment saved");
  });
};
