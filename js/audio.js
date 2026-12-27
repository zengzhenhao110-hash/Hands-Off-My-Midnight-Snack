(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Audio = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS, root) {
  'use strict';

  var _ctx = null;
  var _bgmTimer = null;
  var _bgmStep = 0;
  var _bgmMode = 'home'; // 'home' | 'battle' | 'wokhei' | 'boss'

  function ensureContext() {
    if (_ctx) return _ctx;
    var Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return null;
    try {
      _ctx = new Ctx();
    } catch (e) {
      _ctx = null;
    }
    return _ctx;
  }

  function unlock() {
    var ctx = ensureContext();
    if (ctx && ctx.state === 'suspended' && ctx.resume) {
      try {
        ctx.resume();
      } catch (e) {}
    }
  }

  var _autoUnlockBound = false;
  function bindAutoUnlock() {
    if (_autoUnlockBound) return;
    _autoUnlockBound = true;
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && typeof api.onTouchStart === 'function') {
      var onceMini = function () { unlock(); };
      try { api.onTouchStart(onceMini); } catch (e) {}
      return;
    }
    if (typeof root.addEventListener === 'function') {
      var events = ['touchstart', 'pointerdown', 'mousedown', 'keydown'];
      var onFirst = function () {
        unlock();
        startBgmLoop();
        for (var i = 0; i < events.length; i++) {
          try { root.removeEventListener(events[i], onFirst, true); } catch (e) {}
        }
      };
      for (var i = 0; i < events.length; i++) {
        try { root.addEventListener(events[i], onFirst, { capture: true, passive: true }); } catch (e) {}
      }
    }
  }

  function isSfxOn() {
    return !NS.Storage || NS.Storage.get().settings.sfx !== false;
  }

  function isMusicOn() {
    return !NS.Storage || NS.Storage.get().settings.music !== false;
  }

  function playTone(freq, duration, type, gainVal, slideTo, delay) {
    if (!isSfxOn()) return;
    var ctx = ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime + (delay || 0);
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal || 0.12, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {}
  }

  function playBgmNote(freq, duration, type, gainVal) {
    if (!isMusicOn()) return;
    var ctx = ensureContext();
    if (!ctx || ctx.state === 'suspended') return;
    var now = ctx.currentTime;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal || 0.04, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {}
  }

  function playButton() {
    unlock();
    playTone(580, 0.07, 'triangle', 0.1, 760);
  }

  function playSummon() {
    unlock();
    playTone(340, 0.12, 'sine', 0.14, 680);
    playTone(520, 0.12, 'triangle', 0.1, 880, 0.06);
  }

  function playMerge(level) {
    unlock();
    var base = 440 + (level || 2) * 55;
    playTone(base, 0.11, 'triangle', 0.14);
    playTone(base * 1.25, 0.12, 'triangle', 0.14, null, 0.07);
    playTone(base * 1.5, 0.18, 'sine', 0.16, base * 1.65, 0.14);
  }

  function playShoot(foodId) {
    if (foodId === 'food_02') {
      playTone(720, 0.045, 'square', 0.04, 460);
    } else if (foodId === 'food_03') {
      playTone(480, 0.07, 'sine', 0.06, 360);
    } else if (foodId === 'food_12') {
      playTone(180, 0.18, 'sawtooth', 0.12, 70);
    } else {
      playTone(560, 0.055, 'triangle', 0.055, 380);
    }
  }

  function playHit() {
    playTone(220, 0.04, 'triangle', 0.04, 140);
  }

  function playCrit() {
    playTone(880, 0.09, 'square', 0.1, 1320);
    playTone(1180, 0.11, 'triangle', 0.09, 1560, 0.03);
  }

  function playFreeze() {
    playTone(980, 0.14, 'sine', 0.08, 1480);
  }

  function playBurn() {
    playTone(260, 0.08, 'sawtooth', 0.05, 190);
  }

  function playSpatula() {
    unlock();
    playTone(160, 0.24, 'sawtooth', 0.2, 55);
    playTone(420, 0.14, 'square', 0.12, 120, 0.02);
  }

  function playWokHei() {
    unlock();
    playTone(392, 0.14, 'sawtooth', 0.12);
    playTone(523, 0.14, 'sawtooth', 0.12, null, 0.08);
    playTone(659, 0.16, 'triangle', 0.15, null, 0.16);
    playTone(784, 0.26, 'triangle', 0.18, 920, 0.24);
  }

  function playSteal() {
    playTone(620, 0.12, 'sawtooth', 0.1, 310);
  }

  function playRecover() {
    playTone(523, 0.1, 'sine', 0.12);
    playTone(784, 0.18, 'triangle', 0.14, 1046, 0.08);
  }

  function playBossWarn() {
    playTone(220, 0.22, 'sawtooth', 0.16, 165);
    playTone(220, 0.22, 'sawtooth', 0.16, 165, 0.28);
    playTone(196, 0.28, 'sawtooth', 0.18, 130, 0.56);
  }

  function playBossAlarm() {
    playBossWarn();
  }

  function playLv5Celebration() {
    unlock();
    var notes = [523, 659, 784, 1046, 1318];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], 0.22, 'triangle', 0.15, notes[i] * 1.03, i * 0.08);
    }
  }

  function playWin() {
    var notes = [523, 659, 784, 1046];
    notes.forEach(function (n, idx) {
      playTone(n, 0.18, 'triangle', 0.14, null, idx * 0.11);
    });
  }

  function playFail() {
    var notes = [392, 349, 311, 261];
    notes.forEach(function (n, idx) {
      playTone(n, 0.2, 'sine', 0.12, n * 0.92, idx * 0.14);
    });
  }

  var MELODIES = {
    home: [523, 659, 784, 659, 587, 659, 523, 392],
    battle: [523, 523, 659, 784, 659, 587, 523, 659],
    wokhei: [659, 784, 880, 1046, 880, 784, 880, 1046],
    boss: [330, 392, 440, 392, 330, 294, 330, 440]
  };

  function setBgmMode(mode) {
    if (_bgmMode === mode && _bgmTimer) return;
    _bgmMode = mode || 'home';
    startBgmLoop();
  }

  function startBgmLoop() {
    if (_bgmTimer) {
      clearInterval(_bgmTimer);
      _bgmTimer = null;
    }
    if (typeof setInterval !== 'function' || (!root.AudioContext && !root.webkitAudioContext)) return;
    var intervalMs = _bgmMode === 'wokhei' ? 210 : (_bgmMode === 'boss' ? 240 : (_bgmMode === 'battle' ? 280 : 380));
    _bgmTimer = setInterval(function () {
      if (!isMusicOn()) return;
      var seq = MELODIES[_bgmMode] || MELODIES.home;
      var note = seq[_bgmStep % seq.length];
      _bgmStep++;
      playBgmNote(note, intervalMs / 1000 * 0.85, _bgmMode === 'boss' ? 'sawtooth' : 'triangle', 0.032);
      if (_bgmStep % 2 === 0) {
        playBgmNote(note * 0.5, intervalMs / 1000 * 0.7, 'sine', 0.025);
      }
    }, intervalMs);
  }

  function stopBgm() {
    if (_bgmTimer) {
      clearInterval(_bgmTimer);
      _bgmTimer = null;
    }
  }

  return {
    unlock: unlock,
    bindAutoUnlock: bindAutoUnlock,
    playButton: playButton,
    playSummon: playSummon,
    playMerge: playMerge,
    playShoot: playShoot,
    playHit: playHit,
    playCrit: playCrit,
    playFreeze: playFreeze,
    playBurn: playBurn,
    playSpatula: playSpatula,
    playWokHei: playWokHei,
    playSteal: playSteal,
    playRecover: playRecover,
    playBossWarn: playBossWarn,
    playBossAlarm: playBossAlarm,
    playLv5Celebration: playLv5Celebration,
    playWin: playWin,
    playFail: playFail,
    setBgmMode: setBgmMode,
    stopBgm: stopBgm
  };
});
