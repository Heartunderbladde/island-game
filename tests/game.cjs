const { chromium } = require("playwright-core");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const file = pathToFileURL(
  path.resolve(process.env.GAME_FILE || "index.html"),
).href;
const tests = [
  "camp",
  "captain-swing",
  "production",
  "patrol",
  "maintenance",
  "hull-repair",
  "research",
  "farm",
  "bgm",
  "cannon12",
  "tutorial-gather",
  "gather-goals",
  "startres",
  "buildingsort",
  "cave",
  "journal",
  "roster",
  "orders",
  "guardians",
  "guardian-legacy",
  "preview",
  "controls",
  "crew-land",
  "migration",
];
(async () => {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    headless: true,
    args: ["--mute-audio", "--disable-background-networking"],
  });
  try {
    for (const test of process.argv.length > 2
      ? process.argv.slice(2)
      : tests) {
      for (const [width, height] of [
        [1280, 720],
        [2048, 1152],
        [390, 844],
      ]) {
        const p = await browser.newPage({
          viewport: { width, height },
          isMobile: width === 390,
          hasTouch: width === 390,
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.stack));
        p.on("console", (c) => {
          if (c.type() === "error") errors.push(c.text());
        });
        await p.addInitScript((seed) => {
          if (!localStorage.getItem("island-boat-map-seed-v1"))
            localStorage.setItem("island-boat-map-seed-v1", seed);
          if (!localStorage.getItem("island-boss-preview-map"))
            localStorage.setItem("island-boss-preview-map", "123456");
          localStorage.setItem(
            "island-boat-audio",
            JSON.stringify({ music: false, sfx: false }),
          );
          window.check = (x, m) => {
            if (!x) throw new Error(m || "check failed");
          };
        }, test === "guardian-legacy" ? "75" : "123456");
        if (process.env.GAME_FILE) {
          await p.context().setOffline(true);
          p.on("request", (req) => {
            if (!req.isNavigationRequest() && !req.url().startsWith("data:"))
              errors.push("external dependency " + req.url().slice(0, 100));
          });
        }
        await p.goto(file);
        const run = (fn) => p.evaluate(fn);
        const pointAtEnemy = async (i) => {
          const { x, y } = await p.evaluate((i) => {
            const r = $("battleCanvas").getBoundingClientRect(), e = boarding.enemies[i];
            return {
              x: r.left + ((15 + e.x) * r.width) / 270,
              y: r.top + ((43 + e.y - 8) * r.height) / 142,
            };
          }, i);
          if (width === 390) await p.touchscreen.tap(x, y);
          else await p.mouse.click(x, y);
        };
        const shot = async (n) => {
          if (process.env.CAPTURE) {
            await p.screenshot({
              path: path.resolve("ui-audit", n + "-" + width + ".png"),
            });
          }
        };
        if (errors.length) throw Error(errors.join("\n"));
        if (test === "tutorial-gather") await run(() => closePrologue());
        else if (!["startres"].includes(test))
          await run(() => {
            closePrologue();
            tutorial.active = false;
            tutorial.done = true;
            updateTutorialUI();
          });
        const dock = () =>
          run(() => {
            nearIsl = tutorialTargetIsland();
            boat.x = nearIsl.x + nearIsl.R + 30;
            boat.y = nearIsl.y;
            toggleDock();
          });
        if (!tests.includes(test)) throw Error("Unknown test: " + test);
        if (test === "migration") {
          const index = await run(() => {
            save();
            const d = JSON.parse(localStorage.getItem(SAVE_KEY));
            d.up.cannon = 5;
            d.up.crew = 40;
            d.ev.piratePeaceUntil = 23;
            delete d.questsDone;
            delete d.tutorial;
            delete d.labGuide;
            for (const i of d.isl) {
              delete i.campB;
              delete i.campG;
              delete i.sites;
              delete i.caveExplored;
            }
            const j = islands.findIndex((o) => o.pirateBase);
            d.isl[j].garrison = 1;
            d.isl[j].buildings = [
              { type: "ranch", level: 3, pos: fixedCampPoint(islands[j]) },
            ];
            suppressSave = true;
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
            return j;
          });
          await p.reload();
          await p.evaluate((j) => {
            const o = islands[j];
            check(
              !o.pirateBase &&
                !o.beasts.some((g) => g.isCampPirate) &&
                o.garrison === 1,
              "old port",
            );
            check(
              o.buildings[0].type === "ranch" && o.buildings[0].level === 3 &&
                fishingDirection(o, o.buildings[0].pos),
              "legacy farm retained at water",
            );
            check(
              !tutorial.active &&
                ev.piratePeaceUntil === 23 &&
                state.up.cannon === 5 &&
                ev.claims[40],
              "legacy progress",
            );
            check(
              !state.stats.guardKills && islands.every((i) => !i.caveExplored),
              "no invented kills",
            );
            check(
              islands.every((i) => i.buildSites.length >= 3),
              "retrofit",
            );
            save();
          }, index);
        }
        if (test === "controls") {
          await run(() => {
            check(bossLairs.length === 2, "default sea guardians");
            check(BOSS_LEASH_RADIUS === 620, "leash");
            state.up.cannon = 12;
            updateHUD();
            render(1);
          });
          await shot("controls-hud");
          await run(() => {
            const e = EVENTS.drifter;
            ev.active = { ...e, ...e.make(), left: 35, id: "drifter" };
            refreshEventPanel(true);
            check(
              document.querySelectorAll("#eventPanel .evChoice").length > 0,
              "event",
            );
          });
          await shot("controls-event");
          await run(() => {
            ev.active = null;
            refreshEventPanel(true);
            keys.Space = true;
            cannonT = 0;
          });
          await p.waitForTimeout(140);
          await run(() => {
            keys.Space = false;
            check(cannonballs.length > 0 || cannonT > 0, "fire");
            toggleGearPanel();
            window.pauseTime = state.stats.time;
          });
          await p.waitForTimeout(100);
          await run(() => {
            check(pauseTime === state.stats.time, "pause");
            toggleGearPanel();
            const dock = startingIsland;
            check(
              setAutoNavDestination(dock.x, dock.y, 0, dock) !== false,
              "nav",
            );
            cancelAutoNav(true);
          });
        }
        if (test === "crew-land") {
          await run(() => {
            state.up.crew = 8;
          });
          await dock();
          await p.waitForTimeout(80);
          await run(() => {
            const o = state.docked;
            check(crew.length === 8, "crew count");
            spreadIslandPeopleVisuals();
            for (const c of crew) {
              check(insideIsland(o, c.x, c.y), "crew logical off land " + c.idx);
              check(
                insideIsland(o, c._visX ?? c.x, c._visY ?? c.y),
                "crew drawn off land " + c.idx,
              );
            }
          });
        }
        if (test === "camp") {
          await run(() => {
            const bases = islands.filter((o) => o.pirateBase);
            check(
              bases.length === 4 && !tutorialTargetIsland().pirateBase,
              "placement",
            );
            const o = bases[0];
            nearIsl = o;
            boat.x = o.x + o.R + 20;
            boat.y = o.y;
            toggleDock();
            updateCampBases(12);
            check(
              o.campBuildings.every((b) => b.stock > 0),
              "production",
            );
            const c = captainUnit(),
              g = o.beasts[0];
            const hp = c.hp;
            updateCrew(0.15);
            updateBeasts(0.05);
            check(g.aggro && g.target, "aggro");
            c.x = g.x;
            c.y = g.y;
            g.atkT = 0;
            updateBeasts(0.05);
            check(c.hp < hp, "strike");
            const sailor = crew[1];
            Object.assign(sailor, { x: g.x, y: g.y, delay: 0, st: "shore" });
            c.aboard = true;
            g.atkT = 0;
            updateBeasts(0.05);
            check(sailor.st === "fight" && g.target === sailor, "fight");
            c.aboard = false;
            cam.x = c.x - 240;
            cam.y = c.y - 135;
            render(1);
            updateDockPanel(true);
          });
          await shot("camp");
          await run(() => {
            const o = state.docked,
              b = o.campBuildings[0],
              c = captainUnit();
            for (const g of o.beasts) {
              g.hp = 0;
              beastDeath(o, g);
            }
            check(o.campChestDone && !checkStrongholdClear(o), "clear once");
            Object.assign(c, {
              x: b.x,
              y: b.y,
              hp: 20,
              aboard: false,
              atkT: 0,
            });
            mouse.inside = false;
            captainAttack();
            check(b.hp < b.maxHp, "captain");
            const before = crates.length;
            damageCampBuilding(o, b, 100, c);
            check(b.ruined && crates.length === before + 1, "demolition");
            const target = o.campBuildings[1],
              hp = target.hp;
            state.up.cannon = 1;
            cannonballs.push({
              x: target.x,
              y: target.y,
              dx: 1,
              dy: 0,
              speed: 0,
              traveled: 0,
              range: 200,
            });
            updateCannonballs(0.01);
            check(target.hp < hp, "camp cannon");
            save();
          });
          await p.reload();
          await run(() => {
            const o = islands.find((i) => i.pirateBase);
            check(
              o.campChestDone && o.campBuildings[0].ruined && !o.beasts.length,
              "load",
            );
          });
        }
        if (test === "captain-swing") {
          await dock();
          await run(() => {
            const o=state.docked, c=captainUnit();
            const enemy=(x,y)=>({x:c.x+x, y:c.y-2+y, hp:100});
            const front=enemy(10,0), flank=enemy(12,18), rear=enemy(-5,0), far=enemy(28,0);
            o.beasts=[front,flank,rear,far];
            Object.assign(mouse,{inside:true,wx:c.x+80,wy:c.y-2});
            const sword=makeGear("sword",2);
            state.equip[0]={weapon:sword};
            const dmg=crewAtk(c);
            traces.length=0;
            check(captainAttack() && !captainAttack() && c.atkT===sword.cd, "one swing per cooldown");
            check(front.hp===100-dmg && flank.hp===100-dmg && rear.hp===100 && far.hp===100,
              "sweep only the forward sector");
            check(c.swing && !traces.length,"sword replaces straight trace");
            for(const dt of [0.06,0.08,0.15]){
              updateCaptainAshore(c,o,dt);
              drawCaptainAshore(c,1);
            }
            check(!c.swing && front.hp===100-dmg && flank.hp===100-dmg, "sweep expires without repeat hits");
            c.atkT=0;
            o.beasts=[enemy(-16,-9),enemy(-16,9)];
            mouse.wx=c.x-50;
            captainAttack();
            check(o.beasts.every(b=>b.hp===100-dmg), "left-facing arc across angle wrap");
            updateCaptainAshore(c,o,1);
            mouse.wx=c.x+50;
            state.equip[0].weapon=makeGear("musket",0);
            o.beasts=[enemy(15,0),enemy(40,0)];
            captainAttack();
            check(o.beasts[0].hp<100 && o.beasts[1].hp===100 && !c.swing && traces.length===1,"single musket shot");
            c.atkT=0; delete state.equip[0];
            o.beasts=[enemy(9,0),enemy(20,0)];
            captainAttack();
            check(c.atkT===0.45 && !c.swing && traces.length===2 &&
              o.beasts[0].hp===100-Math.max(2,crewDmg()) && o.beasts[1].hp===100,"original bare hand");
            o.beasts=[];
          });
        }
        if (test === "production") {
          await dock();
          await run(() => {
            const o=state.docked;
            check(BUILDINGS.ranch.name==="捕鱼场" && BUILDINGS.ranch.interval===10 &&
              BUILDINGS.ranch.res==="food" && BUILDINGS.ranch.unlock===5,"fishery balance");
            for(const island of islands){
              check(island.buildSites.map(s=>s.type).join()===desiredSiteTypes(island).join(),"site mix");
              for(const s of island.buildSites.filter(s=>s.type==="ranch")){
                const dir=fishingDirection(island,s);
                check(dir && insideIsland(island,s.x,s.y) &&
                  !insideIsland(island,s.x+dir.x*NET_CAST_DISTANCE,s.y+dir.y*NET_CAST_DISTANCE),"water reach");
              }
            }
            o.beasts=[];
            state.up.crew=30;
            state.tech.researched.fieldKitchen=state.tech.researched.rainCapture=true;
            for (const k in state.res) state.res[k]=3000;
            const types=["ranch","lumber","quarry","distillery","fiberworks","kitchen","collector"];
            for(const type of types) check(build(o,type),"build "+type);
            o.garrison=types.length;
            syncGarrisonRoster();
            updateGWorkers(o,0.05);
            const people=o.garrisonCrew;
            check(people.every(w=>atProductionPost(w)&&insideIsland(o,w.x,w.y)) &&
              new Set(people.map(w=>w.post)).size===types.length,"distinct staffed posts");
            for(const w of people){
              cam.x=w.x-180;cam.y=w.y-115;
              for(const t of [0.2,0.6,1.2,2.1,2.6]) drawGWorker(w,t);
            }
            const food=o.stock.food;
            updateBuildings(7*weatherWorkMul());
            check(o.stock.food===food+1,"kitchen food at seven seconds");
            updateBuildings(3*weatherWorkMul()+0.001);
            check(o.stock.food===food+2,"fishery food at ten seconds");
            const original=people[0].post;
            people[0].st="fight"; updateGWorkers(o,0.05);
            check(!people[0].post && !atProductionPost(people[0]),"stop during combat");
            people[0].st="work"; updateGWorkers(o,0.05);
            check(people[0].post===original,"resume work");
            people.length=1;o.garrison=1;people[0].t=0;
            updateGWorkers(o,0.05);
            check(people[0].post!==original && !people[0].working,"rotate with limited staff");
            for(let i=0;i<1200&&!people[0].working;i++) updateGWorkers(o,0.05);
            check(atProductionPost(people[0]),"walk to next post");
            const old=people[0].post;
            old.hp=0;old.ruined=true;updateGWorkers(o,0.05);
            check(people[0].post!==old,"leave ruins");
            o.garrison=0;syncGarrisonRoster();const before=o.stock.food;updateBuildings(50);
            check(!people.length && before===o.stock.food,"withdrawal stops production");
            // Recreate two inland farms on one island, including a damaged building and a ruin.
            save();
            const d=JSON.parse(localStorage.getItem(SAVE_KEY));
            const record=d.isl[islands.indexOf(o)];
            const a=record.sites.find(s=>s.type==="ranch"), b=record.sites.find(s=>s.type==="quarry");
            Object.assign(a,fixedCampPoint(o));
            b.type="ranch";
            record.buildings=[{type:"ranch",pos:{x:b.x,y:b.y},level:3,hp:97},
              {type:"ranch",pos:{x:a.x,y:a.y},level:2,hp:0,ruined:true}];
            d.goal="upgrade:ranch:3";d.res.wood=1;d.up.crew=5;
            suppressSave=true;
            localStorage.setItem(SAVE_KEY,JSON.stringify(d));
          });
          await p.reload();
          const coords=await run(() => {
            const o=startingIsland, [first,second]=o.buildings;
            check(first.level===3 && first.hp===97 && second.ruined && second.level===2,"old levels and durability");
            check(goalInfo(goal)?.name.includes("捕鱼场"),"old goal migrated");
            check(slotTypeCounts(o).free.ranch===0 && o.buildings.every(b=>fishingDirection(o,b.pos)) &&
              Math.hypot(first.pos.x-second.pos.x,first.pos.y-second.pos.y)>30,"two shoreline slots");
            save();
            return JSON.stringify(o.buildings.map(b=>b.pos));
          });
          await p.reload();
          const saved=await run(()=>JSON.stringify(startingIsland.buildings.map(b=>b.pos)));
          if(coords!==saved) throw Error("fisheries moved after reload");
        }
        if(test==="patrol"){
          await dock();
          await run(()=>{
            const o=state.docked;
            o.beasts=[];o.boss=null;o.deferredBeasts=[];
            state.up.crew=28;
            for(const k in state.res) state.res[k]=2000;
            for(const type of ["ranch","lumber","quarry","distillery","house","laboratory"])
              check(build(o,type),"build "+type);
            o.garrison=5;updateGarrison(.05);
            const count=()=>o.garrisonCrew.filter(g=>g.patrol).length;
            check(count()===1 && o.garrisonCrew.filter(atProductionPost).length===4,"4 posts + 1 guard");
            leaveGarrison();updateGarrison(.05);
            const guards=o.garrisonCrew.filter(g=>g.patrol);
            check(guards.length===2 && availableGarrisonWorkers(o).length===4,"4 posts + 2 guards");
            updateDockPanel(true);
            check($("dockPanel").textContent.includes("生产 4 · 巡逻 2") &&
              islandIntelInfo(o,0).dutyText.includes("巡逻 2") &&
              crewAssignments().filter(v=>v.includes("巡逻")).length===2,"duty labels");
            const coords=guards.map(g=>[g.x,g.y]);
            for(let i=0;i<45;i++) updateGarrison(.05);
            check(guards.every((g,i)=>Math.hypot(g.x-coords[i][0],g.y-coords[i][1])>10 && !g.post),"moving patrol");
            check(build(o,"fiberworks"),"new post");updateGarrison(.05);
            check(count()===1 && availableGarrisonWorkers(o).length===5,"new post takes guard");
            withdrawGarrison();updateGarrison(.05);
            check(!count(),"withdraw spare guard");
            // Leave a single sentry on an island without production or a docked ship.
            state.docked=null;o.buildings=[];o.garrison=1;updateGarrison(.05);
            const g=o.garrisonCrew[0];
            const far=o.buildSites.reduce((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)>Math.hypot(b.x-g.x,b.y-g.y)?a:b);
            check(g.patrol && Math.hypot(far.x-g.x,far.y-g.y)>100,"beyond local defense range");
            const enemy=()=>({x:far.x,y:far.y,tx:far.x,ty:far.y,hp:1,maxHp:beastGrowthStats().hp,
              wt:200,cool:0,atkT:50,raidSpeed:16});
            const beast=enemy();
            o.beasts=[beast];updateGarrison(.05);
            check(g.target===beast && g.st==="fight","hunt distant beast");
            const pirate={...enemy(),isRaider:true};
            o.beasts.push(pirate);updateGarrison(.05);
            check(g.target===pirate,"interrupt hunt for landing party");
            for(let i=0;i<1200 && (beast.hp>0||pirate.hp>0);i++){updateBeasts(.05);updateGarrison(.05)}
            check(beast.hp<=0 && pirate.hp<=0 && beast.respawnT>0,"patrol kills both off ship");
            for(let i=0;i<80;i++) updateGarrison(.05);
            check(garrisonDuty(g)==="巡逻","back on patrol");
            const camp={...enemy(),isCampPirate:true};
            o.beasts=[camp];updateGarrison(.05);
            check(g.target===camp || camp.hp<=0,"engage camp pirates");
            for(const island of islands){
              const start=island.campPos || fixedCampPoint(island);
              const sentry={x:start.x,y:start.y,patrolAngle:0};
              let walked=0;
              for(let i=0;i<1000;i++){
                const {x,y}=sentry;
                patrolIsland(island,sentry,.05);
                const distance=Math.hypot(x-sentry.x,y-sentry.y);
                check(distance<=1.301 && insideIsland(island,sentry.x,sentry.y),"patrol on land "+island.name);
                walked+=distance;
              }
              check(walked>500,"patrol keeps moving "+island.name);
            }
          });
        }
        if(test==="maintenance"){
          await dock();
          await run(()=>{
            const o=state.docked;
            o.beasts=[];o.boss=null;
            for(const k in o.res) o.res[k]=0;
            for(const k in state.res) state.res[k]=900;
            state.up.crew=15;
            check(build(o,"house") && build(o,"lumber"),"build repair targets");
            const [home,mill]=o.buildings;
            const step=()=>updateGarrison(.05);
            const until=(fn,why)=>{
              for(let i=0;i<1800 && !fn();i++) step();
              check(fn(),why);
            };
            const job=()=>garrisonSummary(o).job;
            damageBuilding(o,home,80);
            Object.assign(state.res,{wood:2,stone:2,fiber:1});
            o.stock.wood=3;
            o.garrison=2;step();updateDockPanel(true);
            check(!job() && $("dockPanel").textContent.includes("还缺纤维 1"),"report missing material");
            state.res.fiber++;
            until(()=>job()?.phase==="carry","fetch at camp");
            check(o.garrisonCrew.filter(g=>g.repair).length===1 && o.garrisonCrew[1].repair && atProductionPost(o.garrisonCrew[0]),"spare sentry repairs");
            check(state.res.wood===2 && o.stock.wood===3 && home.hp===80,"no early charges");
            until(()=>job()?.phase==="fix","transport materials");
            check(Math.hypot(o.garrisonCrew[1].x-home.pos.x,o.garrisonCrew[1].y-home.pos.y)<23,"onsite work");
            state.res.fiber=0;
            until(()=>!job(),"resources spent elsewhere");
            check(o.stock.wood+state.res.wood===5 && state.res.stone===2 && home.hp===80,"all or nothing");
            state.res.fiber=2;state.docked=null;
            until(()=>home.hp===home.maxHp,"retry after resupply while away");
            check(!state.res.wood&&!o.stock.wood&&!state.res.stone&&!state.res.fiber,"split stock / hull charge once");
            o.garrison=1;step();
            Object.assign(state.res,{wood:100,stone:100,fiber:100});
            damageBuilding(o,mill,1);
            until(()=>job()?.phase==="fix","production worker steps in");
            check(!availableGarrisonWorkers(o).length,"single worker leaves post");
            const raid={x:o.campPos.x,y:o.campPos.y,isRaider:true,hp:500};
            o.beasts=[raid];step();
            check(!job() && o.garrisonCrew[0].target===raid && state.res.wood===100,"raid cancels repair without loss");
            raid.hp=0;
            until(()=>mill.hp===mill.maxHp && atProductionPost(o.garrisonCrew[0]),"repair then resume work");
            check(state.res.wood===99 && state.res.stone===99,"one point damage");
            damageBuilding(o,home,160);
            until(()=>!!job(),"ruin job");
            check(repairBuilding(o,home),"manual repair while fetching");
            step();check(!job() && state.res.wood===90,"manual charge once");
            mill.level=2;ensureBuildingState(mill);
            damageBuilding(o,mill,500);
            damageBuilding(o,home,1);
            until(()=>job()?.phase==="carry","ruin first");
            check(job().building===mill,"lowest durability first");
            o.garrison=0;step();
            check(mill.ruined && !job() && state.res.wood===90,"cancel on withdrawal");
            o.garrison=2;
            until(()=>!mill.ruined && home.hp===home.maxHp,"queue repairs");
            check(mill.level===2 && mill.hp===240 && state.res.wood===44 && state.res.stone===72 &&
              state.res.fiber===95,"leveled ruin and light damage costs");
            const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
            check(saved.isl[islands.indexOf(o)].buildings[1].hp===240 && saved.res.wood===44,"repairs saved");
          });
        }
        if(test==="hull-repair"){
          await run(()=>{
            const max=maxHp();
            pirates.length=0;monster=null;
            boat.hp=max-31;boat.leak=false;
            updateBoat(1);
            check(boat.hp===max-31,"no free regeneration");
            state.res.wood=30;state.items.fixkit=1;boat.leak=true;
            toggleUpPanel();
            const button=()=>$("btnWoodRepair");
            check(button().textContent.includes("10 木材"),"wood price");
            button().click();
            check(boat.hp===max-11 && !boat.leak && state.res.wood===20 && state.items.fixkit===1,"wood instead of kit");
            check(button().textContent.includes("6 木材"),"prorated price");
            button().click(); useFixkit();
            check(boat.hp===max && state.res.wood===14 && state.items.fixkit===1 && button().disabled,"no waste when full");
            toggleUpPanel();
            const key=repeat=>dispatchEvent(new KeyboardEvent("keydown",{code:"Digit3",repeat}));
            boat.hp=max-25;key(false);key(true);
            check(boat.hp===max-5 && !state.items.fixkit && state.res.wood===14,"kit first, no repeats");
            state.res.wood=1;key(false);
            check(boat.hp===max-3 && !state.res.wood && !useFixkit(),"use remaining wood");
            setMobileMode(true);
            state.res.wood=10;updateMobileHud();
            check(!$("mFix").disabled && $("mFix").textContent.includes("2木"),"mobile wood shortcut");
            $("mFix").click();
            check(boat.hp===max && state.res.wood===8,"mobile repair");
            state.relics.charm=2;
            state.shipGear.push({id:"test-plate",slot:"plate",hp:15,def:1});state.shipEquip.plate="test-plate";
            boat.hp=3;boat.leak=true;
            for(const k in state.res) state.res[k]=500;
            buy("sail");check(boat.hp===3 && boat.leak,"sails do not heal");
            buy("hull");
            check(boat.hp===max+10+16+15 && boat.hp===maxHp() && !boat.leak,"upgrade restores actual maximum");
            const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
            check(saved.hp===maxHp() && !saved.leak,"persist hull");
            unequipShipGear("plate");check(boat.hp===maxHp(),"armor removal clamps hp");
            state.up.hull=MAX_UP.hull;boat.hp=maxHp()-2;renderUpPanel(true);
            button().click();check(boat.hp===maxHp(),"repair at maximum upgrade");
          });
        }
        if (test === "research") {
          await run(() => {
            state.up.crew=10;
            backfillMilestones();
            Object.keys(state.res).forEach(k=>state.res[k]=1000);
            check(researchBlockReason("carpentry"),"no lab");
            for(const type of ["house","house","laboratory"]) check(build(startingIsland,type),"build "+type);
            updateQuests();
            Object.assign(state.res,{wood:23,stone:110,fiber:42});
            updateLabGuide();toggleTechPanel();updateLabGuide();
            const btn=document.querySelector('[data-research="carpentry"]');
            check(state.labGuide.step===1 && labPower()===1 && housingCap()===10,"screenshot setup");
            check(btn,"carpentry card missing when lab unlocks at 10");
            check(btn.disabled && btn.title.includes("12") && $("labGuideText").textContent.includes("12"),
              "missing twelve wood in both places");
            btn.click();
            check(!state.tech.active && state.res.wood===23,"no charge on insufficient materials");
            gainRes("wood",12);renderTechPanel(false);updateLabGuide();
            check(document.querySelector('[data-research="carpentry"]:enabled.tutorialFocus'),"ready to research");
          });
          const research=p.locator('[data-research="carpentry"]');
          if(width===390) await research.tap(); else await research.click();
          await run(()=>{
            check(state.tech.active==="carpentry" && state.res.wood===0 && state.res.fiber===17,"start from actual button");
            check(!startResearch("carpentry"),"cannot requeue");
            updateResearch(5);save();
          });
          await p.reload();
          await run(()=>{
            check(state.tech.active==="carpentry" && state.tech.progress>=5,"keep research on reload");
            const lab=startingIsland.buildings.find(b=>b.type==="laboratory");
            lab.ruined=true;
            const paused=state.tech.progress;
            updateResearch(10);
            check(state.tech.progress===paused,"pause when laboratory is ruined");
            lab.ruined=false;updateResearch(20);updateLabGuide();
            check(hasTech("carpentry") && state.labGuide.step===2 && !state.tech.active,"unlock upgrade lesson");
            toggleTechPanel();
            for(const [id,t] of Object.entries(TECHS)){
              if(id==="carpentry") continue;
              state.up.crew=t.pop-1;
              check(researchBlockReason(id).includes("人口"),"locked "+id);
              state.up.crew=t.pop;
              Object.keys(state.res).forEach(k=>state.res[k]=1000);
              renderTechPanel(true);
              const btn=document.querySelector('[data-research="'+id+'"]');
              check(btn && !btn.disabled,"button "+id);
              btn.click();
              check(state.tech.active===id,"start "+id);
              updateResearch(t.time);
              check(hasTech(id) && !state.tech.active,"finish "+id);
            }
          });
        }
        if (test === "farm") {
          await dock();
          await run(() => {
            const o = state.docked;
            check(
              o === startingIsland &&
                RESOURCE_SLOT_TYPES.every(
                  (k) => slotTypeCounts(o).free[k] === 1,
                ),
              "starter",
            );
            check(
              islands.every((i) =>
                i.buildSites.every((s) => insideIsland(i, s.x, s.y)),
              ),
              "land",
            );
            state.up.crew = 20;
            for (const k in state.res) state.res[k] = 900;
            const s = o.buildSites[0];
            cam.x = s.x - 240;
            cam.y = s.y - 135;
            check(buildSiteHitAt(240, 110).s === s, "dot");
            check(handleBuildSiteClick(o, s), "build");
            const w = state.res.wood;
            check(!build(o, s.type) && w === state.res.wood, "limit");
            save();
            render(1);
            updateDockPanel(true);
          });
          await shot("sites");
          await p.reload();
          await run(() => {
            check(slotTypeCounts(startingIsland).free.lumber === 0, "load");
          });
        }
        if (test === "bgm") {
          await dock();
          await run(() => {
            const o = state.docked,
              g = crew[1],
              b = { hp: 4, aggro: true };
            o.beasts = [b];
            Object.assign(g, { st: "fight", target: b });
            check(
              !isBgmCombat() && !combatProximity() && !combatThreat(),
              "beast",
            );
            b.isRaider = true;
            check(
              isBgmCombat() && combatProximity() && combatThreat(),
              "pirate",
            );
            b.isRaider = false;
            b.isCampPirate = true;
            check(isBgmCombat(), "camp");
            g.st = "wait";
            b.aggro = false;
            check(!isBgmCombat(), "idle");
            o.garrisonCrew = [
              { hp: 10, st: "fight", target: { hp: 5, isRaider: true } },
            ];
            check(isBgmCombat(), "garrison");
            o.garrisonCrew = [];
          });
        }
        if (test === "cannon12") {
          await run(() => {
            buy("cannon");
            check(!state.up.cannon, "cost");
            for (const k in state.res) state.res[k] = 50000;
            buy("cannon");
            buy("cannon");
            toggleUpPanel();
            $("upPanel")
              .querySelector("[data-upitem=cannon]")
              .scrollIntoView({ block: "center" });
          });
          await shot("cannon-lock");
          await run(() => {
            let cargo;
            for (let i = 1; i <= 12; i++) {
              state.up.cannon = i - 1;
              const t = CANNON_TECH[Math.floor((i - 1) / 2)];
              if (t) {
                delete state.tech.researched[t];
                buy("cannon");
                check(state.up.cannon === i - 1, "gate " + i);
                renderUpPanel(true);
                check($("upPanel").innerText.includes(TECHS[t].name), "reason");
                state.tech.researched[t] = true;
              }
              const w = state.res.wood;
              buy("cannon");
              check(
                state.up.cannon === i &&
                  cannonDmg() === Math.ceil(i / 2) &&
                  cannonCd() ===
                    [
                      0, 1.6, 1, 0.7, 0.55, 0.45, 0.42, 0.4, 0.38, 0.36, 0.34,
                      0.32, 0.3,
                    ][i],
                "curve " + i,
              );
              check(
                w - state.res.wood ===
                  [
                    0, 20, 40, 75, 120, 190, 280, 400, 560, 760, 1020, 1360,
                    1800,
                  ][i],
                "cost",
              );
              if (i === 5) cargo = [shipCannonDmg(), shipMaxHp()];
              if (i > 5)
                check(
                  cargo[0] === shipCannonDmg() && cargo[1] === shipMaxHp(),
                  "cargo",
                );
            }
            buy("cannon");
            check(state.up.cannon === 12, "max");
            toggleUpPanel();
            state.items = { medkit: 1, keg: 1, fixkit: 1 };
            toggleGearPanel();
          });
          await shot("gear-items");
          for (const k of ["medkit", "keg", "fixkit"]) {
            const b = p.locator("[data-discard=" + k + "]");
            await b.click({ timeout: 2500 });
            if (!(await b.isDisabled())) throw Error("discard " + k);
          }
          await p.reload();
          await run(() => {
            check(
              !itemCount() && state.up.cannon === 12 && addItem("keg"),
              "reload",
            );
            state.up.cannon = 5;
            state.tech.researched = {};
            save();
          });
          await p.reload();
          await run(() => {
            buy("cannon");
            check(state.up.cannon === 5, "legacy");
          });
        }
        if (test === "tutorial-gather") {
          await dock();
          await run(() => {
            nearIsl = state.docked;
            updateTutorial(0.01);
            check(
              tutorial.step === 2 && $("tutorialStep").textContent === "3/7" &&
                document.querySelector("[data-b=house].tutorialFocus:enabled"),
              "build a house with initial inventory",
            );
            const stone = state.res.stone;
            state.res.stone = 25;
            buy("cannon");
            check(!state.up.cannon, "premature");
            state.res.stone = stone;
          });
          await p.waitForTimeout(60);
          await run(() => {
            if (mobileMode) {
              const t = $("tutorialPanel").getBoundingClientRect(),
                d = $("dockPanel").getBoundingClientRect();
              check(
                t.bottom <= d.top || t.right <= d.left,
                "mobile tutorial overlap",
              );
            }
          });
          await shot("gather-house");
          await p.locator("[data-b=house]").click();
          await run(() => {
            updateTutorial(0.01);
            check(
              tutorial.step === 3 &&
                housingCap() === 6 && state.res.wood === 2 && state.res.stone === 4 &&
                document.querySelector(".row.pick[data-k=wood].tutorialFocus"),
              "house first, wood second",
            );
            gainRes("wood", 3);
            updateTutorial(0.01);
            check($("tutorialProgress").textContent.includes("0/3"), "ignore rewards");
            pay({ wood: 3 });
            // Run the real gathering and delivery loop without waiting for wall time.
            window.gatherUntil = (ready) => {
              for (let i = 0; i < 6000 && !ready(); i++) {
                updateCrew(0.05);
                updateTutorial(0.05);
                updatePopulation(0.05);
                checkGoal();
              }
              check(ready(), "crew did not deliver: " + JSON.stringify(state.res));
            };
          });
          await shot("gather-wood");
          await p.locator(".row.pick[data-k=wood]").click();
          await run(() => {
            gatherUntil(() => tutorial.step === 4);
            check(tutorial.gathered.wood === 3 && tutorial.gathered.stone === 0 &&
              document.querySelector(".row.pick[data-k=stone].tutorialFocus"), "stone");
          });
          await shot("gather-stone");
          await p.locator(".row.pick[data-k=stone]").click();
          await run(() => {
            gatherUntil(() => tutorial.step === 5);
            check(tutorial.gathered.stone === 3 && $("tutorialText").textContent.includes("目标"), "goal lesson");
          });
          if (width === 390) {
            await p.locator("#dockClose").tap();
            await p.locator("#mMenuBtn").tap();
            await p.locator('[data-mmenu="up"]').tap();
          } else await p.keyboard.press("u");
          await p.waitForSelector('#upPanel [data-g=cannon].tutorialFocus');
          await shot("cannon-target");
          await p.locator("#upPanel [data-g=cannon]").click();
          await run(() => {
            check(goal === "cannon" && !state.up.cannon &&
              document.querySelector("#upPanel .goalHint").textContent.includes("自动采集"), "auto gather hint");
            check(document.querySelectorAll(".pick.goalRow").length === 2, "wood and stone selected");
            gatherUntil(() => !goal);
            check(canAfford(upCost("cannon")) && !state.up.cannon, "gather without spending");
            updateTutorial(0.01);
            check(document.querySelector("#upPanel [data-k=cannon].tutorialFocus:enabled"), "install focus");
          });
          await shot("cannon-ready");
          const install = p.locator("#upPanel [data-k=cannon]");
          await install.click({ trial: true });
          // Measure in a single tick so a concurrent crew delivery can't mask the cost.
          await install.evaluate((button) => {
            const { wood, stone } = state.res;
            button.click();
            check(wood - state.res.wood === 20 && stone - state.res.stone === 25, "wrong cannon cost");
          });
          await run(() => {
            updateTutorial(0.01);
            check(tutorial.step === 6 && !upOpen && state.up.cannon === 1, "installed");
            undock();
            updateTutorial(0.01);
            check(
              hitTutorialBuoy(tutorialBuoy.x, tutorialBuoy.y) &&
                captainNameModalOpen,
              "finish",
            );
            suppressSave = true;
            let d = JSON.parse(localStorage.getItem(SAVE_KEY));
            d.tutorial = { version: 2, step: 3, done: false };
            d.up.cannon = 0;
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
          });
          await p.reload();
          await run(() => {
            check(tutorial.step === 5, "v2");
            const d = JSON.parse(localStorage.getItem(SAVE_KEY));
            d.tutorial = { version: 3, step: 3 };
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
            load();
            updateTutorial(0);
            check(tutorial.step === 4, "v3 keep completed wood after building");
            deliverGathered({carry:{k:"stone",n:2}});
            save();
          });
          await p.reload();
          await run(() => {
            check(tutorial.step === 4 && tutorial.gathered.stone === 2, "restore partial collection");
            boardRallyCrew({carry:{k:"stone",n:1},hp:1});
            updateTutorial(0);
            check(tutorial.step === 5, "last load delivered on rally");
            finishTutorial(true);
            check(tutorial.skipped, "skip");
          });
        }
        if (test === "gather-goals") {
          await dock();
          await run(() => {
            const o = state.docked;
            build(o, "house");
            updatePopulation(30);
            check(crewCount() === 3, "new resident");
            const house = () => document.querySelector('.goalBtn[data-g="build:house"]');
            house().click();
            check(goal === "build:house" && house().getAttribute("aria-pressed") === "true", "house goal");
            check(document.querySelectorAll(".pick.goalRow").length === 3, "three house materials");
            check(crew[1].pick !== crew[2].pick, "split work");
            const wood = o.res.wood;
            o.res.wood = 0;
            check(pickRes(o) === "stone", "skip unavailable wood");
            prio.stone = "ban";
            check(pickRes(o) === "fiber", "respect ban");
            o.res.wood = wood;
            house().click();
            check(!goal && prio.stone === "ban", "cancel retains manual settings");
            prio.stone = "normal";
            updateDockPanel(true);
            check(document.querySelector('[data-up="0"]').disabled, "research required");
            document.querySelector('.goalBtn[data-g="upgrade:house:1"]').click();
            check(goalInfo(goal).cost.wood === 36, "use upgrade price");
          });
          await p.reload();
          await dock();
          await run(() => {
            check(goal === "upgrade:house:1", "restore building goal");
            Object.assign(state.res, {wood:36,stone:12,fiber:16});
            checkGoal();
            check(!goal && state.docked.buildings[0].level === 1, "wait for manual upgrade");
            check(document.querySelector('[data-up="0"]').disabled, "materials cannot bypass research");
            state.tech.researched.carpentry = true;
            updateDockPanel(true);
            document.querySelector('[data-up="0"]').click();
            check(state.docked.buildings[0].level === 2 && !state.res.wood, "pay exactly once");
            toggleGoal("build:house");
            toggleGoal("cannon");
            check(goal === "cannon" && document.querySelectorAll(".pick.goalRow").length === 2, "switch goal");
            document.querySelector(".goalSummary button").click();
            check(!goal, "cancel from island summary");
          });
        }
        if (test === "startres") {
          await run(() => {
            check(Object.values(state.res).join() === "20,10,10,50,50", "new");
            state.res.food = 7;
            state.res.water = 9;
            save();
          });
          await p.reload();
          await run(() => {
            check(state.res.food === 7 && state.res.water === 9, "existing");
            suppressSave = true;
            localStorage.removeItem(SAVE_KEY);
            localStorage.removeItem(MAP_SEED_KEY);
          });
          await p.reload();
          await run(() =>
            check(state.res.food === 50 && state.res.water === 50, "restart"),
          );
        }
        if (test === "buildingsort") {
          await dock();
          await run(() => {
            const o = state.docked;
            state.tech.researched.carpentry = true;
            for (const k of Object.keys(state.res)) state.res[k] = 5000;
            o.buildings = [
              ["ranch", 1],
              ["house", 1],
              ["clinic", 1],
              ["house", 3],
              ["house", 2],
              ["house", 1],
            ].map(([type, level], i) =>
              ensureBuildingState({
                type,
                level,
                pos: { x: o.x - i, y: o.y },
                ruined: i === 4,
              }),
            );
            updateDockPanel(true);
            const q = (s) => Array.from($("dockPanel").querySelectorAll(s));
            check(
              q("[data-group]")
                .map((x) => x.dataset.group)
                .join() === "house,ranch,clinic",
              "groups",
            );
            check(
              q("[data-dem],[data-repair]")
                .map((b) => b.dataset.dem ?? b.dataset.repair)
                .join() === "3,4,5,1,0,2",
              "sort",
            );
            q("[data-group]")[0].scrollIntoView();
          });
          await shot("building-groups");
          await run(() => {
            const bs = state.docked.buildings,
              click = (s) => $("dockPanel").querySelector(s).click();
            click('[data-repair="4"]');
            check(!bs[4].ruined, "repair");
            click('[data-up="5"]');
            check(bs[5].level === 2 && bs[1].level === 1, "upgrade");
            crew[1].hp = 1;
            click('[data-heal="2"]');
            check(crew[1].hp > 1, "heal");
            window.confirm = () => true;
            click('[data-dem="0"]');
            check(bs.length === 5 && bs[0].type === "house", "demolish");
          });
        }
        if (test === "cave") {
          await run(() => {
            const o = islands.find((i) => i.cave);
            nearIsl = o;
            boat.x = o.x + o.R + 30;
            boat.y = o.y;
            toggleDock();
            const c = crew[1];
            o.beasts = [];
            exploreCave();
            exploreCave();
            check(
              c.st === "explore" &&
                crew.filter((a) => a.st === "explore").length === 1,
              "explorer",
            );
            const loot = () =>
              JSON.stringify([
                state.res,
                state.gear,
                state.shipGear,
                state.relics,
                state.items,
              ]);
            const before = loot();
            const random = Math.random;
            Math.random = () => 0.85;
            finishExplore(c, o);
            Math.random = random;
            check(
              c.hp === 4 &&
                !o.caveExplored &&
                o.caveCd === 120 &&
                before === loot() &&
                $("btnCave").disabled,
              "fail",
            );
            $("btnCave").scrollIntoView({ block: "center" });
          });
          await shot("cave-retry");
          await run(() => {
            const o = state.docked,
              c = crew[1];
            state.docked = null;
            updateCaveCooldowns(119);
            check(o.caveCd > 0 && o.caveCd <= 1, "off");
            updateCaveCooldowns(1);
            state.docked = o;
            c.hp = 22;
            exploreCave();
            check(c.st === "explore", "retry");
            const random = Math.random;
            let first = true;
            Math.random = () => (first ? ((first = false), 0.849) : 0.65);
            finishExplore(c, o);
            Math.random = random;
            check(
              o.caveExplored &&
                !o.caveCd &&
                $("btnCave").disabled &&
                $("btnCave").textContent === "已探索" &&
                itemCount() === 1,
              "success",
            );
            exploreCave();
            check(c.st !== "explore", "once");
            $("btnCave").scrollIntoView({ block: "center" });
          });
          await shot("cave-done");
          await p.reload();
          await run(() => {
            const o = islands.find((i) => i.cave);
            check(o.caveExplored, "reload");
            state.tech.researched.telescope = true;
            toggleIntelPanel();
            check($("intelPanel").innerText.includes("已探索"), "intel");
          });
        }
        if (test === "journal") {
          await run(() => {
            state.up.crew = 10;
            const w = state.res.wood;
            updateQuests();
            updateLabGuide();
            check(
              state.questsDone === 1 &&
                state.res.wood === w + 15 &&
                state.labGuide.unlocked,
              "population",
            );
            toggleLore();
          });
          await shot("quest-chain");
          await run(() => {
            for (const k in state.res) state.res[k] = 500;
            const o = islands[0];
            build(o, "laboratory");
            updateQuests();
            check(state.questsDone === 2, "lab");
            state.up.crew = 20;
            state.trophies.leviathan = true;
            updateQuests();
            check(state.questsDone === 3, "order");
            for (const id of ["serpent", "kraken", "crab"]) {
              state.trophies[id] = true;
              updateQuests();
            }
            check(state.questsDone === 7, "keys");
            beastDeath(o, { isRaider: true, x: o.x, y: o.y });
            updateQuests();
            check(state.questsDone === 7, "raider");
            const camp = islands.find((i) => i.pirateBase);
            beastDeath(camp, camp.beasts[0]);
            updateQuests();
            check(state.questsDone === 8, "guard");
            const lair = islands.find((i) => i.boss);
            beastDeath(lair, lair.boss);
            updateQuests();
            check(
              state.questsDone === 9 &&
                state.journal.entries.filter((e) => e.type === "quest")
                  .length === 9,
              "boss",
            );
            const w = state.res.wood;
            updateQuests();
            check(state.res.wood === w, "double");
            save();
          });
          await shot("quest-done");
          await p.reload();
          await run(() => {
            updateQuests();
            check(
              state.questsDone === 9 &&
                state.journal.entries.filter((e) => e.type === "quest")
                  .length === 9,
              "restore",
            );
            const d = JSON.parse(localStorage.getItem(SAVE_KEY));
            d.ev.piratePeaceUntil = 19;
            delete d.questsDone;
            delete d.stats.guardKills;
            delete d.stats.islandBossKills;
            d.journal.entries = [];
            d.finalWon = true;
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
            suppressSave = true;
          });
          await p.reload();
          await run(() => {
            updateQuests();
            check(
              state.questsDone === 9 &&
                ev.piratePeaceUntil === 19 &&
                state.finalWon,
              "legacy",
            );
          });
        }
        if (test === "roster") {
          await run(() => {
            state.up.crew = 12;
            islands[0].garrison = 2;
            ships.push({ crew: 1, name: "星河", a: islands[1], b: islands[2] });
            syncGarrisonRoster();
            state.tech.researched.tactics = true;
            addGear(makeGear("sword", 4));
            toggleGearPanel();
            check(
              $("crewRoster").children.length === 12 &&
                document.querySelector("[data-eqsel]").options.length === 12,
              "full",
            );
            check(
              $("crewRoster").innerText.includes("驻守") &&
                $("crewRoster").innerText.includes("货船"),
              "assigned",
            );
            const sel = document.querySelector("[data-eqsel]");
            sel.value = "8";
            document.querySelector("[data-equip]").click();
            check(
              crewWeapon({ idx: 8 }) && availableFighters()[0].idx === 8,
              "rank",
            );
            const a = makeGear("armor", 4);
            addGear(a);
            equipGear(a, 9);
            check(crewArmor(islands[0].garrisonCrew[0]) === a, "garrison");
            $("crewRoster").children[8].scrollIntoView({ block: "center" });
            check(
              $("gearPanel").scrollWidth <= $("gearPanel").clientWidth + 1,
              "overflow",
            );
          });
          await shot("crew-all");
          await run(() => {
            toggleGearPanel();
            ships.length = 0;
            startBoarding({ hp: 20, kind: { id: "sloop" } });
            check(
              boarding.ours.length === 5 &&
                boarding.ours.some((f) => f.c.idx === 8),
              "top",
            );
            boarding = null;
            save();
          });
          await p.reload();
          await run(() => {
            check(crewWeapon({ idx: 8 }), "equipment saved");
          });
        }
        if (test === "orders") {
          await run(() => {
            state.up.crew = 6;
            viewScale = 1.8;
            spawnPirate();
            startBoarding(pirates.at(-1));
            boarding.intro = 0;
            drawBoarding(0);
          });
          await pointAtEnemy(1);
          await pointAtEnemy(2);
          await pointAtEnemy(0);
          await run(() => {
            const b = boarding;
            check(
              b.orders.length === 3 &&
                b.ours.every((f) => f.target === b.enemies[1]),
              "priority",
            );
            drawBoarding(0);
          });
          await shot("orders");
          await pointAtEnemy(2);
          await run(() => {
            const b = boarding;
            check(b.orders.length === 2, "cancel");
            b.enemies[1].hp = 0;
            updateBoarding(0.01);
            check(
              b.orders.length === 1 &&
                b.ours.every((f) => f.target === b.enemies[0]),
              "next",
            );
            drawBoarding(0);
          });
          await p.locator("#clearOrders").click({ timeout: 2500 });
          await run(() => {
            check(!boarding.orders.length, "clear");
            updateBoarding(0.01);
            check(
              boarding.ours.every((f) => f.target?.hp > 0),
              "auto",
            );
            endBoarding(true);
            drawBoarding(0);
            check($("battleView").hidden, "close");
          });
        }
        if (test === "guardian-legacy") {
          // Seed 75 has only one eligible island without an exploration cave.
          const index = await run(() => {
            const o = islands.find((i) => i.guardian?.id === "crab");
            check(mapSeed === 75 && o.cave, "ordinary cave retained");
            state.up.crew = 15;
            state.questsDone = 5;
            state.tech.researched.arkAnalysis = true;
            state.trophies = { serpent: true, kraken: true, leviathan: true, crab: false };
            o.caveExplored = true;
            o.buildings.push({ type: "house", level: 1, pos: o.guardianGate });
            save();
            return islands.indexOf(o);
          });
          await p.reload();
          await p.evaluate((index) => {
            const o = islands[index];
            const g = o.guardianGate;
            check(
              o.guardian.id === "crab" && o.caveExplored && o.buildings.length === 1 &&
                [o.cavePos, o.buildings[0].pos].every((p) => Math.hypot(g.x-p.x, g.y-p.y) >= 30),
              "old island and distinct entrances",
            );
            check(
              trophyCount() === 3 && !islands.some((i) => i.boss?.isFinal) &&
                state.questsDone === 5 && !spawnRoamingBoss(true) && !EVENTS.monsterTracks.avail(),
              "missing cave key cannot be obtained at sea or counted toward final",
            );
            nearIsl = islands.find((i) => i.guardian?.id === "serpent");
            toggleDock();
            check($("btnGuardian").disabled, "old sea victory seals cave");
            chooseGuardianParty(state.docked);
            check(!$("partyDialog").open && !crates.length, "no replay or backpay");
            undock();
            startingIsland.garrison = 2;
            ships.push({ a: startingIsland, crew: 1, name: "星河", hp: 60 });
            state.equip[11] = { weapon: makeGear("musket", 4) };
            nearIsl = o;
            toggleDock();
            check($("btnCave").disabled && !$("btnGuardian").disabled, "independent progress");
            crew[1].st = "injured";
            crew[2].st = "down";
            crew[3].st = "explore";
            crew[4].hidden = true;
            $("btnGuardian").click();
            const eligible = Array.from($("partyList").querySelectorAll("input"), (i) => +i.value);
            check(eligible.join() === "11,0,5,6,7,8,9,10", "rank available crew only");
            $("partyCancel").click();
            check(!boarding && !$("partyDialog").open, "cancel");
            $("btnGuardian").click();
            $("partyFight").click();
            endBoarding(true);
            ships.length = 0;
            check(
              o.caveExplored && $("btnCave").disabled && $("btnGuardian").disabled &&
                trophyCount() === 4 && state.questsDone === 7 &&
                islands.some((i) => i.boss?.isFinal) && crates.length === 2,
              "last cave key completes old voyage",
            );
          }, index);
        }
        if (test === "guardians" || test === "preview") {
          if (test === "preview" && !(await run(() => BOSS_PREVIEW)))
            await p.goto(file + "?bossPreview=1");
          await p.evaluate((preview) => {
            check(
              BOSS_PREVIEW === preview &&
                SAVE_KEY === (preview ? "island-boss-preview" : "island-boat-save-v5") &&
                MAP_SEED_KEY === (preview ? "island-boss-preview-map" : "island-boat-map-seed-v1"),
              "save and seed isolation",
            );
            check(bossLairs.map((l) => l.type.id).join() === "kraken,leviathan", "sea roster");
            check(!spawnSeaBoss("crab") && !spawnSeaBoss("serpent"), "no sea");
            for (const t of MONSTER_TYPES.filter((t) => t.caveTarget)) spawnMonster(boat, t);
            check(!monster, "no forced cave guardian at sea");
            const gates = islands.filter((i) => i.guardian);
            check(
              gates.length === 2 && gates.every((o) =>
                !o.cave && !o.boss && !o.pirateBase && o !== startingIsland &&
                insideIsland(o, o.guardianGate.x, o.guardianGate.y) &&
                voyageQuests[o.guardian.id === "crab" ? 5 : 3].hint.includes(o.name)),
              "gates",
            );
            closePrologue();
            tutorial.active = false;
            tutorial.done = true;
            updateTutorialUI();
            state.up.crew = 8;
          }, test === "preview");
          const click = (sel) => width === 390 ? p.locator(sel).tap() : p.locator(sel).click();
          for (const id of ["crab", "serpent"]) {
            const { x, y } = await p.evaluate((id) => {
              const o = islands.find((i) => i.guardian?.id === id);
              const r = mini.getBoundingClientRect();
              return { x: r.x + r.width * o.x / WORLD_W, y: r.y + r.height * o.y / WORLD_H };
            }, id);
            if (width === 390) await p.touchscreen.tap(x, y);
            else await p.mouse.click(x, y);
            await p.evaluate((id) => {
              check(islands[autoNav?.islIdx]?.guardian?.id === id, "navigate to " + id);
              cancelAutoNav(true);
            }, id);
          }
          await run(() => {
            const o = islands.find((i) => i.guardian?.id === "serpent");
            o.beasts = [];
            const shore = islandShorePoint(o, o.x + o.R + 30, o.y, 18);
            boat.x = shore.x;
            boat.y = shore.y;
            boat.vx = boat.vy = 0;
            findNear();
            check(nearIsl === o, "guardian shore");
            updateMobileHud();
          });
          if (width === 390) await click("#mDock");
          else await p.keyboard.press("e");
          await click("#btnGuardian");
          await run(() => {
            check($("partyDialog").open, "select");
            window.pauseTime = state.stats.time;
            const boxes = $("partyList").querySelectorAll("input");
            check(boxes.length === 8 && boxes[5].disabled, "limit");
            boxes[2].click();
            boxes[6].click();
            check(boxes[6].checked, "swap");
          });
          await p.waitForTimeout(100);
          await run(() => {
            check(pauseTime === state.stats.time, "selection pauses world");
            const r = $("partyDialog").getBoundingClientRect();
            check(
              r.top > 0 &&
                r.bottom <= innerHeight &&
                Math.abs(r.x + r.width / 2 - innerWidth / 2) < 2,
              "dialog fit",
            );
          });
          await shot("cave-party");
          await click("#partyFight");
          await run(() => {
            check(
              boarding.ours.length === 5 && boarding.ours[2].c.idx === 3 &&
                boarding.enemies.length === 3 && $("wrap").inert,
              "five",
            );
            boarding.intro = 0;
          });
          await pointAtEnemy(1);
          await p.keyboard.press("e");
          await run(() => {
            check(pauseTime === state.stats.time && !rally.active, "battle pauses world");
            updateBoarding(0.05);
            check(
              boarding.ours.every((x) => x.target.guardian),
              "focus",
            );
            drawBoarding(0);
          });
          await shot("cave-guard");
          await run(() => {
            const o = state.docked;
            const drive = () => {
              for (let i = 0; i < 1100 && boarding; i++) updateBoarding(0.05);
              check(!boarding, "finish");
            };
            const assets = () => JSON.stringify([
              state.res, state.equip, state.items, state.stats.crewLost, crewCount(),
              crew.map((c) => c.hp), boat.hp, boat.leak, state.trophies, crates.length,
            ]);
            const before = assets();
            boarding.ours.forEach((f) => (f.hp = 0));
            drive();
            check(
              assets() === before && crewSlowT === 10 && !o.caveCd &&
                !o.caveExplored && !$("btnGuardian").disabled && !$("wrap").inert &&
                state.docked === o && $("dockPanel").style.display === "block",
              "defeat costs only a temporary slowdown",
            );
            for (let i = 0; i < 5; i++)
              state.equip[i] = {
                weapon: makeGear("musket", 4),
                armor: makeGear("armor", 4),
              };
            state.up.tools = 12;
            $("btnGuardian").click();
            $("partyFight").click();
            drive();
            check(
              state.trophies.serpent && $("btnGuardian").disabled &&
                crates.length === 2 && crates.every((c) => c.tier === 2) &&
                state.journal.entries.some((e) => e.key === "trophy-serpent" && e.text.includes("海蛇毒牙")),
              "serpent win",
            );
            chooseGuardianParty(o);
            grantGuardianTrophy({ type: o.guardian }, boat.x, boat.y);
            check(!$("partyDialog").open && crates.length === 2, "seal");
            undock();
            const crab = islands.find((i) => i.guardian?.id === "crab");
            nearIsl = crab;
            boat.x = crab.x + crab.R + 30;
            boat.y = crab.y;
            toggleDock();
            $("btnGuardian").click();
            const boxes = $("partyList").querySelectorAll("input");
            for (let i = 0; i < 5; i++) boxes[i].click();
            check($("partyFight").disabled, "empty team");
            // Equipment rolls change the power ranking, so choose by crew ID.
            Array.from(boxes).find((box) => box.value !== "0").click();
            $("partyFight").click();
            check(boarding.ours.length === 1 && boarding.ours[0].c.idx !== 0, "solo without captain");
            const preTimeout = assets();
            crewSlowT = 0;
            boarding.intro = 0;
            boarding.t = 44.99;
            boarding.enemies.forEach((e) => (e.hp = 1));
            drive();
            check(assets() === preTimeout && crewSlowT === 10, "timeout even when ahead");
            $("btnGuardian").click();
            $("partyFight").click();
            drive();
            check(trophyCount() === 2 && crates.length === 4, "crab");
            for (const l of bossLairs) {
              check(spawnSeaBoss(l.type.id), "challenge at sea");
              killMonster();
              check(!spawnSeaBoss(l.type.id), "sea lair sealed");
            }
            check(trophyCount() === 4 && !islands.some((i) => i.boss?.isFinal), "need research");
            state.tech.active = "arkAnalysis";
            startingIsland.buildings.push(ensureBuildingState({ type: "laboratory", level: 1, pos: fixedCampPoint(startingIsland) }));
            updateResearch(TECHS.arkAnalysis.time);
            check(
              trophyCount() === 4 && islands.some((i) => i.boss?.isFinal),
              "final",
            );
            save();
          });
          await p.reload();
          await run(() =>
            check(
              trophyCount() === 4 && islands.some((i) => i.boss?.isFinal) &&
                state.journal.entries.filter((e) => e.type === "trophy").length === 4,
              "persist",
            ),
          );
        }
        await p.waitForTimeout(120);
        if (errors.length) throw Error(errors.join("\n"));
        console.log(test, width, "OK");
        await p.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
