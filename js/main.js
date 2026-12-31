(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.App = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS, root) {
  'use strict';

  var Config = NS.Config;
  var Platform = NS.Platform;
  var Storage = NS.Storage;
  var Audio = NS.Audio;
  var Ad = NS.Ad;
  var EngineMod = NS.Engine;
  var RendererMod = NS.Renderer;

  function NightSnackApp() {
    this.screen = 'HOME';
    this.selectedChapter = 1;
    this.codexTab = 'foods';
    this.codexSelected = 'food_01';
    this.codexFoodPage = 0;
    this.codexEnemyPage = 0;
    this.wardrobe = {
      open: false, kind: 'food', id: 'food_01', skinId: 'default', previewAnim: 0,
      yaw: 0, velYaw: 0, zoom: 1.0, animMode: 'idle', previewLv: 1,
      dragging: false, dragMoved: false, startX: 0, lastX: 0, lastTickYaw: 0, prevBgmMode: 'home'
    };
    this.modelViewer = this.wardrobe;
    this._brothSfxCooldown = 0;
    this.decorTab = 'decor';
    this.jukeboxOpen = false;
    this.jukeboxTab = 'all';
    this.jukeboxPage = 0;
    this.dpsBoardOpen = false;
    this.dpsBoardTab = 'levels';
    this.guideOpen = false;
    this.guideTab = 'synergy';
    this.guidePausedBattle = false;
    this.nameModal = { open: false, draft: '', fromFirstWin: false, engraveAnim: 0 };
    this.pendingNameCeremony = false;
    this.chapterFade = 0;
    this.prevChapterBgKey = 'bg_lv01';
    this.chefSpeech = null;
    this.chefMood = 'happy';
    this._chefBag = [];
    this._lastChefTip = '';
    this.engine = null;
    this.renderer = new RendererMod.Renderer();
    this.canvasHelper = null;
    this.speed = 1;
    this.pauseOpen = false;
    this.settingsOpen = false;
    this.signinOpen = false;
    this.gachaOpen = false;
    this.gachaAnim = { phase: 'idle', timer: 0, dur: 0.55, results: [], hasJackpot: false };
    this.achieveOpen = false;
    this.offlineOpen = false;
    this.offlineCoins = 0;
    this.shortcutModalOpen = false;
    this.pendingShortcutPrompt = false;
    this._lastEmptyTapToastAt = 0;
    this._lastLockedTapToastAt = 0;
    this.legalType = null;
    this.shareCardOpen = false;
    this.shareCardCanvas = null;
    this.pressedHit = null;
    this.doubleClaimed = false;
    this.doubleMult = 2;
    this.doubleAnim = 0;
    this.toast = null;
    this.time = 0;
    this.lastTs = 0;
    this.isHidden = false;
    this.showPerfHud = false;
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._lowFpsStreak = 0;
    this._manualQualityOverride = false;
    this.currentFps = 60;
    this.drag = { pending: false, active: false, fromIdx: -1, hoverIdx: -1, startX: 0, startY: 0, x: 0, y: 0, snapped: false, snapX: 0, snapY: 0 };
    this.selectedCellIdx = -1;
    this.homeHeroAnim = { food_01: 0, food_02: 0, food_03: 0 };
    this.homeHeroSpeech = null;
    this.uiEffects = [];
    this.uiCoinFlights = [];
    this.uiBtnBounces = {};
    this.uiBtnShakes = {};
    this.uiBtnFlashes = {};
    this.btnPressTime = 0;
    this.displayRes = null;
    this.resultStampTimer = 0;
    this.resultSeq = null;
    this.walletPop = 0;
    this._lastTapPos = { x: 375, y: 667 };
  }

  NightSnackApp.prototype.start = function (canvasEl) {
    var self = this;
    var save = Storage.load();
    if (Platform.getDeviceTier && Platform.getDeviceTier() === 'low' && save && save.settings && save.settings.quality === 'high') {
      save.settings.quality = 'medium';
    }
    if (NS.Assets) {
      NS.Assets.preloadAll();
      if (NS.Assets.loadSubpackage) {
        NS.Assets.loadSubpackage('hero_evo');
        NS.Assets.loadSubpackage('chapter_expand');
        NS.Assets.loadSubpackage('assets_bg');
      }
    }
    if (NS.CloudSync && NS.CloudSync.init) NS.CloudSync.init();
    if (NS.Ad && NS.Ad.preloadAds) NS.Ad.preloadAds();
    Audio.bindAutoUnlock();

    var offCoins = Storage.getOfflineCoins();
    if (offCoins > 0) {
      this.offlineCoins = offCoins;
      this.offlineOpen = true;
    }

    this.canvasHelper = Platform.createMainCanvas(canvasEl);
    Platform.bindPointerEvents(this.canvasHelper, {
      onDown: function (x, y) { self._onPointerDown(x, y); },
      onMove: function (x, y) { self._onPointerMove(x, y); },
      onUp: function (x, y) { self._onPointerUp(x, y); },
      onCancel: function () { self._resetDrag(); self.pressedHit = null; }
    });

    if (typeof root.addEventListener === 'function') {
      root.addEventListener('resize', function () {
        if (self.canvasHelper) self.canvasHelper.updateMetrics();
      });
    }

    var api = Platform.getMiniGameApi ? Platform.getMiniGameApi() : null;
    if (api) {
      if (typeof api.onHide === 'function') {
        try { api.onHide(function () { self.handleAppHide(); }); } catch (e) {}
      }
      if (typeof api.onShow === 'function') {
        try { api.onShow(function () { self.handleAppShow(); }); } catch (e2) {}
      }
    } else if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      try {
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) self.handleAppHide();
          else self.handleAppShow();
        });
      } catch (e3) {}
    }

    Platform.track('enter_game', { env: Platform.env });
    Audio.setBgmMode('home', this.selectedChapter);

    var raf = root.requestAnimationFrame || function (fn) { return setTimeout(function () { fn(Date.now()); }, 16); };
    this.lastTs = Date.now();
    var loop = function () {
      var now = Date.now();
      var rawDt = Math.max(0, (now - self.lastTs) / 1000);
      self.lastTs = now;
      if (!self.isHidden) {
        try {
          self.recordFrameMs(rawDt * 1000);
          var dt = Math.min(0.05, rawDt);
          self._update(dt);
          self._render();
        } catch (err) {
          if (typeof console !== 'undefined' && console.error) console.error('[NightSnack loop]', err);
        }
      }
      raf(loop);
    };
    raf(loop);
  };

  NightSnackApp.prototype.handleAppHide = function () {
    this.isHidden = true;
    this._resetDrag();
    this.pressedHit = null;
    if (this.screen === 'BATTLE' && this.engine && this.engine.phase === 'PLAYING') {
      this.pauseOpen = true;
    }
    if (Audio.pauseForBackground) Audio.pauseForBackground();
    if (NS.CloudSync && NS.CloudSync.flushNow) NS.CloudSync.flushNow('hide');
  };

  NightSnackApp.prototype.handleAppShow = function () {
    this.isHidden = false;
    this.lastTs = Date.now();
    if (Audio.resumeFromBackground) Audio.resumeFromBackground();
  };

  NightSnackApp.prototype.triggerButtonBounce = function (key) {
    if (!key) return;
    this.uiBtnBounces[key] = 0.15;
    this.uiBtnFlashes[key] = 0.12;
  };

  NightSnackApp.prototype.getButtonPhysics = function (key) {
    var pressed = Boolean(this.pressedHit && ((this.pressedHit.id + (this.pressedHit.data !== undefined && this.pressedHit.data !== null ? (':' + this.pressedHit.data) : '')) === key || this.pressedHit.id === key));
    var scale = 1.0;
    if (pressed) {
      var pn = Math.max(0, Math.min(1, this.btnPressTime / 0.06));
      scale = 1 - 0.05 * (1 - Math.pow(1 - pn, 2));
    } else if (this.uiBtnBounces[key] > 0) {
      var p = 1 - Math.min(1, this.uiBtnBounces[key] / 0.15);
      scale = p < (0.08 / 0.15) ? (1 + 0.03 * (p / (0.08 / 0.15))) : (1.03 - 0.03 * ((p - 0.08 / 0.15) / (0.07 / 0.15)));
    }
    var flashRem = this.uiBtnFlashes[key] || 0;
    return {
      pressed: pressed,
      pressTime: this.btnPressTime,
      scale: Number(scale.toFixed(4)),
      flashAlpha: flashRem > 0 ? Number((0.38 * Math.min(1, flashRem / 0.12)).toFixed(4)) : 0
    };
  };

  NightSnackApp.prototype.triggerButtonShake = function (key) {
    if (key) this.uiBtnShakes[key] = 0.30;
    if (Audio.playErrorBuzz) Audio.playErrorBuzz();
    Platform.vibrateShort('light');
  };

  NightSnackApp.prototype.spawnShopBurst = function (imgKey, x, y, size) {
    if (this.uiEffects.length >= 16) this.uiEffects.shift();
    this.uiEffects.push({
      imgKey: imgKey || 'vfx_shop_burst',
      x: x || 375,
      y: y || 667,
      size: size || 160,
      timer: 0.55,
      maxTimer: 0.55
    });
  };

  function evalCoinFlightPos(fl) {
    var u = Math.max(0, Math.min(1, fl.t / Math.max(0.01, fl.dur)));
    if (fl.scatterX !== undefined && fl.scatterY !== undefined) {
      if (u < 0.35) {
        var p1 = u / 0.35;
        var e1 = 1 - Math.pow(1 - p1, 2);
        return {
          x: fl.startX + (fl.scatterX - fl.startX) * e1,
          y: fl.startY + (fl.scatterY - fl.startY) * e1,
          phase: 'scatter',
          progress: u
        };
      }
      var p2 = (u - 0.35) / 0.65;
      var e2 = p2 * p2 * (2.1 - 1.1 * p2);
      var omt2 = 1 - e2;
      return {
        x: omt2 * omt2 * fl.scatterX + 2 * omt2 * e2 * fl.ctrlX + e2 * e2 * fl.endX,
        y: omt2 * omt2 * fl.scatterY + 2 * omt2 * e2 * fl.ctrlY + e2 * e2 * fl.endY,
        phase: 'converge',
        progress: u
      };
    }
    var omt = 1 - u;
    return {
      x: omt * omt * fl.startX + 2 * omt * u * fl.ctrlX + u * u * fl.endX,
      y: omt * omt * fl.startY + 2 * omt * u * fl.ctrlY + u * u * fl.endY,
      phase: 'converge',
      progress: u
    };
  }

  NightSnackApp.prototype.spawnCoinFlight = function (fromX, fromY, toX, toY, count, opts) {
    opts = opts || {};
    var n = Math.min(24, Math.max(3, count || 12));
    var baseDelay = opts.baseDelay !== undefined ? opts.baseDelay : 0.03;
    var delayStep = opts.delayStep !== undefined ? opts.delayStep : 0.022;
    var dur = opts.dur !== undefined ? opts.dur : 0.52;
    var sx0 = fromX || 375;
    var sy0 = fromY || 720;
    var tx0 = toX || 44;
    var ty0 = toY || 51;
    var toAng = Math.atan2(ty0 - sy0, tx0 - sx0);
    for (var i = 0; i < n; i++) {
      if (this.uiCoinFlights.length >= 42) this.uiCoinFlights.shift();
      var ang = i < 3
        ? (toAng + Math.PI + (i - 1) * 0.45)
        : ((Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.35);
      var rad = i < 3 ? (62 + Math.random() * 44) : (48 + Math.random() * 68);
      var scX = Math.max(36, Math.min(714, sx0 + Math.cos(ang) * rad));
      var scY = Math.max(80, Math.min(1260, sy0 + Math.sin(ang) * rad));
      var ctrlX = (scX + tx0) * 0.5 + (scX - sx0) * 0.45;
      var ctrlY = Math.min(scY, ty0) - 50 - Math.random() * 75;
      this.uiCoinFlights.push({
        startX: sx0 + (Math.random() - 0.5) * 18,
        startY: sy0 + (Math.random() - 0.5) * 14,
        scatterX: scX,
        scatterY: scY,
        ctrlX: ctrlX,
        ctrlY: ctrlY,
        endX: tx0 + (Math.random() - 0.5) * 12,
        endY: ty0,
        delay: baseDelay + i * delayStep,
        t: 0,
        dur: dur,
        stepIdx: i,
        isLast: i === n - 1,
        isResultWallet: Boolean(opts.isResultWallet),
        coinChunk: opts.coinChunk || 0
      });
    }
    if (Audio.playCoinScatter) Audio.playCoinScatter();
    if (Audio.playShopCoinsFly) Audio.playShopCoinsFly();
  };

  NightSnackApp.prototype._spawnResultFireworkBurst = function (cx, cy, count) {
    if (!this.resultSeq) return;
    var cols = ['#FACC15', '#F97316', '#38BDF8', '#4ADE80', '#F472B6', '#FFFBEB'];
    var n = count || 22;
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.25;
      var spd = 120 + Math.random() * 210;
      this.resultSeq.fireworks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        color: cols[i % cols.length],
        size: 4 + Math.random() * 4,
        timer: 0.72,
        maxTimer: 0.72
      });
    }
  };

  NightSnackApp.prototype._spawnResultConfetti = function (count) {
    if (!this.resultSeq) return;
    var cols = ['#FACC15', '#EF4444', '#38BDF8', '#4ADE80', '#A855F7', '#F97316'];
    var n = count || 28;
    for (var i = 0; i < n; i++) {
      this.resultSeq.confetti.push({
        x: 60 + Math.random() * 630,
        y: 80 + Math.random() * 140,
        vx: (Math.random() - 0.5) * 90,
        vy: 60 + Math.random() * 110,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 8,
        w: 10 + Math.random() * 6,
        h: 6 + Math.random() * 4,
        color: cols[i % cols.length],
        timer: 2.2,
        maxTimer: 2.2
      });
    }
  };

  NightSnackApp.prototype._initResultSeq = function (sum, prevCoins, isFirstLv1) {
    var win = Boolean(sum && sum.win);
    var isBoss = Boolean(sum && ((sum.mode === 'campaign' && sum.levelId % 10 === 0) || (this.engine && this.engine.levelCfg && this.engine.levelCfg.hasBoss)));
    var isGrand = Boolean(win && (isFirstLv1 || isBoss));
    var catPool = (Config && Config.CAT_TIPS) || [];
    var catLine = catPool.length > 0 ? catPool[Math.floor(Math.random() * catPool.length)] : '夜宵真香，下次再战！';
    var targetCoins = (Storage.get() && Storage.get().totalCoins) || 0;
    var praiseObj = (win && Storage.pickNextPraiseTheme) ? Storage.pickNextPraiseTheme(sum) : null;
    this.resultSeq = {
      active: true,
      win: win,
      elapsed: 0,
      stage: win ? 'fireworks' : 'ready',
      isGrand: isGrand,
      totalDur: isGrand ? 4.5 : 2.6,
      skipped: false,
      starsTarget: (sum && sum.stars) || 0,
      starsShown: 0,
      starPopTimers: [0, 0, 0],
      fireworkWave: 0,
      fanfarePlayed: false,
      coinsLaunched: false,
      walletVisible: !win,
      walletCoins: win ? (prevCoins || 0) : targetCoins,
      walletTargetCoins: targetCoins,
      walletPop: 0,
      rewardCoins: (sum && sum.rewardCoins) || 0,
      fireworks: [],
      confetti: [],
      praise: praiseObj,
      failCatLine: catLine
    };
    if (win) {
      this.resultSeq.fireworkWave = 1;
      this._spawnResultFireworkBurst(220, 420, 22);
      if (Audio.playFireworkPop) Audio.playFireworkPop();
    }
  };

  NightSnackApp.prototype.fastForwardResultSeq = function () {
    var seq = this.resultSeq;
    if (!seq || seq.stage === 'ready') return;
    seq.elapsed = Math.max(seq.elapsed, 2.46);
    seq.stage = 'ready';
    seq.skipped = true;
    seq.starsShown = seq.starsTarget;
    seq.starPopTimers = [0, 0, 0];
    seq.fanfarePlayed = true;
    seq.coinsLaunched = true;
    seq.walletVisible = true;
    seq.walletCoins = seq.walletTargetCoins;
    seq.fireworks = [];
    if (this.engine && this.engine.levelId === 1 && !(Storage.hasPlayerName && Storage.hasPlayerName())) {
      this.pendingNameCeremony = true;
    }
  };

  NightSnackApp.prototype._updateResultSeq = function (dt) {
    var seq = this.resultSeq;
    if (!seq) return;
    seq.elapsed += dt;
    if (seq.walletPop > 0) seq.walletPop = Math.max(0, seq.walletPop - dt);
    for (var si = 0; si < 3; si++) {
      if (seq.starPopTimers[si] > 0) seq.starPopTimers[si] = Math.max(0, seq.starPopTimers[si] - dt);
    }
    for (var fi = seq.fireworks.length - 1; fi >= 0; fi--) {
      var fw = seq.fireworks[fi];
      fw.timer -= dt;
      fw.vy += 260 * dt;
      fw.x += fw.vx * dt;
      fw.y += fw.vy * dt;
      if (fw.timer <= 0) seq.fireworks.splice(fi, 1);
    }
    for (var ci = seq.confetti.length - 1; ci >= 0; ci--) {
      var cf = seq.confetti[ci];
      cf.timer -= dt;
      cf.x += cf.vx * dt;
      cf.y += cf.vy * dt;
      cf.rot += cf.rotSpd * dt;
      if (cf.timer <= 0) seq.confetti.splice(ci, 1);
    }
    if (!seq.win) return;

    var t = seq.elapsed;
    if (t < 0.85) {
      seq.stage = 'fireworks';
      if (t >= 0.28 && seq.fireworkWave < 2) {
        seq.fireworkWave = 2;
        this._spawnResultFireworkBurst(530, 360, 22);
        if (Audio.playFireworkPop) Audio.playFireworkPop();
      }
      if (t >= 0.56 && seq.fireworkWave < 3) {
        seq.fireworkWave = 3;
        this._spawnResultFireworkBurst(375, 480, 26);
        if (Audio.playFireworkPop) Audio.playFireworkPop();
      }
      return;
    }

    if (t >= 0.85 && !seq.fanfarePlayed) {
      seq.fanfarePlayed = true;
      if (Audio.playPraiseFanfare) Audio.playPraiseFanfare();
      else if (Audio.playVictoryFanfare) Audio.playVictoryFanfare();
      else if (Audio.playWin) Audio.playWin();
      this._spawnResultConfetti(28);
    }

    var starThresholds = [0.95, 1.13, 1.31];
    while (seq.starsShown < seq.starsTarget && t >= starThresholds[seq.starsShown]) {
      var idx = seq.starsShown;
      seq.starsShown++;
      seq.starPopTimers[idx] = 0.28;
      if (Audio.playStarPop) Audio.playStarPop(idx);
      else if (Audio.playStar) Audio.playStar(idx);
    }

    if (t < 1.55) {
      seq.stage = 'stamp';
      return;
    }

    seq.walletVisible = true;
    if (t >= 1.55 && !seq.coinsLaunched) {
      seq.coinsLaunched = true;
      this._spawnResultFireworkBurst(480, 410, 14);
      var insets = Platform.getSafeInsets ? Platform.getSafeInsets() : { capsuleBottom: 0 };
      var walletY = (insets.capsuleBottom > 0) ? Math.max(34, insets.capsuleBottom + 8) + 26 : 60;
      this.spawnCoinFlight(492, 400, 518, walletY, 14, {
        baseDelay: 0.05,
        delayStep: 0.028,
        dur: 0.44,
        isResultWallet: true,
        coinChunk: (seq.rewardCoins || 0) / 14
      });
    }

    if (t < 2.20) {
      seq.stage = 'coins';
    } else if (t < 2.45) {
      seq.stage = 'goal';
    } else {
      seq.stage = 'ready';
      if (t >= 2.55) seq.fireworks = [];
      if (this.uiCoinFlights.length === 0) seq.walletCoins = seq.walletTargetCoins;
      if (this.engine && this.engine.levelId === 1 && !(Storage.hasPlayerName && Storage.hasPlayerName())) {
        this.pendingNameCeremony = true;
      }
    }
  };

  NightSnackApp.prototype._syncRollingResources = function (dt) {
    var save = Storage.get();
    var targetCoins = save.totalCoins || 0;
    var targetStars = Storage.getTotalStars ? Storage.getTotalStars() : 0;
    var targetIng = save.totalIngredients || 0;
    if (!this.displayRes) {
      this.displayRes = {
        coins: { val: targetCoins, from: targetCoins, to: targetCoins, timer: 0, dur: 0.35, pop: 0 },
        stars: { val: targetStars, from: targetStars, to: targetStars, timer: 0, dur: 0.35, pop: 0 },
        ing: { val: targetIng, from: targetIng, to: targetIng, timer: 0, dur: 0.35, pop: 0 }
      };
      return;
    }
    var pairs = [['coins', targetCoins], ['stars', targetStars], ['ing', targetIng]];
    for (var i = 0; i < pairs.length; i++) {
      var st = this.displayRes[pairs[i][0]];
      var tgt = pairs[i][1];
      if (st.to !== tgt) {
        st.from = Math.round(st.val);
        st.to = tgt;
        st.timer = st.dur;
        st.pop = st.dur;
      }
      if (st.timer > 0) {
        st.timer = Math.max(0, st.timer - dt);
        var p = 1 - st.timer / st.dur;
        var ease = 1 - Math.pow(1 - p, 3);
        st.val = Math.round(st.from + (st.to - st.from) * ease);
      } else {
        st.val = st.to;
      }
      if (st.pop > 0) st.pop = Math.max(0, st.pop - dt);
    }
  };

  NightSnackApp.prototype.recordFrameMs = function (frameMs) {
    if (!(frameMs > 0 && frameMs < 1000)) return;
    var sec = frameMs / 1000;
    this._fpsFrames++;
    this._fpsAccum += sec;
    if (this._fpsAccum < 0.5) return;

    this.currentFps = this._fpsFrames / this._fpsAccum;
    var windowSec = this._fpsAccum;
    this._fpsFrames = 0;
    this._fpsAccum = 0;

    if (this._manualQualityOverride || this.screen !== 'BATTLE' || this.pauseOpen || !this.engine || this.engine.phase !== 'PLAYING') {
      this._lowFpsStreak = 0;
      return;
    }

    if (this.currentFps < 38) {
      this._lowFpsStreak += windowSec;
      if (this._lowFpsStreak >= 3.0) {
        this._lowFpsStreak = 0;
        var st = Storage.get().settings;
        if (st.quality === 'high') {
          st.quality = 'medium';
          if (this.canvasHelper && this.canvasHelper.setDprCap) this.canvasHelper.setDprCap(1.5);
          this.showToast('已自动优化画质以保持流畅', '#38BDF8', 2.0);
        } else if (st.quality === 'medium') {
          st.quality = 'low';
          if (this.canvasHelper && this.canvasHelper.setDprCap) this.canvasHelper.setDprCap(1.25);
          this.showToast('已自动切换省电流畅模式', '#38BDF8', 2.0);
        }
      }
    } else {
      this._lowFpsStreak = Math.max(0, this._lowFpsStreak - windowSec);
    }
  };

  NightSnackApp.prototype.getPerfStats = function () {
    var vp = Platform.getViewportMetrics ? Platform.getViewportMetrics() : { dpr: 1 };
    var st = Storage.get().settings;
    return {
      fps: this.currentFps,
      quality: (st && st.quality) || 'high',
      dpr: vp.dpr || 1,
      manualOverride: this._manualQualityOverride
    };
  };

  NightSnackApp.prototype.startLevel = function (levelId, mode, opts) {
    var self = this;
    opts = opts || {};
    this.selectedCellIdx = -1;
    Ad.resetSession();
    this.doubleClaimed = false;
    this.doubleMult = 2;
    this.resultSeq = null;
    this.pendingNameCeremony = false;
    this.pauseOpen = false;
    this.settingsOpen = false;
    this.signinOpen = false;
    this.gachaOpen = false;
    this.gachaAnim = { phase: 'idle', timer: 0, dur: 0.55, results: [], hasJackpot: false };
    this.achieveOpen = false;
    this.offlineOpen = false;
    this.homeMoreOpen = false;
    this.nameModal.open = false;
    this.screen = 'BATTLE';

    var save = Storage.get();
    if (!save.speed2xUnlocked) this.speed = 1;

    this.engine = new EngineMod.BattleEngine(levelId, {
      mode: mode || 'campaign',
      tutorialV14Pending: Storage.isTutorialV14Pending ? Storage.isTutorialV14Pending() : false,
      forceTutorialV14: Boolean(opts.forceTutorialV14),
      metaCritDmgBonus: Storage.getMetaCritDmgBonus ? Storage.getMetaCritDmgBonus() : 0,
      callbacks: {
        summon: function (d) { Audio.playSummon(); Platform.track('summon', d); },
        merge: function (d) {
          Audio.playMerge(d.level);
          Platform.vibrateShort('light');
          if (NS.Analytics) NS.Analytics.track('merge_milestone', { foodId: d.foodId, toLevel: d.level });
        },
        shoot: function (fid, meta) { Audio.playShoot(fid, meta); },
        crit: function (meta) { Audio.playCrit(meta); },
        coin: function (meta) { if (Audio.playCoin) Audio.playCoin(meta); },
        freeze: function () { Audio.playFreeze(); },
        enemyWalk: function (kind, meta) { if (Audio.playEnemyWalk) Audio.playEnemyWalk(kind, meta); },
        enemyAttack: function (kind) {
          if (Audio.playEnemyAttack) Audio.playEnemyAttack(kind);
          if (kind === 'boss_roar') {
            if (Audio.duckBgm) Audio.duckBgm(0.9, 6);
            Platform.vibrateShort('heavy');
          }
        },
        hitKind: function (kind, meta) { if (Audio.playHitKind) Audio.playHitKind(kind, meta); },
        killPop: function (meta) {
          if (Audio.playKillPop) Audio.playKillPop(Boolean(meta && meta.isEliteOrBoss), meta);
          if (meta && meta.isBoss && Audio.duckBgm) Audio.duckBgm(0.8, 6);
        },
        enemyFlee: function () { if (Audio.playEnemyFlee) Audio.playEnemyFlee(); },
        spatula: function () {
          if (Audio.duckBgm) Audio.duckBgm(0.65, 6);
          Audio.playSpatula();
          Platform.vibrateShort('heavy');
        },
        wokHei: function () {
          if (Audio.duckBgm) Audio.duckBgm(0.55, 6);
          Audio.playWokHei();
          Audio.setBgmMode('wokhei');
          Platform.vibrateShort('heavy');
          if (NS.Analytics) NS.Analytics.track('wokhei_trigger', { levelId: levelId });
        },
        lv5Merge: function () {
          if (Audio.duckBgm) Audio.duckBgm(0.85, 6);
          Audio.playLv5Celebration();
          Platform.vibrateShort('heavy');
        },
        steal: function () { Audio.playSteal(); },
        recover: function () { Audio.playRecover(); },
        bossWarn: function () {
          if (Audio.duckBgm) Audio.duckBgm(1.0, 6);
          Audio.playBossAlarm();
          Audio.setBgmMode('boss', self.engine ? self.engine.chapter : 1);
          Platform.vibrateShort('heavy');
          if (NS.Analytics) NS.Analytics.track('boss_warn', { levelId: levelId });
        },
        bossActive: function () { Audio.setBgmMode('boss', self.engine ? self.engine.chapter : 1); },
        propBreak: function (meta) { if (Audio.playPropBreak) Audio.playPropBreak(meta); Platform.vibrateShort('medium'); },
        propAllClear: function () {
          if (Audio.duckBgm) Audio.duckBgm(0.8, 6);
          if (Audio.playVictoryFanfare) Audio.playVictoryFanfare();
          else if (Audio.playPraiseFanfare) Audio.playPraiseFanfare();
          Platform.vibrateShort('heavy');
        },
        debrisShatter: function () { if (Audio.playDebrisShatter) Audio.playDebrisShatter(); },
        slowmoKo: function () { if (Audio.playSlowmoKo) Audio.playSlowmoKo(); Platform.vibrateShort('heavy'); },
        enemySkinSfx: function (skinId) { if (Audio.playEnemySkinSfx) Audio.playEnemySkinSfx(skinId); },
        synergyBoom: function () {
          if (Audio.duckBgm) Audio.duckBgm(0.45, 6);
          if (Audio.playSynergyBoom) Audio.playSynergyBoom();
        },
        comboTier: function () { if (Audio.playComboTier) Audio.playComboTier(); },
        oilSplash: function () { if (Audio.playOilSplash) Audio.playOilSplash(); },
        portalWarp: function () { if (Audio.playPortalWarp) Audio.playPortalWarp(); },
        frogBoing: function () { if (Audio.playFrogBoing) Audio.playFrogBoing(); },
        focusEnemy: function (d) { if (NS.Analytics) NS.Analytics.track('manual_focus_enemy', d || {}); },
        bossInterrupt: function (d) {
          if (Audio.duckBgm) Audio.duckBgm(0.65, 6);
          if (Audio.playCrit) Audio.playCrit({ x: d && d.x });
          Platform.vibrateShort('heavy');
          if (NS.Analytics) NS.Analytics.track('boss_interrupt', d || {});
        },
        unitDodge: function (d) {
          if (Audio.playTutorialDing) Audio.playTutorialDing();
          Platform.vibrateShort('light');
          if (NS.Analytics) NS.Analytics.track('unit_dodge', d || {});
        },
        plateUpgrade: function (d) {
          if (Audio.playShopBuy) Audio.playShopBuy();
          Platform.vibrateShort('light');
          if (NS.Analytics) NS.Analytics.track('plate_upgrade', d || {});
        },
        earlyWaveCall: function (d) {
          if (Audio.playComboTier) Audio.playComboTier();
          Platform.vibrateShort('light');
          if (NS.Analytics) NS.Analytics.track('early_wave_call', d || {});
        },
        roguelikeOpen: function () {
          if (Audio.playCardElement) Audio.playCardElement();
          else if (Audio.playCardFlip) Audio.playCardFlip();
        },
        roguelikePick: function (card) {
          if (NS.Analytics) NS.Analytics.track('roguelike_pick', { cardId: card.id, archetype: card.archetype || 'general' });
        },
        tutorialComplete: function (key) {
          var s = Storage.get();
          s.tutorialDone[key] = true;
          if (key === 'lv2' || key === 'lv3') s.speed2xUnlocked = true;
          Storage.save();
          if (NS.Analytics) NS.Analytics.track('guide_step', { step: key });
        },
        tutorialV14Step: function () {
          if (Audio.playTutorialDing) Audio.playTutorialDing();
        },
        tutorialV14Complete: function () {
          if (Audio.playTutorialDing) Audio.playTutorialDing();
          if (Storage.setTutorialV14State) Storage.setTutorialV14State({ completed: true, step: 5 });
        },
        tutorialV14Skip: function () {
          if (Storage.setTutorialV14State) Storage.setTutorialV14State({ skipped: true });
        },
        win: function (sum) {
          if (Audio.duckBgm) Audio.duckBgm(0.75, 6);
          if (Audio.setAdaptiveIntensity) Audio.setAdaptiveIntensity(0);
          self.resultStampTimer = 0;
          var preSave = Storage.get();
          var prevCoins = (preSave && preSave.totalCoins) || 0;
          var prevLv1Stars = (preSave && preSave.levelStars && preSave.levelStars[1]) || 0;
          if (sum.mode === 'campaign') {
            var nextStreak = ((preSave && preSave.winStreak) || 0) + 1;
            var bonusPct = Storage.getWinStreakBonusPct ? Storage.getWinStreakBonusPct(nextStreak) : 0;
            var bonusCoins = bonusPct > 0 ? Math.round((sum.rewardCoins || 0) * bonusPct / 100) : 0;
            sum.winStreak = nextStreak;
            sum.winStreakBonusPct = bonusPct;
            sum.winStreakBonusCoins = bonusCoins;
            sum.rewardCoins = (sum.rewardCoins || 0) + bonusCoins;
          }
          Audio.setBgmMode('home', self.selectedChapter);
          Platform.recorderStop();
          if (sum.mode === 'daily') {
            var d = Storage.get();
            d.daily.completed = true;
            d.daily.bestTime = sum.elapsed;
            d.totalCoins += sum.rewardCoins;
            d.totalIngredients += sum.rewardIngredients;
            d.skinShards += sum.rewardShards;
            Storage.save();
          } else if (sum.mode === 'campaign') {
            Storage.recordLevelWin(sum.levelId, sum.stars, sum.rewardCoins, sum.rewardIngredients, sum.allPropsCleared);
          }
          if (Storage.recordDailyQuestProgress) {
            Storage.recordDailyQuestProgress({
              wins: 1,
              merges: sum.mergeCount || 0,
              props: sum.brokenPropsCount || 0,
              dailyWin: sum.mode === 'daily' ? 1 : 0
            });
          }
          Storage.recordStats({ merges: sum.mergeCount, kills: sum.kills, wins: 1, wokHeis: sum.wokHeiCount, bossKills: sum.bossKills });
          if (Storage.recordBattleStats) Storage.recordBattleStats(sum);
          else if (Storage.recordBattleFoodStats) Storage.recordBattleFoodStats(sum.damageByFood, sum.killsByFood, sum.highestLvByFood);
          Platform.setFriendRankScore(Storage.get());
          self._initResultSeq(sum, prevCoins, sum.mode === 'campaign' && sum.levelId === 1 && prevLv1Stars === 0);
          var curSave = Storage.get();
          if (sum.mode === 'campaign' && sum.levelId === 1 && !curSave.hasNamedChef) {
            self.pendingNameCeremony = true;
          }
          if (sum.mode === 'campaign' && sum.levelId === 2 && !curSave.shortcutPrompted && !curSave.shortcutClaimed && !curSave.miniProgramAdded) {
            self.pendingShortcutPrompt = true;
          }
          if (NS.CloudSync && NS.CloudSync.submitRankScore) {
            NS.CloudSync.submitRankScore({ level: curSave.unlockedLevel, endless: curSave.endlessBestWave });
          }
          if (NS.CloudSync && NS.CloudSync.flushNow) NS.CloudSync.flushNow('level_win');
          if (NS.Analytics) {
            NS.Analytics.track('level_win_stars', { levelId: sum.levelId, mode: sum.mode, stars: sum.stars, durationSec: sum.elapsed });
            NS.Analytics.track('level_end', { levelId: sum.levelId, mode: sum.mode, result: 'win', stars: sum.stars, durationSec: sum.elapsed, maxUnitLv: sum.maxLevelReached, reviveCount: sum.reviveCount });
          }
        },
        fail: function (sum) {
          self.resultStampTimer = 0;
          Audio.playFail();
          if (sum.mode === 'campaign' && Storage.recordLevelFail) {
            Storage.recordLevelFail(sum.levelId);
          }
          if (Storage.recordDailyQuestProgress) {
            Storage.recordDailyQuestProgress({
              merges: sum.mergeCount || 0,
              props: sum.brokenPropsCount || 0
            });
          }
          if (sum.mode === 'endless') {
            var d = Storage.get();
            if (sum.waveReached > d.endlessBestWave) d.endlessBestWave = sum.waveReached;
            d.totalCoins += sum.rewardCoins;
            d.totalIngredients += sum.rewardIngredients;
            Storage.save();
            Storage.recordStats({ endlessBest: sum.waveReached });
          }
          Storage.recordStats({ merges: sum.mergeCount, kills: sum.kills, wokHeis: sum.wokHeiCount, bossKills: sum.bossKills });
          if (Storage.recordBattleStats) Storage.recordBattleStats(sum);
          else if (Storage.recordBattleFoodStats) Storage.recordBattleFoodStats(sum.damageByFood, sum.killsByFood, sum.highestLvByFood);
          self._initResultSeq(sum, Storage.get().totalCoins, false);
          if (NS.Analytics) {
            NS.Analytics.track('level_fail_wave', { levelId: sum.levelId, mode: sum.mode, wave: sum.waveReached || 1, durationSec: sum.elapsed });
            NS.Analytics.track('level_end', { levelId: sum.levelId, mode: sum.mode, result: 'fail', stars: 0, durationSec: sum.elapsed, maxUnitLv: sum.maxLevelReached, reviveCount: sum.reviveCount });
          }
        }
      }
    });

    if (NS.Assets && NS.Assets.loadSubpackage) {
      NS.Assets.loadSubpackage('hero_evo');
      NS.Assets.loadSubpackage('assets_bg');
      NS.Assets.loadSubpackage('bg_ch' + Math.max(1, Math.min(8, this.engine.chapter || 1)));
      NS.Assets.loadSubpackage('chapter_expand');
    }
    Audio.setBgmMode(mode === 'endless' ? 'endless' : (this.engine.levelCfg.hasBoss ? 'boss' : 'battle'), this.engine.chapter);
    if (NS.Assets && NS.Assets.preloadChapter) NS.Assets.preloadChapter(this.engine.chapter);
    Platform.recorderStart();
    if (NS.Analytics) NS.Analytics.track('level_start', { levelId: levelId, mode: mode || 'campaign' });
    self._resetDrag();
  };

  NightSnackApp.prototype._update = function (dt) {
    this.time += dt;
    if (this.homeHeroAnim) {
      ['food_01', 'food_02', 'food_03'].forEach(function (hk) {
        if (this.homeHeroAnim[hk] > 0) this.homeHeroAnim[hk] = Math.max(0, this.homeHeroAnim[hk] - dt);
      }, this);
    }
    if (this.homeHeroSpeech && this.homeHeroSpeech.timer > 0) {
      this.homeHeroSpeech.timer = Math.max(0, this.homeHeroSpeech.timer - dt);
      if (this.homeHeroSpeech.timer === 0) this.homeHeroSpeech = null;
    }
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }
    if (this.doubleAnim > 0) this.doubleAnim = Math.max(0, this.doubleAnim - dt);
    if (this.chapterFade > 0) this.chapterFade = Math.max(0, this.chapterFade - dt);
    if (this.chefSpeech && this.chefSpeech.timer > 0) {
      this.chefSpeech.timer = Math.max(0, this.chefSpeech.timer - dt);
      if (this.chefSpeech.timer === 0) this.chefSpeech = null;
    }
    if (this.walletPop > 0) this.walletPop = Math.max(0, this.walletPop - dt);
    this._syncRollingResources(dt);
    for (var ue = this.uiEffects.length - 1; ue >= 0; ue--) {
      this.uiEffects[ue].timer -= dt;
      if (this.uiEffects[ue].timer <= 0) this.uiEffects.splice(ue, 1);
    }
    for (var cf = this.uiCoinFlights.length - 1; cf >= 0; cf--) {
      var fl = this.uiCoinFlights[cf];
      if (fl.delay > 0) {
        if (dt <= fl.delay) {
          fl.delay -= dt;
        } else {
          fl.t += (dt - fl.delay);
          fl.delay = 0;
        }
      } else {
        fl.t += dt;
      }
      if (fl.delay <= 0 && fl.t >= fl.dur) {
        if (Audio.playCoinTick) Audio.playCoinTick(fl.stepIdx || 0);
        if (fl.isLast && Audio.playCoinConverge) Audio.playCoinConverge();
        if (fl.isResultWallet && this.resultSeq) {
          this.resultSeq.walletPop = 0.24;
          this.resultSeq.walletCoins = Math.min(this.resultSeq.walletTargetCoins, Math.round(this.resultSeq.walletCoins + (fl.coinChunk || 0)));
        } else {
          this.walletPop = 0.24;
          if (this.displayRes && this.displayRes.coins) this.displayRes.coins.pop = 0.24;
        }
        this.uiCoinFlights.splice(cf, 1);
      }
    }
    if (this.pressedHit) {
      this.btnPressTime = Math.min(0.06, this.btnPressTime + dt);
    } else {
      this.btnPressTime = 0;
    }
    Object.keys(this.uiBtnBounces).forEach(function (bk) {
      this.uiBtnBounces[bk] -= dt;
      if (this.uiBtnBounces[bk] <= 0) delete this.uiBtnBounces[bk];
    }, this);
    Object.keys(this.uiBtnFlashes).forEach(function (fk) {
      this.uiBtnFlashes[fk] -= dt;
      if (this.uiBtnFlashes[fk] <= 0) delete this.uiBtnFlashes[fk];
    }, this);
    Object.keys(this.uiBtnShakes).forEach(function (sk) {
      this.uiBtnShakes[sk] -= dt;
      if (this.uiBtnShakes[sk] <= 0) delete this.uiBtnShakes[sk];
    }, this);
    if (this.wardrobe) {
      if (this.wardrobe.previewAnim > 0) {
        this.wardrobe.previewAnim = Math.max(0, this.wardrobe.previewAnim - dt);
      }
      if (this.wardrobe.open && !this.wardrobe.dragging) {
        if (Math.abs(this.wardrobe.velYaw || 0) > 0.001) {
          this.wardrobe.yaw = Math.max(-1.0, Math.min(1.0, (this.wardrobe.yaw || 0) + this.wardrobe.velYaw * dt));
          this.wardrobe.velYaw *= Math.pow(0.86, dt * 60);
        } else if (Math.abs(this.wardrobe.yaw || 0) > 0.002) {
          this.wardrobe.yaw *= Math.pow(0.95, dt * 60);
        }
      }
    }
    if (this.gachaAnim && this.gachaAnim.phase === 'spinning') {
      this.gachaAnim.timer += dt;
      if (this.gachaAnim.timer >= this.gachaAnim.dur) {
        this.gachaAnim.phase = 'reveal';
        this.gachaAnim.timer = 0;
        if (this.gachaAnim.hasJackpot) {
          if (Audio.duckBgm) Audio.duckBgm(0.75, 6);
          if (Audio.playGachaJackpot) Audio.playGachaJackpot();
          Platform.vibrateShort('heavy');
          this.spawnShopBurst('vfx_chest_open_glow', 375, 420, 210);
          this.showToast('🎉 金胶囊大赏！已解锁全新限定皮肤！', '#FACC15', 2.6);
        } else {
          if (Audio.playChest) Audio.playChest();
          Platform.vibrateShort('light');
          this.spawnShopBurst('vfx_shop_burst', 375, 420, 170);
        }
        var resItems = this.gachaAnim.results || [];
        var hasCoins = resItems.some(function (it) { return it.coins > 0; });
        if (hasCoins) this.spawnCoinFlight(375, 420, 44, 51, 10);
      }
    } else if (this.gachaAnim && this.gachaAnim.phase === 'reveal') {
      this.gachaAnim.timer += dt;
    }
    if (this.screen === 'BATTLE' && this.engine && (this.engine.phase === 'WIN' || this.engine.phase === 'FAIL')) {
      this.resultStampTimer += dt;
      if (this.resultSeq) this._updateResultSeq(dt);
    }
    var mockAd = Ad.getMockAdState();
    if (mockAd && mockAd.active) {
      Ad.updateMockAd(dt);
      return;
    }
    if (this.screen === 'BATTLE' && this.engine && !this.pauseOpen && !this.settingsOpen) {
      var prevWok = this.engine.wokHeiTimer;
      this.engine.update(dt * this.speed);
      if (prevWok > 0 && this.engine.wokHeiTimer <= 0 && this.engine.phase === 'PLAYING') {
        Audio.setBgmMode(this.engine.mode === 'endless' ? 'endless' : (this.engine.levelCfg.hasBoss ? 'boss' : 'battle'), this.engine.chapter);
      }
      if (Audio.setAdaptiveIntensity && this.engine.phase === 'PLAYING') {
        this._adaptiveTimer = (this._adaptiveTimer || 0) - dt;
        if (this._adaptiveTimer <= 0) {
          this._adaptiveTimer = 0.25;
          var trk = this.engine.getWaveTrackState ? this.engine.getWaveTrackState() : {};
          var bossNow = this.engine.getBossEnemy ? this.engine.getBossEnemy() : null;
          var isFinalWave = trk.totalWaves && (this.engine.waveIndex + 1 >= trk.totalWaves);
          var intensity = (this.engine.wokHeiTimer > 0 || (bossNow && bossNow.enraged) || (trk.isDanger && isFinalWave)) ? 1.0 : (trk.isDanger || bossNow || isFinalWave ? 0.6 : 0);
          Audio.setAdaptiveIntensity(intensity);
        }
      }
      var curQual = (Storage.get().settings && Storage.get().settings.quality) || 'high';
      if (curQual !== 'low' && this.engine.phase === 'PLAYING' && (this.engine.chapter === 2 || this.engine.chapter === 5 || this.engine.chapter === 8 || this.engine.wokHeiTimer > 0)) {
        this._brothSfxCooldown -= dt;
        if (this._brothSfxCooldown <= 0) {
          this._brothSfxCooldown = this.engine.wokHeiTimer > 0 ? 1.8 : 2.8;
          if (Audio.playBrothBubble) Audio.playBrothBubble();
        }
      }
    }
  };

  NightSnackApp.prototype._render = function () {
    if (!this.canvasHelper || !this.canvasHelper.ctx) return;
    var ctx = this.canvasHelper.ctx;
    this.canvasHelper.beginFrame(ctx);
    this.renderer.render(ctx, {
      screen: this.screen,
      selectedChapter: this.selectedChapter,
      codexTab: this.codexTab,
      codexSelected: this.codexSelected,
      codexFoodPage: this.codexFoodPage,
      codexEnemyPage: this.codexEnemyPage,
      cloudRankList: this.cloudRankList || null,
      cloudRankSource: this.cloudRankSource || 'local_mock',
      wardrobe: this.wardrobe,
      decorTab: this.decorTab,
      jukeboxOpen: this.jukeboxOpen,
      jukeboxTab: this.jukeboxTab,
      jukeboxPage: this.jukeboxPage,
      dpsBoardOpen: this.dpsBoardOpen,
      dpsBoardTab: this.dpsBoardTab,
      guideOpen: this.guideOpen,
      guideTab: this.guideTab,
      nameModal: this.nameModal,
      chapterFade: this.chapterFade,
      prevChapterBgKey: this.prevChapterBgKey,
      chefSpeech: this.chefSpeech,
      chefMood: this.chefMood,
      time: this.time,
      save: Storage.get(),
      engine: this.engine,
      speed: this.speed,
      pauseOpen: this.pauseOpen,
      settingsOpen: this.settingsOpen,
      signinOpen: this.signinOpen,
      gachaOpen: this.gachaOpen,
      gachaAnim: this.gachaAnim,
      achieveOpen: this.achieveOpen,
      offlineOpen: this.offlineOpen,
      offlineCoins: this.offlineCoins,
      shortcutModalOpen: this.shortcutModalOpen,
      homeMoreOpen: this.homeMoreOpen,
      legalType: this.legalType,
      shareCardOpen: this.shareCardOpen,
      shareCardCanvas: this.shareCardCanvas,
      pressedHit: this.pressedHit,
      doubleClaimed: this.doubleClaimed,
      doubleMult: this.doubleMult,
      doubleAnim: this.doubleAnim,
      toast: this.toast,
      mockAd: Ad.getMockAdState(),
      drag: this.drag,
      selectedCellIdx: this.selectedCellIdx,
      homeHeroAnim: this.homeHeroAnim,
      homeHeroSpeech: this.homeHeroSpeech,
      uiEffects: this.uiEffects,
      uiCoinFlights: this.uiCoinFlights,
      uiBtnBounces: this.uiBtnBounces,
      uiBtnShakes: this.uiBtnShakes,
      uiBtnFlashes: this.uiBtnFlashes,
      btnPressTime: this.btnPressTime,
      displayRes: this.displayRes,
      resultStampTimer: this.resultStampTimer,
      resultSeq: this.resultSeq,
      walletPop: this.walletPop,
      showPerfHud: this.showPerfHud,
      perfStats: this.showPerfHud ? this.getPerfStats() : null
    });
  };

  NightSnackApp.prototype._getBattleWorldOffsetY = function () {
    if (this.screen !== 'BATTLE' || !this.renderer || typeof this.renderer.getBattleLayout !== 'function') return 0;
    var vp = (Platform && Platform.getViewportMetrics)
      ? Platform.getViewportMetrics()
      : { viewLeft: 0, viewTop: 0, viewRight: Config.CANVAS.WIDTH, viewBottom: Config.CANVAS.HEIGHT, viewW: Config.CANVAS.WIDTH, viewH: Config.CANVAS.HEIGHT };
    var insets = (Platform && Platform.getSafeInsets) ? Platform.getSafeInsets() : {};
    var layout = this.renderer.getBattleLayout(vp, insets, this.engine);
    return (layout && typeof layout.battleOffsetY === 'number') ? layout.battleOffsetY : 0;
  };

  NightSnackApp.prototype.logicalToBattleWorld = function (x, y) {
    if (!this.renderer || typeof this.renderer.getBattleLayout !== 'function') {
      return { x: x, y: y };
    }
    var vp = (Platform && Platform.getViewportMetrics)
      ? Platform.getViewportMetrics()
      : { viewLeft: 0, viewTop: 0, viewRight: Config.CANVAS.WIDTH, viewBottom: Config.CANVAS.HEIGHT, viewW: Config.CANVAS.WIDTH, viewH: Config.CANVAS.HEIGHT };
    var insets = (Platform && Platform.getSafeInsets) ? Platform.getSafeInsets() : {};
    var layout = this.renderer.getBattleLayout(vp, insets, this.engine);
    if (typeof this.renderer.logicalToBattleWorld === 'function') {
      return this.renderer.logicalToBattleWorld(x, y, layout);
    }
    return { x: x, y: y - ((layout && layout.battleOffsetY) || 0) };
  };

  NightSnackApp.prototype._findCellAt = function (x, y) {
    if (!this.engine) return -1;
    var wp = this.logicalToBattleWorld(x, y);
    for (var i = 0; i < this.engine.cells.length; i++) {
      var c = this.engine.cells[i];
      var r = EngineMod.getCellRect(c.row, c.col);
      if (wp.x >= r.x && wp.x <= r.x + r.w && wp.y >= r.y && wp.y <= r.y + r.h) return i;
    }
    return -1;
  };

  NightSnackApp.prototype._findCellWithMagnet = function (x, y, fromIdx) {
    var wp = this.logicalToBattleWorld(x, y);
    var exact = this._findCellAt(x, y);
    if (exact >= 0 && this.engine && this.engine.cells[exact] && this.engine.cells[exact].unlocked) {
      var ep = EngineMod.getCellCenter(this.engine.cells[exact].row, this.engine.cells[exact].col);
      return { idx: exact, snapped: false, snapX: ep.x, snapY: ep.y };
    }
    if (!this.engine) return { idx: -1, snapped: false, snapX: wp.x, snapY: wp.y };
    var fromUnit = (fromIdx >= 0 && this.engine.cells[fromIdx]) ? this.engine.cells[fromIdx].unit : null;
    var bestIdx = -1;
    var bestScore = 1e9;
    var bestPos = null;
    for (var i = 0; i < this.engine.cells.length; i++) {
      var c = this.engine.cells[i];
      if (!c.unlocked) continue;
      var r = EngineMod.getCellRect(c.row, c.col);
      var nearX = Math.max(r.x, Math.min(wp.x, r.x + r.w));
      var nearY = Math.max(r.y, Math.min(wp.y, r.y + r.h));
      var edgeDist = Math.hypot(wp.x - nearX, wp.y - nearY);
      if (edgeDist <= 45) {
        var isMergeTarget = Boolean(fromUnit && c.unit && i !== fromIdx && c.unit.id === fromUnit.id && c.unit.level === fromUnit.level && c.unit.level < 5);
        var score = edgeDist - (isMergeTarget ? 28 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
          bestPos = EngineMod.getCellCenter(c.row, c.col);
        }
      }
    }
    if (bestIdx >= 0 && bestPos) {
      return { idx: bestIdx, snapped: bestIdx !== fromIdx, snapX: bestPos.x, snapY: bestPos.y };
    }
    return { idx: exact, snapped: false, snapX: wp.x, snapY: wp.y };
  };

  NightSnackApp.prototype._resetDrag = function () {
    this.drag.pending = false;
    this.drag.active = false;
    this.drag.fromIdx = -1;
    this.drag.hoverIdx = -1;
    this.drag.snapped = false;
    this.drag.railHoverNode = -1;
    this.drag.isSliderDrag = false;
  };

  NightSnackApp.prototype.showToast = function (text, color, duration) {
    this.toast = { text: text, color: color || '#FEF08A', timer: duration || 2.0, maxTimer: duration || 2.0 };
  };

  NightSnackApp.prototype._hasActiveModal = function () {
    var mockAd = Ad.getMockAdState();
    if (mockAd && mockAd.active) return true;
    if (this.jukeboxOpen || this.dpsBoardOpen || this.guideOpen || (this.wardrobe && this.wardrobe.open) || this.gachaOpen || this.signinOpen || this.achieveOpen || this.offlineOpen || this.shortcutModalOpen || this.homeMoreOpen || this.shareCardOpen || this.settingsOpen || this.legalType || this.pauseOpen || (this.nameModal && this.nameModal.open)) return true;
    if (this.screen === 'BATTLE' && this.engine && (this.engine.phase === 'ROGUELIKE' || this.engine.phase === 'WIN' || this.engine.phase === 'FAIL')) return true;
    return false;
  };

  NightSnackApp.prototype._isMandatoryModal = function () {
    var mockAd = Ad.getMockAdState();
    if (mockAd && mockAd.active) return true;
    if (this.pauseOpen || (this.nameModal && this.nameModal.open)) return true;
    if (this.screen === 'BATTLE' && this.engine && (this.engine.phase === 'ROGUELIKE' || this.engine.phase === 'WIN' || this.engine.phase === 'FAIL')) return true;
    return false;
  };

  NightSnackApp.prototype._closeTopDismissibleModal = function () {
    if (this.legalType) { this.legalType = null; return true; }
    if (this.shareCardOpen) { this.shareCardOpen = false; return true; }
    if (this.wardrobe && this.wardrobe.open) { this.wardrobe.open = false; return true; }
    if (this.guideOpen) {
      this.guideOpen = false;
      if (this.guidePausedBattle && this.engine) this.engine.paused = false;
      this.guidePausedBattle = false;
      return true;
    }
    if (this.settingsOpen) { this.settingsOpen = false; return true; }
    if (this.jukeboxOpen) { this.jukeboxOpen = false; return true; }
    if (this.dpsBoardOpen) { this.dpsBoardOpen = false; return true; }
    if (this.gachaOpen) { this.gachaOpen = false; return true; }
    if (this.signinOpen) { this.signinOpen = false; return true; }
    if (this.achieveOpen) { this.achieveOpen = false; return true; }
    if (this.offlineOpen) { this.offlineOpen = false; return true; }
    if (this.shortcutModalOpen) { this.shortcutModalOpen = false; return true; }
    if (this.homeMoreOpen) { this.homeMoreOpen = false; return true; }
    return false;
  };

  NightSnackApp.prototype._isHitInTopModalLayer = function (hit) {
    if (!hit || !this.renderer || !this.renderer.hitRegions) return false;
    var regions = this.renderer.hitRegions;
    var lastBdIdx = -1;
    for (var i = regions.length - 1; i >= 0; i--) {
      if (regions[i].id === 'modal_backdrop') { lastBdIdx = i; break; }
    }
    if (lastBdIdx < 0) return true;
    var hitIdx = regions.indexOf(hit);
    return hitIdx > lastBdIdx;
  };

  NightSnackApp.prototype._onPointerDown = function (x, y) {
    this._lastTapPos = { x: x, y: y };
    Audio.unlock();
    var mockAd = Ad.getMockAdState();
    if (mockAd && mockAd.active) {
      var adHit = this.renderer.hitTest(x, y);
      if (adHit && adHit.id === 'btn_mock_ad_cancel') Ad.cancelMockAd();
      return;
    }

    var hit = this.renderer.hitTest(x, y);
    var modalOpen = this._hasActiveModal();
    if (this.wardrobe && this.wardrobe.open && hit && hit.id === 'btn_wardrobe_preview' && this._isHitInTopModalLayer(hit)) {
      this.wardrobe.dragging = true;
      this.wardrobe.dragMoved = false;
      this.wardrobe.startX = x;
      this.wardrobe.lastX = x;
      this.wardrobe.velYaw = 0;
      return;
    }
    if (hit && hit.id !== 'modal_backdrop' && (!modalOpen || this._isHitInTopModalLayer(hit))) {
      this.pressedHit = { id: hit.id, data: hit.data };
      this.btnPressTime = 0;
    }

    if (!modalOpen && this.screen === 'BATTLE' && this.engine && this.engine.phase === 'PLAYING') {
      var cellIdx = this._findCellAt(x, y);
      var downCell = cellIdx >= 0 ? this.engine.cells[cellIdx] : null;
      if (downCell && (downCell.unit || downCell.isSlider)) {
        var wpDown = this.logicalToBattleWorld(x, y);
        this.drag.pending = true;
        this.drag.active = false;
        this.drag.fromIdx = cellIdx;
        this.drag.hoverIdx = cellIdx;
        this.drag.isSliderDrag = !!downCell.isSlider;
        this.drag.railHoverNode = -1;
        this.drag.startX = x;
        this.drag.startY = y;
        this.drag.x = wpDown.x;
        this.drag.y = wpDown.y;
      }
    }
  };

  NightSnackApp.prototype._onPointerMove = function (x, y) {
    if (this.wardrobe && this.wardrobe.open && this.wardrobe.dragging) {
      var dx = x - (this.wardrobe.lastX || x);
      this.wardrobe.lastX = x;
      if (Math.abs(x - (this.wardrobe.startX || x)) >= 6) this.wardrobe.dragMoved = true;
      this.wardrobe.yaw = Math.max(-1.0, Math.min(1.0, (this.wardrobe.yaw || 0) + dx * 0.0085));
      this.wardrobe.velYaw = dx * 0.08;
      if (Math.abs(this.wardrobe.yaw - (this.wardrobe.lastTickYaw || 0)) >= 0.25) {
        this.wardrobe.lastTickYaw = this.wardrobe.yaw;
        if (Audio.playModelRotate) Audio.playModelRotate();
      }
      return;
    }
    if (this._hasActiveModal()) return;
    if (!this.drag.pending && !this.drag.active) return;
    var wpMove = this.logicalToBattleWorld(x, y);
    this.drag.x = wpMove.x;
    this.drag.y = wpMove.y;
    if (!this.drag.active && Math.hypot(x - this.drag.startX, y - this.drag.startY) >= 12) {
      this.drag.active = true;
      this.selectedCellIdx = -1;
      this.pressedHit = null;
    }
    if (this.drag.active) {
      if (this.drag.isSliderDrag && this.engine && this.engine.sliderRail && this.engine.getSliderRailNodeAt) {
        var rNode = this.engine.getSliderRailNodeAt(wpMove.x, wpMove.y);
        this.drag.railHoverNode = rNode;
        if (rNode >= 0 && rNode !== this.engine.sliderRail.activeIndex) {
          this.engine.slideRailTo(rNode);
          Platform.vibrateShort('light');
        }
      }
      var fromCellNow = this.engine && this.engine.cells[this.drag.fromIdx];
      if (!fromCellNow || !fromCellNow.unit) {
        this.drag.hoverIdx = -1;
        this.drag.snapped = false;
        return;
      }
      var prevHover = this.drag.hoverIdx;
      var mag = this._findCellWithMagnet(x, y, this.drag.fromIdx);
      this.drag.hoverIdx = mag.idx;
      this.drag.snapped = mag.snapped;
      this.drag.snapX = mag.snapX;
      this.drag.snapY = mag.snapY;
      if (mag.snapped && mag.idx !== prevHover && mag.idx >= 0) {
        var targetCell = this.engine && this.engine.cells[mag.idx];
        if (targetCell && fromCellNow && targetCell.unit && fromCellNow.unit && targetCell.unit.id === fromCellNow.unit.id && targetCell.unit.level === fromCellNow.unit.level) {
          Platform.vibrateShort('light');
        }
      }
    }
  };

  NightSnackApp.prototype._onPointerUp = function (x, y) {
    this._lastTapPos = { x: x, y: y };
    if (this.wardrobe && this.wardrobe.open && this.wardrobe.dragging) {
      this.wardrobe.dragging = false;
      var wasMoved = this.wardrobe.dragMoved;
      this.wardrobe.dragMoved = false;
      if (wasMoved) {
        this.pressedHit = null;
        return;
      }
    }
    var wasDragging = this.drag.active;
    var fromIdx = this.drag.fromIdx;
    var wasSliderDrag = this.drag.isSliderDrag;
    this._resetDrag();
    this.pressedHit = null;

    var modalOpen = this._hasActiveModal();
    if (wasDragging && !modalOpen && this.engine && this.engine.phase === 'PLAYING') {
      var wpUp = this.logicalToBattleWorld(x, y);
      if (wasSliderDrag && this.engine.sliderRail && this.engine.getSliderRailNodeAt) {
        var upRailNode = this.engine.getSliderRailNodeAt(wpUp.x, wpUp.y);
        if (upRailNode >= 0) {
          if (upRailNode !== this.engine.sliderRail.activeIndex) {
            this.engine.slideRailTo(upRailNode);
          }
          Audio.playButton();
          return;
        }
      }
      var fromCellUp = this.engine.cells[fromIdx];
      if (!fromCellUp || !fromCellUp.unit) return;
      var magUp = this._findCellWithMagnet(x, y, fromIdx);
      var toIdx = magUp.idx;
      if (toIdx >= 0) {
        var res = this.engine.tryDropUnit(fromIdx, toIdx);
        if (res.action === 'swap') Audio.playButton();
      }
      return;
    }

    if (this.screen === 'BATTLE' && this.engine && this.engine.phase === 'WIN' && this.resultSeq && this.resultSeq.stage !== 'ready' && !this.pauseOpen && !this.settingsOpen && !this.shareCardOpen && !this.legalType && !(this.nameModal && this.nameModal.open)) {
      if (this.resultSeq.elapsed >= 0.6) this.fastForwardResultSeq();
      return;
    }

    var hit = this.renderer.hitTest(x, y);
    if (modalOpen) {
      if (!hit || hit.id === 'modal_backdrop' || !this._isHitInTopModalLayer(hit)) {
        if (!this._isMandatoryModal() && this._closeTopDismissibleModal()) {
          Audio.playButton();
          if (this.canvasHelper && this.canvasHelper.ctx) this._render();
        }
        return;
      }
      this._handleButton(hit.id, hit.data);
      return;
    }

    if (!hit || hit.id === 'modal_backdrop') {
      if (this.screen === 'BATTLE' && this.engine && this.engine.phase === 'PLAYING') {
        var wpTap = this.logicalToBattleWorld(x, y);
        if (this.engine.tapEnemyAt) {
          var eTap = this.engine.tapEnemyAt(wpTap.x, wpTap.y);
          if (eTap && eTap.hit) {
            this.selectedCellIdx = -1;
            Audio.playButton();
            return;
          }
        }
        if (this.engine.sliderRail && this.engine.getSliderRailNodeAt) {
          var tapRailNode = this.engine.getSliderRailNodeAt(wpTap.x, wpTap.y);
          if (tapRailNode >= 0 && tapRailNode !== this.engine.sliderRail.activeIndex) {
            this.engine.slideRailTo(tapRailNode);
            Audio.playButton();
            return;
          }
        }
        if (this.engine.tapBreakableProp) {
          var propHit = this.engine.tapBreakableProp(wpTap.x, wpTap.y);
          if (propHit && propHit.hit) {
            this.selectedCellIdx = -1;
            Audio.playButton();
            return;
          }
        }
        var cIdx = this._findCellAt(x, y);
        if (cIdx >= 0) {
          var tappedCell = this.engine.cells[cIdx];
          if (tappedCell && tappedCell.unit) {
            this.selectedCellIdx = (this.selectedCellIdx === cIdx ? -1 : cIdx);
            Audio.playButton();
          } else if (tappedCell && tappedCell.unlocked && this.engine.summonAtCell) {
            this.selectedCellIdx = -1;
            var sRes = this.engine.summonAtCell(cIdx);
            if (sRes.ok) {
              Audio.playButton();
              Platform.vibrateShort('light');
            } else if (sRes.reason === 'NO_GOLD') {
              if (Audio.playErrorBuzz) Audio.playErrorBuzz();
              this.triggerButtonShake('btn_summon');
              this.uiBtnFlashes.btn_summon = 0.45;
              var nowEmpty = Date.now();
              if (nowEmpty - (this._lastEmptyTapToastAt || 0) >= 1600) {
                this._lastEmptyTapToastAt = nowEmpty;
                this.showToast('金币不足（还差 ' + (sRes.need || 0) + ' 金），点障碍物可集火赚金！', '#F59E0B', 2.0);
              }
            }
          } else if (tappedCell && !tappedCell.unlocked) {
            this.selectedCellIdx = -1;
            var nowLock = Date.now();
            if (nowLock - (this._lastLockedTapToastAt || 0) >= 1400) {
              this._lastLockedTapToastAt = nowLock;
              this.showToast('🔒 击碎附近障碍物或推进波次自动解锁该餐盘！', '#38BDF8', 2.0);
            }
          } else {
            this.selectedCellIdx = -1;
          }
        } else {
          this.selectedCellIdx = -1;
        }
      }
      return;
    }
    this.selectedCellIdx = -1;
    this._handleButton(hit.id, hit.data);
  };

  function drawFromBag(pool, bag, lastVal) {
    if (!pool || pool.length === 0) return '';
    if (bag.length === 0) {
      for (var i = 0; i < pool.length; i++) bag.push(pool[i]);
      for (var j = bag.length - 1; j > 0; j--) {
        var r = Math.floor(Math.random() * (j + 1));
        var tmp = bag[j]; bag[j] = bag[r]; bag[r] = tmp;
      }
      if (bag.length > 1 && bag[bag.length - 1] === lastVal) {
        var first = bag[0];
        bag[0] = bag[bag.length - 1];
        bag[bag.length - 1] = first;
      }
    }
    return bag.pop();
  }

  NightSnackApp.prototype.openModelViewer = function (kind, id) {
    var k = kind === 'enemy' ? 'enemy' : 'food';
    var save = Storage.get();
    var eqSk = k === 'food'
      ? (Storage.getEquippedFoodSkin ? Storage.getEquippedFoodSkin(id) : 'default')
      : (Storage.getEquippedEnemySkin ? Storage.getEquippedEnemySkin(id) : 'default');
    var metaLv = (k === 'food' && Storage.getFoodMetaLevel) ? Math.min(5, Math.max(1, Storage.getFoodMetaLevel(id))) : 1;
    var fStatLv = (k === 'food' && save.foodStats && save.foodStats[id] && save.foodStats[id].highestLv) ? save.foodStats[id].highestLv : 1;
    this.wardrobe.open = true;
    this.wardrobe.kind = k;
    this.wardrobe.id = id;
    this.wardrobe.skinId = eqSk;
    this.wardrobe.previewAnim = 0.25;
    this.wardrobe.yaw = 0;
    this.wardrobe.velYaw = 0;
    this.wardrobe.zoom = 1.0;
    this.wardrobe.animMode = 'idle';
    this.wardrobe.previewLv = Math.max(1, Math.min(5, Math.max(metaLv, fStatLv)));
    this.wardrobe.dragging = false;
    this.wardrobe.dragMoved = false;
    this.wardrobe.lastTickYaw = 0;
    this.wardrobe.prevBgmMode = (Audio.getBgmState && Audio.getBgmState().mode) || 'home';
    if (Audio.playModelZoom) Audio.playModelZoom();
    if (Audio.setBgmMode) Audio.setBgmMode('showcase', this.selectedChapter);
  };

  NightSnackApp.prototype.closeModelViewer = function () {
    if (!this.wardrobe) return;
    this.wardrobe.open = false;
    this.wardrobe.dragging = false;
    if (Audio.setBgmMode) Audio.setBgmMode(this.wardrobe.prevBgmMode || 'home', this.selectedChapter);
  };

  NightSnackApp.prototype._uiStateKey = function () {
    return [
      this.screen,
      this.pauseOpen ? 1 : 0,
      this.settingsOpen ? 1 : 0,
      this.signinOpen ? 1 : 0,
      this.gachaOpen ? 1 : 0,
      this.achieveOpen ? 1 : 0,
      this.offlineOpen ? 1 : 0,
      this.jukeboxOpen ? 1 : 0,
      this.dpsBoardOpen ? 1 : 0,
      this.homeMoreOpen ? 1 : 0,
      this.shortcutModalOpen ? 1 : 0,
      this.shareCardOpen ? 1 : 0,
      this.legalType || '',
      (this.wardrobe && this.wardrobe.open) ? 1 : 0,
      (this.nameModal && this.nameModal.open) ? 1 : 0,
      (this.engine && this.engine.phase) || ''
    ].join('|');
  };

  NightSnackApp.prototype._handleButton = function (id, data) {
    var self = this;
    var save = Storage.get();
    var tapPos = this._lastTapPos || { x: 375, y: 667 };
    var preUiKey = this._uiStateKey();
    this.triggerButtonBounce(id + (data !== undefined && data !== null ? (':' + data) : ''));
    Audio.playButton();

    switch (id) {
      case 'btn_mock_ad_cancel': Ad.cancelMockAd(); break;
      case 'btn_home_hero':
        if (data && this.homeHeroAnim) {
          this.homeHeroAnim[data] = 0.34;
          var hCfg = Config.FOODS[data];
          if (hCfg && hCfg.lines && hCfg.lines.length > 0) {
            this.homeHeroSpeech = { text: '“' + hCfg.lines[Math.floor(Math.random() * hCfg.lines.length)] + '”', timer: 2.0 };
          }
          Audio.playShoot(data);
        }
        break;
      case 'btn_home_ch_prev':
        this.prevChapterBgKey = (Config.CHAPTERS[(this.selectedChapter || 1) - 1] || Config.CHAPTERS[0]).bgKey;
        this.selectedChapter = this.selectedChapter <= 1 ? 8 : (this.selectedChapter - 1);
        this.chapterFade = 0.30;
        if (NS.Assets && NS.Assets.preloadChapter) NS.Assets.preloadChapter(this.selectedChapter);
        Audio.setBgmMode('home', this.selectedChapter);
        if (save.unlockedLevel < (this.selectedChapter - 1) * 10 + 1) {
          this.showToast('🔒 第' + this.selectedChapter + '章未解锁 · 通关第' + ((this.selectedChapter - 1) * 10) + '关开启', '#FACC15', 1.8);
        }
        break;
      case 'btn_home_ch_next':
        this.prevChapterBgKey = (Config.CHAPTERS[(this.selectedChapter || 1) - 1] || Config.CHAPTERS[0]).bgKey;
        this.selectedChapter = this.selectedChapter >= 8 ? 1 : (this.selectedChapter + 1);
        this.chapterFade = 0.30;
        if (NS.Assets && NS.Assets.preloadChapter) NS.Assets.preloadChapter(this.selectedChapter);
        Audio.setBgmMode('home', this.selectedChapter);
        if (save.unlockedLevel < (this.selectedChapter - 1) * 10 + 1) {
          this.showToast('🔒 第' + this.selectedChapter + '章未解锁 · 通关第' + ((this.selectedChapter - 1) * 10) + '关开启', '#FACC15', 1.8);
        }
        break;
      case 'btn_home_chef':
        var chefTip = drawFromBag(Config.CHEF_TIPS, this._chefBag, this._lastChefTip);
        this._lastChefTip = chefTip;
        this.chefMood = this.chefMood === 'happy' ? 'cheer' : 'happy';
        this.chefSpeech = { text: chefTip, timer: 4.2 };
        if (Audio.playRecover) Audio.playRecover();
        break;
      case 'btn_jukebox':
        this.jukeboxOpen = true;
        break;
      case 'btn_bgm_quick_next':
        if (Audio.cycleNextBgm) {
          var nextTr = Audio.cycleNextBgm(this.jukeboxTab === 'hype' || this.jukeboxTab === 'fun' || this.jukeboxTab === 'chill' ? this.jukeboxTab : 'all');
          if (nextTr) this.showToast('🎵 正在播放：' + nextTr.name, '#FACC15', 2.0);
        }
        break;
      case 'btn_jukebox_tab':
        this.jukeboxTab = data || 'all';
        this.jukeboxPage = 0;
        break;
      case 'btn_jukebox_page':
        this.jukeboxPage = Number(data) || 0;
        break;
      case 'btn_jukebox_pick':
        if (Audio.setUserBgmTrack) Audio.setUserBgmTrack(data);
        var trackDisp = (Config.getBgmDisplayName && data !== 'auto') ? Config.getBgmDisplayName(data) : '';
        this.showToast(data === 'auto' ? '已切换：随章节自动切歌' : ('正在播放：' + trackDisp), '#4ADE80', 1.8);
        break;
      case 'btn_jukebox_close':
        this.jukeboxOpen = false;
        break;
      case 'btn_home_theme':
        if (NS.Assets && NS.Assets.loadSubpackage) NS.Assets.loadSubpackage('assets_bg');
        if (Storage.cycleHomeBgTheme) {
          var thNext = Storage.cycleHomeBgTheme();
          this.chapterFade = 0.25;
          if (Audio.setBgmMode) Audio.setBgmMode('home', this.selectedChapter);
          this.showToast('🎨 主页场景：' + thNext.name, '#FACC15', 1.8);
        }
        break;
      case 'btn_home_name_plaque':
        this.nameModal = { open: true, draft: Storage.getPlayerName ? Storage.getPlayerName() : '', fromFirstWin: false, engraveAnim: 0 };
        break;
      case 'btn_name_dice':
        this.nameModal.draft = Storage.getRandomChefName ? Storage.getRandomChefName(this.nameModal.draft) : '深夜干饭王';
        break;
      case 'btn_name_edit':
        if (Platform.openTextInput) {
          var selfName = this;
          Platform.openTextInput({
            title: '请输入厨神大名（1~8汉字）',
            defaultValue: selfName.nameModal.draft || '',
            maxLength: 12
          }, function (val) {
            var clean = Storage.sanitizeChefName ? Storage.sanitizeChefName(val) : String(val || '').trim();
            if (clean) selfName.nameModal.draft = clean;
          });
        }
        break;
      case 'btn_name_confirm':
        var cand = this.nameModal.draft || (Storage.getRandomChefName ? Storage.getRandomChefName() : '深夜干饭王');
        var nameRes = Storage.setPlayerName ? Storage.setPlayerName(cand) : { ok: true, name: cand };
        if (nameRes.ok) {
          if (Audio.playNameEngrave) Audio.playNameEngrave();
          this.spawnShopBurst('vfx_shop_burst', 375, 422, 180);
          var nextLvAfterName = this.nameModal.nextLevelId || null;
          this.nameModal.open = false;
          this.nameModal.nextLevelId = null;
          this.showToast('👑 厨神大名「' + nameRes.name + '」已刻上牌匾！', '#FACC15', 2.2);
          if (nextLvAfterName) this.startLevel(nextLvAfterName, 'campaign');
        } else {
          this.showToast('请输入有效大名或摇个骰子！', '#F59E0B', 1.8);
        }
        break;
      case 'btn_name_close':
        var nextLvSkip = this.nameModal.nextLevelId || null;
        this.nameModal.open = false;
        this.nameModal.nextLevelId = null;
        if (nextLvSkip) this.startLevel(nextLvSkip, 'campaign');
        break;
      case 'btn_tut_skip':
        if (this.engine && this.engine.skipTutorialV14) this.engine.skipTutorialV14();
        this.showToast('已跳过新手互动教程', '#94A3B8', 1.5);
        break;
      case 'btn_tut_synergy_ok':
        if (this.engine && this.engine.ackTutorialSynergy) {
          this.engine.ackTutorialSynergy();
          if (Audio.playTutorialDing) Audio.playTutorialDing();
        }
        break;
      case 'btn_replay_tutorial':
        this.guideOpen = false;
        this.pauseOpen = false;
        if (Storage.resetTutorialV14) Storage.resetTutorialV14();
        this.startLevel(1, 'campaign', { forceTutorialV14: true });
        this.showToast('🎓 已开启小白 5 步互动教程', '#38BDF8', 2.0);
        break;
      case 'btn_start_current':
        var chSel = Math.max(1, Math.min(8, this.selectedChapter || Math.ceil(save.unlockedLevel / 10)));
        var chMinLv = (chSel - 1) * 10 + 1;
        if (save.unlockedLevel >= chMinLv) {
          this.startLevel(Math.min(save.unlockedLevel, chSel * 10), 'campaign');
        } else {
          this.triggerButtonShake('btn_start_current');
          this.showToast('请先通关第' + (chMinLv - 1) + '关解锁该章节！', '#F59E0B', 2.0);
        }
        break;
      case 'btn_dps_board':
        this.dpsBoardOpen = true;
        if (NS.Analytics) NS.Analytics.track('dps_board_open', { tab: this.dpsBoardTab });
        break;
      case 'btn_dps_tab':
        this.dpsBoardTab = data || 'total';
        break;
      case 'btn_dps_close':
        this.dpsBoardOpen = false;
        break;
      case 'btn_dps_inspect_3d':
        if (data) this.openModelViewer('food', data);
        break;
      case 'btn_start_endless': this.startLevel(999, 'endless'); break;
      case 'btn_chapter_ribbon':
      case 'btn_level_select':
        if (NS.Assets && NS.Assets.loadSubpackage) NS.Assets.loadSubpackage('chapter_expand');
        this.selectedChapter = Math.ceil(save.unlockedLevel / 10);
        this.screen = 'LEVEL_SELECT';
        break;
      case 'btn_tab_chapter': this.selectedChapter = data; break;
      case 'btn_star_chest':
        var chestRes = Storage.claimStarChest(data);
        if (chestRes.ok) {
          if (Audio.playChest) Audio.playChest();
          if (Audio.playShopBuy) Audio.playShopBuy();
          Platform.vibrateShort('light');
          this.spawnShopBurst('vfx_chest_open_glow', tapPos.x, tapPos.y, 180);
          this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 150);
          this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 12);
          if (NS.Analytics) NS.Analytics.track('star_chest_claim', { chestId: data });
        } else {
          this.triggerButtonShake('btn_star_chest:' + data);
          this.showToast('星星数量尚未达到该宝箱要求！', '#F59E0B', 1.8);
        }
        break;
      case 'btn_back_home': this.screen = 'HOME'; this.resultSeq = null; break;
      case 'btn_pick_level': this.startLevel(data, 'campaign'); break;
      case 'btn_home_guide':
      case 'btn_chef_open_guide':
        if (NS.Assets && NS.Assets.loadSubpackage) NS.Assets.loadSubpackage('chapter_expand');
        this.guideOpen = true;
        this.guideTab = 'synergy';
        this.guidePausedBattle = false;
        break;
      case 'btn_battle_synergy_guide':
        if (NS.Assets && NS.Assets.loadSubpackage) NS.Assets.loadSubpackage('chapter_expand');
        if (this.engine) {
          this.engine.paused = true;
          this.guidePausedBattle = true;
        }
        this.guideOpen = true;
        this.guideTab = 'synergy';
        break;
      case 'btn_guide_tab':
        this.guideTab = data || 'synergy';
        break;
      case 'btn_guide_close':
        this.guideOpen = false;
        if (this.guidePausedBattle && this.engine) {
          this.engine.paused = false;
        }
        this.guidePausedBattle = false;
        break;
      case 'btn_guide_jump_food':
        if (this.screen === 'BATTLE' && this.engine) {
          this.showToast('战斗结束后可在图鉴查看详情！', '#FACC15', 1.6);
        } else {
          this.guideOpen = false;
          this.screen = 'CODEX';
          this.codexTab = 'foods';
          this.codexSelected = data || 'food_01';
        }
        break;
      case 'btn_codex':
        if (NS.Assets && NS.Assets.loadSubpackage) NS.Assets.loadSubpackage('hero_evo');
        this.screen = 'CODEX';
        break;
      case 'btn_codex_tab':
        this.codexTab = data;
        this.codexEnemyPage = 0;
        this.codexFoodPage = 0;
        break;
      case 'btn_codex_food_page':
        this.codexFoodPage = Number(data) || 0;
        break;
      case 'btn_codex_enemy_page':
        this.codexEnemyPage = Number(data) || 0;
        break;
      case 'btn_codex_pick':
        this.codexSelected = data;
        var pkKind = this.codexTab === 'foods' ? 'food' : 'enemy';
        var pkUnlocked = pkKind === 'food'
          ? (save.unlockedFoods.indexOf(data) !== -1)
          : (((Config.ENEMIES[data] || {}).isBoss ? save.seenBosses : save.seenEnemies).indexOf(data) !== -1);
        if (pkUnlocked) {
          this.openModelViewer(pkKind, data);
        }
        break;
      case 'btn_open_wardrobe':
        if (data && data.id) {
          this.openModelViewer(data.kind === 'enemy' ? 'enemy' : 'food', data.id);
        }
        break;
      case 'btn_wardrobe_close':
        this.closeModelViewer();
        break;
      case 'btn_mv_zoom':
        var zList = [1.0, 1.5, 2.0];
        var zIdx = zList.indexOf(this.wardrobe.zoom || 1.0);
        this.wardrobe.zoom = zList[(zIdx + 1) % zList.length];
        if (Audio.playModelZoom) Audio.playModelZoom();
        break;
      case 'btn_mv_anim':
        this.wardrobe.animMode = this.wardrobe.animMode === 'attack' ? 'idle' : 'attack';
        this.wardrobe.previewAnim = 0.34;
        break;
      case 'btn_mv_lv':
        this.wardrobe.previewLv = ((this.wardrobe.previewLv || 1) % 5) + 1;
        this.wardrobe.previewAnim = 0.25;
        if (Audio.playModelZoom) Audio.playModelZoom();
        break;
      case 'btn_wardrobe_pick_skin':
        this.wardrobe.skinId = data || 'default';
        this.wardrobe.previewAnim = 0.34;
        if (this.wardrobe.kind === 'enemy' && Audio.playEnemySkinSfx) Audio.playEnemySkinSfx(this.wardrobe.skinId);
        else if (Audio.playFoodSkinSfx) Audio.playFoodSkinSfx(this.wardrobe.skinId);
        break;
      case 'btn_wardrobe_preview':
        this.wardrobe.previewAnim = 0.34;
        if (this.wardrobe.kind === 'enemy' && Audio.playEnemySkinSfx) Audio.playEnemySkinSfx(this.wardrobe.skinId);
        else if (Audio.playFoodSkinSfx) Audio.playFoodSkinSfx(this.wardrobe.skinId);
        break;
      case 'btn_wardrobe_equip':
        if (this.wardrobe.kind === 'enemy') Storage.equipEnemySkin(this.wardrobe.id, this.wardrobe.skinId);
        else Storage.equipFoodSkin(this.wardrobe.id, this.wardrobe.skinId);
        if (Audio.playSkinEquip) Audio.playSkinEquip();
        this.showToast('✨ 换装成功！战斗中立即生效', '#4ADE80', 1.8);
        break;
      case 'btn_wardrobe_ad':
        Ad.showRewardedAd('AD_10', {
          onReward: function () {
            var adRes = Storage.advanceSkinAdUnlock(self.wardrobe.kind, self.wardrobe.id, self.wardrobe.skinId);
            if (adRes.unlocked) {
              if (Audio.playSkinEquip) Audio.playSkinEquip();
              self.showToast('🎉 皮肤已解锁并自动穿戴！', '#FACC15', 2.2);
            } else {
              self.showToast('解锁进度 +1 (' + adRes.progress + '/' + adRes.target + ')', '#38BDF8', 1.8);
            }
          },
          onCancel: function () {
            self.showToast('未完整观看广告，暂未增加进度', '#F59E0B', 1.8);
          }
        });
        break;
      case 'btn_wardrobe_shard':
        var shRes = Storage.buySkinWithShards(this.wardrobe.kind, this.wardrobe.id, this.wardrobe.skinId);
        if (shRes.ok) {
          if (Audio.playSkinEquip) Audio.playSkinEquip();
          this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 160);
          this.showToast('✨ 碎片兑换成功！已穿戴新皮肤', '#4ADE80', 2.0);
        } else {
          if (Audio.playErrorBuzz) Audio.playErrorBuzz();
          this.showToast('皮肤碎片不足，需 ' + (shRes.need || 0) + ' 个！', '#F59E0B', 2.0);
        }
        break;
      case 'btn_wardrobe_iap':
        var iapRes = Storage.unlockSkinByIap(this.wardrobe.kind, this.wardrobe.id, this.wardrobe.skinId);
        if (iapRes.ok) {
          if (Audio.playSkinEquip) Audio.playSkinEquip();
          this.showToast('⚡ 已解锁并穿戴限定皮肤！', '#FACC15', 2.0);
        }
        break;
      case 'btn_codex_claim':
        Storage.claimCodexReward(data.group, data.id);
        this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 150);
        this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 10);
        Platform.vibrateShort('light');
        break;
      case 'btn_codex_claim_all':
        Storage.claimAllCodex();
        this.spawnShopBurst('vfx_chest_open_glow', 620, 52, 160);
        this.spawnCoinFlight(620, 52, 44, 51, 14);
        Platform.vibrateShort('light');
        break;
      case 'btn_codex_upgrade':
        var upRes = Storage.upgradeFoodMeta(data);
        if (upRes.ok) {
          if (Audio.playUpgradePower) Audio.playUpgradePower();
          Platform.vibrateShort('light');
          this.spawnShopBurst('vfx_upgrade_arrow', 209, 1230, 170);
          this.spawnShopBurst('vfx_shop_burst', 209, 1230, 150);
          this.spawnCoinFlight(209, 1230, 350, 350, 5);
          if (NS.Analytics) NS.Analytics.track('codex_upgrade', { foodId: data, level: upRes.level });
          this.showToast('升至Lv.' + upRes.level + '！永久暴击伤害 +' + upRes.critBonusPct + '%', '#4ADE80', 2.2);
        } else if (upRes.reason === 'NO_ING') {
          this.triggerButtonShake('btn_codex_upgrade');
          this.showToast('还差 ' + upRes.need + ' 份食材！闯关可获取', '#F59E0B', 2.0);
        } else if (upRes.reason === 'MAX_LEVEL') {
          this.triggerButtonShake('btn_codex_upgrade');
          this.showToast('该美食已达满级！', '#FACC15', 1.8);
        }
        break;
      case 'btn_decor':
        if (NS.Assets && NS.Assets.loadSubpackage) NS.Assets.loadSubpackage('chapter_expand');
        this.screen = 'DECOR';
        break;
      case 'btn_decor_tab':
        this.decorTab = data || 'decor';
        break;
      case 'btn_talent_upgrade':
        var talRes = Storage.upgradeTalent ? Storage.upgradeTalent(data) : { ok: false };
        if (talRes.ok) {
          if (Audio.playUpgradePower) Audio.playUpgradePower();
          Platform.vibrateShort('light');
          this.spawnShopBurst('vfx_upgrade_arrow', tapPos.x, tapPos.y, 175);
          this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 150);
          if (NS.Analytics) NS.Analytics.track('talent_upgrade', { talentId: data, level: talRes.level });
          this.showToast(talRes.item.name + ' 升至 Lv.' + talRes.level + '！', '#4ADE80', 2.0);
        } else {
          this.triggerButtonShake('btn_talent_upgrade:' + data);
          this.showToast(talRes.reason === 'MAX_LEVEL' ? '该天赋已满级！' : ('金币不足，还差 ' + (talRes.need || 0) + ' 币！'), '#F59E0B', 2.0);
        }
        break;
      case 'btn_shop':
        this.screen = 'SHOP';
        if (NS.Analytics) NS.Analytics.track('shop_open', { iapEnabled: Ad.IAPService.isEnabled() });
        break;
      case 'btn_gacha':
      case 'btn_open_gacha':
        this.gachaOpen = true;
        this.gachaAnim = { phase: 'idle', timer: 0, dur: 0.55, results: [], hasJackpot: false };
        break;
      case 'btn_gacha_close':
        this.gachaOpen = false;
        break;
      case 'btn_gacha_free':
        this._doGachaRoll('free');
        break;
      case 'btn_gacha_ad':
        Ad.showRewardedAd('AD_11', {
          onReward: function () { self._doGachaRoll('ad'); },
          onCancel: function () { self.showToast('未完整观看视频，暂未扭蛋', '#F59E0B', 1.8); },
          onFallback: function (msg) { self.showToast(msg, '#38BDF8', 2.2); }
        });
        break;
      case 'btn_gacha_coin1':
        this._doGachaRoll('coin_1');
        break;
      case 'btn_gacha_coin5':
        this._doGachaRoll('coin_5');
        break;
      case 'btn_shop_daily_free':
        var freeRes = Storage.claimShopDailyFree ? Storage.claimShopDailyFree() : { ok: false };
        if (freeRes.ok) {
          if (Audio.playShopBuy) Audio.playShopBuy();
          Platform.vibrateShort('light');
          this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 170);
          this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 12);
          this.showToast('集市每日好礼：+100金币 +3食材！', '#4ADE80', 2.2);
        }
        break;
      case 'btn_shop_ad_supply':
        Ad.showRewardedAd('AD_07', {
          onReward: function () {
            var d = Storage.get();
            d.summonTickets += 1;
            d.skinShards += 2;
            d.totalCoins += 80;
            Storage.save();
            if (Audio.playChest) Audio.playChest();
            self.spawnShopBurst('vfx_chest_open_glow', tapPos.x, tapPos.y, 175);
            self.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 12);
            self.showToast('补给礼盒已领取：+80金币 +1券 +2碎片！', '#4ADE80', 2.4);
          }
        });
        break;
      case 'btn_shop_shard_skin':
        var skRes = Storage.exchangeSkinShards ? Storage.exchangeSkinShards() : { ok: false };
        if (skRes.ok) {
          if (Audio.playLv5Celebration) Audio.playLv5Celebration();
          this.spawnShopBurst('vfx_chest_open_glow', tapPos.x, tapPos.y, 190);
          this.showToast('🎉 已解锁【黄金汉堡王】传说外观！', '#FACC15', 2.5);
        } else {
          this.triggerButtonShake('btn_shop_shard_skin');
          this.showToast('还差 ' + (skRes.need || 0) + ' 个皮肤碎片！', '#F59E0B', 2.0);
        }
        break;
      case 'btn_shop_iap':
        Ad.IAPService.requestReservedOrder(data);
        break;
      case 'btn_decor_upgrade':
        var decRes = Storage.upgradeDecor(data);
        if (decRes.ok) {
          if (Audio.playShopBuy) Audio.playShopBuy();
          if (Audio.playChest) Audio.playChest();
          Platform.vibrateShort('light');
          this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 175);
          this.spawnShopBurst('vfx_upgrade_arrow', tapPos.x, tapPos.y, 145);
          this.spawnCoinFlight(tapPos.x, tapPos.y, 375, 166, 6);
          if (NS.Analytics) NS.Analytics.track('decor_upgrade', { decorId: data });
          this.showToast('厨房装饰升级成功！全队战力提升！', '#4ADE80', 2.0);
        } else {
          this.triggerButtonShake('btn_decor_upgrade:' + data);
          this.showToast(decRes.reason === 'OWNED' ? '该装饰已装备啦！' : '星星或食材不足，先去闯关收集吧！', '#F59E0B', 2.0);
        }
        break;
      case 'btn_daily':
        if (NS.Assets && NS.Assets.loadSubpackage) NS.Assets.loadSubpackage('chapter_expand');
        this.screen = 'DAILY';
        break;
      case 'btn_daily_start': this.startLevel(901, 'daily'); break;
      case 'btn_daily_retry_ad':
        Ad.showRewardedAd('AD_08', {
          onReward: function () { self.startLevel(901, 'daily'); }
        });
        break;
      case 'btn_home_more_welfare':
        this.homeMoreOpen = true;
        break;
      case 'btn_home_more_close':
        this.homeMoreOpen = false;
        break;
      case 'btn_rank':
        this.homeMoreOpen = false;
        if (NS.Assets && NS.Assets.loadSubpackage) NS.Assets.loadSubpackage('chapter_expand');
        this.screen = 'RANK';
        if (NS.CloudSync && NS.CloudSync.fetchLeaderboard) {
          NS.CloudSync.fetchLeaderboard(10, function (res) {
            if (res && Array.isArray(res.list)) {
              self.cloudRankList = res.list;
              self.cloudRankSource = res.source || 'local_mock';
            }
          });
        }
        break;
      case 'btn_rank_share':
        if (Audio.playShareSnap) Audio.playShareSnap();
        var topFoodList = (Storage.getTopDpsFoods ? Storage.getTopDpsFoods(1) : ['food_01']);
        var mvpFoodId = topFoodList[0] || 'food_01';
        var mvpHighestLv = (save.foodStats && save.foodStats[mvpFoodId] && save.foodStats[mvpFoodId].highestLv) ? save.foodStats[mvpFoodId].highestLv : 1;
        var rankSummary = {
          mode: 'rank_invite',
          levelId: save.unlockedLevel || 1,
          waveReached: save.endlessBestWave || 0,
          mvpFoodId: mvpFoodId,
          mvpFoodLevel: mvpHighestLv,
          kills: (save.achievements && save.achievements.stats && save.achievements.stats.totalKills) || 0,
          mergeCount: (save.achievements && save.achievements.stats && save.achievements.stats.totalMerges) || 0,
          maxCombo: 0,
          intactSnacks: 5
        };
        if (NS.Analytics) NS.Analytics.track('rank_share_invite', { levelId: rankSummary.levelId, endless: rankSummary.waveReached });
        var rankCard = NS.RenderArt.generateShareCard(rankSummary, save);
        if (Platform.env === 'WECHAT' || Platform.env === 'DOUYIN') {
          Platform.shareReport(rankSummary, rankCard);
          this.showToast('📢 已拉起好友邀战分享！', '#38BDF8', 2.0);
        } else {
          this.shareCardCanvas = rankCard;
          this.shareCardOpen = true;
          this.showToast('📢 邀战海报已生成，可保存或分享！', '#38BDF8', 2.2);
        }
        break;
      case 'btn_signin': this.signinOpen = true; break;
      case 'btn_signin_claim':
        var siRes = Storage.claimSignin();
        if (siRes.ok) {
          if (Audio.playChest) Audio.playChest();
          Platform.vibrateShort('light');
          this.spawnShopBurst('vfx_chest_open_glow', tapPos.x, tapPos.y, 175);
          this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 12);
          if (NS.Analytics) NS.Analytics.track('signin_claim', { day: siRes.reward.day, type: siRes.reward.type });
          this.showToast('签到成功：' + siRes.reward.label + '！', '#4ADE80', 2.2);
        }
        break;
      case 'btn_signin_close': this.signinOpen = false; break;
      case 'btn_achieve': this.achieveOpen = true; break;
      case 'btn_ach_claim':
        Storage.claimAchievement(data);
        this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 150);
        this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 10);
        Platform.vibrateShort('light');
        break;
      case 'btn_ach_claim_all':
        Storage.claimAllAchievements();
        this.spawnShopBurst('vfx_chest_open_glow', tapPos.x, tapPos.y, 165);
        this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 14);
        Platform.vibrateShort('light');
        break;
      case 'btn_ach_equip': Storage.equipTitle(data); break;
      case 'btn_ach_close': this.achieveOpen = false; break;
      case 'btn_off_base':
        Storage.claimOffline(1);
        this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 160);
        this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 12);
        this.offlineOpen = false;
        break;
      case 'btn_off_double':
        Ad.showRewardedAd('AD_06', {
          onReward: function () {
            Storage.claimOffline(2);
            self.spawnShopBurst('vfx_chest_open_glow', 375, 620, 190);
            self.spawnCoinFlight(375, 620, 44, 51, 14);
            self.offlineOpen = false;
          }
        });
        break;
      case 'btn_supply_box':
        this.homeMoreOpen = false;
        Ad.showRewardedAd('AD_07', {
          onReward: function () {
            var d = Storage.get();
            d.summonTickets += 1;
            d.skinShards += 2;
            d.totalCoins += 80;
            Storage.save();
            if (Audio.playChest) Audio.playChest();
            if (Audio.playShopBuy) Audio.playShopBuy();
            Platform.vibrateShort('light');
            self.spawnShopBurst('vfx_chest_open_glow', 74, 406, 175);
            self.spawnCoinFlight(74, 406, 44, 51, 12);
            self.showToast('补给箱已领取：+80金币 +1召唤券 +2碎片！', '#4ADE80', 2.4);
          },
          onCancel: function () {
            self.showToast('未完整观看广告，暂未发放奖励', '#F59E0B', 2.0);
          }
        });
        break;
      case 'btn_toggle_mute':
        if (Audio.toggleMute) {
          var mutedNow = Audio.toggleMute();
          this.showToast(mutedNow ? '🔇 已全部静音' : '🔊 已恢复声音', mutedNow ? '#F87171' : '#4ADE80', 1.6);
        }
        break;
      case 'btn_settings': this.settingsOpen = true; break;
      case 'btn_set_music': save.settings.music = !save.settings.music; Storage.save(); break;
      case 'btn_set_sfx': save.settings.sfx = !save.settings.sfx; Storage.save(); break;
      case 'btn_set_vib': save.settings.vibration = !save.settings.vibration; Storage.save(); break;
      case 'btn_set_clean_vfx':
        save.settings.cleanVfx = !(save.settings.cleanVfx !== false);
        Storage.save();
        this.showToast(save.settings.cleanVfx ? '✨ 已开启清爽特效模式（推荐）' : '🎆 已切换华丽特效模式', '#38BDF8', 1.8);
        break;
      case 'btn_set_qual':
        var order = ['high', 'medium', 'low'];
        save.settings.quality = order[(order.indexOf(save.settings.quality) + 1) % order.length];
        this._manualQualityOverride = true;
        if (this.canvasHelper && this.canvasHelper.setDprCap) {
          var rec = Platform.getRecommendedDprCap ? Platform.getRecommendedDprCap() : 2.0;
          var nextCap = save.settings.quality === 'low' ? 1.35 : (save.settings.quality === 'medium' ? Math.min(1.75, rec) : rec);
          this.canvasHelper.setDprCap(nextCap);
        }
        Storage.save();
        break;
      case 'btn_set_terms': this.legalType = 'terms'; break;
      case 'btn_set_privacy': this.legalType = 'privacy'; break;
      case 'btn_add_my_miniprogram':
        var addRes = Storage.claimAddMiniProgramTip ? Storage.claimAddMiniProgramTip() : { ok: false };
        if (addRes.ok) {
          if (Audio.playShopBuy) Audio.playShopBuy();
          this.spawnCoinFlight(375, 850, 44, 51, 8);
          this.showToast('⭐ 已记录收藏！赠 +50 启动金币', '#4ADE80', 2.4);
        } else {
          this.showToast('⭐ 点击右上角「•••」即可添加到我的小程序！', '#38BDF8', 2.4);
        }
        break;
      case 'btn_legal_close': this.legalType = null; break;
      case 'btn_set_close': this.settingsOpen = false; break;
      case 'btn_pause': this.pauseOpen = true; break;
      case 'btn_pause_resume': this.pauseOpen = false; break;
      case 'btn_pause_retry': this.startLevel(this.engine.levelId, this.engine.mode); break;
      case 'btn_pause_settings': this.settingsOpen = true; break;
      case 'btn_pause_home':
        this.pauseOpen = false;
        this.resultSeq = null;
        this.screen = 'HOME';
        if (Audio.setAdaptiveIntensity) Audio.setAdaptiveIntensity(0);
        Audio.setBgmMode('home', this.selectedChapter);
        if (this.pendingShortcutPrompt) {
          this.pendingShortcutPrompt = false;
          var spSave1 = Storage.get();
          if (!spSave1.shortcutPrompted && !spSave1.shortcutClaimed && !spSave1.miniProgramAdded) {
            spSave1.shortcutPrompted = true;
            Storage.save();
            this.shortcutModalOpen = true;
          }
        }
        break;
      case 'btn_home_offline_pot':
        this.homeMoreOpen = false;
        var potC = Storage.getOfflineCoins ? Storage.getOfflineCoins() : 0;
        if (potC > 0) {
          this.offlineCoins = potC;
          this.offlineOpen = true;
        } else {
          this.showToast('🍲 夜宵锅正在慢炖中，离线满 15 分钟即可领金币！', '#FDE047', 2.2);
        }
        break;
      case 'btn_dq_claim':
        var dqRes = Storage.claimDailyQuest ? Storage.claimDailyQuest(data) : { ok: false };
        if (dqRes.ok) {
          if (Audio.playChest) Audio.playChest();
          Platform.vibrateShort('light');
          this.spawnShopBurst('vfx_shop_burst', tapPos.x, tapPos.y, 150);
          this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 10);
          this.showToast('✅ 已领取任务奖励：' + dqRes.quest.rewardLabel + '！', '#4ADE80', 2.2);
        }
        break;
      case 'btn_dq_chest':
        var dqcRes = Storage.claimDailyQuestChest ? Storage.claimDailyQuestChest() : { ok: false };
        if (dqcRes.ok) {
          if (Audio.playChest) Audio.playChest();
          Platform.vibrateShort('medium');
          this.spawnShopBurst('vfx_chest_open_glow', tapPos.x, tapPos.y, 175);
          this.spawnCoinFlight(tapPos.x, tapPos.y, 44, 51, 14);
          this.showToast('🎁 今日全勤宝箱：碎片×' + dqcRes.shards + ' + 金币×' + dqcRes.coins + '！', '#FACC15', 2.6);
        }
        break;
      case 'btn_shortcut_claim':
        var scRes = Storage.claimShortcutGuideReward ? Storage.claimShortcutGuideReward() : { ok: false };
        this.shortcutModalOpen = false;
        if (scRes.ok) {
          if (Audio.playShopBuy) Audio.playShopBuy();
          this.spawnCoinFlight(375, 660, 44, 51, 12);
          this.showToast('⭐ 收藏成功！已领 +100 金币', '#4ADE80', 2.4);
        } else {
          this.showToast('⭐ 点击右上角「•••」即可添加到我的小程序！', '#38BDF8', 2.2);
        }
        break;
      case 'btn_shortcut_close':
        this.shortcutModalOpen = false;
        break;
      case 'btn_defeat_go_upgrade':
        this.resultSeq = null;
        this.codexTab = 'foods';
        this.screen = 'CODEX';
        if (Audio.setAdaptiveIntensity) Audio.setAdaptiveIntensity(0);
        Audio.setBgmMode('home', this.selectedChapter);
        break;
      case 'btn_defeat_go_decor':
        this.resultSeq = null;
        this.screen = 'DECOR';
        if (Audio.setAdaptiveIntensity) Audio.setAdaptiveIntensity(0);
        Audio.setBgmMode('home', this.selectedChapter);
        break;
      case 'btn_speed':
        if (save.speed2xUnlocked) this.speed = this.speed === 1 ? 2 : 1;
        else {
          this.triggerButtonShake('btn_speed');
          this.showToast('通关第 2 关即可永久免费解锁 2 倍速！', '#38BDF8', 2.2);
        }
        break;
      case 'btn_summon':
        if (this.engine && !this.engine.summon()) {
          this.triggerButtonShake('btn_summon');
        }
        break;
      case 'btn_merge_all': if (this.engine) this.engine.mergeAll(); break;
      case 'btn_spatula': if (this.engine) this.engine.triggerSpatula(); break;
      case 'btn_trial_durian':
        if (this.engine) {
          Ad.showRewardedAd('AD_05', {
            onReward: function () { self.engine.spawnTrialDurian(); },
            onFallback: function (msg) { self.engine.pushBanner(msg, '#38BDF8', 2.2); }
          });
        }
        break;
      case 'btn_ad09_lv5boost':
        if (this.engine) {
          Ad.showRewardedAd('AD_09', {
            onReward: function () { self.engine.grantLv5Boost(); },
            onFallback: function (msg) { self.engine.pushBanner(msg, '#38BDF8', 2.2); }
          });
        }
        break;
      case 'btn_rg_pick': if (this.engine) this.engine.pickRoguelike(data); break;
      case 'btn_plate_upgrade':
        if (this.engine && this.engine.upgradePlate) {
          var upIdx = (typeof data === 'number') ? data : this.selectedCellIdx;
          var upRes = this.engine.upgradePlate(upIdx);
          if (!upRes.ok && upRes.reason === 'NO_GOLD') {
            if (Audio.playErrorBuzz) Audio.playErrorBuzz();
            this.showToast('金币不足（需 ' + upRes.cost + ' 金强化本位）', '#F59E0B', 1.8);
          } else if (upRes.ok) {
            this.selectedCellIdx = upIdx;
          }
        }
        break;
      case 'btn_unit_reroll':
        if (this.engine && this.engine.rerollUnit) {
          var rrIdx = (typeof data === 'number') ? data : this.selectedCellIdx;
          var rrRes = this.engine.rerollUnit(rrIdx);
          if (!rrRes.ok && rrRes.reason === 'NO_GOLD') {
            if (Audio.playErrorBuzz) Audio.playErrorBuzz();
            this.showToast('金币不足（需 ' + rrRes.cost + ' 金重随美食）', '#F59E0B', 1.8);
          } else if (rrRes.ok) {
            this.selectedCellIdx = rrIdx;
            if (Audio.playCardFlip) Audio.playCardFlip();
          }
        }
        break;
      case 'btn_unit_recycle':
        if (this.engine && this.engine.recycleUnit) {
          var rcIdx = (typeof data === 'number') ? data : this.selectedCellIdx;
          var rcRes = this.engine.recycleUnit(rcIdx);
          if (rcRes.ok) {
            this.selectedCellIdx = -1;
            Audio.playButton();
          }
        }
        break;
      case 'btn_early_wave':
        if (this.engine && this.engine.callWaveEarly) {
          this.engine.callWaveEarly();
        }
        break;
      case 'btn_rg_gold_refresh':
        if (this.engine && this.engine.refreshRoguelikeWithGold) {
          var rgRes = this.engine.refreshRoguelikeWithGold();
          if (rgRes.ok) {
            if (Audio.playCardElement) Audio.playCardElement();
          } else {
            if (Audio.playErrorBuzz) Audio.playErrorBuzz();
            this.showToast('金币不足（需 ' + (rgRes.cost || 80) + ' 金换一批）', '#F59E0B', 1.8);
          }
        }
        break;
      case 'btn_rg_refresh':
        if (this.engine) {
          Ad.showRewardedAd('AD_03', {
            onReward: function () {
              self.engine.refreshRoguelike();
              if (Audio.playCardElement) Audio.playCardElement();
            },
            onFallback: function (msg) { self.engine.pushBanner(msg, '#38BDF8', 2.2); }
          });
        }
        break;
      case 'btn_rg_takeall':
        if (this.engine) {
          Ad.showRewardedAd('AD_04', {
            onReward: function () { self.engine.takeAllRoguelike(); },
            onFallback: function (msg) { self.engine.pushBanner(msg, '#38BDF8', 2.2); }
          });
        }
        break;
      case 'btn_res_double':
        if (this.engine && !this.doubleClaimed && !Storage.isRunDoubled(this.engine.runId)) {
          var sum = this.engine.getSummary();
          var baseRewardCoins = (this.resultSeq && typeof this.resultSeq.rewardCoins === 'number') ? this.resultSeq.rewardCoins : sum.rewardCoins;
          Ad.showRewardedAd('AD_02', {
            onReward: function () {
              var isCrit3x = Math.random() < 0.30;
              var mult = isCrit3x ? 3 : 2;
              self.doubleClaimed = true;
              self.doubleMult = mult;
              self.doubleAnim = 0.85;
              Storage.markRunDoubled(self.engine.runId);
              var s = Storage.get();
              s.totalCoins += baseRewardCoins * (mult - 1);
              s.totalIngredients += sum.rewardIngredients * (mult - 1);
              Storage.save();
              if (self.resultSeq) {
                self.resultSeq.walletTargetCoins = s.totalCoins;
                var insets = Platform.getSafeInsets ? Platform.getSafeInsets() : { capsuleBottom: 0 };
                var walletY = (insets.capsuleBottom > 0) ? Math.max(34, insets.capsuleBottom + 8) + 26 : 60;
                self.spawnCoinFlight(492, 400, 518, walletY, 22, {
                  baseDelay: 0.05,
                  delayStep: 0.022,
                  dur: 0.44,
                  isResultWallet: true,
                  coinChunk: (baseRewardCoins * (mult - 1)) / 22
                });
              }
              self.showToast(isCrit3x ? ('💥 3倍暴击！+' + baseRewardCoins * 3 + '金币 +' + sum.rewardIngredients * 3 + '食材！') : ('+' + baseRewardCoins * 2 + '金币 +' + sum.rewardIngredients * 2 + '食材 已翻倍到账！'), '#FACC15', 2.5);
            },
            onCancel: function () {
              self.showToast('未完整观看广告，暂未发放奖励', '#F59E0B', 2.0);
            },
            onFallback: function (msg) { self.showToast(msg, '#38BDF8', 2.2); }
          });
        }
        break;
      case 'btn_res_share':
        if (this.engine) {
          var sumShare = this.engine.getSummary();
          if (NS.Analytics) NS.Analytics.track('share_report', { levelId: sumShare.levelId, stars: sumShare.stars });
          var cardCanvas = NS.RenderArt.generateShareCard(sumShare, save);
          if (Platform.env === 'WECHAT' || Platform.env === 'DOUYIN') {
            Platform.shareReport(sumShare, cardCanvas);
            Platform.shareVideoClip(sumShare);
          } else {
            this.shareCardCanvas = cardCanvas;
            this.shareCardOpen = true;
          }
        }
        break;
      case 'btn_share_save':
        if (this.shareCardCanvas) Platform.downloadCanvasPng(this.shareCardCanvas, '别动我的夜宵_战报.png');
        break;
      case 'btn_share_mock':
        var mockSum = this.engine ? this.engine.getSummary() : { mode: 'rank_invite', levelId: save.unlockedLevel || 1 };
        Platform.shareReport(mockSum, this.shareCardCanvas);
        this.shareCardOpen = false;
        if (this.engine) this.engine.pushBanner('战报已生成！喊好友一起守夜宵', '#38BDF8', 2.2);
        else this.showToast('📢 邀战分享已发送！喊好友一起守夜宵', '#38BDF8', 2.2);
        break;
      case 'btn_share_close':
        this.shareCardOpen = false;
        break;
      case 'btn_res_revive':
        if (this.engine) {
          Ad.showRewardedAd('AD_01', {
            onReward: function () { self.engine.reviveWithChef(); },
            onCancel: function () { self.showToast('未完整观看广告，暂未复活', '#F59E0B', 2.0); },
            onFallback: function (msg) { self.showToast(msg, '#38BDF8', 2.2); }
          });
        }
        break;
      case 'btn_res_next':
        if (this.engine) {
          var nextLvTarget = Math.min(80, this.engine.levelId + 1);
          if (this.pendingNameCeremony && !(Storage.hasPlayerName && Storage.hasPlayerName())) {
            this.pendingNameCeremony = false;
            this.resultSeq = null;
            this.screen = 'HOME';
            Audio.setBgmMode('home', this.selectedChapter);
            this.nameModal = { open: true, draft: Storage.getPlayerName ? Storage.getPlayerName() : '', fromFirstWin: true, nextLevelId: nextLvTarget, engraveAnim: 0 };
          } else {
            this.startLevel(nextLvTarget, 'campaign');
          }
        }
        break;
      case 'btn_res_retry': if (this.engine) this.startLevel(this.engine.levelId, this.engine.mode); break;
      case 'btn_res_help_share':
        if (this.engine) {
          Platform.shareReport(this.engine.getSummary(), null);
          this.showToast('📢 已发起好友求助，快喊伙伴来支招！', '#38BDF8', 2.2);
        }
        break;
      case 'btn_res_home':
        this.resultSeq = null;
        this.screen = 'HOME';
        Audio.setBgmMode('home', this.selectedChapter);
        if (this.pendingNameCeremony && !(Storage.hasPlayerName && Storage.hasPlayerName())) {
          this.pendingNameCeremony = false;
          this.nameModal = { open: true, draft: Storage.getPlayerName ? Storage.getPlayerName() : '', fromFirstWin: true, nextLevelId: null, engraveAnim: 0 };
        } else if (this.pendingShortcutPrompt) {
          this.pendingShortcutPrompt = false;
          var spSave2 = Storage.get();
          if (!spSave2.shortcutPrompted && !spSave2.shortcutClaimed && !spSave2.miniProgramAdded) {
            spSave2.shortcutPrompted = true;
            Storage.save();
            this.shortcutModalOpen = true;
          }
        }
        break;
    }
    if (this._uiStateKey() !== preUiKey && this.canvasHelper && this.canvasHelper.ctx) {
      this._render();
    }
  };

  NightSnackApp.prototype._doGachaRoll = function (mode) {
    if (this.gachaAnim && this.gachaAnim.phase === 'spinning') return;
    var res = Storage.rollGacha ? Storage.rollGacha(mode) : { ok: false };
    if (!res.ok) {
      if (Audio.playErrorBuzz) Audio.playErrorBuzz();
      var btnKey = mode === 'free' ? 'btn_gacha_free' : (mode === 'coin_5' ? 'btn_gacha_coin5' : 'btn_gacha_coin1');
      this.triggerButtonShake(btnKey);
      if (res.reason === 'NO_COINS') this.showToast('金币不足，还差 ' + (res.need || 0) + ' 币！', '#F59E0B', 2.0);
      else if (res.reason === 'FREE_USED') this.showToast('今日免费扭蛋已用完，可用视频或金币扭一扭！', '#38BDF8', 2.0);
      return;
    }
    if (Audio.playGachaSpin) Audio.playGachaSpin();
    Platform.vibrateShort('medium');
    this.gachaAnim = {
      phase: 'spinning',
      timer: 0,
      dur: 0.55,
      results: res.items || [],
      hasJackpot: Boolean(res.hasJackpot)
    };
  };

  function bootstrap(canvasEl) {
    var app = new NightSnackApp();
    app.start(canvasEl);
    /* DEBUG_STRIP_START */
    if (Platform.env === 'WEB_DEBUG') {
      root.NightSnackDebug = {
        jumpLevel: function (lv) { app.startLevel(lv || 1, 'campaign'); },
        switchChapter: function (ch) {
          var c = Math.max(1, Math.min(8, ch || 1));
          app.startLevel((c - 1) * 10 + 1, 'campaign');
        },
        startEndless: function () { app.startLevel(999, 'endless'); },
        unlockAllCodex: function () {
          Storage.unlockAllForDebug();
          app.screen = 'CODEX';
        },
        triggerOffline: function () {
          app.offlineCoins = 180;
          app.offlineOpen = true;
        },
        addGold: function (amt) { if (app.engine) app.engine.gold += (amt || 500); },
        triggerWokHei: function () { if (app.engine) app.engine.addWokHei(100); },
        unlockAll: function () {
          Storage.unlockAllForDebug();
          app.screen = 'LEVEL_SELECT';
        },
        toggleCapsule: function () {
          Platform.setSimulateCapsule(!Platform.isSimulatingCapsule());
        },
        togglePerfHud: function () {
          app.showPerfHud = !app.showPerfHud;
        },
        setDevicePreview: function (preset) {
          var frame = typeof document !== 'undefined' ? document.querySelector('.phone-frame') : null;
          if (!frame) return;
          if (preset === 'tall') {
            frame.style.aspectRatio = '9 / 20';
            Platform.setSimulatedDevice({
              windowWidth: 360, windowHeight: 800, pixelRatio: 2,
              safeArea: { top: 44, bottom: 766, left: 0, right: 360, width: 360, height: 722 },
              menuRect: { left: 262, right: 348, top: 48, bottom: 80, width: 86, height: 32 }
            });
          } else if (preset === 'ipad') {
            frame.style.aspectRatio = '3 / 4';
            Platform.setSimulatedDevice({
              windowWidth: 768, windowHeight: 1024, pixelRatio: 2,
              safeArea: { top: 24, bottom: 1004, left: 0, right: 768, width: 768, height: 980 },
              menuRect: { left: 660, right: 752, top: 28, bottom: 60, width: 92, height: 32 }
            });
          } else {
            frame.style.aspectRatio = '750 / 1334';
            Platform.setSimulatedDevice(null);
          }
          if (app.canvasHelper) {
            app.canvasHelper.updateMetrics();
            if (typeof setTimeout === 'function') {
              setTimeout(function () { if (app.canvasHelper && app.canvasHelper.refreshRectIfNeeded) app.canvasHelper.refreshRectIfNeeded(true); }, 60);
            }
          }
        },
        resetSave: function () {
          Storage.reset();
          app.screen = 'HOME';
          app.engine = null;
        }
      };
    }
    /* DEBUG_STRIP_END */
    return app;
  }

  return { NightSnackApp: NightSnackApp, bootstrap: bootstrap, evalCoinFlightPos: evalCoinFlightPos };
});
