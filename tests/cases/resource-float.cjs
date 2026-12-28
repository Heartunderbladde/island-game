module.exports=async ({p})=>{
  await p.evaluate(()=>{
    const pk={kind:'meat',amount:2,x:boat.x,y:boat.y};
    pickups.push(pk); collectPickup(pk); floatText(0,0,'掩护'); syncFloaters();
    const el=document.querySelector('.resourceFloat'),css=getComputedStyle(el);
    check(el.textContent==='+2'&&el.querySelector('img')&&css.backgroundColor==='rgba(0, 0, 0, 0)'&&css.borderWidth==='0px'&&css.boxShadow==='none','food');
    check(getComputedStyle(el.nextSibling).backgroundColor!==css.backgroundColor,'normal');
    crates.push({x:boat.x,y:boat.y,life:20,loot:{wood:3,fiber:2}});
    updateCrates(0);syncFloaters();
    const box=floaters.at(-1).el;
    check(box.querySelectorAll('img').length===2&&box.textContent==='+3+2','crate');
    const o=startingIsland;
    Object.assign(boat,islandShorePoint(o,o.x,o.y,12));
    findNear();toggleDock();
    const w=crew[1],q={left:2,loot:{wood:2}};
    o.res.wood=2;o.treasure=[q];
    Object.assign(w,{tx:w.x,ty:w.y,treasure:q,digTime:0});
    searchFortTreasure(o,w,.1);syncFloaters();
    check(floaters.at(-1).el.querySelector('img.wood')&&floaters.at(-1).el.textContent==='+2','treasure');
    for(let i=0;i<10;i++)floatText(0,0,'test');
    check(!el.isConnected,'cleanup');
  });
};
