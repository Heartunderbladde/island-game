// ================= 音效系统 =================
// 旧曲目与合成循环暂时停用。静态开关在创建音频或定时器之前生效，不影响 SFX.media。
const LEGACY_BGM_ENABLED = false;
// 预留音频替换位：把音频文件放入 audio/ 目录后，在 files 里填上文件名即可用真实音频替换合成音
// 例如 files: {cannon: 'audio/cannon.mp3', pirate: 'audio/pirate.mp3'}
const SFX = {
  ctx: null, master: null, sfxGain: null, musGain: null, verb: null,
  files: {},
  // 音频偏好：本地存储，不进游戏存档
  pref: {sfx: true, music: true},
  loadPref(){
    try{
      const p = JSON.parse(localStorage.getItem('island-boat-audio') || 'null');
      if(p){ this.pref.sfx = p.sfx !== false; this.pref.music = p.music !== false; }
    }catch(e){}
  },
  savePref(){ try{ localStorage.setItem('island-boat-audio', JSON.stringify(this.pref)); }catch(e){} },
  setSfx(on){
    this.pref.sfx = !!on; this.savePref();
    if(this.sfxGain) this.sfxGain.gain.value = on ? 1 : 0;
    this.media.update(0);
  },
  setMusic(on){
    this.pref.music = !!on; this.savePref();
    if(this.musGain) this.musGain.gain.value = on ? 0.9 : 0;
    if(!on){ this.bossMusic(false); this.combatBgm(false, true); }
    this.media.update(0);
    this.updateBgm(0);
  },
  devAudio: null, devBgmWanted: false, devBgmVol: 0.45, devBgmFallback: false,
  cbAudio: null, cbAudioWanted: false, cbAudioVol: 0, cbAudioLastMs: 0,
  cbOn: false, cbTimer: null, cbStep: 0, cbNextT: 0, cbElapsed: 0, cbLevel: 0, cbPeak: 0, cbHold: 0, cbCombatPrev: false,
  cbBus: null, cbVerbIn: null, cbNoiseBuf: null, cbNotes: 0, cbTargetGain: 3.2, cbParamT: 0, cbLastTarget: -1, cbProx: 0,
  updateBgm(dt){
    if(!LEGACY_BGM_ENABLED) return;
    try{
      if(!this.devAudio){
        this.devAudio = new Audio('audio/mondstadt-daily.mp3');
        this.devAudio.loop = true;
        this.devAudio.preload = 'auto';
        this.devAudio.volume = this.devBgmVol;
        this.devAudio.addEventListener('error', () => {
          if(!this.devBgmFallback && this.devAudio.src.includes('mondstadt-daily.mp3')){
            this.devBgmFallback = true; this.devAudio.src = 'audio/dev-bgm.mp3'; this.devAudio.load();
          }
        });
      }
      const bossFight = !!(state.docked && state.docked.boss && state.docked.boss.hp > 0);
      const rawCombat = isBgmCombat();
      const canSound = this.pref.music && !over && !document.hidden;
      const prox = canSound && rawCombat && !bossFight ? combatProximity() : 0;
      this.cbProx = prox;
      const combat = prox > 0.02;
      const stepDt = Math.min(0.25, Math.max(0, dt || 0));
      if(combat){
        if(!this.cbCombatPrev || !this.cbLevel){
          this.cbElapsed = 0; this.cbLevel = 1; this.cbLastRise = 0; this.cbHold = 10;
        }
        this.cbElapsed += stepDt * (0.2 + 0.8*prox);
      }
      this.cbCombatPrev = rawCombat;
      if(combat){
        const threat = combatThreat();
        const timeLv = this.cbElapsed >= 20 ? 4 : this.cbElapsed >= 11 ? 3 : this.cbElapsed >= 5 ? 2 : 1;
        const threatLv = threat >= 8 ? 4 : threat >= 4.5 ? 3 : threat >= 2 ? 2 : 1;
        const wantLv = Math.max(timeLv, threatLv);
        if(wantLv > this.cbLevel && this.cbElapsed - this.cbLastRise >= (this.cbLevel < 2 ? 2.5 : 4)){
          this.cbLevel++; this.cbLastRise = this.cbElapsed; this.cbHold = 10;
        } else {
          this.cbHold -= stepDt;
          if(this.cbHold <= 0 && wantLv < this.cbLevel){ this.cbLevel = Math.max(wantLv, this.cbLevel - 1); this.cbHold = 6; }
        }
        this.cbTargetGain = 3.2 * prox;
        this.combatBgm(true);
      } else {
        this.cbLevel = 0;
        this.combatBgm(false);
      }
      const should = canSound && !bossFight;
      if(!should){
        this.devBgmWanted = false;
        if(!this.devAudio.paused) this.devAudio.pause();
        return;
      }
      const vol = Math.round(this.devBgmVol * Math.max(0, 1 - prox / 0.72) * 1000) / 1000;
      if(Math.abs(this.devAudio.volume - vol) >= 0.003) this.devAudio.volume = vol;
      if(this.devAudio.paused && !this.devBgmWanted){
        const p = this.devAudio.play();
        if(p && p.catch) p.catch(() => { this.devBgmWanted = false; });
      }
    }catch(e){}
  },
  rallyHorn(){
    try{
      if(!this.ctx) this.init(); else if(this.ctx.state === 'suspended') this.ctx.resume();
      if(!this.ctx || !this.pref.sfx) return;
      const ctx = this.ctx, dest = this.sfxGain || this.master || ctx.destination;
      for(const [freq, off, dur, vol] of [[261.63,0,0.17,0.16],[329.63,0.16,0.17,0.16],[392.0,0.33,0.48,0.2]]){
        const t0 = ctx.currentTime + off, o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o1.type = 'sawtooth'; o2.type = 'triangle';
        for(const o of [o1, o2]){ o.frequency.setValueAtTime(freq*0.95, t0); o.frequency.exponentialRampToValueAtTime(freq, t0 + 0.04); }
        f.type = 'lowpass'; f.frequency.setValueAtTime(900, t0); f.frequency.linearRampToValueAtTime(1900, t0 + 0.09); f.frequency.exponentialRampToValueAtTime(950, t0 + dur);
        g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.025); g.gain.setValueAtTime(vol*0.78, t0 + dur*0.65); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.14);
        const g2 = ctx.createGain(); g2.gain.value = 0.45;
        o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(dest);
        if(this.verb){ const send = ctx.createGain(); send.gain.value = 0.22; g.connect(send); send.connect(this.verb); }
        o1.start(t0); o2.start(t0); o1.stop(t0 + dur + 0.18); o2.stop(t0 + dur + 0.18);
      }
    }catch(e){}
  },
  ensureCombatAudio(){
    if(!this.ctx) return false;
    if(!this.cbBus){
      const ctx = this.ctx, dest = this.comp || this.master || ctx.destination;
      this.cbBus = ctx.createGain(); this.cbBus.gain.value = 0;
      this.cbBus.connect(dest);
      this.cbVerbIn = ctx.createGain(); this.cbVerbIn.gain.value = 1;
      const d1 = ctx.createDelay(1); d1.delayTime.value = 0.19;
      const fb = ctx.createGain(); fb.gain.value = 0.26;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400;
      const wet = ctx.createGain(); wet.gain.value = 0.24;
      this.cbVerbIn.connect(d1); d1.connect(lp); lp.connect(fb); fb.connect(d1); lp.connect(wet); wet.connect(this.cbBus);
      const len = Math.max(1, Math.floor(ctx.sampleRate));
      this.cbNoiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.cbNoiseBuf.getChannelData(0);
      for(let i=0;i<len;i++) data[i] = Math.random()*2 - 1;
    }
    return true;
  },
  // 战斗播放已授权原声 MP3（Five Armies，原样未改）；保留渐入/距离音量与 Boss/静音优先级
  combatBgm(on, instant){
    if(!LEGACY_BGM_ENABLED) return;
    if(this.cbTimer){ clearInterval(this.cbTimer); this.cbTimer = null; }
    const nowMs = performance.now();
    const dt = this.cbAudioLastMs ? Math.min(0.25, Math.max(0.001, (nowMs - this.cbAudioLastMs)/1000)) : 0.05;
    this.cbAudioLastMs = nowMs;
    const hardMute = !this.pref.music || over || document.hidden;
    if(on && !hardMute){
      if(!this.cbAudio){
        try{
          this.cbAudio = new Audio('audio/mondstadt-combat.mp3');
          this.cbAudio.loop = true; this.cbAudio.preload = 'auto'; this.cbAudio.volume = 0;
        }catch(e){ return; }
      }
      this.cbAudioWanted = true;
      const target = Math.max(0, Math.min(0.68, (this.cbTargetGain / 3.2) * 0.68));
      if(this.cbAudio.paused){
        this.cbAudioVol = instant ? target : Math.min(target, 0.03);
        this.cbAudio.volume = this.cbAudioVol;
        const p = this.cbAudio.play();
        if(p && p.catch) p.catch(() => { this.cbAudioVol = 0; });
      }
      this.cbAudioVol = instant ? target : this.cbAudioVol + (target - this.cbAudioVol) * Math.min(1, dt * 7);
      this.cbAudio.volume = Math.max(0, Math.min(1, Math.round(this.cbAudioVol * 1000) / 1000));
      this.cbOn = true;
    } else {
      this.cbAudioWanted = false;
      if(!this.cbAudio){ this.cbOn = false; return; }
      if(instant || hardMute || this.cbAudio.paused){
        if(!this.cbAudio.paused) this.cbAudio.pause();
        this.cbAudioVol = 0; this.cbAudio.volume = 0; this.cbOn = false;
      } else {
        this.cbAudioVol = Math.max(0, Math.min(this.cbAudioVol || this.cbAudio.volume, this.cbAudio.volume) - dt * 1.5);
        this.cbAudio.volume = Math.max(0, Math.round(this.cbAudioVol * 1000) / 1000);
        if(this.cbAudio.volume <= 0.01){ this.cbAudio.pause(); this.cbAudio.volume = 0; this.cbOn = false; }
        else this.cbOn = true;
      }
    }
  },
  cbOut(g, pan, verbAmt){
    const ctx = this.ctx;
    let tail = g;
    if(pan && ctx.createStereoPanner){ const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); tail = p; }
    tail.connect(this.cbBus);
    if(verbAmt && this.cbVerbIn){ const vs = ctx.createGain(); vs.gain.value = verbAmt; tail.connect(vs); vs.connect(this.cbVerbIn); }
  },
  cbPluck(midi, t, dur, vol, pan){
    const ctx = this.ctx, f = 440*Math.pow(2,(midi-69)/12);
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
    o2.type = 'sine'; o2.frequency.setValueAtTime(f*2, t); g2.gain.value = 0.28;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(2800, t); fl.frequency.exponentialRampToValueAtTime(750, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); o2.connect(g2); g2.connect(fl); fl.connect(g); this.cbOut(g, pan || 0, 0.14);
    o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
  },
  cbBowed(midi, t, dur, vol, pan, cutoff){
    const ctx = this.ctx, f = 440*Math.pow(2,(midi-69)/12);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), mix = ctx.createGain(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    o1.type = 'sawtooth'; o1.frequency.setValueAtTime(f, t); o1.detune.value = -5;
    o2.type = 'sawtooth'; o2.frequency.setValueAtTime(f, t); o2.detune.value = 5;
    mix.gain.value = 0.5;
    fl.type = 'lowpass'; fl.Q.value = 0.8; fl.frequency.setValueAtTime(cutoff || 1700, t);
    const atk = Math.min(0.035, dur*0.3), rel = Math.min(0.07, dur*0.32);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol*0.85, Math.max(t + atk, t + dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.connect(mix); o2.connect(mix); mix.connect(fl); fl.connect(g); this.cbOut(g, pan || 0, 0.16);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
  },
  cbBrass(midi, t, dur, vol, pan, horn){
    const ctx = this.ctx, f = 440*Math.pow(2,(midi-69)/12);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), mix = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o1.type = 'sawtooth'; o1.frequency.setValueAtTime(f, t);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(f, t); o2.detune.value = -6;
    mix.gain.value = 0.6;
    fl.type = 'lowpass'; fl.Q.value = 1.1;
    const pk = horn ? 1350 : 2500;
    fl.frequency.setValueAtTime(420, t); fl.frequency.exponentialRampToValueAtTime(pk, t + (horn ? 0.06 : 0.025));
    fl.frequency.exponentialRampToValueAtTime(Math.max(500, pk*0.55), t + dur);
    const atk = horn ? 0.05 : 0.02, rel = Math.min(0.09, dur*0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol*0.9, Math.max(t + atk, t + dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.connect(mix); o2.connect(mix); mix.connect(fl); fl.connect(g); this.cbOut(g, pan || 0, 0.22);
    if(dur > 0.32){ const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = f*0.004; lfo.connect(lg); lg.connect(o1.frequency); lfo.start(t); lfo.stop(t + dur + 0.03); }
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
  },
  cbLead(midi, t, dur, vol, pan, flute){
    const ctx = this.ctx, f = 440*Math.pow(2,(midi-69)/12);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), mix = ctx.createGain(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o1.type = flute ? 'sine' : 'sawtooth'; o1.frequency.setValueAtTime(f, t);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(flute ? f*2 : f, t); o2.detune.value = flute ? 4 : 6;
    mix.gain.value = flute ? 0.22 : 0.55;
    fl.type = 'lowpass'; fl.Q.value = flute ? 0.6 : 1.0; fl.frequency.setValueAtTime(flute ? 4200 : 2700, t);
    const atk = flute ? 0.025 : 0.018, rel = Math.min(0.07, dur*0.28);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol*0.86, Math.max(t + atk, t + dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.connect(fl); o2.connect(mix); mix.connect(fl); fl.connect(g); this.cbOut(g, pan || 0, 0.24);
    if(dur > 0.22){ const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = flute ? 5.4 : 6.0; lg.gain.value = f*0.006; lfo.connect(lg); lg.connect(o1.frequency); lfo.start(t); lfo.stop(t + dur + 0.03); }
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
  },
  cbNoise(t, dur, vol, type, freq, q, pan){
    const ctx = this.ctx, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.cbNoiseBuf;
    fl.type = type; fl.frequency.setValueAtTime(freq, t); fl.Q.value = q || 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); this.cbOut(g, pan || 0, 0.1);
    s.start(t); s.stop(t + dur + 0.02);
  },
  cbDrum(kind, t, vol){
    const ctx = this.ctx;
    if(kind === 'snare'){
      this.cbNoise(t, 0.11, vol, 'bandpass', 1850, 0.9, 0.05);
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle';
      o.frequency.setValueAtTime(185, t); o.frequency.exponentialRampToValueAtTime(105, t + 0.07);
      g.gain.setValueAtTime(vol*0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g); this.cbOut(g, 0.05, 0); o.start(t); o.stop(t + 0.09);
    } else if(kind === 'kick'){
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(135, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); this.cbOut(g, 0, 0); o.start(t); o.stop(t + 0.24);
    } else if(kind === 'tamb'){
      this.cbNoise(t, 0.045, vol, 'highpass', 6200, 0.7, -0.2);
    } else if(kind === 'crash'){
      this.cbNoise(t, 1.1, vol, 'highpass', 4800, 0.6, 0.1);
    }
  },
  cbTimp(midi, t, vol, dur){
    const ctx = this.ctx, f = 440*Math.pow(2,(midi-69)/12);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f*1.55, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); this.cbOut(g, -0.1, 0.12); o.start(t); o.stop(t + dur + 0.02);
    this.cbNoise(t, 0.09, vol*0.28, 'lowpass', 320, 0.7, -0.1);
  },
  cbHarmony(midi, pcs){
    for(const d of [3, 4, 8, 9]) if(pcs.has(((midi - d) % 12 + 12) % 12)) return midi - d;
    return midi - 3;
  },
  scheduleCombatStep(step, t, level){
    this.cbNotes++;
    const E = MOND_BGM.E, bar = Math.floor(step/9) % 32, e = step % 9, bd = MOND_BGM.bars[bar];
    const melBar = MOND_BGM.mel[bar];
    if(e === 0 || e === 3 || e === 6) this.cbPluck(e === 6 ? bd.b + 12 : (e === 3 ? bd.b + 7 : bd.b), t, 2.1*E, level === 1 ? 0.07 : (e === 0 ? 0.055 : 0.042), -0.12);
    if(e === 3 || e === 5 || e === 6) this.cbDrum('tamb', t, e === 3 ? 0.022 : 0.014);
    if(level === 1 && bar % 2 === 0 && (e === 2 || e === 5)) this.cbPluck(bd.c[e === 2 ? 0 : 1] + 12, t, 1.6*E, 0.018, 0.25);
    if(level >= 2){
      if(e === 0) this.cbBowed(bd.b, t, 2.75*E, 0.036, -0.22, 1250);
      if(e === 5) this.cbBowed(bd.b + 7, t, 0.9*E, 0.03, -0.22, 1350);
      if(e === 6) this.cbBowed(bd.b, t, 2.6*E, 0.033, -0.22, 1250);
      if(e === 1 || e === 2 || e === 4 || e === 5 || e === 7 || e === 8){
        const toneIdx = (e === 1 || e === 7) ? 0 : (e === 2 || e === 8) ? 1 : 2;
        this.cbPluck(bd.c[toneIdx] + 12, t, 1.35*E, 0.016, 0.28);
      }
      if(e === 0) this.cbDrum('kick', t, 0.06);
      if(e === 3 || e === 6) this.cbDrum('snare', t, e === 6 ? 0.034 : 0.022);
      if(bar % 8 === 7 && (e === 7 || e === 8)) this.cbDrum('snare', t, 0.022 + (e - 7)*0.01);
    }
    if(level >= 3){
      if(e === 0 || e === 3 || e === 6){
        for(let k=0;k<3;k++) this.cbBowed(bd.c[k], t, 0.62*E, 0.013, k === 1 ? 0.32 : -0.3, 2400);
      }
      if(e === 0) this.cbBrass(bd.c[1] - 12, t, 5.5*E, 0.03, -0.28, true);
      if(e === 6) this.cbBrass(bd.c[2] - 12, t, 2.8*E, 0.027, -0.25, true);
      if(e === 0) this.cbTimp(bd.b, t, 0.085, 0.68);
      if(e === 6 && bar % 8 >= 5) this.cbTimp(bd.b + 7, t, 0.058, 0.5);
      if(e === 2 || e === 5 || e === 8) this.cbDrum('snare', t, 0.01);
      if(e === 6) this.cbDrum('kick', t, 0.04);
      if(bar % 8 === 7 && (e === 5 || e === 8)) this.cbDrum('snare', t, 0.034);
    }
    if(level >= 4){
      if(bar % 8 === 0 && e === 0) this.cbDrum('crash', t, 0.045);
      if(e === 3){
        this.cbBrass(bd.c[1], t, 0.9*E, 0.026, -0.15, false);
        this.cbBrass(bd.c[2], t, 0.9*E, 0.024, 0.2, false);
      }
      if(e === 0 && bar % 8 >= 4){
        this.cbBrass(bd.b + 12, t, 2.2*E, 0.03, -0.2, false);
        this.cbBrass(bd.c[1], t, 2.2*E, 0.026, 0.25, false);
      }
    }
    const notesHere = [];
    for(let i=0;i<melBar.length;i++) if(melBar[i][0] === e) notesHere.push(melBar[i]);
    for(const [, midi, d] of notesHere){
      const durS = Math.max(0.09, d*E*0.88);
      if(level === 1){
        if(bar < 8) this.cbLead(midi, t, durS, 0.055, 0.18, true);
      } else {
        const flute = (bar >= 8 && bar < 16);
        this.cbLead(midi, t, durS, flute ? 0.05 : 0.054, 0.2, flute);
        if(level >= 3) this.cbLead(this.cbHarmony(midi, bd.pcs), t, durS*0.92, 0.021, -0.18, false);
        if(level >= 4) this.cbBrass(midi - 12, t, durS*0.85, 0.042, 0.08, false);
      }
    }
  },
  init(){
    if(!this.ctx){
      try{
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        // 主链：音效/音乐两路 → 低通软化 → 压缩限幅 → 总音量（防叠音刺耳）
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 14; comp.ratio.value = 6;
        comp.attack.value = 0.004; comp.release.value = 0.24;
        this.comp = comp;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.4;
        this.master = this.ctx.createGain(); this.master.gain.value = 0.55;
        this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = this.pref.sfx ? 1 : 0;
        this.musGain = this.ctx.createGain(); this.musGain.gain.value = this.pref.music ? 0.9 : 0;
        this.sfxGain.connect(lp); this.musGain.connect(lp);
        lp.connect(comp); comp.connect(this.master); this.master.connect(this.ctx.destination);
        // 轻混响：短延迟反馈（少量湿声让音色圆润）
        this.verb = this.ctx.createDelay(0.5); this.verb.delayTime.value = 0.13;
        const fb = this.ctx.createGain(); fb.gain.value = 0.22;
        const wet = this.ctx.createGain(); wet.gain.value = 0.12;
        this.verb.connect(fb); fb.connect(this.verb); this.verb.connect(wet); wet.connect(comp);
      }catch(e){}
    }
    if(this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    this.updateBgm(0);
  },
  // 柔和音：默认正弦，软起音 + 指数衰减，可选低通/混响/走音乐通道
  tone(freq, dur, type, vol, slide, opts){
    if(!this.ctx || !this.sfxGain) return;
    try{
      const t0 = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + Math.min(0.02, dur*0.3));
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      let head = g;
      if(opts && opts.lp){
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = opts.lp; f.Q.value = 0.4;
        g.connect(f); head = f;
      }
      head.connect((opts && opts.mus) ? this.musGain : this.sfxGain);
      if(opts && opts.verb && this.verb) head.connect(this.verb);
      o.connect(g);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }catch(e){}
  },
  // 噪声（炮击/雷暴/拆除）：白噪声 + 滤波扫频 + 软包络
  noise(dur, vol, filterType, freq, q, slideTo, random=Math.random){
    if(!this.ctx || !this.sfxGain) return;
    try{
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for(let i = 0; i < len; i++) d[i] = random()*2 - 1;
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = filterType || 'lowpass'; f.frequency.setValueAtTime(freq || 800, t0); f.Q.value = q || 0.6;
      if(slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + Math.min(0.015, dur*0.2));
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.sfxGain);
      src.start(t0); src.stop(t0 + dur + 0.02);
    }catch(e){}
  },
  play(name){
    const f = this.files[name];
    if(f){ try{ const a = new Audio(f); a.volume = 0.6; a.play(); }catch(e){} return; }
    const fn = this['s_' + name];
    if(fn) fn.call(this);
  },
  s_cannon(){ this.noise(0.22, 0.26, 'lowpass', 480, 0.7, 110); this.tone(92, 0.22, 'sine', 0.2, 40); },
  s_hit(){ this.noise(0.09,0.12,'lowpass',900,0.35,220);this.tone(230, 0.09, 'triangle', 0.16, 120, {lp: 1100}); },
  s_punchMiss(){ this.noise(0.06, 0.045, 'lowpass', 760, 0.6, 240); },
  s_splash(){ this.noise(0.12,0.055,'lowpass',720,0.3,180); },
  s_pickup(){ this.tone(520, 0.09, 'sine', 0.13, 780, {verb: true}); },
  // 共用音频时钟，冷却长于最长包络（含释放尾音），一批收获最多一声。
  gatherNext:0, gatherRandom:null,
  gather(kind,stationed=false){
    if(!this.pref.sfx||!this.ctx||this.ctx.state!=='running'||document.hidden||over||
       this.ctx.currentTime<this.gatherNext)return;
    const random=this.gatherRandom??=seededRandom(Date.now()>>>0);
    const pitch=.94+random()*.12,v=stationed ? .035 : .06;
    switch(kind){
      case 'wood':
        this.tone(310*pitch,.085,'triangle',v,125*pitch);
        this.noise(.04,v*.5,'lowpass',820,.5,300,random);break;
      case 'stone':
        this.tone(225*pitch,.055,'triangle',v*.85,96*pitch);
        this.noise(.065,v*.75,'bandpass',960*pitch,.8,360*pitch,random);break;
      case 'fiber':
        this.noise(.105,v,'bandpass',2100*pitch,.7,580*pitch,random);break;
      case 'food':
        this.tone(480*pitch,.07,'sine',v,295*pitch);break;
      case 'water':
        this.tone(410*pitch,.11,'sine',v*.85,960*pitch);break;
      default:return;
    }
    this.gatherNext=this.ctx.currentTime+.16;
  },
  s_upgrade(){ this.tone(392, 0.12, 'triangle', 0.15, 587, {verb: true}); setTimeout(() => this.tone(587, 0.17, 'sine', 0.12, 784, {verb: true}), 100); },
  s_goal(){ [392, 494, 587, 784].forEach((f,i) => setTimeout(() => this.tone(f, 0.24, 'sine', 0.12, null, {verb: true}), i*115)); },
  s_buildup(){ [330, 392, 494, 659].forEach((f,i) => setTimeout(() => this.tone(f, 0.2, 'triangle', 0.12, null, {verb: true}), i*95)); },
  s_event(){ this.tone(494, 0.15, 'sine', 0.12, 392, {verb: true}); },
  s_eventGood(){ [494, 740].forEach((f,i) => setTimeout(() => this.tone(f, 0.15, 'sine', 0.12, null, {verb: true}), i*85)); },
  s_eventBad(){ this.tone(196, 0.3, 'triangle', 0.13, 130, {lp: 650}); },
  s_cheer(){ [392, 494, 587, 784].forEach((f,i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.12, null, {verb: true}), i*100)); },
  s_build(){ this.tone(196, 0.1, 'triangle', 0.13, 165, {lp: 850}); },
  s_demolish(){ this.noise(0.18, 0.15, 'lowpass', 380, 0.6, 90); this.tone(104, 0.18, 'sine', 0.13, 65); },
  s_dock(){ this.tone(294, 0.15, 'sine', 0.13, 220, {verb: true}); },
  s_open(){ this.tone(440, 0.07, 'sine', 0.08, 620); },
  s_pirate(){ this.tone(123, 0.32, 'triangle', 0.14, 82, {lp: 550}); this.tone(185, 0.3, 'sine', 0.07, 110, {lp: 550}); },
  s_monster(){ this.tone(82, 0.5, 'triangle', 0.15, 55, {lp: 460}); this.tone(110, 0.48, 'sine', 0.09, 73, {lp: 460}); },
  s_strike(){ this.noise(0.3, 0.22, 'lowpass', 1900, 0.5, 180); this.tone(88, 0.3, 'sine', 0.15, 48); },
  s_breach(){ this.tone(88, 0.62, 'sine', 0.17, 36, {lp: 380}); this.noise(0.5, 0.13, 'lowpass', 280, 0.6, 75); },
  s_leak(){ this.tone(392, 0.12, 'sine', 0.09, 262); },
  s_explore(){ this.tone(349, 0.12, 'triangle', 0.11, 466, {verb: true}); },
  // Boss 战音乐（normal / final 两套柔和低音循环，开始/停止由主循环驱动）
  bossTimer: null,
  bossMode: null,
  bossMusic(mode){
    if(!LEGACY_BGM_ENABLED) return;
    if(mode){
      if(!this.pref.music) return; // 音乐开关关闭时保持静默（开关恢复后由主循环重新启动）
      if(this.bossMode === mode) return;
      if(!this.ctx) return;
      if(this.bossTimer){ clearInterval(this.bossTimer); this.bossTimer = null; }
      this.bossMode = mode;
      let i = 0;
      const final = mode === 'final';
      // 三角低音 + 正弦泛音，慢速、低音量、低通，去掉旧版锯齿的刺耳感
      const bass = final
        ? [49, 49, 58.3, 49, 65.4, 61.7, 49, 55]
        : [55, 55, 65.4, 55, 73.4, 65.4, 55, 49];
      const step = final ? 260 : 320;
      this.bossTimer = setInterval(() => {
        const n = bass[i % bass.length];
        this.tone(n, 0.3, 'triangle', 0.11, null, {lp: 460, mus: true});
        this.tone(n*2, 0.26, 'sine', 0.045, null, {lp: 900, mus: true});
        if(i % 8 === 4) this.tone(n*3, 0.42, 'sine', 0.03, null, {lp: 1200, mus: true, verb: true});
        i++;
      }, step);
    } else if(this.bossTimer){
      clearInterval(this.bossTimer);
      this.bossTimer = null;
      this.bossMode = null;
    }
  }
};
// 只有海盗（海上/登岛袭击者）、Boss 类目标才计入战斗音乐；普通陆兽（无 isRaider/isBoss/isPirate）不算
function isBgmCombatTarget(t){
  return !!(t && t.hp > 0 && (t.isRaider || t.isCampPirate || t.isBoss || t.isPirate));
}
function isBgmCombat(){
  if(monster && monster.hp > 0) return true;
  if(pirates.some(p => p.hp > 0 && !p.retreat)) return true;
  if(boarding || pballs.length || bossShots.length) return true;
  for(const o of islands){
    if(!o) continue;
    if((o.garrisonCrew || []).some(g => g && g.hp > 0 && g.st === 'fight' && isBgmCombatTarget(g.target))) return true;
    if(o.boss && o.boss.hp > 0 && (o.boss.aggro || state.docked === o)) return true;
    if(o.beasts && o.beasts.some(b => b && b.hp > 0 && (b.isRaider || (b.isCampPirate && b.aggro)))) return true;
  }
  return crew.some(c => c && c.st === 'fight' && isBgmCombatTarget(c.target));
}
function combatProximity(){
  const FAR = 1000, NEAR = 260, SPAN = FAR - NEAR;
  let p = 0;
  for(const q of pirates){
    if(!q || q.hp <= 0 || q.retreat) continue;
    if(q.boarding || boarding){ p = 1; continue; }
    const d = Math.hypot(q.x - boat.x, q.y - boat.y);
    const t = Math.max(0, Math.min(1, (FAR - d) / SPAN));
    p = Math.max(p, t * t * (3 - 2 * t));
  }
  if((monster && monster.hp > 0) || boarding) p = Math.max(p, 1);
  if(pballs.length || bossShots.length) p = Math.max(p, 0.85);
  for(const o of islands){
    if(!o) continue;
    const dIsl = Math.max(0, Math.hypot(o.x - boat.x, o.y - boat.y) - (o.r || 60));
    const islP = Math.max(0, Math.min(1, 1 - dIsl / 900));
    if(o.boss && o.boss.hp > 0 && o.boss.aggro) p = Math.max(p, islP);
    if((o.beasts && o.beasts.some(b => b && b.hp > 0 && (b.isRaider || (b.isCampPirate && b.aggro)))) ||
       (o.garrisonCrew && o.garrisonCrew.some(g => g && g.hp > 0 && g.st === 'fight' && isBgmCombatTarget(g.target)))) p = Math.max(p, islP);
  }
  for(const c of crew){
    if(!c || c.st !== 'fight' || !isBgmCombatTarget(c.target)) continue;
    const d = Number.isFinite(c.x) ? Math.hypot(c.x - boat.x, c.y - boat.y) : 0;
    p = Math.max(p, Math.max(0, Math.min(1, 1 - Math.max(0, d - 120) / 700)));
  }
  return Math.max(0, Math.min(1, p));
}
function combatThreat(){
  let n = 0;
  for(const p of pirates) if(p.hp > 0 && !p.retreat) n += 1.6;
  if(monster && monster.hp > 0) n += 4;
  if(boarding) n += 4;
  if(pballs.length || bossShots.length) n += 1.5;
  for(const o of islands){
    if(!o) continue;
    if(o.beasts) for(const b of o.beasts) if(b && b.hp > 0 && (b.isRaider || (b.isCampPirate && b.aggro))) n += 0.9;
    if(o.garrisonCrew) for(const g of o.garrisonCrew) if(g && g.hp > 0 && g.st === 'fight' && isBgmCombatTarget(g.target)) n += 0.8;
  }
  for(const c of crew) if(c && c.st === 'fight' && isBgmCombatTarget(c.target)) n += 0.8;
  return n;
}
// 原创 9/8 小调战斗曲（蒙德滑步吉格与 Lydian 色彩灵感，旋律不引用原曲）
const MOND_BGM = (() => {
  const SEMI = {C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
  const m = n => { const r = /^([A-G][#b]?)(\d)$/.exec(n); return (parseInt(r[2],10)+1)*12 + SEMI[r[1]]; };
  const E = 60/112/3;
  const rawBars = [
    ['B2',['B3','D4','F#4']], ['B2',['B3','D4','F#4']], ['G2',['G3','B3','D4']], ['D3',['A3','D4','F#4']],
    ['G2',['G3','B3','D4']], ['A2',['A3','C#4','E4']], ['F#2',['A3','C#4','F#4']], ['F#2',['A#3','C#4','E4']],
    ['B2',['B3','D4','F#4']], ['D3',['A3','D4','F#4']], ['G2',['G3','B3','D4']], ['F#2',['A#3','C#4','F#4']],
    ['E2',['E3','G3','B3']], ['G2',['G3','B3','D4']], ['D3',['F#3','A3','D4']], ['A2',['A3','C#4','E4']],
    ['D3',['D4','F#4','A4']], ['D3',['E4','G#4','B4']], ['G2',['G3','B3','D4']], ['A2',['A3','C#4','E4']],
    ['F#2',['F#3','A3','C#4']], ['B2',['B3','D4','F#4']], ['G2',['G3','B3','D4']], ['A2',['A3','C#4','E4']],
    ['B2',['B3','D4','F#4']], ['G2',['G3','B3','D4']], ['D3',['F#3','A3','D4']], ['A2',['A3','C#4','E4']],
    ['E2',['E3','G3','B3']], ['C#3',['A3','C#4','E4']], ['F#2',['A#3','C#4','F#4']], ['F#2',['A#3','C#4','E4']]
  ];
  const rawMel = [
    [[0,'D5',3],[3,'B4',2],[5,'F#4',1],[6,'B4',3]],
    [[0,'D5',2],[2,'B4',1],[3,'A4',3],[6,'F#4',3]],
    [[0,'G4',3],[3,'B4',3],[6,'D5',3]],
    [[0,'A4',4],[4,'F#4',2],[6,'A4',3]],
    [[0,'B4',2],[2,'D5',1],[3,'G5',3],[6,'F#5',1],[7,'D5',1],[8,'B4',1]],
    [[0,'C#5',3],[3,'E5',3],[6,'A4',3]],
    [],
    [[3,'A3',1],[4,'B3',1],[5,'C#4',1],[6,'D4',1],[7,'E4',1],[8,'C#4',1]],
    [[0,'F#4',1],[1,'A4',1],[2,'B4',1],[3,'D5',2],[5,'B4',1],[6,'A4',2],[8,'F#4',1]],
    [[0,'A4',2],[2,'F#4',1],[3,'D4',1],[4,'E4',1],[5,'F#4',1],[6,'A4',3]],
    [[0,'B4',2],[2,'G4',1],[3,'B4',1],[4,'D5',2],[6,'E5',2],[8,'D5',1]],
    [[0,'C#5',3],[3,'B4',1],[4,'A4',1],[5,'C#5',1],[6,'F#4',3]],
    [[0,'E4',1],[1,'G4',1],[2,'B4',1],[3,'E5',3],[6,'D5',2],[8,'B4',1]],
    [[0,'G5',2],[2,'D5',1],[3,'B4',3],[6,'D5',3]],
    [[0,'A4',1],[1,'D5',1],[2,'F#5',1],[3,'E5',2],[5,'C#5',1],[6,'D5',3]],
    [[0,'C#5',2],[2,'E5',1],[3,'A4',3],[6,'C#5',3]],
    [[0,'F#5',2],[2,'A5',1],[3,'F#5',3],[6,'E5',2],[8,'D5',1]],
    [[0,'E5',3],[3,'G#5',2],[5,'B5',1],[6,'A5',3]],
    [[0,'G5',3],[3,'F#5',1],[4,'E5',1],[5,'D5',1],[6,'B4',3]],
    [[0,'C#5',2],[2,'E5',1],[3,'A5',3],[6,'G5',1],[7,'E5',1],[8,'C#5',1]],
    [[0,'C#5',1],[1,'F#5',1],[2,'A5',1],[3,'B5',2],[5,'A5',1],[6,'F#5',3]],
    [[0,'B4',2],[2,'D5',1],[3,'F#5',3],[6,'E5',2],[8,'D5',1]],
    [[0,'B4',1],[1,'D5',1],[2,'G5',1],[3,'F#5',3],[6,'D5',3]],
    [[0,'E5',2],[2,'C#5',1],[3,'D5',2],[5,'E5',1],[6,'A4',3]],
    [[0,'B4',1],[1,'D5',1],[2,'F#5',1],[3,'B5',2],[5,'A5',1],[6,'F#5',3]],
    [[0,'G5',3],[3,'D5',1],[4,'G5',1],[5,'B5',1],[6,'A5',3]],
    [[0,'F#5',2],[2,'D5',1],[3,'A4',1],[4,'D5',1],[5,'F#5',1],[6,'A5',3]],
    [[0,'C#6',3],[3,'B5',2],[5,'A5',1],[6,'E5',3]],
    [[0,'B4',2],[2,'E5',1],[3,'G5',3],[6,'F#5',1],[7,'E5',1],[8,'D5',1]],
    [[0,'C#5',2],[2,'E5',1],[3,'A5',3],[6,'C#6',1],[7,'A5',1],[8,'E5',1]],
    [[0,'C#5',1],[1,'F#5',1],[2,'A#5',1],[3,'C#6',2],[5,'A#5',1],[6,'F#5',3]],
    [[0,'E5',2],[2,'C#5',1],[3,'A#4',3],[6,'C#5',1],[7,'E5',1],[8,'F#5',1]]
  ];
  const bars = rawBars.map(([b,c]) => { const bm = m(b), cm = c.map(m); return {b: bm, c: cm, pcs: new Set(cm.concat(bm).map(x => x % 12))}; });
  const mel = rawMel.map(bar => bar.map(([s,n,d]) => [s, m(n), d]));
  return {E, bars, mel};
})();
SFX.loadPref();
addEventListener('keydown', () => SFX.init());
addEventListener('mousedown', () => SFX.init());
addEventListener('touchstart', () => SFX.init(), {passive: true});
if(LEGACY_BGM_ENABLED) document.addEventListener('visibilitychange', () => SFX.updateBgm());

