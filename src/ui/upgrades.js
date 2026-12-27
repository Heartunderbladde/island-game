const UP_INFO = {
  hull:   {name: '船体', current: l=>'道具栏 '+(2+2*l)+'，耐久上限 '+maxHp(), desc: l => '道具栏 ' + (2+2*l) + ' → ' + (2+2*(l+1)) + '，耐久上限 ' + maxHp() + ' → ' + (maxHp()+10) + '，升级修满并堵漏'},
  sail:   {name: '船帆', current: l=>'航速加成 +'+((l-1)*20)+'%', desc: l => '航速加成 +' + ((l-1)*20) + '% → +' + (l*20) + '%，帆面更华丽'},
  tools:  {name: '工具', current: l=>'采集效率 +'+toolGatherBonus(l)+'%，武器伤害 '+toolDamageAt(l), desc: l => '采集效率 +' + toolGatherBonus(l) + '% → +' + toolGatherBonus(l+1) + '%，武器伤害 ' + toolDamageAt(l) + ' → ' + toolDamageAt(l+1) + '，工具变色'},
  cannon: {name: '船炮', current: l=>'伤害 '+CANNON_DAMAGE[l]+' · 冷却 '+CANNON_CD[l].toFixed(2)+'s', desc: l => {
    const stat=i=>'伤害 '+CANNON_DAMAGE[i]+' · 冷却 '+CANNON_CD[i].toFixed(2)+'s';
    return (l?stat(l)+' → ':'安装船炮 · ')+stat(l+1)+([3,4].includes(l)?'，舷炮+1':'');
  }}
};
function toggleUpPanel(){
  upOpen = !upOpen;
  $('upPanel').style.display = upOpen ? 'block' : 'none';
  if(upOpen){
    gearOpen = false; $('gearPanel').style.display = 'none';
    techOpen=false;$('techPanel').style.display='none';
    intelOpen=false;$('intelPanel').style.display='none';
    renderUpPanel(true); SFX.play('open');
  }
  refreshEventPanel(true);
}
function toggleGearPanel(){
  gearOpen = !gearOpen;
  $('gearPanel').style.display = gearOpen ? 'block' : 'none';
  if(gearOpen){
    upOpen = false; $('upPanel').style.display = 'none';
    techOpen=false;$('techPanel').style.display='none';
    intelOpen=false;$('intelPanel').style.display='none';
    for(const sel of $('gearPanel').querySelectorAll('[data-eqsel][data-manual]'))delete sel.dataset.manual;
    renderGearPanel(true); SFX.play('open');
  }
  refreshEventPanel(true);
}
function closePanels(){
  if(upOpen){ upOpen = false; $('upPanel').style.display = 'none'; }
  if(gearOpen){ gearOpen = false; $('gearPanel').style.display = 'none'; }
  if(techOpen){techOpen=false;$('techPanel').style.display='none'}
  if(state.docked){ $('dockPanel').style.display = 'none'; dockInteractT = 3; }
  if(loreOpen){loreOpen=false;$('lorePanel').style.display='none';refreshEventPanel(true)}
  if(intelOpen){intelOpen=false;$('intelPanel').style.display='none';refreshEventPanel(true)}
  if(typeof closeMobileMenu === 'function') closeMobileMenu();
  if(!story.seen)closePrologue();
}

