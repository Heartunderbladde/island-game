// 仅用于演出。地形取样和动画不消耗玩法随机数，不创建船队、海盗或拾取物。
let eventScene=null;
const eventSceneKinds={
  trader:'trader',drifter:'drifter',oldSalt:'oldSalt',merchant:'merchant',stranded:'stranded',
  bottle:'bottle',fishing:'fishing',tribute:'blackSail',fleet:'blackSail',monsterTracks:'tracks'
};
const eventFamilyArt={people:'oldSalt',trade:'trader',challenge:'blackSail',supply:'stranded',opportunity:'bottle'};

function eventBerth(){
  // 整段划入/划出水道都要容得下双舟，优先选卡片左侧的空位。
  for(const d of [82,114,148,196,260,340,440]){
    for(const angle of [0,-1,1,-2,2,-3,3,-4,4,-5,5,6]){
      const dx=-Math.cos(angle*Math.PI/6),dy=Math.sin(angle*Math.PI/6);
      const x=boat.x+d*dx,y=boat.y+d*dy;
      if(!dolphinLaneClear(x,y) || !dolphinLaneClear(x+dx*38,y+dy*38))continue;
      return {dx,dy,d};
    }
  }
}
function startEventScene(id,e){
  const kind=eventSceneKinds[id] || eventFamilyArt[e.family] || 'bottle';
  const berth=eventBerth();
  eventScene=berth ? {id,kind,berth,age:0,time:0,action:e.auto?'auto':'wait',focus:0,
    x:boat.x+berth.dx*berth.d,y:boat.y+berth.dy*berth.d,scale:viewScale,manual:false}:null;
}
function resolveEventScene(card,choice){
  const s=eventScene;
  if(!s)return;
  if(!card || card.id!==s.id || choice==null ||
     (choice===0 && (s.kind==='blackSail'||s.kind==='tracks'))){
    eventScene=null;
    return;
  }
  const accepted=choice!==card.defaultChoice;
  s.action=accepted && (s.kind==='trader'||s.kind==='merchant')?'trade':
    accepted && s.kind==='drifter'?'rescue':accepted && s.kind==='stranded'?'salvage':'leave';
  s.time=0;
  s.manual=false;
  s.scale=viewScale;
}
function eventEase(t){
  t=Math.min(1,Math.max(0,t));
  return t*t*(3-2*t);
}
function updateEventScene(dt){
  const s=eventScene;
  if(!s)return;
  const wait=s.action==='wait',leave=s.action==='leave';
  s.age+=dt;s.time+=dt;
  const length=wait?Infinity:leave?1.65:s.action==='auto'?3.2:3;
  if((wait && s.id!==ev.active?.id) || s.time>=length || over){
    eventScene=null;return;
  }
  const progress=eventEase((s.time-length+.9)/.9);
  s.alpha=1-eventEase((s.time-length+.65)/.65);
  const approach=1-eventEase(s.age/1.25);
  const drift=leave?eventEase(s.time/length):progress;
  const travel=s.kind==='stranded'?0:(s.kind==='drifter'?15:36)*Math.max(approach,drift);
  // 船在抉择期间仍可航行。接近岸线时换到另一侧开阔水面。
  let {d,dx,dy}=s.berth;
  if(s.checkX==null || Math.hypot(boat.x-s.checkX,boat.y-s.checkY)>6){
    s.checkX=boat.x;s.checkY=boat.y;
    if(!dolphinLaneClear(boat.x+d*dx,boat.y+d*dy) ||
       !dolphinLaneClear(boat.x+(d+38)*dx,boat.y+(d+38)*dy)){
      s.berth=eventBerth();
      if(!s.berth){eventScene=null;return}
      ({d,dx,dy}=s.berth);
    }
  }
  s.x=boat.x+(d+travel)*dx;s.y=boat.y+(d+travel)*dy;
  // 主循环每帧先计算正常跟随镜头。只混合本帧的构图，不写平移、缩放和输入状态。
  if(pan.dragging || pinchState || s.scale!==viewScale)s.manual=true;
  if(s.manual || observation || buildingMove || boarding || $('bigMap').open || evPaused() ||
     matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const showChoice=wait || leave;
  const blend=showChoice?0:eventEase(s.time/.6);
  const centerX=showChoice && $('dockPanel').style.display==='block' ? .52 : .38;
  const targetX=s.x+(boat.x-s.x)*(.15+.35*blend)-viewW()*(centerX+(.5-centerX)*blend);
  const targetY=s.y+(boat.y-s.y)*(.15+.35*blend)-viewH()*.55;
  s.focus=eventEase(s.age/.7)*(1-progress);
  const frame=(base,target,max)=>Math.round(base+(Math.max(0,Math.min(max,target))-base)*s.focus);
  cam.x=frame(cam.x,targetX,WORLD_W-viewW());
  cam.y=frame(cam.y,targetY,WORLD_H-viewH());
}

function drawEventScene(){
  const s=eventScene;
  if(!s || observation || boarding || over)return;
  const {kind,age:t,time:u,action}=s;
  const leave=action==='leave',trade=action==='trade',rescue=action==='rescue';
  const dir=s.berth.dx>0?-1:1;
  const x=Math.round(s.x-cam.x),y=Math.round(s.y-cam.y);
  const deckX=dir*(boat.x-cam.x-x)-boatHullDims(state.up.hull).L*.28;
  const deckY=boat.y-cam.y-y-3;
  const ink='#172336',shade='#593329',wood='#aa5d30',oak='#de9449',rim='#ffce7b';
  const surf='#94e7ee',white='#fff5ce',coral='#df4735',teal='#16847f';
  const px=(color,x,y,w=1,h=1)=>{
    ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function stroke(color,x,y,X,Y,size=1){
    const n=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)));
    for(let i=0;i<=n;i++)px(color,x+(X-x)*i/n,y+(Y-y)*i/n,size,size);
  }
  function wake(x,y,span){
    px('#145677',x-span,y,span*2,3);
    for(let i=0;i<7;i++){
      const k=(t*1.4+i*.42)%1;
      px(i%2?surf:'#51bcda',x+(i%2?1:-1)*(span+5*k)-3,y+i%3+2*k,Math.ceil(6-5*k));
    }
  }
  function cargo(x,y,ribbon=coral){
    px(ink,x-5,y-7,10,8);px(oak,x-4,y-6,8,6);px(wood,x-4,y-3,8,3);
    px(rim,x-4,y-6,8);px(ribbon,x-1,y-6,2,6);px(white,x-1,y-4,2,2);
  }
  function person(x,y,shirt,pose){
    const old=pose==='old',skin=old?'#efb477':'#da8851';
    px(ink,x-4,y-9,8,10);px(shirt,x-3,y-8,6,8);px(white,x-2,y-7,2,2);
    px(ink,x-4,y-15,8,7);px(skin,x-3,y-14,6,5);px('#ffcc88',x,y-13,4,3);
    px(ink,x+1,y-13,1,2);px(old?white:shade,x-4,y-14,2,4);
    px(old?white:shirt,x-4,y-16,8,3);px(old?'#83b0c1':rim,x-5,y-14,10);
    if(old){px(white,x-2,y-10,5,3);px('#c5dbe2',x,y-7,2)}
    if(pose==='cling'){
      px(skin,x-5,y-8,3,4);px(skin,x+3,y-8,3,4);
    }else if(pose==='wave'){
      stroke(skin,x+3,y-7,x+6+2*Math.sin(t*14),y-14,2);
    }
  }
  function hull(x,y,w){
    for(let i=0;i<6;i++){
      const inset=Math.floor(i*i/6);
      px(ink,x-w+inset,y+i,2*(w-inset));
      if(i<5)px([rim,oak,wood,shade,wood][i],x-w+inset+1,y+i,2*(w-inset-1));
    }
    for(const side of [-1,1]){
      px(ink,x+side*(w-1)-1,y-2,3,3);
      px(rim,x+side*(w-2)-1,y-1,2,2);
    }
    px(shade,x-w+4,y+2,6);px(rim,x+3,y+1,4);
  }
  function canoe(x,y,second=false,old=false){
    const phase=t*(leave?6:4)+(second?2:0),swing=Math.sin(phase);
    const bob=y+Math.round(Math.cos(phase*.6));
    wake(x,bob+5,14);
    if(leave){ctx.save();ctx.translate(x*2,0);ctx.scale(-1,1)}
    px(shade,x-13,bob-2,26,3);
    if(!old && (!second || !trade || u<.95))cargo(x-8,bob,second?teal:coral);
    person(x+2+swing,bob,old?'#45668b':second?teal:coral,old?'old':trade&&u>1.8?'wave':'row');
    hull(x,bob,16);
    const tip=x+3+9*swing;
    stroke(shade,x+3-4*swing,bob-9,tip,bob+6,2);
    stroke(rim,x+3-4*swing,bob-9,tip,bob+6);
    px('#f6ad67',x+2,bob-7,4,3);px(wood,tip-1,bob+5,4,4);
    if(Math.cos(phase)>0){px(white,tip-2,bob+8,7);px(surf,tip-6,bob+6,2)}
    if(leave)ctx.restore();
  }
  function vessel(black){
    wake(0,6,24);
    px(shade,-3,-36,3,37);px(rim,-3,-36,1,36);
    px(black?ink:coral,0,-36,13,5);px(black?coral:rim,9,-35+Math.sin(t*5),6,3);
    px(shade,-16,-29,31,2);
    for(let i=0;i<17;i++){
      const dx=Math.round(3*Math.sin(i*.19));
      px(black?'#101b30':'#ae793e',dx-15,-27+i,29);
      px(black?'#29354b':white,dx-14,-27+i,26);
      if(!black)px(teal,dx-6,-27+i,4);
    }
    if(black){
      px(white,-4,-23,10,7);px(white,-2,-16,6,2);
      px(ink,-3,-21,3,3);px(ink,2,-21,3,3);
    }else{cargo(-11,0);cargo(4,0,teal);cargo(13,0)}
    hull(0,-1,24);px(ink,-17,4,34,4);px(wood,-16,4,32,2);
    for(let i=-12;i<=12;i+=6)px(rim,i,3,2,2);
  }
  function wreck(){
    const bob=Math.round(1.5*Math.sin(t*3));
    wake(-3,5,17);
    // 断桅和歪斜的船尾。右舷淹没在前景的浪线下。
    stroke(shade,-8,0,-14,-22,3);stroke(oak,-8,0,-14,-22);
    px(coral,-13,-19,9,3);px(coral,-8,-16,3,2);
    for(let i=0;i<8;i++){
      px(ink,-19+i,-10+bob+2*i,5+i*2,5);
      px(i%2?wood:oak,-18+i,-9+bob+2*i,4+i*2,3);
    }
    px(rim,-17,-6+bob,4);px(shade,-10,-4+bob,2,4);
    const pull=rescue?eventEase((u-.65)/1.25):0;
    const hx=8+(deckX-8)*pull,hy=9+bob+(deckY-9-bob)*pull-4*Math.sin(pull*Math.PI);
    if(rescue && u<2.1){
      const cast=eventEase(u/.65),endX=deckX+(hx-deckX)*cast,endY=deckY+(hy-8-deckY)*cast-17*Math.sin(cast*Math.PI);
      let lx=deckX,ly=deckY;
      for(let i=1;i<=16;i++){
        const a=i/16,X=deckX+(endX-deckX)*a,Y=deckY+(endY-deckY)*a+Math.sin(a*Math.PI)*(cast<1?-6:2);
        stroke(i%2?rim:white,lx,ly,X,Y,2);lx=X;ly=Y;
      }
      px(coral,endX-4,endY-3,9,6);px(white,endX-2,endY-2,5,4);
    }
    person(hx,hy,'#2872a3',pull===1?'wave':'cling');
    if(pull<1){
      px('#206f92',hx-5,hy-4,10,5);px(surf,hx-6,hy-4,12);
      px(white,hx-9,hy-5+Math.sin(t*8),3);
      if(!pull){px(wood,0,1+bob,15,3);px(rim,0,1+bob,15);px('#ffc583',3,bob,3,3);px('#ffc583',11,bob,3,3)}
    }
    px(surf,-12,4+bob,10);px(white,-8,3+bob,5);
  }
  function exchange(){
    const returning=u>=.95;
    const a=eventEase((u-(returning ? .95 : .16))/.78);
    const bx=kind==='trader'?(returning?-13:10):0,by=kind==='trader'?(returning?9:-9):0;
    if(u<1.8){
      const k=returning?a:1-a;
      cargo(bx+(deckX-bx)*k,by+(deckY-by)*k-7-19*Math.sin(Math.PI*a),returning?teal:coral);
    }else{
      for(let i=0;i<6;i++){
        const X=deckX+Math.cos(i*1.05)*(u-1.8)*22,Y=deckY-12+Math.sin(i*1.05)*(u-1.8)*22;
        px(rim,X-2,Y,5);px(white,X,Y-2,1,5);
      }
    }
  }
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  ctx.globalAlpha*=s.alpha??1;
  const bob=Math.round(Math.sin(t*2));
  switch(kind){
    case 'trader':canoe(10,-9);canoe(-8,10,true);break;
    case 'oldSalt':canoe(0,0,false,true);break;
    case 'drifter':wreck();break;
    case 'blackSail':case 'merchant':
      ctx.translate(0,bob);vessel(kind==='blackSail');break;
    case 'stranded':
      wake(0,6,17);px('#354358',-15,-6,28,15);px('#667d87',-11,-9,10,8);
      px('#8ea4ad',6,-5,9,8);px(shade,-10,-17,2,20);
      px(ink,-7,-10,17,11);px(oak,-7,-11,17,3);px(wood,-6,-7,5,7);
      hull(0,0,18);
      if(action==='salvage')cargo(4,-eventEase(u/1.4)*16);
      break;
    case 'fishing':
      for(let i=0;i<5;i++){
        const a=(t*.94+i*.39)%1,X=-24+i*8+a*12,Y=(i%2)*9-15*Math.sin(a*Math.PI);
        px(surf,X-4,(i%2)*9+1,9);px(ink,X,Y,8,4);px('#55cdce',X+1,Y,6,3);
        px(white,X+2,Y+2,4);px(ink,X+5,Y+1);px(rim,X-2,Y-1,2,5);
      }
      break;
    case 'tracks':
      wake(0,4,21);
      for(const side of [-1,1])for(let i=0;i<17;i++){
        const X=side*(11+5*Math.sin(t*2+i*.3)),Y=3-i*(side>0?1:1.5);
        const w=9-Math.floor(i/2);
        px('#392c4b',X,Y,w+2,3);px('#995483',X+1,Y,w,2);
        if(i%3===0)px('#ffd391',X+1,Y,2,2);
      }
      break;
    default:
      wake(0,3,6);px(ink,-5,-8+bob,10,12);px(teal,-4,-7+bob,8,10);
      px(white,-2,-6+bob,4,7);px(surf,-3,-4+bob,1,6);
      px(ink,-3,-13+bob,6,6);px(teal,-2,-12+bob,4,6);px(coral,-3,-14+bob,6,3);
      px(rim,6,-13+bob,5);px(white,8,-15+bob,1,5);
  }
  if(trade)exchange();
  ctx.restore();
}
