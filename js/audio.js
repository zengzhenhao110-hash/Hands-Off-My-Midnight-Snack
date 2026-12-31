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
    'bgm_ch1_fridge', 'bgm_ch2_stove', 'bgm_ch3_table', 'bgm_ch4_night',
    'bgm_ch5_izakaya', 'bgm_ch6_bbq', 'bgm_ch7_market', 'bgm_ch8_hotpot', 'bgm_endless',
    'bgm_showcase_3d', 'bgm_hotpot_lava',
    'bgm_hype_wok_rock', 'bgm_hype_arcade_rush', 'bgm_hype_guochao_drum',
    'bgm_fun_snack_party', 'bgm_fun_comedy_kitchen', 'bgm_fun_bubble_pop',
    'sfx_button', 'sfx_summon', 'sfx_merge_1', 'sfx_merge_3', 'sfx_merge_5', 'sfx_evolve_tier',
    'sfx_punch', 'sfx_arrow', 'sfx_cannon', 'sfx_magic', 'sfx_flame_roar', 'sfx_ice_chime', 'sfx_pizza_spin', 'sfx_blade_slash',
    'sfx_claw_snap', 'sfx_sizzle_grill', 'sfx_skewer_whoosh', 'sfx_bubble_poison', 'sfx_laser_charge',
    'sfx_frog_boing', 'sfx_oil_splash', 'sfx_shield_clang', 'sfx_portal_warp',
    'sfx_crit', 'sfx_coin', 'sfx_spatula', 'sfx_boss_warn', 'sfx_wokhei', 'sfx_combo_tier', 'sfx_synergy_boom',
    'sfx_win', 'sfx_fail', 'sfx_star', 'sfx_chest', 'sfx_card_flip', 'sfx_steal', 'sfx_recover',
    'sfx_step_patter', 'sfx_wing_flap', 'sfx_slime_squish', 'sfx_roll_rumble',
    'sfx_enemy_chomp', 'sfx_enemy_pounce', 'sfx_enemy_web_spit', 'sfx_boss_roar',
    'sfx_hit_thud', 'sfx_hit_burn', 'sfx_hit_freeze', 'sfx_enemy_flee',
    'sfx_shop_buy', 'sfx_upgrade_power', 'sfx_shop_coins_fly', 'sfx_error_buzz',
    'sfx_skin_neon', 'sfx_skin_frost', 'sfx_skin_dragon', 'sfx_skin_galaxy', 'sfx_skin_equip',
    'sfx_eskin_pirate', 'sfx_eskin_ninja', 'sfx_eskin_wealth', 'sfx_eskin_mecha', 'sfx_prop_break',
    'sfx_firework_pop', 'sfx_victory_fanfare', 'sfx_star_pop',
    'sfx_coin_scatter', 'sfx_coin_converge', 'sfx_slowmo_ko', 'sfx_debris_shatter',
    'sfx_model_rotate', 'sfx_model_zoom', 'sfx_broth_bubble', 'sfx_share_snap',
    'sfx_gacha_spin', 'sfx_gacha_jackpot', 'sfx_card_element',
    'sfx_name_engrave', 'sfx_praise_fanfare', 'sfx_tutorial_ding'
  ];

  var _ctx = null;
  var _bgmTimer = null;
  var _bgmStep = 0;
  var _bgmMode = 'home'; // 'home' | 'battle' | 'wokhei' | 'boss' | 'endless'
  var _bgmChapter = 1;
  var _bgmPausedByHide = false;

  var CHAPTER_BGM_MAP = {
    1: 'bgm_ch1_fridge',
    2: 'bgm_ch2_stove',
    3: 'bgm_ch3_table',
    4: 'bgm_ch4_night',
    5: 'bgm_ch5_izakaya',
    6: 'bgm_ch6_bbq',
    7: 'bgm_ch7_market',
    8: 'bgm_ch8_hotpot'
  };

  var _bufferCache = {};
  var _bufferState = {};
  var _lastSfxTs = {};
  var _sfxPerKeyActive = {};
  var _sfxGlobalActive = 0;
  var _sfxWindowStart = 0;
  var _sfxWindowCount = 0;
  var _audioPreloadStarted = false;
  var _webBgmSource = null;
  var _webBgmGain = null;
  var _webBgmDuckGain = null;
  var _webBgmFilter = null;
  var _webBgmTrack = '';
  var _miniBgm = null;
  var _miniBgmTrack = '';
  var _miniSfxPool = [];
  var _miniPoolIdx = 0;
  var _fileBgm = null;
  var _fileBgmTrack = '';
  var _fileSfxPool = [];
  var _fileSfxIdx = 0;
  var _duckGain = 1.0;
  var _duckTimer = null;
  var _duckRestoreTimer = null;
  var _adaptiveIntensity = 0;
  var _baseBgmVol = 0.35;
  var _mutedMemory = false;

  function isHttpWeb() {
    return Boolean(root.location && (root.location.protocol === 'http:' || root.location.protocol === 'https:'));
  }

  function isFileWeb() {
    return Boolean(root.location && root.location.protocol === 'file:' && typeof root.Audio === 'function');
  }

  function getTrackSrc(name) {
    if (NS.Config && NS.Config.SubpackageAudio && NS.Config.SubpackageAudio[name]) {
      return NS.Config.SubpackageAudio[name];
    }
    return 'assets/audio/' + name + '.mp3';
  }

  function computeSpatialPan(x) {
    if (typeof x !== 'number' || isNaN(x)) return 0;
    var pan = ((x - 375) / 375) * 0.65;
    return Math.max(-0.65, Math.min(0.65, pan));
  }

  function extractCoordX(xOrMeta) {
    if (typeof xOrMeta === 'number') return xOrMeta;
    if (xOrMeta && typeof xOrMeta.x === 'number') return xOrMeta.x;
    return undefined;
  }

  function isMuted() {
    if (NS.Storage && NS.Storage.get) {
      var st = NS.Storage.get().settings;
      return Boolean(st && st.muted);
    }
    return _mutedMemory;
  }

  function setMuted(flag) {
    var next = Boolean(flag);
    _mutedMemory = next;
    if (NS.Storage && NS.Storage.get) {
      var s = NS.Storage.get();
      if (!s.settings) s.settings = {};
      s.settings.muted = next;
      if (NS.Storage.save) NS.Storage.save({ reason: 'mute' });
    }
    if (next) {
      stopBgm();
    } else if (!_bgmPausedByHide && isMusicOn()) {
      startBgmLoop();
    }
    return next;
  }

  function toggleMute() {
    return setMuted(!isMuted());
  }

  function isSfxOn() {
    return !isMuted() && (!NS.Storage || NS.Storage.get().settings.sfx !== false);
  }

  function isMusicOn() {
    return !isMuted() && (!NS.Storage || NS.Storage.get().settings.music !== false);
  }

  function getDuckGain() {
    return _duckGain;
  }

  function getAdaptiveIntensity() {
    return _adaptiveIntensity;
  }

  function ensureContext() {
    if (_ctx) return _ctx;
    var Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return null;
    try { _ctx = new Ctx(); } catch (e) { _ctx = null; }
    return _ctx;
  }

  function getBufferState(name) {
    if (_bufferCache[name]) return 'loaded';
    return _bufferState[name] || 'idle';
  }

  function loadWebBuffer(name) {
    if (!isHttpWeb()) return;
    var state = _bufferState[name] || 'idle';
    if (state !== 'idle' || _bufferCache[name]) return;
    if (typeof root.fetch !== 'function') return;
    var ctx = ensureContext();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') return;
    _bufferState[name] = 'loading';
    try {
      root.fetch(getTrackSrc(name)).then(function (res) {
        if (!res || !res.ok) throw new Error('HTTP ' + (res && res.status));
        return res.arrayBuffer();
      }).then(function (buf) {
        return ctx.decodeAudioData(buf);
      }).then(function (decoded) {
        _bufferCache[name] = decoded;
        _bufferState[name] = 'loaded';
        if (name.indexOf('bgm_') === 0 && getTargetBgmTrack() === name) {
          startBgmLoop();
        }
      }).catch(function () {
        _bufferState[name] = 'failed';
      });
    } catch (e) {
      _bufferState[name] = 'failed';
    }
  }

  var CORE_TRACKS = ['bgm_home', 'sfx_button', 'sfx_summon', 'sfx_merge_1', 'sfx_punch'];

  function preloadAllWeb() {
    if ((NS.Platform && NS.Platform.getMiniGameApi()) || !isHttpWeb()) return;
    if (_audioPreloadStarted) return;
    _audioPreloadStarted = true;
    for (var i = 0; i < CORE_TRACKS.length; i++) {
      loadWebBuffer(CORE_TRACKS[i]);
    }
    var rest = [];
    for (var j = 0; j < ALL_TRACKS.length; j++) {
      if (CORE_TRACKS.indexOf(ALL_TRACKS[j]) === -1) rest.push(ALL_TRACKS[j]);
    }
    if (typeof setTimeout !== 'function') return;
    var idx = 0;
    function loadNextBatch() {
      if (idx >= rest.length) return;
      loadWebBuffer(rest[idx++]);
      if (idx < rest.length) loadWebBuffer(rest[idx++]);
      if (idx < rest.length) setTimeout(loadNextBatch, 180);
    }
    setTimeout(loadNextBatch, 220);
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
    if (_fileBgm && typeof _fileBgm.pause === 'function') {
      try { _fileBgm.pause(); } catch (eF) {}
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
    if (_fileBgm && typeof _fileBgm.play === 'function') {
      try {
        var fp = _fileBgm.play();
        if (fp && typeof fp.catch === 'function') fp.catch(function () {});
        return;
      } catch (eF) {}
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

  var WALK_SFX = { sfx_step_patter: 1, sfx_wing_flap: 1, sfx_slime_squish: 1, sfx_roll_rumble: 1 };
  var HIT_SFX = { sfx_hit_thud: 1, sfx_hit_burn: 1, sfx_hit_freeze: 1, sfx_shield_clang: 1 };
  var HIGH_PRIORITY_SFX = {
    sfx_spatula: 1, sfx_crit: 1, sfx_boss_warn: 1, sfx_boss_roar: 1, sfx_kill_pop: 1,
    sfx_star_pop: 1, sfx_merge_5: 1, sfx_evolve_tier: 1, sfx_win: 1, sfx_victory_fanfare: 1,
    sfx_synergy_boom: 1, sfx_slowmo_ko: 1, sfx_gacha_jackpot: 1, sfx_praise_fanfare: 1
  };
  var PRIORITY_UI_SFX = {
    sfx_shop_buy: 1, sfx_upgrade_power: 1, sfx_shop_coins_fly: 1, sfx_error_buzz: 1,
    sfx_firework_pop: 1, sfx_coin_scatter: 1, sfx_coin_converge: 1, sfx_debris_shatter: 1,
    sfx_gacha_spin: 1, sfx_card_element: 1, sfx_prop_break: 1
  };
  var MAX_CHANNELS_PER_KEY = 4;

  function isThrottled(name, customMinGap) {
    var now = Date.now();
    var isHigh = Boolean(HIGH_PRIORITY_SFX[name]);
    var minGap = customMinGap !== undefined ? customMinGap : (WALK_SFX[name] ? 130 : (isHigh ? 50 : 50));
    if (!isHigh && _lastSfxTs[name] && now - _lastSfxTs[name] < minGap) return true;
    if (isHigh && _lastSfxTs[name] && now - _lastSfxTs[name] < 30) return true;
    var activeForKey = _sfxPerKeyActive[name] || 0;
    if (!isHigh && activeForKey >= MAX_CHANNELS_PER_KEY) return true;
    if (isHigh || PRIORITY_UI_SFX[name]) {
      _lastSfxTs[name] = now;
      return false;
    }
    if (now - _sfxWindowStart > 60) {
      _sfxWindowStart = now;
      _sfxWindowCount = 0;
    }
    if (_sfxWindowCount >= 6) return true;
    _sfxWindowCount++;
    _lastSfxTs[name] = now;
    return false;
  }

  function acquireChannel(name, releaseMs) {
    _sfxPerKeyActive[name] = (_sfxPerKeyActive[name] || 0) + 1;
    _sfxGlobalActive++;
    var released = false;
    var release = function () {
      if (released) return;
      released = true;
      _sfxPerKeyActive[name] = Math.max(0, (_sfxPerKeyActive[name] || 1) - 1);
      _sfxGlobalActive = Math.max(0, _sfxGlobalActive - 1);
    };
    if (typeof setTimeout === 'function') {
      setTimeout(release, releaseMs || 380);
    }
    return release;
  }

  function computePitchRate(baseRate, pitchJitter) {
    var b = baseRate || 1.0;
    if (!pitchJitter || pitchJitter <= 0) return b;
    return b * (1 + (Math.random() * 2 - 1) * pitchJitter);
  }

  function getAudioPoolStats() {
    return {
      maxPerKey: MAX_CHANNELS_PER_KEY,
      minCooldownMs: 50,
      activeGlobal: _sfxGlobalActive,
      activeByKey: Object.assign({}, _sfxPerKeyActive),
      highPriorityKeys: Object.keys(HIGH_PRIORITY_SFX)
    };
  }

  function playMp3Sfx(name, opts) {
    opts = opts || {};
    if (!isSfxOn() || isThrottled(name, opts.minGap)) return true;
    var rate = computePitchRate(opts.rate || 1.0, opts.pitchJitter || 0);
    var pan = (typeof opts.x === 'number') ? computeSpatialPan(opts.x) : 0;
    var gainVal = opts.gain !== undefined ? opts.gain : 0.65;
    if (WALK_SFX[name] && Math.abs(pan) > 0.35) {
      gainVal *= 0.85; // 15% edge attenuation for non-core walk SFX
    }
    var release = acquireChannel(name, 420);

    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && typeof api.createInnerAudioContext === 'function') {
      try {
        if (_miniSfxPool.length < 8) {
          var inst = api.createInnerAudioContext();
          inst.volume = gainVal;
          if (typeof inst.onError === 'function') {
            inst.onError(function () { release(); });
          }
          if (typeof inst.onEnded === 'function') {
            inst.onEnded(function () { release(); });
          }
          _miniSfxPool.push(inst);
        }
        var ctxMini = _miniSfxPool[_miniPoolIdx % _miniSfxPool.length];
        _miniPoolIdx++;
        if (ctxMini.stop) try { ctxMini.stop(); } catch (e0) {}
        ctxMini.volume = gainVal;
        ctxMini.src = getTrackSrc(name);
        if (typeof ctxMini.playbackRate === 'number') ctxMini.playbackRate = rate;
        ctxMini.play();
        return true;
      } catch (e) {
        release();
        return false;
      }
    }

    if (isFileWeb()) {
      try {
        if (_fileSfxPool.length < 6) {
          var fInst = new root.Audio();
          fInst.volume = gainVal;
          _fileSfxPool.push(fInst);
        }
        var fEl = _fileSfxPool[_fileSfxIdx % _fileSfxPool.length];
        _fileSfxIdx++;
        fEl.volume = gainVal;
        fEl.src = getTrackSrc(name);
        if (typeof fEl.playbackRate === 'number') fEl.playbackRate = rate;
        var fPlay = fEl.play();
        if (fPlay && typeof fPlay.catch === 'function') fPlay.catch(function () {});
        return true;
      } catch (eFile) {
        release();
        return false;
      }
    }

    var buf = _bufferCache[name];
    if (!buf) {
      loadWebBuffer(name);
      release();
      return false;
    }
    var ctx = ensureContext();
    if (!ctx || ctx.state === 'suspended') {
      release();
      return false;
    }
    try {
      var src = ctx.createBufferSource();
      var gain = ctx.createGain();
      src.buffer = buf;
      src.playbackRate.value = rate;
      gain.gain.value = gainVal;
      src.onended = release;
      src.connect(gain);
      if (typeof ctx.createStereoPanner === 'function') {
        var panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      src.start(0);
      return true;
    } catch (e2) {
      release();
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
    var track = lv >= 5 ? 'sfx_merge_5' : (lv === 3 ? 'sfx_merge_3' : (lv === 2 || lv === 4 ? 'sfx_evolve_tier' : 'sfx_merge_1'));
    if (!playMp3Sfx(track)) {
      var base = 440 + lv * 55;
      playTone(base, 0.11, 'triangle', 0.14);
      playTone(base * 1.25, 0.12, 'triangle', 0.14, null, 0.07);
      playTone(base * 1.5, 0.18, 'sine', 0.16, base * 1.65, 0.14);
    }
  }

  function playShoot(foodId, skinOrOpts) {
    var isObj = Boolean(skinOrOpts && typeof skinOrOpts === 'object');
    var skinId = isObj ? skinOrOpts.skinId : skinOrOpts;
    var x = isObj ? skinOrOpts.x : undefined;
    var isHeavy = isObj && Boolean(skinOrOpts.isHeavy || skinOrOpts.isCrit || foodId === 'food_12' || foodId === 'food_15' || foodId === 'food_18');
    var effSkin = skinId || (NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(foodId) : 'default');
    if (isHeavy && isSfxOn() && typeof setTimeout === 'function') {
      setTimeout(function () {
        if (!isSfxOn()) return;
        if (!playMp3Sfx('sfx_arrow', { gain: 0.22, rate: 1.35, pitchJitter: 0.10, x: x, minGap: 60 })) {
          playTone(1450, 0.032, 'triangle', 0.055, 760);
        }
      }, 50);
    }
    if (effSkin && effSkin !== 'default') {
      if (playMp3Sfx('sfx_skin_' + effSkin, { gain: 0.45, pitchJitter: 0.09, x: x })) return;
    }
    var trackMap = {
      food_01: 'sfx_punch', food_02: 'sfx_arrow', food_03: 'sfx_magic', food_04: 'sfx_cannon',
      food_05: 'sfx_flame_roar', food_06: 'sfx_ice_chime', food_07: 'sfx_pizza_spin', food_08: 'sfx_blade_slash',
      food_09: 'sfx_magic', food_10: 'sfx_blade_slash', food_11: 'sfx_magic', food_12: 'sfx_cannon',
      food_13: 'sfx_claw_snap', food_14: 'sfx_sizzle_grill', food_15: 'sfx_skewer_whoosh',
      food_16: 'sfx_bubble_poison', food_17: 'sfx_ice_chime', food_18: 'sfx_laser_charge'
    };
    var track = trackMap[foodId] || 'sfx_punch';
    if (playMp3Sfx(track, { gain: 0.42, pitchJitter: 0.09, x: x })) return;

    if (foodId === 'food_02') playTone(720, 0.045, 'square', 0.04, 460);
    else if (foodId === 'food_03') playTone(480, 0.07, 'sine', 0.06, 360);
    else if (foodId === 'food_12') playTone(180, 0.18, 'sawtooth', 0.12, 70);
    else playTone(560, 0.055, 'triangle', 0.055, 380);
  }

  function playHitKind(kind, xOrMeta) {
    var x = extractCoordX(xOrMeta);
    var track = kind === 'shield' ? 'sfx_shield_clang' : (kind === 'freeze' || kind === 'ice' ? 'sfx_hit_freeze' : (kind === 'burn' || kind === 'poison' ? 'sfx_hit_burn' : 'sfx_hit_thud'));
    if (playMp3Sfx(track, { gain: 0.45, pitchJitter: 0.09, x: x })) return;
    if (kind === 'shield') playTone(920, 0.08, 'square', 0.08, 620);
    else if (kind === 'freeze' || kind === 'ice') playTone(980, 0.12, 'sine', 0.07, 1480);
    else if (kind === 'burn' || kind === 'poison') playTone(260, 0.07, 'sawtooth', 0.05, 190);
    else playTone(220, 0.04, 'triangle', 0.04, 140);
  }

  function playHit(xOrMeta) {
    playHitKind('phys', xOrMeta);
  }

  function playEnemyWalk(kind, xOrMeta) {
    var x = extractCoordX(xOrMeta);
    var track = kind === 'fly' ? 'sfx_wing_flap' : (kind === 'slime' ? 'sfx_slime_squish' : (kind === 'roll' ? 'sfx_roll_rumble' : 'sfx_step_patter'));
    if (playMp3Sfx(track, { gain: 0.34, pitchJitter: 0.09, x: x })) return;
    if (kind === 'fly') playTone(460, 0.04, 'sine', 0.03, 540);
    else if (kind === 'slime') playTone(190, 0.06, 'sine', 0.035, 130);
    else if (kind === 'roll') playTone(120, 0.07, 'triangle', 0.04, 95);
    else playTone(280, 0.03, 'triangle', 0.025, 220);
  }

  function playEnemyAttack(kind) {
    var track = kind === 'pounce' ? 'sfx_enemy_pounce' : (kind === 'web' || kind === 'ink' ? 'sfx_enemy_web_spit' : (kind === 'boss_roar' ? 'sfx_boss_roar' : 'sfx_enemy_chomp'));
    if (playMp3Sfx(track, { gain: kind === 'boss_roar' ? 0.72 : 0.50 })) return;
    if (kind === 'boss_roar') playTone(150, 0.34, 'sawtooth', 0.18, 85);
    else if (kind === 'pounce') playTone(420, 0.12, 'sawtooth', 0.10, 210);
    else if (kind === 'web' || kind === 'ink') playTone(640, 0.09, 'sine', 0.07, 320);
    else playTone(240, 0.08, 'square', 0.08, 160);
  }

  function playEnemyFlee() {
    if (!playMp3Sfx('sfx_enemy_flee', { gain: 0.48, pitchJitter: 0.09 })) {
      playTone(540, 0.14, 'triangle', 0.10, 860);
    }
  }

  function playShopBuy() {
    unlock();
    if (!playMp3Sfx('sfx_shop_buy', { gain: 0.65 })) {
      playTone(587, 0.09, 'triangle', 0.12, 880);
      playTone(880, 0.14, 'sine', 0.12, 1175, 0.06);
    }
  }

  function playUpgradePower() {
    unlock();
    if (!playMp3Sfx('sfx_upgrade_power', { gain: 0.68 })) {
      playTone(523, 0.1, 'triangle', 0.12);
      playTone(659, 0.1, 'triangle', 0.12, null, 0.06);
      playTone(784, 0.16, 'sine', 0.15, 1046, 0.12);
    }
  }

  function playShopCoinsFly() {
    if (!playMp3Sfx('sfx_shop_coins_fly', { gain: 0.55 })) {
      playTone(1046, 0.07, 'sine', 0.08, 1568);
    }
  }

  function playErrorBuzz() {
    unlock();
    if (!playMp3Sfx('sfx_error_buzz', { gain: 0.58 })) {
      playTone(170, 0.14, 'sawtooth', 0.12, 125);
    }
  }

  function playFoodSkinSfx(skinId) {
    unlock();
    var sk = skinId || 'neon';
    if (sk === 'default') return playButton();
    if (!playMp3Sfx('sfx_skin_' + sk, { gain: 0.65 })) {
      var freqMap = { neon: 740, frost: 920, dragon: 440, galaxy: 660 };
      playTone(freqMap[sk] || 600, 0.16, 'triangle', 0.14, (freqMap[sk] || 600) * 1.25);
    }
  }

  function playEnemySkinSfx(skinId) {
    unlock();
    var sk = skinId || 'pirate';
    if (sk === 'default') return;
    if (!playMp3Sfx('sfx_eskin_' + sk, { gain: 0.62 })) {
      var freqMap = { pirate: 520, ninja: 780, wealth: 880, mecha: 310 };
      playTone(freqMap[sk] || 500, 0.14, 'sine', 0.12, (freqMap[sk] || 500) * 1.2);
    }
  }

  function playSkinEquip() {
    unlock();
    if (!playMp3Sfx('sfx_skin_equip', { gain: 0.68 })) {
      playTone(587, 0.08, 'triangle', 0.12);
      playTone(880, 0.14, 'sine', 0.14, 1175, 0.06);
    }
  }

  function playPropBreak(xOrMeta) {
    unlock();
    var x = extractCoordX(xOrMeta);
    if (!playMp3Sfx('sfx_prop_break', { gain: 0.68, pitchJitter: 0.09, x: x })) {
      playTone(280, 0.08, 'square', 0.14, 120);
      playTone(920, 0.12, 'sine', 0.12, 1320, 0.06);
    }
  }

  function playCrit(xOrMeta) {
    var x = extractCoordX(xOrMeta);
    if (!playMp3Sfx('sfx_crit', { gain: 0.58, pitchJitter: 0.09, x: x })) {
      playTone(880, 0.09, 'square', 0.1, 1320);
      playTone(1180, 0.11, 'triangle', 0.09, 1560, 0.03);
    }
  }

  function playKillPop(isEliteOrBoss, xOrMeta) {
    var x = extractCoordX(xOrMeta);
    if (isEliteOrBoss) {
      duckBgm(0.45, 4);
      if (!playMp3Sfx('sfx_star_pop', { gain: 0.72, rate: 0.92, pitchJitter: 0.09, x: x })) {
        playTone(420, 0.12, 'triangle', 0.16, 980);
        playTone(680, 0.16, 'sine', 0.14, 1420, 0.04);
      }
      return;
    }
    if (!playMp3Sfx('sfx_star_pop', { gain: 0.56, rate: 1.24, pitchJitter: 0.09, x: x })) {
      playTone(620, 0.08, 'sine', 0.12, 1280);
    }
  }

  function playCoin(xOrMeta) {
    var x = extractCoordX(xOrMeta);
    if (!playMp3Sfx('sfx_coin', { gain: 0.55, pitchJitter: 0.09, x: x })) {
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
    playHitKind('freeze');
  }

  function playBurn() {
    playHitKind('burn');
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

  function playFireworkPop() {
    unlock();
    var rate = 0.95 + Math.random() * 0.13;
    if (!playMp3Sfx('sfx_firework_pop', { rate: rate, gain: 0.7 })) {
      playTone(420, 0.12, 'triangle', 0.12, 980);
      playTone(1040, 0.18, 'sine', 0.1, 1480, 0.06);
    }
  }

  function playVictoryFanfare() {
    unlock();
    if (!playMp3Sfx('sfx_victory_fanfare', { gain: 0.75 })) {
      var notes = [523, 659, 784, 1046];
      notes.forEach(function (n, idx) {
        playTone(n, 0.2, 'triangle', 0.15, n * 1.02, idx * 0.09);
      });
    }
  }

  function playStarPop(starIdx) {
    unlock();
    var rates = [1.00, 1.18, 1.38];
    var rate = rates[Math.max(0, Math.min(2, starIdx || 0))];
    if (!playMp3Sfx('sfx_star_pop', { rate: rate, gain: 0.72, minGap: 40 })) {
      playTone(660 * rate, 0.15, 'triangle', 0.14, 920 * rate);
    }
  }

  function playCoinTick(stepIdx) {
    unlock();
    var idx = Math.max(0, stepIdx || 0);
    var rate = Math.min(1.65, 1.00 + idx * 0.045);
    if (!playMp3Sfx('sfx_coin', { rate: rate, gain: 0.48, minGap: 20 })) {
      playTone(880 * rate, 0.06, 'sine', 0.09, 1180 * rate);
    }
  }

  function playCoinScatter() {
    unlock();
    if (!playMp3Sfx('sfx_coin_scatter', { gain: 0.62, minGap: 40 })) {
      playTone(740, 0.09, 'triangle', 0.12, 1180);
    }
  }

  function playCoinConverge() {
    unlock();
    if (!playMp3Sfx('sfx_coin_converge', { gain: 0.70, minGap: 40 })) {
      playTone(880, 0.12, 'triangle', 0.14, 1320);
      playTone(1320, 0.16, 'sine', 0.14, 1760, 0.05);
    }
  }

  function playSlowmoKo() {
    unlock();
    if (!playMp3Sfx('sfx_slowmo_ko', { gain: 0.76, minGap: 80 })) {
      playTone(220, 0.35, 'sawtooth', 0.16, 75);
      playTone(880, 0.25, 'sine', 0.12, 440, 0.05);
    }
  }

  function playDebrisShatter() {
    if (!playMp3Sfx('sfx_debris_shatter', { gain: 0.56, minGap: 55 })) {
      playTone(320, 0.08, 'square', 0.11, 140);
      playTone(620, 0.07, 'triangle', 0.09, 280, 0.03);
    }
  }

  function playModelRotate() {
    unlock();
    if (!playMp3Sfx('sfx_model_rotate', { gain: 0.46, minGap: 60 })) {
      playTone(420, 0.04, 'triangle', 0.08, 560);
    }
  }

  function playModelZoom() {
    unlock();
    if (!playMp3Sfx('sfx_model_zoom', { gain: 0.58, minGap: 70 })) {
      playTone(660, 0.09, 'sine', 0.11, 1120);
    }
  }

  function playBrothBubble() {
    if (!playMp3Sfx('sfx_broth_bubble', { gain: 0.34, minGap: 450 })) {
      playTone(260, 0.08, 'sine', 0.05, 420);
    }
  }

  function playShareSnap() {
    unlock();
    if (!playMp3Sfx('sfx_share_snap', { gain: 0.68, minGap: 100 })) {
      playTone(920, 0.06, 'triangle', 0.12, 1380);
      playTone(1380, 0.12, 'sine', 0.11, 1760, 0.05);
    }
  }

  function playGachaSpin() {
    unlock();
    if (!playMp3Sfx('sfx_gacha_spin', { gain: 0.72, minGap: 80 })) {
      playTone(360, 0.08, 'triangle', 0.12, 520);
      playTone(520, 0.12, 'triangle', 0.12, 780, 0.08);
    }
  }

  function playGachaJackpot() {
    unlock();
    if (!playMp3Sfx('sfx_gacha_jackpot', { gain: 0.78, minGap: 80 })) {
      playTone(523, 0.12, 'triangle', 0.15, 784);
      playTone(784, 0.16, 'sine', 0.16, 1046, 0.09);
      playTone(1046, 0.24, 'sine', 0.16, 1568, 0.18);
    }
  }

  function playCardElement() {
    unlock();
    if (!playMp3Sfx('sfx_card_element', { gain: 0.66, minGap: 60 })) {
      playTone(480, 0.09, 'triangle', 0.11, 740);
    }
  }

  function playTutorialDing() {
    unlock();
    if (!playMp3Sfx('sfx_tutorial_ding', { gain: 0.72, minGap: 80 })) {
      playTone(660, 0.09, 'sine', 0.12, 880);
      playTone(880, 0.14, 'sine', 0.12, 1175, 0.07);
    }
  }

  function playNameEngrave() {
    unlock();
    if (!playMp3Sfx('sfx_name_engrave', { gain: 0.80, minGap: 120 })) {
      playTone(220, 0.15, 'triangle', 0.16, 110);
      playTone(523, 0.16, 'sine', 0.14, 784, 0.1);
      playTone(1046, 0.25, 'sine', 0.14, 1318, 0.2);
    }
  }

  function playPraiseFanfare() {
    unlock();
    if (!playMp3Sfx('sfx_praise_fanfare', { gain: 0.80, minGap: 120 })) {
      playTone(523, 0.12, 'triangle', 0.15, 659);
      playTone(659, 0.12, 'triangle', 0.15, 784, 0.1);
      playTone(784, 0.28, 'sine', 0.17, 1046, 0.2);
    }
  }

  function playSynergyBoom() {
    unlock();
    if (!playMp3Sfx('sfx_synergy_boom', { gain: 0.78, minGap: 140 })) {
      playTone(392, 0.14, 'triangle', 0.14, 587);
      playTone(587, 0.20, 'sine', 0.14, 784, 0.08);
    }
  }

  function playComboTier() {
    unlock();
    if (!playMp3Sfx('sfx_combo_tier', { gain: 0.75, minGap: 180 })) {
      playTone(523, 0.10, 'triangle', 0.12, 784);
      playTone(784, 0.16, 'sine', 0.13, 1046, 0.06);
    }
  }

  function playOilSplash() {
    unlock();
    if (!playMp3Sfx('sfx_oil_splash', { gain: 0.56, minGap: 180 })) {
      playTone(180, 0.12, 'sawtooth', 0.08, 95);
    }
  }

  function playPortalWarp() {
    unlock();
    if (!playMp3Sfx('sfx_portal_warp', { gain: 0.68, minGap: 150 })) {
      playTone(320, 0.18, 'sine', 0.11, 880);
      playTone(640, 0.14, 'triangle', 0.08, 220, 0.06);
    }
  }

  function playFrogBoing() {
    unlock();
    if (!playMp3Sfx('sfx_frog_boing', { gain: 0.52, minGap: 240 })) {
      playTone(210, 0.12, 'sine', 0.10, 420);
    }
  }

  var HOME_THEME_BGM_MAP = {
    home_snow_oden: 'bgm_home',
    home_night_market: 'bgm_ch7_market',
    home_sakura_izakaya: 'bgm_ch5_izakaya',
    home_hotpot_hall: 'bgm_ch8_hotpot',
    home_bbq_roof: 'bgm_ch6_bbq',
    home_fridge_lab: 'bgm_ch1_fridge'
  };
  var _fadeTimer = null;

  function clearFadeTimer() {
    if (_fadeTimer) {
      try { clearInterval(_fadeTimer); } catch (e) {}
      _fadeTimer = null;
    }
  }

  function fadeSwitchSimplePlayer(player, nextSrc, rate, targetVol, onDone) {
    clearFadeTimer();
    var step = 0;
    var steps = 6;
    var startVol = (typeof player.volume === 'number') ? player.volume : targetVol;
    if (typeof setInterval !== 'function') {
      try {
        player.src = nextSrc;
        if (typeof player.playbackRate === 'number') player.playbackRate = rate;
        player.volume = targetVol;
        var p0 = player.play();
        if (p0 && typeof p0.catch === 'function') p0.catch(function () {});
      } catch (e0) {}
      if (onDone) onDone();
      return;
    }
    _fadeTimer = setInterval(function () {
      step++;
      try {
        if (step <= 3) {
          player.volume = Math.max(0.01, startVol * (1 - step / 3));
        } else if (step === 4) {
          player.src = nextSrc;
          if (typeof player.playbackRate === 'number') player.playbackRate = rate;
          player.volume = targetVol * 0.25;
          var pr = player.play();
          if (pr && typeof pr.catch === 'function') pr.catch(function () {});
        } else {
          player.volume = Math.min(targetVol, targetVol * ((step - 3) / 3));
        }
      } catch (ef) {}
      if (step >= steps) {
        clearFadeTimer();
        try { player.volume = targetVol; } catch (ef2) {}
        if (onDone) onDone();
      }
    }, 50);
  }

  function cycleNextBgm(category) {
    unlock();
    var catalog = (NS.Config && NS.Config.BGM_CATALOG) || [];
    var pool = [];
    for (var i = 0; i < catalog.length; i++) {
      var item = catalog[i];
      if (!item || item.id === 'auto') continue;
      if (category && category !== 'all' && item.category !== category) continue;
      pool.push(item);
    }
    if (pool.length === 0) return null;
    var cur = getTargetBgmTrack();
    var idx = -1;
    for (var j = 0; j < pool.length; j++) {
      if (pool[j].id === cur) { idx = j; break; }
    }
    var next = pool[(idx + 1) % pool.length];
    setUserBgmTrack(next.id);
    return next;
  }

  function play(name, opts) {
    if (!name) return false;
    return playMp3Sfx(name, opts || {});
  }

  var MELODIES = {
    home: [523, 659, 784, 659, 587, 659, 523, 392],
    battle: [523, 523, 659, 784, 659, 587, 523, 659],
    wokhei: [659, 784, 880, 1046, 880, 784, 880, 1046],
    boss: [330, 392, 440, 392, 330, 294, 330, 440],
    endless: [587, 659, 784, 880, 784, 659, 587, 523],
    showcase: [440, 523, 659, 587, 523, 440, 392, 440]
  };

  function getTargetBgmTrack() {
    var settings = (NS.Storage && NS.Storage.get().settings) || {};
    var userTrack = settings.bgmTrack || 'auto';
    if (userTrack && userTrack !== 'auto' && ALL_TRACKS.indexOf(userTrack) !== -1) {
      return userTrack;
    }
    if (_bgmMode === 'showcase') return 'bgm_showcase_3d';
    if (_bgmMode === 'boss') return 'bgm_boss';
    if (_bgmMode === 'endless') return 'bgm_endless';
    if (_bgmMode === 'wokhei') return 'bgm_hotpot_lava';
    if (_bgmMode === 'battle') {
      return CHAPTER_BGM_MAP[_bgmChapter] || 'bgm_battle';
    }
    if (_bgmMode === 'home') {
      var homeTheme = settings.homeBgTheme || 'auto';
      if (homeTheme && homeTheme !== 'auto' && HOME_THEME_BGM_MAP[homeTheme]) {
        return HOME_THEME_BGM_MAP[homeTheme];
      }
      if (_bgmChapter === 1) return 'bgm_home';
      return CHAPTER_BGM_MAP[_bgmChapter] || 'bgm_home';
    }
    return 'bgm_home';
  }

  function applyBgmMix() {
    var rate = (_bgmMode === 'wokhei' ? 1.12 : 1.0) + _adaptiveIntensity * 0.04;
    var vol = _baseBgmVol * _duckGain;
    if (_webBgmSource && _webBgmSource.playbackRate) {
      try { _webBgmSource.playbackRate.value = rate; } catch (e) {}
    }
    if (_webBgmFilter && _webBgmFilter.gain) {
      try {
        var targetDb = _adaptiveIntensity * 3.5;
        if (_ctx && typeof _webBgmFilter.gain.linearRampToValueAtTime === 'function') {
          _webBgmFilter.gain.cancelScheduledValues(_ctx.currentTime);
          _webBgmFilter.gain.linearRampToValueAtTime(targetDb, _ctx.currentTime + 0.30);
        } else {
          _webBgmFilter.gain.value = targetDb;
        }
      } catch (eF) {}
    }
    if (_miniBgm) {
      try {
        _miniBgm.volume = Math.max(0.01, Math.min(1, vol));
        if (typeof _miniBgm.playbackRate === 'number') _miniBgm.playbackRate = rate;
      } catch (eM) {}
    }
    if (_fileBgm) {
      try {
        _fileBgm.volume = Math.max(0.01, Math.min(1, vol));
        if (typeof _fileBgm.playbackRate === 'number') _fileBgm.playbackRate = rate;
      } catch (eFb) {}
    }
  }

  function duckBgm(holdSec, dbDrop) {
    var hold = typeof holdSec === 'number' ? Math.max(0.1, holdSec) : 0.6;
    var dropDb = typeof dbDrop === 'number' ? Math.max(0, dbDrop) : 6;
    var targetGain = Math.pow(10, -dropDb / 20);
    _duckGain = targetGain;
    if (_duckTimer) { clearTimeout(_duckTimer); _duckTimer = null; }
    if (_duckRestoreTimer) { clearTimeout(_duckRestoreTimer); _duckRestoreTimer = null; }

    if (_webBgmDuckGain && _webBgmDuckGain.gain && _ctx && typeof _webBgmDuckGain.gain.linearRampToValueAtTime === 'function') {
      try {
        var now = _ctx.currentTime;
        _webBgmDuckGain.gain.cancelScheduledValues(now);
        _webBgmDuckGain.gain.setValueAtTime(Math.max(0.01, _webBgmDuckGain.gain.value || 1), now);
        _webBgmDuckGain.gain.linearRampToValueAtTime(targetGain, now + 0.06);
        _webBgmDuckGain.gain.setValueAtTime(targetGain, now + 0.06 + hold);
        _webBgmDuckGain.gain.linearRampToValueAtTime(1.0, now + 0.06 + hold + 0.35);
      } catch (eD) {}
    }
    applyBgmMix();

    if (typeof setTimeout === 'function') {
      _duckTimer = setTimeout(function () {
        _duckTimer = null;
        var steps = 7;
        var stepIdx = 0;
        var startGain = _duckGain;
        var stepFn = function () {
          stepIdx++;
          var p = Math.min(1, stepIdx / steps);
          _duckGain = startGain + (1.0 - startGain) * p;
          applyBgmMix();
          if (p < 1) {
            _duckRestoreTimer = setTimeout(stepFn, 50);
          } else {
            _duckRestoreTimer = null;
            _duckGain = 1.0;
          }
        };
        stepFn();
      }, Math.round((hold + 0.06) * 1000));
    }
    return _duckGain;
  }

  function setAdaptiveIntensity(level) {
    var clamped = Math.max(0, Math.min(1, typeof level === 'number' && !isNaN(level) ? level : 0));
    if (Math.abs(clamped - _adaptiveIntensity) < 0.01) return _adaptiveIntensity;
    _adaptiveIntensity = clamped;
    applyBgmMix();
    return _adaptiveIntensity;
  }

  function stopWebBgmSource(fadeSec) {
    var oldSrc = _webBgmSource;
    var oldGain = _webBgmGain;
    var oldDuck = _webBgmDuckGain;
    var oldFilter = _webBgmFilter;
    _webBgmSource = null;
    _webBgmGain = null;
    _webBgmDuckGain = null;
    _webBgmFilter = null;
    _webBgmTrack = '';
    if (!oldSrc) return;
    if (fadeSec && fadeSec > 0 && oldGain && _ctx && oldGain.gain && typeof oldGain.gain.exponentialRampToValueAtTime === 'function') {
      try {
        var now = _ctx.currentTime;
        oldGain.gain.cancelScheduledValues(now);
        oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value || 0.32), now);
        oldGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        oldSrc.stop(now + fadeSec + 0.02);
        return;
      } catch (eFade) {}
    }
    try { oldSrc.stop(); } catch (e) {}
    void oldDuck;
    void oldFilter;
  }

  function setBgmMode(mode, chapterId) {
    var nextMode = mode || 'home';
    var nextCh = chapterId ? Math.max(1, Math.min(8, chapterId)) : _bgmChapter;
    var prevTrack = getTargetBgmTrack();
    var sameState = (_bgmMode === nextMode && _bgmChapter === nextCh);
    _bgmMode = nextMode;
    _bgmChapter = nextCh;
    if (nextMode === 'home') _adaptiveIntensity = 0;
    var nextTrack = getTargetBgmTrack();
    if (sameState && prevTrack === nextTrack && (_bgmTimer || _webBgmSource || _miniBgm || _fileBgm)) {
      applyBgmMix();
      return;
    }
    startBgmLoop();
  }

  function setUserBgmTrack(trackId) {
    var chosen = (!trackId || trackId === 'auto' || ALL_TRACKS.indexOf(trackId) === -1) ? 'auto' : trackId;
    if (NS.Storage) {
      var st = NS.Storage.get();
      if (!st.settings) st.settings = {};
      st.settings.bgmTrack = chosen;
      NS.Storage.save({ reason: 'bgm_track' });
    }
    startBgmLoop();
    return chosen;
  }

  function startBgmLoop() {
    if (_bgmPausedByHide || !isMusicOn()) {
      stopBgm();
      return;
    }
    var trackName = getTargetBgmTrack();
    var rate = (_bgmMode === 'wokhei' ? 1.12 : 1.0) + _adaptiveIntensity * 0.04;
    var targetVol = _baseBgmVol * _duckGain;

    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && typeof api.createInnerAudioContext === 'function') {
      try {
        if (!_miniBgm) {
          _miniBgm = api.createInnerAudioContext();
          _miniBgm.loop = true;
          _miniBgm.volume = targetVol;
        }
        if (_miniBgmTrack !== trackName) {
          var hadTrack = Boolean(_miniBgmTrack);
          _miniBgmTrack = trackName;
          if (hadTrack) {
            fadeSwitchSimplePlayer(_miniBgm, getTrackSrc(trackName), rate, targetVol);
          } else {
            _miniBgm.src = getTrackSrc(trackName);
            if (typeof _miniBgm.playbackRate === 'number') _miniBgm.playbackRate = rate;
            _miniBgm.volume = targetVol;
            _miniBgm.play();
          }
        } else {
          if (typeof _miniBgm.playbackRate === 'number') _miniBgm.playbackRate = rate;
          _miniBgm.volume = targetVol;
          _miniBgm.play();
        }
      } catch (e) {}
      return;
    }

    if (isFileWeb()) {
      try {
        if (!_fileBgm) {
          _fileBgm = new root.Audio();
          _fileBgm.loop = true;
          _fileBgm.volume = targetVol;
        }
        if (_fileBgmTrack !== trackName) {
          var hadFb = Boolean(_fileBgmTrack);
          _fileBgmTrack = trackName;
          if (hadFb) {
            fadeSwitchSimplePlayer(_fileBgm, getTrackSrc(trackName), rate, targetVol);
          } else {
            _fileBgm.src = getTrackSrc(trackName);
            if (typeof _fileBgm.playbackRate === 'number') _fileBgm.playbackRate = rate;
            _fileBgm.volume = targetVol;
            var fbPlay = _fileBgm.play();
            if (fbPlay && typeof fbPlay.catch === 'function') fbPlay.catch(function () {});
          }
        } else {
          if (typeof _fileBgm.playbackRate === 'number') _fileBgm.playbackRate = rate;
          _fileBgm.volume = targetVol;
          var fbPlay2 = _fileBgm.play();
          if (fbPlay2 && typeof fbPlay2.catch === 'function') fbPlay2.catch(function () {});
        }
        return;
      } catch (eFb) {}
    }

    var buf = _bufferCache[trackName];
    var ctx = ensureContext();
    if (buf && ctx && ctx.state === 'running') {
      if (_bgmTimer) { clearInterval(_bgmTimer); _bgmTimer = null; }
      if (_webBgmTrack === trackName && _webBgmSource) {
        applyBgmMix();
        return;
      }
      var hasPrev = Boolean(_webBgmSource);
      stopWebBgmSource(hasPrev ? 0.30 : 0);
      try {
        var src = ctx.createBufferSource();
        var gain = ctx.createGain();
        var duckNode = ctx.createGain();
        var filterNode = (typeof ctx.createBiquadFilter === 'function') ? ctx.createBiquadFilter() : null;
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.value = rate;
        if (hasPrev && gain.gain && typeof gain.gain.exponentialRampToValueAtTime === 'function') {
          var nowIn = ctx.currentTime;
          gain.gain.setValueAtTime(0.0001, nowIn);
          gain.gain.exponentialRampToValueAtTime(0.32, nowIn + 0.30);
        } else {
          gain.gain.value = 0.32;
        }
        duckNode.gain.value = _duckGain;
        src.connect(gain);
        if (filterNode) {
          filterNode.type = 'highshelf';
          filterNode.frequency.value = 2600;
          filterNode.gain.value = _adaptiveIntensity * 3.5;
          gain.connect(filterNode);
          filterNode.connect(duckNode);
        } else {
          gain.connect(duckNode);
        }
        duckNode.connect(ctx.destination);
        src.start(0);
        _webBgmSource = src;
        _webBgmGain = gain;
        _webBgmDuckGain = duckNode;
        _webBgmFilter = filterNode;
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
      playBgmNote(note, intervalMs / 1000 * 0.85, _bgmMode === 'boss' ? 'sawtooth' : 'triangle', 0.032 * _duckGain);
      if (_bgmStep % 2 === 0) {
        playBgmNote(note * 0.5, intervalMs / 1000 * 0.7, 'sine', 0.025 * _duckGain);
      }
    }, intervalMs);
  }

  function stopBgm() {
    clearFadeTimer();
    if (_bgmTimer) {
      clearInterval(_bgmTimer);
      _bgmTimer = null;
    }
    stopWebBgmSource(0);
    if (_miniBgm && typeof _miniBgm.pause === 'function') {
      try { _miniBgm.pause(); } catch (e) {}
    }
    if (_fileBgm && typeof _fileBgm.pause === 'function') {
      try { _fileBgm.pause(); } catch (eF) {}
    }
  }

  return {
    unlock: unlock,
    bindAutoUnlock: bindAutoUnlock,
    pauseForBackground: pauseForBackground,
    resumeFromBackground: resumeFromBackground,
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute,
    duckBgm: duckBgm,
    getDuckGain: getDuckGain,
    computeSpatialPan: computeSpatialPan,
    computePitchRate: computePitchRate,
    getAudioPoolStats: getAudioPoolStats,
    setAdaptiveIntensity: setAdaptiveIntensity,
    getAdaptiveIntensity: getAdaptiveIntensity,
    playButton: playButton,
    playSummon: playSummon,
    playMerge: playMerge,
    playShoot: playShoot,
    playHit: playHit,
    playHitKind: playHitKind,
    playKillPop: playKillPop,
    playEnemyWalk: playEnemyWalk,
    playEnemyAttack: playEnemyAttack,
    playEnemyFlee: playEnemyFlee,
    playShopBuy: playShopBuy,
    playUpgradePower: playUpgradePower,
    playShopCoinsFly: playShopCoinsFly,
    playErrorBuzz: playErrorBuzz,
    playFoodSkinSfx: playFoodSkinSfx,
    playEnemySkinSfx: playEnemySkinSfx,
    playSkinEquip: playSkinEquip,
    playPropBreak: playPropBreak,
    playSynergyBoom: playSynergyBoom,
    playComboTier: playComboTier,
    playOilSplash: playOilSplash,
    playPortalWarp: playPortalWarp,
    playFrogBoing: playFrogBoing,
    getTrackList: function () { return ALL_TRACKS.slice(); },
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
    playFireworkPop: playFireworkPop,
    playVictoryFanfare: playVictoryFanfare,
    playStarPop: playStarPop,
    playCoinTick: playCoinTick,
    playCoinScatter: playCoinScatter,
    playCoinConverge: playCoinConverge,
    playSlowmoKo: playSlowmoKo,
    playDebrisShatter: playDebrisShatter,
    playModelRotate: playModelRotate,
    playModelZoom: playModelZoom,
    playBrothBubble: playBrothBubble,
    playShareSnap: playShareSnap,
    playGachaSpin: playGachaSpin,
    playGachaJackpot: playGachaJackpot,
    playCardElement: playCardElement,
    playTutorialDing: playTutorialDing,
    playNameEngrave: playNameEngrave,
    playPraiseFanfare: playPraiseFanfare,
    cycleNextBgm: cycleNextBgm,
    play: play,
    loadWebBuffer: loadWebBuffer,
    getBufferState: getBufferState,
    setBgmMode: setBgmMode,
    setUserBgmTrack: setUserBgmTrack,
    getTargetBgmTrack: getTargetBgmTrack,
    getBgmState: function () { return { mode: _bgmMode, chapter: _bgmChapter, track: getTargetBgmTrack() }; },
    CHAPTER_BGM_MAP: CHAPTER_BGM_MAP,
    stopBgm: stopBgm
  };
});
