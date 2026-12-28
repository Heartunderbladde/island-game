const sealButton=document.createElement('button');
sealButton.className='btnMini';
sealButton.id='sealAction';
sealButton.style.cssText='position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:12;min-height:42px;background:#071626;color:#ffe5a0;border:1px solid #e8c979';
sealButton.hidden=true;
sealButton.style.display='none';
sealButton.onclick=()=>interactSeal();
document.body.append(sealButton);
function drawSeal(t){
  const v=sealVisit;
  sealButton.hidden=!sealNear()||!!observation||upOpen||gearOpen||techOpen||loreOpen;
  sealButton.style.display=sealButton.hidden?'none':'block';
  if(!sealButton.hidden){
    const label=state.relics.seal?'E · 抚摸小海豹':'E · 喂小海豹 '+(state.seal.fed+1)*20+' 食物';
    if(sealButton.textContent!==label)sealButton.textContent=label;
  }
  if(!v)return;
  const x=Math.round(v.x-cam.x),y=Math.round(v.y-cam.y);
  ctx.save();ctx.translate(x,y);
  const box=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  const pet=v.phase==='pet',swim=v.phase==='swim',dive=v.phase==='leave';
  const still=sealMotion.matches||v.reduced;
  const beat=still?0:Math.sin(t*(swim?9:3)),stroke=pet&&!still?Math.sin(v.age*9):0;
  const rise=still?1:dive?Math.max(0,1-v.age*v.age):swim?.8:Math.min(1,v.age*3+.35);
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
  ctx.beginPath();ctx.rect(-20,-28,40,30);ctx.clip();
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
  oval('#819eba',0,-7,24,16);
  oval(shade,0,-9,24,16);
  oval(snow,0,-10,21,15);
  for(const side of [-1,1]){
    const lift=Math.round(swim?beat*5*side-3:stroke*3);
    oval('#819eba',side*25,-4+lift,9,6);
    oval(snow,side*25,-6+lift,9,5);
  }
  ctx.translate(Math.round(stroke*2),Math.round(swim?beat*2:0));
  oval(shade,0,-19,23,19);
  oval(snow,0,-21,22,18);
  ctx.translate(look*3,pet?2:0);
  for(const side of [-1,1]){
    const eye=side*12;
    if(pet){
      box(ink,eye-3,-21,6,2);
      box(ink,eye-2,-22,4,1);
    }else{
      oval(ink,eye,-21,3,3);
      box('#fff',eye-1,-23,2,2);
    }
    const cheek=side*5;
    oval('#99aaba',cheek,-13,5,5);
    oval('#d9e2eb',cheek,-14,4,5);
    box('#edf4fa',cheek-2,-17,3,2);
  }
  oval(ink,0,-18,3,2);box(ink,-1,-17,2,3);
  if(pet){
    const hand=Math.round(stroke*8)-look*3;
    oval('#ffc992',hand,-40,9,4);
    box('#ffe1b7',hand-5,-43,10,2);
    const red='#ef7380';
    oval(red,-4,-51,4,4);oval(red,3,-51,4,4);
    for(let j=0;j<6;j++)box(red,-7+j,-49+j,13-2*j,1);
  }
  ctx.restore();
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
