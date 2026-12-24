// 船坞与海上调度共用一套航线表单。按船保留未提交的选项，面板刷新不重置选择。
const cargoDrafts=new WeakMap();
function cargoEditing(panel){
  return panel.contains(document.activeElement) && document.activeElement.matches('.cargoForm select');
}
function cargoSignature(){
  return JSON.stringify(ships.map(s=>[s.name,s.state,Math.ceil(s.hp||0),s.leak,s.cargo,s.leg,s.captain,
    s.a?.name,s.b?.name,s.res1,s.res2,s.waitT>0]));
}
function refreshCargoPanels(){
  if(state.docked)updateDockPanel(true);
  if(intelOpen)renderIntelPanel(true);
}
function cargoPanelHtml(dock){
  if(!ships.length) return '';
  const intro='<div class="secTitle">⛵ 货船航线</div>'+
    '<div class="tip">每航次最多 '+CARGO_LIMIT+' 件，只从岛上库存装货。船长在岛时产出直接入账，离岛后才有新货。送往船长的货船会循环取货，跟随主船或到停靠岛交接。</div>';
  const goods=Object.entries(RES_CN), ports=islands.map((o,i)=>[i,o.name]);
  const select=(label,key,i,list,value)=>'<label>'+label+'<select data-ship'+key+'="'+i+'">'+
    list.map(([id,name])=>'<option value="'+id+'"'+(id===value?' selected':'')+'>'+name+'</option>').join('')+
    '</select></label>';
  return intro+ships.map((s,i)=>{
    const home=s.home||s.a;
    const health='❤ '+Math.ceil(s.hp||0)+' / '+(s.maxHp||0)+(s.leak?' · ⚠ 漏水':'')+' · 母港 '+home.name;
    const head='<div class="card"><div class="cardHead"><span class="cardTitle">'+s.name+'</span>';
    if(s.state==='idle'){
      const d=cargoDrafts.get(s)||{a:islands.indexOf(home),b:'captain',r1:'all',r2:'none'};
      const captain=d.b==='captain';
      const back=[['none','空载'],...goods.filter(([k])=>k!==d.r1)];
      const out=captain?[['all','混装'],...goods]:goods;
      return head+'<span class="tag ok">在港</span>'+
        (home===dock?'<button class="btnMini" data-scrap="'+i+'">拆船</button>':'')+
        '</div><div class="cardSub">'+health+'</div><div class="cargoForm" data-freight="'+i+'">'+
        select('取货岛','src',i,ports,d.a)+
        select('送达','dest',i,[['captain','船长本人'],...ports.filter(([id])=>id!==d.a)],d.b)+
        select('去程物资','r1',i,out,d.r1)+
        (captain?'':select('返程物资','r2',i,back,d.r2))+
        '<button data-route="'+i+'">开航</button></div></div>';
    }
    const returning=s.state==='return',loading=s.leg==='toA';
    const label=returning?'返港中':loading?'前往取货':s.captain?'送往船长':'送货中';
    const cargo=goods.filter(([k])=>s.cargo?.[k]>0).map(([k,name])=>name+' '+s.cargo[k]).join(' · ');
    const route=returning?'返回 '+home.name:s.a.name+' → '+(s.captain?'船长本人':s.b.name)+
      ' · 去程'+(RES_CN[s.res1]||'混装')+(s.captain?'':' / 返程'+(RES_CN[s.res2]||'空载'));
    const waiting=loading && s.waitT>0 && !cargo && !returning;
    return head+'<span class="tag gold">'+(waiting?'等待装货':label)+'</span>'+
      (returning?'':'<button data-rmship="'+i+'">撤航返港</button>')+
      '</div><div class="cardSub">'+route+'<br>货舱 · '+(cargo||'空载')+'<br>'+health+'</div></div>';
  }).join('');
}
function readCargoForm(form){
  const value=key=>form.querySelector('[data-ship'+key+']')?.value;
  const a=Number(value('src')),dest=value('dest');
  const b=dest==='captain'||+dest===a?'captain':Number(dest);
  const r1=b!=='captain' && value('r1')==='all'?'wood':value('r1');
  const r2=b==='captain'||value('r2')===r1?'none':value('r2')||'none';
  return {a,b,r1,r2};
}
for(const panel of [$('dockPanel'),$('intelPanel')]){
  panel.addEventListener('change',e=>{
    const form=e.target.closest('.cargoForm');
    if(!form)return;
    const s=ships[+form.dataset.freight];
    if(!s || s.state!=='idle')return;
    const selector='[data-'+Object.keys(e.target.dataset)[0]+'="'+form.dataset.freight+'"]';
    cargoDrafts.set(s,readCargoForm(form));
    refreshCargoPanels();
    panel.querySelector(selector)?.focus({preventScroll:true});
  });
  panel.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.dataset.rmship!==undefined)clearRoute(ships[+btn.dataset.rmship]);
    if(btn.dataset.route===undefined)return;
    const d=readCargoForm(btn.closest('.cargoForm'));
    setRoute(ships[+btn.dataset.route],d.b,d.r1,d.r2,d.a);
  });
}
