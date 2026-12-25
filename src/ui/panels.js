// ================= 可复用浮层面板管理器：拖拽 / 置顶 / localStorage 位置 / Esc 单层栈 =================
// 排除：#hud 状态栏、引导卡 #tutorialPanel/#labGuidePanel 不参与拖拽或 Esc 栈；#mMenuPanel 可进 Esc 栈但不拖拽。
// #eventPanel 参与拖拽与置顶，但不参与 Esc 关闭。
const PANEL_NO_MANAGE = new Set(['hud','tutorialPanel','labGuidePanel']);
const PANEL_ESC_EXCLUDE = new Set(['hud','tutorialPanel','labGuidePanel','eventPanel']);
const PANEL_POS_KEY = 'island-panel-pos-v1';
const PANEL_HANDLE_SEL = 'h3, .evHead, [data-drag-handle]';
const panelManager = {
  baseZ: 50, zTop: 50, items: new Map(), drag: null, mode: null,
  init(){
    this.mode = this.modeKey();
    this.scan();
    const ro = typeof MutationObserver === 'function' ? MutationObserver : null;
    if(ro){
      for(const it of this.items.values()){
        const obs = new ro(() => this.syncItem(it));
        obs.observe(it.el, {attributes: true, attributeFilter: ['style', 'class', 'open']});
        it.obs = obs;
      }
    }
    const releaseHold = () => { for(const it of this.items.values()) it.el._uiPointerDown = false; };
    addEventListener('pointerup', releaseHold, true);
    addEventListener('pointercancel', releaseHold, true);
    addEventListener('blur', releaseHold);
    addEventListener('resize', () => { this.mode = this.modeKey(); this.clampVisible(); });
    addEventListener('orientationchange', () => setTimeout(() => this.clampVisible(), 60));
    setInterval(() => { this.scan(); this.checkMode(); }, 250);
  },
  modeKey(){ return (typeof mobileMode !== 'undefined' && mobileMode) ? 'mobile' : 'desktop'; },
  canTrack(el){
    if(!el || !el.id || PANEL_NO_MANAGE.has(el.id)) return false;
    if(el.id === 'mMenuPanel') return true;
    return el.classList.contains('panel');
  },
  scan(){
    document.querySelectorAll('.panel, #mMenuPanel').forEach(el => {
      if(!this.canTrack(el) || this.items.has(el)) return;
      this.addItem(el);
    });
  },
  addItem(el){
    const draggable = el.id !== 'mMenuPanel' && el.classList.contains('panel') && !PANEL_NO_MANAGE.has(el.id);
    const it = {el, draggable, visible: this.isVisible(el), seq: 0};
    this.items.set(el, it);
    if(draggable) el.classList.add('uiDraggable');
    el.addEventListener('pointerdown', e => this.onPointerDown(it, e));
    if(draggable){
      el.addEventListener('pointermove', e => this.onDragMove(it, e));
      for(const type of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(type, e => this.onDragEnd(it, e));
      el.addEventListener('dblclick', e => {
        if(!(e.target.closest(PANEL_HANDLE_SEL) || e.target === el) || e.target.closest('button,a,input,select,textarea,label,.closeX,[data-no-drag]')) return;
        e.preventDefault(); e.stopPropagation(); this.resetPosition(el);
      });
    }
    return it;
  },
  isVisible(el){
    if(!el) return false;
    if(el.id === 'mMenuPanel' && !el.classList.contains('open')) return false;
    const cs = getComputedStyle(el);
    if(cs.display === 'none' || cs.visibility === 'hidden') return false;
    return el.getBoundingClientRect().width > 0;
  },
  syncItem(it){
    const vis = this.isVisible(it.el);
    if(vis && !it.visible){
      it.visible = true;
      this.restorePosition(it.el);
      this.bringToFront(it.el);
    }else if(!vis && it.visible){
      it.visible = false;
    }
  },
  checkMode(){
    const m = this.modeKey();
    if(m === this.mode) return;
    this.mode = m;
    for(const it of this.items.values()) if(it.visible) this.restorePosition(it.el);
  },
  loadSaved(){
    try{ const v = JSON.parse(localStorage.getItem(PANEL_POS_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; }catch(_){ return {}; }
  },
  savePos(id, left, top){
    try{
      const all = this.loadSaved(), mk = this.modeKey();
      if(!all[mk]) all[mk] = {};
      all[mk][id] = {left: Math.round(left), top: Math.round(top)};
      localStorage.setItem(PANEL_POS_KEY, JSON.stringify(all));
    }catch(_){}
  },
  clearSavedPos(id){
    try{
      const all = this.loadSaved(), mk = this.modeKey();
      if(all[mk] && all[mk][id]){ delete all[mk][id]; localStorage.setItem(PANEL_POS_KEY, JSON.stringify(all)); }
    }catch(_){}
  },
  clampPos(el, left, top){
    const vw = window.innerWidth, vh = window.innerHeight, r = el.getBoundingClientRect();
    const w = r.width || 200;
    const hEl = el.querySelector(PANEL_HANDLE_SEL), hr = hEl ? hEl.getBoundingClientRect() : null;
    const headKeep = hr && hr.height > 0 ? Math.max(30, Math.min(90, hr.bottom - r.top)) : 48;
    const maxL = Math.max(8, vw - w - 8), maxT = Math.max(8, vh - headKeep - 8);
    return [Math.max(8, Math.min(maxL, left)), Math.max(8, Math.min(maxT, top))];
  },
  applyFixedPos(el, left, top){
    el.style.position = 'fixed';
    el.style.setProperty('left', Math.round(left) + 'px', 'important');
    el.style.setProperty('top', Math.round(top) + 'px', 'important');
    el.style.setProperty('right', 'auto', 'important');
    el.style.setProperty('bottom', 'auto', 'important');
    el.style.setProperty('transform', 'none', 'important');
  },
  restorePosition(el){
    const saved = (this.loadSaved()[this.modeKey()] || {})[el.id];
    if(saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)){
      const [x, y] = this.clampPos(el, saved.left, saved.top);
      this.applyFixedPos(el, x, y);
    }else if(el.style.position === 'fixed' && el.style.left){
      const r = el.getBoundingClientRect();
      const [x, y] = this.clampPos(el, r.left, r.top);
      this.applyFixedPos(el, x, y);
    }
  },
  resetPosition(el){
    for(const k of ['position','left','top','right','bottom','transform']) el.style.removeProperty(k);
    this.clearSavedPos(el.id);
    this.bringToFront(el);
  },
  clampVisible(){
    for(const it of this.items.values()) if(it.visible && it.el.style.position === 'fixed') this.restorePosition(it.el);
  },
  bringToFront(el){
    const it = this.items.get(el);
    if(it){ it.seq = ++this.seq; el._uiTopSeq = it.seq; }
    this.zTop++;
    if(this.zTop > 900) this.renormalizeZ();
    el.style.zIndex = String(this.zTop);
    this.syncGuideZ();
  },
  renormalizeZ(){
    const arr = [...this.items.values()].sort((a,b) => (a.el.getBoundingClientRect ? (+getComputedStyle(a.el).zIndex || 0) - (+getComputedStyle(b.el).zIndex || 0) : 0) || a.seq - b.seq);
    this.zTop = this.baseZ - 1;
    for(const it of arr){ this.zTop++; it.el.style.zIndex = String(this.zTop); }
    this.syncGuideZ();
  },
  syncGuideZ(){
    const lg = $('labGuidePanel');
    if(lg) lg.style.zIndex = String(this.zTop + 1);
  },
  onPointerDown(it, e){
    it.el._uiPointerDown = true;
    if(this.drag && this.drag.it !== it) this.endDrag();
    this.bringToFront(it.el);
    if(!it.draggable) return;
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    const handle = e.target.closest(PANEL_HANDLE_SEL);
    if(!handle || !it.el.contains(handle)) return;
    if(e.target.closest('button, a, input, select, textarea, label, .closeX, [data-no-drag]')) return;
    e.stopPropagation();
    const el = it.el, r = el.getBoundingClientRect();
    this.drag = {it, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, baseLeft: r.left, baseTop: r.top, started: false};
  },
  onDragMove(it, e){
    const d = this.drag;
    if(!d || d.it !== it || e.pointerId !== d.pointerId) return;
    if(!d.started){
      if(Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 3) return;
      d.started = true;
      this.applyFixedPos(it.el, d.baseLeft, d.baseTop);
      it.el.classList.add('isPanelDragging');
      try{ it.el.setPointerCapture(e.pointerId); }catch(_){}
    }
    e.preventDefault();
    if(it.el.id === 'dockPanel') dockInteractT = 2;
    const nx = d.baseLeft + (e.clientX - d.startX), ny = d.baseTop + (e.clientY - d.startY);
    const [cx, cy] = this.clampPos(it.el, nx, ny);
    this.applyFixedPos(it.el, cx, cy);
  },
  onDragEnd(it, e){
    if(e.type === 'lostpointercapture' && e.target !== it.el) return;
    if(!this.drag || this.drag.it !== it) return;
    if(e.pointerId !== undefined && e.pointerId !== this.drag.pointerId) return;
    this.endDrag();
  },
  endDrag(){
    const d = this.drag;
    if(!d) return;
    this.drag = null;
    d.it.el.classList.remove('isPanelDragging');
    try{ if(d.it.el.hasPointerCapture(d.pointerId)) d.it.el.releasePointerCapture(d.pointerId); }catch(_){}
    if(d.started){ const r = d.it.el.getBoundingClientRect(); this.savePos(d.it.el.id, r.left, r.top); }
  },
  escCandidates(){
    const out = [];
    for(const it of this.items.values()){
      if(PANEL_ESC_EXCLUDE.has(it.el.id)) continue;
      if(this.isVisible(it.el)) out.push(it.el);
    }
    out.sort((a, b) => {
      const za = parseInt(getComputedStyle(a).zIndex, 10) || 0, zb = parseInt(getComputedStyle(b).zIndex, 10) || 0;
      if(za !== zb) return za - zb;
      return (a._uiTopSeq || 0) - (b._uiTopSeq || 0);
    });
    return out;
  }
};
function closeSingleEscPanel(el){
  if(!el || !el.id) return;
  const id = el.id;
  if(id === 'mMenuPanel'){ closeMobileMenu(); return; }
  if(id === 'upPanel'){ upOpen = false; el.style.display = 'none'; refreshEventPanel(true); }
  else if(id === 'gearPanel'){ gearOpen = false; el.style.display = 'none'; refreshEventPanel(true); }
  else if(id === 'techPanel'){ techOpen = false; el.style.display = 'none'; refreshEventPanel(true); }
  else if(id === 'lorePanel'){ loreOpen = false; el.style.display = 'none'; refreshEventPanel(true); }
  else if(id === 'dockPanel'){ el.style.display = 'none'; dockInteractT = 3; if(typeof updatePrompt === 'function') updatePrompt(); }
  else if(id === 'prologuePanel'){ closePrologue(); }
  else if(id === 'intelPanel'){ if(typeof closeIntelPanel === 'function') closeIntelPanel(); else el.style.display = 'none'; }
  else{
    const x = el.querySelector('.closeX');
    if(x) x.click(); else el.style.display = 'none';
  }
  const it = panelManager.items.get(el);
  if(it) it.visible = false;
  if(typeof updateHUD === 'function') updateHUD();
  if(typeof updateMobileHud === 'function') updateMobileHud();
}
function closeTopLayerByEsc(){
  const list = panelManager.escCandidates();
  if(!list.length) return false;
  closeSingleEscPanel(list[list.length - 1]);
  return true;
}
panelManager.init();
