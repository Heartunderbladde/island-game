// Browser regression case: captain-swing.
// Extracted from the former single-file harness; keep checks in this file.
module.exports = async (ctx) => {
  const { run, shot, dock } = ctx;
  await dock();
  await run(() => {
    const o=state.docked, c=captainUnit();
    const enemy=(x,y)=>({x:c.x+x, y:c.y-2+y, hp:100});
    const front=enemy(10,0), flank=enemy(12,18), rear=enemy(-5,0), far=enemy(28,0);
    o.beasts=[front,flank,rear,far];
    Object.assign(mouse,{inside:true,wx:c.x+80,wy:c.y-2});
    const sword=makeGear("sword",2);
    state.equip[0]={weapon:sword};
    const dmg=crewAtk(c);
    const start=flashes.length;
    traces.length=0;
    check(captainAttack() && !captainAttack() && c.atkT===sword.cd, "one swing per cooldown");
    check(front.hp===100-dmg && flank.hp===100-dmg && rear.hp===100 && far.hp===100,
      "sweep only the forward sector");
    check(c.swing && !traces.length,"sword replaces straight trace");
    for(const dt of [0.06,0.08,0.15]){
      updateCaptainAshore(c,o,dt);
      drawCaptainAshore(c,1);
    }
    check(!c.swing && front.hp===100-dmg && flank.hp===100-dmg, "sweep expires without repeat hits");
    c.atkT=0;
    o.beasts=[enemy(-16,-9),enemy(-16,9)];
    mouse.wx=c.x-50;
    captainAttack();
    check(o.beasts.every(b=>b.hp===100-dmg), "left-facing arc across angle wrap");
    updateCaptainAshore(c,o,1);
    mouse.wx=c.x+50;
    state.equip[0].weapon=makeGear("musket",0);
    o.beasts=[enemy(15,0),enemy(40,0)];
    captainAttack();
    check(o.beasts[0].hp<100 && o.beasts[1].hp===100 && !c.swing && traces.length===1,"single musket shot");
    c.atkT=0; delete state.equip[0];
    o.beasts=[enemy(9,0),enemy(22,0)];
    captainAttack();
    check(c.atkT===0.45 && !c.swing && traces.length===2 &&
      o.beasts[0].hp===100-Math.max(2,crewDmg()) && o.beasts[1].hp===100,"original bare hand");
    check(flashes.length>start && floaters.some(f=>f.text.includes('空手近战')) &&
      !floaters.some(f=>/-\d/.test(f.text)),'hit flashes and bare-hand hint without damage numbers');
    o.beasts=[];
  });
};
