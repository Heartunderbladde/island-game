const sealButton=document.createElement('div');
sealButton.id='sealChoices';
sealButton.hidden=true;
sealButton.innerHTML='<button class="btnMini" id="sealAction" aria-keyshortcuts="R"></button>'+
  '<button class="btnMini" id="sealReject" aria-keyshortcuts="Q">Q · 拒绝</button>';
document.body.append(sealButton);
$('sealAction').onclick=()=>interactSeal();
$('sealReject').onclick=()=>interactSeal(true);

// Progress is committed before the fish flies. Only the silhouette lags behind.
function sealPose(v){
  const fed=state.seal.fed,feed=v.phase==='feed',reject=v.phase==='reject';
  const t=feed||reject?Math.min(1,v.age/v.duration):0;
  const grow=Math.max(0,Math.min(1,(t-.51)/.21));
  const form=feed&&fed<=2?fed-1+grow:Math.min(2,fed);
  const action=feed?(t<.28?'throw':t<.36?'catch':t<.51?'chew':t<.72?'grow':'happy'):
    reject?(t<.45?'cry':'break'):v.phase;
  return {form,t,action};
}
function drawSeal(t){
  const v=sealVisit;
  sealButton.hidden=!sealCanInteract();
  sealButton.style.display=sealButton.hidden?'none':'flex';
  if(!sealButton.hidden){
    const label=state.relics.seal?'R · 抚摸小海豹':'R · 喂食 '+(state.seal.fed+1)*20+' 食物';
    if($('sealAction').textContent!==label)$('sealAction').textContent=label;
    const reject='Q · 拒绝 '+state.seal.refusals+'/3';
    if($('sealReject').textContent!==reject)$('sealReject').textContent=reject;
  }
  if(!v)return;
  const x=Math.round(v.x-cam.x),y=Math.round(v.y-cam.y);
  ctx.save();ctx.translate(x,y);
  const box=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  const pet=v.phase==='pet',swim=v.phase==='swim',dive=v.phase==='leave';
  const {form,t:progress,action}=sealPose(v);
  const sad=v.phase==='reject',happy=action==='happy',chew=action==='chew';
  const still=sealMotion.matches||v.reduced;
  const beat=still?0:Math.sin(t*(swim?9:3)),stroke=pet&&!still?Math.sin(v.age*9):0;
  const rise=still||sad||v.phase==='feed'?1:dive?Math.max(0,1-v.age*v.age):swim?.8:Math.min(1,v.age*3+.35);
  const look=Math.sign(sealPlayer().x-v.x);
  const wave=still?0:Math.round(dive?v.age*5:beat*2);
  for(const side of [-1,1]){
    box('#85cce7',side*(14+wave)-4,1,8,1);
    box('#dbf8ff',side*(11+wave)-3,3,6,1);
  }
  if(swim){
    box('#bceaff',-look*18-3,-1,6,1);
    box('#85cce7',-look*23-2,1+wave,4,1);
  }
  ctx.beginPath();ctx.rect(-24,-40,48,42);ctx.clip();
  ctx.translate(0,Math.round(22*(1-rise)+beat+(pet?2+stroke:0)));
  // Half-unit steps match the two physical pixels per logical pixel of the world.
  ctx.scale(.5,.5);
  function oval(color,x,y,w,h){
    for(let j=-h;j<h;j++){
      const dx=Math.round(w*Math.sqrt(1-((j+.5)/h)**2));
      box(color,x-dx,y+j,2*dx,1);
    }
  }
  const snow='#f8fcff',shade='#c3d9ed',ink='#102035';
  const belly=21+Math.round(form*6),puff=Math.round(form*2);
  if(happy){
    const flick=still?0:Math.round(5*Math.sin(progress*52));
    for(const side of [-1,1]){
      oval('#819eba',-look*32+side*5,-13+flick+side*4,6,8);
      oval(shade,-look*32+side*5,-14+flick+side*4,5,6);
    }
  }
  oval('#819eba',0,-6,belly,13+puff);
  oval(shade,0,-8,belly,13+puff);
  oval(snow,0,-9,belly-3,12+puff);
  for(const side of [-1,1]){
    const lift=Math.round(swim?beat*5*side-3:stroke*3);
    oval('#819eba',side*(25+puff*2),-4+lift,9,6);
    oval(snow,side*(25+puff*2),-6+lift,9,5);
  }
  ctx.translate(Math.round(stroke*2),Math.round(swim?beat*2:0));
  oval(shade,0,-19,22+puff,18+puff);
  oval(snow,0,-21,21+puff,17+puff);
  ctx.translate(look*3,pet?2:0);
  for(const side of [-1,1]){
    const eye=side*12;
    if(pet||happy||chew||sad){
      box(ink,eye-3,-21,6,2);
      box(ink,eye-2,-22,4,1);
    }else{
      oval(ink,eye,-21,3,3);
      box('#fff',eye-1,-23,2,2);
    }
    if(sad){
      const tearY=-18+(still?4:Math.floor(progress*45)%17);
      box('#4998d9',eye-1,-19,2,tearY+19);
      oval('#69cfff',eye,tearY,3,4);box('#fff',eye-1,tearY-1,2,2);
    }
    const cheek=side*(chew?6:5);
    oval('#99aaba',cheek,-13,5,5);
    oval('#d9e2eb',cheek,-14,4,5);
    box('#edf4fa',cheek-2,-17,3,2);
  }
  oval(ink,0,-18,3,2);box(ink,-1,-17,2,3);
  if(chew||action==='catch'){
    oval(ink,0,-10,4,chew?2+Math.round(Math.sin(progress*90)):4);
    box('#f28c93',-2,-10,4,2);
  }
  if(pet){
    const hand=Math.round(stroke*8)-look*3;
    oval('#ffc992',hand,-40,9,4);
    box('#ffe1b7',hand-5,-43,10,2);
  }
  if(pet||happy||action==='break'){
    const split=action==='break'?1+Math.round((progress-.45)*12):0;
    const lift=happy&&!still?Math.round((progress-.72)*36):0;
    ctx.translate(0,split-lift-puff);
    const red='#ef5069';
    if(split){
      for(const side of [-1,1]){
        oval(red,side*(4+split),-51,4,4);
        for(let j=0;j<6;j++)box(red,side*split+(side<0?j-7:0)+(j%3===1?1:0),-49+j,7-j,1);
      }
    }else{
      oval(red,-4,-51,4,4);oval(red,3,-51,4,4);
      for(let j=0;j<6;j++)box(red,-7+j,-49+j,13-2*j,1);
    }
  }
  ctx.restore();
  if(action==='throw'||action==='catch'){
    const u=still?1:Math.min(1,progress/.28);
    ctx.save();
    ctx.translate(Math.round((v.from.x-v.x)*(1-u)+look*u),Math.round((v.from.y-v.y-8)*(1-u)-6*u-21*Math.sin(u*Math.PI)));
    ctx.scale(-look||1,1);
    box('#153951',-5,-2,9,5);box('#75d8ed',-4,-2,7,4);box('#eafaff',-3,0,6,2);
    box('#153951',1,-1,1,1);box('#ffb655',-7,-2,3,5);box('#ffb655',-1,-3,3,1);
    ctx.restore();
  }
  if(v.phase==='wait'&&!sealNear())worldLabel('小海豹 · 靠近',x,y-25,'#ffe5a0',7);
}

// Render-only zoom inside render()'s save/restore. Keep input and camera state intact.
function focusSeal(){
  const v=sealVisit;
  if(v?.phase!=='pet'||v.reduced||observation||$('bigMap').open)return;
  const p=sealPlayer(),x=(v.x+p.x)/2-cam.x,y=(v.y+p.y)/2-cam.y;
  const k=Math.sin(Math.PI*v.age/v.duration)**2;
  ctx.translate((viewW()/2-x)*.2*k+x,(viewH()/2-y)*.2*k+y);
  ctx.scale(1+.25*k,1+.25*k);
  ctx.translate(-x,-y);
}
