module.exports=async ({p})=>{
  await p.evaluate(()=>{
    day=4; state.up.crew=15;
    const id=Object.keys(OMENS)[0];
    restoreAnnouncements({acts:[],omenDay:0,pending:[{act:1},{day:2,id},{act:3},{day:4,id}]});
    const q=state.announcements;
    check(q.pending.length===2&&q.pending[0].act===3&&q.pending[1].day===4&&q.acts.includes(1),'current only');
    showingTitle={item:q.pending[0],phase:'hold',elapsed:0};
    state.up.crew=25; day++; updateCenterTitle(0);
    check(!showingTitle&&!q.pending.length,'old title dropped');
    titleLayer.hidden=false;
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&titleLayer.hidden)sessionStorage.setItem('titleHidden','yes');
    });
  });
  await p.reload();
  await p.evaluate(()=>{
    check(sessionStorage.getItem('titleHidden')==='yes','Chrome hid title before reload');
  });
};
