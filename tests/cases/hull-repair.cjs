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
    check(button().textContent.includes("修理包堵漏"),"kit first");
    button().click();
    check(boat.hp===max-31 && !boat.leak && state.res.wood===30 && !state.items.fixkit,"patch only");
    check(button().textContent.includes("无漏水"),"no leak");
    button().click(); useFixkit();
    check(boat.hp===max-31 && state.res.wood===30 && button().disabled,"no waste");
    boat.leak=true;renderUpPanel(true);
    check(button().textContent.includes('10木'),'cap price');
    button().click();
    check(boat.hp===max-31 && !boat.leak && state.res.wood===20,'wood only');
    toggleUpPanel();
    const key=repeat=>dispatchEvent(new KeyboardEvent("keydown",{code:"Digit3",repeat}));
    boat.hp=max-25;boat.leak=true;state.items.fixkit=1;key(false);boat.leak=true;key(true);
    check(boat.hp===max-25 && !state.items.fixkit && state.res.wood===20 && boat.leak,"kit first, no repeats");
    state.res.wood=1;key(false);
    check(boat.hp===max-25 && !state.res.wood && !useFixkit(),"use remaining wood");
    setMobileMode(true);
    boat.hp=max-3;boat.leak=true;state.res.wood=10;updateHUD();toggleFunctionBar();
    check(!$("itFix").disabled && $("itFix").textContent.includes("2木"),"mobile wood shortcut");
    $("itFix").click();
    check(boat.hp===max-3 && !boat.leak && state.res.wood===8,"mobile repair");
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
    button().click();check(boat.hp===maxHp()-2 && button().disabled,"no instant repair at maximum upgrade");
  });
};
