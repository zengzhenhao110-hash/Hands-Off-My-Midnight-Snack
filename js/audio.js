(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Audio = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS, root) {
  'use strict';

  var ALL_TRACKS = [
    'bgm_home', 'bgm_battle', 'bgm_boss',
    'sfx_button', 'sfx_summon', 'sfx_merge_1', 'sfx_merge_3', 'sfx_merge_5',
    'sfx_punch', 'sfx_arrow', 'sfx_cannon', 'sfx_magic',
    'sfx_crit', 'sfx_coin', 'sfx_spatula', 'sfx_boss_warn', 'sfx_wokhei',
    'sfx_win', 'sfx_fail', 'sfx_star', 'sfx_chest', 'sfx_card_flip', 'sfx_steal', 'sfx_recover'
  ];

  var _ctx = null;
  var _bgmTimer = null;
  var _bgmStep = 0;
  var _bgmMode = 'home'; // 'home' | 'battle' | 'wokhei' | 'boss'
  var _bgmPausedByHide = false;

  var _bufferCache = {};
  var _loadingTracks = {};
  var _lastSfxTs = {};
  var _webBgmSource = null;
  var _webBgmGain = null;
  var _webBgmTrack = '';
  var _miniBgm = null;
  var _miniBgmTrack = '';
  var _miniSfxPool = [];
  var _miniPoolIdx = 0;

  function getTrackSrc(name) {
    return 'assets/audio/' + name + '.mp3';
  }

  function isSfxOn() {
    return !NS.Storage || NS.Storage.get().settings.sfx !== false;
  }

  function isMusicOn() {
    return !NS.Storage || NS.Storage.get().settings.music !== false;
  }

  function ensureContext() {
    if (_ctx) return _ctx;
    var Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return null;
    try { _ctx = new Ctx(); } catch (e) { _ctx = null; }
    return _ctx;
  }

  function loadWebBuffer(name) {
    if (_bufferCache[name] || _loadingTracks[name]) return;
    if (typeof root.fetch !== 'function') return;
    var ctx = ensureContext();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') return;
    _loadingTracks[name] = true;
    try {
      root.fetch(getTrackSrc(name)).then(function (res) {
        if (!res || !res.ok) throw new Error('HTTP ' + (res && res.status));
        return res.arrayBuffer();
      }).then(function (buf) {
        return ctx.decodeAudioData(buf);
      }).then(function (decoded) {
        _bufferCache[name] = decoded;
        if ((name === 'bgm_home' || name === 'bgm_battle' || name === 'bgm_boss') && getTargetBgmTrack() === name) {
          startBgmLoop();
        }
      }).catch(function () {
        _loadingTracks[name] = false;
      });
    } catch (e) {
      _loadingTracks[name] = false;
    }
  }

  function preloadAllWeb() {
    if (NS.Platform && NS.Platform.getMiniGameApi()) return;
    for (var i = 0; i < ALL_TRACKS.length; i++) {
      loadWebBuffer(ALL_TRACKS[i]);
    }
  }

  function unlock() {
    var ctx = ensureContext();
    if (ctx && ctx.state === 'suspended' && ctx.resume) {
      try { ctx.resume(); } catch (e) {}
    }
    preloadAllWeb();
  }

  function pauseForBackground() {
    _bgmPausedByHide = true;
    if (_miniBgm && typeof _miniBgm.pause === 'function') {
      try { _miniBgm.pause(); } catch (e) {}
    }
    stopWebBgmSource();
    if (_bgmTimer) {
      clearInterval(_bgmTimer);
      _bgmTimer = null;
    }
  }

  function resumeFromBackground() {
    if (!_bgmPausedByHide) return;
    _bgmPausedByHide = false;
    if (!isMusicOn()) return;
    if (_miniBgm && typeof _miniBgm.play === 'function') {
      try { _miniBgm.play(); return; } catch (e) {}
    }
    startBgmLoop();
  }

  var _autoUnlockBound = false;
  function bindAutoUnlock() {
    if (_autoUnlockBound) return;
    _autoUnlockBound = true;
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api) {
      if (typeof api.onTouchStart === 'function') {
        try { api.onTouchStart(function () { unlock(); }); } catch (e) {}
      }
      if (typeof api.onHide === 'function') {
        try { api.onHide(pauseForBackground); } catch (e2) {}
      }
      if (typeof api.onShow === 'function') {
        try { api.onShow(resumeFromBackground); } catch (e3) {}
      }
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
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      try {
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) pauseForBackground();
          else resumeFromBackground();
        });
      } catch (e4) {}
    }
  }

  function isThrottled(name) {
    var now = Date.now();
    var minGap = name === 'sfx_arrow' ? 75 : 50;
    if (_lastSfxTs[name] && now - _lastSfxTs[name] < minGap) return true;
    _lastSfxTs[name] = now;
    return false;
  }

  function playMp3Sfx(name, opts) {
    if (!isSfxOn() || isThrottled(name)) return true;
    opts = opts || {};
    var rate = opts.rate || 1.0;

    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && typeof api.createInnerAudioContext === 'function') {
      try {
        if (_miniSfxPool.length < 6) {
          var inst = api.createInnerAudioContext();
          inst.volume = 0.65;
          _miniSfxPool.push(inst);
        }
        var ctxMini = _miniSfxPool[_miniPoolIdx % _miniSfxPool.length];
        _miniPoolIdx++;
        if (ctxMini.stop) try { ctxMini.stop(); } catch (e0) {}
        ctxMini.src = getTrackSrc(name);
        if (typeof ctxMini.playbackRate === 'number') ctxMini.playbackRate = rate;
        ctxMini.play();
        return true;
      } catch (e) {
        return false;
      }
    }

    var buf = _bufferCache[name];
    if (!buf) {
      loadWebBuffer(name);
      return false;
    }
    var ctx = ensureContext();
    if (!ctx || ctx.state === 'suspended') return false;
    try {
      var src = ctx.createBufferSource();
      var gain = ctx.createGain();
      src.buffer = buf;
      src.playbackRate.value = rate;
      gain.gain.value = opts.gain || 0.65;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return true;
    } catch (e2) {
      return false;
    }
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
    if (!playMp3Sfx('sfx_button')) playTone(580, 0.07, 'triangle', 0.1, 760);
  }

  function playSummon() {
    unlock();
    if (!playMp3Sfx('sfx_summon')) {
      playTone(340, 0.12, 'sine', 0.14, 680);
      playTone(520, 0.12, 'triangle', 0.1, 880, 0.06);
    }
  }

  function playMerge(level) {
    unlock();
    var lv = level || 2;
    var track = lv >= 5 ? 'sfx_merge_5' : (lv >= 3 ? 'sfx_merge_3' : 'sfx_merge_1');
    if (!playMp3Sfx(track)) {
      var base = 440 + lv * 55;
      playTone(base, 0.11, 'triangle', 0.14);
      playTone(base * 1.25, 0.12, 'triangle', 0.14, null, 0.07);
      playTone(base * 1.5, 0.18, 'sine', 0.16, base * 1.65, 0.14);
    }
  }

  function playShoot(foodId) {
    var track = 'sfx_punch';
    if (foodId === 'food_02' || foodId === 'food_08') track = 'sfx_arrow';
    else if (foodId === 'food_03' || foodId === 'food_12') track = 'sfx_cannon';
    else if (foodId === 'food_04' || foodId === 'food_06' || foodId === 'food_11') track = 'sfx_magic';
    if (playMp3Sfx(track, { gain: 0.42 })) return;

    if (foodId === 'food_02') playTone(720, 0.045, 'square', 0.04, 460);
    else if (foodId === 'food_03') playTone(480, 0.07, 'sine', 0.06, 360);
    else if (foodId === 'food_12') playTone(180, 0.18, 'sawtooth', 0.12, 70);
    else playTone(560, 0.055, 'triangle', 0.055, 380);
  }

  function playHit() {
    playTone(220, 0.04, 'triangle', 0.04, 140);
  }

  function playCrit() {
    if (!playMp3Sfx('sfx_crit', { gain: 0.55 })) {
      playTone(880, 0.09, 'square', 0.1, 1320);
      playTone(1180, 0.11, 'triangle', 0.09, 1560, 0.03);
    }
  }

  function playCoin() {
    if (!playMp3Sfx('sfx_coin', { gain: 0.55 })) {
      playTone(988, 0.07, 'sine', 0.1, 1318);
    }
  }

  function playStar(starIndex) {
    var rates = [1.0, 1.15, 1.32];
    var rate = rates[Math.max(0, Math.min(2, starIndex || 0))];
    if (!playMp3Sfx('sfx_star', { rate: rate })) {
      playTone(660 * rate, 0.14, 'triangle', 0.14, 880 * rate);
    }
  }

  function playChest() {
    unlock();
    if (!playMp3Sfx('sfx_chest')) {
      playTone(523, 0.12, 'triangle', 0.14, 784);
      playTone(784, 0.18, 'sine', 0.14, 1046, 0.09);
    }
  }

  function playCardFlip() {
    unlock();
    if (!playMp3Sfx('sfx_card_flip')) {
      playTone(440, 0.09, 'triangle', 0.1, 660);
    }
  }

  function playFreeze() {
    playTone(980, 0.14, 'sine', 0.08, 1480);
  }

  function playBurn() {
    playTone(260, 0.08, 'sawtooth', 0.05, 190);
  }

  function playSpatula() {
    unlock();
    if (!playMp3Sfx('sfx_spatula')) {
      playTone(160, 0.24, 'sawtooth', 0.2, 55);
      playTone(420, 0.14, 'square', 0.12, 120, 0.02);
    }
  }

  function playWokHei() {
    unlock();
    if (!playMp3Sfx('sfx_wokhei')) {
      playTone(392, 0.14, 'sawtooth', 0.12);
      playTone(523, 0.14, 'sawtooth', 0.12, null, 0.08);
      playTone(659, 0.16, 'triangle', 0.15, null, 0.16);
      playTone(784, 0.26, 'triangle', 0.18, 920, 0.24);
    }
  }

  function playSteal() {
    if (!playMp3Sfx('sfx_steal')) {
      playTone(620, 0.12, 'sawtooth', 0.1, 310);
    }
  }

  function playRecover() {
    if (!playMp3Sfx('sfx_recover')) {
      playTone(523, 0.1, 'sine', 0.12);
      playTone(784, 0.18, 'triangle', 0.14, 1046, 0.08);
    }
  }

  function playBossWarn() {
    if (!playMp3Sfx('sfx_boss_warn')) {
      playTone(220, 0.22, 'sawtooth', 0.16, 165);
      playTone(220, 0.22, 'sawtooth', 0.16, 165, 0.28);
      playTone(196, 0.28, 'sawtooth', 0.18, 130, 0.56);
    }
  }

  function playBossAlarm() {
    playBossWarn();
  }

  function playLv5Celebration() {
    unlock();
    if (!playMp3Sfx('sfx_merge_5')) {
      var notes = [523, 659, 784, 1046, 1318];
      for (var i = 0; i < notes.length; i++) {
        playTone(notes[i], 0.22, 'triangle', 0.15, notes[i] * 1.03, i * 0.08);
      }
    }
  }

  function playWin() {
    if (!playMp3Sfx('sfx_win')) {
      var notes = [523, 659, 784, 1046];
      notes.forEach(function (n, idx) {
        playTone(n, 0.18, 'triangle', 0.14, null, idx * 0.11);
      });
    }
  }

  function playFail() {
    if (!playMp3Sfx('sfx_fail')) {
      var notes = [392, 349, 311, 261];
      notes.forEach(function (n, idx) {
        playTone(n, 0.2, 'sine', 0.12, n * 0.92, idx * 0.14);
      });
    }
  }

  var MELODIES = {
    home: [523, 659, 784, 659, 587, 659, 523, 392],
    battle: [523, 523, 659, 784, 659, 587, 523, 659],
    wokhei: [659, 784, 880, 1046, 880, 784, 880, 1046],
    boss: [330, 392, 440, 392, 330, 294, 330, 440]
  };

  function getTargetBgmTrack() {
    if (_bgmMode === 'boss') return 'bgm_boss';
    if (_bgmMode === 'battle' || _bgmMode === 'wokhei') return 'bgm_battle';
    return 'bgm_home';
  }

  function stopWebBgmSource() {
    if (_webBgmSource) {
      try { _webBgmSource.stop(); } catch (e) {}
      _webBgmSource = null;
    }
    _webBgmTrack = '';
  }

  function setBgmMode(mode) {
    var nextMode = mode || 'home';
    if (_bgmMode === nextMode && (_bgmTimer || _webBgmSource || _miniBgm)) {
      if (_webBgmSource && _webBgmSource.playbackRate) {
        _webBgmSource.playbackRate.value = nextMode === 'wokhei' ? 1.12 : 1.0;
      }
      if (_miniBgm && typeof _miniBgm.playbackRate === 'number') {
        _miniBgm.playbackRate = nextMode === 'wokhei' ? 1.12 : 1.0;
      }
      return;
    }
    _bgmMode = nextMode;
    startBgmLoop();
  }

  function startBgmLoop() {
    if (_bgmPausedByHide || !isMusicOn()) {
      stopBgm();
      return;
    }
    var trackName = getTargetBgmTrack();
    var rate = _bgmMode === 'wokhei' ? 1.12 : 1.0;

    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && typeof api.createInnerAudioContext === 'function') {
      try {
        if (!_miniBgm) {
          _miniBgm = api.createInnerAudioContext();
          _miniBgm.loop = true;
          _miniBgm.volume = 0.35;
        }
        if (_miniBgmTrack !== trackName) {
          _miniBgmTrack = trackName;
          _miniBgm.src = getTrackSrc(trackName);
        }
        if (typeof _miniBgm.playbackRate === 'number') _miniBgm.playbackRate = rate;
        _miniBgm.play();
      } catch (e) {}
      return;
    }

    var buf = _bufferCache[trackName];
    var ctx = ensureContext();
    if (buf && ctx && ctx.state === 'running') {
      if (_bgmTimer) { clearInterval(_bgmTimer); _bgmTimer = null; }
      if (_webBgmTrack === trackName && _webBgmSource) {
        _webBgmSource.playbackRate.value = rate;
        return;
      }
      stopWebBgmSource();
      try {
        var src = ctx.createBufferSource();
        var gain = ctx.createGain();
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.value = rate;
        gain.gain.value = 0.32;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
        _webBgmSource = src;
        _webBgmGain = gain;
        _webBgmTrack = trackName;
        return;
      } catch (e2) {}
    } else {
      loadWebBuffer(trackName);
    }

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
    stopWebBgmSource();
    if (_miniBgm && typeof _miniBgm.pause === 'function') {
      try { _miniBgm.pause(); } catch (e) {}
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
    playCoin: playCoin,
    playStar: playStar,
    playChest: playChest,
    playCardFlip: playCardFlip,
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
