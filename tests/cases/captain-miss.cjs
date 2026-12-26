module.exports = async ({p, run, dock}) => {
  await dock();
  await run(() => {
    state.docked.beasts = [];
    delete state.equip[0];
    mouse.inside = false;
    window.punchSounds = [];
    window.originalPlay = SFX.play;
    SFX.play = function(name) {
      if (name === 'punchMiss' || name === 'hit') punchSounds.push(name);
      return originalPlay.call(this, name);
    };
  });
  await p.keyboard.down('Space');
  await run(() => {
    const o = state.docked, c = captainUnit();
    const tick = dt => updateCaptainAshore(c, o, dt);
    tick(0);
    check(keys.Space && c.punch && punchSounds.join() === 'punchMiss', 'one missed punch');
    tick(c.atkT - .01);
    drawCaptainAshore(c, 1);
    check(punchSounds.length === 1, 'no retrigger on cooldown or redraw');
    tick(.02);
    check(punchSounds.splice(0).join() === 'punchMiss,punchMiss', 'held repeat');
    o.beasts = [{x:c.x+7, y:c.y, hp:100}];
    tick(c.atkT);
    check(o.beasts[0].hp < 100 && punchSounds.splice(0).join() === 'hit', 'bare hit only');
    o.beasts = [];
    state.equip[0] = {weapon:makeGear('sword', 0)};
    tick(c.atkT);
    check(c.swing && !punchSounds.length, 'sword miss');
    state.equip[0].weapon = makeGear('musket', 0);
    tick(c.atkT);
    check(punchSounds.splice(0).join() === 'hit', 'musket unchanged');
    delete state.equip[0];
    SFX.setSfx(false);
    tick(c.atkT);
    check(punchSounds.join() === 'punchMiss' && SFX.sfxGain.gain.value === 0, 'muted bus');
    SFX.setSfx(true);
    SFX.play = originalPlay;
  });
  await p.keyboard.up('Space');
};
