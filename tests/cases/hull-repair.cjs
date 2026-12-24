// Browser regression case: hull-repair.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { run, test } = ctx;
  await run(()=>{
    const max=maxHp();
    pirates.length=0;monster=null;
    boat.hp=max-31;boat.leak=false;
    updateBoat(1);
    check(boat.hp===max-31,"no free regeneration");
    state.res.wood=30;state.items.fixkit=1;boat.leak=true;
    toggleUpPanel();
    const button=()=>$("btnWoodRepair");
    check(button().textContent.includes("10 木材"),"wood price");
    button().click();
    check(boat.hp===max-11 && !boat.leak && state.res.wood===20 && state.items.fixkit===1,"wood instead of kit");
    check(button().textContent.includes("6 木材"),"prorated price");
    button().click(); useFixkit();
    check(boat.hp===max && state.res.wood===14 && state.items.fixkit===1 && button().disabled,"no waste when full");
    toggleUpPanel();
    const key=repeat=>dispatchEvent(new KeyboardEvent("keydown",{code:"Digit3",repeat}));
    boat.hp=max-25;key(false);key(true);
    check(boat.hp===max-5 && !state.items.fixkit && state.res.wood===14,"kit first, no repeats");
    state.res.wood=1;key(false);
    check(boat.hp===max-3 && !state.res.wood && !useFixkit(),"use remaining wood");
    setMobileMode(true);
    state.res.wood=10;updateMobileHud();
    check(!$("mFix").disabled && $("mFix").textContent.includes("2木"),"mobile wood shortcut");
    $("mFix").click();
    check(boat.hp===max && state.res.wood===8,"mobile repair");
    state.relics.charm=2;
    state.shipGear.push({id:"test-plate",slot:"plate",hp:15,def:1});state.shipEquip.plate="test-plate";
    boat.hp=3;boat.leak=true;
    for(const k in state.res) state.res[k]=500;
    buy("sail");check(boat.hp===3 && boat.leak,"sails do not heal");
    buy("hull");
    check(boat.hp===max+10+16+15 && boat.hp===maxHp() && !boat.leak,"upgrade restores actual maximum");
    const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
    check(saved.hp===maxHp() && !saved.leak,"persist hull");
    unequipShipGear("plate");check(boat.hp===maxHp(),"armor removal clamps hp");
    state.up.hull=MAX_UP.hull;boat.hp=maxHp()-2;renderUpPanel(true);
    button().click();check(boat.hp===maxHp(),"repair at maximum upgrade");
  });
};
