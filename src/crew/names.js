function nameRandom(){return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296}
const sailorNames=`约翰 强尼 本 杰克 汤姆 亨利 乔治 威廉 查理 亚瑟
奥利弗 哈利 诺亚 伊森 利亚姆 卢卡斯 詹姆斯 马克 保罗 彼得
安德鲁 山姆 罗伯特 艾伦 丹尼尔 安东尼 迈克 大卫 罗伊 莱昂
杰森 戴维斯 泰勒 贝克 雷恩 雷克斯 埃里克 菲利普 索尔 马丁
尼克 奥斯卡 维克多 埃文 西蒙 布鲁诺 罗宾 路易 弗兰克 鲁本
艾米 莉莉 安娜 艾玛 露西 苏珊 琳达 贝拉 莉亚 罗莎
凯特 艾薇 梅格 玛丽 莎拉 米娅 佐伊 夏洛特 海伦 黛西
凯文 卡尔 布莱恩 艾迪 加文 阿尔文 雨果 科林 里奥 亚当
克里斯 吉姆 比利 洛克 帕克 迪伦 乔伊 奥托 费恩 康纳
梅森 卢克 杰夫 布鲁斯 格雷 艾克 安迪 兰斯 温迪 伊娃`.split(/\s+/);
let mainProfiles=[null], fallenNames=new Set();

function crewProfiles(){
  return mainProfiles.concat(...islands.filter(o=>o.garrison).map(o=>o.profiles||[]));
}
function chooseSailorName(look,used,roll=nameRandom()){
  const dead=[...fallenNames].filter(n=>!used.has(n));
  const pick=list=>list[Math.floor(nameRandom()*list.length)];
  if(dead.length&&roll<.25)return pick(dead);
  if(roll>=.25&&roll<.30&&!used.has('王泽涛'))return '王泽涛';
  if(look.hair===3&&roll>=.30&&roll<.80&&!used.has('迪奥·不懒惰'))return '迪奥·不懒惰';
  const free=sailorNames.filter(n=>!used.has(n));
  const fresh=free.filter(n=>!fallenNames.has(n));
  return pick(fresh.length?fresh:free);
}
function ensureProfiles(){
  mainProfiles.length=Math.max(1,activeCrew());
  const lists=[mainProfiles];
  for(const o of islands)if(o.garrison){
    o.profiles??=[];
    o.profiles.length=o.garrison;
    lists.push(o.profiles);
  }
  const used=new Set([state.captainName]);
  for(const list of lists)for(const p of list)if(p){
    if(used.has(p.name))p.name='';
    if(p.name)used.add(p.name);
  }
  for(const list of lists)for(let i=list===mainProfiles?1:0;i<list.length;i++){
    const p=list[i]??={seed:nameRandom()};
    p.look??=createSailorLook(p.seed);
    if(!p.name){
      p.name=chooseSailorName(p.look,used);
      used.add(p.name);
    }
  }
}
function bindProfile(c,p){
  c.profile=p;
  c.look=p.look;
  Object.defineProperty(c,'name',{get:()=>p.name,configurable:true});
}
function loseProfile(i,o){
  if(!o&&i<=0)return;
  const [p]=(o?o.profiles:mainProfiles)?.splice(i,1)||[];
  if(p?.name)fallenNames.add(p.name);
}
function saveProfiles(){
  ensureProfiles();
  const pack=list=>list.map(p=>p&&{name:p.name,seed:p.seed});
  return {main:pack(mainProfiles),guards:islands.map(o=>o.garrison?pack(o.profiles):null),dead:[...fallenNames]};
}
function loadProfiles(data){
  const read=list=>Array.isArray(list)?list.map(p=>Number.isFinite(p?.seed)?{name:sanitizeCaptainName(p.name),seed:p.seed}:null):[];
  mainProfiles=read(data?.main);
  mainProfiles[0]=null;
  islands.forEach((o,i)=>o.profiles=read(data?.guards?.[i]));
  fallenNames=new Set(Array.isArray(data?.dead)?data.dead.map(sanitizeCaptainName).filter(Boolean):[]);
  ensureProfiles();
}
