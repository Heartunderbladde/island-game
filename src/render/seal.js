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
  box('#5482a5',-14,0,28,3);
  box('#bceaff',-11,3,22,1);
  const pet=v.phase==='pet';
  const stroke=pet&&!v.reduced?Math.sin(v.age*9):0;
  const rise=v.phase==='leave'?1-v.age:v.phase==='swim'?.25:Math.min(1,v.age*3+.25);
  ctx.beginPath();ctx.rect(-18,-25,36,27);ctx.clip();
  ctx.translate(0,Math.round(14*(1-rise)+Math.sin(t*3)+(pet?2+stroke:0)));
  const snow='#f8fcff',shade='#c3d9ed',ink='#102035';
  box(shade,-10,-9,20,12);box(snow,-8,-13,16,15);
  box(snow,-5,-15,10,2);box(snow,-9,-10,18,9);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    if(pet)box(ink,3,-8,3,1);
    else {box(ink,4,-9,2,3);box(snow,4,-9,1,1)}
    ctx.translate(0,Math.round(stroke*2));
    box(shade,7,-3,6,5);box(snow,8,-4,5,4);box(snow,12,-5,2,3);
    ctx.restore();
  }
  box('#a3acba',-3,-6,6,4);box(ink,-1,-6,2,2);box(ink,0,-4,1,1);
  if(pet){
    box('#ffc992',Math.round(stroke*4)-4,-17,9,3);
    box('#e76c73',-3,-23,2,3);box('#e76c73',0,-23,2,3);
    box('#e76c73',-2,-22,3,3);box('#e76c73',-1,-19,1,1);
  }
  ctx.restore();
  if(v.phase==='wait'&&!sealNear())worldLabel('小海豹 · 靠近',x,y-20,'#ffe5a0',7);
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
