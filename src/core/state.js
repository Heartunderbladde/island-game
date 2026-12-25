// ================= 状态 =================
const JOURNAL_LIMIT = 400;
const boat = {x: WORLD_W/2, y: WORLD_H/2, vx: 0, vy: 0, angle: 0, hp: 40, leak: false};
const state = {
  res: {wood: 20, stone: 10, fiber: 10, food: 50, water: 50}, // 新航程补给
  items: {medkit: 0, keg: 0, fixkit: 0},
  gear: [], // 装备库 {id,type:'sword'|'musket'|'armor',rarity:0..4,name,atk,hp,def,cd,range}
  // 船员被装备武器后即成为战斗型船员；按 G 打开装备库配装
  equip: {}, // 船员配装 {船员序号:{weapon:装备id, armor:装备id}}
  shipGear: [], // 船用装备库（船载火炮/加强钢板/特制帆）
  shipEquip: {}, // 船体槽位 {shipcannon: id, plate: id, sails: id}
  relics: {},
  trophies: {},
  up:  {hull: 1, sail: 1, crew: 2, tools: 1, cannon: 0},
  housing: {legacy: 0, growthT: 0},
  tech: {researched: {}, active: null, progress: 0},
  labGuide: {unlocked: false, active: false, done: false, skipped: false, step: 0, houseUpgraded: false},
  roles: {},
  battleWounds: {}, // 随船编号 → 剩余恢复秒数，航行中也计时
  questsDone: 0,
  journal: {entries: [], seq: 1},
  captainName: '',
  captainNamePrompted: false,
  docked: null,
  won: false,
  finalWon: false,
  torchMode: true, // 夜间是否打火把出工
  stats: {time: 0, gathered: 0, shipsLost: 0, crewLost: 0}
};
const prio = {wood: 'normal', stone: 'normal', fiber: 'normal', food: 'normal', water: 'normal'};
let goal = null;
let gearSeq = 0;
const FINAL_BOSS_HP = 1800;
// 日历/昼夜：day、dayTime 会被 load() 提前引用，必须先于 load() 声明，否则读档会在 TDZ 处中断
let day = 1, dayTime = 0.25; // dayTime 0..1
// dev 外挂用独立存档键：作弊数据不会污染正常存档
const DEV_MODE = /[?&]dev=1/.test(location.search);
const SAVE_KEY = BOSS_PREVIEW ? (DEV_MODE?'island-boss-preview-dev':'island-boss-preview') : DEV_MODE ? 'island-boat-save-dev' : 'island-boat-save-v5';
if(DEV_MODE && /[?&]cleardata=1/.test(location.search)){
  try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
}
const HAS_SAVE_AT_BOOT = (() => { try{return !!localStorage.getItem(SAVE_KEY)}catch(e){return false} })();
const TUTORIAL_GATHER = 3;
const tutorial = {active: !HAS_SAVE_AT_BOOT, step: 0, done: HAS_SAVE_AT_BOOT, skipped: false,
  target: null, panTried: false, gathered: {wood:0, stone:0}};
const story = {seen: HAS_SAVE_AT_BOOT};
let loreOpen = false, prologuePage = 0, lastStoryAct = 0;
let tutorialBuoy = null, tutorialFadeT = 0, tutorialUiSig = '';
let suppressSave = false; // 重新开局/沉船重开时禁止自动保存，避免 beforeunload 把旧存档又写回去
let autoNav = null, navGrid = null;
let intelOpen = false, intelSig = '', intelT = 0, intelFilter = 'all';
