module.exports=async({p,run,width,shot})=>{
  const click=s=>width===390?p.tap(s):p.click(s);
  await run(()=>check($('prologuePanel').innerText.includes('冰海上的灯')&&$('prologueText').innerText.includes('图书馆'),'opening'));
  await click('#prologueNext');await click('#prologueNext');await click('#prologueNext');
  await run(()=>{
    tutorial.active=false;tutorial.done=true;updateTutorialUI();toggleLore();
    const appendix=$('worldAppendix');
    check(STORY_ACTS.length===5&&appendix.innerText.includes('移动图书馆')&&appendix.innerText.includes('种子库'),'appendix');
    check(!/南极|企鹅|后日谈/.test($('lorePanel').innerText),'no spoiler');
    toggleLore();
    for(const type of MONSTER_TYPES.slice(0,2))grantGuardianTrophy({type},500,500);
    check(trophyCount()===2,'halfway');save();
  });
  await p.reload();
  const ending=await run(()=>{
    const boss=islands.find(o=>o.boss),before=crates.length;
    for(const type of MONSTER_TYPES.slice(2))grantGuardianTrophy({type},500,500);
    const entries=state.journal.entries;
    const trophies=entries.filter(e=>e.type==='trophy');
    check(trophyCount()===4&&trophies.length===4&&trophies.every(e=>e.title.includes('之钥')&&e.text.includes('灯塔')),'four lights');
    check(!boss.boss.isFinal&&!state.finalWon&&crates.length===before+4&&entries.some(e=>e.key==='four-lights'),'requires analysis');
    state.up.crew=80;
    for(const k in state.res)state.res[k]=1000;
    build(islands[0],'laboratory');
    check(startResearch('arkAnalysis'),'start research '+researchBlockReason('arkAnalysis'));
    updateResearch(70);
    check(hasTech('arkAnalysis')&&boss.boss.isFinal&&boss.boss.hp===FINAL_BOSS_HP&&
      entries.some(e=>e.key==='research-arkAnalysis'&&e.text.includes('灯塔')),'awake');
    check(!ensureLighthouseEnding(),'not yet');
    beastDeath(boss,boss.boss);
    check(state.finalWon&&$('banner').textContent.includes('欢迎回家')&&entries.some(e=>e.key==='final-boss'),'victory');
    const end=entries.find(e=>e.type==='epilogue');
    for(const s of ['四座灯塔','新岸很小','灯很亮','热汤','船靠近','旧看守者','欢迎回家','——'])check(end.text.includes(s),s);
    check(!/企鹅|南极/.test(end.text),'undiscovered');
    toggleLore();toggleLore();toggleLore();
    const rows=document.querySelectorAll('[data-journal-key="lighthouse-epilogue"]');
    check(rows.length===1&&rows[0].scrollWidth<=rows[0].clientWidth+1,'one readable letter');
    updateQuests();
    save();return end.text;
  });
  await click('#readEpilogue');
  await run(()=>{
    const rect=document.activeElement.getBoundingClientRect(),panel=$('lorePanel').getBoundingClientRect();
    check(document.activeElement.dataset.journalKey==='lighthouse-epilogue'&&rect.top>panel.top&&rect.bottom<panel.bottom,'ending shortcut');
  });
  await shot('lights-end');
  await click('#loreClose');
  await p.reload();
  await p.evaluate(text=>{
    const ends=state.journal.entries.filter(e=>e.type==='epilogue');
    check(ends.length===1&&ends[0].text===text&&!ensureLighthouseEnding(),'stable');
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    d.journal.entries=d.journal.entries.filter(e=>e.type!=='epilogue');
    delete d.journal.iceVisited;
    d.relics.penguin=1;
    suppressSave=true;localStorage.setItem(SAVE_KEY,JSON.stringify(d));
  },ending);
  await p.reload();
  const legacy=await run(()=>{
    const entries=state.journal.entries.filter(e=>e.type==='epilogue');
    check(entries.length===1&&entries[0].text.includes('红围巾企鹅'),'visited legacy victory');
    for(let i=0;i<JOURNAL_LIMIT;i++)addJournalEvent('test'+i,'day','回忆','回忆');
    check(state.journal.entries.length===JOURNAL_LIMIT&&!ensureLighthouseEnding(),'kept through trimming');
    save();return entries[0].text;
  });
  await p.reload();
  await p.evaluate(text=>{
    const entries=state.journal.entries.filter(e=>e.type==='epilogue');
    check(entries.length===1&&entries[0].text===text,'persistent old victory');
  },legacy);
};
module.exports.setup='none';
