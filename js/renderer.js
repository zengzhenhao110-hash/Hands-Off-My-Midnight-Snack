(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Renderer = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS) {
  'use strict';

  var Config = NS.Config;
  var EngineMod = NS.Engine;
  var Art = NS.RenderArt;
  var OUTLINE = Art.OUTLINE;
  var TEXT_STROKE = Art.TEXT_STROKE;
  var SCROLL_INNER = { x: 156, w: 438, right: 594 };

  function Renderer() {
    this.hitRegions = [];
    this.time = 0;
    this.pressedId = null;
    this.btnBounces = {};
    this.btnShakes = {};
    this.btnFlashes = {};
    this._synCacheKey = '';
    this._synCacheText = '';
  }

  Renderer.prototype.getBtnOffsetX = function (key) {
    var rem = this.btnShakes && this.btnShakes[key];
    if (!rem || rem <= 0) return 0;
    return Math.sin((0.30 - rem) * 56) * 4 * (rem / 0.30);
  };

  Renderer.prototype.getBtnScale = function (key) {
    var rem = this.btnBounces && this.btnBounces[key];
    if (!rem || rem <= 0) return 1.0;
    var p = 1 - Math.min(1, rem / 0.15);
    var upFrac = 0.08 / 0.15;
    if (p < upFrac) return 1.0 + 0.03 * (p / upFrac);
    return 1.03 - 0.03 * ((p - upFrac) / (1 - upFrac));
  };

  Renderer.prototype.getBtnFlash = function (key) {
    var rem = this.btnFlashes && this.btnFlashes[key];
    if (!rem || rem <= 0) return 0;
    return 0.38 * Math.min(1, rem / 0.12);
  };

  function getViewport() {
    return (NS.Platform && NS.Platform.getViewportMetrics)
      ? NS.Platform.getViewportMetrics()
      : { viewLeft: 0, viewTop: 0, viewRight: Config.CANVAS.WIDTH, viewBottom: Config.CANVAS.HEIGHT, viewW: Config.CANVAS.WIDTH, viewH: Config.CANVAS.HEIGHT, deviceClass: 'standard' };
  }

  Renderer.prototype.clearHitRegions = function () { this.hitRegions = []; };
  Renderer.prototype.addHit = function (id, x, y, w, h, data) {
    this.hitRegions.push({ id: id, x: x, y: y, w: w, h: h, data: data !== undefined ? data : null });
  };
  Renderer.prototype.hitTest = function (x, y) {
    for (var i = this.hitRegions.length - 1; i >= 0; i--) {
      var r = this.hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
    }
    return null;
  };
  Renderer.prototype.isPressed = function (id, data) {
    if (!this.pressedId) return false;
    if (this.pressedId.id !== id) return false;
    if (data !== undefined && this.pressedId.data !== data) return false;
    return true;
  };

  Renderer.prototype.render = function (ctx, state) {
    this.time = state.time || 0;
    this.pressedId = state.pressedHit || null;
    this.btnBounces = state.uiBtnBounces || {};
    this.btnShakes = state.uiBtnShakes || {};
    this.btnFlashes = state.uiBtnFlashes || {};
    if (Art.setButtonFeedbackState) {
      Art.setButtonFeedbackState({ pressTime: state.btnPressTime || 0, flashes: this.btnFlashes });
    }
    this.clearHitRegions();

    if (state.screen === 'HOME') this._renderHome(ctx, state);
    else if (state.screen === 'LEVEL_SELECT') this._renderLevelSelect(ctx, state);
    else if (state.screen === 'CODEX') this._renderCodex(ctx, state);
    else if (state.screen === 'DECOR') this._renderDecor(ctx, state);
    else if (state.screen === 'SHOP') this._renderShop(ctx, state);
    else if (state.screen === 'DAILY') this._renderDaily(ctx, state);
    else if (state.screen === 'RANK') this._renderRank(ctx, state);
    else if (state.screen === 'BATTLE') this._renderBattle(ctx, state);

    if (state.jukeboxOpen) this._renderJukeboxModal(ctx, state);
    if (state.dpsBoardOpen) this._renderDpsBoardModal(ctx, state);
    if (state.guideOpen) this._renderGuideModal(ctx, state);
    if (state.wardrobe && state.wardrobe.open) this._renderWardrobeModal(ctx, state);
    if (state.signinOpen) this._renderSigninModal(ctx, state);
    if (state.achieveOpen) this._renderAchieveModal(ctx, state);
    if (state.offlineOpen) this._renderOfflineModal(ctx, state);
    if (state.shareCardOpen) this._renderShareCardModal(ctx, state);
    if (state.settingsOpen) this._renderSettingsModal(ctx, state);
    if (state.legalType) this._renderLegalModal(ctx, state.legalType);
    if (state.pauseOpen) this._renderPauseModal(ctx, state);
    if (state.mockAd && state.mockAd.active) this._renderMockAdModal(ctx, state.mockAd);

    if (state.uiEffects && state.uiEffects.length > 0) {
      for (var uei = 0; uei < state.uiEffects.length; uei++) {
        var uef = state.uiEffects[uei];
        var uProg = 1 - uef.timer / Math.max(0.01, uef.maxTimer);
        var uImg = NS.Assets ? NS.Assets.getImage('vfx', uef.imgKey) : null;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - uProg * 0.9);
        var uSc = 0.65 + Math.sin(Math.min(1, uProg * 1.4) * Math.PI * 0.5) * 0.55;
        if (uImg) {
          var uSz = (uef.size || 160) * uSc;
          ctx.drawImage(uImg, uef.x - uSz * 0.5, uef.y - uSz * 0.5, uSz, uSz);
        } else {
          ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(uef.x, uef.y, 40 * uSc, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (state.uiCoinFlights && state.uiCoinFlights.length > 0) {
      var coinImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_coin_shower') : null;
      for (var cfi = 0; cfi < state.uiCoinFlights.length; cfi++) {
        var cfl = state.uiCoinFlights[cfi];
        if (cfl.delay > 0) continue;
        var ct = Math.min(1, cfl.t / Math.max(0.01, cfl.dur));
        var omt = 1 - ct;
        var fx = omt * omt * cfl.startX + 2 * omt * ct * cfl.ctrlX + ct * ct * cfl.endX;
        var fy = omt * omt * cfl.startY + 2 * omt * ct * cfl.ctrlY + ct * ct * cfl.endY;
        ctx.save();
        ctx.globalAlpha = ct > 0.85 ? (1 - (ct - 0.85) / 0.15) : 1;
        if (coinImg) ctx.drawImage(coinImg, fx - 24, fy - 24, 48, 48);
        else Art.drawStrokedText(ctx, '🪙', fx, fy, 'bold 26px sans-serif', '#FACC15', TEXT_STROKE, 3);
        ctx.restore();
      }
    }

    if (state.toast && state.toast.timer > 0) {
      var isResultScreen = Boolean(state.screen === 'BATTLE' && state.engine && (state.engine.phase === 'WIN' || state.engine.phase === 'FAIL'));
      var toastY = isResultScreen ? 96 : 138;
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.toast.timer * 3);
      Art.fillRoundRect(ctx, 85, toastY, 580, 54, 20, 'rgba(30, 15, 8, 0.94)', state.toast.color || '#FACC15', 3.5);
      Art.drawStrokedText(ctx, state.toast.text, 375, toastY + 27, 'bold 22px sans-serif', state.toast.color || '#FEF08A', TEXT_STROKE, 3.5);
      ctx.restore();
    }

    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { simulated: false };
    if (insets && insets.simulated) {
      Art.fillRoundRect(ctx, insets.capsuleLeft, insets.top, insets.capsuleWidth, insets.capsuleHeight, 26, 'rgba(15, 23, 42, 0.72)', '#94A3B8', 2.5);
      Art.drawStrokedText(ctx, '•••  |  ◎', insets.capsuleLeft + insets.capsuleWidth * 0.5, insets.top + insets.capsuleHeight * 0.5, 'bold 20px sans-serif', '#FFFFFF', null, 0);
    }

    if (state.showPerfHud && state.perfStats) {
      var ps = state.perfStats;
      Art.fillRoundRect(ctx, 16, 134, 212, 34, 10, 'rgba(15, 23, 42, 0.82)', '#38BDF8', 2);
      Art.drawStrokedText(ctx, 'FPS ' + Math.round(ps.fps) + ' | ' + ps.quality.toUpperCase() + ' | DPR ' + ps.dpr.toFixed(1), 122, 151, 'bold 14px sans-serif', '#38BDF8', null, 0);
    }
  };

  // ==================== HOME SCREEN (V3.0 COMMERCIAL LOBBY) ====================
  Renderer.prototype._renderHome = function (ctx, state) {
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    var vp = getViewport();
    var save = state.save;
    var quality = (save && save.settings && save.settings.quality) || 'high';
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { top: 0, bottom: 0, capsuleBottom: 0, capsuleLeft: 750 };
    var hasCap = insets.capsuleBottom > 0;
    var topY = Math.max(24, (insets.top || 0) + 6);
    var safeBottomLift = Math.min(28, Math.round((insets.bottom || 0) * 0.55));
    var dots = NS.Storage ? NS.Storage.getRedDots() : {};
    var t = this.time;

    var chIdx = Math.max(1, Math.min(8, state.selectedChapter || Math.ceil(save.unlockedLevel / 10)));
    var chCfg = Config.CHAPTERS[chIdx - 1] || Config.CHAPTERS[0];
    var chBgKey = chCfg.bgKey || 'home_lobby_vip';
    var extCurBg = NS.Assets ? (NS.Assets.getImage('bg', chBgKey) || NS.Assets.getImage('bg', 'home_lobby_vip')) : null;
    var extPrevBg = (state.chapterFade > 0 && state.prevChapterBgKey && NS.Assets) ? NS.Assets.getImage('bg', state.prevChapterBgKey) : null;

    ctx.fillStyle = '#2A1409';
    ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    if (extPrevBg && state.chapterFade > 0) {
      ctx.drawImage(extPrevBg, 0, Math.min(0, vp.viewTop), W, Math.max(H, vp.viewH));
    }
    if (extCurBg) {
      ctx.save();
      if (state.chapterFade > 0) ctx.globalAlpha = Math.max(0.05, 1 - state.chapterFade / 0.30);
      ctx.drawImage(extCurBg, 0, Math.min(0, vp.viewTop), W, Math.max(H, vp.viewH));
      ctx.restore();
    } else {
      var grad = ctx.createLinearGradient(0, vp.viewTop, 0, vp.viewBottom);
      grad.addColorStop(0, '#FFFBEB');
      grad.addColorStop(0.5, '#FEF3C7');
      grad.addColorStop(1, '#FDE68A');
      ctx.fillStyle = grad;
      ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    }
    // Warm tavern vignette overlay (no blinding sunburst!)
    ctx.fillStyle = 'rgba(24, 12, 6, 0.36)';
    ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);

    // 6 gentle rising gold dust motes
    if (quality !== 'low') {
      ctx.save();
      for (var pi = 0; pi < 6; pi++) {
        var px = (110 + pi * 105 + Math.sin(t * 0.6 + pi) * 20) % W;
        var py = 740 - ((t * (16 + (pi % 3) * 5) + pi * 65) % 440);
        ctx.globalAlpha = 0.28 + 0.22 * Math.sin(t * 1.6 + pi);
        ctx.fillStyle = chCfg.particleColor || '#FEF08A';
        ctx.beginPath(); ctx.arc(px, py, 2.5 + (pi % 2), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Top bar (y=24..78, strictly left of capsuleLeft=550 -> 0 capsule overlap!)
    var barMaxR = hasCap ? Math.min(542, insets.capsuleLeft - 8) : 730;
    var resW = hasCap ? Math.min(346, barMaxR - 170) : Math.min(364, barMaxR - 156);
    Art.fillRoundRect(ctx, 18, topY, resW, 54, 20, 'rgba(45, 22, 11, 0.86)', '#FBBF24', 3);
    var icCoin = NS.Assets ? NS.Assets.getImage('ui', 'icon_top_coin') : null;
    var icStar = NS.Assets ? NS.Assets.getImage('ui', 'icon_top_star') : null;
    var icGem = NS.Assets ? NS.Assets.getImage('ui', 'icon_top_gem') : null;
    var rStep = resW / 3;
    var dRes = state.displayRes || null;
    var resVals = [
      { img: icCoin, emo: '🪙', val: dRes ? dRes.coins.val : save.totalCoins, pop: dRes ? dRes.coins.pop : 0 },
      { img: icStar, emo: '★', val: dRes ? dRes.stars.val : NS.Storage.getTotalStars(), pop: dRes ? dRes.stars.pop : 0 },
      { img: icGem, emo: '🥩', val: dRes ? dRes.ing.val : save.totalIngredients, pop: dRes ? dRes.ing.pop : 0 }
    ];
    for (var ri = 0; ri < 3; ri++) {
      var rx = 18 + ri * rStep + 10;
      var iconPop = ri === 0 ? Math.max(state.walletPop || 0, resVals[ri].pop || 0) : resVals[ri].pop;
      var iconSc = iconPop > 0 ? (1 + 0.20 * Math.sin(Math.min(1, iconPop / 0.22) * Math.PI)) : 1;
      if (resVals[ri].img) {
        ctx.save();
        ctx.translate(rx + 15, topY + 26);
        ctx.scale(iconSc, iconSc);
        ctx.drawImage(resVals[ri].img, -15, -15, 30, 30);
        ctx.restore();
      } else {
        Art.drawStrokedText(ctx, resVals[ri].emo, rx + 14, topY + 27, 'bold 19px sans-serif', '#FACC15', null, 0);
      }
      var popSc = resVals[ri].pop > 0 ? (1 + 0.18 * Math.sin((resVals[ri].pop / 0.35) * Math.PI)) : 1;
      ctx.save();
      ctx.translate(rx + 33, topY + 27);
      ctx.scale(popSc, popSc);
      Art.drawStrokedText(ctx, String(resVals[ri].val), 0, 0, 'bold 19px sans-serif', resVals[ri].pop > 0 ? '#FACC15' : '#FFFBEB', null, 0, 'left');
      ctx.restore();
    }

    var jukeX = 18 + resW + (hasCap ? 14 : 8);
    var jukeImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_music_jukebox') : null;
    Art.drawGuochaoButton(ctx, jukeX, topY, 56, 54, {
      theme: 'wood_pill', label: '', textColor: '#FFFBEB', lightStyle: true,
      pressed: this.isPressed('btn_jukebox'), bounceScale: this.getBtnScale('btn_jukebox'), flashAlpha: this.getBtnFlash('btn_jukebox'), btnKey: 'btn_jukebox'
    });
    ctx.save();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(jukeX + 28, topY + 27, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (jukeImg) Art.drawImageContain(ctx, jukeImg, jukeX + 28, topY + 27, 36, 36);
    else Art.drawStrokedText(ctx, '🎵', jukeX + 28, topY + 27, 'bold 24px sans-serif', '#FEF08A', '#2A1205', 3);
    Art.drawStrokedText(ctx, '♪', jukeX + 47, topY + 12, 'bold 14px sans-serif', '#FEF08A', '#2A1205', 2.8);
    this.addHit('btn_jukebox', jukeX, topY, 56, 54);

    var setX = jukeX + 64;
    var setW = Math.min(88, barMaxR - setX);
    Art.drawGuochaoButton(ctx, setX, topY, setW, 54, {
      theme: 'wood_pill', label: '设置', font: 'bold 20px sans-serif',
      textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_settings')
    });
    this.addHit('btn_settings', setX, topY, setW, 54);

    // Title zone (y=96..250)
    var titleY = Math.max(94, topY + 66);
    if (!Art.drawLogoTitle || !Art.drawLogoTitle(ctx, 375, titleY + 76, 500, 154, t)) {
      Art.fillRoundRect(ctx, 125, titleY, 500, 142, 28, '#FEF08A', OUTLINE, 6);
      Art.drawStrokedText(ctx, '别动我的夜宵', 375, titleY + 60, 'bold 52px sans-serif', '#F97316', TEXT_STROKE, 8);
      Art.drawStrokedText(ctx, '深夜厨房 · 美食军团守卫战', 375, titleY + 110, 'bold 22px sans-serif', '#FFFBEB', TEXT_STROKE, 4.5);
    }

    // Dynamic 8-Chapter Circular Diorama Window behind Center Stage
    var winCx = 375, winCy = 402, winR = 128;
    var chPrevImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_ch_preview_' + chIdx) : null;
    ctx.save();
    if (state.chapterFade > 0) ctx.globalAlpha = Math.max(0.25, 1 - state.chapterFade / 0.30);
    ctx.fillStyle = '#3B2214';
    ctx.beginPath(); ctx.arc(winCx, winCy, winR + 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 5; ctx.stroke();
    if (typeof ctx.clip === 'function') {
      ctx.save();
      ctx.beginPath(); ctx.arc(winCx, winCy, winR, 0, Math.PI * 2); ctx.clip();
      if (chPrevImg) ctx.drawImage(chPrevImg, winCx - winR, winCy - winR, winR * 2, winR * 2);
      else {
        ctx.fillStyle = chCfg.themeColor || '#38BDF8';
        ctx.fillRect(winCx - winR, winCy - winR, winR * 2, winR * 2);
      }
      ctx.restore();
    } else if (chPrevImg) {
      ctx.drawImage(chPrevImg, winCx - winR, winCy - winR, winR * 2, winR * 2);
    }
    ctx.restore();

    var bossCfg = Config.ENEMIES[chCfg.bossId];
    if (bossCfg) {
      Art.fillRoundRect(ctx, 308, 282, 134, 34, 14, 'rgba(42, 22, 10, 0.90)', chCfg.themeColor || '#FACC15', 2.5);
      Art.drawStrokedText(ctx, '👑 ' + bossCfg.name, 375, 299, 'bold 13px sans-serif', '#FEF08A', null, 0);
    }

    // Center Hero Stage: Podium + Top-3 DPS Squad
    var podiumImg = NS.Assets ? NS.Assets.getImage('ui', 'home_stage_podium') : null;
    if (podiumImg) {
      ctx.drawImage(podiumImg, 145, 550, 460, 162);
    } else {
      ctx.fillStyle = 'rgba(74, 44, 29, 0.28)';
      ctx.beginPath(); ctx.ellipse(375, 640, 220, 52, 0, 0, Math.PI * 2); ctx.fill();
    }

    var top3 = (NS.Storage && NS.Storage.getTopDpsFoods) ? NS.Storage.getTopDpsFoods(3) : ['food_01', 'food_02', 'food_03'];
    var fStats = (save && save.foodStats) || {};
    var heroAnims = state.homeHeroAnim || {};
    var squad = [
      { id: top3[1] || 'food_02', x: 206, y: 546, sc: 1.42, phase: 0.9, isMvp: false, hx: 156, hy: 462, hw: 100, hh: 134 },
      { id: top3[2] || 'food_03', x: 544, y: 546, sc: 1.42, phase: 1.8, isMvp: false, hx: 494, hy: 462, hw: 100, hh: 134 },
      { id: top3[0] || 'food_01', x: 375, y: 516, sc: 2.08, phase: 0, isMvp: true, hx: 318, hy: 432, hw: 114, hh: 162 }
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var spotG = ctx.createRadialGradient(375, 524, 12, 375, 524, 110);
    spotG.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
    spotG.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = spotG;
    ctx.beginPath(); ctx.arc(375, 524, 110, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    var crownIcon = NS.Assets ? NS.Assets.getImage('ui', 'icon_dps_crown') : null;
    for (var hi = 0; hi < squad.length; hi++) {
      var hm = squad[hi];
      var hLv = (fStats[hm.id] && fStats[hm.id].highestLv) ? fStats[hm.id].highestLv : 1;
      var hAnim = { idlePhase: hm.phase, attackAnim: heroAnims[hm.id] || 0, attackDur: 0.34, aimAngle: -Math.PI * 0.5 };
      Art.drawFoodUnit(ctx, hm.id, hm.x, hm.y, hm.sc, hLv, t, hAnim, false, quality);
      if (hm.isMvp) {
        var crownBob = Math.sin(t * 2.6) * 4;
        if (crownIcon) Art.drawImageContain(ctx, crownIcon, hm.x, hm.y - 100 + crownBob, 56, 46);
        else Art.drawStrokedText(ctx, '👑', hm.x, hm.y - 100 + crownBob, 'bold 34px sans-serif', '#FACC15', TEXT_STROKE, 4);
      }
      this.addHit('btn_home_hero', hm.hx, hm.hy, hm.hw, hm.hh, hm.id);
    }

    // Upper-right Slim Chef Girl (clickable btn_home_chef; speech bubble drawn last at top Z-index)
    var chefMood = (state.chefSpeech && state.chefSpeech.timer > 0) ? (state.chefMood || 'happy') : ((state.homeHeroSpeech && state.homeHeroSpeech.timer > 0) ? 'cheer' : '');
    var chefHomeKey = chefMood === 'cheer' ? 'chef_girl_cheer' : (chefMood === 'happy' ? 'chef_girl_happy' : 'chef_girl');
    var chefHomeImg = NS.Assets ? (NS.Assets.getImage('ui', chefHomeKey) || NS.Assets.getImage('ui', 'chef_girl')) : null;
    if (chefHomeImg) Art.drawImageContain(ctx, chefHomeImg, 675, 382, 102, 166);
    this.addHit('btn_home_chef', 622, 298, 106, 166);

    // DPS King Nine-Slice Banner directly below podium (darkened inner pill for crisp readability)
    var lvHist = (NS.Storage && NS.Storage.getLevelDpsHistory) ? NS.Storage.getLevelDpsHistory() : [];
    var latestRun = lvHist[0] || null;
    var mvpId = latestRun ? latestRun.mvpId : (top3[0] || 'food_01');
    var mvpName = latestRun ? latestRun.mvpName : ((Config.FOODS[mvpId] && Config.FOODS[mvpId].name) || '汉堡队长');
    var mvpTotalDmg = (fStats[mvpId] && fStats[mvpId].totalDmg) || 0;
    var dpsFrame = NS.Assets ? NS.Assets.getImage('ui', 'ui_dps_badge_frame') : null;
    if (dpsFrame) Art.drawNineSlice(ctx, dpsFrame, 152, 712, 446, 50, 20);
    else Art.fillRoundRect(ctx, 152, 712, 446, 50, 18, '#4A2C1D', '#FBBF24', 3);
    Art.fillRoundRect(ctx, 164, 718, 422, 38, 12, 'rgba(34, 15, 6, 0.64)', null, 0);
    var dpsText = latestRun
      ? ('🔥 ' + latestRun.title + ' 输出王:' + mvpName + '(' + Art.formatCompactNum(latestRun.mvpDmg) + ') [榜单▶]')
      : (mvpTotalDmg > 0 ? ('🔥 输出王：' + mvpName + ' · ' + Art.formatCompactNum(mvpTotalDmg) + ' [榜单▶]') : ('🔥 输出王：' + mvpName + ' · 出战累计 [输出榜▶]'));
    Art.drawStrokedText(ctx, dpsText, 375, 737, 'bold 16px sans-serif', '#FEF08A', '#2A1205', 4);
    this.addHit('btn_dps_board', 152, 712, 446, 50);

    // Left 3 symmetrical floating icons: Supply (338), Levels/Chests (454), Guide (570)
    var boxLeft = NS.Ad.getLimit('AD_07') - NS.Ad.getUsedCount('AD_07');
    var extSupplyImg = NS.Assets ? NS.Assets.getImage('ui', 'supply_box') : null;
    Art.drawGuochaoButton(ctx, 20, 338, 104, 100, {
      theme: 'wood_sq', label: extSupplyImg ? '' : '🎁',
      subLabel: boxLeft > 0 ? ('补给(' + boxLeft + ')') : '已领完',
      subFont: 'bold 15px sans-serif',
      pressed: this.isPressed('btn_supply_box'),
      bounceScale: this.getBtnScale('btn_supply_box')
    });
    if (extSupplyImg) ctx.drawImage(extSupplyImg, 44, 344, 56, 56);
    this.addHit('btn_supply_box', 20, 338, 104, 100);
    if (dots.supplyBox) Art.drawRedDot(ctx, 114, 344, t);

    var extStarChest = NS.Assets ? NS.Assets.getImage('ui', 'star_chest') : null;
    Art.drawGuochaoButton(ctx, 20, 454, 104, 100, {
      theme: 'wood_sq', label: extStarChest ? '' : '🗺️',
      subLabel: '关卡/宝箱', subFont: 'bold 15px sans-serif',
      pressed: this.isPressed('btn_level_select'),
      bounceScale: this.getBtnScale('btn_level_select')
    });
    if (extStarChest) ctx.drawImage(extStarChest, 44, 460, 56, 56);
    this.addHit('btn_level_select', 20, 454, 104, 100);
    if (dots.starChest) Art.drawRedDot(ctx, 114, 460, t);

    var guideNavImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_nav_guide') : null;
    Art.drawGuochaoButton(ctx, 20, 570, 104, 100, {
      theme: 'wood_sq', label: guideNavImg ? '' : '📖',
      subLabel: '攻略', subFont: 'bold 15px sans-serif',
      pressed: this.isPressed('btn_home_guide'),
      bounceScale: this.getBtnScale('btn_home_guide')
    });
    if (guideNavImg) Art.drawImageContain(ctx, guideNavImg, 72, 602, 54, 50);
    this.addHit('btn_home_guide', 20, 570, 104, 100);

    // Right floating quick badges below Chef: Endless (476) & Rank (578, no subLabel -> clean wood_sq!)
    Art.drawGuochaoButton(ctx, 622, 476, 106, 80, {
      theme: 'wood_sq', label: '🌙 无尽', subLabel: '第' + (save.endlessBestWave || 0) + '波',
      font: 'bold 18px sans-serif', subFont: 'bold 14px sans-serif',
      pressed: this.isPressed('btn_start_endless'),
      bounceScale: this.getBtnScale('btn_start_endless')
    });
    this.addHit('btn_start_endless', 622, 476, 106, 80);

    Art.drawGuochaoButton(ctx, 622, 578, 106, 72, {
      theme: 'wood_sq', label: '🏆 排行', font: 'bold 18px sans-serif',
      pressed: this.isPressed('btn_rank'),
      bounceScale: this.getBtnScale('btn_rank')
    });
    this.addHit('btn_rank', 622, 578, 106, 72);

    // Chapter Ribbon (y=784..874) with 68x68 high-contrast < > arrows
    var ribbonImg = NS.Assets ? NS.Assets.getImage('ui', 'home_banner_ribbon') : null;
    if (ribbonImg) {
      ctx.drawImage(ribbonImg, 136, 776, 478, 104);
    } else {
      Art.fillRoundRect(ctx, 156, 786, 438, 84, 22, '#FEF3C7', OUTLINE, 4);
    }
    Art.drawStrokedText(ctx, chCfg.name + ' · 装修+' + Math.round(NS.Storage.getGlobalDecorAtkBonus() * 100) + '%攻', 375, 810, 'bold 20px sans-serif', '#FFFBEB', TEXT_STROKE, 4);
    Art.drawProgressBar25D(ctx, { x: 225, y: 840, w: 300, h: 18, ratio: Math.min(1, NS.Storage.getTotalStars() / 30), theme: 'star', time: t, label: '★ ' + NS.Storage.getTotalStars() + ' / 30', font: 'bold 13px sans-serif' });
    this.addHit('btn_level_select', 156, 786, 438, 84);

    Art.drawGuochaoButton(ctx, 66, 794, 68, 68, { theme: 'arrow_l', pressed: this.isPressed('btn_home_ch_prev') });
    this.addHit('btn_home_ch_prev', 66, 794, 68, 68);
    Art.drawGuochaoButton(ctx, 616, 794, 68, 68, { theme: 'arrow_r', pressed: this.isPressed('btn_home_ch_next') });
    this.addHit('btn_home_ch_next', 616, 794, 68, 68);

    // Smart Play Button
    var chStartLv = (chIdx - 1) * 10 + 1;
    var chMaxLv = chIdx * 10;
    var isChUnlocked = save.unlockedLevel >= chStartLv;
    var targetPlayLv = isChUnlocked ? Math.min(save.unlockedLevel, chMaxLv) : chStartLv;
    var playLabel = isChUnlocked ? ('开始守夜 · 第' + targetPlayLv + '关') : ('🔒 通关第' + (chStartLv - 1) + '关解锁');

    var playImg = NS.Assets ? NS.Assets.getImage('ui', 'home_btn_play') : null;
    var playPressed = this.isPressed('btn_start_current');
    var playPulse = playPressed ? 0.94 : (1 + Math.sin(t * 2.6) * 0.012);
    var playSink = playPressed ? 3 : 0;
    ctx.save();
    ctx.translate(375, 972 + playSink);
    ctx.scale(playPulse, playPulse);
    if (playImg && isChUnlocked) {
      ctx.drawImage(playImg, -210, -64, 420, 128);
      Art.drawStrokedText(ctx, playLabel, 0, -2, 'bold 28px sans-serif', '#FFFBEB', TEXT_STROKE, 6);
    } else {
      Art.drawGuochaoButton(ctx, -210, -64, 420, 128, {
        theme: isChUnlocked ? 'jade' : 'gold',
        label: playLabel, font: 'bold 28px sans-serif', pressed: playPressed
      });
    }
    ctx.restore();
    this.addHit('btn_start_current', 165, 908, 420, 128);

    // Bottom Dock Bar (raised to dockY = 1094 - safeBottomLift, clean bottom margin)
    var dockY = 1094 - safeBottomLift;
    var dockImg = NS.Assets ? NS.Assets.getImage('ui', 'home_dock_bar') : null;
    if (dockImg) {
      ctx.drawImage(dockImg, 10, dockY + 12, W - 20, 146);
    } else {
      Art.fillRoundRect(ctx, 14, dockY + 18, W - 28, 136, 26, '#4A2C1D', '#F59E0B', 4);
    }
    var navs = [
      { id: 'btn_codex', label: '图鉴', icon: '📖', imgKey: 'icon_nav_codex', dot: dots.codex },
      { id: 'btn_decor', label: '厨房', icon: '🏠', imgKey: 'icon_nav_kitchen', dot: dots.decor },
      { id: 'btn_shop', label: '集市', icon: '🏮', imgKey: 'icon_nav_shop', dot: dots.shop },
      { id: 'btn_daily', label: '每日', icon: '📅', imgKey: 'icon_nav_daily', dot: !save.daily.completed },
      { id: 'btn_signin', label: '签到', icon: '🎁', imgKey: 'icon_nav_checkin', dot: dots.signin },
      { id: 'btn_achieve', label: '成就', icon: '🏆', imgKey: 'icon_nav_achieve', dot: dots.achieve }
    ];
    for (var i = 0; i < navs.length; i++) {
      var nx = 20 + i * 119;
      var n = navs[i];
      var navImg = NS.Assets ? NS.Assets.getImage('ui', n.imgKey) : null;
      var nDy = this.isPressed(n.id) ? 4 : 0;
      if (navImg) {
        ctx.drawImage(navImg, nx + 11, dockY + 2 + nDy, 78, 78);
        Art.drawStrokedText(ctx, n.label, nx + 50, dockY + 94 + nDy, 'bold 19px sans-serif', '#FFFBEB', TEXT_STROKE, 4.2);
      } else {
        Art.drawCandyButton(ctx, nx, dockY + 4, 101, 108, {
          label: n.icon, subLabel: n.label, font: 'bold 28px sans-serif', subFont: 'bold 17px sans-serif',
          topColor: '#F59E0B', botColor: '#D97706', bevelColor: '#78350F', radius: 20, pressed: this.isPressed(n.id)
        });
      }
      this.addHit(n.id, nx, dockY - 2, 101, 120);
      if (n.dot) Art.drawRedDot(ctx, nx + 76, dockY + 8, t);
    }

    // Top-most Z-index speech bubbles (anchored strictly in upper-right pure whitespace, never overlapping subtitle or diorama)
    if (Art.drawSpeechBubble) {
      var hasChefTip = Boolean(state.chefSpeech && state.chefSpeech.timer > 0);
      var spText = hasChefTip
        ? ('💡 ' + state.chefSpeech.text)
        : ((state.homeHeroSpeech && state.homeHeroSpeech.timer > 0) ? state.homeHeroSpeech.text : '“点我查看厨房攻略~”');
      if (hasChefTip) {
        Art.drawSpeechBubble(ctx, 630, 322, spText, 1, { maxWidth: 204, minTop: 240 });
        Art.fillRoundRect(ctx, 506, 330, 112, 26, 9, '#78350F', '#FACC15', 2);
        Art.drawStrokedText(ctx, '完整攻略 ▶', 562, 343, 'bold 13px sans-serif', '#FEF08A', null, 0);
        this.addHit('btn_chef_open_guide', 506, 330, 112, 26);
      } else {
        Art.drawSpeechBubble(ctx, 630, 290, spText, 1, { maxWidth: 204, minTop: 240 });
      }
    }
  };

  Renderer.prototype._drawSubpageBackdrop = function (ctx, title, fallbackHeaderColor) {
    var vp = getViewport();
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0 };
    var hasCap = insets.capsuleBottom > 0;
    var tavernBg = NS.Assets ? NS.Assets.getImage('bg', 'bg_subpage_tavern') : null;
    var woodHdr = NS.Assets ? NS.Assets.getImage('ui', 'ui_header_wood') : null;
    ctx.fillStyle = '#3B2214';
    ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    if (tavernBg) {
      ctx.drawImage(tavernBg, 0, Math.min(0, vp.viewTop), Config.CANVAS.WIDTH, Math.max(Config.CANVAS.HEIGHT, vp.viewH));
      ctx.fillStyle = 'rgba(28, 14, 6, 0.24)';
      ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    }
    if (woodHdr) {
      ctx.drawImage(woodHdr, vp.viewLeft, vp.viewTop, vp.viewW, 114 - vp.viewTop);
    } else {
      Art.fillRoundRect(ctx, vp.viewLeft, vp.viewTop, vp.viewW, 112 - vp.viewTop, 0, fallbackHeaderColor || '#92400E', OUTLINE, 4);
    }
    Art.drawStrokedText(ctx, title, hasCap ? 335 : 400, 58, hasCap ? 'bold 29px sans-serif' : 'bold 34px sans-serif', '#FEF3C7', TEXT_STROKE, 5);
    Art.drawCandyButton(ctx, 20, 26, 116, 58, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FEF3C7', botColor: '#FDE68A', bevelColor: '#78350F', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_back_home') });
    this.addHit('btn_back_home', 20, 26, 116, 58);
  };

  Renderer.prototype._drawScrollPanel = function (ctx, x, y, w, h, fallbackBg) {
    var scrollImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_panel_scroll') : null;
    if (scrollImg) {
      ctx.drawImage(scrollImg, x - 10, y - 10, w + 20, h + 20);
    } else {
      Art.fillRoundRect(ctx, x, y, w, h, 28, fallbackBg || '#FEF3C7', OUTLINE, 5);
    }
  };

  Renderer.prototype._drawScrollHeader = function (ctx, title, y, font) {
    var hx = SCROLL_INNER.x + 8;
    var hw = SCROLL_INNER.w - 16;
    var hdrImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_guide_header') : null;
    if (hdrImg) ctx.drawImage(hdrImg, hx, y, hw, 56);
    else Art.fillRoundRect(ctx, hx, y, hw, 56, 16, '#B91C1C', '#FACC15', 3);
    Art.drawStrokedText(ctx, title, 375, y + 28, font || 'bold 26px sans-serif', '#FFFBEB', '#2A1205', 4.5);
  };

  // ==================== 8 CHAPTERS 80 LEVELS ====================
  Renderer.prototype._renderLevelSelect = function (ctx, state) {
    var ch = Math.max(1, Math.min(8, state.selectedChapter || 1));
    var save = state.save;
    this._drawSubpageBackdrop(ctx, Config.CHAPTERS[ch - 1].name, Config.CHAPTERS[ch - 1].themeColor);

    // 8 chapter tabs (2 rows x 4 cols)
    for (var t = 0; t < Config.CHAPTERS.length; t++) {
      var chItem = Config.CHAPTERS[t];
      var colT = t % 4, rowT = Math.floor(t / 4);
      var tx = 20 + colT * 180;
      var ty = 120 + rowT * 48;
      var active = chItem.id === ch;
      Art.drawGuochaoButton(ctx, tx, ty, 170, 42, {
        theme: active ? 'gold' : 'wood_pill',
        label: chItem.id + '.' + chItem.shortName,
        font: 'bold 18px sans-serif',
        textColor: active ? '#FFFBEB' : '#4A2C1D',
        lightStyle: !active,
        pressed: this.isPressed('btn_tab_chapter', chItem.id)
      });
      this.addHit('btn_tab_chapter', tx, ty, 170, 42, chItem.id);
    }

    var startLv = (ch - 1) * 10 + 1;
    var totalStars = NS.Storage ? NS.Storage.getTotalStars() : 0;
    var chests = Config.STAR_CHESTS || [];
    var chestImgKeys = ['ui_chest_bronze', 'ui_chest_silver', 'ui_chest_gold'];
    Art.fillRoundRect(ctx, 28, 218, 694, 74, 18, 'rgba(68, 36, 18, 0.88)', '#D97706', 3.5);
    Art.drawProgressBar25D(ctx, { x: 138, y: 272, w: 562, h: 12, ratio: Math.min(1, totalStars / 30), theme: 'star', time: this.time });
    Art.drawStrokedText(ctx, '★ ' + totalStars, 78, 254, 'bold 24px sans-serif', '#FACC15', TEXT_STROKE, 3);
    for (var ci = 0; ci < chests.length; ci++) {
      var chest = chests[ci];
      var cx = 148 + ci * 192;
      var claimed = save.claimedStarChests && save.claimedStarChests[chest.id];
      var ready = !claimed && totalStars >= chest.stars;
      var scx = cx + this.getBtnOffsetX('btn_star_chest:' + chest.id);
      var chestSprite = NS.Assets ? NS.Assets.getImage('ui', chestImgKeys[ci] || 'star_chest') : null;
      if (ready) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(250, 204, 21, ' + (0.28 + 0.14 * Math.sin(this.time * 2.6)) + ')';
        ctx.beginPath(); ctx.ellipse(scx + 87, 245, 84, 24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      Art.drawCandyButton(ctx, scx, 224, 174, 44, {
        label: claimed ? ('✅ ' + chest.label) : (ready ? ((chestSprite ? '   领' : '🎁 领') + chest.label) : ('🔒 ' + chest.label)),
        font: 'bold 16px sans-serif',
        topColor: claimed ? '#6B7280' : (ready ? '#FACC15' : '#FEF3C7'),
        botColor: claimed ? '#4B5563' : (ready ? '#EA580C' : '#D97706'),
        bevelColor: '#4A2C1D',
        textColor: claimed || ready ? '#FFFFFF' : '#4A2C1D',
        radius: 14
      });
      if (chestSprite && !claimed) Art.drawImageContain(ctx, chestSprite, scx + 26, 246, 36, 34);
      if (!claimed) this.addHit('btn_star_chest', cx, 224, 174, 44, chest.id);
    }

    var cardOpenImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_card_level_open') : null;
    var cardBossImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_card_level_boss') : null;
    var cardLockImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_card_level_lock') : null;
    var cardW = 324, cardH = 150, startX = 36, startY = 304, gapX = 30, gapY = 14;
    for (var i = 0; i < 10; i++) {
      var lv = Config.getLevelConfig(startLv + i);
      var col = i % 2, row = Math.floor(i / 2);
      var x = startX + col * (cardW + gapX), y = startY + row * (cardH + gapY);
      var unlocked = lv.id <= save.unlockedLevel;
      var stars = save.levelStars[lv.id] || 0;
      var cardBgImg = !unlocked ? cardLockImg : (lv.hasBoss ? cardBossImg : cardOpenImg);

      if (cardBgImg) {
        ctx.drawImage(cardBgImg, x, y, cardW, cardH);
      } else {
        Art.fillRoundRect(ctx, x, y, cardW, cardH, 20, unlocked ? (lv.hasBoss ? '#FEE2E2' : '#FEF3C7') : '#78716C', unlocked ? OUTLINE : '#44403C', 4.5);
      }
      Art.drawStrokedText(ctx, (lv.hasBoss ? '👑 ' : '') + lv.name, x + cardW * 0.5, y + 38, 'bold 23px sans-serif', unlocked ? (lv.hasBoss ? '#FFFBEB' : '#4A2C1D') : '#E7E5E4', unlocked && !lv.hasBoss ? null : TEXT_STROKE, unlocked && !lv.hasBoss ? 0 : 3.5);
      Art.drawWrappedText(ctx, lv.hint, x + cardW * 0.5, y + 78, cardW - 36, 21, 'bold 16px sans-serif', unlocked ? (lv.hasBoss ? '#FEF3C7' : '#4A2C1D') : '#D6D3D1');
      var starStr = '';
      for (var s = 0; s < 3; s++) starStr += s < stars ? '★' : '☆';
      Art.drawStrokedText(ctx, unlocked ? starStr : '🔒 未解锁', x + cardW * 0.5, y + 122, 'bold 22px sans-serif', unlocked ? '#FACC15' : '#D6D3D1', TEXT_STROKE, 3);
      if (unlocked) this.addHit('btn_pick_level', x, y, cardW, cardH, lv.id);
    }

    Art.drawCandyButton(ctx, 75, 1170, 600, 96, {
      label: '🌙 无尽守夜模式（最高第 ' + (save.endlessBestWave || 0) + ' 波）',
      font: 'bold 26px sans-serif',
      topColor: '#818CF8', botColor: '#4F46E5', bevelColor: '#312E81',
      pressed: this.isPressed('btn_start_endless')
    });
    this.addHit('btn_start_endless', 75, 1170, 600, 96);
  };

  // ==================== CODEX / DECOR / DAILY / RANK ====================
  Renderer.prototype._renderCodex = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var tab = state.codexTab || 'foods';
    var save = state.save;

    var vp = getViewport();
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0, capsuleLeft: 750 };
    var hasCap = insets.capsuleBottom > 0;
    var codexDots = NS.Storage ? NS.Storage.getRedDots().codex : false;

    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    Art.fillRoundRect(ctx, vp.viewLeft, vp.viewTop, vp.viewW, 108 - vp.viewTop, 0, '#D97706', OUTLINE, 4);
    Art.drawCandyButton(ctx, 20, 24, 110, 56, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_back_home', 20, 24, 110, 56);
    var titleX = hasCap ? (codexDots ? 258 : 330) : (codexDots ? 345 : 395);
    var titleFont = hasCap ? 'bold 26px sans-serif' : 'bold 34px sans-serif';
    Art.drawStrokedText(ctx, '深夜美食养成架', titleX, 54, titleFont, '#FFFFFF', TEXT_STROKE, 4.5);
    if (codexDots) {
      var claimW = 148;
      var claimX = hasCap ? Math.min(560, insets.capsuleLeft - claimW - 14) : 574;
      Art.drawGuochaoButton(ctx, claimX, 24, claimW, 56, { theme: 'jade', label: '一键领取', font: 'bold 20px sans-serif', btnKey: 'btn_codex_claim_all' });
      this.addHit('btn_codex_claim_all', claimX, 24, claimW, 56);
    }

    var tabs = [{ k: 'foods', l: '美食军团 & 5皮肤 (18)' }, { k: 'enemies', l: '坏蛋赏金 & 5皮肤 (32)' }];
    for (var i = 0; i < tabs.length; i++) {
      var act = tab === tabs[i].k || (tabs[i].k === 'enemies' && tab === 'bosses');
      Art.drawCandyButton(ctx, 30 + i * 355, 118, 335, 52, {
        label: tabs[i].l, font: 'bold 21px sans-serif',
        topColor: act ? '#F97316' : '#FFFFFF', botColor: act ? '#EA580C' : '#E2E8F0', bevelColor: '#7C2D12',
        textColor: act ? '#FFFFFF' : '#4A2C1D', lightStyle: !act
      });
      this.addHit('btn_codex_tab', 30 + i * 355, 118, 335, 52, tabs[i].k);
    }

    var enemyRoster = (NS.Storage && NS.Storage.getEnemyRosterKeys) ? NS.Storage.getEnemyRosterKeys() : Config.ENEMY_CODEX_KEYS.concat(Config.BOSS_CODEX_KEYS);
    var keys = tab === 'foods' ? Object.keys(Config.FOODS) : (tab === 'bosses' ? Config.BOSS_CODEX_KEYS : enemyRoster);
    var selKey = state.codexSelected || keys[0];
    if (keys.indexOf(selKey) === -1) selKey = keys[0];

    var enemyPage = state.codexEnemyPage || 0;
    var pageKeys = keys;
    var totalEnemyPages = 1;
    if (tab !== 'foods') {
      totalEnemyPages = Math.max(1, Math.ceil(keys.length / 18));
      enemyPage = Math.max(0, Math.min(totalEnemyPages - 1, enemyPage));
      pageKeys = keys.slice(enemyPage * 18, enemyPage * 18 + 18);
    }

    var gridTopY = 200;
    var rowStep = 180;

    if (tab === 'foods') {
      // Warm Wood Bar Countertop + Lantern Glow above wooden shelves
      var barGrad = ctx.createLinearGradient(20, 184, 20, 372);
      barGrad.addColorStop(0, '#5C3419');
      barGrad.addColorStop(0.5, '#8A5026');
      barGrad.addColorStop(1, '#4A2812');
      Art.fillRoundRect(ctx, 20, 184, W - 40, 188, 22, barGrad, '#D97706', 4);
      var lGlow = ctx.createRadialGradient(366, 232, 16, 366, 250, 210);
      lGlow.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
      lGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.save(); ctx.fillStyle = lGlow; ctx.fillRect(24, 188, W - 48, 180); ctx.restore();
      var critBonusPct = NS.Storage && NS.Storage.getMetaCritDmgBonus ? Math.round(NS.Storage.getMetaCritDmgBonus() * 100) : 6;
      if (Art.drawChalkboard) Art.drawChalkboard(ctx, 44, 212, 160, 118, '暴击伤害', '+' + critBonusPct + '%');
      if (Art.drawChefMascot) Art.drawChefMascot(ctx, 366, 268, this.time);
      Art.fillRoundRect(ctx, 186, 326, 360, 44, 10, '#1D4ED8', OUTLINE, 3);
      Art.fillRoundRect(ctx, 196, 330, 340, 10, 4, '#60A5FA', null, 0);
      Art.drawStrokedText(ctx, '✨ 永久暴伤 +' + critBonusPct + '% · 已收录 ' + save.unlockedFoods.length + '/18', 366, 352, 'bold 17px sans-serif', '#FFFBEB', '#1E3A8A', 2.5);
      if (Art.drawSpeechBubble) Art.drawSpeechBubble(ctx, 578, 242, '点击角色可换5套皮肤！', 1, { maxWidth: 216 });

      gridTopY = 392;
      rowStep = 166;
      if (!Art.drawWoodShelfBackdrop || !Art.drawWoodShelfBackdrop(ctx, 18, gridTopY - 12, W - 36, rowStep * 3 + 14)) {
        for (var sr = 0; sr < 3; sr++) {
          if (Art.drawWoodShelfTier) Art.drawWoodShelfTier(ctx, 18, gridTopY + sr * rowStep + 106, W - 36, 30);
        }
      }
    } else if (totalEnemyPages > 1) {
      var hasPrevPg = enemyPage > 0;
      var hasNextPg = enemyPage < totalEnemyPages - 1;
      Art.drawGuochaoButton(ctx, 30, 182, 160, 42, { theme: 'wood_pill', label: '◀ 上一页', font: 'bold 18px sans-serif', textColor: '#4A2C1D', lightStyle: true, disabled: !hasPrevPg });
      if (hasPrevPg) this.addHit('btn_codex_enemy_page', 30, 182, 160, 42, enemyPage - 1);
      Art.drawStrokedText(ctx, '坏蛋花名册 · 第 ' + (enemyPage + 1) + '/' + totalEnemyPages + ' 页', 375, 203, 'bold 21px sans-serif', '#78350F', null, 0);
      Art.drawGuochaoButton(ctx, 560, 182, 160, 42, { theme: 'wood_pill', label: '下一页 ▶', font: 'bold 18px sans-serif', textColor: '#4A2C1D', lightStyle: true, disabled: !hasNextPg });
      if (hasNextPg) this.addHit('btn_codex_enemy_page', 560, 182, 160, 42, enemyPage + 1);
      gridTopY = 238;
    }

    for (var idx = 0; idx < pageKeys.length; idx++) {
      var k = pageKeys[idx];
      var colsN = 6;
      var col = idx % colsN, row = Math.floor(idx / colsN);
      var cellStep = 116;
      var eRowStep = 186;
      var x = 28 + col * cellStep, y = gridTopY + row * (tab === 'foods' ? rowStep : eRowStep);
      var eInfo = Config.ENEMIES[k] || {};
      var unlocked = tab === 'foods'
        ? save.unlockedFoods.indexOf(k) !== -1
        : (eInfo.isBoss ? save.seenBosses.indexOf(k) !== -1 : save.seenEnemies.indexOf(k) !== -1);
      var isSel = k === selKey;

      if (tab === 'foods') {
        var cxFood = x + 54;
        if (isSel) Art.fillRoundRect(ctx, x, y - 4, 108, 142, 16, 'rgba(250, 204, 21, 0.25)', '#FACC15', 3.5);
        if (Art.drawCeramicBowl) Art.drawCeramicBowl(ctx, cxFood, y + 88, 0.85);
        if (unlocked) {
          var mLv = NS.Storage && NS.Storage.getFoodMetaLevel ? NS.Storage.getFoodMetaLevel(k) : 1;
          var eqFSk = NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(k) : 'default';
          Art.drawFoodUnit(ctx, k, cxFood, y + 60, 0.82, Math.min(5, mLv), this.time, false, false, 'high', eqFSk);
          if (eqFSk !== 'default') {
            Art.fillRoundRect(ctx, x + 68, y - 2, 38, 20, 7, '#7C3AED', '#FEF08A', 2);
            Art.drawStrokedText(ctx, '肤', x + 87, y + 8, 'bold 12px sans-serif', '#FEF08A', null, 0);
          }
          Art.fillRoundRect(ctx, x + 4, y + 108, 100, 28, 9, '#4A2C1D', isSel ? '#FACC15' : '#92400E', 2.2);
          Art.drawStrokedText(ctx, mLv + ' ' + Config.FOODS[k].shortName, cxFood, y + 122, 'bold 14px sans-serif', '#FEF3C7', null, 0);
        } else {
          Art.drawStrokedText(ctx, '🔒', cxFood, y + 58, 'bold 28px sans-serif', '#78716C', null, 0);
          Art.fillRoundRect(ctx, x + 6, y + 108, 96, 28, 9, '#57534E', '#292524', 2);
          Art.drawStrokedText(ctx, '未解锁', cxFood, y + 122, 'bold 14px sans-serif', '#E7E5E4', null, 0);
        }
        this.addHit('btn_codex_pick', x, y, 112, 142, k);
      } else {
        var cardEW = 106;
        var cardEH = 168;
        Art.fillRoundRect(ctx, x, y, cardEW, cardEH, 16, isSel ? '#FEF3C7' : '#FFFFFF', isSel ? '#F97316' : OUTLINE, isSel ? 4.5 : 3);
        if (unlocked) {
          var eqESk = NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(k) : 'default';
          Art.drawEnemy(ctx, { id: k, x: x + cardEW * 0.5, y: y + cardEH * 0.42, radius: eInfo.isBoss ? 28 : 22, walkPhase: this.time * 3, flying: eInfo.flying, isBoss: eInfo.isBoss, hideHpBar: true, hp: 100, maxHp: 100, shield: 0, carryingSnackIdx: -1, skinId: eqESk }, this.time, eqESk);
          if (eqESk !== 'default') {
            Art.fillRoundRect(ctx, x + 64, y + 4, 38, 20, 7, '#0284C7', '#FEF08A', 2);
            Art.drawStrokedText(ctx, '装', x + 83, y + 14, 'bold 12px sans-serif', '#FEF08A', null, 0);
          }
          var eDispName = eInfo.name || k;
          Art.drawStrokedText(ctx, eDispName, x + cardEW * 0.5, y + cardEH - 22, eDispName.length >= 5 ? 'bold 11.5px sans-serif' : 'bold 13px sans-serif', '#4A2C1D', null, 0);
        } else {
          Art.drawStrokedText(ctx, '?', x + cardEW * 0.5, y + cardEH * 0.44, 'bold 36px sans-serif', '#9CA3AF', null, 0);
          Art.drawStrokedText(ctx, '未解锁', x + cardEW * 0.5, y + cardEH - 22, 'bold 14px sans-serif', '#9CA3AF', null, 0);
        }
        this.addHit('btn_codex_pick', x, y, cardEW, cardEH, k);
      }
    }

    // Detail card
    var info = tab === 'foods' ? Config.FOODS[selKey] : Config.ENEMIES[selKey];
    var selUnlocked = tab === 'foods'
      ? save.unlockedFoods.indexOf(selKey) !== -1
      : ((info && info.isBoss) ? save.seenBosses.indexOf(selKey) !== -1 : save.seenEnemies.indexOf(selKey) !== -1);
    var cardY = tab === 'foods' ? 916 : 860;
    var cardH = tab === 'foods' ? 386 : 420;
    Art.fillRoundRect(ctx, 28, cardY, 694, cardH, 26, '#FFFFFF', OUTLINE, 5);
    if (info && selUnlocked) {
      var curMetaLv = tab === 'foods' && NS.Storage && NS.Storage.getFoodMetaLevel ? NS.Storage.getFoodMetaLevel(selKey) : 1;
      Art.drawStrokedText(ctx, info.name + (tab === 'foods' ? (' Lv.' + curMetaLv + ' · ' + info.role) : ''), 375, cardY + 42, 'bold 27px sans-serif', '#EA580C', null, 0);
      if (tab === 'foods') {
        var rCfg = (Config.CULINARY_ROLE_MAP && Config.CULINARY_ROLE_MAP[info.culinaryRole]) || null;
        var synBelong = [];
        for (var syi = 0; syi < Config.SYNERGIES.length; syi++) {
          if (Config.SYNERGIES[syi].requires.indexOf(selKey) !== -1) synBelong.push(Config.SYNERGIES[syi].name);
        }
        var roleBadgeImg = (rCfg && rCfg.badgeKey && NS.Assets) ? NS.Assets.getImage('ui', rCfg.badgeKey) : null;
        if (roleBadgeImg) Art.drawImageContain(ctx, roleBadgeImg, 84, cardY + 84, 34, 34);
        var guideLine = (rCfg ? ('职阶:' + rCfg.name + '(' + rCfg.tag + ') | 站位:' + rCfg.positionTip) : '') + (synBelong.length ? (' | 套餐:' + synBelong.join('/')) : '');
        Art.drawStrokedText(ctx, guideLine, 384, cardY + 84, 'bold 16px sans-serif', '#7C2D12', null, 0);
      }
      var sub1 = tab === 'foods' ? ('性格：' + info.personality + ' | 1级攻' + info.baseAtk + ' 攻速' + info.baseAspd) : ('说明：' + info.desc);
      var sub2 = tab === 'foods' ? ('技能：' + info.skillDesc) : ('克制：' + info.weakness);
      var sub3 = tab === 'foods' ? ('台词：“' + info.lines[0] + '” | 拥有食材：🥩 ' + save.totalIngredients) : ('掉落金币：' + info.gold);
      Art.drawWrappedText(ctx, sub1, 375, cardY + 126, 630, 26, 'bold 19px sans-serif', '#4A2C1D');
      Art.drawWrappedText(ctx, sub2, 375, cardY + 178, 630, 26, 'bold 19px sans-serif', '#0369A1');
      Art.drawStrokedText(ctx, sub3, 375, cardY + 228, 'bold 20px sans-serif', '#B45309', null, 0);

      var claimed = save.codexClaimed[tab + ':' + selKey];
      var eqSkinDisp = tab === 'foods'
        ? (NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(selKey) : 'default')
        : (NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(selKey) : 'default');
      var eqThemeObj = tab === 'foods'
        ? (Config.FOOD_SKIN_THEME_MAP && Config.FOOD_SKIN_THEME_MAP[eqSkinDisp])
        : (Config.ENEMY_SKIN_THEME_MAP && Config.ENEMY_SKIN_THEME_MAP[eqSkinDisp]);
      var eqSkinName = (eqThemeObj && eqThemeObj.name) || '原味';

      if (tab === 'foods') {
        var upCost = curMetaLv * 5;
        var canUp = curMetaLv < 10 && save.totalIngredients >= upCost;
        var upX = 50 + this.getBtnOffsetX('btn_codex_upgrade');
        Art.drawGuochaoButton(ctx, upX, cardY + 276, 206, 74, {
          theme: canUp ? 'gold' : 'wood_pill',
          label: curMetaLv >= 10 ? '已满级' : ('升级 · ' + upCost + '💎'),
          font: 'bold 19px sans-serif',
          textColor: canUp ? '#FFFBEB' : '#4A2C1D', lightStyle: !canUp
        });
        this.addHit('btn_codex_upgrade', 50, cardY + 276, 206, 74, selKey);

        Art.drawGuochaoButton(ctx, 272, cardY + 276, 210, 74, {
          theme: 'azure', label: '👗 衣橱·' + eqSkinName, font: 'bold 18px sans-serif'
        });
        this.addHit('btn_open_wardrobe', 272, cardY + 276, 210, 74, { kind: 'food', id: selKey });

        Art.drawGuochaoButton(ctx, 498, cardY + 276, 200, 74, {
          theme: claimed ? 'wood_pill' : 'jade',
          label: claimed ? '已领奖励' : '领图鉴 (+40币)',
          font: 'bold 19px sans-serif',
          textColor: claimed ? '#4A2C1D' : '#FFFBEB', lightStyle: claimed
        });
        if (!claimed) this.addHit('btn_codex_claim', 498, cardY + 276, 200, 74, { group: tab, id: selKey });
      } else {
        Art.drawGuochaoButton(ctx, 76, cardY + 304, 286, 76, {
          theme: 'azure', label: '👗 皮肤衣橱 · ' + eqSkinName, font: 'bold 21px sans-serif'
        });
        this.addHit('btn_open_wardrobe', 76, cardY + 304, 286, 76, { kind: 'enemy', id: selKey });

        Art.drawGuochaoButton(ctx, 388, cardY + 304, 286, 76, {
          theme: claimed ? 'wood_pill' : 'jade',
          label: claimed ? '已领图鉴奖励' : '领解锁 (+40币)',
          font: 'bold 21px sans-serif',
          textColor: claimed ? '#4A2C1D' : '#FFFBEB', lightStyle: claimed
        });
        if (!claimed) this.addHit('btn_codex_claim', 388, cardY + 304, 286, 76, { group: info && info.isBoss ? 'bosses' : 'enemies', id: selKey });
      }
    } else {
      Art.drawStrokedText(ctx, '通关对应章节或击败敌人即可解锁图鉴！', 375, cardY + 190, 'bold 26px sans-serif', '#6B7280', null, 0);
    }
  };

  Renderer.prototype._renderDecor = function (ctx, state) {
    var save = state.save;
    var stars = NS.Storage.getTotalStars();
    var bonusPct = Math.round(NS.Storage.getGlobalDecorAtkBonus() * 100);
    var tab = state.decorTab || 'decor';
    this._drawSubpageBackdrop(ctx, tab === 'talent' ? '厨师永久天赋' : '厨房温馨装修', '#EC4899');

    Art.drawGuochaoButton(ctx, 90, 126, 270, 50, {
      theme: tab === 'decor' ? 'gold' : 'wood_pill', label: '🏠 厨房装修',
      font: 'bold 21px sans-serif', textColor: tab === 'decor' ? '#FFFBEB' : '#4A2C1D', lightStyle: tab !== 'decor'
    });
    this.addHit('btn_decor_tab', 90, 126, 270, 50, 'decor');
    Art.drawGuochaoButton(ctx, 390, 126, 270, 50, {
      theme: tab === 'talent' ? 'gold' : 'wood_pill', label: '⚡ 厨师天赋',
      font: 'bold 21px sans-serif', textColor: tab === 'talent' ? '#FFFBEB' : '#4A2C1D', lightStyle: tab !== 'talent'
    });
    this.addHit('btn_decor_tab', 390, 126, 270, 50, 'talent');

    var dRes = state.displayRes || null;
    var dispStars = dRes ? dRes.stars.val : stars;
    var dispIng = dRes ? dRes.ing.val : save.totalIngredients;
    var dispCoins = dRes ? dRes.coins.val : save.totalCoins;

    if (tab === 'talent') {
      var tBonus = NS.Storage.getTalentBonuses ? NS.Storage.getTalentBonuses() : { startGold: 0, atkBonus: 0, extraSlots: 0 };
      Art.fillRoundRect(ctx, 30, 190, 690, 86, 22, 'rgba(254, 243, 199, 0.94)', '#92400E', 4);
      Art.drawStrokedText(ctx, '初始金币+' + tBonus.startGold + '  |  全队攻击+' + Math.round(tBonus.atkBonus * 100) + '%  |  开局格+' + tBonus.extraSlots, 375, 218, 'bold 22px sans-serif', '#EA580C', null, 0);
      Art.drawStrokedText(ctx, '拥有金币：🪙 ' + dispCoins, 375, 254, 'bold 21px sans-serif', '#78350F', null, 0);

      var talents = Config.CHEF_TALENTS || [];
      for (var ti = 0; ti < talents.length; ti++) {
        var tl = talents[ti];
        var ty = 300 + ti * 226;
        var curLv = NS.Storage.getTalentLevel ? NS.Storage.getTalentLevel(tl.id) : 0;
        var isMax = curLv >= tl.maxLv;
        var cost = tl.baseCost + curLv * tl.stepCost;
        var canUp = !isMax && save.totalCoins >= cost;
        Art.fillRoundRect(ctx, 30, ty, 690, 198, 22, isMax ? '#FEF3C7' : '#FFF8EB', isMax ? '#16A34A' : '#92400E', 4);
        Art.fillRoundRect(ctx, 48, ty + 30, 134, 138, 18, '#FDE68A', '#B45309', 3);
        var tlImg = NS.Assets ? NS.Assets.getImage('ui', tl.iconKey) : null;
        if (tlImg) Art.drawImageContain(ctx, tlImg, 115, ty + 99, 114, 114);
        Art.drawStrokedText(ctx, tl.name + '  Lv.' + curLv + '/' + tl.maxLv, 200, ty + 56, 'bold 25px sans-serif', '#4A2C1D', null, 0, 'left');
        Art.drawStrokedText(ctx, tl.desc, 200, ty + 102, 'bold 20px sans-serif', '#78350F', null, 0, 'left');
        Art.drawStrokedText(ctx, isMax ? '已达最高级' : ('升级消耗：🪙 ' + cost), 200, ty + 148, 'bold 20px sans-serif', '#0369A1', null, 0, 'left');
        var tBtnX = 516 + this.getBtnOffsetX('btn_talent_upgrade:' + tl.id);
        Art.drawCandyButton(ctx, tBtnX, ty + 56, 182, 86, {
          label: isMax ? '已满级' : (canUp ? '研习升级' : '金币不足'),
          font: 'bold 21px sans-serif',
          topColor: isMax ? '#34D399' : (canUp ? '#FBBF24' : '#9CA3AF'),
          botColor: isMax ? '#059669' : (canUp ? '#D97706' : '#6B7280'),
          bevelColor: '#475569'
        });
        this.addHit('btn_talent_upgrade', 516, ty + 56, 182, 86, tl.id);
      }
      return;
    }

    Art.fillRoundRect(ctx, 30, 188, 690, 84, 22, 'rgba(254, 243, 199, 0.94)', '#92400E', 4);
    Art.drawStrokedText(ctx, '当前全局攻击加成：+' + bonusPct + '%（最高+10%）', 375, 214, 'bold 24px sans-serif', '#EA580C', null, 0);
    Art.drawStrokedText(ctx, '拥有星星：★ ' + dispStars + '    |    食材：🥩 ' + dispIng, 375, 250, 'bold 21px sans-serif', '#78350F', null, 0);

    var decorImgMap = {
      fridge_magnet: 'ui_decor_magnet',
      tablecloth: 'ui_decor_wall',
      lamp: 'ui_decor_lamp',
      stove: 'ui_decor_curtain',
      menu_board: 'ui_daily_menu_board'
    };
    var items = Config.DECOR_ITEMS;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var y = 286 + i * 196;
      var owned = (save.decor[it.id] || 0) > 0;
      var canBuy = !owned && stars >= it.starCost && save.totalIngredients >= it.ingCost;
      Art.fillRoundRect(ctx, 30, y, 690, 174, 22, owned ? '#FEF3C7' : '#FFF8EB', owned ? '#16A34A' : '#92400E', 4);
      Art.fillRoundRect(ctx, 44, y + 24, 122, 126, 18, '#FDE68A', '#B45309', 3);
      var dImg = NS.Assets ? NS.Assets.getImage('ui', decorImgMap[it.id]) : null;
      if (dImg) Art.drawImageContain(ctx, dImg, 105, y + 87, 108, 108);
      else Art.drawStrokedText(ctx, '🏠', 105, y + 87, 'bold 42px sans-serif', '#B45309', null, 0);

      Art.drawStrokedText(ctx, '【' + it.slotName + '】' + it.name, 182, y + 44, 'bold 24px sans-serif', '#4A2C1D', null, 0, 'left');
      Art.drawWrappedText(ctx, it.desc, 182, y + 84, 315, 22, 'bold 18px sans-serif', '#78350F', 'left', true);
      Art.drawStrokedText(ctx, '需要：★ ' + it.starCost + ' + 食材 ' + it.ingCost, 182, y + 134, 'bold 19px sans-serif', '#0369A1', null, 0, 'left');

      var decBtnX = 516 + this.getBtnOffsetX('btn_decor_upgrade:' + it.id);
      Art.drawCandyButton(ctx, decBtnX, y + 46, 182, 84, {
        label: owned ? '已装备' : (canBuy ? '升级装备' : '材料不足'),
        font: 'bold 21px sans-serif',
        topColor: owned ? '#34D399' : (canBuy ? '#FBBF24' : '#9CA3AF'),
        botColor: owned ? '#059669' : (canBuy ? '#D97706' : '#6B7280'),
        bevelColor: '#475569'
      });
      this.addHit('btn_decor_upgrade', 516, y + 46, 182, 84, it.id);
    }
  };

  Renderer.prototype._renderShop = function (ctx, state) {
    var save = state.save;
    var today = new Date().toISOString().slice(0, 10);
    var priv = save.privilege || {};
    var milestone = (save.shop && save.shop.adWatchMilestone) || 0;
    var isIapOn = NS.Ad && NS.Ad.IAPService && NS.Ad.IAPService.isEnabled();
    this._drawSubpageBackdrop(ctx, '深夜夜宵集市', '#EA580C');

    // Ad-Free Fast-Pass Ticket Banner (5 ads -> 1 ticket)
    Art.fillRoundRect(ctx, 28, 128, 694, 124, 22, 'rgba(68, 36, 18, 0.92)', '#FBBF24', 4);
    var tktImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_adfree_ticket') : null;
    if (tktImg) Art.drawImageContain(ctx, tktImg, 88, 190, 88, 88);
    else Art.drawStrokedText(ctx, '🎫', 88, 190, 'bold 42px sans-serif', '#FACC15', null, 0);
    Art.drawStrokedText(ctx, '免广快通券：持有 ' + (priv.adFreeTickets || 0) + ' 张', 148, 162, 'bold 23px sans-serif', '#FEF08A', TEXT_STROKE, 3, 'left');
    Art.drawStrokedText(ctx, '累计完整看 5 次激励视频送 1 张（免看直接领奖！）', 148, 196, 'bold 17px sans-serif', '#FEF3C7', null, 0, 'left');
    Art.drawProgressBar25D(ctx, { x: 148, y: 218, w: 420, h: 20, ratio: Math.min(1, milestone / 5), theme: 'star', time: this.time, label: milestone + ' / 5 次' });

    if (!isIapOn) {
      var freeClaimed = save.shop && save.shop.dailyFreeDate === today;
      var boxState = NS.Ad.getSlotState ? NS.Ad.getSlotState('AD_07') : { canClick: true, remaining: 3 };
      var skinOwned = Boolean(save.skins && save.skins.golden_burger);
      var iaaCards = [
        { id: 'btn_shop_daily_free', title: '每日集市好礼', desc: '每日免费领取金币与食材', btn: freeClaimed ? '今日已领' : '免费领取', ready: !freeClaimed, theme: 'jade', iconKey: 'icon_reward_coins_s', val: '×100+3食材' },
        { id: 'btn_shop_ad_supply', title: '紧急补给礼盒', desc: '看视频领取金币+召唤券+碎片', btn: boxState.canClick ? ('看视频领(' + boxState.remaining + ')') : '今日已领完', ready: boxState.canClick, theme: 'azure', iconKey: 'icon_reward_ticket', val: '×1券+80币' },
        { id: 'btn_shop_shard_skin', title: '黄金汉堡王皮肤', desc: '消耗20碎片解锁传说外观 (' + (save.skinShards || 0) + '/20)', btn: skinOwned ? '已解锁' : ((save.skinShards || 0) >= 20 ? '碎片兑换' : '碎片不足'), ready: !skinOwned && (save.skinShards || 0) >= 20, theme: 'gold', iconKey: 'icon_reward_skin_burger', val: '20碎片', isGold: true }
      ];
      for (var ii = 0; ii < iaaCards.length; ii++) {
        var c = iaaCards[ii];
        var cy = 276 + ii * 190;
        Art.fillRoundRect(ctx, 28, cy, 694, 168, 22, '#FFF8EB', '#92400E', 4);
        Art.drawRewardSlot(ctx, 44, cy + 16, 126, 136, { iconGroup: 'ui', iconKey: c.iconKey, valueLabel: c.val, isGold: c.isGold });
        Art.drawStrokedText(ctx, c.title, 188, cy + 52, 'bold 25px sans-serif', '#4A2C1D', null, 0, 'left');
        Art.drawWrappedText(ctx, c.desc, 346, cy + 108, 316, 26, 'bold 18px sans-serif', '#78350F');
        Art.drawGuochaoButton(ctx, 520, cy + 44, 184, 78, {
          theme: c.ready ? c.theme : 'wood_pill', label: c.btn, font: 'bold 20px sans-serif',
          textColor: c.ready ? '#FFFBEB' : '#6B7280', lightStyle: !c.ready
        });
        if (c.ready) this.addHit(c.id, 520, cy + 44, 184, 78);
      }
      Art.fillRoundRect(ctx, 48, 868, 654, 92, 20, 'rgba(68, 36, 18, 0.78)', '#D97706', 3);
      Art.drawStrokedText(ctx, '绿色纯粹试玩版 · 全部道具均可通过闯关与视频免费获取', 375, 914, 'bold 20px sans-serif', '#FEF3C7', null, 0);
    } else {
      var skus = NS.Ad.IAPService.getCatalog();
      for (var si = 0; si < skus.length; si++) {
        var sku = skus[si];
        var sy = 268 + si * 158;
        Art.fillRoundRect(ctx, 28, sy, 694, 142, 20, '#FFF8EB', '#D97706', 3.5);
        var pImg = NS.Assets ? NS.Assets.getImage('ui', sku.iconKey || 'icon_pack_starter') : null;
        if (pImg) Art.drawImageContain(ctx, pImg, 96, sy + 71, 96, 96);
        Art.drawStrokedText(ctx, sku.title, 164, sy + 48, 'bold 24px sans-serif', '#4A2C1D', null, 0, 'left');
        Art.drawStrokedText(ctx, sku.desc || '', 164, sy + 92, 'bold 18px sans-serif', '#78350F', null, 0, 'left');
        Art.drawGuochaoButton(ctx, 526, sy + 36, 176, 70, { theme: 'gold', label: sku.priceCny + ' 元解锁', font: 'bold 21px sans-serif' });
        this.addHit('btn_shop_iap', 526, sy + 36, 176, 70, sku.id);
      }
    }
  };

  Renderer.prototype._renderDaily = function (ctx, state) {
    var save = state.save;
    var dCfg = Config.getDailyChallengeConfig();
    this._drawSubpageBackdrop(ctx, '每日菜单挑战', '#10B981');

    var menuBoardImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_daily_menu_board') : null;
    if (menuBoardImg) {
      ctx.drawImage(menuBoardImg, 45, 148, 660, 740);
    } else {
      Art.fillRoundRect(ctx, 55, 180, 640, 620, 28, '#14532D', '#92400E', 6);
    }
    Art.drawStrokedText(ctx, dCfg.name, 375, 290, 'bold 34px sans-serif', '#FACC15', TEXT_STROKE, 4);
    Art.drawStrokedText(ctx, '日期：' + dCfg.date + '（全服同种子）', 375, 344, 'bold 21px sans-serif', '#E2E8F0', null, 0);
    Art.drawWrappedText(ctx, dCfg.hint, 375, 412, 490, 32, 'bold 22px sans-serif', '#FEF3C7');
    Art.fillRoundRect(ctx, 115, 456, 520, 184, 20, 'rgba(15, 40, 24, 0.72)', '#FDE68A', 2.5);
    Art.drawRewardSlot(ctx, 145, 468, 134, 116, { iconGroup: 'ui', iconKey: 'icon_reward_coins_l', valueLabel: '×' + dCfg.rewardCoins });
    Art.drawRewardSlot(ctx, 308, 468, 134, 116, { iconGroup: 'ui', iconKey: 'icon_reward_ingredients', valueLabel: '×' + dCfg.rewardIngredients });
    Art.drawRewardSlot(ctx, 471, 468, 134, 116, { iconGroup: 'ui', iconKey: 'icon_reward_shards', valueLabel: '×' + dCfg.rewardShards, isGold: true });
    Art.drawStrokedText(ctx, save.daily.completed ? '今日状态：✅ 已通关（最快 ' + save.daily.bestTime + 's）' : '今日状态：未完成', 375, 614, 'bold 21px sans-serif', save.daily.completed ? '#4ADE80' : '#FCA5A5', null, 0);

    Art.drawCandyButton(ctx, 155, 678, 440, 98, {
      label: save.daily.completed ? '再次挑战' : '开始今日菜单',
      font: 'bold 30px sans-serif',
      topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D'
    });
    this.addHit('btn_daily_start', 155, 678, 440, 98);

    if (!save.daily.completed && NS.Ad.canWatch('AD_08')) {
      Art.drawCandyButton(ctx, 175, 920, 400, 82, {
        label: '🎬 看广告获取额外重试',
        font: 'bold 24px sans-serif',
        topColor: '#38BDF8', botColor: '#0284C7', bevelColor: '#0C4A6E'
      });
      this.addHit('btn_daily_retry_ad', 175, 920, 400, 82);
    }
  };

  Renderer.prototype._renderRank = function (ctx, state) {
    var list = NS.Platform.getFriendRankList(state.save);
    this._drawSubpageBackdrop(ctx, '深夜守夜排行榜', '#F97316');

    Art.fillRoundRect(ctx, 36, 126, 678, 42, 12, 'rgba(68, 36, 18, 0.88)', '#D97706', 2.5);
    Art.drawStrokedText(ctx, '本地电脑对手示例（接入微信/抖音真机后显示真实好友）', 375, 147, 'bold 18px sans-serif', '#FEF3C7', null, 0);

    this._drawScrollPanel(ctx, 32, 182, 686, 920);
    var rankMedals = ['ui_rank_gold', 'ui_rank_silver', 'ui_rank_bronze'];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var y = 216 + i * 168;
      Art.fillRoundRect(ctx, 56, y, 638, 142, 22, item.isSelf ? '#FEF08A' : '#FFF8EB', item.isSelf ? '#EA580C' : '#B45309', item.isSelf ? 5 : 3.5);
      var medalImg = (i < 3 && NS.Assets) ? NS.Assets.getImage('ui', rankMedals[i]) : null;
      if (medalImg) {
        Art.drawImageContain(ctx, medalImg, 108, y + 71, 82, 82);
      } else {
        Art.drawStrokedText(ctx, '#' + (i + 1), 108, y + 71, 'bold 34px sans-serif', '#F59E0B', TEXT_STROKE, 4);
      }
      Art.drawStrokedText(ctx, item.name + (item.title ? (' [' + item.title + ']') : ''), 164, y + 50, 'bold 24px sans-serif', '#4A2C1D', null, 0, 'left');
      Art.drawStrokedText(ctx, '主线：第' + item.level + '关   |   无尽：第' + item.endless + '波', 164, y + 96, 'bold 21px sans-serif', '#78350F', null, 0, 'left');
      if (item.tag) {
        Art.fillRoundRect(ctx, 524, y + 14, 152, 30, 10, item.isSelf ? '#DCFCE7' : '#FDE68A', null, 0);
        Art.drawStrokedText(ctx, item.tag, 600, y + 29, 'bold 15px sans-serif', item.isSelf ? '#166534' : '#78350F', null, 0);
      }
    }

    Art.drawCandyButton(ctx, 175, 1140, 400, 90, {
      label: '喊好友一起守夜宵',
      font: 'bold 28px sans-serif',
      topColor: '#38BDF8', botColor: '#0284C7', bevelColor: '#0C4A6E'
    });
    this.addHit('btn_rank_share', 175, 1140, 400, 90);
  };

  // ==================== BATTLE SCENE ====================
  Renderer.prototype._renderBattle = function (ctx, state) {
    var eng = state.engine;
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var quality = (state.save && state.save.settings.quality) || 'high';

    ctx.save();
    if (eng.shakeTimer > 0) {
      var mag = (eng.shakeIntensity || 6) * Math.min(1, eng.shakeTimer / 0.25);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Layer 0: 5-chapter / per-level background + kitchen terrain routes & 2.5D props
    Art.drawChapterBackground(ctx, eng.chapter, this.time, quality, state.save ? state.save.decor : {}, eng.levelId, eng.terrain);
    Art.drawTerrainPathsAndObstacles(ctx, eng.chapter, this.time, eng.waveGuideTimer, quality, eng.terrain);
    if (eng.breakableProps && eng.breakableProps.length > 0 && Art.drawBreakableProp) {
      for (var bp = 0; bp < eng.breakableProps.length; bp++) {
        if (!eng.breakableProps[bp].broken) Art.drawBreakableProp(ctx, eng.breakableProps[bp], this.time);
      }
    }
    if (Art.drawSpriteEffects) Art.drawSpriteEffects(ctx, eng.effects, 'ground');

    // Layer 1: Strategic 6x7 Slots & Range Preview
    for (var i = 0; i < eng.cells.length; i++) {
      var cell = eng.cells[i];
      var rect = EngineMod.getCellRect(cell.row, cell.col);
      var isHover = state.drag && state.drag.active && state.drag.hoverIdx === i;
      var dragUnit = (isHover && eng.cells[state.drag.fromIdx]) ? eng.cells[state.drag.fromIdx].unit : null;
      var canMergeHover = Boolean(dragUnit && cell.unit && cell.unit.id === dragUnit.id && cell.unit.level === dragUnit.level && cell.unit.level < 5);
      Art.drawGridCell3D(ctx, rect, cell, isHover, canMergeHover, this.time, eng.chapter);
    }

    var terrain = eng.terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[eng.chapter]);
    if (Art.drawRangePreview) {
      var previewUnit = null, previewX = 0, previewY = 0, previewRow = -1, previewCol = -1;
      if (state.drag && state.drag.active && eng.cells[state.drag.fromIdx] && eng.cells[state.drag.fromIdx].unit) {
        previewUnit = eng.cells[state.drag.fromIdx].unit;
        var hovCell = state.drag.hoverIdx >= 0 ? eng.cells[state.drag.hoverIdx] : null;
        if (hovCell && hovCell.unlocked) {
          var hp = EngineMod.getCellCenter(hovCell.row, hovCell.col);
          previewX = hp.x; previewY = hp.y; previewRow = hovCell.row; previewCol = hovCell.col;
        } else {
          previewX = state.drag.x; previewY = state.drag.y;
        }
      } else if (state.selectedCellIdx >= 0 && eng.cells[state.selectedCellIdx] && eng.cells[state.selectedCellIdx].unit) {
        var selCell = eng.cells[state.selectedCellIdx];
        previewUnit = selCell.unit;
        var sp = EngineMod.getCellCenter(selCell.row, selCell.col);
        previewX = sp.x; previewY = sp.y; previewRow = selCell.row; previewCol = selCell.col;
      }
      if (previewUnit) {
        var uCfg = Config.FOODS[previewUnit.id] || {};
        var uRange = (uCfg.range || 280) * (1 + (previewUnit.level - 1) * 0.05);
        var uRoleCfg = (Config.CULINARY_ROLE_MAP && Config.CULINARY_ROLE_MAP[uCfg.culinaryRole]) || null;
        if (previewUnit.id === 'food_11' && previewRow >= 0 && previewCol >= 0) {
          for (var ci = 0; ci < eng.cells.length; ci++) {
            var nCell = eng.cells[ci];
            if (nCell.unlocked && Math.abs(nCell.row - previewRow) + Math.abs(nCell.col - previewCol) === 1) {
              var nRect = EngineMod.getCellRect(nCell.row, nCell.col);
              ctx.save();
              ctx.strokeStyle = '#F472B6';
              ctx.lineWidth = 3.5;
              ctx.fillStyle = 'rgba(244, 114, 182, 0.24)';
              ctx.beginPath(); ctx.ellipse(nRect.x + nRect.w * 0.5, nRect.y + nRect.h * 0.58, 34, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              Art.drawStrokedText(ctx, '✨+15%', nRect.x + nRect.w * 0.5, nRect.y + 14, 'bold 12px sans-serif', '#FCE7F3', TEXT_STROKE, 2.5);
              ctx.restore();
            }
          }
        }
        Art.drawRangePreview(ctx, previewX, previewY, uRange, terrain, this.time, uRoleCfg);
      }
    }

    // Synergy dashed lines + glowing vfx_synergy_link node
    var synLinkImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_synergy_link') : null;
    for (var s = 0; s < eng.synergyLinks.length; s++) {
      var link = eng.synergyLinks[s];
      var pA = EngineMod.getCellCenter(eng.cells[link.from].row, eng.cells[link.from].col);
      var pB = EngineMod.getCellCenter(eng.cells[link.to].row, eng.cells[link.to].col);
      ctx.save();
      ctx.strokeStyle = link.color || '#F59E0B';
      ctx.lineWidth = 6;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -this.time * 28;
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
      if (synLinkImg && quality !== 'low') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate((pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5);
        ctx.rotate(this.time * 2.2);
        var sSz = 42 + Math.sin(this.time * 6 + s) * 6;
        ctx.drawImage(synLinkImg, -sSz * 0.5, -sSz * 0.5, sSz, sSz);
      }
      ctx.restore();
    }

    // Layer 2: Wooden Platter + 5 Mini Snack Icons + Foods + Enemies
    Art.drawSnackPlatter(ctx, eng.snacks, this.time, eng.chapter);

    for (var uIdx = 0; uIdx < eng.cells.length; uIdx++) {
      var uCell = eng.cells[uIdx];
      var unit = uCell.unit;
      if (!unit) continue;
      if (state.drag && state.drag.active && state.drag.fromIdx === uIdx) continue;
      var center = EngineMod.getCellCenter(uCell.row, uCell.col);

      if (eng.isCellMergeable(uIdx)) {
        ctx.save();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4;
        ctx.setLineDash([9, 5]);
        ctx.lineDashOffset = -this.time * 30;
        ctx.beginPath(); ctx.ellipse(center.x, center.y + 4, 52, 33, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      if (unit.mergeAnim > 0.34 && unit.mergeFrom) {
        var gp = 1 - (unit.mergeAnim - 0.34) / 0.16;
        var gx = unit.mergeFrom.x + (center.x - unit.mergeFrom.x) * gp;
        var gy = unit.mergeFrom.y + (center.y - unit.mergeFrom.y) * gp;
        ctx.save();
        ctx.globalAlpha = 0.75 * (1 - gp * 0.4);
        Art.drawFoodUnit(ctx, unit.id, gx, gy - 6, 0.90, Math.max(1, unit.level - 1), this.time, false, false);
        ctx.restore();
      }

      var winHop = (eng.phase === 'WIN' && state.resultSeq && state.resultSeq.stage === 'fireworks')
        ? (-Math.abs(Math.sin(this.time * 9 + uIdx * 0.8)) * 18)
        : 0;
      unit.expr = eng.phase === 'WIN' ? 'victory' : (eng.wokHeiTimer > 0 ? 'frenzy' : (unit.attackAnim > 0 ? 'attack' : 'idle'));
      Art.drawFoodUnit(ctx, unit.id, center.x, center.y - 6 + winHop, 0.84, unit.level, this.time, unit, true, quality);
      if (unit.muzzleFlash > 0 && quality !== 'low') {
        var mAng = unit.aimAngle !== undefined ? unit.aimAngle : -Math.PI * 0.5;
        Art.drawMuzzleFlash(ctx, center.x + Math.cos(mAng) * 28, center.y - 6 + Math.sin(mAng) * 28, 1 - unit.muzzleFlash / 0.12, unit.muzzleScale || 1);
      }

      if (unit.stunTimer > 0) {
        var uDizzy = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_status_dizzy') : null;
        if (uDizzy) {
          ctx.save();
          ctx.translate(center.x, center.y - 44);
          ctx.rotate(this.time * 5);
          ctx.drawImage(uDizzy, -20, -13, 40, 26);
          ctx.restore();
        } else {
          Art.drawStrokedText(ctx, '💫晕', center.x, center.y - 40, 'bold 18px sans-serif', '#F43F5E', TEXT_STROKE, 3);
        }
      }
      if (unit.webTimer > 0) {
        var uWeb = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_enemy_web') : null;
        if (uWeb) ctx.drawImage(uWeb, center.x - 32, center.y - 34, 64, 64);
        else Art.drawStrokedText(ctx, '🕸️', center.x + 26, center.y - 34, 'bold 18px sans-serif', '#E2E8F0', null, 0);
      }
      if (eng.wokHeiTimer > 0 && quality !== 'low') {
        var wokAuraImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_wokhei_aura') : null;
        if (wokAuraImg) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.72;
          ctx.translate(center.x, center.y + 8);
          ctx.rotate(this.time * 2.6 + uIdx);
          ctx.drawImage(wokAuraImg, -46, -46, 92, 92);
          ctx.restore();
        }
        Art.drawStrokedText(ctx, '♨️', center.x - 28, center.y - 36 - (this.time * 24) % 14, 'bold 20px sans-serif', '#FB923C', null, 0);
      }
    }

    for (var mIdx = 0; mIdx < eng.minions.length; mIdx++) {
      Art.drawMiniBun(ctx, eng.minions[mIdx], this.time);
    }

    for (var eIdx = 0; eIdx < eng.enemies.length; eIdx++) {
      if (eng.enemies[eIdx].inTunnel) continue;
      Art.drawEnemy(ctx, eng.enemies[eIdx], this.time);
    }

    if (terrain && terrain.tunnel && Art.drawTunnelArch) {
      Art.drawTunnelArch(ctx, terrain.tunnel, this.time);
    }

    for (var fIdx = 0; fIdx < eng.fleeingEnemies.length; fIdx++) {
      Art.drawFleeingEnemy(ctx, eng.fleeingEnemies[fIdx], this.time);
    }

    // Layer 3: Normal + Additive ('lighter') VFX Passes
    for (var efNorm = 0; efNorm < eng.effects.length; efNorm++) {
      var efn = eng.effects[efNorm];
      if (efn.type === 'dust_ring') {
        var dp = 1 - efn.timer / efn.maxTimer;
        ctx.save();
        ctx.globalAlpha = 1 - dp;
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(efn.x, efn.y, 18 + dp * 42, 8 + dp * 16, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
    Art.drawAdditiveParticles(ctx, eng.particles, false);
    if (Art.drawSpriteEffects) Art.drawSpriteEffects(ctx, eng.effects, 'normal');

    for (var pgIdx = 0; pgIdx < eng.projectiles.length; pgIdx++) {
      if (quality !== 'low') Art.drawProjectileGlow(ctx, eng.projectiles[pgIdx], quality);
      Art.drawProjectile(ctx, eng.projectiles[pgIdx]);
    }
    if (eng.poisonZones && eng.poisonZones.length > 0) {
      var tofuCloud = NS.Assets ? NS.Assets.getImage('vfx', 'proj_tofu_cloud') : null;
      var poisonBubImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_poison_bubble') : null;
      ctx.save();
      for (var pz = 0; pz < eng.poisonZones.length; pz++) {
        var z = eng.poisonZones[pz];
        ctx.globalAlpha = Math.min(0.65, z.timer * 0.4);
        if (tofuCloud) {
          ctx.drawImage(tofuCloud, z.x - z.radius, z.y - z.radius * 0.75, z.radius * 2, z.radius * 1.5);
        } else {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
          ctx.beginPath(); ctx.ellipse(z.x, z.y, z.radius, z.radius * 0.65, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (poisonBubImg) {
          var bubY = z.y - 10 - ((this.time * 28 + pz * 14) % 24);
          ctx.drawImage(poisonBubImg, z.x - z.radius * 0.6, bubY - 22, z.radius * 1.2, 44);
        }
      }
      ctx.restore();
    }
    Art.drawRampageBeams(ctx, eng.flameBeams || [], eng.laserBeams || [], this.time);
    Art.drawAdditiveEffects(ctx, eng.effects);
    Art.drawAdditiveParticles(ctx, eng.particles, true);

    if (eng.spatulaAnim > 0) {
      var spProg = 1 - Math.min(1, eng.spatulaAnim / 0.85);
      var slamY = spProg < 0.35 ? (120 + (spProg / 0.35) * 260) : 380;
      var slamScale = spProg < 0.35 ? 1.25 : 1.0;
      var extSpatula = NS.Assets ? NS.Assets.getImage('ui', 'chef_spatula') : null;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (eng.spatulaAnim / 0.85) * 1.8);
      ctx.translate(375, slamY);
      ctx.scale(slamScale, slamScale);
      ctx.rotate(spProg < 0.35 ? -0.25 * (1 - spProg / 0.35) : 0);
      if (extSpatula) {
        ctx.drawImage(extSpatula, -170, -170, 340, 340);
      } else {
        Art.fillRoundRect(ctx, -190, -110, 380, 220, 32, '#E2E8F0', OUTLINE, 6);
        Art.fillRoundRect(ctx, -155, -80, 310, 24, 10, '#FFFFFF', null, 0);
        Art.fillRoundRect(ctx, -28, 110, 56, 200, 18, '#F97316', OUTLINE, 5);
      }
      Art.drawStrokedText(ctx, '大厨锅铲！', 0, 10, 'bold 46px sans-serif', '#FACC15', TEXT_STROKE, 7);
      ctx.restore();
    }

    if (eng.wokHeiTimer > 0) {
      var wokSideAura = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_wokhei_aura') : null;
      ctx.save();
      var pulse = 0.35 + 0.22 * Math.sin(this.time * 8);
      if (wokSideAura && quality !== 'low') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.34 + 0.14 * Math.sin(this.time * 6);
        ctx.drawImage(wokSideAura, -70, 380, 180, 360);
        ctx.drawImage(wokSideAura, W - 110, 380, 180, 360);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (quality === 'low') {
        ctx.strokeStyle = 'rgba(239, 68, 68, ' + pulse.toFixed(2) + ')';
        ctx.lineWidth = 18;
        ctx.strokeRect(9, 9, W - 18, H - 18);
      } else {
        var vig = ctx.createRadialGradient(W * 0.5, H * 0.5, 220, W * 0.5, H * 0.5, 760);
        vig.addColorStop(0, 'rgba(249, 115, 22, 0)');
        vig.addColorStop(0.7, 'rgba(249, 115, 22, ' + (pulse * 0.45) + ')');
        vig.addColorStop(1, 'rgba(220, 38, 38, ' + pulse + ')');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    var suppressBattleText = Boolean(eng.phase === 'WIN' && (!state.resultSeq || state.resultSeq.stage !== 'fireworks'));
    if (!suppressBattleText) {
      for (var ftIdx = 0; ftIdx < eng.floatingTexts.length; ftIdx++) {
        var ft = eng.floatingTexts[ftIdx];
        ctx.save();
        ctx.globalAlpha = Math.min(1, (ft.timer / ft.maxTimer) * 1.4);
        var popScale = ft.isCrit && ft.age < 0.14 ? (1.35 - ft.age * 1.8) : 1.0;
        var fSize = Math.round((ft.isCrit ? ft.size * 1.15 : ft.size) * popScale);
        var fillCol = ft.color;
        if (ft.isCrit && quality === 'high') {
          var cg = ctx.createLinearGradient(ft.x, ft.y - 24, ft.x, ft.y + 18);
          cg.addColorStop(0, '#FEF08A');
          cg.addColorStop(0.5, '#FACC15');
          cg.addColorStop(1, '#EF4444');
          fillCol = cg;
        } else if (ft.isCrit) {
          fillCol = '#FACC15';
        }
        Art.drawStrokedText(ctx, ft.text, ft.x, ft.y, 'bold ' + fSize + 'px sans-serif', fillCol, ft.isCrit ? '#7F1D1D' : TEXT_STROKE, ft.isCrit ? 6.5 : 4.5);
        ctx.restore();
      }

      // Dynamic 1.5s speech bubbles
      if (eng.speechBubbles) {
        for (var sb = 0; sb < eng.speechBubbles.length; sb++) {
          var bbl = eng.speechBubbles[sb];
          Art.drawSpeechBubble(ctx, bbl.x, bbl.y, bbl.text, Math.min(1, bbl.timer * 2.5));
        }
      }
    }

    if (state.drag && state.drag.active) {
      var dragCell = eng.cells[state.drag.fromIdx];
      if (dragCell && dragCell.unit) {
        var ghostX = state.drag.snapped ? (state.drag.x * 0.45 + state.drag.snapX * 0.55) : state.drag.x;
        var ghostY = state.drag.snapped ? (state.drag.y * 0.45 + state.drag.snapY * 0.55) : state.drag.y;
        if (state.drag.snapped && state.drag.hoverIdx >= 0) {
          ctx.save();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.moveTo(ghostX, ghostY); ctx.lineTo(state.drag.snapX, state.drag.snapY); ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.ellipse(state.drag.snapX, state.drag.snapY + 6, 56, 36, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = 0.85;
        Art.drawFoodUnit(ctx, dragCell.unit.id, ghostX, ghostY, 1.08, dragCell.unit.level, this.time, false, true);
        ctx.restore();
      }
    }

    // Layer 4: Unshaken HUD & Modals (restore shake transform BEFORE HUD/modals!)
    ctx.restore();
    this._renderBattleHud(ctx, state);
  };

  Renderer.prototype._renderBattleHud = function (ctx, state) {
    var eng = state.engine;
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    var vp = getViewport();
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { top: 0, bottom: 0, capsuleBottom: 0, capsuleLeft: 750 };
    var hasCap = insets.capsuleBottom > 0;
    var hudH = hasCap ? Math.max(174, insets.capsuleBottom + 62) : Math.max(146, (insets.top || 0) + 126);

    Art.fillRoundRect(ctx, 0, Math.min(0, vp.viewTop), W, hudH - Math.min(0, vp.viewTop), 0, '#FFFBEB', OUTLINE, 4);
    var leftTop = hasCap ? Math.max(16, insets.top) : Math.max(18, (insets.top || 0) + 6);
    Art.drawStrokedText(ctx, eng.levelCfg.name, 26, leftTop + 8, 'bold 24px sans-serif', '#4A2C1D', null, 0, 'left');

    Art.fillRoundRect(ctx, 290, leftTop - 8, 162, 38, 16, '#FEF08A', OUTLINE, 3);
    Art.drawStrokedText(ctx, '🪙 ' + eng.gold, 371, leftTop + 11, 'bold 23px sans-serif', '#B45309', null, 0);

    // 2.5D WokHei gauge
    var whY = leftTop + 34;
    var whPct = eng.wokHeiTimer > 0 ? (eng.wokHeiTimer / 10) : (eng.wokHei / 100);
    var extWokIcon = NS.Assets ? NS.Assets.getImage('ui', 'icon_wokhei') : null;
    Art.drawProgressBar25D(ctx, {
      x: 40, y: whY, w: 424, h: 28,
      ratio: whPct, theme: 'wok', frenzy: eng.wokHeiTimer > 0, time: this.time,
      badgeIcon: '🔥', badgeImg: extWokIcon,
      label: eng.wokHeiTimer > 0 ? ('🔥 深夜放毒暴走 ' + eng.wokHeiTimer.toFixed(1) + 's') : ('锅气暴走 ' + Math.round(eng.wokHei) + '/100'),
      font: 'bold 16px sans-serif'
    });

    // Dual-track Wave Progress + Live Enemy Approach Bar (x=24, y=98, w=440, h=34)
    var track = eng.getWaveTrackState ? eng.getWaveTrackState() : { waveIndex: eng.waveIndex, totalWaves: 5, overallProgress: 0.2, maxPathRatio: 0, isDanger: false, hasBoss: false };
    var wbX = 24, wbY = Math.max(98, leftTop + 70), wbW = 440, wbH = 34;
    var wbFrame = NS.Assets ? NS.Assets.getImage('ui', 'wave_bar_frame') : null;
    var flagImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_wave_flag') : null;
    var crownImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_boss_crown') : null;
    var headImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_enemy_head') : null;

    if (wbFrame) {
      ctx.drawImage(wbFrame, wbX, wbY, wbW, wbH);
    } else {
      Art.fillRoundRect(ctx, wbX, wbY, wbW, wbH, 14, '#2A1409', '#4A2812', 3);
    }
    var fillW = Math.max(8, Math.round((wbW - 18) * track.overallProgress));
    Art.fillRoundRect(ctx, wbX + 9, wbY + 6, fillW, wbH - 16, 8, '#FACC15', null, 0);
    // Bottom 4px crimson enemy approach proximity bar
    var proxW = Math.round((wbW - 18) * Math.max(0, Math.min(1, track.maxPathRatio)));
    if (proxW > 2) {
      Art.fillRoundRect(ctx, wbX + 9, wbY + wbH - 8, proxW, 4, 2, track.isDanger ? '#EF4444' : '#FB923C', null, 0);
    }
    // Wave flags at segment dividers
    for (var wf = 1; wf < track.totalWaves; wf++) {
      var fx = wbX + 9 + (wf / track.totalWaves) * (wbW - 18);
      if (flagImg) ctx.drawImage(flagImg, fx - 10, wbY - 4, 20, 22);
      else Art.drawStrokedText(ctx, '🚩', fx, wbY + 8, 'bold 12px sans-serif', '#FEF08A', null, 0);
    }
    // Breathing Boss Crown at right end
    var crScale = 1 + Math.sin(this.time * 4) * 0.1;
    ctx.save();
    ctx.translate(wbX + wbW - 12, wbY + wbH * 0.5);
    ctx.scale(crScale, crScale);
    if (crownImg) ctx.drawImage(crownImg, -14, -14, 28, 28);
    else Art.drawStrokedText(ctx, track.hasBoss ? '👑' : '🏁', 0, 0, 'bold 18px sans-serif', '#FACC15', null, 0);
    ctx.restore();
    // Sliding enemy head (danger red glow + jitter + warning pill)
    var headRatio = Math.max(track.overallProgress, track.maxPathRatio);
    var hx = wbX + 14 + (wbW - 34) * headRatio + (track.isDanger ? Math.sin(this.time * 36) * 2 : 0);
    var hy = wbY + wbH * 0.5;
    if (track.isDanger) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, ' + (0.6 + 0.4 * Math.sin(this.time * 16)) + ')';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(hx, hy, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      Art.fillRoundRect(ctx, wbX + wbW - 118, wbY + wbH + 4, 118, 22, 8, '#DC2626', '#FEF08A', 2);
      Art.drawStrokedText(ctx, '⚠️ 怪逼近！', wbX + wbW - 59, wbY + wbH + 15, 'bold 13px sans-serif', '#FEF08A', null, 0);
    }
    if (headImg) ctx.drawImage(headImg, hx - 14, hy - 14, 28, 28);
    else Art.drawStrokedText(ctx, '🐭', hx, hy, 'bold 18px sans-serif', '#FFFFFF', null, 0);
    Art.drawStrokedText(ctx, (eng.mode === 'endless' ? '第' + (eng.waveIndex + 1) + '波' : ('波 ' + (eng.waveIndex + 1) + '/' + track.totalWaves)), wbX + 54, wbY + wbH * 0.5, 'bold 15px sans-serif', '#FFFBEB', '#2A1205', 3.5);

    var btnY = hasCap ? (insets.capsuleBottom + 6) : 20;
    var speedUnlocked = state.save && state.save.speed2xUnlocked;
    Art.drawCandyButton(ctx, 476, btnY, 118, 52, {
      label: speedUnlocked ? (state.speed + 'x 倍速') : '🔒 2x',
      font: 'bold 21px sans-serif',
      topColor: state.speed === 2 ? '#FB923C' : (speedUnlocked ? '#7DD3FC' : '#E5E7EB'),
      botColor: state.speed === 2 ? '#EA580C' : (speedUnlocked ? '#0284C7' : '#9CA3AF'),
      bevelColor: '#475569',
      textColor: state.speed === 2 || speedUnlocked ? '#FFFFFF' : '#4A2C1D',
      radius: 16,
      pressed: this.isPressed('btn_speed')
    });
    this.addHit('btn_speed', 476, btnY, 118, 52);

    Art.drawCandyButton(ctx, 608, btnY, 118, 52, {
      label: '⏸ 暂停',
      font: 'bold 21px sans-serif',
      topColor: '#FFFFFF', botColor: '#CBD5E1', bevelColor: '#64748B',
      textColor: '#4A2C1D',
      radius: 16,
      pressed: this.isPressed('btn_pause')
    });
    this.addHit('btn_pause', 608, btnY, 118, 52);

    var boss = eng.getBossEnemy();
    if (boss) {
      var bossBarY = hudH + 3;
      Art.drawProgressBar25D(ctx, {
        x: 34, y: bossBarY, w: 510, h: 30,
        ratio: Math.max(0, boss.hp / Math.max(1, boss.maxHp)),
        lagRatio: Math.max(0, (boss.lagHp !== undefined ? boss.lagHp : boss.hp) / Math.max(1, boss.maxHp)),
        shieldRatio: boss.maxShield > 0 ? Math.max(0, boss.shield / boss.maxShield) : 0,
        theme: 'boss', time: this.time, alertMarker: 0.5, badgeIcon: '👑',
        label: boss.name + '  ' + Math.max(0, Math.ceil(boss.hp)) + '/' + boss.maxHp,
        font: 'bold 16px sans-serif'
      });
    }

    var hasTopBanner = Boolean(eng.banners && eng.banners.length > 0);
    var isTutorialActive = Boolean(eng.tutorial && eng.tutorial.active && !eng.tutorial.done);
    var nearHint = eng.getNearSynergyHint ? eng.getNearSynergyHint() : null;
    if (eng.activeSynergies.length > 0) {
      if (!hasTopBanner || boss) {
        var synKey = eng.activeSynergies.map(function (sy) { return sy.id || sy.name; }).join(',');
        if (this._synCacheKey !== synKey) {
          this._synCacheKey = synKey;
          var firstSyn = eng.activeSynergies[0];
          this._synCacheText = '✨' + firstSyn.name + '·' + firstSyn.desc + (eng.activeSynergies.length > 1 ? (' (+' + (eng.activeSynergies.length - 1) + ')') : '') + ' [?]';
        }
        var synText = this._synCacheText;
        var synY = boss ? 968 : (hudH + 8);
        var synW = boss ? 460 : 560;
        Art.fillRoundRect(ctx, 20, synY, synW, 28, 12, 'rgba(74, 44, 29, 0.92)', '#FACC15', 2.2);
        Art.drawStrokedText(ctx, synText, 20 + synW * 0.5, synY + 14, 'bold 14px sans-serif', '#FEF08A', null, 0);
        this.addHit('btn_battle_synergy_guide', 20, synY, synW, 28);
      }
    } else if (nearHint && !boss && !hasTopBanner) {
      var nhY = hudH + 8;
      Art.fillRoundRect(ctx, 20, nhY, 340, 26, 12, 'rgba(42, 22, 10, 0.84)', '#FDE047', 2);
      Art.drawStrokedText(ctx, '💡 ' + nearHint.text + ' [攻略]', 190, nhY + 13, 'bold 14px sans-serif', '#FEF08A', null, 0);
      this.addHit('btn_battle_synergy_guide', 20, nhY, 340, 26);
    }

    // Dynamic Combo Counter lowered to y=205 (below fridge temp plaque, zero overlap)
    if (eng.combo >= 2 && eng.phase === 'PLAYING') {
      var cScale = 1 + (eng.comboBounce > 0 ? Math.sin((eng.comboBounce / 0.25) * Math.PI) * 0.24 : 0);
      ctx.save();
      ctx.translate(646, Math.max(205, hudH + 30));
      ctx.scale(cScale, cScale);
      Art.fillRoundRect(ctx, -78, -14, 156, 28, 12, 'rgba(153, 27, 27, 0.90)', '#FACC15', 2.5);
      Art.drawStrokedText(ctx, '🔥 ' + eng.combo + ' 连击!', 0, 0, 'bold 17px sans-serif', '#FEF08A', TEXT_STROKE, 3);
      ctx.restore();
    }

    // 1.2s Boss Warning Hazard Banner + Red Border Pulse
    if (eng.bossWarning && eng.bossWarning.active) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, ' + (0.45 + 0.4 * Math.sin(this.time * 18)) + ')';
      ctx.lineWidth = 26;
      ctx.strokeRect(13, 13, W - 26, H - 26);
      var alertFrame = NS.Assets ? NS.Assets.getImage('ui', 'ui_boss_alert_frame') : null;
      if (alertFrame) {
        ctx.drawImage(alertFrame, 14, 400, W - 28, 136);
      } else {
        Art.fillRoundRect(ctx, 20, 410, W - 40, 118, 22, '#18181B', '#EF4444', 6);
        Art.fillRoundRect(ctx, 28, 418, W - 56, 16, 4, '#FACC15', null, 0);
        Art.fillRoundRect(ctx, 28, 504, W - 56, 16, 4, '#FACC15', null, 0);
      }
      Art.drawStrokedText(ctx, '⚠️ 警告：' + eng.bossWarning.bossName + '来袭！', 375, 469, 'bold 34px sans-serif', '#FEF08A', '#991B1B', 5);
      ctx.restore();
    }

    var seenCat = {}, catList = [];
    for (var pk = 0; pk < eng.pickedCards.length; pk++) {
      var cat = eng.pickedCards[pk].category;
      if (!seenCat[cat]) { seenCat[cat] = 1; catList.push(cat); } else seenCat[cat] += 1;
    }
    for (var cIdx = 0; cIdx < catList.length; cIdx++) {
      var cMeta = Config.CATEGORY_META[catList[cIdx]];
      var ix = 668 - cIdx * 62;
      var iy = 968;
      Art.fillRoundRect(ctx, ix, iy, 56, 32, 10, cMeta.color, OUTLINE, 2.5);
      Art.drawStrokedText(ctx, cMeta.icon + seenCat[catList[cIdx]], ix + 28, iy + 16, 'bold 17px sans-serif', '#FFFFFF', TEXT_STROKE, 2.5);
    }

    if (!eng.trialUsed && eng.phase === 'PLAYING' && eng.getUnlockedEmptyCells().length > 0 && NS.Ad.canWatch('AD_05')) {
      var tx = 14, ty = 1020, tw = 78, th = 78;
      var tPressed = this.isPressed('btn_trial_durian');
      Art.drawCandyButton(ctx, tx, ty, tw, th, {
        topColor: '#A3E635', botColor: '#65A30D', bevelColor: '#365314', radius: 18,
        pressed: tPressed
      });
      var dy = tPressed ? 4 : 0;
      Art.drawFoodUnit(ctx, 'food_12', tx + 39, ty + 32 + dy, 0.56, 3, this.time, false, false);
      Art.fillRoundRect(ctx, tx + 10, ty + 54 + dy, tw - 20, 19, 7, '#365314', null, 0);
      Art.drawStrokedText(ctx, '试用', tx + 39, ty + 64 + dy, 'bold 14px sans-serif', '#FEF08A', null, 0);
      ctx.fillStyle = '#FACC15'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tx + 66, ty + 12 + dy, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawStrokedText(ctx, '▶', tx + 67, ty + 12 + dy, 'bold 10px sans-serif', '#4A2C1D', null, 0);
      this.addHit('btn_trial_durian', tx, ty, tw, th);
    }

    var bannerLimit = isTutorialActive ? Math.min(1, eng.banners.length) : eng.banners.length;
    for (var b = 0; b < bannerLimit; b++) {
      var bn = eng.banners[b];
      var by = 156 + b * 48;
      ctx.save();
      ctx.globalAlpha = Math.min(1, bn.timer * 2.5);
      Art.fillRoundRect(ctx, 75, by, 600, 42, 16, 'rgba(42, 22, 10, 0.92)', bn.color, 3);
      Art.drawStrokedText(ctx, bn.text, 375, by + 21, 'bold 21px sans-serif', '#FEF08A', TEXT_STROKE, 3.5);
      ctx.restore();
    }

    // Bottom 3 3D Candy Buttons (extend dock to full overscan bottom + lift above home indicator)
    var bottomLift = Math.min(28, Math.round((insets.bottom || 0) * 0.6));
    var dockH = Math.max(210, vp.viewBottom - 1124);
    var dockBtnY = 1138 - bottomLift;
    var dockBtnH = 144 - Math.min(12, Math.round(bottomLift * 0.4));
    Art.fillRoundRect(ctx, 0, 1124, W, dockH, 0, '#4A2C1D', null, 0);
    var sumCost = eng.getSummonCost(), canSum = eng.canSummon();
    var hasEmptySlot = eng.getUnlockedEmptyCells().length > 0;
    var diffCoins = Math.max(0, sumCost - eng.gold);
    var sumSubLabel;
    if (!hasEmptySlot) sumSubLabel = '阵地已满';
    else if (eng.phase !== 'PLAYING' || diffCoins === 0) sumSubLabel = (eng.summonCount === 0 ? ('🪙 ' + sumCost + ' 首召优惠') : ('🪙 ' + sumCost + ' 金币'));
    else sumSubLabel = '差 ' + diffCoins + ' 币';
    Art.drawCandyButton(ctx, 26 + this.getBtnOffsetX('btn_summon'), dockBtnY, 224, dockBtnH, {
      label: '召唤美食', subLabel: sumSubLabel,
      topColor: canSum ? '#4ADE80' : '#9CA3AF', botColor: canSum ? '#16A34A' : '#6B7280', bevelColor: canSum ? '#14532D' : '#374151',
      pressed: this.isPressed('btn_summon')
    });
    this.addHit('btn_summon', 26, dockBtnY, 224, dockBtnH);

    var pairs = eng.getMergeablePairs();
    Art.drawCandyButton(ctx, 264, dockBtnY, 222, dockBtnH, {
      label: '一键合成', subLabel: pairs.length > 0 ? ('可合成 ' + pairs.length + ' 对!') : '暂无可合成',
      topColor: pairs.length > 0 ? '#FBBF24' : '#9CA3AF', botColor: pairs.length > 0 ? '#D97706' : '#6B7280', bevelColor: pairs.length > 0 ? '#78350F' : '#374151',
      pressed: this.isPressed('btn_merge_all')
    });
    this.addHit('btn_merge_all', 264, dockBtnY, 222, dockBtnH);

    var cdReady = eng.spatulaCd <= 0;
    Art.drawCandyButton(ctx, 500, dockBtnY, 224, dockBtnH, {
      label: '大厨锅铲', subLabel: cdReady ? '全屏拍退眩晕' : ('冷却 ' + Math.ceil(eng.spatulaCd) + 's'),
      topColor: cdReady ? '#F87171' : '#9CA3AF', botColor: cdReady ? '#DC2626' : '#6B7280', bevelColor: cdReady ? '#7F1D1D' : '#374151',
      pressed: this.isPressed('btn_spatula')
    });
    this.addHit('btn_spatula', 500, dockBtnY, 224, dockBtnH);

    if (eng.tutorial && eng.tutorial.active && !eng.tutorial.done && eng.phase === 'PLAYING') {
      var bob = Math.sin(this.time * 6) * 4;
      if (eng.tutorial.step === 'wait_summon' && eng.gold >= sumCost) {
        Art.fillRoundRect(ctx, 20, 1072 + bob, 230, 42, 14, 'rgba(42, 22, 10, 0.94)', '#FACC15', 3);
        Art.drawStrokedText(ctx, '花' + sumCost + '金币召唤伙伴 ↓', 135, 1093 + bob, 'bold 18px sans-serif', '#FEF08A', TEXT_STROKE, 2.5);
      } else if (eng.tutorial.step === 'wait_merge' && pairs.length > 0) {
        Art.fillRoundRect(ctx, 248, 1072 + bob, 254, 42, 14, 'rgba(42, 22, 10, 0.94)', '#FACC15', 3);
        Art.drawStrokedText(ctx, '同款可合成变强 ↓', 375, 1093 + bob, 'bold 19px sans-serif', '#FEF08A', TEXT_STROKE, 2.5);
      }
    } else if (eng.phase === 'PLAYING' && eng.canOfferLv5Boost && eng.canOfferLv5Boost() && NS.Ad.canWatch('AD_09')) {
      Art.drawCandyButton(ctx, 26, 1072, 256, 42, {
        label: '🎬 缺1合Lv5! 免费补位',
        font: 'bold 17px sans-serif',
        topColor: '#FBBF24', botColor: '#EA580C', bevelColor: '#7C2D12', radius: 14
      });
      this.addHit('btn_ad09_lv5boost', 26, 1072, 256, 42);
    }

    if (eng.phase === 'ROGUELIKE') this._renderRoguelikeModal(ctx, eng);
    else if (eng.phase === 'WIN' || eng.phase === 'FAIL') this._renderResultModal(ctx, eng, state);
  };

  // ==================== MODALS ====================
  Renderer.prototype._renderRoguelikeModal = function (ctx, eng) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    ctx.fillStyle = 'rgba(20, 10, 5, 0.74)'; ctx.fillRect(0, 0, W, H);
    Art.drawStrokedText(ctx, '夜宵流派 · 三选一', 375, 206, 'bold 44px sans-serif', '#FACC15', TEXT_STROKE, 7);
    Art.drawStrokedText(ctx, '点击选择一项强化（数值立刻生效）', 375, 258, 'bold 22px sans-serif', '#FFFBEB', TEXT_STROKE, 4);

    if (NS.Ad.canWatch('AD_03')) {
      Art.drawGuochaoButton(ctx, 516, 168, 206, 52, { theme: 'azure', label: '🎬  刷新 (' + (2 - eng.roguelikeRefreshes) + ')', font: 'bold 19px sans-serif', pressed: this.isPressed('btn_rg_refresh'), btnKey: 'btn_rg_refresh' });
      this.addHit('btn_rg_refresh', 516, 168, 206, 52);
    }

    var cards = eng.roguelikeChoices || [];
    var cardFrameMap = { common: 'ui_card_common_wood', rare: 'ui_card_common_wood', epic: 'ui_card_epic_wood', legendary: 'ui_card_legend_wood' };
    var breathe = 1 + Math.sin(this.time * 2.6) * 0.010;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var x = 33 + i * 234, y = 320, cardW = 216, cardH = 430;
      var rar = Config.RARITY_STYLES[card.rarity] || Config.RARITY_STYLES.common;
      var cat = Config.CATEGORY_META[card.category] || Config.CATEGORY_META.general;
      var frameImg = NS.Assets ? NS.Assets.getImage('ui', cardFrameMap[card.rarity] || 'ui_card_common_wood') : null;

      ctx.save();
      ctx.translate(x + cardW * 0.5, y + cardH * 0.5);
      ctx.scale(breathe, breathe);
      ctx.translate(-(x + cardW * 0.5), -(y + cardH * 0.5));
      if (frameImg) {
        Art.drawNineSlice(ctx, frameImg, x, y, cardW, cardH, 28);
      } else {
        Art.fillRoundRect(ctx, x, y, cardW, cardH, 24, '#FFFDF7', rar.border, 6);
      }
      Art.fillRoundRect(ctx, x + 22, y + 26, cardW - 44, 34, 12, rar.color, rar.border, 2.5);
      Art.drawStrokedText(ctx, rar.label + ' · ' + cat.label, x + cardW * 0.5, y + 43, 'bold 16px sans-serif', rar.text, null, 0);
      var catIconImg = (cat.iconKey && NS.Assets) ? NS.Assets.getImage('ui', cat.iconKey) : null;
      if (catIconImg) Art.drawImageContain(ctx, catIconImg, x + cardW * 0.5, y + 114, 72, 72);
      else Art.drawStrokedText(ctx, cat.icon, x + cardW * 0.5, y + 114, 'bold 46px sans-serif', '#FFFFFF', null, 0);
      Art.drawStrokedText(ctx, card.name, x + cardW * 0.5, y + 184, 'bold 23px sans-serif', '#4A2C1D', null, 0);
      Art.drawWrappedText(ctx, card.desc, x + cardW * 0.5, y + 258, cardW - 66, 26, 'bold 17px sans-serif', '#374151');
      if (eng.tutorial && eng.tutorial.active && eng.tutorial.step === 'wait_roguelike' && i === 0) {
        Art.fillRoundRect(ctx, x + 33, y - 22, 150, 36, 12, '#EF4444', '#FFFBEB', 3);
        Art.drawStrokedText(ctx, '新手推荐', x + cardW * 0.5, y - 4, 'bold 19px sans-serif', '#FFFFFF', TEXT_STROKE, 3);
      }
      Art.drawGuochaoButton(ctx, x + 28, y + 356, cardW - 56, 48, { theme: 'jade', label: '选择', font: 'bold 21px sans-serif' });
      ctx.restore();
      this.addHit('btn_rg_pick', x, y, cardW, cardH, i);
    }

    if (eng.hasLegendaryChoice() && !eng.roguelikeTakeAllUsed && NS.Ad.canWatch('AD_04')) {
      Art.drawGuochaoButton(ctx, 145, 800, 460, 82, { theme: 'gold', label: '🎬  传说福利：全员都要', font: 'bold 24px sans-serif', pressed: this.isPressed('btn_rg_takeall') });
      this.addHit('btn_rg_takeall', 145, 800, 460, 82);
    }
  };

  Renderer.prototype._renderResultModal = function (ctx, eng, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var sum = eng.getSummary();
    var seq = (state && state.resultSeq) ? state.resultSeq : null;
    var t = this.time;

    // Stage 1: Battlefield Fireworks + Grand Logo Reveal (0.00s ~ 0.85s)
    if (sum.win && seq && seq.stage === 'fireworks') {
      if (seq.fireworks && seq.fireworks.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var fwi = 0; fwi < seq.fireworks.length; fwi++) {
          var fw = seq.fireworks[fwi];
          ctx.globalAlpha = Math.max(0, fw.timer / fw.maxTimer);
          ctx.fillStyle = fw.color;
          ctx.beginPath(); ctx.arc(fw.x, fw.y, fw.size, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      if (seq.isGrand) {
        ctx.save();
        var gg = ctx.createRadialGradient(375, 290, 20, 375, 290, 270);
        gg.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
        gg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(375, 290, 270, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (Art.drawLogoTitle) Art.drawLogoTitle(ctx, 375, 290, 520, 160, t);
        Art.fillRoundRect(ctx, 215, 372, 320, 42, 16, 'rgba(42, 22, 10, 0.90)', '#FACC15', 3);
        Art.drawStrokedText(ctx, sum.levelId === 1 ? '✨ 首通荣耀！夜宵守住啦！' : '👑 首领击破！厨房大捷！', 375, 393, 'bold 21px sans-serif', '#FEF08A', TEXT_STROKE, 3);
      } else {
        Art.drawStrokedText(ctx, '🎉 守夜胜利！', 375, 286, 'bold 44px sans-serif', '#FACC15', TEXT_STROKE, 7);
      }
      if (seq.elapsed >= 0.6) {
        Art.drawStrokedText(ctx, '轻触任意位置跳过演出 ▶', 375, 1180, 'bold 18px sans-serif', '#FEF08A', TEXT_STROKE, 3);
      }
      return;
    }

    this.addHit('modal_backdrop', 0, 0, W, H);
    var isDoubled = Boolean((state && state.doubleClaimed) || (NS.Storage && NS.Storage.isRunDoubled && NS.Storage.isRunDoubled(eng.runId)));
    var mult = isDoubled ? ((state && state.doubleMult) || 2) : 1;
    var dispCoins = sum.rewardCoins * mult;
    var dispIng = sum.rewardIngredients * mult;
    var isInteractive = !seq || seq.stage === 'ready';

    ctx.fillStyle = 'rgba(16, 8, 4, 0.88)'; ctx.fillRect(0, 0, W, H);

    if (seq && seq.confetti && seq.confetti.length > 0) {
      for (var cfi = 0; cfi < seq.confetti.length; cfi++) {
        var cf = seq.confetti[cfi];
        ctx.save();
        ctx.globalAlpha = Math.min(1, cf.timer / 0.5);
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
        ctx.restore();
      }
    }

    // Top-right Wallet Capsule during Stage 3+
    if (sum.win && (!seq || seq.walletVisible)) {
      var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0 };
      var walletY = insets.capsuleBottom > 0 ? Math.max(34, insets.capsuleBottom + 8) : 34;
      var wPop = seq ? (seq.walletPop || 0) : 0;
      var wScale = wPop > 0 ? (1 + 0.20 * Math.sin(Math.min(1, wPop / 0.22) * Math.PI)) : 1;
      Art.fillRoundRect(ctx, 490, walletY, 230, 52, 20, 'rgba(45, 22, 11, 0.94)', '#FBBF24', 3);
      var icCoin = NS.Assets ? NS.Assets.getImage('ui', 'icon_top_coin') : null;
      ctx.save();
      ctx.translate(518, walletY + 26);
      ctx.scale(wScale, wScale);
      if (icCoin) ctx.drawImage(icCoin, -17, -17, 34, 34);
      else Art.drawStrokedText(ctx, '🪙', 0, 0, 'bold 22px sans-serif', '#FACC15', null, 0);
      ctx.restore();
      var wVal = seq ? seq.walletCoins : ((state && state.save && state.save.totalCoins) || 0);
      ctx.save();
      ctx.translate(546, walletY + 26);
      if (wPop > 0) ctx.scale(1.08, 1.08);
      Art.drawStrokedText(ctx, String(wVal), 0, 0, 'bold 22px sans-serif', wPop > 0 ? '#FACC15' : '#FFFBEB', null, 0, 'left');
      ctx.restore();
    }

    this._drawScrollPanel(ctx, 48, 126, 654, 1064, '#FFFBEB');

    var chefResKey = sum.win ? (sum.stars >= 3 ? 'chef_girl_cheer' : 'chef_girl_happy') : 'chef_girl_shock';
    var chefResImg = NS.Assets ? (NS.Assets.getImage('ui', chefResKey) || NS.Assets.getImage('ui', 'chef_girl')) : null;
    var cheerHop = sum.win ? (-Math.abs(Math.sin(t * 6.5)) * 10) : 0;
    if (chefResImg) {
      Art.drawImageContain(ctx, chefResImg, 128, 236 + cheerHop, 106, 166);
    }

    var stampImg = NS.Assets ? NS.Assets.getImage('ui', sum.win ? 'ui_stamp_victory' : 'ui_stamp_defeat') : null;
    var stampElapsed = seq ? Math.max(0, seq.elapsed - 0.85) : (((state && state.resultStampTimer) !== undefined ? state.resultStampTimer : 0.36));
    var stampT = Math.min(1, stampElapsed / 0.32);
    var stampScale = stampT < 1 ? (1.6 - 0.6 * (1 - Math.pow(1 - stampT, 2))) : 1.0;

    if (sum.win) {
      if (stampImg) {
        ctx.save();
        ctx.translate(375, 206);
        ctx.scale(stampScale, stampScale);
        ctx.drawImage(stampImg, -148, -54, 296, 108);
        Art.drawStrokedText(ctx, '守夜成功！', 0, 2, 'bold 42px sans-serif', '#FFFBEB', '#5C2208', 7);
        ctx.restore();
      } else {
        Art.drawStrokedText(ctx, '守夜成功！', 375, 206, 'bold 46px sans-serif', '#22C55E', TEXT_STROKE, 7);
      }

      // MVP Food Hero jumping cheer on right side
      var mvpHop = -Math.abs(Math.sin(t * 6.5 + 1.2)) * 12;
      Art.drawFoodUnit(ctx, sum.mvpFoodId || 'food_01', 618, 252 + mvpHop, 1.15, sum.mvpFoodLevel || 1, t, { expr: 'victory' }, false);
      Art.fillRoundRect(ctx, 574, 286, 88, 24, 10, '#78350F', '#FACC15', 2);
      Art.drawStrokedText(ctx, '👑 MVP', 618, 298, 'bold 13px sans-serif', '#FEF08A', null, 0);

      // 3 Stars popping sequentially every 180ms
      var starsShown = seq ? seq.starsShown : sum.stars;
      for (var s = 0; s < 3; s++) {
        var sx = 307 + s * 68;
        var sy = 286;
        var isLit = s < starsShown;
        var spTimer = (seq && seq.starPopTimers && seq.starPopTimers[s]) || 0;
        var starSc = isLit && spTimer > 0 ? (1 + 0.45 * Math.sin((spTimer / 0.28) * Math.PI)) : 1;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(starSc, starSc);
        Art.drawStrokedText(ctx, isLit ? '★' : '☆', 0, 0, 'bold 52px sans-serif', isLit ? '#FACC15' : '#CBD5E1', TEXT_STROKE, 5.5);
        ctx.restore();
      }
    } else {
      if (stampImg) {
        ctx.save();
        ctx.translate(375, 206);
        ctx.scale(stampScale, stampScale);
        ctx.drawImage(stampImg, -148, -54, 296, 108);
        Art.drawStrokedText(ctx, '差一点守住！', 0, 2, 'bold 38px sans-serif', '#FFFBEB', '#7F1D1D', 7);
        ctx.restore();
      } else {
        Art.drawStrokedText(ctx, eng.mode === 'endless' ? ('无尽守夜 第' + sum.waveReached + '波') : '夜宵被偷光啦！', 375, 206, 'bold 38px sans-serif', '#EF4444', TEXT_STROKE, 7);
      }
      var bossHint = (eng.lastBossHpPct > 0 && eng.lastBossHpPct < 100)
        ? ('Boss 仅剩 ' + eng.lastBossHpPct + '% 血！请大厨救场直接翻盘')
        : '汉堡队长：下次一定守住！';
      Art.drawStrokedText(ctx, bossHint, 375, 286, 'bold 20px sans-serif', '#B91C1C', null, 0);
      if (Art.drawGreedyCatMascot) {
        Art.drawGreedyCatMascot(ctx, 616, 246, 0.78, t);
        if (Art.drawSpeechBubble) {
          Art.drawSpeechBubble(ctx, 560, 174, (seq && seq.failCatLine) || '夜宵真香，下次再战！', 1, { maxWidth: 200 });
        }
      }
    }

    // Loot Box (strictly inside SCROLL_INNER x=156, w=438)
    Art.fillRoundRect(ctx, SCROLL_INNER.x, 328, SCROLL_INNER.w, 120, 18, '#FEF3C7', OUTLINE, 3.5);
    Art.drawStrokedText(ctx, '击退: ' + sum.kills + '  |  合成: ' + sum.mergeCount, 282, 356, 'bold 18px sans-serif', '#4A2C1D', null, 0);
    var coinAnimScale = (state && state.doubleAnim > 0) ? (1 + Math.sin((state.doubleAnim / 0.85) * Math.PI) * 0.18) : 1;
    ctx.save();
    ctx.translate(282, 388);
    ctx.scale(coinAnimScale, coinAnimScale);
    Art.drawStrokedText(ctx, isDoubled ? ('已触发 ×' + mult + ' 奖励！') : '战利品奖励', 0, 0, 'bold 16px sans-serif', isDoubled ? '#16A34A' : '#B45309', null, 0);
    ctx.restore();
    Art.drawWrappedText(ctx, sum.message, 282, 422, 224, 19, 'bold 14px sans-serif', '#78350F');
    Art.drawRewardSlot(ctx, 412, 338, 84, 100, { iconGroup: 'ui', iconKey: dispCoins >= 200 ? 'icon_reward_coins_l' : 'icon_reward_coins_s', valueLabel: '+' + dispCoins });
    Art.drawRewardSlot(ctx, 502, 338, 84, 100, { iconGroup: 'ui', iconKey: 'icon_reward_ingredients', valueLabel: '+' + dispIng });

    // Zeigarnik Near-Full Progress Bar (Stage 4+, SCROLL_INNER x=156, w=438)
    var zGoal = (sum.win && NS.Storage && NS.Storage.getNextZeigarnikGoal) ? NS.Storage.getNextZeigarnikGoal(state && state.save) : null;
    if (zGoal) {
      Art.fillRoundRect(ctx, SCROLL_INNER.x, 456, SCROLL_INNER.w, 76, 16, zGoal.isHot ? '#FEF9C3' : '#FFF8EB', zGoal.isHot ? '#F97316' : '#D97706', zGoal.isHot ? 3.5 : 2.5);
      Art.drawStrokedText(ctx, '🎯 下一目标：' + zGoal.label, 170, 478, 'bold 14.5px sans-serif', zGoal.isHot ? '#C2410C' : '#92400E', null, 0, 'left');
      Art.drawProgressBar25D(ctx, { x: 170, y: 498, w: 410, h: 22, ratio: zGoal.ratio, theme: zGoal.theme || 'star', time: t, label: zGoal.cur + ' / ' + zGoal.target, font: 'bold 13px sans-serif', labelColor: '#FFFBEB', labelStroke: '#2A1205', labelStrokeW: 3.8 });
      if (zGoal.isHot) {
        var tipX = 170 + Math.round(410 * Math.min(1, zGoal.ratio));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 7);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.arc(tipX, 509, 11, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Compact 4-food DPS breakdown bar chart (SCROLL_INNER x=156, w=438, right-aligned numbers at x=580)
    var dpsRows = sum.dpsBreakdown || [];
    var dpsTopY = zGoal ? 540 : 464;
    Art.fillRoundRect(ctx, SCROLL_INNER.x, dpsTopY, SCROLL_INNER.w, 114, 16, 'rgba(74, 44, 29, 0.08)', '#D97706', 2.5);
    Art.drawStrokedText(ctx, '🔥 本局美食输出占比', 170, dpsTopY + 18, 'bold 15.5px sans-serif', '#92400E', null, 0, 'left');
    var barColors = ['#F59E0B', '#38BDF8', '#22C55E', '#A855F7'];
    for (var di = 0; di < Math.min(4, dpsRows.length); di++) {
      var dr = dpsRows[di];
      var ry = dpsTopY + 34 + di * 19;
      Art.drawStrokedText(ctx, dr.shortName, 196, ry + 7, 'bold 13.5px sans-serif', '#4A2C1D', null, 0);
      Art.fillRoundRect(ctx, 240, ry, 230, 13, 6, 'rgba(74, 44, 29, 0.16)', null, 0);
      Art.fillRoundRect(ctx, 240, ry, Math.max(12, Math.round(230 * (dr.ratio || 0))), 13, 6, barColors[di % barColors.length], null, 0);
      Art.drawStrokedText(ctx, Art.formatCompactNum(dr.dmg), 580, ry + 7, 'bold 13.5px sans-serif', '#B45309', null, 0, 'right');
    }
    if (dpsRows.length === 0) {
      Art.drawStrokedText(ctx, '暂无输出记录', 375, dpsTopY + 64, 'bold 17px sans-serif', '#78716C', null, 0);
    }

    if (seq && seq.fireworks && seq.fireworks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var fwj = 0; fwj < seq.fireworks.length; fwj++) {
        var fw2 = seq.fireworks[fwj];
        ctx.globalAlpha = Math.max(0, fw2.timer / fw2.maxTimer);
        ctx.fillStyle = fw2.color;
        ctx.beginPath(); ctx.arc(fw2.x, fw2.y, fw2.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Thumb Golden Fan Zone (strictly inside SCROLL_INNER x=163, w=424, >=18px gap between double & next!)
    if (sum.win) {
      if (!seq || seq.stage === 'goal' || seq.stage === 'ready') {
        var doubleState = NS.Ad.getSlotState ? NS.Ad.getSlotState('AD_02', { claimed: isDoubled }) : { canClick: !isDoubled };
        if (!isDoubled && doubleState.canClick) {
          Art.drawGuochaoButton(ctx, 163, 684, 424, 82, {
            theme: 'gold',
            label: '🎬  翻倍领取 (30%暴击3倍!)',
            font: 'bold 23px sans-serif',
            pressed: this.isPressed('btn_res_double'),
            bounceScale: this.getBtnScale('btn_res_double'),
            flashAlpha: this.getBtnFlash('btn_res_double'),
            btnKey: 'btn_res_double'
          });
          if (isInteractive) this.addHit('btn_res_double', 163, 684, 424, 82);
        } else if (isDoubled) {
          Art.drawStrokedText(ctx, '✅ 已领取 ×' + mult + ' 奖励！单手点击下方继续', 375, 724, 'bold 19px sans-serif', '#16A34A', null, 0);
        }

        var hasNext = eng.mode === 'campaign' && eng.levelId < 80;
        var nextId = hasNext ? 'btn_res_next' : 'btn_res_retry';
        var pulseFreq = (zGoal && zGoal.isHot) ? 6.0 : 3.0;
        var nextPulse = this.isPressed(nextId) ? 1.0 : (1 + Math.sin(t * pulseFreq) * 0.016);
        var nextSc = Math.max(nextPulse, this.getBtnScale(nextId));
        Art.drawGuochaoButton(ctx, 163, 784, 424, 100, {
          theme: 'jade',
          label: hasNext ? '下一关 →' : '再来一局',
          font: 'bold 32px sans-serif',
          pressed: this.isPressed(nextId),
          bounceScale: nextSc,
          flashAlpha: this.getBtnFlash(nextId),
          btnKey: nextId
        });
        if (isInteractive) this.addHit(nextId, 163, 784, 424, 100);

        Art.drawGuochaoButton(ctx, 163, 904, 202, 44, {
          theme: 'wood_pill', label: '炫耀战绩', font: 'bold 17px sans-serif', textColor: '#4A2C1D', lightStyle: true,
          pressed: this.isPressed('btn_res_share'), btnKey: 'btn_res_share'
        });
        if (isInteractive) this.addHit('btn_res_share', 163, 904, 202, 44);

        Art.drawGuochaoButton(ctx, 385, 904, 202, 44, {
          theme: 'wood_pill', label: '返回主页', font: 'bold 17px sans-serif', textColor: '#4A2C1D', lightStyle: true,
          pressed: this.isPressed('btn_res_home'), btnKey: 'btn_res_home'
        });
        if (isInteractive) this.addHit('btn_res_home', 385, 904, 202, 44);
      }
    } else {
      var revState = NS.Ad.getSlotState ? NS.Ad.getSlotState('AD_01', { claimed: eng.reviveCount >= 1 }) : { canClick: eng.reviveCount < 1 };
      var canRevive = eng.reviveCount < 1 && revState.canClick;
      if (canRevive) {
        Art.drawGuochaoButton(ctx, 163, 684, 424, 82, { theme: 'jade', label: '🎬  复活继续守 (剩1次)', font: 'bold 23px sans-serif', pressed: this.isPressed('btn_res_revive'), btnKey: 'btn_res_revive' });
        this.addHit('btn_res_revive', 163, 684, 424, 82);
        Art.drawGuochaoButton(ctx, 163, 784, 424, 100, { theme: 'gold', label: '免费重开本关', font: 'bold 28px sans-serif', pressed: this.isPressed('btn_res_retry'), btnKey: 'btn_res_retry' });
        this.addHit('btn_res_retry', 163, 784, 424, 100);
      } else {
        Art.drawGuochaoButton(ctx, 163, 784, 424, 100, { theme: 'gold', label: '免费重开本关', font: 'bold 28px sans-serif', pressed: this.isPressed('btn_res_retry'), btnKey: 'btn_res_retry' });
        this.addHit('btn_res_retry', 163, 784, 424, 100);
      }
      Art.drawGuochaoButton(ctx, 235, 904, 280, 44, { theme: 'wood_pill', label: '返回主页', font: 'bold 18px sans-serif', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_res_home'), btnKey: 'btn_res_home' });
      this.addHit('btn_res_home', 235, 904, 280, 44);
    }
  };

  Renderer.prototype._renderJukeboxModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var curSetting = (state.save && state.save.settings && state.save.settings.bgmTrack) || 'auto';
    var playingTrack = (NS.Audio && NS.Audio.getTargetBgmTrack) ? NS.Audio.getTargetBgmTrack() : 'bgm_home';
    var tracks = Config.BGM_CATALOG || [];

    ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(0, 0, W, H);
    this._drawScrollPanel(ctx, 48, 96, 654, 1146, '#FFFBEB');
    this._drawScrollHeader(ctx, '🎵 深夜留声机 · 12首曲目', 136, 'bold 24px sans-serif');
    Art.fillRoundRect(ctx, 164, 198, 422, 30, 10, 'rgba(74, 44, 29, 0.10)', null, 0);
    Art.drawStrokedText(ctx, '当前播放：' + playingTrack + (curSetting === 'auto' ? ' (自动)' : ' (固定)'), 375, 213, 'bold 15px sans-serif', '#78350F', null, 0);

    var barImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_bgm_bar_frame') : null;
    for (var i = 0; i < tracks.length; i++) {
      var tr = tracks[i];
      var col = i === 0 ? 0 : ((i - 1) % 2);
      var row = i === 0 ? 0 : (1 + Math.floor((i - 1) / 2));
      var bw = i === 0 ? 430 : 208;
      var bx = i === 0 ? 160 : (160 + col * 222);
      var by = i === 0 ? 238 : (318 + (row - 1) * 90);
      var bh = i === 0 ? 70 : 80;
      var isSel = curSetting === tr.id;
      if (barImg) Art.drawNineSlice(ctx, barImg, bx, by, bw, bh, 18);
      else Art.fillRoundRect(ctx, bx, by, bw, bh, 14, isSel ? '#FEF3C7' : '#FFF8EB', isSel ? '#16A34A' : '#92400E', 3.5);
      if (isSel) {
        Art.fillRoundRect(ctx, bx + 4, by + 4, bw - 8, bh - 8, 12, 'rgba(34, 197, 94, 0.18)', '#16A34A', 3);
      }
      Art.drawStrokedText(ctx, (isSel ? '🎵 ' : '') + tr.name, bx + 14, by + (i === 0 ? 23 : 25), i === 0 ? 'bold 17px sans-serif' : 'bold 15px sans-serif', '#FFFBEB', TEXT_STROKE, 3, 'left');
      Art.drawStrokedText(ctx, tr.tag, bx + 14, by + (i === 0 ? 48 : 54), 'bold 12.5px sans-serif', isSel ? '#86EFAC' : '#FEF08A', TEXT_STROKE, 2.5, 'left');
      this.addHit('btn_jukebox_pick', bx, by, bw, bh, tr.id);
    }

    Art.drawGuochaoButton(ctx, 225, 956, 300, 64, { theme: 'wood_pill', label: '关闭', font: 'bold 24px sans-serif', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_jukebox_close') });
    this.addHit('btn_jukebox_close', 225, 956, 300, 64);
  };

  Renderer.prototype._renderDpsBoardModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var tab = state.dpsBoardTab || 'levels';
    var lvHistory = (NS.Storage && NS.Storage.getLevelDpsHistory) ? NS.Storage.getLevelDpsHistory() : [];
    var list = (NS.Storage && NS.Storage.getFoodDpsRanking) ? NS.Storage.getFoodDpsRanking(tab === 'last' ? 'last' : 'total') : [];

    ctx.fillStyle = 'rgba(20, 10, 5, 0.76)'; ctx.fillRect(0, 0, W, H);
    this._drawScrollPanel(ctx, 48, 146, 654, 1040, '#FFFBEB');
    Art.drawStrokedText(ctx, '🔥 美食输出展示榜', 375, 212, 'bold 36px sans-serif', '#EA580C', null, 0);

    var tabs = [
      { k: 'levels', l: '关卡输出' },
      { k: 'total', l: '历史总输出' },
      { k: 'last', l: '上局输出' }
    ];
    for (var ti = 0; ti < tabs.length; ti++) {
      var act = tab === tabs[ti].k;
      var tx = 86 + ti * 196;
      Art.drawGuochaoButton(ctx, tx, 254, 184, 50, {
        theme: act ? 'gold' : 'wood_pill', label: tabs[ti].l,
        font: 'bold 19px sans-serif', textColor: act ? '#FFFBEB' : '#4A2C1D', lightStyle: !act
      });
      this.addHit('btn_dps_tab', tx, 254, 184, 50, tabs[ti].k);
    }

    var rowCols = ['#F59E0B', '#38BDF8', '#22C55E', '#A855F7', '#EC4899', '#F97316', '#6366F1'];
    var tagImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_dps_level_tag') : null;

    if (tab === 'levels') {
      if (lvHistory.length === 0) {
        Art.drawStrokedText(ctx, '暂无通关/战败输出记录，以下为出战美食基础秒伤参考：', 375, 344, 'bold 18px sans-serif', '#78350F', null, 0);
        var unlockedIds = (state.save && state.save.unlockedFoods) || ['food_01', 'food_02', 'food_03', 'food_04'];
        for (var bi = 0; bi < Math.min(5, unlockedIds.length); bi++) {
          var fid = unlockedIds[bi];
          var fCfg = Config.FOODS[fid];
          var baseDps = Math.round((fCfg.baseAtk || 10) * (fCfg.baseAspd || 1));
          var by = 376 + bi * 114;
          Art.fillRoundRect(ctx, 84, by, 582, 98, 18, '#FFF8EB', '#D97706', 2.5);
          var fImg0 = NS.Assets ? NS.Assets.getFoodImage(fid, 1) : null;
          if (fImg0) Art.drawImageContain(ctx, fImg0, 134, by + 49, 64, 64);
          Art.drawStrokedText(ctx, fCfg.name + ' · ' + fCfg.role, 186, by + 34, 'bold 21px sans-serif', '#4A2C1D', null, 0, 'left');
          Art.drawStrokedText(ctx, '1级基础秒伤 ≈ ' + baseDps + ' /秒  |  ' + fCfg.skillDesc, 186, by + 68, 'bold 16px sans-serif', '#78350F', null, 0, 'left');
        }
      } else {
        for (var li = 0; li < Math.min(5, lvHistory.length); li++) {
          var rec = lvHistory[li];
          var ly = 324 + li * 144;
          Art.fillRoundRect(ctx, 80, ly, 590, 130, 18, '#FFF8EB', rec.win ? '#D97706' : '#94A3B8', 3);
          if (tagImg) Art.drawNineSlice(ctx, tagImg, 92, ly + 10, 168, 42, 12);
          else Art.fillRoundRect(ctx, 92, ly + 10, 168, 42, 10, '#92400E', '#FBBF24', 2);
          Art.drawStrokedText(ctx, rec.title + (rec.win ? ' 胜' : ' 败'), 176, ly + 31, 'bold 17px sans-serif', '#FEF08A', TEXT_STROKE, 2.5);
          Art.drawStrokedText(ctx, '总输出 ' + Art.formatCompactNum(rec.totalDmg) + ' · 输出王 ' + rec.mvpName + '(' + Art.formatCompactNum(rec.mvpDmg) + ')', 274, ly + 31, 'bold 17px sans-serif', '#4A2C1D', null, 0, 'left');

          var bds = rec.breakdown || [];
          for (var bi2 = 0; bi2 < Math.min(3, bds.length); bi2++) {
            var bItem = bds[bi2];
            var ry2 = ly + 60 + bi2 * 22;
            Art.drawStrokedText(ctx, bItem.shortName, 128, ry2 + 8, 'bold 14px sans-serif', '#4A2C1D', null, 0);
            Art.fillRoundRect(ctx, 174, ry2, 340, 13, 6, 'rgba(74, 44, 29, 0.14)', null, 0);
            Art.fillRoundRect(ctx, 174, ry2, Math.max(12, Math.round(340 * (bItem.ratio || 0))), 13, 6, rowCols[bi2 % rowCols.length], null, 0);
            Art.drawStrokedText(ctx, Art.formatCompactNum(bItem.dmg) + '伤', 580, ry2 + 8, 'bold 14px sans-serif', '#EA580C', null, 0);
          }
        }
      }
    } else if (list.length === 0) {
      Art.drawStrokedText(ctx, '快去守夜战斗，记录你的输出王美食吧！', 375, 580, 'bold 24px sans-serif', '#78350F', null, 0);
    } else {
      for (var i = 0; i < Math.min(7, list.length); i++) {
        var it = list[i];
        var ry = 330 + i * 102;
        Art.fillRoundRect(ctx, 82, ry, 586, 88, 18, i === 0 ? '#FEF3C7' : '#FFF8EB', i === 0 ? '#F59E0B' : '#D97706', i === 0 ? 4 : 2.5);
        Art.drawStrokedText(ctx, i === 0 ? '👑' : ('#' + (i + 1)), 114, ry + 44, 'bold 24px sans-serif', i === 0 ? '#EA580C' : '#78350F', null, 0);
        var fImg = NS.Assets ? NS.Assets.getFoodImage(it.foodId, it.highestLv) : null;
        if (fImg) Art.drawImageContain(ctx, fImg, 168, ry + 44, 58, 58);
        Art.drawStrokedText(ctx, it.name + ' (最高' + it.highestLv + '星)', 210, ry + 26, 'bold 19px sans-serif', '#4A2C1D', null, 0, 'left');
        Art.fillRoundRect(ctx, 210, ry + 44, 300, 18, 9, 'rgba(74, 44, 29, 0.14)', null, 0);
        Art.fillRoundRect(ctx, 210, ry + 44, Math.max(14, Math.round(300 * it.ratio)), 18, 9, rowCols[i % rowCols.length], null, 0);
        Art.drawStrokedText(ctx, Art.formatCompactNum(it.dmg) + ' 伤', 648, ry + 30, 'bold 20px sans-serif', '#EA580C', null, 0, 'right');
        Art.drawStrokedText(ctx, '击退 ' + it.kills + ' | 最高单局 ' + Art.formatCompactNum(it.bestBattleDmg), 648, ry + 62, 'bold 14px sans-serif', '#78350F', null, 0, 'right');
      }
    }

    Art.drawGuochaoButton(ctx, 235, 1094, 280, 68, { theme: 'wood_pill', label: '关闭', font: 'bold 25px sans-serif', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_dps_close', 235, 1094, 280, 68);
  };

  Renderer.prototype._renderSigninModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var si = state.save.signin;
    var today = new Date().toISOString().slice(0, 10);
    var canClaim = si.lastClaimDate !== today && si.daysClaimed < 7;

    ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(0, 0, W, H);
    this._drawScrollPanel(ctx, 48, 210, 654, 830, '#FFFBEB');
    this._drawScrollHeader(ctx, '🎁 七日守夜签到', 248, 'bold 28px sans-serif');

    var rewards = Config.SIGNIN_REWARDS;
    for (var i = 0; i < rewards.length; i++) {
      var rw = rewards[i];
      var col = i % 3, row = Math.floor(i / 3);
      var x = i === 6 ? 195 : (156 + col * 151);
      var y = 322 + row * 142;
      var w = i === 6 ? 360 : 136;
      var h = i === 6 ? 136 : 130;
      var claimed = i < si.daysClaimed;
      Art.drawRewardSlot(ctx, x, y, w, h, {
        topLabel: '第' + rw.day + '天',
        iconGroup: rw.iconGroup || 'ui',
        iconKey: rw.iconKey || 'icon_reward_coins_s',
        valueLabel: rw.shortVal || rw.label,
        isGold: Boolean(rw.isGold),
        claimed: claimed,
        topOffset: i === 6 ? 24 : 20,
        bottomOffset: i === 6 ? 22 : 18,
        maxIconSize: i === 6 ? 46 : undefined
      });
    }

    Art.drawGuochaoButton(ctx, 164, 768, 198, 68, { theme: canClaim ? 'jade' : 'wood_pill', label: canClaim ? '立即签到' : '今日已签', font: 'bold 22px sans-serif', textColor: canClaim ? '#FFFBEB' : '#6B7280', lightStyle: !canClaim, pressed: this.isPressed('btn_signin_claim') });
    if (canClaim) this.addHit('btn_signin_claim', 164, 768, 198, 68);

    Art.drawGuochaoButton(ctx, 388, 768, 198, 68, { theme: 'wood_pill', label: '关闭', font: 'bold 22px sans-serif', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_signin_close') });
    this.addHit('btn_signin_close', 388, 768, 198, 68);
  };

  Renderer.prototype._renderAchieveModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var achState = state.save.achievements;
    ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(0, 0, W, H);
    this._drawScrollPanel(ctx, 48, 118, 654, 1110, '#FFFBEB');
    this._drawScrollHeader(ctx, '🏆 成就与搞笑称号', 156, 'bold 26px sans-serif');

    var list = Config.ACHIEVEMENTS;
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var y = 228 + i * 124;
      var cur = achState.stats[a.stat] || 0;
      var done = cur >= a.target;
      var claimed = Boolean(achState.claimed[a.id]);
      Art.fillRoundRect(ctx, SCROLL_INNER.x, y, SCROLL_INNER.w, 112, 16, claimed ? '#F3E8FF' : '#FFFFFF', OUTLINE, 3);
      Art.drawRewardSlot(ctx, 164, y + 14, 70, 84, { iconGroup: 'ui', iconKey: 'icon_reward_title_badge', valueLabel: '+' + a.rewardCoins, valFont: 'bold 12px sans-serif', claimed: claimed });
      Art.drawStrokedText(ctx, a.name + ' [' + a.title + ']', 242, y + 28, 'bold 17px sans-serif', '#4A2C1D', null, 0, 'left');
      Art.drawStrokedText(ctx, a.desc, 242, y + 54, 'bold 14px sans-serif', '#64748B', null, 0, 'left');
      Art.drawProgressBar25D(ctx, { x: 242, y: y + 72, w: 218, h: 20, ratio: Math.min(1, cur / Math.max(1, a.target)), theme: done ? 'exp' : 'star', time: this.time, label: Math.min(cur, a.target) + '/' + a.target, font: 'bold 12px sans-serif', labelColor: '#FFFBEB', labelStroke: '#2A1205', labelStrokeW: 3 });
      Art.drawGuochaoButton(ctx, 470, y + 24, 116, 62, {
        theme: claimed ? 'azure' : (done ? 'jade' : 'wood_pill'),
        label: claimed ? '佩戴' : (done ? ('领' + a.rewardCoins) : '未达成'),
        font: 'bold 16px sans-serif',
        textColor: claimed || done ? '#FFFBEB' : '#6B7280',
        lightStyle: !claimed && !done
      });
      if (claimed) this.addHit('btn_ach_equip', 470, y + 24, 116, 62, a.title);
      else if (done) this.addHit('btn_ach_claim', 470, y + 24, 116, 62, a.id);
    }

    var achDots = NS.Storage ? NS.Storage.getRedDots().achieve : false;
    if (achDots) {
      Art.drawGuochaoButton(ctx, 168, 994, 196, 64, { theme: 'jade', label: '一键领取', font: 'bold 22px sans-serif' });
      this.addHit('btn_ach_claim_all', 168, 994, 196, 64);
      Art.drawGuochaoButton(ctx, 386, 994, 196, 64, { theme: 'wood_pill', label: '关闭', font: 'bold 22px sans-serif', textColor: '#4A2C1D', lightStyle: true });
      this.addHit('btn_ach_close', 386, 994, 196, 64);
    } else {
      Art.drawGuochaoButton(ctx, 235, 994, 280, 64, { theme: 'wood_pill', label: '关闭', font: 'bold 23px sans-serif', textColor: '#4A2C1D', lightStyle: true });
      this.addHit('btn_ach_close', 235, 994, 280, 64);
    }
  };

  Renderer.prototype._renderShareCardModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'; ctx.fillRect(0, 0, W, H);
    Art.drawStrokedText(ctx, '专属守夜战报', 375, 110, 'bold 38px sans-serif', '#FACC15', TEXT_STROKE, 6);

    if (state.shareCardCanvas && typeof ctx.drawImage === 'function' && !state.shareCardCanvas.mock) {
      ctx.drawImage(state.shareCardCanvas, 105, 150, 540, 840);
    } else {
      Art.fillRoundRect(ctx, 105, 150, 540, 840, 24, '#FFFBEB', OUTLINE, 5);
    }

    Art.drawCandyButton(ctx, 70, 1030, 195, 76, { label: '保存图片', font: 'bold 23px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D' });
    this.addHit('btn_share_save', 70, 1030, 195, 76);

    Art.drawCandyButton(ctx, 280, 1030, 195, 76, { label: '模拟分享', font: 'bold 23px sans-serif', topColor: '#38BDF8', botColor: '#0284C7', bevelColor: '#0C4A6E' });
    this.addHit('btn_share_mock', 280, 1030, 195, 76);

    Art.drawCandyButton(ctx, 490, 1030, 190, 76, { label: '关闭', font: 'bold 23px sans-serif', topColor: '#FFFFFF', botColor: '#CBD5E1', bevelColor: '#64748B', textColor: '#4A2C1D' });
    this.addHit('btn_share_close', 490, 1030, 190, 76);
  };

  Renderer.prototype._renderOfflineModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var coins = state.offlineCoins || 0;
    ctx.fillStyle = 'rgba(20, 10, 5, 0.72)'; ctx.fillRect(0, 0, W, H);
    this._drawScrollPanel(ctx, 95, 330, 560, 560, '#FFFBEB');
    Art.drawStrokedText(ctx, '深夜厨房离线收益', 375, 400, 'bold 36px sans-serif', '#EA580C', null, 0);
    Art.drawStrokedText(ctx, '美食们趁你不在赚到了：', 375, 452, 'bold 22px sans-serif', '#78350F', null, 0);
    Art.drawRewardSlot(ctx, 290, 480, 170, 152, { iconGroup: 'ui', iconKey: 'icon_reward_coins_l', valueLabel: '×' + coins, isGold: true });

    Art.drawGuochaoButton(ctx, 130, 665, 225, 84, { theme: 'wood_pill', label: '直接领取', font: 'bold 24px sans-serif', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_off_base', 130, 665, 225, 84);
    Art.drawGuochaoButton(ctx, 375, 665, 245, 84, { theme: 'gold', label: '🎬 翻倍领取', font: 'bold 24px sans-serif' });
    this.addHit('btn_off_double', 375, 665, 245, 84);
  };

  Renderer.prototype._renderPauseModal = function (ctx) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    ctx.fillStyle = 'rgba(20, 10, 5, 0.72)'; ctx.fillRect(0, 0, W, H);
    this._drawScrollPanel(ctx, 135, 340, 480, 560, '#FFFBEB');
    Art.drawStrokedText(ctx, '游戏暂停', 375, 410, 'bold 40px sans-serif', '#4A2C1D', null, 0);
    Art.drawCandyButton(ctx, 195, 470, 360, 78, { label: '继续守夜', font: 'bold 28px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D' });
    this.addHit('btn_pause_resume', 195, 470, 360, 78);
    Art.drawCandyButton(ctx, 195, 572, 360, 78, { label: '重新开始', font: 'bold 28px sans-serif', topColor: '#FBBF24', botColor: '#D97706', bevelColor: '#78350F' });
    this.addHit('btn_pause_retry', 195, 572, 360, 78);
    Art.drawCandyButton(ctx, 195, 674, 360, 78, { label: '音效设置', font: 'bold 28px sans-serif', topColor: '#38BDF8', botColor: '#0284C7', bevelColor: '#0C4A6E' });
    this.addHit('btn_pause_settings', 195, 674, 360, 78);
    Art.drawCandyButton(ctx, 195, 776, 360, 78, { label: '返回主页', font: 'bold 28px sans-serif', topColor: '#FFFFFF', botColor: '#CBD5E1', bevelColor: '#64748B', textColor: '#4A2C1D' });
    this.addHit('btn_pause_home', 195, 776, 360, 78);
  };

  Renderer.prototype._renderSettingsModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var st = state.save.settings;
    ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(0, 0, W, H);
    this._drawScrollPanel(ctx, 48, 200, 654, 880, '#FFFBEB');
    this._drawScrollHeader(ctx, '⚙️ 厨房设置', 240, 'bold 28px sans-serif');
    var items = [
      { id: 'btn_set_music', label: '背景音乐: ' + (st.music ? '开启' : '关闭'), y: 320, active: st.music },
      { id: 'btn_set_sfx', label: '战斗音效: ' + (st.sfx ? '开启' : '关闭'), y: 400, active: st.sfx },
      { id: 'btn_set_vib', label: '震动反馈: ' + (st.vibration ? '开启' : '关闭'), y: 480, active: st.vibration },
      { id: 'btn_set_qual', label: '画面品质: ' + (st.quality === 'high' ? '高' : (st.quality === 'medium' ? '中' : '低')), y: 560, active: true }
    ];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      Art.drawCandyButton(ctx, 166, it.y, 418, 66, { label: it.label, font: 'bold 23px sans-serif', topColor: it.active ? '#4ADE80' : '#9CA3AF', botColor: it.active ? '#16A34A' : '#6B7280', bevelColor: '#374151', pressed: this.isPressed(it.id) });
      this.addHit(it.id, 166, it.y, 418, 66);
    }

    Art.drawCandyButton(ctx, 166, 652, 200, 58, { label: '用户协议', font: 'bold 21px sans-serif', topColor: '#7DD3FC', botColor: '#0284C7', bevelColor: '#0C4A6E', radius: 16 });
    this.addHit('btn_set_terms', 166, 652, 200, 58);
    Art.drawCandyButton(ctx, 384, 652, 200, 58, { label: '隐私政策', font: 'bold 21px sans-serif', topColor: '#7DD3FC', botColor: '#0284C7', bevelColor: '#0C4A6E', radius: 16 });
    this.addHit('btn_set_privacy', 384, 652, 200, 58);

    Art.drawCandyButton(ctx, 215, 742, 320, 68, { label: '完成', font: 'bold 26px sans-serif', topColor: '#FBBF24', botColor: '#D97706', bevelColor: '#78350F' });
    this.addHit('btn_set_close', 215, 742, 320, 68);
  };

  Renderer.prototype._renderLegalModal = function (ctx, legalType) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var isPrivacy = legalType === 'privacy';
    ctx.fillStyle = 'rgba(16, 8, 4, 0.88)'; ctx.fillRect(0, 0, W, H);
    this._drawScrollPanel(ctx, 48, 170, 654, 940, '#FFFBEB');
    this._drawScrollHeader(ctx, isPrivacy ? '🔒 隐私保护政策' : '📜 用户服务协议', 210, 'bold 26px sans-serif');

    var lines = isPrivacy ? [
      '1. 本游戏《别动我的夜宵》为绿色休闲单机小游戏。',
      '2. 游戏仅在本地或平台沙盒缓存中保存关卡进度、星级与设置，不收集、不上传任何敏感个人隐私信息。',
      '3. 游戏内激励视频广告由官方平台组件提供，全部由玩家自愿触发观看，不会强制弹窗打扰。',
      '4. 如需清除本地存档数据，可在设置或平台管理中清理缓存。'
    ] : [
      '1. 欢迎游玩《别动我的夜宵》！本游戏全部角色、美术与文案均为原创设计，免费提供游玩。',
      '2. 游戏内所有奖励均可通过正常闯关、签到、图鉴与自愿观看激励视频获取，无任何虚拟付费入口。',
      '3. 请合理安排游戏时间，注意用眼卫生，享受健康快乐的碎片休闲时光。',
      '4. 感谢您的支持，祝您守夜愉快！'
    ];

    Art.fillRoundRect(ctx, SCROLL_INNER.x, 284, SCROLL_INNER.w, 546, 18, '#FFFFFF', '#D97706', 3);
    for (var i = 0; i < lines.length; i++) {
      Art.drawWrappedText(ctx, lines[i], 375, 356 + i * 124, 398, 26, 'bold 17px sans-serif', '#4A2C1D');
    }

    Art.drawCandyButton(ctx, 215, 854, 320, 68, { label: '我已知晓', font: 'bold 24px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D' });
    this.addHit('btn_legal_close', 215, 854, 320, 68);
  };

  Renderer.prototype._renderMockAdModal = function (ctx, mockAd) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 75, 340, 600, 560, 28, '#1E293B', '#FACC15', 5);
    Art.drawStrokedText(ctx, '📺 激励视频试玩模拟', 375, 444, 'bold 34px sans-serif', '#FACC15', TEXT_STROKE, 5);
    Art.drawStrokedText(ctx, mockAd.title, 375, 506, 'bold 30px sans-serif', '#FFFFFF', null, 0);
    Art.drawWrappedText(ctx, '奖励内容：' + mockAd.desc, 375, 582, 500, 34, 'bold 24px sans-serif', '#A7F3D0');
    var sec = Math.max(0, mockAd.remaining).toFixed(1);
    var pct = 1 - Math.max(0, mockAd.remaining / mockAd.duration);
    Art.fillRoundRect(ctx, 135, 662, 480, 38, 16, '#0F172A', '#38BDF8', 3);
    Art.fillRoundRect(ctx, 141, 668, 468 * pct, 26, 12, '#38BDF8', null, 0);
    Art.drawStrokedText(ctx, '倒计时 ' + sec + ' 秒后自动发放奖励', 375, 738, 'bold 24px sans-serif', '#FEF08A', null, 0);
    Art.drawCandyButton(ctx, 508, 354, 146, 44, { label: '跳过关闭', font: 'bold 19px sans-serif', topColor: '#64748B', botColor: '#475569', bevelColor: '#1E293B', radius: 14 });
    this.addHit('btn_mock_ad_cancel', 508, 354, 146, 44);
  };

  Renderer.prototype._renderWardrobeModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var wSt = state.wardrobe || { kind: 'food', id: 'food_01', skinId: 'default', previewAnim: 0 };
    var isEnemy = wSt.kind === 'enemy';
    var themes = isEnemy ? (Config.ENEMY_SKIN_THEMES || []) : (Config.FOOD_SKIN_THEMES || []);
    var info = isEnemy ? (Config.ENEMIES[wSt.id] || {}) : (Config.FOODS[wSt.id] || {});
    var selSkin = wSt.skinId || 'default';
    var theme = (isEnemy ? Config.ENEMY_SKIN_THEME_MAP : Config.FOOD_SKIN_THEME_MAP)[selSkin] || themes[0];
    var save = state.save;

    this.addHit('modal_backdrop', 0, 0, W, H);
    ctx.fillStyle = 'rgba(12, 6, 2, 0.86)'; ctx.fillRect(0, 0, W, H);

    var scrollBg = NS.Assets ? NS.Assets.getImage('ui', 'ui_panel_scroll') : null;
    if (scrollBg && Art.drawNineSlice) Art.drawNineSlice(ctx, scrollBg, 32, 92, 686, 1114, 44);
    else Art.fillRoundRect(ctx, 32, 92, 686, 1114, 28, '#FFFBEB', OUTLINE, 5);

    var wHeaderImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_guide_header') : null;
    if (wHeaderImg) ctx.drawImage(wHeaderImg, 110, 108, 452, 64);
    else Art.fillRoundRect(ctx, 110, 112, 452, 56, 18, '#B91C1C', '#FACC15', 3.5);
    Art.drawStrokedText(ctx, '👗  皮肤衣橱 · ' + (info.name || wSt.id), 336, 140, 'bold 24px sans-serif', '#FFFBEB', '#2A1205', 4);
    Art.drawGuochaoButton(ctx, 576, 114, 92, 50, { theme: 'crimson', label: '关闭', font: 'bold 18px sans-serif' });
    this.addHit('btn_wardrobe_close', 576, 114, 92, 50);

    var stageImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_wardrobe_stage') : null;
    if (stageImg) ctx.drawImage(stageImg, 95, 186, 560, 264);
    else Art.fillRoundRect(ctx, 95, 186, 560, 264, 22, '#29150A', '#D97706', 4);

    if (isEnemy) {
      var eAnim = { id: wSt.id, x: 375, y: 312, radius: info.isBoss ? 46 : 36, walkPhase: this.time * 4, flying: info.flying, isBoss: info.isBoss, hideHpBar: true, hp: 100, maxHp: 100, shield: 0, carryingSnackIdx: -1, hitSquash: wSt.previewAnim > 0 ? 0.14 : 0, skinId: selSkin };
      Art.drawEnemy(ctx, eAnim, this.time, selSkin);
    } else {
      Art.drawFoodUnit(ctx, wSt.id, 375, 322, 1.50, 1, this.time, { idlePhase: 0, attackAnim: wSt.previewAnim || 0, attackDur: 0.34, skinId: selSkin }, false, 'high', selSkin);
    }
    Art.drawStrokedText(ctx, '👆 点击角色试听专属动作与音效', 375, 434, 'bold 17px sans-serif', '#FEF08A', TEXT_STROKE, 3);
    this.addHit('btn_wardrobe_preview', 180, 190, 390, 250);

    for (var i = 0; i < themes.length; i++) {
      var th = themes[i];
      var cx = 64 + i * 126;
      var cy = 468;
      var unlocked = isEnemy
        ? (NS.Storage && NS.Storage.isEnemySkinUnlocked ? NS.Storage.isEnemySkinUnlocked(wSt.id, th.id) : th.id === 'default')
        : (NS.Storage && NS.Storage.isFoodSkinUnlocked ? NS.Storage.isFoodSkinUnlocked(wSt.id, th.id) : th.id === 'default');
      var equipped = isEnemy
        ? ((NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(wSt.id) : 'default') === th.id)
        : ((NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(wSt.id) : 'default') === th.id);
      var isPicked = selSkin === th.id;
      Art.fillRoundRect(ctx, cx, cy, 116, 166, 16, isPicked ? '#FEF3C7' : '#FFF8EB', isPicked ? '#F97316' : '#92400E', isPicked ? 4.5 : 2.5);
      Art.fillRoundRect(ctx, cx + 10, cy + 12, 96, 26, 8, th.color || '#F59E0B', null, 0);
      Art.drawStrokedText(ctx, th.name, cx + 58, cy + 25, 'bold 14px sans-serif', '#FFFFFF', null, 0);
      var shortLines = (th.shortDesc || th.desc || '').split('\n');
      for (var sl = 0; sl < shortLines.length; sl++) {
        Art.drawStrokedText(ctx, shortLines[sl], cx + 58, cy + 72 + sl * 22, 'bold 13px sans-serif', '#4A2C1D', null, 0);
      }
      Art.drawStrokedText(ctx, unlocked ? (equipped ? '✅ 穿戴中' : '已解锁') : ('🔒 ' + th.adCost + '广 / ' + th.shardCost + '碎'), cx + 58, cy + 142, 'bold 12px sans-serif', unlocked ? '#15803D' : '#B45309', null, 0);
      this.addHit('btn_wardrobe_pick_skin', cx, cy, 116, 166, th.id);
    }

    Art.fillRoundRect(ctx, 64, 658, 622, 166, 20, '#FFF8EB', '#B45309', 3);
    Art.drawStrokedText(ctx, '【' + theme.name + '】专属效果与视听', 375, 694, 'bold 23px sans-serif', '#EA580C', null, 0);
    Art.drawWrappedText(ctx, theme.desc + '  |  ' + theme.fxDesc, 375, 744, 580, 26, 'bold 19px sans-serif', '#4A2C1D');
    Art.drawStrokedText(ctx, '当前拥有皮肤碎片：🧩 ' + (save.skinShards || 0), 375, 796, 'bold 19px sans-serif', '#7C3AED', null, 0);

    var curUnlocked = isEnemy
      ? (NS.Storage && NS.Storage.isEnemySkinUnlocked ? NS.Storage.isEnemySkinUnlocked(wSt.id, selSkin) : selSkin === 'default')
      : (NS.Storage && NS.Storage.isFoodSkinUnlocked ? NS.Storage.isFoodSkinUnlocked(wSt.id, selSkin) : selSkin === 'default');
    var curEquipped = isEnemy
      ? ((NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(wSt.id) : 'default') === selSkin)
      : ((NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(wSt.id) : 'default') === selSkin);

    if (curEquipped) {
      Art.drawGuochaoButton(ctx, 215, 856, 320, 78, { theme: 'jade', label: '✅ 当前已穿戴', font: 'bold 24px sans-serif' });
    } else if (curUnlocked) {
      Art.drawGuochaoButton(ctx, 215, 856, 320, 78, { theme: 'jade', label: '✨ 立即穿戴', font: 'bold 24px sans-serif' });
      this.addHit('btn_wardrobe_equip', 215, 856, 320, 78);
    } else {
      var adProg = NS.Storage && NS.Storage.getSkinAdProgress ? NS.Storage.getSkinAdProgress(wSt.kind, wSt.id, selSkin) : 0;
      Art.drawGuochaoButton(ctx, 80, 856, 276, 78, {
        theme: 'azure', label: '🎬  广告解锁 (' + adProg + '/' + theme.adCost + ')', font: 'bold 19px sans-serif'
      });
      this.addHit('btn_wardrobe_ad', 80, 856, 276, 78);

      Art.drawGuochaoButton(ctx, 394, 856, 276, 78, {
        theme: 'gold', label: '🧩  碎片兑换 (' + theme.shardCost + '碎)', font: 'bold 19px sans-serif'
      });
      this.addHit('btn_wardrobe_shard', 394, 856, 276, 78);

      if (Config.MonetizationConfig && Config.MonetizationConfig.ENABLE_IAP === true) {
        var iapLabel = '⚡ ' + String.fromCharCode(165) + theme.iapPrice + ' 直领解锁';
        Art.drawGuochaoButton(ctx, 195, 954, 360, 74, { theme: 'crimson', label: iapLabel, font: 'bold 22px sans-serif' });
        this.addHit('btn_wardrobe_iap', 195, 954, 360, 74);
      }
    }
  };

  Renderer.prototype._renderGuideModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var tab = state.guideTab || 'synergy';
    var save = state.save || { unlockedFoods: [] };

    this.addHit('modal_backdrop', 0, 0, W, H);
    ctx.fillStyle = 'rgba(12, 6, 2, 0.86)'; ctx.fillRect(0, 0, W, H);

    var scrollBg = NS.Assets ? NS.Assets.getImage('ui', 'ui_panel_scroll') : null;
    if (scrollBg && Art.drawNineSlice) Art.drawNineSlice(ctx, scrollBg, 28, 78, 694, 1170, 44);
    else Art.fillRoundRect(ctx, 28, 78, 694, 1170, 28, '#FFFBEB', OUTLINE, 5);

    var hdrImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_guide_header') : null;
    if (hdrImg) ctx.drawImage(hdrImg, 108, 92, 482, 66);
    else Art.fillRoundRect(ctx, 108, 96, 482, 58, 18, '#B91C1C', '#FACC15', 3.5);
    Art.drawStrokedText(ctx, '📖 深夜厨房攻略宝典', 349, 125, 'bold 26px sans-serif', '#FFFBEB', '#2A1205', 4);
    Art.drawGuochaoButton(ctx, 606, 100, 92, 50, { theme: 'crimson', label: '关闭', font: 'bold 18px sans-serif' });
    this.addHit('btn_guide_close', 606, 100, 92, 50);

    var gTabs = [
      { k: 'synergy', l: '🍽️ 套餐配方' },
      { k: 'roles', l: '🍳 美食职阶' },
      { k: 'lineups', l: '⭐ 推荐阵容' }
    ];
    for (var ti = 0; ti < gTabs.length; ti++) {
      var isAct = tab === gTabs[ti].k;
      Art.drawGuochaoButton(ctx, 56 + ti * 218, 174, 204, 48, {
        theme: isAct ? 'gold' : 'wood_pill', label: gTabs[ti].l, font: 'bold 18px sans-serif', lightStyle: !isAct
      });
      this.addHit('btn_guide_tab', 56 + ti * 218, 174, 204, 48, gTabs[ti].k);
    }

    if (tab === 'synergy') {
      var syns = Config.SYNERGIES || [];
      for (var si = 0; si < syns.length; si++) {
        var syn = syns[si];
        var sy = 238 + si * 118;
        var missingNames = [];
        for (var r = 0; r < syn.requires.length; r++) {
          var fid = syn.requires[r];
          if (!save.unlockedFoods || save.unlockedFoods.indexOf(fid) === -1) {
            var fc = Config.FOODS[fid] || {};
            missingNames.push((fc.shortName || fid) + '(第' + (fc.unlockChapter || 1) + '章)');
          }
        }
        Art.fillRoundRect(ctx, 52, sy, 646, 108, 16, '#FFF8EB', syn.color || '#D97706', 3);
        for (var fi = 0; fi < syn.requires.length; fi++) {
          var reqId = syn.requires[fi];
          var fx = 92 + fi * 82;
          Art.drawFoodUnit(ctx, reqId, fx, sy + 48, 0.56, 1, this.time, false, false);
          this.addHit('btn_guide_jump_food', fx - 26, sy + 18, 52, 64, reqId);
          if (fi < syn.requires.length - 1) {
            Art.drawStrokedText(ctx, '+', fx + 41, sy + 48, 'bold 20px sans-serif', '#B45309', null, 0);
          }
        }
        Art.drawStrokedText(ctx, '= ' + syn.name, 336, sy + 32, 'bold 21px sans-serif', '#EA580C', null, 0, 'left');
        Art.drawStrokedText(ctx, syn.desc, 336, sy + 64, 'bold 15px sans-serif', '#4A2C1D', null, 0, 'left');
        var stText = missingNames.length === 0 ? '✅ 已全部解锁' : ('🔒 缺 ' + missingNames[0]);
        Art.drawStrokedText(ctx, stText, 682, sy + 32, 'bold 14px sans-serif', missingNames.length === 0 ? '#15803D' : '#92400E', null, 0, 'right');
      }
    } else if (tab === 'roles') {
      var roles = Config.CULINARY_ROLES || [];
      for (var ri = 0; ri < roles.length; ri++) {
        var rl = roles[ri];
        var ry = 240 + ri * 240;
        Art.fillRoundRect(ctx, 52, ry, 646, 224, 18, '#FFF8EB', rl.color || '#D97706', 3.5);
        var bImg = NS.Assets ? NS.Assets.getImage('ui', rl.badgeKey) : null;
        if (bImg) Art.drawImageContain(ctx, bImg, 118, ry + 78, 96, 96);
        Art.drawStrokedText(ctx, rl.name + ' · ' + rl.tag, 184, ry + 32, 'bold 24px sans-serif', rl.color || '#EA580C', null, 0, 'left');
        Art.drawWrappedText(ctx, rl.rangeText + '  |  站位: ' + rl.positionTip, 184, ry + 64, 484, 19, 'bold 15px sans-serif', '#78350F', 'left', true);
        Art.drawWrappedText(ctx, '【' + rl.passiveName + '】' + rl.passiveDesc, 184, ry + 98, 484, 20, 'bold 15px sans-serif', '#0369A1', 'left', true);
        for (var mi = 0; mi < rl.members.length && mi < 8; mi++) {
          var mfId = rl.members[mi];
          var mfx = 204 + mi * 62;
          Art.drawFoodUnit(ctx, mfId, mfx, ry + 174, 0.48, 1, this.time, false, false);
          this.addHit('btn_guide_jump_food', mfx - 24, ry + 146, 48, 56, mfId);
        }
      }
    } else {
      var lineups = Config.GUIDE_LINEUPS || [];
      for (var li = 0; li < lineups.length; li++) {
        var lu = lineups[li];
        var ly = 240 + li * 134;
        Art.fillRoundRect(ctx, 52, ly, 646, 122, 16, '#FFF8EB', lu.color || '#D97706', 3);
        Art.drawStrokedText(ctx, lu.name + ' [' + lu.tag + ']', 72, ly + 26, 'bold 19px sans-serif', lu.color || '#EA580C', null, 0, 'left');
        Art.drawWrappedText(ctx, lu.desc, 72, ly + 52, 488, 19, 'bold 15px sans-serif', '#4A2C1D', 'left', true);
        for (var lfi = 0; lfi < lu.foods.length; lfi++) {
          var lfid = lu.foods[lfi];
          Art.drawFoodUnit(ctx, lfid, 100 + lfi * 72, ly + 94, 0.44, 1, this.time, false, false);
        }
      }
      var tips = Config.GUIDE_TIPS || [];
      Art.drawStrokedText(ctx, '💡 实战进阶小技巧', 375, 796, 'bold 21px sans-serif', '#B45309', null, 0);
      for (var tpi = 0; tpi < tips.length; tpi++) {
        var tp = tips[tpi];
        var tpy = 822 + tpi * 98;
        Art.fillRoundRect(ctx, 52, tpy, 646, 86, 14, '#FEF3C7', '#D97706', 2.5);
        Art.drawStrokedText(ctx, tp.icon + ' ' + tp.title, 72, tpy + 22, 'bold 18px sans-serif', '#78350F', null, 0, 'left');
        Art.drawWrappedText(ctx, tp.desc, 72, tpy + 46, 488, 19, 'bold 14px sans-serif', '#4A2C1D', 'left', true);
      }
    }
  };

  return { Renderer: Renderer, drawStrokedText: Art.drawStrokedText };
});
