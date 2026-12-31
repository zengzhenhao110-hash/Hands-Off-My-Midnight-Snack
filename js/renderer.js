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

  Renderer.prototype.getSubpageHeaderRect = function (vp, insets) {
    vp = vp || getViewport();
    insets = insets || (NS.Platform ? NS.Platform.getSafeInsets() : {});
    var hasCap = Boolean(insets && (insets.hasCapsule || insets.capsuleBottom > 0));
    var safeTopY = (insets && typeof insets.safeTopY === 'number') ? insets.safeTopY : vp.viewTop;
    var capsuleBottomY = (insets && typeof insets.capsuleBottomY === 'number') ? insets.capsuleBottomY : ((insets && insets.capsuleBottom) || 0);
    var hdrTopY = hasCap
      ? Math.max(Math.round(safeTopY) + 4, Math.round(capsuleBottomY) - 50)
      : Math.max(Math.round(vp.viewTop) + 10, Math.round(safeTopY) + 6);
    var hdrH = 84;
    return { topY: hdrTopY, height: hdrH, bottomY: hdrTopY + hdrH, hasCap: hasCap, safeTopY: safeTopY, capsuleBottomY: capsuleBottomY };
  };

  Renderer.prototype.getBattleLayout = function (vp, insets, eng) {
    vp = vp || getViewport();
    insets = insets || (NS.Platform ? NS.Platform.getSafeInsets() : {});
    var hasCap = Boolean(insets && (insets.hasCapsule || insets.capsuleBottom > 0));
    var safeTopY = (insets && typeof insets.safeTopY === 'number') ? insets.safeTopY : vp.viewTop;
    var capsuleBottomY = (insets && typeof insets.capsuleBottomY === 'number') ? insets.capsuleBottomY : ((insets && insets.capsuleBottom) || 0);
    var safeBottomY = (insets && typeof insets.safeBottomY === 'number') ? insets.safeBottomY : vp.viewBottom;
    var hudTopY = hasCap
      ? Math.max(safeTopY + 6, capsuleBottomY + 8)
      : Math.max(Math.round(vp.viewTop) + 10, safeTopY + 8);
    var hudHeight = 104;
    var hudBottomY = hudTopY + hudHeight;
    var dockBtnH = 128;
    var dockBtnY = Math.round(safeBottomY - dockBtnH - 14);
    var dockTopY = dockBtnY - 18;
    var tacticalBarH = 66;
    var tacticalBarY = dockTopY - tacticalBarH;
    var isTutOrBoss = Boolean(eng && ((eng.tutorialV14 && eng.tutorialV14.active && eng.phase === 'PLAYING') || (eng.getBossEnemy && eng.getBossEnemy())));
    var availTop = hudBottomY + (isTutOrBoss ? 52 : 12);
    var availBottom = tacticalBarY - 4;
    var availH = Math.max(520, availBottom - availTop);
    var arenaTop = Config.GRID.START_Y - 18;
    var arenaBottom = Config.LAYOUT.SNACK_LINE_Y + 82;
    var arenaH = arenaBottom - arenaTop;
    var boardW = (Config.GRID.COLS || 6) * (Config.GRID.CELL_W || 102);
    var maxScaleW = Math.min(1.14, 716 / Math.max(400, boardW));
    var battleScale = Math.min(maxScaleW, Math.max(0.84, availH / arenaH));
    var worldCenterY = (arenaTop + arenaBottom) * 0.5;
    var surplus = Math.max(0, availH - arenaH * battleScale);
    var bottomPad = Math.min(14, Math.round(surplus * 0.16));
    var screenCenterY = availBottom - bottomPad - (arenaH * battleScale) * 0.5;
    var battleOffsetY = Math.round(screenCenterY - worldCenterY);
    var dockTopWorldY = worldCenterY + (dockTopY - screenCenterY) / battleScale;
    var tacticalTopWorldY = worldCenterY + (tacticalBarY - screenCenterY) / battleScale;
    var snackBottomScreenY = screenCenterY + (arenaBottom - worldCenterY) * battleScale;
    return {
      hasCap: hasCap,
      safeTopY: safeTopY,
      safeBottomY: safeBottomY,
      capsuleBottomY: capsuleBottomY,
      hudTopY: hudTopY,
      hudBottomY: hudBottomY,
      dockTopY: dockTopY,
      dockBtnY: dockBtnY,
      dockBtnH: dockBtnH,
      tacticalBarY: tacticalBarY,
      tacticalBarH: tacticalBarH,
      tacticalTopWorldY: tacticalTopWorldY,
      snackBottomScreenY: snackBottomScreenY,
      availTop: availTop,
      availBottom: availBottom,
      availH: availH,
      arenaTop: arenaTop,
      arenaBottom: arenaBottom,
      arenaH: arenaH,
      battleScale: battleScale,
      worldCenterY: worldCenterY,
      screenCenterY: screenCenterY,
      battleOffsetY: battleOffsetY,
      dockTopWorldY: dockTopWorldY
    };
  };

  // v1.9.0: 全5机型首页弹性居中算法（保证 TOP_GAP∈[10,42]、BOT_GAP∈[14,34]、Dock严格贴安全底边）
  Renderer.prototype.computeHomeLayout = function (vp, insets) {
    vp = vp || getViewport();
    insets = insets || (NS.Platform ? NS.Platform.getSafeInsets() : { top: 0, bottom: 0, capsuleBottom: 0, capsuleLeft: 750 });
    var hasCap = Boolean(insets && (insets.hasCapsule || insets.capsuleBottom > 0));
    var safeTopY = (insets && typeof insets.safeTopY === 'number') ? insets.safeTopY : vp.viewTop;
    var capsuleBottomY = (insets && typeof insets.capsuleBottomY === 'number') ? insets.capsuleBottomY : ((insets && insets.capsuleBottom) || 0);
    var safeBottomY = (insets && typeof insets.safeBottomY === 'number') ? insets.safeBottomY : vp.viewBottom;

    var topBarH = 52;
    var topY = hasCap
      ? Math.max(Math.round(safeTopY) + 6, Math.round(capsuleBottomY) - 46)
      : Math.max(Math.round(vp.viewTop) + 12, Math.round(safeTopY) + 12);
    var topBarBottom = topY + topBarH;

    var dockH = 122;
    var dockY = Math.round(safeBottomY - dockH);

    var availH = Math.max(920, dockY - topBarBottom);
    var topGap = Math.max(12, Math.min(38, Math.round(14 + Math.max(0, availH - 1040) * 0.055)));
    var botGap = Math.max(16, Math.min(32, Math.round(18 + Math.max(0, availH - 1040) * 0.032)));

    var logoTopY = topBarBottom + topGap;
    var logoH = 118;
    var plaqueY = logoTopY + logoH + 6;
    var plaqueH = 46;
    var brandBotY = plaqueY + plaqueH;

    var trioH = 128;
    var trioY = dockY - botGap - trioH;
    var wingH = 118;
    var wingY = trioY + Math.round((trioH - wingH) * 0.5);
    var chH = 90;
    var chY = trioY - 14 - chH;
    var dpsH = 48;
    var dpsY = chY - 12 - dpsH;

    var stageTopY = brandBotY + 8;
    var stageBotY = dpsY - 8;
    var stageH = Math.max(380, stageBotY - stageTopY);
    var stageCenterY = Math.round((stageTopY + stageBotY) * 0.5);
    var stageScale = Math.max(0.86, Math.min(1.16, stageH / 520));

    return {
      hasCap: hasCap,
      safeTopY: safeTopY,
      safeBottomY: safeBottomY,
      capsuleBottomY: capsuleBottomY,
      topY: topY,
      topBarH: topBarH,
      topBarBottom: topBarBottom,
      dockY: dockY,
      dockH: dockH,
      topGap: topGap,
      botGap: botGap,
      logoTopY: logoTopY,
      logoH: logoH,
      plaqueY: plaqueY,
      plaqueH: plaqueH,
      brandBotY: brandBotY,
      stageTopY: stageTopY,
      stageBotY: stageBotY,
      stageH: stageH,
      stageCenterY: stageCenterY,
      stageScale: stageScale,
      dpsY: dpsY,
      dpsH: dpsH,
      chY: chY,
      chH: chH,
      trioY: trioY,
      trioH: trioH,
      wingY: wingY,
      wingH: wingH
    };
  };

  Renderer.prototype.logicalToBattleWorld = function (x, y, layout) {
    var sc = (layout && layout.battleScale) || 1;
    var wcY = (layout && typeof layout.worldCenterY === 'number') ? layout.worldCenterY : 651;
    var scY = (layout && typeof layout.screenCenterY === 'number') ? layout.screenCenterY : 651;
    return {
      x: 375 + (x - 375) / sc,
      y: wcY + (y - scY) / sc
    };
  };

  Renderer.prototype.battleWorldToLogical = function (wx, wy, layout) {
    var sc = (layout && layout.battleScale) || 1;
    var wcY = (layout && typeof layout.worldCenterY === 'number') ? layout.worldCenterY : 651;
    var scY = (layout && typeof layout.screenCenterY === 'number') ? layout.screenCenterY : 651;
    return {
      x: 375 + (wx - 375) * sc,
      y: scY + (wy - wcY) * sc
    };
  };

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
    if (state.gachaOpen) this._renderGachaModal(ctx, state);
    if (state.signinOpen) this._renderSigninModal(ctx, state);
    if (state.achieveOpen) this._renderAchieveModal(ctx, state);
    if (state.offlineOpen) this._renderOfflineModal(ctx, state);
    if (state.shortcutModalOpen) this._renderShortcutModal(ctx, state);
    if (state.homeMoreOpen) this._renderHomeMoreModal(ctx, state);
    if (state.shareCardOpen) this._renderShareCardModal(ctx, state);
    if (state.settingsOpen && !state.legalType) this._renderSettingsModal(ctx, state);
    if (state.legalType) this._renderLegalModal(ctx, state.legalType);
    if (state.pauseOpen) this._renderPauseModal(ctx, state);
    if (state.nameModal && state.nameModal.open) this._renderNameModal(ctx, state);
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
      var coinImg = NS.Assets ? (NS.Assets.getImage('vfx', 'vfx_coin_glow') || NS.Assets.getImage('vfx', 'vfx_coin_shower')) : null;
      for (var cfi = 0; cfi < state.uiCoinFlights.length; cfi++) {
        var cfl = state.uiCoinFlights[cfi];
        if (cfl.delay > 0) continue;
        var pos = (NS.App && NS.App.evalCoinFlightPos)
          ? NS.App.evalCoinFlightPos(cfl)
          : (function () {
              var ct = Math.min(1, cfl.t / Math.max(0.01, cfl.dur));
              var omt = 1 - ct;
              return { x: omt * omt * cfl.startX + 2 * omt * ct * cfl.ctrlX + ct * ct * cfl.endX, y: omt * omt * cfl.startY + 2 * omt * ct * cfl.ctrlY + ct * ct * cfl.endY, progress: ct };
            })();
        ctx.save();
        ctx.globalAlpha = pos.progress > 0.85 ? (1 - (pos.progress - 0.85) / 0.15) : 1;
        if (coinImg) ctx.drawImage(coinImg, pos.x - 24, pos.y - 24, 48, 48);
        else Art.drawCoinIcon(ctx, pos.x, pos.y, 34);
        ctx.restore();
      }
    }

    if (state.toast && state.toast.timer > 0) {
      var tInsets = NS.Platform ? NS.Platform.getSafeInsets() : {};
      var tSafeTop = (tInsets && typeof tInsets.safeTopY === 'number') ? tInsets.safeTopY : 0;
      var tCapBot = (tInsets && typeof tInsets.capsuleBottomY === 'number') ? tInsets.capsuleBottomY : ((tInsets && tInsets.capsuleBottom) || 0);
      var isResultScreen = Boolean(state.screen === 'BATTLE' && state.engine && (state.engine.phase === 'WIN' || state.engine.phase === 'FAIL'));
      var toastY = isResultScreen ? Math.max(88, Math.round(tSafeTop) + 72) : Math.max(256, Math.round(tCapBot) + 190);
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.toast.timer * 3);
      Art.fillRoundRect(ctx, 85, toastY, 580, 54, 20, 'rgba(30, 15, 8, 0.94)', state.toast.color || '#FACC15', 3.5);
      Art.drawStrokedText(ctx, state.toast.text, 375, toastY + 27, 'bold 22px sans-serif', state.toast.color || '#FEF08A', TEXT_STROKE, 3.5);
      ctx.restore();
    }

    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { simulated: false };
    if (insets && insets.simulated && insets.hasCapsule && insets.capsuleWidth > 0) {
      var simCapX = typeof insets.capsuleLeftX === 'number' ? insets.capsuleLeftX : insets.capsuleLeft;
      var simCapY = typeof insets.capsuleTopY === 'number' ? insets.capsuleTopY : insets.top;
      Art.fillRoundRect(ctx, simCapX, simCapY, insets.capsuleWidth, insets.capsuleHeight, 26, 'rgba(15, 23, 42, 0.72)', '#94A3B8', 2.5);
      Art.drawStrokedText(ctx, '•••  |  ◎', simCapX + insets.capsuleWidth * 0.5, simCapY + insets.capsuleHeight * 0.5, 'bold 20px sans-serif', '#FFFFFF', null, 0);
    }

    if (state.showPerfHud && state.perfStats) {
      var ps = state.perfStats;
      Art.fillRoundRect(ctx, 16, 134, 212, 34, 10, 'rgba(15, 23, 42, 0.82)', '#38BDF8', 2);
      Art.drawStrokedText(ctx, 'FPS ' + Math.round(ps.fps) + ' | ' + ps.quality.toUpperCase() + ' | DPR ' + ps.dpr.toFixed(1), 122, 151, 'bold 18px sans-serif', '#38BDF8', null, 0);
    }
  };

  // ==================== HOME SCREEN (V1.9 COMMERCIAL LOBBY) ====================
  Renderer.prototype._renderHome = function (ctx, state) {
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    var vp = getViewport();
    var save = state.save;
    var quality = (save && save.settings && save.settings.quality) || 'high';
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { top: 0, bottom: 0, capsuleBottom: 0, capsuleLeft: 750 };
    var hl = this.computeHomeLayout(vp, insets);
    var hasCap = hl.hasCap;
    var topY = hl.topY;
    var dockY = hl.dockY;
    var dots = NS.Storage ? (NS.Storage.getHomeRedDots ? NS.Storage.getHomeRedDots() : NS.Storage.getRedDots()) : {};
    var t = this.time;

    var chIdx = Math.max(1, Math.min(8, state.selectedChapter || Math.ceil(save.unlockedLevel / 10)));
    var chCfg = Config.CHAPTERS[chIdx - 1] || Config.CHAPTERS[0];
    var homeThemeId = (save && save.settings && save.settings.homeBgTheme) || 'auto';
    var homeThemeList = Config.HOME_BG_THEMES || [];
    var homeThemeCfg = null;
    for (var hti = 0; hti < homeThemeList.length; hti++) {
      if (homeThemeList[hti].id === homeThemeId) { homeThemeCfg = homeThemeList[hti]; break; }
    }
    var chBgKey = (homeThemeCfg && homeThemeCfg.bgKey) ? homeThemeCfg.bgKey : (chCfg.bgKey || 'bg_lv01');
    var extCurBg = NS.Assets ? (NS.Assets.getImage('bg', chBgKey) || (homeThemeCfg && homeThemeCfg.fallbackBg && NS.Assets.getImage('bg', homeThemeCfg.fallbackBg)) || NS.Assets.getImage('bg', chCfg.bgKey || 'bg_lv01') || NS.Assets.getImage('bg', 'bg_lv01')) : null;
    var extPrevBg = (state.chapterFade > 0 && state.prevChapterBgKey && NS.Assets) ? NS.Assets.getImage('bg', state.prevChapterBgKey) : null;

    ctx.fillStyle = '#2A1409';
    ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    if (extPrevBg && state.chapterFade > 0) {
      if (Art.drawImageCover) Art.drawImageCover(ctx, extPrevBg, vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
      else ctx.drawImage(extPrevBg, 0, Math.min(0, vp.viewTop), W, Math.max(H, vp.viewH));
    }
    if (extCurBg) {
      ctx.save();
      if (state.chapterFade > 0) ctx.globalAlpha = Math.max(0.05, 1 - state.chapterFade / 0.30);
      if (Art.drawImageCover) Art.drawImageCover(ctx, extCurBg, vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
      else ctx.drawImage(extCurBg, 0, Math.min(0, vp.viewTop), W, Math.max(H, vp.viewH));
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
        ctx.fillStyle = (homeThemeCfg && homeThemeCfg.particleColor) || chCfg.particleColor || '#FEF08A';
        ctx.beginPath(); ctx.arc(px, py, 2.5 + (pi % 2), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Top bar (unified warm-wood + gold-rim medallions, strictly left of capsuleLeft - 10)
    var isMuted = Boolean(save && save.settings && save.settings.muted);
    var topBarH = hl.topBarH;
    var barMaxR = hasCap ? Math.min(542, Math.floor(insets.capsuleLeft) - 10) : 732;
    var jukeW = hasCap ? 50 : 52;
    var quickNextW = hasCap ? 44 : 46;
    var muteW = hasCap ? 50 : 52;
    var setTargetW = hasCap ? 74 : 78;
    var fixedBtnW = jukeW + quickNextW + muteW + setTargetW + 22;
    var resW = Math.max(180, Math.min(hasCap ? 276 : 376, barMaxR - 18 - fixedBtnW));
    Art.fillRoundRect(ctx, 18, topY, resW, topBarH, 20, 'rgba(45, 22, 11, 0.88)', '#FBBF24', 3);
    var icCoin = NS.Assets ? NS.Assets.getImage('ui', 'icon_top_coin') : null;
    var icStar = NS.Assets ? NS.Assets.getImage('ui', 'icon_top_star') : null;
    var icMeat = NS.Assets ? NS.Assets.getImage('ui', 'icon_top_meat') : null;
    var rStep = resW / 3;
    var dRes = state.displayRes || null;
    var resVals = [
      { img: icCoin, kind: 'coin', emo: '★', val: dRes ? dRes.coins.val : save.totalCoins, pop: dRes ? dRes.coins.pop : 0 },
      { img: icStar, kind: 'star', emo: '★', val: dRes ? dRes.stars.val : NS.Storage.getTotalStars(), pop: dRes ? dRes.stars.pop : 0 },
      { img: icMeat, kind: 'meat', emo: '🥩', val: dRes ? dRes.ing.val : save.totalIngredients, pop: dRes ? dRes.ing.pop : 0 }
    ];
    for (var ri = 0; ri < 3; ri++) {
      var rx = 18 + ri * rStep + 8;
      var iconPop = ri === 0 ? Math.max(state.walletPop || 0, resVals[ri].pop || 0) : resVals[ri].pop;
      var iconSc = iconPop > 0 ? (1 + 0.22 * Math.sin(Math.min(1, iconPop / 0.24) * Math.PI)) : 1;
      ctx.save();
      ctx.translate(rx + 14, topY + 26);
      ctx.scale(iconSc, iconSc);
      if (resVals[ri].img) {
        ctx.drawImage(resVals[ri].img, -14, -14, 28, 28);
      } else if (resVals[ri].kind === 'coin') {
        Art.drawCoinIcon(ctx, 0, 0, 26);
      } else {
        Art.drawStrokedText(ctx, resVals[ri].emo, 0, 0, 'bold 20px sans-serif', '#FACC15', null, 0);
      }
      ctx.restore();
      var popSc = resVals[ri].pop > 0 ? (1 + 0.18 * Math.sin((resVals[ri].pop / 0.35) * Math.PI)) : 1;
      ctx.save();
      ctx.translate(rx + 30, topY + 26);
      ctx.scale(popSc, popSc);
      Art.drawStrokedText(ctx, Art.formatCompactNum(resVals[ri].val), 0, 0, 'bold 20px sans-serif', resVals[ri].pop > 0 ? '#FACC15' : '#FFFBEB', '#2A1205', 3, 'left');
      ctx.restore();
    }

    var jukeX = 18 + resW + 6;
    var jukeImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_music_jukebox') : null;
    Art.drawIconMedallion(ctx, jukeX, topY, jukeW, topBarH, {
      theme: 'wood', img: jukeImg, imgSize: 32, icon: '🎵', font: 'bold 22px sans-serif', labelColor: '#FEF08A',
      pressed: this.isPressed('btn_jukebox'), bounceScale: this.getBtnScale('btn_jukebox'), flashAlpha: this.getBtnFlash('btn_jukebox'), btnKey: 'btn_jukebox'
    });
    this.addHit('btn_jukebox', jukeX, topY, jukeW, topBarH);

    var quickNextX = jukeX + jukeW + 5;
    var quickNextY = topY + Math.round((topBarH - quickNextW) * 0.5);
    Art.drawIconMedallion(ctx, quickNextX, quickNextY, quickNextW, quickNextW, {
      circle: true, theme: 'wood', icon: '⏭', font: 'bold 20px sans-serif', labelColor: '#FDE047',
      pressed: this.isPressed('btn_bgm_quick_next'), bounceScale: this.getBtnScale('btn_bgm_quick_next'), flashAlpha: this.getBtnFlash('btn_bgm_quick_next'), btnKey: 'btn_bgm_quick_next'
    });
    this.addHit('btn_bgm_quick_next', quickNextX, quickNextY, quickNextW, quickNextW);

    var muteX = quickNextX + quickNextW + 5;
    Art.drawIconMedallion(ctx, muteX, topY, muteW, topBarH, {
      theme: 'wood', icon: isMuted ? '🔇' : '🔊', font: 'bold 24px sans-serif', labelColor: isMuted ? '#FCA5A5' : '#86EFAC',
      pressed: this.isPressed('btn_toggle_mute'), bounceScale: this.getBtnScale('btn_toggle_mute'), flashAlpha: this.getBtnFlash('btn_toggle_mute'), btnKey: 'btn_toggle_mute'
    });
    this.addHit('btn_toggle_mute', muteX, topY, muteW, topBarH);

    var setX = muteX + muteW + 6;
    var setW = Math.min(setTargetW, Math.max(56, barMaxR - setX));
    Art.drawIconMedallion(ctx, setX, topY, setW, topBarH, {
      theme: 'wood', icon: '设置', font: 'bold 20px sans-serif', labelColor: '#FEF3C7',
      pressed: this.isPressed('btn_settings')
    });
    this.addHit('btn_settings', setX, topY, setW, topBarH);

    // Zone A: Title Logo + Glowing Chef Name Plaque (TOP_GAP ∈ [10, 42])
    var titleY = hl.logoTopY;
    if (!Art.drawLogoTitle || !Art.drawLogoTitle(ctx, 375, titleY + hl.logoH * 0.5, 460, hl.logoH, t)) {
      Art.fillRoundRect(ctx, 145, titleY, 460, hl.logoH, 28, '#FEF08A', OUTLINE, 6);
      Art.drawStrokedText(ctx, '别动我的夜宵', 375, titleY + 47, 'bold 48px sans-serif', '#F97316', TEXT_STROKE, 8);
      Art.drawStrokedText(ctx, '深夜厨房 · 美食军团守卫战', 375, titleY + 90, 'bold 20px sans-serif', '#FFFBEB', TEXT_STROKE, 4.5);
    }

    var plaqueX = 185, plaqueY = hl.plaqueY, plaqueW = 380, plaqueH = hl.plaqueH;
    var plaqueImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_name_plaque') : null;
    if (plaqueImg) {
      ctx.drawImage(plaqueImg, plaqueX, plaqueY, plaqueW, plaqueH);
    } else {
      Art.fillRoundRect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 16, '#4A2812', '#FACC15', 3);
    }
    var sheenCycle = t % 3.2;
    if (sheenCycle < 0.72 && quality !== 'low') {
      var sxP = plaqueX + (sheenCycle / 0.72) * plaqueW;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42 * Math.sin((sheenCycle / 0.72) * Math.PI);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(sxP - 24, plaqueY + 4);
      ctx.lineTo(sxP + 10, plaqueY + 4);
      ctx.lineTo(sxP - 8, plaqueY + plaqueH - 4);
      ctx.lineTo(sxP - 42, plaqueY + plaqueH - 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (quality !== 'low') {
      var spPts = [
        [plaqueX + 18, plaqueY + 8], [plaqueX + plaqueW - 18, plaqueY + 8],
        [plaqueX + 18, plaqueY + plaqueH - 8], [plaqueX + plaqueW - 18, plaqueY + plaqueH - 8],
        [plaqueX + plaqueW * 0.25, plaqueY + 5], [plaqueX + plaqueW * 0.75, plaqueY + plaqueH - 5]
      ];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var spi = 0; spi < spPts.length; spi++) {
        var spAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 2.8 + spi * 1.1));
        ctx.globalAlpha = spAlpha;
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.arc(spPts[spi][0], spPts[spi][1], 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    var eqTitle = (save.achievements && save.achievements.equippedTitle) || '夜宵守卫';
    var pName = (save.playerName && save.playerName.trim()) ? save.playerName.trim() : '';
    var plaqueText = pName ? ('👑 ' + eqTitle + ' · ' + pName) : '✨ 点击刻下你的厨神大名 ✨';
    Art.drawStrokedText(ctx, plaqueText, 375, plaqueY + plaqueH * 0.5, 'bold 18px sans-serif', '#FEF08A', '#2A1205', 3.5);
    this.addHit('btn_home_name_plaque', plaqueX, plaqueY, plaqueW, plaqueH);

    // Zone B: Elastic Center Hero Stage (tight vertical gaps on all 5 devices!) + Symmetrical 94x94 Left-2 / Right-2 Columns
    var stSc = hl.stageScale;
    var stCy = hl.stageCenterY;
    var tallExtra = Math.max(0, Math.min(1, (hl.stageH - 580) / 240));
    var winR = Math.round(118 + tallExtra * 26); // 118..144
    var heroSpreadSc = Math.min(1.16, Math.max(Math.min(1.06, stSc), 1.04 + tallExtra * 0.12));
    var podW = Math.min(500, Math.round(448 + tallExtra * 52));
    var podH = Math.min(168, Math.round(148 + tallExtra * 20));
    var botTarget = Math.round(28 + tallExtra * 46); // 28..74 (all 5 <= 80px)
    var podY = Math.min(hl.dpsY - podH - 18, Math.max(hl.dpsY - podH - botTarget, Math.round(stCy + 64 * stSc + tallExtra * 52)));
    var maxTopVoid = Math.round(44 + tallExtra * 66); // SE=44, iPhone17<=96, 20:9/21:9<=115
    var winCx = 375;
    var winCy = Math.max(hl.stageTopY + winR + 28, Math.min(hl.stageTopY + winR + maxTopVoid, Math.round(podY - winR * 1.02)));
    this._lastHomeStageMetrics = {
      stageTopY: hl.stageTopY,
      dpsY: hl.dpsY,
      winCx: winCx,
      winCy: winCy,
      winR: winR,
      podW: podW,
      podH: podH,
      podY: podY,
      topVoid: (winCy - winR) - hl.stageTopY,
      botVoid: hl.dpsY - (podY + podH)
    };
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
        var warmFallback = Art.getCachedRadialGradient
          ? Art.getCachedRadialGradient(ctx, 'home_prev_warm_' + winR, winCx, winCy - winR * 0.2, winR * 0.12, winCx, winCy, winR, [
              [0, '#FDE68A'],
              [0.45, '#D97706'],
              [0.82, '#78350F'],
              [1, '#3B1D0E']
            ])
          : '#78350F';
        ctx.fillStyle = warmFallback;
        ctx.fillRect(winCx - winR, winCy - winR, winR * 2, winR * 2);
        // Subtle warm kitchen lantern & counter silhouette
        ctx.fillStyle = 'rgba(42, 18, 8, 0.36)';
        ctx.fillRect(winCx - winR, winCy + winR * 0.28, winR * 2, winR * 0.72);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
        ctx.beginPath(); ctx.arc(winCx, winCy - winR * 0.18, winR * 0.42, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (chPrevImg) {
      ctx.drawImage(chPrevImg, winCx - winR, winCy - winR, winR * 2, winR * 2);
    }
    ctx.restore();

    var bossCfg = Config.ENEMIES[chCfg.bossId];
    var bossTagY = Math.max(hl.stageTopY + 2, winCy - winR - 22);
    if (bossCfg) {
      Art.fillRoundRect(ctx, 304, bossTagY, 142, 34, 14, 'rgba(42, 22, 10, 0.90)', chCfg.themeColor || '#FACC15', 2.5);
      Art.drawStrokedText(ctx, '👑 ' + bossCfg.name, 375, bossTagY + 17, 'bold 18px sans-serif', '#FEF08A', null, 0);
    }

    // Center Hero Stage: Podium + Top-3 DPS Squad
    var podiumImg = NS.Assets ? NS.Assets.getImage('ui', 'home_stage_podium') : null;
    if (podiumImg) {
      ctx.drawImage(podiumImg, 375 - podW * 0.5, podY, podW, podH);
    } else {
      ctx.fillStyle = 'rgba(74, 44, 29, 0.28)';
      ctx.beginPath(); ctx.ellipse(375, podY + podH * 0.56, podW * 0.48, 48, 0, 0, Math.PI * 2); ctx.fill();
    }

    var top3 = (NS.Storage && NS.Storage.getTopDpsFoods) ? NS.Storage.getTopDpsFoods(3) : ['food_01', 'food_02', 'food_03'];
    var fStats = (save && save.foodStats) || {};
    var heroAnims = state.homeHeroAnim || {};
    var heroBaseY = podY + Math.round(18 * Math.min(1.16, stSc));
    var sideDx = Math.round(160 * Math.min(1.08, heroSpreadSc));
    var squad = [
      { id: top3[1] || 'food_02', x: 375 - sideDx, y: heroBaseY, sc: 1.32 * heroSpreadSc, phase: 0.9, isMvp: false, hw: 96, hh: 126 },
      { id: top3[2] || 'food_03', x: 375 + sideDx, y: heroBaseY, sc: 1.32 * heroSpreadSc, phase: 1.8, isMvp: false, hw: 96, hh: 126 },
      { id: top3[0] || 'food_01', x: 375, y: heroBaseY - Math.round(28 * stSc), sc: 1.92 * heroSpreadSc, phase: 0, isMvp: true, hw: 112, hh: 154 }
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var spotY = heroBaseY - Math.round(18 * stSc);
    var spotG = Art.getCachedRadialGradient
      ? Art.getCachedRadialGradient(ctx, 'home_hero_spot_' + Math.round(spotY), 375, spotY, 12, 375, spotY, 108, [
          [0, 'rgba(250, 204, 21, 0.34)'],
          [1, 'rgba(250, 204, 21, 0)']
        ])
      : ctx.createRadialGradient(375, spotY, 12, 375, spotY, 108);
    ctx.fillStyle = spotG;
    ctx.beginPath(); ctx.arc(375, spotY, 108, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    var crownIcon = NS.Assets ? NS.Assets.getImage('ui', 'icon_dps_crown') : null;
    for (var hi = 0; hi < squad.length; hi++) {
      var hm = squad[hi];
      var hLv = (fStats[hm.id] && fStats[hm.id].highestLv) ? fStats[hm.id].highestLv : 1;
      var hAnim = { idlePhase: hm.phase, attackAnim: heroAnims[hm.id] || 0, attackDur: 0.34, aimAngle: -Math.PI * 0.5 };
      Art.drawFoodUnit(ctx, hm.id, hm.x, hm.y, hm.sc, hLv, t, hAnim, false, quality);
      if (hm.isMvp) {
        var crownBob = Math.sin(t * 2.6) * 4;
        if (crownIcon) Art.drawImageContain(ctx, crownIcon, hm.x, hm.y - Math.round(96 * heroSpreadSc) + crownBob, 56, 46);
        else Art.drawStrokedText(ctx, '👑', hm.x, hm.y - Math.round(96 * heroSpreadSc) + crownBob, 'bold 34px sans-serif', '#FACC15', TEXT_STROKE, 4);
      }
      this.addHit('btn_home_hero', Math.round(hm.x - hm.hw * 0.5), Math.round(hm.y - hm.hh * 0.62), hm.hw, hm.hh, hm.id);
    }

    // Upper-left Showcase Theme Pill (🎨 换景, 96x38) physically isolated from upper-right chef & bubble!
    var themePillX = 22, themePillY = hl.stageTopY + 4, themePillW = 96, themePillH = 38;
    var themePressed = this.isPressed('btn_home_theme');
    Art.fillRoundRect(ctx, themePillX, themePillY + (themePressed ? 2 : 0), themePillW, themePillH, 14, 'rgba(58, 30, 14, 0.90)', '#FBBF24', 2.4);
    Art.drawStrokedText(ctx, '🎨 换景', themePillX + themePillW * 0.5, themePillY + themePillH * 0.5 + (themePressed ? 2 : 0), 'bold 18px sans-serif', '#FEF3C7', '#2A1205', 3);
    this.addHit('btn_home_theme', themePillX, themePillY, themePillW, themePillH);

    var potCoins = (NS.Storage && NS.Storage.getOfflineCoins) ? NS.Storage.getOfflineCoins() : 0;
    var potReady = potCoins >= 10;

    // Upper-right Slim Chef Girl with generous headroom for single-line speech bubble
    var chefTopY = hl.stageTopY + 56;
    var chefH = 138;
    var chefMood = (state.chefSpeech && state.chefSpeech.timer > 0) ? (state.chefMood || 'happy') : ((state.homeHeroSpeech && state.homeHeroSpeech.timer > 0) ? 'cheer' : '');
    var chefHomeKey = chefMood === 'cheer' ? 'chef_girl_cheer' : (chefMood === 'happy' ? 'chef_girl_happy' : 'chef_girl');
    var chefHomeImg = NS.Assets ? (NS.Assets.getImage('ui', chefHomeKey) || NS.Assets.getImage('ui', 'chef_girl')) : null;
    if (chefHomeImg) Art.drawImageContain(ctx, chefHomeImg, 680, chefTopY + chefH * 0.5, 92, chefH);
    this.addHit('btn_home_chef', 634, chefTopY, 94, chefH);

    // Decluttered v1.12 Side Columns (Left: 攻略; Right: 扭蛋 + 更多福利 drawer — ALL 94x94!)
    var sideW = 94, sideH = 94;
    var sideY1 = Math.max(chefTopY + chefH + 14, Math.min(hl.dpsY - sideH * 2 - 28, Math.round(podY - sideH - 10)));
    var sideY2 = sideY1 + sideH + 16;

    // Left Column (x=22): Guide only for airy symmetry
    var guideNavImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_nav_guide') : null;
    Art.drawGuochaoButton(ctx, 22, sideY2, sideW, sideH, {
      theme: 'wood_sq', label: guideNavImg ? '' : '📖',
      subLabel: '攻略', subFont: 'bold 19px sans-serif',
      pressed: this.isPressed('btn_home_guide'),
      bounceScale: this.getBtnScale('btn_home_guide')
    });
    if (guideNavImg) Art.drawImageContain(ctx, guideNavImg, 69, sideY2 + 30, 46, 44);
    this.addHit('btn_home_guide', 22, sideY2, sideW, sideH);

    // Right Column (x=634): Gacha + More Welfare drawer (supply box / offline pot / rank)
    var gachaNavImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_nav_gacha') : null;
    Art.drawGuochaoButton(ctx, 634, sideY1, sideW, sideH, {
      theme: 'wood_sq', label: gachaNavImg ? '' : '🎰',
      subLabel: '扭蛋', subFont: 'bold 19px sans-serif',
      pressed: this.isPressed('btn_gacha'),
      bounceScale: this.getBtnScale('btn_gacha')
    });
    if (gachaNavImg) Art.drawImageContain(ctx, gachaNavImg, 681, sideY1 + 30, 46, 44);
    this.addHit('btn_gacha', 634, sideY1, sideW, sideH);
    if (dots.gacha) Art.drawRedDot(ctx, 720, sideY1 + 6, t);

    var hasMoreDot = Boolean(dots.supplyBox || potReady);
    var extSupplyImg = NS.Assets ? NS.Assets.getImage('ui', 'supply_box') : null;
    Art.drawGuochaoButton(ctx, 634, sideY2, sideW, sideH, {
      theme: 'wood_sq', label: extSupplyImg ? '' : '🎁',
      subLabel: '更多福利', subFont: 'bold 17px sans-serif',
      pressed: this.isPressed('btn_home_more_welfare'),
      bounceScale: this.getBtnScale('btn_home_more_welfare')
    });
    if (extSupplyImg) ctx.drawImage(extSupplyImg, 656, sideY2 + 6, 50, 46);
    this.addHit('btn_home_more_welfare', 634, sideY2, sideW, sideH);
    if (hasMoreDot) Art.drawRedDot(ctx, 720, sideY2 + 6, t);

    // DPS King Nine-Slice Banner directly below showcase
    var lvHist = (NS.Storage && NS.Storage.getLevelDpsHistory) ? NS.Storage.getLevelDpsHistory() : [];
    var latestRun = lvHist[0] || null;
    var mvpId = latestRun ? latestRun.mvpId : (top3[0] || 'food_01');
    var mvpName = latestRun ? latestRun.mvpName : ((Config.FOODS[mvpId] && Config.FOODS[mvpId].name) || '汉堡队长');
    var mvpTotalDmg = (fStats[mvpId] && fStats[mvpId].totalDmg) || 0;
    var dpsFrame = NS.Assets ? NS.Assets.getImage('ui', 'ui_dps_badge_frame') : null;
    var dpsY = hl.dpsY;
    if (dpsFrame) Art.drawNineSlice(ctx, dpsFrame, 152, dpsY, 446, hl.dpsH, 20);
    else Art.fillRoundRect(ctx, 152, dpsY, 446, hl.dpsH, 18, '#4A2C1D', '#FBBF24', 3);
    Art.fillRoundRect(ctx, 164, dpsY + 6, 422, 36, 12, 'rgba(34, 15, 6, 0.64)', null, 0);
    var dpsText = latestRun
      ? ('🔥 ' + latestRun.title + ' 输出王:' + mvpName + '(' + Art.formatCompactNum(latestRun.mvpDmg) + ') [榜单▶]')
      : (mvpTotalDmg > 0 ? ('🔥 输出王：' + mvpName + ' · ' + Art.formatCompactNum(mvpTotalDmg) + ' [榜单▶]') : ('🔥 输出王：' + mvpName + ' · 出战累计 [输出榜▶]'));
    Art.drawStrokedText(ctx, dpsText, 375, dpsY + 24, 'bold 18px sans-serif', '#FEF08A', '#2A1205', 4);
    this.addHit('btn_dps_board', 152, dpsY, 446, hl.dpsH);

    // Zone C Upper: Chapter Cassette Strip with ACCURATE per-chapter stars (<= 30!)
    var chY = hl.chY;
    var chStars = (NS.Storage && NS.Storage.getChapterStars) ? NS.Storage.getChapterStars(chIdx) : Math.min(30, NS.Storage.getTotalStars());
    var chFullStar = chStars >= 30;
    var chStarLabel = (chFullStar ? '👑 本章 ★ ' : '本章 ★ ') + chStars + ' / 30';
    var ribbonImg = NS.Assets ? NS.Assets.getImage('ui', 'home_banner_ribbon') : null;
    if (ribbonImg) {
      ctx.drawImage(ribbonImg, 96, chY - 6, 558, 102);
    } else {
      Art.fillRoundRect(ctx, 104, chY, 542, hl.chH, 22, '#FEF3C7', OUTLINE, 4);
    }
    Art.drawStrokedText(ctx, chCfg.name + ' · 装修+' + Math.round(NS.Storage.getGlobalDecorAtkBonus() * 100) + '%攻', 375, chY + 26, 'bold 21px sans-serif', '#FFFBEB', TEXT_STROKE, 4);
    Art.drawProgressBar25D(ctx, { x: 175, y: chY + 52, w: 400, h: 24, ratio: Math.min(1, chStars / 30), theme: 'star', time: t, label: chStarLabel, font: 'bold 18px sans-serif' });
    this.addHit('btn_chapter_ribbon', 104, chY, 542, hl.chH);

    Art.drawGuochaoButton(ctx, 24, chY + 10, 70, 70, { theme: 'arrow_l', pressed: this.isPressed('btn_home_ch_prev') });
    this.addHit('btn_home_ch_prev', 24, chY + 10, 70, 70);
    Art.drawGuochaoButton(ctx, 656, chY + 10, 70, 70, { theme: 'arrow_r', pressed: this.isPressed('btn_home_ch_next') });
    this.addHit('btn_home_ch_next', 656, chY + 10, 70, 70);

    // Zone C Lower: Unified Ornate Guochao Trio Battle Row (x=22..728, consistent double carved frames & aligned baselines!)
    var trioBaseY = hl.trioY;
    var trioH = hl.trioH;
    var wingY = hl.wingY;
    var wingW = 156, wingH = hl.wingH;
    var drawOrnateTrioCard = function (cx, cy, cw, ch, cTop, cMid, cBot, bevel, rimCol, innerRim, pressed, scale) {
      var sink = pressed ? 3 : 0;
      ctx.save();
      ctx.translate(cx + cw * 0.5, cy + ch * 0.5 + sink);
      ctx.scale(scale, scale);
      Art.fillRoundRect(ctx, -cw * 0.5, -ch * 0.5 + 6, cw, ch, 24, bevel, null, 0);
      var cg = ctx.createLinearGradient(0, -ch * 0.5, 0, ch * 0.5);
      cg.addColorStop(0, cTop);
      cg.addColorStop(0.55, cMid);
      cg.addColorStop(1, cBot);
      Art.fillRoundRect(ctx, -cw * 0.5, -ch * 0.5, cw, ch, 24, cg, rimCol, 4);
      Art.roundRectPath(ctx, -cw * 0.5 + 5, -ch * 0.5 + 5, cw - 10, ch - 10, 19);
      ctx.strokeStyle = innerRim; ctx.lineWidth = 2; ctx.stroke();
      Art.fillRoundRect(ctx, -cw * 0.5 + 10, -ch * 0.5 + 6, cw - 20, Math.round(ch * 0.28), 14, 'rgba(255, 255, 255, 0.20)', null, 0);
      // Four carved golden corner studs for unified guochao trim
      ctx.fillStyle = '#FEF08A';
      var studPts = [[-cw * 0.5 + 13, -ch * 0.5 + 13], [cw * 0.5 - 13, -ch * 0.5 + 13], [-cw * 0.5 + 13, ch * 0.5 - 13], [cw * 0.5 - 13, ch * 0.5 - 13]];
      for (var si = 0; si < 4; si++) {
        ctx.beginPath(); ctx.arc(studPts[si][0], studPts[si][1], 2.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };

    // Left Wing Card: 选关 (warm azure-gold carved frame)
    var lvPressed = this.isPressed('btn_level_select');
    var lvBounce = lvPressed ? 0.95 : this.getBtnScale('btn_level_select');
    var lvSink = lvPressed ? 3 : 0;
    drawOrnateTrioCard(22, wingY, wingW, wingH, '#0EA5E9', '#0369A1', '#0C4A6E', '#082F49', '#FACC15', 'rgba(254, 240, 138, 0.55)', lvPressed, lvBounce);
    ctx.save();
    ctx.translate(22 + wingW * 0.5, wingY + wingH * 0.5 + lvSink);
    ctx.scale(lvBounce, lvBounce);
    var extStarChest = NS.Assets ? NS.Assets.getImage('ui', 'star_chest') : null;
    if (extStarChest) Art.drawImageContain(ctx, extStarChest, 0, -wingH * 0.5 + 30, 42, 42);
    else Art.drawStrokedText(ctx, '🗺️', 0, -wingH * 0.5 + 30, 'bold 30px sans-serif', '#FEF08A', '#082F49', 3);
    Art.drawStrokedText(ctx, '选关', 0, -wingH * 0.5 + 66, 'bold 24px sans-serif', '#FFFBEB', '#2A1205', 4);
    Art.drawStrokedText(ctx, '进度 ' + Math.min(80, save.unlockedLevel) + '/80', 0, -wingH * 0.5 + 96, 'bold 18px sans-serif', '#FEF08A', '#2A1205', 3);
    ctx.restore();
    this.addHit('btn_level_select', 22, wingY, wingW, wingH);
    if (dots.starChest) Art.drawRedDot(ctx, 166, wingY + 10, t);

    // Center Super Primary Battle Button (emerald-gold carved frame, aligned on same Trio row)
    var chStartLv = (chIdx - 1) * 10 + 1;
    var chMaxLv = chIdx * 10;
    var isChUnlocked = save.unlockedLevel >= chStartLv;
    var targetPlayLv = isChUnlocked ? Math.min(save.unlockedLevel, chMaxLv) : chStartLv;
    var playLabel = isChUnlocked ? ('开始守夜 · 第' + targetPlayLv + '关') : ('🔒 通关第' + (chStartLv - 1) + '关解锁');
    var playImg = NS.Assets ? NS.Assets.getImage('ui', 'home_btn_play') : null;
    var playPressed = this.isPressed('btn_start_current');
    var playPulse = playPressed ? 0.94 : (1 + Math.sin(t * 2.6) * 0.012);
    var playSink = playPressed ? 3 : 0;
    if (isChUnlocked) {
      drawOrnateTrioCard(192, trioBaseY, 366, trioH, '#22C55E', '#15803D', '#14532D', '#052E16', '#FACC15', 'rgba(254, 240, 138, 0.72)', playPressed, playPulse);
    } else {
      drawOrnateTrioCard(192, trioBaseY, 366, trioH, '#F59E0B', '#B45309', '#78350F', '#451A03', '#FDE047', 'rgba(254, 240, 138, 0.62)', playPressed, playPulse);
    }
    ctx.save();
    ctx.translate(375, trioBaseY + trioH * 0.5 + playSink);
    ctx.scale(playPulse, playPulse);
    if (playImg && isChUnlocked) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.drawImage(playImg, -172, -56, 344, 112);
      ctx.restore();
    }
    Art.drawStrokedText(ctx, playLabel, 0, -10, 'bold 28px sans-serif', '#FFFBEB', '#1A0B04', 5.5);
    Art.drawStrokedText(ctx, isChUnlocked ? ('点击即刻出战 · 守护5份夜宵') : ('先通关上一章即可开启'), 0, 28, 'bold 18px sans-serif', '#FEF08A', '#1A0B04', 3.5);
    ctx.restore();
    this.addHit('btn_start_current', 192, trioBaseY, 366, trioH);
    if ((save.unlockedLevel || 1) === 1 && NS.Storage.getTotalStars() === 0 && isChUnlocked) {
      var nbBob = Math.sin(t * 5.2) * 2.5;
      var nbX = 434, nbY = trioBaseY + 6 + nbBob, nbW = 114, nbH = 26;
      ctx.save();
      Art.fillRoundRect(ctx, nbX, nbY, nbW, nbH, 12, 'rgba(220, 38, 38, 0.94)', '#FEF08A', 2.2);
      Art.drawStrokedText(ctx, '新手开局 ▶', nbX + nbW * 0.5, nbY + nbH * 0.5, 'bold 16px sans-serif', '#FEF08A', '#2A1205', 2.4);
      ctx.restore();
      this._lastNewbieBadgeRect = { x: nbX, y: nbY, w: nbW, h: nbH };
    } else {
      this._lastNewbieBadgeRect = null;
    }

    // Right Wing Card: 无尽 (crimson-purple gold carved frame)
    var enPressed = this.isPressed('btn_start_endless');
    var enBounce = enPressed ? 0.95 : this.getBtnScale('btn_start_endless');
    var enSink = enPressed ? 3 : 0;
    drawOrnateTrioCard(572, wingY, wingW, wingH, '#7C3AED', '#5B21B6', '#3B0764', '#1E1B4B', '#FACC15', 'rgba(254, 240, 138, 0.55)', enPressed, enBounce);
    ctx.save();
    ctx.translate(572 + wingW * 0.5, wingY + wingH * 0.5 + enSink);
    ctx.scale(enBounce, enBounce);
    if (quality !== 'low') {
      var stPts = [[-54, -36], [52, -32], [-46, 8], [56, 14]];
      ctx.fillStyle = '#FEF08A';
      for (var sti = 0; sti < stPts.length; sti++) {
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 2.5 + sti * 1.4);
        ctx.beginPath(); ctx.arc(stPts[sti][0], stPts[sti][1], 2.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    Art.drawStrokedText(ctx, '🌙', 0, -wingH * 0.5 + 30, 'bold 30px sans-serif', '#FDE047', '#1E1B4B', 3);
    Art.drawStrokedText(ctx, '无尽', 0, -wingH * 0.5 + 66, 'bold 24px sans-serif', '#FFFBEB', '#2A1205', 4);
    Art.drawStrokedText(ctx, '最高第' + (save.endlessBestWave || 0) + '波', 0, -wingH * 0.5 + 96, 'bold 18px sans-serif', '#E9D5FF', '#2A1205', 3);
    ctx.restore();
    this.addHit('btn_start_endless', 572, wingY, wingW, wingH);

    // Bottom Dock Bar ALWAYS flush to safeBottomY - 122 (6 seamless 125px tabs, zero deadzone, zero clip!)
    var dockH = hl.dockH;
    var dockImg = NS.Assets ? NS.Assets.getImage('ui', 'home_dock_bar') : null;
    if (dockImg) {
      ctx.drawImage(dockImg, 8, dockY, W - 16, dockH);
    } else {
      Art.fillRoundRect(ctx, 12, dockY + 2, W - 24, dockH - 4, 22, '#4A2C1D', '#F59E0B', 4);
    }
    // Extend warm dark wood below safeBottomY down to vp.viewBottom (Home Indicator area) so no raw gap shows
    if (vp.viewBottom > dockY + dockH) {
      ctx.fillStyle = '#2B160B';
      ctx.fillRect(vp.viewLeft, dockY + dockH, vp.viewW, vp.viewBottom - (dockY + dockH));
    }
    var navs = [
      { id: 'btn_codex', label: '图鉴', icon: '📖', imgKey: 'icon_nav_codex', dot: dots.codex },
      { id: 'btn_decor', label: '厨房', icon: '🏠', imgKey: 'icon_nav_kitchen', dot: dots.decor },
      { id: 'btn_shop', label: '集市', icon: '🏮', imgKey: 'icon_nav_shop', dot: dots.shop },
      { id: 'btn_daily', label: '每日', icon: '📅', imgKey: 'icon_nav_daily', dot: dots.daily !== undefined ? dots.daily : !save.daily.completed },
      { id: 'btn_signin', label: '签到', icon: '🎁', imgKey: 'icon_nav_checkin', dot: dots.signin },
      { id: 'btn_achieve', label: '成就', icon: '🏆', imgKey: 'icon_nav_achieve', dot: dots.achieve }
    ];
    var tabW = W / navs.length; // exact 125px per tab across 750px width (0 deadzone, 0 drift)
    var dockHitH = dockH + 6;
    for (var i = 0; i < navs.length; i++) {
      var tabX = i * tabW;
      var cx = tabX + tabW * 0.5;
      var n = navs[i];
      var navImg = NS.Assets ? NS.Assets.getImage('ui', n.imgKey) : null;
      var nDy = this.isPressed(n.id) ? 3 : 0;
      if (navImg) {
        ctx.drawImage(navImg, Math.round(cx - 30), dockY + 8 + nDy, 60, 60);
        Art.drawStrokedText(ctx, n.label, cx, dockY + 84 + nDy, 'bold 21px sans-serif', '#FFFBEB', TEXT_STROKE, 4);
      } else {
        Art.drawCandyButton(ctx, Math.round(tabX + 10), dockY + 8, Math.round(tabW - 20), 102, {
          label: n.icon, subLabel: n.label, font: 'bold 26px sans-serif', subFont: 'bold 21px sans-serif',
          topColor: '#F59E0B', botColor: '#D97706', bevelColor: '#78350F', radius: 20, pressed: this.isPressed(n.id)
        });
      }
      this.addHit(n.id, tabX, dockY - 6, tabW, dockHitH);
      if (n.dot) Art.drawRedDot(ctx, Math.round(cx + 26), dockY + 10, t);
    }

    // Top-most Z-index speech bubbles (btn_chef_open_guide strictly drawn LAST, clear of all buttons & heroes!)
    if (Art.drawSpeechBubble) {
      var hasChefTip = Boolean(state.chefSpeech && state.chefSpeech.timer > 0);
      var spText = hasChefTip
        ? ('💡 ' + state.chefSpeech.text)
        : ((state.homeHeroSpeech && state.homeHeroSpeech.timer > 0) ? state.homeHeroSpeech.text : '点我查看厨房攻略~');
      var bubY = chefTopY + 24;
      var bRect = Art.drawSpeechBubble(ctx, 624, bubY, spText, 1, { maxWidth: 224, minTop: hl.stageTopY + 4, font: 'bold 18px sans-serif' });
      this._lastHomeBubbleRect = bRect;
      if (hasChefTip) {
        var cgBtnY = Math.min(sideY1 - 48, Math.max((bRect ? (bRect.by + bRect.bh + 6) : (chefTopY + 52)), chefTopY + 52));
        Art.fillRoundRect(ctx, 502, cgBtnY, 118, 38, 10, '#78350F', '#FACC15', 2.2);
        Art.drawStrokedText(ctx, '完整攻略 ▶', 561, cgBtnY + 19, 'bold 18px sans-serif', '#FEF08A', TEXT_STROKE, 2.5);
        this.addHit('btn_chef_open_guide', 502, cgBtnY, 118, 42);
      }
    }
  };

  Renderer.prototype._drawSubpageBackdrop = function (ctx, title, fallbackHeaderColor) {
    var vp = getViewport();
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0, capsuleLeft: 750 };
    var hdr = this.getSubpageHeaderRect(vp, insets);
    var hasCap = hdr.hasCap;
    var tavernBg = NS.Assets ? NS.Assets.getImage('bg', 'bg_subpage_tavern') : null;
    var woodHdr = NS.Assets ? NS.Assets.getImage('ui', 'ui_header_wood') : null;
    ctx.fillStyle = '#3B2214';
    ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    if (tavernBg) {
      if (Art.drawImageCover) Art.drawImageCover(ctx, tavernBg, vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
      else ctx.drawImage(tavernBg, vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
      ctx.fillStyle = 'rgba(28, 14, 6, 0.24)';
      ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    }
    if (vp.viewTop < hdr.topY) {
      var topWoodG = Art.getCachedLinearGradient
        ? Art.getCachedLinearGradient(ctx, 'subpage_topwood_' + Math.round(vp.viewTop) + '_' + hdr.topY, 0, vp.viewTop, 0, hdr.topY + 4, [
            [0, '#2A1409'],
            [1, '#4A2511']
          ])
        : '#2A1409';
      ctx.fillStyle = topWoodG;
      ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, hdr.topY - vp.viewTop + 4);
    }
    if (woodHdr) {
      ctx.drawImage(woodHdr, vp.viewLeft, hdr.topY, vp.viewW, hdr.height);
    } else {
      Art.fillRoundRect(ctx, vp.viewLeft, hdr.topY, vp.viewW, hdr.height, 0, fallbackHeaderColor || '#92400E', OUTLINE, 4);
    }
    var titleX = hasCap ? Math.min(335, Math.round((140 + ((insets.capsuleLeft || 550) - 10)) * 0.5)) : 375;
    Art.drawStrokedText(ctx, title, titleX, hdr.topY + 42, hasCap ? 'bold 28px sans-serif' : 'bold 33px sans-serif', '#FEF3C7', TEXT_STROKE, 5);
    Art.drawCandyButton(ctx, 20, hdr.topY + 15, 116, 54, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FEF3C7', botColor: '#FDE68A', bevelColor: '#78350F', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_back_home') });
    this.addHit('btn_back_home', 20, hdr.topY + 15, 116, 54);
  };

  Renderer.prototype._drawScrollPanel = function (ctx, x, y, w, h, fallbackBg) {
    var scrollImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_panel_scroll') : null;
    if (scrollImg) {
      ctx.drawImage(scrollImg, x - 10, y - 10, w + 20, h + 20);
    } else {
      Art.fillRoundRect(ctx, x, y, w, h, 28, fallbackBg || '#FEF3C7', OUTLINE, 5);
    }
  };

  Renderer.prototype._drawScrollHeader = function (ctx, title, y, font, opts) {
    var hx = SCROLL_INNER.x + 8;
    var hw = SCROLL_INNER.w - 16;
    var hdrImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_guide_header') : null;
    if (hdrImg) ctx.drawImage(hdrImg, hx, y, hw, 56);
    else Art.fillRoundRect(ctx, hx, y, hw, 56, 16, '#B91C1C', '#FACC15', 3);
    var useFont = font || 'bold 26px sans-serif';
    if (opts && opts.vectorIcon && Art.drawUiVectorIcon) {
      ctx.save();
      ctx.font = useFont;
      var tw = (ctx.measureText && ctx.measureText(title).width) || title.length * 24;
      ctx.restore();
      var iconSz = 24, gap = 8;
      var startX = 375 - (iconSz + gap + tw) * 0.5;
      Art.drawUiVectorIcon(ctx, opts.vectorIcon, startX + iconSz * 0.5, y + 28, iconSz, '#FFFBEB', '#2A1205');
      Art.drawStrokedText(ctx, title, startX + iconSz + gap + tw * 0.5, y + 28, useFont, '#FFFBEB', '#2A1205', 4.5);
    } else {
      Art.drawStrokedText(ctx, title, 375, y + 28, useFont, '#FFFBEB', '#2A1205', 4.5);
    }
  };

  // ==================== 8 CHAPTERS 80 LEVELS ====================
  Renderer.prototype._renderLevelSelect = function (ctx, state) {
    var ch = Math.max(1, Math.min(8, state.selectedChapter || 1));
    var save = state.save;
    this._drawSubpageBackdrop(ctx, Config.CHAPTERS[ch - 1].name, Config.CHAPTERS[ch - 1].themeColor);

    var vpLs = getViewport();
    var hdrLs = this.getSubpageHeaderRect(vpLs, NS.Platform ? NS.Platform.getSafeInsets() : {});
    var tabBaseY = Math.max(126, hdrLs.bottomY + 8);
    // 8 chapter tabs (2 rows x 4 cols)
    for (var t = 0; t < Config.CHAPTERS.length; t++) {
      var chItem = Config.CHAPTERS[t];
      var colT = t % 4, rowT = Math.floor(t / 4);
      var tx = 20 + colT * 180;
      var ty = tabBaseY + rowT * 48;
      var active = chItem.id === ch;
      Art.drawGuochaoButton(ctx, tx, ty, 170, 44, {
        theme: active ? 'gold' : 'wood_pill',
        label: chItem.id + '.' + chItem.shortName,
        font: 'bold 18px sans-serif',
        textColor: active ? '#FFFBEB' : '#4A2C1D',
        lightStyle: !active,
        pressed: this.isPressed('btn_tab_chapter', chItem.id)
      });
      this.addHit('btn_tab_chapter', tx, ty, 170, 44, chItem.id);
    }

    var startLv = (ch - 1) * 10 + 1;
    var totalStars = NS.Storage ? NS.Storage.getTotalStars() : 0;
    var chests = Config.STAR_CHESTS || [];
    var chestImgKeys = ['ui_chest_bronze', 'ui_chest_silver', 'ui_chest_gold'];
    var chestBarY = tabBaseY + 98;
    Art.fillRoundRect(ctx, 28, chestBarY, 694, 74, 18, 'rgba(68, 36, 18, 0.88)', '#D97706', 3.5);
    Art.drawProgressBar25D(ctx, { x: 138, y: chestBarY + 54, w: 562, h: 12, ratio: Math.min(1, totalStars / 30), theme: 'star', time: this.time });
    Art.drawStrokedText(ctx, '★ ' + totalStars, 78, chestBarY + 36, 'bold 24px sans-serif', '#FACC15', TEXT_STROKE, 3);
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
        ctx.beginPath(); ctx.ellipse(scx + 87, chestBarY + 27, 84, 24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      Art.drawCandyButton(ctx, scx, chestBarY + 6, 174, 44, {
        label: claimed ? ('✅ ' + chest.label) : (ready ? ((chestSprite ? '    领' : '🎁 领') + chest.label) : ('🔒 ' + chest.label)),
        font: 'bold 16px sans-serif',
        topColor: claimed ? '#6B7280' : (ready ? '#FACC15' : '#FEF3C7'),
        botColor: claimed ? '#4B5563' : (ready ? '#EA580C' : '#D97706'),
        bevelColor: '#4A2C1D',
        textColor: claimed || ready ? '#FFFFFF' : '#4A2C1D',
        radius: 14
      });
      if (chestSprite && !claimed) Art.drawImageContain(ctx, chestSprite, scx + 22, chestBarY + 28, 30, 30);
      if (!claimed) this.addHit('btn_star_chest', cx, chestBarY + 6, 174, 44, chest.id);
    }

    var heroHint = (NS.Storage && NS.Storage.getNextHeroUnlockHint) ? NS.Storage.getNextHeroUnlockHint(save) : null;
    var hintOffset = 0;
    if (heroHint) {
      var hintY = chestBarY + 80;
      Art.fillRoundRect(ctx, 28, hintY, 694, 34, 12, 'rgba(120, 53, 15, 0.90)', '#FACC15', 2.2);
      Art.drawStrokedText(ctx, '🎯 再过 ' + heroHint.remainLevels + ' 关解锁新英雄：【' + heroHint.foodName + '】！', 375, hintY + 17, 'bold 18px sans-serif', '#FEF08A', TEXT_STROKE, 2.8);
      hintOffset = 40;
    }

    var cardOpenImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_card_level_open') : null;
    var cardBossImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_card_level_boss') : null;
    var cardLockImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_card_level_lock') : null;
    var cardW = 324, cardH = heroHint ? 142 : 150, startX = 36, startY = tabBaseY + 184 + hintOffset, gapX = 30, gapY = heroHint ? 10 : 14;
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
        Art.fillRoundRect(ctx, x, y, cardW, cardH, 20, unlocked ? (lv.hasBoss ? '#FEE2E2' : '#FEF3C7') : '#57534E', unlocked ? OUTLINE : '#292524', 4.5);
      }
      if (!unlocked) {
        Art.fillRoundRect(ctx, x + 4, y + 4, cardW - 8, cardH - 8, 18, 'rgba(24, 12, 6, 0.52)', null, 0);
      }
      Art.drawStrokedText(ctx, (lv.hasBoss ? '👑 ' : '') + lv.name, x + cardW * 0.5 + (lv.hasBoss ? 4 : 0), y + (lv.hasBoss ? 48 : 38), lv.hasBoss ? 'bold 19px sans-serif' : 'bold 23px sans-serif', unlocked ? (lv.hasBoss ? '#FFFBEB' : '#4A2C1D') : '#FFFBEB', unlocked && !lv.hasBoss ? null : '#1C1917', unlocked && !lv.hasBoss ? 0 : 4.2);
      if (lv.hasBoss && unlocked) {
        Art.fillRoundRect(ctx, x + 22, y + 65, cardW - 44, 34, 10, 'rgba(42, 18, 6, 0.82)', null, 0);
      }
      Art.drawWrappedText(ctx, lv.hint, x + cardW * 0.5, y + (lv.hasBoss ? 82 : 78), cardW - 46, 21, 'bold 18px sans-serif', unlocked ? (lv.hasBoss ? '#FEF08A' : '#4A2C1D') : '#FDE68A', 'center', false, unlocked ? null : '#1C1917', unlocked ? 0 : 3.2);
      var starStr = '';
      for (var s = 0; s < 3; s++) starStr += s < stars ? '★' : '☆';
      Art.drawStrokedText(ctx, unlocked ? starStr : ('🔒 通关第' + Math.max(1, lv.id - 1) + '关解锁'), x + cardW * 0.5, y + 122, unlocked ? 'bold 22px sans-serif' : 'bold 18px sans-serif', unlocked ? '#FACC15' : '#FEF08A', '#1A0B04', unlocked ? 3.4 : 3.6);
      if (unlocked && save.levelAllClear && save.levelAllClear[lv.id]) {
        Art.fillRoundRect(ctx, x + cardW - 64, y + 104, 52, 26, 8, '#78350F', '#FACC15', 2);
        Art.drawStrokedText(ctx, '🏆全清', x + cardW - 38, y + 117, 'bold 16px sans-serif', '#FEF08A', null, 0);
      }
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
    var hdr = this.getSubpageHeaderRect(vp, insets);
    var hasCap = hdr.hasCap;
    var codexDots = NS.Storage ? NS.Storage.getRedDots().codex : false;

    var tavernBg = NS.Assets ? NS.Assets.getImage('bg', 'bg_subpage_tavern') : null;
    var woodHdr = NS.Assets ? NS.Assets.getImage('ui', 'ui_header_wood') : null;
    ctx.fillStyle = '#2A1409';
    ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    if (tavernBg) {
      if (Art.drawImageCover) Art.drawImageCover(ctx, tavernBg, vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
      else ctx.drawImage(tavernBg, vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
      ctx.fillStyle = 'rgba(24, 12, 6, 0.28)';
      ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, vp.viewH);
    }
    if (vp.viewTop < hdr.topY) {
      var cTopWoodG = Art.getCachedLinearGradient
        ? Art.getCachedLinearGradient(ctx, 'codex_topwood_' + Math.round(vp.viewTop) + '_' + hdr.topY, 0, vp.viewTop, 0, hdr.topY + 4, [
            [0, '#2A1409'],
            [1, '#4A2511']
          ])
        : '#2A1409';
      ctx.fillStyle = cTopWoodG;
      ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, hdr.topY - vp.viewTop + 4);
    }
    if (woodHdr) {
      ctx.drawImage(woodHdr, vp.viewLeft, hdr.topY, vp.viewW, hdr.height);
    } else {
      Art.fillRoundRect(ctx, vp.viewLeft, hdr.topY, vp.viewW, hdr.height, 0, '#78350F', OUTLINE, 4);
    }
    Art.drawCandyButton(ctx, 20, hdr.topY + 15, 110, 54, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_back_home', 20, hdr.topY + 15, 110, 54);
    var titleX = hasCap ? (codexDots ? 258 : 330) : (codexDots ? 345 : 395);
    var titleFont = hasCap ? 'bold 26px sans-serif' : 'bold 34px sans-serif';
    Art.drawStrokedText(ctx, '深夜美食养成架', titleX, hdr.topY + 42, titleFont, '#FFFFFF', TEXT_STROKE, 4.5);
    if (codexDots) {
      var claimW = 148;
      var claimX = hasCap ? Math.min(560, insets.capsuleLeft - claimW - 14) : 574;
      Art.drawGuochaoButton(ctx, claimX, hdr.topY + 15, claimW, 54, { theme: 'jade', label: '一键领取', font: 'bold 20px sans-serif', btnKey: 'btn_codex_claim_all' });
      this.addHit('btn_codex_claim_all', claimX, hdr.topY + 15, claimW, 54);
    }

    var codexTabY = Math.max(126, hdr.bottomY + 8);
    var tabs = [{ k: 'foods', l: '美食军团 & 5皮肤 (18)' }, { k: 'enemies', l: '坏蛋赏金 & 5皮肤 (32)' }];
    for (var i = 0; i < tabs.length; i++) {
      var act = tab === tabs[i].k || (tabs[i].k === 'enemies' && tab === 'bosses');
      Art.drawCandyButton(ctx, 30 + i * 355, codexTabY, 335, 52, {
        label: tabs[i].l, font: 'bold 21px sans-serif',
        topColor: act ? '#F97316' : '#FFFFFF', botColor: act ? '#EA580C' : '#E2E8F0', bevelColor: '#7C2D12',
        textColor: act ? '#FFFFFF' : '#4A2C1D', lightStyle: !act
      });
      this.addHit('btn_codex_tab', 30 + i * 355, codexTabY, 335, 52, tabs[i].k);
    }

    var enemyRoster = (NS.Storage && NS.Storage.getEnemyRosterKeys) ? NS.Storage.getEnemyRosterKeys() : Config.ENEMY_CODEX_KEYS.concat(Config.BOSS_CODEX_KEYS);
    var keys = tab === 'foods' ? Object.keys(Config.FOODS) : (tab === 'bosses' ? Config.BOSS_CODEX_KEYS : enemyRoster);
    var selKey = state.codexSelected || keys[0];
    if (keys.indexOf(selKey) === -1) selKey = keys[0];

    var enemyPage = state.codexEnemyPage || 0;
    var foodPage = state.codexFoodPage || 0;
    var pageKeys = keys;
    var totalPages = 1;
    if (tab === 'foods') {
      totalPages = Math.max(1, Math.ceil(keys.length / 12));
      foodPage = Math.max(0, Math.min(totalPages - 1, foodPage));
      pageKeys = keys.slice(foodPage * 12, foodPage * 12 + 12);
    } else {
      totalPages = Math.max(1, Math.ceil(keys.length / 12));
      enemyPage = Math.max(0, Math.min(totalPages - 1, enemyPage));
      pageKeys = keys.slice(enemyPage * 12, enemyPage * 12 + 12);
    }

    var gridTopY = 238;
    var rowStep = 148;

    if (tab === 'foods') {
      // Warm Wood Bar Countertop + Lantern Glow above wooden shelves
      var barGrad = ctx.createLinearGradient(20, 182, 20, 366);
      barGrad.addColorStop(0, '#5C3419');
      barGrad.addColorStop(0.5, '#8A5026');
      barGrad.addColorStop(1, '#4A2812');
      Art.fillRoundRect(ctx, 20, 182, W - 40, 184, 22, barGrad, '#D97706', 4);
      var lGlow = ctx.createRadialGradient(366, 228, 16, 366, 246, 210);
      lGlow.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
      lGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.save(); ctx.fillStyle = lGlow; ctx.fillRect(24, 186, W - 48, 176); ctx.restore();
      var critBonusPct = NS.Storage && NS.Storage.getMetaCritDmgBonus ? Math.round(NS.Storage.getMetaCritDmgBonus() * 100) : 6;
      if (Art.drawChalkboard) Art.drawChalkboard(ctx, 44, 208, 160, 114, '暴击伤害', '+' + critBonusPct + '%');
      if (Art.drawChefMascot) Art.drawChefMascot(ctx, 366, 264, this.time);
      Art.fillRoundRect(ctx, 186, 322, 360, 42, 10, '#1D4ED8', OUTLINE, 3);
      Art.fillRoundRect(ctx, 196, 326, 340, 10, 4, '#60A5FA', null, 0);
      Art.drawStrokedText(ctx, '✨ 永久暴伤 +' + critBonusPct + '% · 已收录 ' + save.unlockedFoods.length + '/18', 366, 346, 'bold 17px sans-serif', '#FFFBEB', '#1E3A8A', 2.5);
      if (Art.drawSpeechBubble) Art.drawSpeechBubble(ctx, 578, 240, '点击角色开启3D赏析与换装！', 1, { maxWidth: 216 });

      // 4x3 Food Page Bar
      var hasPrevF = foodPage > 0;
      var hasNextF = foodPage < totalPages - 1;
      Art.drawGuochaoButton(ctx, 30, 374, 152, 44, { theme: 'wood_pill', label: '◀ 上一页', font: 'bold 17px sans-serif', textColor: '#4A2C1D', lightStyle: true, disabled: !hasPrevF });
      if (hasPrevF) this.addHit('btn_codex_food_page', 30, 374, 152, 44, foodPage - 1);
      Art.fillRoundRect(ctx, 192, 376, 366, 40, 14, 'rgba(42, 18, 6, 0.84)', '#F59E0B', 2.2);
      Art.drawStrokedText(ctx, '拥有食材:' + save.totalIngredients + ' · 第 ' + (foodPage + 1) + '/' + totalPages + ' 页', 375, 396, 'bold 20px sans-serif', '#FEF08A', '#2A1205', 3.5);
      Art.drawGuochaoButton(ctx, 568, 374, 152, 44, { theme: 'wood_pill', label: '下一页 ▶', font: 'bold 17px sans-serif', textColor: '#4A2C1D', lightStyle: true, disabled: !hasNextF });
      if (hasNextF) this.addHit('btn_codex_food_page', 568, 374, 152, 44, foodPage + 1);

      gridTopY = 432;
      rowStep = 150;
      if (!Art.drawWoodShelfBackdrop || !Art.drawWoodShelfBackdrop(ctx, 18, gridTopY - 12, W - 36, rowStep * 3 + 14)) {
        for (var sr = 0; sr < 3; sr++) {
          if (Art.drawWoodShelfTier) Art.drawWoodShelfTier(ctx, 18, gridTopY + sr * rowStep + 96, W - 36, 28);
        }
      }
    } else if (totalPages > 1) {
      var hasPrevPg = enemyPage > 0;
      var hasNextPg = enemyPage < totalPages - 1;
      Art.drawGuochaoButton(ctx, 30, 182, 160, 44, { theme: 'wood_pill', label: '◀ 上一页', font: 'bold 18px sans-serif', textColor: '#4A2C1D', lightStyle: true, disabled: !hasPrevPg });
      if (hasPrevPg) this.addHit('btn_codex_enemy_page', 30, 182, 160, 44, enemyPage - 1);
      Art.fillRoundRect(ctx, 198, 184, 354, 40, 14, 'rgba(42, 18, 6, 0.84)', '#F59E0B', 2.2);
      Art.drawStrokedText(ctx, '坏蛋花名册 · 第 ' + (enemyPage + 1) + '/' + totalPages + ' 页', 375, 204, 'bold 20px sans-serif', '#FEF08A', '#2A1205', 3.5);
      Art.drawGuochaoButton(ctx, 560, 182, 160, 44, { theme: 'wood_pill', label: '下一页 ▶', font: 'bold 18px sans-serif', textColor: '#4A2C1D', lightStyle: true, disabled: !hasNextPg });
      if (hasNextPg) this.addHit('btn_codex_enemy_page', 560, 182, 160, 44, enemyPage + 1);
      gridTopY = 238;
    }

    var wantedCardImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_bounty_wanted_card') : null;
    for (var idx = 0; idx < pageKeys.length; idx++) {
      var k = pageKeys[idx];
      var colsN = 4;
      var col = idx % colsN, row = Math.floor(idx / colsN);
      var cellW = 160, gapX = 16, startGX = 31;
      var eRowStep = 200;
      var x = startGX + col * (cellW + gapX);
      var y = gridTopY + row * (tab === 'foods' ? rowStep : eRowStep);
      var eInfo = Config.ENEMIES[k] || {};
      var unlocked = tab === 'foods'
        ? save.unlockedFoods.indexOf(k) !== -1
        : (eInfo.isBoss ? save.seenBosses.indexOf(k) !== -1 : save.seenEnemies.indexOf(k) !== -1);
      var isSel = k === selKey;

      if (tab === 'foods') {
        var cxFood = x + cellW * 0.5;
        if (isSel) Art.fillRoundRect(ctx, x, y - 4, cellW, 138, 16, 'rgba(250, 204, 21, 0.28)', '#FACC15', 3.5);
        if (Art.drawCeramicBowl) Art.drawCeramicBowl(ctx, cxFood, y + 84, 0.96);
        if (unlocked) {
          var mLv = NS.Storage && NS.Storage.getFoodMetaLevel ? NS.Storage.getFoodMetaLevel(k) : 1;
          var eqFSk = NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(k) : 'default';
          Art.drawFoodUnit(ctx, k, cxFood, y + 54, 0.92, Math.min(5, mLv), this.time, false, false, 'high', eqFSk);
          Art.fillRoundRect(ctx, x + cellW - 56, y, 52, 24, 8, '#7C3AED', '#FEF08A', 2);
          Art.drawStrokedText(ctx, eqFSk !== 'default' ? '3D·肤' : '3D', x + cellW - 30, y + 12, 'bold 16px sans-serif', '#FEF08A', null, 0);
          Art.fillRoundRect(ctx, x + 12, y + 104, cellW - 24, 26, 9, '#4A2C1D', isSel ? '#FACC15' : '#92400E', 2.2);
          Art.drawStrokedText(ctx, 'Lv' + mLv + ' ' + Config.FOODS[k].shortName, cxFood, y + 117, 'bold 18px sans-serif', '#FEF3C7', null, 0);
        } else {
          Art.drawStrokedText(ctx, '🔒', cxFood, y + 54, 'bold 28px sans-serif', '#78716C', null, 0);
          Art.fillRoundRect(ctx, x + 16, y + 104, cellW - 32, 26, 9, '#57534E', '#292524', 2);
          Art.drawStrokedText(ctx, '未解锁', cxFood, y + 117, 'bold 18px sans-serif', '#E7E5E4', null, 0);
        }
        this.addHit('btn_codex_pick', x, y, cellW, 138, k);
      } else {
        var cardEW = cellW;
        var cardEH = 186;
        if (unlocked) {
          Art.fillRoundRect(ctx, x, y, cardEW, cardEH, 16, isSel ? '#FEF3C7' : '#FFF8EB', isSel ? '#F97316' : '#92400E', isSel ? 4.5 : 3);
          var eqESk = NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(k) : 'default';
          Art.drawEnemy(ctx, { id: k, x: x + cardEW * 0.5, y: y + cardEH * 0.44, radius: eInfo.isBoss ? 34 : 26, walkPhase: this.time * 3, flying: eInfo.flying, isBoss: eInfo.isBoss, hideHpBar: true, hp: 100, maxHp: 100, shield: 0, carryingSnackIdx: -1, skinId: eqESk }, this.time, eqESk);
          Art.fillRoundRect(ctx, x + cardEW - 56, y + 6, 52, 24, 8, '#0284C7', '#FEF08A', 2);
          Art.drawStrokedText(ctx, eqESk !== 'default' ? '3D·装' : '3D', x + cardEW - 30, y + 18, 'bold 16px sans-serif', '#FEF08A', null, 0);
          var eDispName = eInfo.name || k;
          Art.drawStrokedText(ctx, eDispName, x + cardEW * 0.5, y + cardEH - 22, eDispName.length >= 6 ? 'bold 16px sans-serif' : 'bold 18px sans-serif', '#4A2C1D', null, 0);
        } else {
          if (wantedCardImg) ctx.drawImage(wantedCardImg, x, y, cardEW, cardEH);
          else Art.fillRoundRect(ctx, x, y, cardEW, cardEH, 16, '#57534E', '#292524', 3);
          Art.drawStrokedText(ctx, '赏金通缉', x + cardEW * 0.5, y + 26, 'bold 18px sans-serif', '#FEF08A', '#2A1205', 3);
          Art.drawStrokedText(ctx, '?', x + cardEW * 0.5, y + cardEH * 0.48, 'bold 38px sans-serif', '#FDE68A', '#2A1205', 3.5);
          Art.drawStrokedText(ctx, '未遭遇', x + cardEW * 0.5, y + cardEH - 22, 'bold 18px sans-serif', '#E7E5E4', '#2A1205', 2.5);
        }
        this.addHit('btn_codex_pick', x, y, cardEW, cardEH, k);
      }
    }

    // Detail card
    var info = tab === 'foods' ? Config.FOODS[selKey] : Config.ENEMIES[selKey];
    var selUnlocked = tab === 'foods'
      ? save.unlockedFoods.indexOf(selKey) !== -1
      : ((info && info.isBoss) ? save.seenBosses.indexOf(selKey) !== -1 : save.seenEnemies.indexOf(selKey) !== -1);
    var cardY = tab === 'foods' ? 900 : 860;
    var cardH = tab === 'foods' ? 402 : 420;
    Art.fillRoundRect(ctx, 28, cardY, 694, cardH, 26, '#FFF6E3', '#92400E', 5);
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
          label: curMetaLv >= 10 ? '已满级' : ('升级 · ' + upCost + '🥩'),
          font: 'bold 19px sans-serif',
          textColor: canUp ? '#FFFBEB' : '#4A2C1D', lightStyle: !canUp
        });
        this.addHit('btn_codex_upgrade', 50, cardY + 276, 206, 74, selKey);

        Art.drawGuochaoButton(ctx, 272, cardY + 276, 210, 74, {
          theme: 'azure', label: '🔍 3D赏析·' + eqSkinName, font: 'bold 18px sans-serif'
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
          theme: 'azure', label: '🔍 3D赏析 · ' + eqSkinName, font: 'bold 21px sans-serif'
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
      theme: tab === 'decor' ? 'gold' : 'wood_pill', label: '厨房装修',
      font: 'bold 21px sans-serif', textColor: tab === 'decor' ? '#FFFBEB' : '#4A2C1D', lightStyle: tab !== 'decor'
    });
    this.addHit('btn_decor_tab', 90, 126, 270, 50, 'decor');
    Art.drawGuochaoButton(ctx, 390, 126, 270, 50, {
      theme: tab === 'talent' ? 'gold' : 'wood_pill', label: '厨师天赋',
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
      Art.drawCoinLabel(ctx, Art.formatCompactNum(dispCoins), 375, 254, { prefix: '拥有金币：', font: 'bold 21px sans-serif', fill: '#78350F', stroke: null, strokeWidth: 0, iconSize: 22 });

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
        if (isMax) {
          Art.drawStrokedText(ctx, '已达最高级', 200, ty + 148, 'bold 20px sans-serif', '#0369A1', null, 0, 'left');
        } else {
          Art.drawCoinLabel(ctx, String(cost), 200, ty + 148, { prefix: '升级消耗：', align: 'left', font: 'bold 20px sans-serif', fill: '#0369A1', stroke: null, strokeWidth: 0, iconSize: 22 });
        }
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
      var gState = NS.Storage && NS.Storage.getGachaState ? NS.Storage.getGachaState() : { untilPity: 5, freeRemaining: 1, adRemaining: 5 };
      Art.fillRoundRect(ctx, 28, 264, 694, 140, 22, '#3B2214', '#FACC15', 4);
      var gIconImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_nav_gacha') : null;
      if (gIconImg) Art.drawImageContain(ctx, gIconImg, 96, 334, 96, 96);
      else Art.drawStrokedText(ctx, '🎰', 96, 334, 'bold 46px sans-serif', '#FACC15', null, 0);
      Art.drawStrokedText(ctx, '深夜美食扭蛋机', 164, 300, 'bold 25px sans-serif', '#FEF08A', TEXT_STROKE, 3.5, 'left');
      Art.drawStrokedText(ctx, '免费+视频+金币 · 再扭 ' + gState.untilPity + ' 次必出完整皮肤！', 164, 338, 'bold 16px sans-serif', '#FFFBEB', null, 0, 'left');
      Art.drawStrokedText(ctx, '今日免费:' + gState.freeRemaining + ' | 视频免费:' + gState.adRemaining, 164, 370, 'bold 18px sans-serif', '#86EFAC', null, 0, 'left');
      Art.drawGuochaoButton(ctx, 520, 294, 184, 78, { theme: 'gold', label: '去扭蛋', font: 'bold 22px sans-serif', btnKey: 'btn_open_gacha' });
      this.addHit('btn_open_gacha', 520, 294, 184, 78);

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
        var cy = 418 + ii * 168;
        Art.fillRoundRect(ctx, 28, cy, 694, 152, 22, '#FFF8EB', '#92400E', 4);
        Art.drawRewardSlot(ctx, 44, cy + 12, 122, 128, { iconGroup: 'ui', iconKey: c.iconKey, valueLabel: c.val, isGold: c.isGold });
        Art.drawStrokedText(ctx, c.title, 184, cy + 46, 'bold 24px sans-serif', '#4A2C1D', null, 0, 'left');
        Art.drawWrappedText(ctx, c.desc, 344, cy + 98, 314, 24, 'bold 17px sans-serif', '#78350F');
        Art.drawGuochaoButton(ctx, 520, cy + 38, 184, 76, {
          theme: c.ready ? c.theme : 'wood_pill', label: c.btn, font: 'bold 20px sans-serif',
          textColor: c.ready ? '#FFFBEB' : '#6B7280', lightStyle: !c.ready
        });
        if (c.ready) this.addHit(c.id, 520, cy + 38, 184, 76);
      }
      Art.fillRoundRect(ctx, 48, 934, 654, 78, 20, 'rgba(68, 36, 18, 0.78)', '#D97706', 3);
      Art.drawStrokedText(ctx, '绿色纯粹试玩版 · 全部道具均可通过闯关与视频免费获取', 375, 973, 'bold 19px sans-serif', '#FEF3C7', null, 0);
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
    this._drawSubpageBackdrop(ctx, '每日任务与挑战', '#10B981');

    var vp = getViewport();
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : {};
    var hdr = this.getSubpageHeaderRect(vp, insets);
    var dqState = (NS.Storage && NS.Storage.getDailyQuestState) ? NS.Storage.getDailyQuestState() : { quests: [], allDone: false, chestClaimed: false, canClaimChest: false, chestCfg: { rewardLabel: '碎片×3+150币' } };

    // Top Panel: Daily 3-Step Light Quest Chain + Full-Attendance Chest
    var qTopY = Math.max(118, hdr.bottomY + 10);
    var qPanelH = 342;
    Art.fillRoundRect(ctx, 30, qTopY, 690, qPanelH, 22, 'rgba(58, 30, 14, 0.92)', '#F59E0B', 3.5);
    Art.drawStrokedText(ctx, '📋 今日 3 步轻任务（零点重置）', 52, qTopY + 34, 'bold 21px sans-serif', '#FEF08A', TEXT_STROKE, 3.2, 'left');

    var chestBtnX = 486, chestBtnY = qTopY + 12, chestBtnW = 218, chestBtnH = 44;
    var chestLbl = dqState.chestClaimed ? '✅ 全勤已领' : (dqState.canClaimChest ? '🎁 领全勤宝箱' : '🔒 全勤宝箱');
    Art.drawGuochaoButton(ctx, chestBtnX, chestBtnY, chestBtnW, chestBtnH, {
      theme: dqState.canClaimChest ? 'gold' : 'wood_pill',
      label: chestLbl,
      font: 'bold 18px sans-serif',
      textColor: dqState.canClaimChest ? '#FFFBEB' : '#E7E5E4',
      lightStyle: !dqState.canClaimChest,
      pressed: this.isPressed('btn_dq_chest')
    });
    if (dqState.canClaimChest) {
      this.addHit('btn_dq_chest', chestBtnX, chestBtnY, chestBtnW, chestBtnH);
      Art.drawRedDot(ctx, chestBtnX + chestBtnW - 6, chestBtnY + 6, this.time);
    }

    for (var qi = 0; qi < dqState.quests.length; qi++) {
      var q = dqState.quests[qi];
      var ry = qTopY + 66 + qi * 86;
      Art.fillRoundRect(ctx, 48, ry, 654, 74, 16, q.canClaim ? 'rgba(120, 53, 15, 0.95)' : 'rgba(255, 251, 235, 0.94)', q.canClaim ? '#FACC15' : '#D97706', q.canClaim ? 3 : 2.2);
      Art.drawStrokedText(ctx, q.cfg.title, 66, ry + 24, 'bold 19px sans-serif', q.canClaim ? '#FEF08A' : '#4A2C1D', q.canClaim ? TEXT_STROKE : null, q.canClaim ? 2.5 : 0, 'left');
      Art.drawProgressBar25D(ctx, { x: 66, y: ry + 42, w: 300, h: 20, ratio: q.cur / Math.max(1, q.target), theme: q.done ? 'jade' : 'star', time: this.time, label: q.cur + ' / ' + q.target, font: 'bold 16px sans-serif' });
      Art.drawStrokedText(ctx, q.cfg.rewardLabel, 456, ry + 37, 'bold 18px sans-serif', q.canClaim ? '#FEF08A' : '#B45309', q.canClaim ? TEXT_STROKE : null, q.canClaim ? 2.2 : 0);

      var bX = 538, bY = ry + 13, bW = 148, bH = 48;
      var qBtnLbl = q.claimed ? '已领取' : (q.canClaim ? '领取' : '进行中');
      Art.drawGuochaoButton(ctx, bX, bY, bW, bH, {
        theme: q.canClaim ? 'jade' : 'wood_pill',
        label: qBtnLbl,
        font: 'bold 19px sans-serif',
        textColor: q.canClaim ? '#FFFBEB' : '#E7E5E4',
        lightStyle: !q.canClaim,
        disabled: !q.canClaim,
        pressed: this.isPressed('btn_dq_claim', q.cfg.id)
      });
      if (q.canClaim) this.addHit('btn_dq_claim', bX, bY, bW, bH, q.cfg.id);
    }

    // Bottom Panel: Daily Menu Challenge Board (compact, zero overlap)
    var boardY = qTopY + qPanelH + 14;
    var boardH = 610;
    var menuBoardImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_daily_menu_board') : null;
    if (menuBoardImg) {
      ctx.drawImage(menuBoardImg, 45, boardY, 660, boardH);
    } else {
      Art.fillRoundRect(ctx, 55, boardY + 10, 640, boardH - 20, 28, '#14532D', '#92400E', 6);
    }
    Art.drawStrokedText(ctx, dCfg.name, 375, boardY + 108, 'bold 30px sans-serif', '#FACC15', TEXT_STROKE, 4);
    Art.drawStrokedText(ctx, '日期：' + dCfg.date + '（全服同种子）', 375, boardY + 148, 'bold 20px sans-serif', '#E2E8F0', null, 0);
    Art.drawWrappedText(ctx, dCfg.hint, 375, boardY + 194, 490, 28, 'bold 20px sans-serif', '#FEF3C7');
    Art.fillRoundRect(ctx, 115, boardY + 234, 520, 156, 20, 'rgba(15, 40, 24, 0.72)', '#FDE68A', 2.5);
    Art.drawRewardSlot(ctx, 145, boardY + 244, 134, 108, { iconGroup: 'ui', iconKey: 'icon_reward_coins_l', valueLabel: '×' + dCfg.rewardCoins });
    Art.drawRewardSlot(ctx, 308, boardY + 244, 134, 108, { iconGroup: 'ui', iconKey: 'icon_reward_ingredients', valueLabel: '×' + dCfg.rewardIngredients });
    Art.drawRewardSlot(ctx, 471, boardY + 244, 134, 108, { iconGroup: 'ui', iconKey: 'icon_reward_shards', valueLabel: '×' + dCfg.rewardShards, isGold: true });
    Art.drawStrokedText(ctx, save.daily.completed ? '今日状态：✅ 已通关（最快 ' + save.daily.bestTime + 's）' : '今日状态：未完成', 375, boardY + 372, 'bold 20px sans-serif', save.daily.completed ? '#4ADE80' : '#FCA5A5', null, 0);

    Art.drawCandyButton(ctx, 155, boardY + 412, 440, 86, {
      label: save.daily.completed ? '再次挑战' : '开始今日菜单',
      font: 'bold 28px sans-serif',
      topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D'
    });
    this.addHit('btn_daily_start', 155, boardY + 412, 440, 86);

    if (!save.daily.completed && NS.Ad.canWatch('AD_08')) {
      Art.drawCandyButton(ctx, 175, boardY + 514, 400, 74, {
        label: '🎬 看广告获取额外重试',
        font: 'bold 22px sans-serif',
        topColor: '#38BDF8', botColor: '#0284C7', bevelColor: '#0C4A6E'
      });
      this.addHit('btn_daily_retry_ad', 175, boardY + 514, 400, 74);
    }
  };

  Renderer.prototype._renderRank = function (ctx, state) {
    var list = (state && Array.isArray(state.cloudRankList) && state.cloudRankList.length > 0)
      ? state.cloudRankList
      : NS.Platform.getFriendRankList(state.save);
    var isCloudRank = Boolean(state && state.cloudRankSource === 'wx_cloud');
    this._drawSubpageBackdrop(ctx, '深夜守夜排行榜', '#F97316');

    Art.fillRoundRect(ctx, 36, 124, 678, 40, 12, 'rgba(68, 36, 18, 0.88)', '#D97706', 2.5);
    Art.drawStrokedText(ctx, isCloudRank ? '微信云端全服排行榜（实时更新）' : '本地电脑对手示例（接入微信/抖音真机后显示真实好友）', 375, 144, 'bold 17px sans-serif', '#FEF3C7', null, 0);

    this._drawScrollPanel(ctx, 48, 174, 654, 960, '#FFFBEB');
    this._drawScrollHeader(ctx, '🏆 深夜守夜榜', 202, 'bold 25px sans-serif');
    var rankMedals = ['ui_rank_gold', 'ui_rank_silver', 'ui_rank_bronze'];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var y = 272 + i * 144;
      Art.fillRoundRect(ctx, SCROLL_INNER.x, y, SCROLL_INNER.w, 128, 18, item.isSelf ? '#FEF08A' : '#FFF6E3', item.isSelf ? '#EA580C' : '#B45309', item.isSelf ? 4.5 : 3);
      var medalImg = (i < 3 && NS.Assets) ? NS.Assets.getImage('ui', rankMedals[i]) : null;
      if (medalImg) {
        Art.drawImageContain(ctx, medalImg, SCROLL_INNER.x + 38, y + 64, 58, 58);
      } else {
        Art.drawStrokedText(ctx, '#' + (i + 1), SCROLL_INNER.x + 38, y + 64, 'bold 28px sans-serif', '#F59E0B', TEXT_STROKE, 3.5);
      }
      Art.drawStrokedText(ctx, item.name + (item.title ? (' [' + item.title + ']') : ''), SCROLL_INNER.x + 78, y + 42, 'bold 18px sans-serif', '#4A2C1D', null, 0, 'left');
      Art.drawStrokedText(ctx, '主线：第' + item.level + '关  |  无尽：第' + item.endless + '波', SCROLL_INNER.x + 78, y + 84, 'bold 16px sans-serif', '#78350F', null, 0, 'left');
      if (item.tag) {
        Art.fillRoundRect(ctx, SCROLL_INNER.right - 108, y + 10, 98, 24, 8, item.isSelf ? '#DCFCE7' : '#FDE68A', null, 0);
        Art.drawStrokedText(ctx, item.tag, SCROLL_INNER.right - 59, y + 22, 'bold 16px sans-serif', item.isSelf ? '#166534' : '#78350F', null, 0);
      }
    }

    Art.drawGuochaoButton(ctx, 185, 1020, 380, 74, {
      theme: 'azure',
      label: '📢 喊好友一起守夜宵',
      font: 'bold 24px sans-serif',
      pressed: this.isPressed('btn_rank_share'),
      bounceScale: this.getBtnScale('btn_rank_share'),
      flashAlpha: this.getBtnFlash('btn_rank_share'),
      btnKey: 'btn_rank_share'
    });
    this.addHit('btn_rank_share', 185, 1020, 380, 74);
  };

  // ==================== BATTLE SCENE ====================
  Renderer.prototype._renderBattle = function (ctx, state) {
    var eng = state.engine;
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var quality = (state.save && state.save.settings.quality) || 'high';

    ctx.save();
    if (eng.slowMoTimer > 0 && eng.koFocus) {
      var zoomP = Math.sin(Math.min(1, 1 - eng.slowMoTimer / Math.max(0.01, eng.koFocus.maxTimer)) * Math.PI);
      var camSc = 1 + 0.12 * zoomP;
      ctx.translate(eng.koFocus.x, eng.koFocus.y);
      ctx.scale(camSc, camSc);
      ctx.translate(-eng.koFocus.x, -eng.koFocus.y);
    }
    if (eng.shakeTimer > 0) {
      var shDur = eng.shakeMaxDur || 0.25;
      var shDecay = Math.min(1, eng.shakeTimer / shDur);
      var shPulse = Math.cos((1 - shDecay) * Math.PI * 5);
      var shMag = (eng.shakeIntensity || 6) * shDecay;
      var sdx = eng.shakeDirX || 0;
      var sdy = eng.shakeDirY || 1;
      var perpX = -sdy;
      var perpY = sdx;
      var cross = Math.sin((1 - shDecay) * Math.PI * 9) * shMag * 0.14;
      ctx.translate(sdx * shMag * shPulse + perpX * cross, sdy * shMag * shPulse + perpY * cross);
    }

    var battleVp = getViewport();
    var battleInsets = NS.Platform ? NS.Platform.getSafeInsets() : {};
    var bLayout = this.getBattleLayout(battleVp, battleInsets, eng);

    // Layer 0: full-bleed cover background (unshifted & unscaled)
    Art.drawChapterBackgroundStatic(ctx, eng.chapter, quality, state.save ? state.save.decor : {}, eng.terrain);

    // Centered battleScale transform (all-device 16:9 / 3:4 / 19.5:9 / 20:9 / 21:9 adaptation)
    ctx.translate(375, bLayout.screenCenterY);
    ctx.scale(bLayout.battleScale, bLayout.battleScale);
    ctx.translate(-375, -bLayout.worldCenterY);

    var brokenEggMask = 0;
    if (eng.breakableProps && eng.breakableProps.length > 0) {
      for (var bmk = 0; bmk < eng.breakableProps.length; bmk++) {
        if (eng.breakableProps[bmk].broken) brokenEggMask |= (1 << bmk);
      }
    }
    if (Art.drawTerrainStageLayer) {
      Art.drawTerrainStageLayer(ctx, eng.chapter, this.time, quality, state.save ? state.save.decor : {}, eng.levelId, eng.terrain, 'w' + (eng.waveIndex || 0) + '_e' + brokenEggMask);
    }
    if (Art.drawWeatherParticles && eng.terrain && eng.terrain.weather) {
      Art.drawWeatherParticles(ctx, eng.terrain.weather, this.time, quality);
    }
    if (Art.drawBoilingBrothOverlay) {
      Art.drawBoilingBrothOverlay(ctx, eng.chapter, eng.wokHeiTimer > 0, this.time, quality);
    }
    Art.drawTerrainPathsAndObstacles(ctx, eng.chapter, this.time, eng.waveGuideTimer, quality, eng.terrain);
    if (Art.drawRoadsideHerbs) {
      Art.drawRoadsideHerbs(ctx, eng.terrain, eng.enemies, this.time, quality, eng.chapter);
    }
    if (eng.burnZones && eng.burnZones.length > 0) {
      ctx.save();
      for (var bz = 0; bz < eng.burnZones.length; bz++) {
        var bzn = eng.burnZones[bz];
        var bzAlpha = Math.min(0.75, bzn.timer / Math.max(0.1, Math.min(1.5, bzn.maxTimer)));
        ctx.globalAlpha = bzAlpha;
        var bzG = Art.getCachedRadialGradient
          ? Art.getCachedRadialGradient(ctx, 'burn_zone_' + Math.round(bzn.radius), 0, 0, 8, 0, 0, bzn.radius, [
              [0, 'rgba(254, 240, 138, 0.78)'],
              [0.5, 'rgba(249, 115, 22, 0.58)'],
              [1, 'rgba(220, 38, 38, 0)']
            ])
          : 'rgba(239, 68, 68, 0.45)';
        ctx.save();
        ctx.translate(bzn.x, bzn.y);
        ctx.scale(1, 0.72);
        ctx.fillStyle = bzG;
        ctx.beginPath(); ctx.arc(0, 0, bzn.radius, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    if (eng.breakableProps && eng.breakableProps.length > 0 && Art.drawBreakableProp) {
      for (var bp = 0; bp < eng.breakableProps.length; bp++) {
        if (!eng.breakableProps[bp].broken) {
          Art.drawBreakableProp(ctx, eng.breakableProps[bp], this.time, eng.focusedPropUid === eng.breakableProps[bp].uid);
        }
      }
    }
    if (Art.drawSpriteEffects) Art.drawSpriteEffects(ctx, eng.effects, 'ground');

    // v1.9.0: Draggable Slider Rail metallic track underneath the mobile plate
    if (eng.sliderRail && Art.drawSliderRail) {
      Art.drawSliderRail(ctx, eng.sliderRail, this.time, (state.drag && state.drag.active) ? state.drag.railHoverNode : -1);
    }

    // Layer 1: Strategic 6x7 Slots & Range Preview
    var activeDragUnit = (state.drag && state.drag.active && eng.cells[state.drag.fromIdx]) ? eng.cells[state.drag.fromIdx].unit : null;
    var canAffordSum = eng.canSummon ? eng.canSummon() : false;
    var isDragAct = Boolean(state.drag && state.drag.active);
    for (var i = 0; i < eng.cells.length; i++) {
      var cell = eng.cells[i];
      var rect = EngineMod.getCellRect(cell.row, cell.col);
      var isHover = Boolean(isDragAct && state.drag.hoverIdx === i);
      var dragUnit = isHover ? activeDragUnit : null;
      var canMergeHover = Boolean(dragUnit && cell.unit && cell.unit.id === dragUnit.id && cell.unit.level === dragUnit.level && cell.unit.level < 5);
      var isDragMergePartner = Boolean(activeDragUnit && cell.unit && i !== state.drag.fromIdx && cell.unit.id === activeDragUnit.id && cell.unit.level === activeDragUnit.level && cell.unit.level < 5);
      Art.drawGridCell3D(ctx, rect, cell, isHover, canMergeHover, this.time, eng.chapter, {
        canAffordSummon: canAffordSum,
        isMergePartner: eng.isCellMergeable ? eng.isCellMergeable(i) : false,
        isDragMergePartner: isDragMergePartner,
        isDragActive: isDragAct
      });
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
              Art.drawStrokedText(ctx, '✨+15%', nRect.x + nRect.w * 0.5, nRect.y + 16, 'bold 18px sans-serif', '#FCE7F3', TEXT_STROKE, 3);
              ctx.restore();
            }
          }
        }
        Art.drawRangePreview(ctx, previewX, previewY, uRange, terrain, this.time, uRoleCfg);
      }
    }

    // Synergy thin ground-layer links (strictly underneath foods; 0.6s pulse only on activation, NO constant 42px lighter star!)
    var synLinkImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_synergy_link') : null;
    var synPulse = eng.synergyPulseTimer > 0 ? Math.min(1, eng.synergyPulseTimer / 0.60) : 0;
    for (var s = 0; s < eng.synergyLinks.length; s++) {
      var link = eng.synergyLinks[s];
      var pA = EngineMod.getCellCenter(eng.cells[link.from].row, eng.cells[link.from].col);
      var pB = EngineMod.getCellCenter(eng.cells[link.to].row, eng.cells[link.to].col);
      ctx.save();
      ctx.strokeStyle = link.color || '#F59E0B';
      ctx.globalAlpha = synPulse > 0 ? (0.55 + 0.35 * synPulse) : 0.55;
      ctx.lineWidth = synPulse > 0 ? (3.5 + 3.0 * synPulse) : 3.5;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -this.time * 22;
      ctx.beginPath(); ctx.moveTo(pA.x, pA.y + 16); ctx.lineTo(pB.x, pB.y + 16); ctx.stroke();
      if (synPulse > 0 && synLinkImg && quality !== 'low') {
        ctx.globalAlpha = synPulse * 0.85;
        ctx.translate((pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5 + 16);
        var sSz = 30 + (1 - synPulse) * 26;
        ctx.drawImage(synLinkImg, -sSz * 0.5, -sSz * 0.5, sSz, sSz);
      }
      ctx.restore();
    }

    // Layer 2: Wooden Platter + 5 Mini Snack Icons + Foods + Enemies
    Art.drawSnackPlatter(ctx, eng.snacks, this.time, eng.chapter, bLayout.tacticalTopWorldY, battleVp);

    var wokAuraImg = (eng.wokHeiTimer > 0 && quality !== 'low' && NS.Assets) ? NS.Assets.getImage('vfx', 'vfx_wokhei_aura') : null;
    for (var uIdx = 0; uIdx < eng.cells.length; uIdx++) {
      var uCell = eng.cells[uIdx];
      var unit = uCell.unit;
      if (!unit) continue;
      if (state.drag && state.drag.active && state.drag.fromIdx === uIdx) continue;
      var center = EngineMod.getCellCenter(uCell.row, uCell.col);

      // v17: WokHei frenzy aura rendered strictly UNDERNEATH unit feet (flat perspective, NO lighter glare over face!)
      if (wokAuraImg) {
        ctx.save();
        ctx.globalAlpha = 0.38;
        ctx.translate(center.x, center.y + 24);
        ctx.scale(1, 0.45);
        ctx.rotate(this.time * 0.8 + uIdx);
        ctx.drawImage(wokAuraImg, -52, -52, 104, 104);
        ctx.restore();
      }

      if (unit.mergeAnim > 0.34 && unit.mergeFrom) {
        var gp = 1 - (unit.mergeAnim - 0.34) / 0.16;
        var gx = unit.mergeFrom.x + (center.x - unit.mergeFrom.x) * gp;
        var gy = unit.mergeFrom.y + (center.y - unit.mergeFrom.y) * gp;
        ctx.save();
        ctx.globalAlpha = 0.72 * (1 - gp * 0.4);
        Art.drawFoodUnit(ctx, unit.id, gx, gy - 6, 1.04, Math.max(1, unit.level - 1), this.time, false, false);
        ctx.restore();
      }

      var winHop = (eng.phase === 'WIN' && state.resultSeq && state.resultSeq.stage === 'fireworks')
        ? (-Math.abs(Math.sin(this.time * 9 + uIdx * 0.8)) * 18)
        : 0;
      unit.expr = eng.phase === 'WIN' ? 'victory' : (eng.wokHeiTimer > 0 ? 'frenzy' : (unit.attackAnim > 0 ? 'attack' : 'idle'));
      Art.drawFoodUnit(ctx, unit.id, center.x, center.y - 6 + winHop, 1.08, unit.level, this.time, unit, true, quality);
      if (unit.muzzleFlash > 0 && quality !== 'low') {
        var mAng = unit.aimAngle !== undefined ? unit.aimAngle : -Math.PI * 0.5;
        var mDur = unit.muzzleMaxDur || 0.07;
        Art.drawMuzzleFlash(ctx, center.x + Math.cos(mAng) * 36, center.y - 6 + Math.sin(mAng) * 36, 1 - unit.muzzleFlash / mDur, unit.muzzleScale || 1, unit.muzzleColor);
      }

      if (unit.stunTimer > 0) {
        var uDizzy = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_status_dizzy') : null;
        if (uDizzy) {
          ctx.save();
          ctx.translate(center.x, center.y - 50);
          ctx.rotate(this.time * 5);
          ctx.drawImage(uDizzy, -20, -13, 40, 26);
          ctx.restore();
        } else {
          Art.drawStrokedText(ctx, '💫晕', center.x, center.y - 46, 'bold 20px sans-serif', '#F43F5E', TEXT_STROKE, 3.5);
        }
      }
      if (unit.webTimer > 0) {
        var uWeb = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_enemy_web') : null;
        if (uWeb) ctx.drawImage(uWeb, center.x - 32, center.y - 34, 64, 64);
        else Art.drawStrokedText(ctx, '🕸️', center.x + 28, center.y - 36, 'bold 20px sans-serif', '#E2E8F0', null, 0);
      }
      if (eng.wokHeiTimer > 0 && quality !== 'low') {
        // 2~3 tiny rising edge embers outside character face silhouette
        ctx.save();
        for (var we = 0; we < 2; we++) {
          var side = we === 0 ? -38 : 38;
          var ePhase = (this.time * 2.1 + uIdx * 0.7 + we * 0.5) % 1;
          ctx.globalAlpha = (1 - ePhase) * 0.85;
          ctx.fillStyle = we === 0 ? '#FB923C' : '#FACC15';
          ctx.beginPath();
          ctx.arc(center.x + side + Math.sin(this.time * 6 + we) * 3, center.y + 8 - ePhase * 42, 3.2 * (1 - ePhase * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    for (var mIdx = 0; mIdx < eng.minions.length; mIdx++) {
      Art.drawMiniBun(ctx, eng.minions[mIdx], this.time);
    }

    if (eng.hazardTelegraphs && eng.hazardTelegraphs.length > 0 && Art.drawHazardTelegraph) {
      for (var hti = 0; hti < eng.hazardTelegraphs.length; hti++) {
        var htObj = eng.hazardTelegraphs[hti];
        var htCell = eng.cells[htObj.cellIdx];
        if (htCell && htCell.unit) {
          Art.drawHazardTelegraph(ctx, EngineMod.getCellRect(htCell.row, htCell.col), htObj, this.time);
        }
      }
    }

    for (var eIdx = 0; eIdx < eng.enemies.length; eIdx++) {
      var eCur = eng.enemies[eIdx];
      if (eCur.inTunnel) continue;
      eCur.isFocused = Boolean(eng.focusedEnemyUid && eng.focusedEnemyUid === eCur.uid);
      Art.drawEnemy(ctx, eCur, this.time);
    }

    if (terrain && terrain.tunnel && Art.drawTunnelArch) {
      Art.drawTunnelArch(ctx, terrain.tunnel, this.time);
    }

    for (var fIdx = 0; fIdx < eng.fleeingEnemies.length; fIdx++) {
      Art.drawFleeingEnemy(ctx, eng.fleeingEnemies[fIdx], this.time);
    }
    if (Art.drawBattleForegroundDepth) {
      Art.drawBattleForegroundDepth(ctx, eng.chapter, this.time, quality);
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
    if (Art.drawDebrisShards && eng.debris && eng.debris.length > 0) {
      Art.drawDebrisShards(ctx, eng.debris);
    }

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

    if (eng.waveWarningBubble && eng.waveWarningBubble.timer > 0 && eng.waveWarningBubble.gates) {
      var wwb = eng.waveWarningBubble;
      var wbAlpha = Math.min(1, wwb.timer / 0.5);
      var wbBob = Math.sin(this.time * 7) * 4;
      var wEnemyImg = (wwb.enemyType && NS.Assets) ? NS.Assets.getImage('enemies', wwb.enemyType) : null;
      ctx.save();
      ctx.globalAlpha = wbAlpha;
      for (var wgi = 0; wgi < wwb.gates.length; wgi++) {
        var gate = wwb.gates[wgi];
        var gPt = EngineMod.getCellCenter(gate[0], gate[1]);
        var bwW = wEnemyImg ? 186 : 162;
        var bx = Math.max(bwW * 0.5 + 8, Math.min(742 - bwW * 0.5, gPt.x));
        var by = Math.max(150, gPt.y - 42 + wbBob);
        Art.fillRoundRect(ctx, bx - bwW * 0.5, by - 18, bwW, 34, 12, 'rgba(30, 14, 6, 0.94)', wwb.color || '#FACC15', 2.8);
        if (wEnemyImg) {
          Art.drawImageContain(ctx, wEnemyImg, bx - bwW * 0.5 + 20, by - 1, 28, 28);
          Art.drawStrokedText(ctx, wwb.label || '⚠️ 来袭预警', bx + 14, by - 1, 'bold 18px sans-serif', '#FEF08A', '#2A1205', 2.5);
        } else {
          Art.drawStrokedText(ctx, wwb.label || '⚠️ 来袭预警', bx, by - 1, 'bold 18px sans-serif', '#FEF08A', '#2A1205', 2.5);
        }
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
        var fSize = Math.round((ft.isCrit ? ft.size * 1.15 : ft.size) * 1.15 * popScale);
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
          ctx.lineWidth = 4.5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.moveTo(ghostX, ghostY - 28); ctx.lineTo(state.drag.snapX, state.drag.snapY); ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.ellipse(state.drag.snapX, state.drag.snapY + 6, 62, 38, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = 0.90;
        Art.drawFoodUnit(ctx, dragCell.unit.id, ghostX, ghostY - 28, 1.12, dragCell.unit.level, this.time, false, true);
        ctx.restore();
      }
    }

    // Tutorial V14 world-space visual cues (drag trajectory, buff highlight, merge arrow, synergy pulse)
    if (eng.tutorialV14 && eng.tutorialV14.active && eng.phase === 'PLAYING') {
      var tv14 = eng.tutorialV14;
      var handImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_tutorial_hand') : null;
      if (tv14.step === 'drag_to_buff') {
        var cFrom = eng.cells[tv14.dragFromIdx];
        var cTo = eng.cells[tv14.dragToIdx];
        if (cFrom && cTo) {
          var pFrom = EngineMod.getCellCenter(cFrom.row, cFrom.col);
          var pTo = EngineMod.getCellCenter(cTo.row, cTo.col);
          ctx.save();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 4.5 + Math.sin(this.time * 6) * 1.5;
          ctx.beginPath(); ctx.ellipse(pTo.x, pTo.y + 8, 48, 30, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -this.time * 32;
          ctx.beginPath(); ctx.moveTo(pFrom.x, pFrom.y); ctx.lineTo(pTo.x, pTo.y); ctx.stroke();
          ctx.setLineDash([]);
          var dp = (this.time * 0.9) % 1;
          var hxT = pFrom.x + (pTo.x - pFrom.x) * dp;
          var hyT = pFrom.y + (pTo.y - pFrom.y) * dp;
          if (handImg) ctx.drawImage(handImg, hxT - 12, hyT - 6, 56, 56);
          else Art.drawStrokedText(ctx, '👆', hxT, hyT, 'bold 34px sans-serif', '#FFFBEB', TEXT_STROKE, 4);
          ctx.restore();
        }
      } else if (tv14.step === 'merge_drag') {
        var mPairs = eng.getMergeablePairs ? eng.getMergeablePairs() : [];
        if (mPairs.length > 0) {
          var mFrom = eng.cells[mPairs[0].from];
          var mTo = eng.cells[mPairs[0].to];
          if (mFrom && mTo) {
            var mpA = EngineMod.getCellCenter(mFrom.row, mFrom.col);
            var mpB = EngineMod.getCellCenter(mTo.row, mTo.col);
            var mpP = (this.time * 0.95) % 1;
            ctx.save();
            ctx.strokeStyle = '#FDE047';
            ctx.lineWidth = 5;
            ctx.setLineDash([8, 6]);
            ctx.lineDashOffset = -this.time * 34;
            ctx.beginPath(); ctx.moveTo(mpA.x, mpA.y); ctx.lineTo(mpB.x, mpB.y); ctx.stroke();
            ctx.setLineDash([]);
            var mhx = mpA.x + (mpB.x - mpA.x) * mpP;
            var mhy = mpA.y + (mpB.y - mpA.y) * mpP;
            if (handImg) ctx.drawImage(handImg, mhx - 12, mhy - 6, 56, 56);
            else Art.drawStrokedText(ctx, '👆', mhx, mhy, 'bold 34px sans-serif', '#FFFBEB', TEXT_STROKE, 4);
            ctx.restore();
          }
        }
      }
    }

    // Layer 4: Unshaken HUD & Modals (restore shake transform BEFORE HUD/modals!)
    ctx.restore();
    if (eng.wokHeiTimer > 0) {
      var wokSideAura = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_wokhei_aura') : null;
      var isCleanVfx = Art.isCleanVfxMode ? Art.isCleanVfxMode() : true;
      ctx.save();
      var pulseW = (isCleanVfx ? 0.24 : 0.35) + (isCleanVfx ? 0.10 : 0.22) * Math.sin(this.time * 8);
      if (wokSideAura && quality !== 'low' && !isCleanVfx) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.28 + 0.10 * Math.sin(this.time * 6);
        ctx.drawImage(wokSideAura, battleVp.viewLeft - 70, 380, 180, 360);
        ctx.drawImage(wokSideAura, battleVp.viewRight - 110, 380, 180, 360);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (quality === 'low') {
        ctx.strokeStyle = 'rgba(239, 68, 68, ' + pulseW.toFixed(2) + ')';
        ctx.lineWidth = 14;
        ctx.strokeRect(battleVp.viewLeft + 7, battleVp.viewTop + 7, battleVp.viewW - 14, battleVp.viewH - 14);
      } else {
        var vigW = ctx.createRadialGradient(W * 0.5, (battleVp.viewTop + battleVp.viewBottom) * 0.5, 250, W * 0.5, (battleVp.viewTop + battleVp.viewBottom) * 0.5, Math.max(battleVp.viewW, battleVp.viewH) * 0.62);
        vigW.addColorStop(0, 'rgba(249, 115, 22, 0)');
        vigW.addColorStop(0.75, 'rgba(249, 115, 22, ' + (pulseW * 0.36) + ')');
        vigW.addColorStop(1, 'rgba(220, 38, 38, ' + pulseW + ')');
        ctx.fillStyle = vigW;
        ctx.fillRect(battleVp.viewLeft, battleVp.viewTop, battleVp.viewW, battleVp.viewH);
      }
      ctx.restore();
    }
    if (eng.spatulaFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.min(0.62, (eng.spatulaFlashTimer / 0.08) * 0.62).toFixed(3) + ')';
      ctx.fillRect(battleVp.viewLeft, battleVp.viewTop, battleVp.viewW, battleVp.viewH);
      ctx.restore();
    }
    this._renderBattleHud(ctx, state);
  };

  Renderer.prototype._renderBattleHud = function (ctx, state) {
    var eng = state.engine;
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    var vp = getViewport();
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { top: 0, bottom: 0, capsuleBottom: 0, capsuleLeft: 750 };
    var layout = this.getBattleLayout(vp, insets, eng);
    var hudTopY = layout.hudTopY;
    var hudH = layout.hudBottomY;
    var dockTopY = layout.dockTopY;
    var dockBtnY = layout.dockBtnY;
    var dockBtnH = layout.dockBtnH;

    // Translucent warm-dark top fade gradient (NO solid white #FFFBEB slab!)
    var fadeBottom = hudH + 28;
    var topFade = Art.getCachedLinearGradient
      ? Art.getCachedLinearGradient(ctx, 'battle_top_fade_' + Math.round(vp.viewTop) + '_' + Math.round(fadeBottom), 0, vp.viewTop, 0, fadeBottom, [
          [0, 'rgba(28, 14, 6, 0.78)'],
          [0.72, 'rgba(28, 14, 6, 0.44)'],
          [1, 'rgba(28, 14, 6, 0)']
        ])
      : ctx.createLinearGradient(0, vp.viewTop, 0, fadeBottom);
    ctx.fillStyle = topFade;
    ctx.fillRect(vp.viewLeft, vp.viewTop, vp.viewW, fadeBottom - vp.viewTop);

    // Row 1 (strictly below WeChat capsule & wide service bar, h=48, 22~24px bold 4px stroke)
    var row1Y = hudTopY + 2;
    var isMuted = Boolean(state.save && state.save.settings && state.save.settings.muted);
    Art.fillRoundRect(ctx, 16, row1Y, 216, 48, 15, 'rgba(58, 30, 14, 0.90)', '#F59E0B', 2.8);
    var lvNameFont = (eng.levelCfg.name && eng.levelCfg.name.length > 7) ? 'bold 20px sans-serif' : 'bold 22px sans-serif';
    Art.drawStrokedText(ctx, eng.levelCfg.name, 124, row1Y + 24, lvNameFont, '#FEF3C7', '#2A1205', 4);

    Art.fillRoundRect(ctx, 238, row1Y, 168, 48, 15, 'rgba(120, 53, 15, 0.92)', '#FACC15', 2.8);
    Art.drawCoinLabel(ctx, Art.formatCompactNum(eng.gold), 322, row1Y + 24, { font: 'bold 24px sans-serif', fill: '#FEF08A', stroke: '#2A1205', strokeWidth: 4, iconSize: 26 });

    Art.drawIconMedallion(ctx, 418, row1Y + 1, 46, 44, {
      theme: 'wood',
      icon: isMuted ? '🔇' : '🔊',
      labelColor: isMuted ? '#FCA5A5' : '#86EFAC',
      font: 'bold 22px sans-serif',
      pressed: this.isPressed('btn_toggle_mute')
    });
    this.addHit('btn_toggle_mute', 418, row1Y + 1, 46, 44);

    var speedUnlocked = state.save && state.save.speed2xUnlocked;
    if (speedUnlocked) {
      Art.drawGuochaoButton(ctx, 470, row1Y, 130, 46, {
        theme: state.speed === 2 ? 'gold' : 'azure',
        label: state.speed + 'x 倍速',
        font: 'bold 22px sans-serif',
        textColor: '#FFFBEB',
        pressed: this.isPressed('btn_speed')
      });
    } else {
      Art.drawIconMedallion(ctx, 470, row1Y, 130, 46, {
        theme: 'dark_locked',
        icon: '🔒 2x',
        font: 'bold 22px sans-serif',
        labelColor: '#F3F4F6',
        pressed: this.isPressed('btn_speed')
      });
    }
    this.addHit('btn_speed', 470, row1Y, 130, 46);

    Art.drawGuochaoButton(ctx, 606, row1Y, 128, 48, {
      theme: 'wood_pill',
      vectorIcon: 'pause',
      iconSize: 18,
      label: '暂停',
      font: 'bold 22px sans-serif',
      textColor: '#FFFBEB',
      lightStyle: true,
      pressed: this.isPressed('btn_pause')
    });
    this.addHit('btn_pause', 606, row1Y, 128, 48);

    // Row 2: Dual-track Wave Progress (left) + WokHei Energy Bar (right), h=40
    var row2Y = hudTopY + 56;
    var track = eng.getWaveTrackState ? eng.getWaveTrackState() : { waveIndex: eng.waveIndex, totalWaves: 5, overallProgress: 0.2, maxPathRatio: 0, isDanger: false, hasBoss: false };
    var wbX = 16, wbY = row2Y, wbW = 350, wbH = 40;
    var wbFrame = NS.Assets ? NS.Assets.getImage('ui', 'wave_bar_frame') : null;
    var flagImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_wave_flag') : null;
    var crownImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_boss_crown') : null;
    var headImg = NS.Assets ? NS.Assets.getImage('ui', 'icon_enemy_head') : null;

    if (wbFrame) {
      ctx.drawImage(wbFrame, wbX, wbY, wbW, wbH);
    } else {
      Art.fillRoundRect(ctx, wbX, wbY, wbW, wbH, 14, '#2A1409', '#F59E0B', 2.5);
    }
    var fillW = Math.max(8, Math.round((wbW - 18) * track.overallProgress));
    Art.fillRoundRect(ctx, wbX + 9, wbY + 6, fillW, wbH - 17, 8, '#FACC15', null, 0);
    var proxW = Math.round((wbW - 18) * Math.max(0, Math.min(1, track.maxPathRatio)));
    if (proxW > 2) {
      Art.fillRoundRect(ctx, wbX + 9, wbY + wbH - 8, proxW, 5, 2, track.isDanger ? '#EF4444' : '#FB923C', null, 0);
    }
    for (var wf = 1; wf < track.totalWaves; wf++) {
      var fx = wbX + 9 + (wf / track.totalWaves) * (wbW - 18);
      if (flagImg) ctx.drawImage(flagImg, fx - 9, wbY - 2, 18, 20);
      else Art.drawStrokedText(ctx, '🚩', fx, wbY + 8, 'bold 18px sans-serif', '#FEF08A', null, 0);
    }
    var crScale = 1 + Math.sin(this.time * 4) * 0.1;
    ctx.save();
    ctx.translate(wbX + wbW - 14, wbY + wbH * 0.5);
    ctx.scale(crScale, crScale);
    if (crownImg) ctx.drawImage(crownImg, -13, -13, 26, 26);
    else Art.drawStrokedText(ctx, track.hasBoss ? '👑' : '🏁', 0, 0, 'bold 18px sans-serif', '#FACC15', null, 0);
    ctx.restore();
    var headRatio = Math.max(track.overallProgress, track.maxPathRatio);
    var hx = wbX + 14 + (wbW - 44) * headRatio + (track.isDanger ? Math.sin(this.time * 36) * 2 : 0);
    var hy = wbY + wbH * 0.5;
    if (track.isDanger) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, ' + (0.6 + 0.4 * Math.sin(this.time * 16)) + ')';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(hx, hy, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (headImg) ctx.drawImage(headImg, hx - 13, hy - 13, 26, 26);
    else Art.drawStrokedText(ctx, '🐭', hx, hy, 'bold 18px sans-serif', '#FFFFFF', null, 0);
    Art.drawStrokedText(ctx, (eng.mode === 'endless' ? '第' + (eng.waveIndex + 1) + '波' : ('波 ' + (eng.waveIndex + 1) + '/' + track.totalWaves)), wbX + 66, wbY + wbH * 0.5, 'bold 20px sans-serif', '#FFFBEB', '#2A1205', 4);
    if (track.isDanger) {
      // Inline inside the right side of the wave bar (never overflows upwards!)
      Art.fillRoundRect(ctx, wbX + wbW - 122, wbY + 6, 98, 28, 10, '#DC2626', '#FEF08A', 2.2);
      Art.drawStrokedText(ctx, '⚠ 逼近', wbX + wbW - 73, wbY + 20, 'bold 18px sans-serif', '#FEF08A', '#2A1205', 2.5);
    }

    var whPct = eng.wokHeiTimer > 0 ? (eng.wokHeiTimer / 10) : (eng.wokHei / 100);
    var extWokIcon = NS.Assets ? NS.Assets.getImage('ui', 'icon_wokhei') : null;
    Art.drawProgressBar25D(ctx, {
      x: 376, y: row2Y + 2, w: 358, h: 36,
      ratio: whPct, theme: 'wok', frenzy: eng.wokHeiTimer > 0, time: this.time,
      badgeIcon: '🔥', badgeImg: extWokIcon,
      label: eng.wokHeiTimer > 0 ? ('暴走 ' + eng.wokHeiTimer.toFixed(1) + 's') : ('锅气 ' + Math.round(eng.wokHei) + '/100'),
      font: 'bold 20px sans-serif'
    });

    var boss = eng.getBossEnemy();
    if (boss) {
      var bossBarY = hudH + 4;
      Art.drawProgressBar25D(ctx, {
        x: 34, y: bossBarY, w: 510, h: 34,
        ratio: Math.max(0, boss.hp / Math.max(1, boss.maxHp)),
        lagRatio: Math.max(0, (boss.lagHp !== undefined ? boss.lagHp : boss.hp) / Math.max(1, boss.maxHp)),
        shieldRatio: boss.maxShield > 0 ? Math.max(0, boss.shield / boss.maxShield) : 0,
        theme: 'boss', time: this.time, alertMarker: 0.5, badgeIcon: '👑',
        label: boss.name + '  ' + Math.max(0, Math.ceil(boss.hp)) + '/' + boss.maxHp,
        font: 'bold 20px sans-serif'
      });
    }

    var hasTopBanner = Boolean(eng.banners && eng.banners.length > 0);
    var isTutV14Active = Boolean(eng.tutorialV14 && eng.tutorialV14.active && eng.phase === 'PLAYING');
    var isTutorialActive = Boolean(eng.tutorial && eng.tutorial.active && !eng.tutorial.done);
    var nearHint = eng.getNearSynergyHint ? eng.getNearSynergyHint() : null;
    if (eng.combo >= 2 && eng.phase === 'PLAYING') {
      var cScale = 1 + (eng.comboBounce > 0 ? Math.sin((eng.comboBounce / 0.25) * Math.PI) * 0.24 : 0);
      ctx.save();
      ctx.translate(646, hudH + (isTutV14Active ? 74 : 42));
      ctx.scale(cScale, cScale);
      Art.fillRoundRect(ctx, -78, -14, 156, 28, 12, 'rgba(153, 27, 27, 0.90)', '#FACC15', 2.5);
      Art.drawStrokedText(ctx, '🔥 ' + eng.combo + ' 连击!', 0, 0, 'bold 17px sans-serif', '#FEF08A', TEXT_STROKE, 3);
      ctx.restore();
    }

    // 1.2s Boss Warning Hazard Banner + Red Border Pulse (full viewport!)
    if (eng.bossWarning && eng.bossWarning.active) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, ' + (0.45 + 0.4 * Math.sin(this.time * 18)) + ')';
      ctx.lineWidth = 26;
      ctx.strokeRect(vp.viewLeft + 13, vp.viewTop + 13, vp.viewW - 26, vp.viewH - 26);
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

    // v18: Unified 66px Tactical Wood-Grain Bar sitting directly atop the bottom dock (ZERO 140px empty brown gap!)
    var tacY = layout.tacticalBarY;
    var tacH = layout.tacticalBarH;
    var tacGrad = Art.getCachedLinearGradient
      ? Art.getCachedLinearGradient(ctx, 'battle_tac_wood_' + Math.round(tacY), 0, tacY, 0, tacY + tacH, [
          [0, '#4E2B18'],
          [0.5, '#422414'],
          [1, '#381E10']
        ])
      : ctx.createLinearGradient(0, tacY, 0, tacY + tacH);
    ctx.fillStyle = tacGrad;
    ctx.fillRect(vp.viewLeft, tacY, vp.viewW, tacH);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 224, 178, 0.06)';
    for (var twg = tacY + 14; twg < tacY + tacH - 6; twg += 18) {
      ctx.fillRect(vp.viewLeft, twg, vp.viewW, 2);
    }
    ctx.restore();
    ctx.fillStyle = '#D97706';
    ctx.fillRect(vp.viewLeft, tacY, vp.viewW, 2.5);

    var seenCat = {}, catList = [];
    for (var pk = 0; pk < eng.pickedCards.length; pk++) {
      var cat = eng.pickedCards[pk].category;
      if (!seenCat[cat]) { seenCat[cat] = 1; catList.push(cat); } else seenCat[cat] += 1;
    }
    var synPillW = catList.length > 0 ? 278 : 480;
    var synPillX = 14;
    var synPillY = tacY + 9;
    var synPillH = 48;
    var synPillText = '';
    var synPillBorder = '#B45309';
    if (eng.activeSynergies.length > 0) {
      var synKey = eng.activeSynergies.map(function (sy) { return sy.id || sy.name; }).join(',');
      if (this._synCacheKey !== synKey) {
        this._synCacheKey = synKey;
        var firstSyn = eng.activeSynergies[0];
        this._synCacheText = '✨ ' + firstSyn.name + '·' + firstSyn.desc + (eng.activeSynergies.length > 1 ? (' (+' + (eng.activeSynergies.length - 1) + ')') : '');
      }
      synPillText = this._synCacheText;
      synPillBorder = '#FACC15';
    } else if (nearHint) {
      synPillText = '💡 ' + nearHint.text;
      synPillBorder = '#FDE047';
    } else {
      synPillText = '✨ 凑齐套餐享全队加成';
    }
    Art.fillRoundRect(ctx, synPillX, synPillY, synPillW, synPillH, 12, 'rgba(30, 14, 6, 0.80)', synPillBorder, 2);
    Art.drawStrokedText(
      ctx,
      synPillText.length > (catList.length > 0 ? 14 : 24) ? (synPillText.slice(0, catList.length > 0 ? 13 : 23) + '…') : synPillText,
      synPillX + synPillW * 0.5,
      synPillY + synPillH * 0.5,
      'bold 18px sans-serif',
      eng.activeSynergies.length > 0 ? '#FEF08A' : '#FDE68A',
      '#2A1205',
      2.6
    );
    this.addHit('btn_battle_synergy_guide', synPillX, synPillY, synPillW, synPillH);

    for (var cIdx = 0; cIdx < Math.min(4, catList.length); cIdx++) {
      var cMeta = Config.CATEGORY_META[catList[cIdx]];
      var ix = 298 + cIdx * 52;
      var iy = tacY + 11;
      Art.fillRoundRect(ctx, ix, iy, 48, 44, 11, cMeta.color, OUTLINE, 2.2);
      Art.drawStrokedText(ctx, cMeta.icon + seenCat[catList[cIdx]], ix + 24, iy + 22, 'bold 18px sans-serif', '#FFFFFF', TEXT_STROKE, 2.5);
    }

    // Right side of tactical bar: Early Wave Call (+45g) or clean focus/snack status pill
    var tx = 504, ty = tacY + 7, tw = 230, th = 52;
    if (eng.canCallWaveEarly && eng.canCallWaveEarly()) {
      var ewPressed = this.isPressed('btn_early_wave');
      var ewDy = ewPressed ? 2 : 0;
      Art.fillRoundRect(ctx, tx, ty + 3, tw, th, 15, '#7C2D12', null, 0);
      Art.fillRoundRect(ctx, tx, ty + ewDy, tw, th, 15, '#F59E0B', '#FEF08A', 2.6);
      Art.drawStrokedText(ctx, '⚡ 提前开波 +45金', tx + tw * 0.5, ty + th * 0.5 + ewDy, 'bold 18px sans-serif', '#FFFBEB', '#451A03', 3.2);
      this.addHit('btn_early_wave', tx, ty, tw, th);
    } else if (eng.focusedEnemyUid) {
      Art.fillRoundRect(ctx, tx, ty + 2, tw, th - 4, 14, 'rgba(127, 29, 29, 0.90)', '#FCA5A5', 2.2);
      Art.drawStrokedText(ctx, '🎯 集火点杀中 +15%', tx + tw * 0.5, ty + th * 0.5, 'bold 18px sans-serif', '#FEF08A', '#2A0F08', 3);
    } else {
      var snackTotal = (eng.snacks && eng.snacks.length) || 5;
      var intactCnt = eng.getIntactSnackCount ? eng.getIntactSnackCount() : snackTotal;
      var carriedCnt = 0;
      for (var snIdx = 0; snIdx < (eng.snacks ? eng.snacks.length : 0); snIdx++) {
        if (eng.snacks[snIdx].state === 'carried') carriedCnt++;
      }
      var snackPillLabel = carriedCnt > 0
        ? ('🛡️ 守卫 ' + intactCnt + '/' + snackTotal + ' (' + carriedCnt + '抢救中!)')
        : ('🛡️ 守卫 ' + intactCnt + '/' + snackTotal);
      Art.fillRoundRect(ctx, tx, ty + 2, tw, th - 4, 14, carriedCnt > 0 ? 'rgba(127, 29, 29, 0.90)' : 'rgba(30, 14, 6, 0.80)', carriedCnt > 0 ? '#FCA5A5' : '#92400E', 2);
      Art.drawStrokedText(ctx, snackPillLabel, tx + tw * 0.5, ty + th * 0.5, carriedCnt > 0 ? 'bold 16px sans-serif' : 'bold 18px sans-serif', carriedCnt > 0 ? '#FEF08A' : '#FEF3C7', '#2A1205', 3);
    }

    // Contextual right-edge floating circular Durian trial badge (only when wave>=2, Boss active, or <=3 snacks!)
    var showDurianBadge = Boolean(
      !eng.trialUsed && eng.phase === 'PLAYING' && eng.getUnlockedEmptyCells().length > 0 && NS.Ad.canWatch('AD_05') &&
      (eng.waveIndex >= 2 || Boolean(eng.getBossEnemy && eng.getBossEnemy()) || (eng.getIntactSnackCount && eng.getIntactSnackCount() <= 3))
    );
    if (showDurianBadge) {
      var dbX = 680, dbY = tacY - 68, dbSz = 58;
      var dbCx = dbX + dbSz * 0.5, dbCy = dbY + dbSz * 0.5;
      var dbDy = this.isPressed('btn_trial_durian') ? 2 : 0;
      ctx.save();
      ctx.fillStyle = '#365314';
      ctx.beginPath(); ctx.arc(dbCx, dbCy + 3, dbSz * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#84CC16';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(dbCx, dbCy + dbDy, dbSz * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawStrokedText(ctx, '试用', dbCx, dbCy + dbDy, 'bold 17px sans-serif', '#FFFBEB', '#1A2E05', 3.0);
      ctx.restore();
      this.addHit('btn_trial_durian', dbX, dbY, dbSz, dbSz);
    }

    // Banners cleanly pushed below tutorial bar when tutorialV14 is active; compact 34px pill at hudH+4 otherwise (zero gate overlap!)
    var tutY = hudH + 6;
    var tutOffset = isTutV14Active ? (eng.tutorialV14.step === 'synergy_hint' ? 108 : 54) : -2;
    var bannerBaseY = tutY + tutOffset;
    var bannerLimit = (isTutorialActive || isTutV14Active) ? Math.min(1, eng.banners.length) : eng.banners.length;
    for (var b = 0; b < bannerLimit; b++) {
      var bn = eng.banners[b];
      var by = bannerBaseY + b * 38;
      ctx.save();
      ctx.globalAlpha = Math.min(1, bn.timer * 2.5);
      Art.fillRoundRect(ctx, 85, by, 580, 34, 14, 'rgba(42, 22, 10, 0.92)', bn.color, 2.5);
      Art.drawStrokedText(ctx, bn.text, 375, by + 17, 'bold 18px sans-serif', '#FEF08A', TEXT_STROKE, 3.0);
      ctx.restore();
    }

    // Custom Wood-Grain Textured Bottom Counter Dock (anchored to safeBottomY, 0 flat dead slab!)
    var dockTotalH = Math.max(170, vp.viewBottom - dockTopY);
    var dockGrad = Art.getCachedLinearGradient
      ? Art.getCachedLinearGradient(ctx, 'battle_dock_wood_' + Math.round(dockTopY) + '_' + Math.round(vp.viewBottom), 0, dockTopY, 0, vp.viewBottom, [
          [0, '#6B3E26'],
          [0.14, '#542F1C'],
          [0.65, '#3D2113'],
          [1, '#26130A']
        ])
      : ctx.createLinearGradient(0, dockTopY, 0, vp.viewBottom);
    ctx.fillStyle = dockGrad;
    ctx.fillRect(vp.viewLeft, dockTopY, vp.viewW, dockTotalH);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 220, 160, 0.06)';
    for (var wg = dockTopY + 18; wg < vp.viewBottom; wg += 22) {
      ctx.fillRect(vp.viewLeft, wg, vp.viewW, 3);
    }
    ctx.restore();
    // Warm golden top molding trim
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(vp.viewLeft, dockTopY, vp.viewW, 4);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.fillRect(vp.viewLeft, dockTopY + 4, vp.viewW, 2);

    var sumCost = eng.getSummonCost(), canSum = eng.canSummon();
    var hasEmptySlot = eng.getUnlockedEmptyCells().length > 0;
    var diffCoins = Math.max(0, sumCost - eng.gold);
    var sumUseCoinLabel = hasEmptySlot && (eng.phase !== 'PLAYING' || diffCoins === 0);
    var sumSubLabel = !hasEmptySlot ? '阵地已满' : (sumUseCoinLabel ? ' ' : ('差 ' + diffCoins + ' 币'));
    var sumBtnX = 26 + this.getBtnOffsetX('btn_summon');
    var sumPressed = this.isPressed('btn_summon');
    Art.drawGuochaoButton(ctx, sumBtnX, dockBtnY, 224, dockBtnH, {
      theme: canSum ? 'jade' : 'wood_pill',
      label: '召唤美食', subLabel: sumSubLabel,
      font: 'bold 29px sans-serif', subFont: 'bold 20px sans-serif',
      disabled: !canSum, lightStyle: !canSum,
      textColor: canSum ? '#FFFBEB' : '#E7E5E4',
      pressed: sumPressed
    });
    if (sumUseCoinLabel) {
      var subText = eng.summonCount === 0 ? (sumCost + ' 首召优惠') : (sumCost + ' 金币');
      Art.drawCoinLabel(ctx, subText, sumBtnX + 112, dockBtnY + dockBtnH * 0.72 + (sumPressed ? 3 : 0), {
        font: 'bold 20px sans-serif',
        fill: canSum ? '#FEF08A' : '#E7E5E4',
        stroke: '#2A1205',
        strokeWidth: 3.2,
        iconSize: 22
      });
    }
    this.addHit('btn_summon', 26, dockBtnY, 224, dockBtnH);

    var pairs = eng.getMergeablePairs();
    Art.drawGuochaoButton(ctx, 264, dockBtnY, 222, dockBtnH, {
      theme: pairs.length > 0 ? 'gold' : 'wood_pill',
      label: '一键合成', subLabel: pairs.length > 0 ? ('可合 ' + pairs.length + ' 对!') : '暂无可合',
      font: 'bold 29px sans-serif', subFont: 'bold 20px sans-serif',
      disabled: pairs.length <= 0, lightStyle: pairs.length <= 0,
      textColor: pairs.length > 0 ? '#FFFBEB' : '#E7E5E4',
      pressed: this.isPressed('btn_merge_all')
    });
    this.addHit('btn_merge_all', 264, dockBtnY, 222, dockBtnH);

    var cdReady = eng.spatulaCd <= 0;
    Art.drawGuochaoButton(ctx, 500, dockBtnY, 224, dockBtnH, {
      theme: cdReady ? 'crimson' : 'wood_pill',
      label: '大厨锅铲', subLabel: cdReady ? '全屏拍晕' : ('冷却 ' + Math.ceil(eng.spatulaCd) + 's'),
      font: 'bold 29px sans-serif', subFont: 'bold 20px sans-serif',
      disabled: !cdReady, lightStyle: !cdReady,
      textColor: cdReady ? '#FFFBEB' : '#E7E5E4',
      pressed: this.isPressed('btn_spatula')
    });
    this.addHit('btn_spatula', 500, dockBtnY, 224, dockBtnH);

    if (isTutV14Active) {
      var tv = eng.tutorialV14;
      var dragFromCell = (tv.dragFromIdx !== undefined && eng.cells[tv.dragFromIdx]) ? eng.cells[tv.dragFromIdx] : null;
      var tutUnit = dragFromCell ? dragFromCell.unit : null;
      var tutUnitName = (tutUnit && Config.FOODS[tutUnit.id]) ? (Config.FOODS[tutUnit.id].shortName || Config.FOODS[tutUnit.id].name) : '美食';
      var tutMsgs = {
        drag_to_buff: '步骤1/5：拖中间【' + tutUnitName + '】到右侧🔥增益格！',
        summon_food: '步骤2/5：点左下【召唤美食】添新伙伴！',
        merge_drag: '步骤3/5：同款同级美食拖一起合成升星！',
        synergy_hint: '步骤4/5：汉堡+薯条相邻触发攻速+20%！',
        spatula_clear: '步骤5/5：危机时点右下【大厨锅铲】拍晕！'
      };
      var msg = tutMsgs[tv.step] || '';
      if (msg) {
        Art.fillRoundRect(ctx, 16, tutY, 580, 46, 14, 'rgba(42, 18, 6, 0.94)', '#FACC15', 2.8);
        Art.drawStrokedText(ctx, msg, 306, tutY + 23, 'bold 20px sans-serif', '#FEF08A', TEXT_STROKE, 3.5);
      }
      Art.drawGuochaoButton(ctx, 604, tutY, 130, 46, {
        theme: 'wood_pill', label: '跳过教学', font: 'bold 18px sans-serif', textColor: '#4A2C1D', lightStyle: true
      });
      this.addHit('btn_tut_skip', 604, tutY, 130, 46);

      if (tv.step === 'synergy_hint') {
        Art.drawGuochaoButton(ctx, 285, tutY + 52, 180, 48, {
          theme: 'jade', label: '明白了 ✓', font: 'bold 20px sans-serif'
        });
        this.addHit('btn_tut_synergy_ok', 285, tutY + 52, 180, 48);
      } else if (tv.step === 'summon_food' || tv.step === 'spatula_clear') {
        var tutHandImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_tutorial_hand') : null;
        var tgtX = tv.step === 'summon_food' ? 138 : 612;
        var tgtY = dockBtnY + 12 + Math.sin(this.time * 6) * 8;
        ctx.save();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(tgtX, dockBtnY + dockBtnH * 0.5, 118, 72, 0, 0, Math.PI * 2); ctx.stroke();
        if (tutHandImg) ctx.drawImage(tutHandImg, tgtX - 18, tgtY - 44, 54, 54);
        ctx.restore();
      }
    } else if (eng.tutorial && eng.tutorial.active && !eng.tutorial.done && eng.phase === 'PLAYING') {
      var bob = Math.sin(this.time * 6) * 4;
      if (eng.tutorial.step === 'wait_summon' && eng.gold >= sumCost) {
        Art.fillRoundRect(ctx, 20, dockTopY - 54 + bob, 230, 42, 14, 'rgba(42, 22, 10, 0.94)', '#FACC15', 3);
        Art.drawStrokedText(ctx, '花' + sumCost + '金币召唤伙伴 ↓', 135, dockTopY - 33 + bob, 'bold 18px sans-serif', '#FEF08A', TEXT_STROKE, 2.5);
      } else if (eng.tutorial.step === 'wait_merge' && pairs.length > 0) {
        Art.fillRoundRect(ctx, 248, dockTopY - 54 + bob, 254, 42, 14, 'rgba(42, 22, 10, 0.94)', '#FACC15', 3);
        Art.drawStrokedText(ctx, '同款可合成变强 ↓', 375, dockTopY - 33 + bob, 'bold 19px sans-serif', '#FEF08A', TEXT_STROKE, 2.5);
      }
    } else if (eng.phase === 'PLAYING' && eng.canOfferLv5Boost && eng.canOfferLv5Boost() && NS.Ad.canWatch('AD_09')) {
      Art.drawCandyButton(ctx, 26, dockTopY - 54, 256, 44, {
        label: '🎬 缺1合Lv5! 免费补位',
        font: 'bold 17px sans-serif',
        topColor: '#FBBF24', botColor: '#EA580C', bevelColor: '#7C2D12', radius: 14
      });
      this.addHit('btn_ad09_lv5boost', 26, dockTopY - 54, 256, 44);
    }

    // Screen-space floating 3-button tactical bar for selected unit cell (crisp text symbols, avoids portals)
    if (eng.phase === 'PLAYING' && typeof state.selectedCellIdx === 'number' && state.selectedCellIdx >= 0) {
      var selCell = eng.cells[state.selectedCellIdx];
      if (selCell && selCell.unit) {
        var selWorld = EngineMod.getCellCenter(selCell.row, selCell.col);
        var selScr = this.battleWorldToLogical(selWorld.x, selWorld.y, layout);
        var barW = 452, barH = 52;
        var barX = Math.max(16, Math.min(W - barW - 16, Math.round(selScr.x - barW * 0.5)));
        var barY = Math.round(selScr.y - 98);
        var altY = Math.min(tacY - barH - 8, Math.round(selScr.y + 56));
        if (barY < hudH + 10) barY = altY;
        else if (eng.terrain && eng.terrain.specialTiles) {
          for (var pti = 0; pti < eng.terrain.specialTiles.length; pti++) {
            var stTile = eng.terrain.specialTiles[pti];
            if (stTile.type === 'tile_teleport_a' || stTile.type === 'tile_teleport_b') {
              var ptScr = this.battleWorldToLogical(stTile.x, stTile.y, layout);
              if (ptScr.x >= barX - 24 && ptScr.x <= barX + barW + 24 && ptScr.y >= barY - 24 && ptScr.y <= barY + barH + 24) {
                barY = altY;
                break;
              }
            }
          }
        }
        var upCost = eng.getPlateUpgradeCost ? eng.getPlateUpgradeCost(selCell.index) : null;
        var rrCost = eng.getRerollCost ? eng.getRerollCost(selCell.index) : 60;
        var rcGold = eng.getRecycleRefund ? eng.getRecycleRefund(selCell.index) : 0;
        var upW = 166, rrW = 144, rcW = 126;
        Art.fillRoundRect(ctx, barX - 6, barY - 6, barW + 12, barH + 12, 16, 'rgba(30, 14, 6, 0.92)', '#FACC15', 2.4);
        if (upCost !== null) {
          Art.drawGuochaoButton(ctx, barX, barY, upW, barH, {
            theme: eng.gold >= upCost ? 'gold' : 'wood_pill',
            label: '↑ 强化 ' + upCost + '金',
            font: 'bold 17px sans-serif',
            textColor: eng.gold >= upCost ? '#FFFBEB' : '#FDE68A',
            lightStyle: eng.gold < upCost,
            pressed: this.isPressed('btn_plate_upgrade')
          });
          this.addHit('btn_plate_upgrade', barX, barY, upW, barH, selCell.index);
        } else {
          Art.fillRoundRect(ctx, barX, barY, upW, barH, 14, '#78350F', '#FEF08A', 2.2);
          Art.drawStrokedText(ctx, '★ 已满阶 ★', barX + upW * 0.5, barY + barH * 0.5, 'bold 17px sans-serif', '#FEF08A', '#2A1205', 2.5);
        }
        var rrX = barX + upW + 8;
        Art.drawGuochaoButton(ctx, rrX, barY, rrW, barH, {
          theme: eng.gold >= rrCost ? 'azure' : 'wood_pill',
          label: '↻ 重随 ' + rrCost + '金',
          font: 'bold 17px sans-serif',
          textColor: eng.gold >= rrCost ? '#FFFBEB' : '#FDE68A',
          lightStyle: eng.gold < rrCost,
          pressed: this.isPressed('btn_unit_reroll')
        });
        this.addHit('btn_unit_reroll', rrX, barY, rrW, barH, selCell.index);
        var rcX = rrX + rrW + 8;
        Art.drawGuochaoButton(ctx, rcX, barY, rcW, barH, {
          theme: 'crimson',
          label: '↺ +' + rcGold + '金',
          font: 'bold 17px sans-serif',
          pressed: this.isPressed('btn_unit_recycle')
        });
        this.addHit('btn_unit_recycle', rcX, barY, rcW, barH, selCell.index);
      }
    }

    if (eng.phase === 'ROGUELIKE') this._renderRoguelikeModal(ctx, eng);
    else if (eng.phase === 'WIN' || eng.phase === 'FAIL') this._renderResultModal(ctx, eng, state);
  };

  // ==================== MODALS ====================
  Renderer.prototype._addModalBackdrop = function (ctx, alpha) {
    var vp = getViewport();
    if (alpha !== null && alpha !== undefined) {
      ctx.fillStyle = 'rgba(12, 6, 2, ' + alpha + ')';
      ctx.fillRect(vp.viewLeft - 24, vp.viewTop - 24, vp.viewW + 48, vp.viewH + 48);
    }
    this.addHit('modal_backdrop', vp.viewLeft - 24, vp.viewTop - 24, vp.viewW + 48, vp.viewH + 48);
  };

  Renderer.prototype._renderRoguelikeModal = function (ctx, eng) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var quality = (NS.Storage && NS.Storage.get().settings && NS.Storage.get().settings.quality) || 'high';
    this._addModalBackdrop(ctx, 0.78);
    Art.drawStrokedText(ctx, '夜宵流派 · 三选一', 375, 198, 'bold 44px sans-serif', '#FACC15', TEXT_STROKE, 7);
    Art.drawStrokedText(ctx, '点击选择一项强化（数值立刻生效）', 375, 250, 'bold 22px sans-serif', '#FFFBEB', TEXT_STROKE, 4);

    var cards = eng.roguelikeChoices || [];
    var elemFrameMap = {
      spicy: 'ui_card_elem_spicy',
      freeze: 'ui_card_elem_freeze',
      crit: 'ui_card_elem_crit',
      economy: 'ui_card_elem_economy',
      general: 'ui_card_elem_general'
    };
    var breathe = 1 + Math.sin(this.time * 2.6) * 0.010;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var x = 33 + i * 234, y = 320, cardW = 216, cardH = 430;
      var rar = Config.RARITY_STYLES[card.rarity] || Config.RARITY_STYLES.common;
      var cat = Config.CATEGORY_META[card.category] || Config.CATEGORY_META.general;
      var elemKey = elemFrameMap[card.category] || 'ui_card_elem_general';
      var frameImg = NS.Assets ? NS.Assets.getImage('ui', elemKey) : null;

      ctx.save();
      ctx.translate(x + cardW * 0.5, y + cardH * 0.5);
      ctx.scale(breathe, breathe);
      ctx.translate(-(x + cardW * 0.5), -(y + cardH * 0.5));
      if (card.rarity === 'prismatic') {
        var rHue = Math.round((this.time * 120 + i * 60) % 360);
        var pBorder = 'hsl(' + rHue + ', 92%, 68%)';
        ctx.save();
        ctx.strokeStyle = pBorder;
        ctx.lineWidth = 9;
        ctx.globalAlpha = 0.72 + 0.25 * Math.sin(this.time * 5.2);
        Art.fillRoundRect(ctx, x - 5, y - 5, cardW + 10, cardH + 10, 25, null, pBorder, 8);
        ctx.restore();
      } else if (card.rarity === 'epic' || card.rarity === 'legendary' || card.rarity === 'rare') {
        var glowAlpha = card.rarity === 'legendary' ? (0.45 + 0.30 * Math.sin(this.time * 4.2)) : (card.rarity === 'epic' ? 0.38 : 0.25);
        ctx.save();
        ctx.strokeStyle = rar.border;
        ctx.lineWidth = card.rarity === 'legendary' ? 8 : 5;
        ctx.globalAlpha = glowAlpha;
        Art.fillRoundRect(ctx, x - 4, y - 4, cardW + 8, cardH + 8, 24, null, rar.border, card.rarity === 'legendary' ? 7 : 4.5);
        ctx.restore();
      }
      if (frameImg) {
        ctx.drawImage(frameImg, x, y, cardW, cardH);
      } else {
        Art.fillRoundRect(ctx, x, y, cardW, cardH, 24, card.rarity === 'prismatic' ? '#FDF4FF' : '#FFFDF7', rar.border, 6);
      }
      if (card.rarity === 'prismatic') {
        Art.fillRoundRect(ctx, x + 18, y - 20, cardW - 36, 30, 12, '#A21CAF', '#FEF08A', 2.5);
        Art.drawStrokedText(ctx, '🌈 暴走进化彩卡', x + cardW * 0.5, y - 5, 'bold 18px sans-serif', '#FEF08A', '#4A044E', 2.5);
      }
      if (quality !== 'low') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var pk = 0; pk < 3; pk++) {
          var pPh = this.time * (card.category === 'spicy' ? 2.4 : 1.7) + i * 1.3 + pk * 2.1;
          var px = x + 30 + ((pk * 72 + Math.sin(pPh) * 14) % (cardW - 60));
          var py = card.category === 'freeze'
            ? (y + 60 + ((pPh * 26) % 240))
            : (y + 300 - ((pPh * 24) % 230));
          ctx.globalAlpha = 0.28 + 0.22 * Math.sin(pPh * 2);
          ctx.fillStyle = cat.color || '#FACC15';
          ctx.beginPath(); ctx.arc(px, py, 3 + (pk % 2), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      Art.fillRoundRect(ctx, x + 22, y + 26, cardW - 44, 34, 12, rar.color, rar.border, 2.5);
      Art.drawStrokedText(ctx, rar.label + ' · ' + cat.label, x + cardW * 0.5, y + 43, 'bold 16px sans-serif', rar.text, null, 0);
      var iconKey = card.iconKey || cat.iconKey;
      var catIconImg = (iconKey && NS.Assets) ? NS.Assets.getImage('ui', iconKey) : null;
      if (catIconImg) Art.drawImageContain(ctx, catIconImg, x + cardW * 0.5, y + 114, 72, 72);
      else Art.drawStrokedText(ctx, cat.icon, x + cardW * 0.5, y + 114, 'bold 46px sans-serif', '#FFFFFF', null, 0);
      Art.drawStrokedText(ctx, card.name, x + cardW * 0.5, y + 184, 'bold 22px sans-serif', '#4A2C1D', null, 0);
      Art.drawWrappedText(ctx, card.desc, x + cardW * 0.5, y + 258, cardW - 78, 26, 'bold 17px sans-serif', '#374151');
      if (eng.tutorial && eng.tutorial.active && eng.tutorial.step === 'wait_roguelike' && i === 0) {
        Art.fillRoundRect(ctx, x + 33, y - 22, 150, 36, 12, '#EF4444', '#FFFBEB', 3);
        Art.drawStrokedText(ctx, '新手推荐', x + cardW * 0.5, y - 4, 'bold 19px sans-serif', '#FFFFFF', TEXT_STROKE, 3);
      }
      Art.drawGuochaoButton(ctx, x + 22, y + 344, cardW - 44, 62, { theme: 'jade', label: '选择', font: 'bold 22px sans-serif', pressed: this.isPressed('btn_rg_pick', i), bounceScale: this.getBtnScale('btn_rg_pick:' + i), flashAlpha: this.getBtnFlash('btn_rg_pick:' + i), btnKey: 'btn_rg_pick:' + i });
      ctx.restore();
      this.addHit('btn_rg_pick', x - 4, y - 4, cardW + 8, cardH + 10, i);
      this.addHit('btn_rg_pick', x + 16, y + 340, cardW - 32, 70, i);
    }

    var canRefresh = NS.Ad.canWatch('AD_03');
    var adRefreshLimit = (Config.MonetizationConfig && Config.MonetizationConfig.AD_LIMITS && Config.MonetizationConfig.AD_LIMITS.AD_03) || 1;
    var adRefreshLeft = Math.max(0, adRefreshLimit - (eng.roguelikeRefreshes || 0));
    var canTakeAll = eng.levelId >= 2 && eng.hasLegendaryChoice() && !eng.roguelikeTakeAllUsed && NS.Ad.canWatch('AD_04');
    var gRefCost = eng.getRoguelikeGoldRefreshCost ? eng.getRoguelikeGoldRefreshCost() : 80;
    var gRefAffordable = eng.gold >= gRefCost;
    if (canRefresh && canTakeAll) {
      Art.drawGuochaoButton(ctx, 36, 800, 214, 74, { theme: 'azure', vectorIcon: 'refresh', iconSize: 20, label: '刷新(' + adRefreshLeft + ')', font: 'bold 18px sans-serif', pressed: this.isPressed('btn_rg_refresh'), btnKey: 'btn_rg_refresh' });
      this.addHit('btn_rg_refresh', 36, 800, 214, 74);
      Art.drawGuochaoButton(ctx, 260, 800, 214, 74, { theme: gRefAffordable ? 'gold' : 'wood_pill', label: gRefCost + '金换一批', font: 'bold 18px sans-serif', textColor: gRefAffordable ? '#FFFBEB' : '#FDE68A', lightStyle: !gRefAffordable, pressed: this.isPressed('btn_rg_gold_refresh') });
      this.addHit('btn_rg_gold_refresh', 260, 800, 214, 74);
      Art.drawGuochaoButton(ctx, 484, 800, 230, 74, { theme: 'gold', label: '🎬 全员都要', font: 'bold 19px sans-serif', pressed: this.isPressed('btn_rg_takeall') });
      this.addHit('btn_rg_takeall', 484, 800, 230, 74);
    } else if (canRefresh) {
      Art.drawGuochaoButton(ctx, 108, 800, 256, 74, { theme: 'azure', vectorIcon: 'refresh', iconSize: 20, label: '刷新 (' + adRefreshLeft + ')', font: 'bold 20px sans-serif', pressed: this.isPressed('btn_rg_refresh'), btnKey: 'btn_rg_refresh' });
      this.addHit('btn_rg_refresh', 108, 800, 256, 74);
      Art.drawGuochaoButton(ctx, 386, 800, 256, 74, { theme: gRefAffordable ? 'gold' : 'wood_pill', label: gRefCost + '金换一批', font: 'bold 20px sans-serif', textColor: gRefAffordable ? '#FFFBEB' : '#FDE68A', lightStyle: !gRefAffordable, pressed: this.isPressed('btn_rg_gold_refresh') });
      this.addHit('btn_rg_gold_refresh', 386, 800, 256, 74);
    } else if (canTakeAll) {
      Art.drawGuochaoButton(ctx, 84, 800, 252, 78, { theme: gRefAffordable ? 'gold' : 'wood_pill', label: gRefCost + '金换一批', font: 'bold 20px sans-serif', textColor: gRefAffordable ? '#FFFBEB' : '#FDE68A', lightStyle: !gRefAffordable, pressed: this.isPressed('btn_rg_gold_refresh') });
      this.addHit('btn_rg_gold_refresh', 84, 800, 252, 78);
      Art.drawGuochaoButton(ctx, 354, 800, 312, 78, { theme: 'gold', label: '🎬 传说福利：全员都要', font: 'bold 21px sans-serif', pressed: this.isPressed('btn_rg_takeall') });
      this.addHit('btn_rg_takeall', 354, 800, 312, 78);
    } else {
      Art.drawGuochaoButton(ctx, 235, 800, 280, 74, { theme: gRefAffordable ? 'gold' : 'wood_pill', label: gRefCost + '金换一批', font: 'bold 20px sans-serif', textColor: gRefAffordable ? '#FFFBEB' : '#FDE68A', lightStyle: !gRefAffordable, pressed: this.isPressed('btn_rg_gold_refresh') });
      this.addHit('btn_rg_gold_refresh', 235, 800, 280, 74);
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
      this._addModalBackdrop(ctx, null);
      if (seq.elapsed >= 0.6) {
        Art.drawStrokedText(ctx, '轻触任意位置跳过演出 ▶', 375, 1180, 'bold 18px sans-serif', '#FEF08A', TEXT_STROKE, 3);
      }
      return;
    }

    this._addModalBackdrop(ctx, null);
    var isDoubled = Boolean((state && state.doubleClaimed) || (NS.Storage && NS.Storage.isRunDoubled && NS.Storage.isRunDoubled(eng.runId)));
    var mult = isDoubled ? ((state && state.doubleMult) || 2) : 1;
    var baseRewardCoins = (seq && typeof seq.rewardCoins === 'number') ? seq.rewardCoins : sum.rewardCoins;
    var dispCoins = baseRewardCoins * mult;
    var dispIng = sum.rewardIngredients * mult;
    var isInteractive = !seq || seq.stage === 'ready';

    var _mvp = getViewport(); ctx.fillStyle = 'rgba(16, 8, 4, 0.88)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);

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
      else Art.drawCoinIcon(ctx, 0, 0, 32);
      ctx.restore();
      var wVal = seq ? seq.walletCoins : ((state && state.save && state.save.totalCoins) || 0);
      ctx.save();
      ctx.translate(546, walletY + 26);
      if (wPop > 0) ctx.scale(1.08, 1.08);
      Art.drawStrokedText(ctx, Art.formatCompactNum(wVal), 0, 0, 'bold 22px sans-serif', wPop > 0 ? '#FACC15' : '#FFFBEB', null, 0, 'left');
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
      Art.drawStrokedText(ctx, '👑 MVP', 618, 298, 'bold 16px sans-serif', '#FEF08A', null, 0);

      // 3 Stars popping sequentially every 180ms
      var starsShown = seq ? seq.starsShown : sum.stars;
      for (var s = 0; s < 3; s++) {
        var sx = 307 + s * 68;
        var sy = 276;
        var isLit = s < starsShown;
        var spTimer = (seq && seq.starPopTimers && seq.starPopTimers[s]) || 0;
        var starSc = isLit && spTimer > 0 ? (1 + 0.45 * Math.sin((spTimer / 0.28) * Math.PI)) : 1;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(starSc, starSc);
        Art.drawStrokedText(ctx, isLit ? '★' : '☆', 0, 0, 'bold 46px sans-serif', isLit ? '#FACC15' : '#CBD5E1', TEXT_STROKE, 5.5);
        ctx.restore();
      }
      var praiseObj = seq && seq.praise;
      if (praiseObj) {
        var ribImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_praise_ribbon') : null;
        if (ribImg) Art.drawNineSlice(ctx, ribImg, SCROLL_INNER.x, 294, SCROLL_INNER.w, 32, 12);
        else Art.fillRoundRect(ctx, SCROLL_INNER.x, 294, SCROLL_INNER.w, 32, 10, '#78350F', praiseObj.accentColor || '#FACC15', 2);
        Art.drawStrokedText(ctx, praiseObj.text, 375, 310, 'bold 18px sans-serif', '#FEF08A', '#2A1205', 2.6);
        // Distinct 10-theme ambient celebration particles inside scroll frame
        if (isInteractive) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (var pti = 0; pti < 6; pti++) {
            var ptx = 160 + ((pti * 86 + Math.sin(t * 2.2 + pti) * 28) % 430);
            var pty = 155 + ((pti * 31 + t * 38) % 150);
            ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 4 + pti);
            ctx.fillStyle = praiseObj.accentColor || '#FACC15';
            ctx.beginPath(); ctx.arc(ptx, pty, 3 + (pti % 2), 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      } else if (sum.badges && sum.badges.length > 0 && isInteractive) {
        Art.drawStrokedText(ctx, sum.badges.slice(0, 2).join(' · '), 375, 312, 'bold 18px sans-serif', '#047857', null, 0);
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
    var curStreak = sum.win ? (sum.winStreak || ((state && state.save && state.save.winStreak) || 0)) : 0;
    var curStreakPct = sum.win ? (sum.winStreakBonusPct || ((NS.Storage && NS.Storage.getWinStreakBonusPct) ? NS.Storage.getWinStreakBonusPct(curStreak) : 0)) : 0;
    var lootSubText = isDoubled
      ? ('已触发 ×' + mult + ' 奖励！')
      : (curStreak >= 2 ? ('🔥 连胜 ×' + curStreak + ' (金币+' + curStreakPct + '%)') : '战利品奖励');
    Art.drawStrokedText(ctx, lootSubText, 0, 0, 'bold 16px sans-serif', isDoubled ? '#16A34A' : (curStreak >= 2 ? '#EA580C' : '#B45309'), null, 0);
    ctx.restore();
    Art.drawWrappedText(ctx, sum.message, 282, 422, 224, 22, 'bold 18px sans-serif', '#78350F');
    Art.drawRewardSlot(ctx, 412, 338, 84, 100, { iconGroup: 'ui', iconKey: dispCoins >= 200 ? 'icon_reward_coins_l' : 'icon_reward_coins_s', valueLabel: '+' + dispCoins });
    Art.drawRewardSlot(ctx, 502, 338, 84, 100, { iconGroup: 'ui', iconKey: 'icon_reward_ingredients', valueLabel: '+' + dispIng });

    var resHeroHint = (sum.win && NS.Storage && NS.Storage.getNextHeroUnlockHint) ? NS.Storage.getNextHeroUnlockHint(state && state.save) : null;
    // Zeigarnik Near-Full Progress Bar (Stage 4+, SCROLL_INNER x=156, w=438)
    var zGoal = (sum.win && NS.Storage && NS.Storage.getNextZeigarnikGoal) ? NS.Storage.getNextZeigarnikGoal(state && state.save) : null;
    if (zGoal) {
      var zH = resHeroHint ? 68 : 76;
      var zY = resHeroHint ? 454 : 456;
      Art.fillRoundRect(ctx, SCROLL_INNER.x, zY, SCROLL_INNER.w, zH, 16, zGoal.isHot ? '#FEF9C3' : '#FFF8EB', zGoal.isHot ? '#F97316' : '#D97706', zGoal.isHot ? 3.5 : 2.5);
      Art.drawStrokedText(ctx, '🎯 下一目标：' + zGoal.label, 170, zY + (resHeroHint ? 19 : 22), 'bold 18px sans-serif', zGoal.isHot ? '#C2410C' : '#92400E', null, 0, 'left');
      Art.drawProgressBar25D(ctx, { x: 170, y: zY + (resHeroHint ? 36 : 42), w: 410, h: 22, ratio: zGoal.ratio, theme: zGoal.theme || 'star', time: t, label: zGoal.cur + ' / ' + zGoal.target, font: 'bold 18px sans-serif', labelColor: '#FFFBEB', labelStroke: '#2A1205', labelStrokeW: 3.8 });
      if (zGoal.isHot) {
        var tipX = 170 + Math.round(410 * Math.min(1, zGoal.ratio));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 7);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.arc(tipX, zY + (resHeroHint ? 47 : 53), 11, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Defeat Smart Diagnosis Bar (one-tap jump to upgrade food or kitchen decor!)
    if (!sum.win) {
      var diag = (NS.Storage && NS.Storage.getDefeatDiagnosis) ? NS.Storage.getDefeatDiagnosis(state && state.save) : { kind: 'tip', text: '💡 优先敲碎金色宝箱赚 160 金，同款拖动合成战力翻倍！' };
      Art.fillRoundRect(ctx, SCROLL_INNER.x, 456, SCROLL_INNER.w, 76, 16, '#FEF2F2', '#EF4444', 2.8);
      if (diag.btnLabel && diag.actionId) {
        Art.drawWrappedText(ctx, diag.text, 314, 494, 286, 24, 'bold 18px sans-serif', '#991B1B');
        Art.drawGuochaoButton(ctx, 470, 469, 112, 50, { theme: 'jade', label: diag.btnLabel, font: 'bold 18px sans-serif', pressed: this.isPressed(diag.actionId) });
        if (isInteractive) this.addHit(diag.actionId, 470, 469, 112, 50);
      } else {
        Art.drawWrappedText(ctx, diag.text, 375, 494, 404, 24, 'bold 18px sans-serif', '#991B1B');
      }
    }

    // Compact 4-food DPS breakdown bar chart (SCROLL_INNER x=156, w=438, right-aligned numbers at x=580)
    var dpsRows = sum.dpsBreakdown || [];
    var dpsTopY = sum.win ? (resHeroHint ? 528 : (zGoal ? 540 : 464)) : 540;
    var dpsH = (sum.win && resHeroHint) ? 106 : 114;
    Art.fillRoundRect(ctx, SCROLL_INNER.x, dpsTopY, SCROLL_INNER.w, dpsH, 16, 'rgba(74, 44, 29, 0.08)', '#D97706', 2.5);
    Art.drawStrokedText(ctx, '🔥 本局美食输出占比', 170, dpsTopY + 18, 'bold 18px sans-serif', '#92400E', null, 0, 'left');
    var barColors = ['#F59E0B', '#38BDF8', '#22C55E', '#A855F7'];
    for (var di = 0; di < Math.min(4, dpsRows.length); di++) {
      var dr = dpsRows[di];
      var ry = dpsTopY + 32 + di * 18;
      Art.drawStrokedText(ctx, dr.shortName, 196, ry + 7, 'bold 17px sans-serif', '#4A2C1D', null, 0);
      Art.fillRoundRect(ctx, 240, ry, 230, 12, 6, 'rgba(74, 44, 29, 0.16)', null, 0);
      Art.fillRoundRect(ctx, 240, ry, Math.max(12, Math.round(230 * (dr.ratio || 0))), 12, 6, barColors[di % barColors.length], null, 0);
      Art.drawStrokedText(ctx, Art.formatCompactNum(dr.dmg), 580, ry + 7, 'bold 17px sans-serif', '#B45309', null, 0, 'right');
    }
    if (dpsRows.length === 0) {
      Art.drawStrokedText(ctx, '暂无输出记录', 375, dpsTopY + 62, 'bold 17px sans-serif', '#78716C', null, 0);
    }

    if (sum.win && resHeroHint) {
      Art.fillRoundRect(ctx, SCROLL_INNER.x, 640, SCROLL_INNER.w, 34, 12, 'rgba(120, 53, 15, 0.92)', '#FACC15', 2.2);
      Art.drawStrokedText(ctx, '🎯 再过 ' + resHeroHint.remainLevels + ' 关解锁新英雄：【' + resHeroHint.foodName + '】！', 375, 657, 'bold 17px sans-serif', '#FEF08A', TEXT_STROKE, 2.5);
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
        Art.drawGuochaoButton(ctx, 163, 786, 424, 100, {
          theme: 'jade',
          label: hasNext ? '下一关 →' : '再来一局',
          font: 'bold 32px sans-serif',
          pressed: this.isPressed(nextId),
          bounceScale: nextSc,
          flashAlpha: this.getBtnFlash(nextId),
          btnKey: nextId
        });
        if (isInteractive) this.addHit(nextId, 157, 780, 436, 112);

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
      Art.drawGuochaoButton(ctx, 163, 904, 202, 44, { theme: 'wood_pill', label: '📢 喊好友支招', font: 'bold 17px sans-serif', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_res_help_share'), btnKey: 'btn_res_help_share' });
      this.addHit('btn_res_help_share', 163, 904, 202, 44);
      Art.drawGuochaoButton(ctx, 385, 904, 202, 44, { theme: 'wood_pill', label: '返回主页', font: 'bold 17px sans-serif', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_res_home'), btnKey: 'btn_res_home' });
      this.addHit('btn_res_home', 385, 904, 202, 44);
    }
  };

  Renderer.prototype._renderJukeboxModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, null);
    var curSetting = (state.save && state.save.settings && state.save.settings.bgmTrack) || 'auto';
    var playingTrack = (NS.Audio && NS.Audio.getTargetBgmTrack) ? NS.Audio.getTargetBgmTrack() : 'bgm_home';
    var playingName = (Config.getBgmDisplayName ? Config.getBgmDisplayName(playingTrack) : '深夜厨房序曲');
    var allTracks = Config.BGM_CATALOG || [];
    var jTab = state.jukeboxTab || 'all';
    var jPage = state.jukeboxPage || 0;

    var _mvp = getViewport(); ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);
    this._drawScrollPanel(ctx, 48, 96, 654, 1146, '#FFFBEB');
    this._drawScrollHeader(ctx, '🎵 深夜留声机 · ' + Math.max(1, allTracks.length - 1) + '首', 124, 'bold 22px sans-serif');
    Art.fillRoundRect(ctx, SCROLL_INNER.x, 184, SCROLL_INNER.w, 34, 10, '#FEF3C7', '#B45309', 2);
    Art.drawStrokedText(ctx, '当前：' + playingName + (curSetting === 'auto' ? '（自动）' : '（固定）'), 375, 201, 'bold 18px sans-serif', '#4A2C1D', null, 0);

    var jTabs = [
      { k: 'all', l: '全部' },
      { k: 'hype', l: '🔥燃向' },
      { k: 'fun', l: '🎉娱乐' },
      { k: 'chill', l: '🌙深夜' }
    ];
    for (var ti = 0; ti < jTabs.length; ti++) {
      var jx = SCROLL_INNER.x + ti * 111;
      var jAct = jTab === jTabs[ti].k;
      Art.drawGuochaoButton(ctx, jx, 224, 105, 44, {
        theme: jAct ? 'gold' : 'wood_pill', label: jTabs[ti].l, font: 'bold 18px sans-serif',
        textColor: jAct ? '#FFFBEB' : '#4A2C1D', lightStyle: !jAct
      });
      this.addHit('btn_jukebox_tab', jx, 224, 105, 44, jTabs[ti].k);
    }

    var filtered = [];
    for (var fi = 0; fi < allTracks.length; fi++) {
      if (allTracks[fi].id === 'auto') continue;
      if (jTab === 'all' || allTracks[fi].category === jTab) filtered.push(allTracks[fi]);
    }
    var pageSize = 8;
    var totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    jPage = Math.max(0, Math.min(totalPages - 1, jPage));
    var pageTracks = filtered.slice(jPage * pageSize, jPage * pageSize + pageSize);

    var barImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_bgm_bar_frame') : null;
    var autoSel = curSetting === 'auto';
    if (barImg) Art.drawNineSlice(ctx, barImg, SCROLL_INNER.x, 274, SCROLL_INNER.w, 46, 14);
    else Art.fillRoundRect(ctx, SCROLL_INNER.x, 274, SCROLL_INNER.w, 46, 12, autoSel ? '#FEF3C7' : '#FFF8EB', autoSel ? '#16A34A' : '#92400E', 3);
    if (autoSel) Art.fillRoundRect(ctx, SCROLL_INNER.x + 3, 277, SCROLL_INNER.w - 6, 40, 10, 'rgba(34, 197, 94, 0.18)', '#16A34A', 2.5);
    Art.drawStrokedText(ctx, (autoSel ? '🎵 ' : '') + '随章节自动切歌 · 智能推荐', 375, 297, 'bold 20px sans-serif', '#FFFBEB', TEXT_STROKE, 3.2);
    this.addHit('btn_jukebox_pick', SCROLL_INNER.x, 274, SCROLL_INNER.w, 46, 'auto');

    for (var i = 0; i < pageTracks.length; i++) {
      var tr = pageTracks[i];
      var col = i % 2;
      var row = Math.floor(i / 2);
      var bx = SCROLL_INNER.x + col * 225;
      var by = 328 + row * 102;
      var bw = 213;
      var bh = 94;
      var isSel = curSetting === tr.id;
      if (barImg) Art.drawNineSlice(ctx, barImg, bx, by, bw, bh, 16);
      else Art.fillRoundRect(ctx, bx, by, bw, bh, 14, isSel ? '#FEF3C7' : '#FFF8EB', isSel ? '#16A34A' : '#92400E', 3.5);
      if (isSel) Art.fillRoundRect(ctx, bx + 4, by + 4, bw - 8, bh - 8, 12, 'rgba(34, 197, 94, 0.18)', '#16A34A', 3);
      var titleStr = (isSel ? '🎵 ' : '') + tr.name;
      var tFont = titleStr.length > 8 ? 'bold 18px sans-serif' : 'bold 20px sans-serif';
      Art.drawStrokedText(ctx, titleStr, bx + 12, by + 26, tFont, '#FFFBEB', TEXT_STROKE, 3.2, 'left');
      Art.drawStrokedText(ctx, tr.tag, bx + 12, by + 64, 'bold 16px sans-serif', isSel ? '#86EFAC' : '#FEF08A', TEXT_STROKE, 2.8, 'left');
      this.addHit('btn_jukebox_pick', bx, by, bw, bh, tr.id);
    }

    if (totalPages > 1) {
      Art.drawGuochaoButton(ctx, SCROLL_INNER.x, 754, 128, 46, { theme: 'wood_pill', label: '◀ 上页', font: 'bold 18px sans-serif', textColor: '#4A2C1D', lightStyle: true, disabled: jPage <= 0 });
      if (jPage > 0) this.addHit('btn_jukebox_page', SCROLL_INNER.x, 754, 128, 46, jPage - 1);
      Art.drawStrokedText(ctx, (jPage + 1) + ' / ' + totalPages, 375, 777, 'bold 20px sans-serif', '#78350F', null, 0);
      Art.drawGuochaoButton(ctx, SCROLL_INNER.right - 128, 754, 128, 46, { theme: 'wood_pill', label: '下页 ▶', font: 'bold 18px sans-serif', textColor: '#4A2C1D', lightStyle: true, disabled: jPage >= totalPages - 1 });
      if (jPage < totalPages - 1) this.addHit('btn_jukebox_page', SCROLL_INNER.right - 128, 754, 128, 46, jPage + 1);
    }

    Art.drawGuochaoButton(ctx, 235, 818, 280, 58, { theme: 'wood_pill', label: '关闭', font: 'bold 23px sans-serif', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_jukebox_close') });
    this.addHit('btn_jukebox_close', 235, 818, 280, 58);
  };

  Renderer.prototype._renderDpsBoardModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, null);
    var tab = state.dpsBoardTab || 'levels';
    var lvHistory = (NS.Storage && NS.Storage.getLevelDpsHistory) ? NS.Storage.getLevelDpsHistory() : [];
    var list = (NS.Storage && NS.Storage.getFoodDpsRanking) ? NS.Storage.getFoodDpsRanking(tab === 'last' ? 'last' : 'total') : [];
    var top3 = (NS.Storage && NS.Storage.getTopDpsFoods) ? NS.Storage.getTopDpsFoods(3) : ['food_01', 'food_02', 'food_03'];
    var fStats = (state.save && state.save.foodStats) || {};

    var _mvp = getViewport(); ctx.fillStyle = 'rgba(20, 10, 5, 0.80)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);
    this._drawScrollPanel(ctx, 48, 118, 654, 1106, '#FFFBEB');
    this._drawScrollHeader(ctx, '🔥 厨神输出荣耀榜', 150, 'bold 25px sans-serif');

    var tabs = [
      { k: 'levels', l: '关卡输出' },
      { k: 'total', l: '历史总输出' },
      { k: 'last', l: '上局输出' }
    ];
    for (var ti = 0; ti < tabs.length; ti++) {
      var act = tab === tabs[ti].k;
      var tx = SCROLL_INNER.x + ti * 150;
      Art.drawGuochaoButton(ctx, tx, 214, 138, 46, {
        theme: act ? 'gold' : 'wood_pill', label: tabs[ti].l,
        font: 'bold 17px sans-serif', textColor: act ? '#FFFBEB' : '#4A2C1D', lightStyle: !act
      });
      this.addHit('btn_dps_tab', tx, 214, 138, 46, tabs[ti].k);
    }

    // Top-3 Culinary Glory Podium strictly inside SCROLL_INNER
    Art.fillRoundRect(ctx, SCROLL_INNER.x, 268, SCROLL_INNER.w, 198, 18, '#2A1409', '#D97706', 3);
    var podiumImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_dps_podium') : null;
    if (podiumImg) Art.drawImageContain(ctx, podiumImg, 375, 404, 360, 106);
    else Art.fillRoundRect(ctx, 195, 386, 360, 68, 14, '#78350F', '#FACC15', 3);

    var podSlots = [
      { id: top3[1] || 'food_02', x: 256, y: 368, sc: 0.92, rank: '🥈' },
      { id: top3[0] || 'food_01', x: 375, y: 344, sc: 1.18, rank: '👑' },
      { id: top3[2] || 'food_03', x: 494, y: 372, sc: 0.88, rank: '🥉' }
    ];
    var crownIc = NS.Assets ? NS.Assets.getImage('ui', 'icon_dps_crown') : null;
    for (var pi = 0; pi < podSlots.length; pi++) {
      var ps = podSlots[pi];
      var pLv = (fStats[ps.id] && fStats[ps.id].highestLv) ? fStats[ps.id].highestLv : 1;
      Art.drawFoodUnit(ctx, ps.id, ps.x, ps.y, ps.sc, pLv, this.time, false, false);
      if (pi === 1 && crownIc) Art.drawImageContain(ctx, crownIc, ps.x, ps.y - 62 + Math.sin(this.time * 3) * 3, 38, 30);
      else Art.drawStrokedText(ctx, ps.rank, ps.x, ps.y - 54, 'bold 18px sans-serif', '#FACC15', TEXT_STROKE, 2.5);
      this.addHit('btn_dps_inspect_3d', ps.x - 46, ps.y - 58, 92, 108, ps.id);
    }
    Art.drawStrokedText(ctx, '点击领奖台美食开启 3D 赏析', 375, 454, 'bold 18px sans-serif', '#FDE68A', null, 0);

    var tagImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_dps_level_tag') : null;
    function drawFlameBar(bx, by, bw, bh, ratio) {
      Art.fillRoundRect(ctx, bx, by, bw, bh, Math.floor(bh * 0.5), 'rgba(20, 10, 5, 0.72)', null, 0);
      var fw = Math.max(10, Math.round(bw * Math.max(0, Math.min(1, ratio || 0))));
      var fg = ctx.createLinearGradient(bx, by, bx + fw, by);
      fg.addColorStop(0, '#FEF08A');
      fg.addColorStop(0.5, '#F97316');
      fg.addColorStop(1, '#DC2626');
      Art.fillRoundRect(ctx, bx, by, fw, bh, Math.floor(bh * 0.5), fg, null, 0);
    }

    if (tab === 'levels') {
      if (lvHistory.length === 0) {
        Art.drawStrokedText(ctx, '暂无战斗记录，以下为出战美食基础秒伤：', 375, 490, 'bold 18px sans-serif', '#78350F', null, 0);
        var unlockedIds = (state.save && state.save.unlockedFoods) || ['food_01', 'food_02', 'food_03', 'food_04'];
        for (var bi = 0; bi < Math.min(4, unlockedIds.length); bi++) {
          var fid = unlockedIds[bi];
          var fCfg = Config.FOODS[fid];
          var baseDps = Math.round((fCfg.baseAtk || 10) * (fCfg.baseAspd || 1));
          var by = 514 + bi * 100;
          Art.fillRoundRect(ctx, SCROLL_INNER.x, by, SCROLL_INNER.w, 88, 16, '#2D180C', '#D97706', 2.8);
          var fImg0 = NS.Assets ? NS.Assets.getFoodImage(fid, 1) : null;
          if (fImg0) Art.drawImageContain(ctx, fImg0, SCROLL_INNER.x + 42, by + 44, 54, 54);
          Art.drawStrokedText(ctx, fCfg.name + ' · ' + fCfg.role, SCROLL_INNER.x + 80, by + 30, 'bold 17px sans-serif', '#FEF08A', null, 0, 'left');
          Art.drawStrokedText(ctx, '基础秒伤 ≈ ' + baseDps + '/秒  |  ' + fCfg.skillDesc, SCROLL_INNER.x + 80, by + 60, 'bold 17px sans-serif', '#FDE68A', null, 0, 'left');
        }
      } else {
        for (var li = 0; li < Math.min(4, lvHistory.length); li++) {
          var rec = lvHistory[li];
          var ly = 478 + li * 118;
          Art.fillRoundRect(ctx, SCROLL_INNER.x, ly, SCROLL_INNER.w, 108, 16, '#2D180C', rec.win ? '#FBBF24' : '#94A3B8', 2.8);
          if (tagImg) Art.drawNineSlice(ctx, tagImg, SCROLL_INNER.x + 10, ly + 8, 126, 32, 10);
          else Art.fillRoundRect(ctx, SCROLL_INNER.x + 10, ly + 8, 126, 32, 8, '#92400E', '#FBBF24', 2);
          Art.drawStrokedText(ctx, rec.title + (rec.win ? ' 胜' : ' 败'), SCROLL_INNER.x + 73, ly + 24, 'bold 18px sans-serif', '#FEF08A', TEXT_STROKE, 2.2);
          Art.drawStrokedText(ctx, '总伤 ' + Art.formatCompactNum(rec.totalDmg) + ' · MVP:' + rec.mvpName, SCROLL_INNER.x + 144, ly + 24, 'bold 18px sans-serif', '#FFFBEB', null, 0, 'left');

          var bds = rec.breakdown || [];
          for (var bi2 = 0; bi2 < Math.min(3, bds.length); bi2++) {
            var bItem = bds[bi2];
            var ry2 = ly + 46 + bi2 * 19;
            Art.drawStrokedText(ctx, bItem.shortName, SCROLL_INNER.x + 36, ry2 + 7, 'bold 16px sans-serif', '#FDE68A', null, 0);
            drawFlameBar(SCROLL_INNER.x + 74, ry2, 268, 12, bItem.ratio || 0);
            Art.drawStrokedText(ctx, Art.formatCompactNum(bItem.dmg), SCROLL_INNER.right - 14, ry2 + 7, 'bold 16px sans-serif', '#FEF08A', null, 0, 'right');
          }
        }
      }
    } else if (list.length === 0) {
      Art.drawStrokedText(ctx, '快去守夜战斗，记录你的输出王美食吧！', 375, 680, 'bold 20px sans-serif', '#78350F', null, 0);
    } else {
      for (var i = 0; i < Math.min(5, list.length); i++) {
        var it = list[i];
        var ry = 480 + i * 94;
        Art.fillRoundRect(ctx, SCROLL_INNER.x, ry, SCROLL_INNER.w, 84, 16, i === 0 ? '#4A2410' : '#2D180C', i === 0 ? '#FACC15' : '#B45309', i === 0 ? 3.5 : 2.5);
        Art.drawStrokedText(ctx, i === 0 ? '👑' : ('#' + (i + 1)), SCROLL_INNER.x + 26, ry + 42, 'bold 20px sans-serif', i === 0 ? '#FACC15' : '#FDE68A', null, 0);
        var fImg = NS.Assets ? NS.Assets.getFoodImage(it.foodId, it.highestLv) : null;
        if (fImg) Art.drawImageContain(ctx, fImg, SCROLL_INNER.x + 68, ry + 42, 50, 50);
        Art.drawStrokedText(ctx, it.name + ' (' + it.highestLv + '★)', SCROLL_INNER.x + 102, ry + 26, 'bold 16px sans-serif', '#FFFBEB', null, 0, 'left');
        drawFlameBar(SCROLL_INNER.x + 102, ry + 44, 210, 15, it.ratio || 0);
        Art.drawStrokedText(ctx, Art.formatCompactNum(it.dmg) + ' 伤', SCROLL_INNER.right - 14, ry + 28, 'bold 17px sans-serif', '#FEF08A', null, 0, 'right');
        Art.drawStrokedText(ctx, '击退 ' + it.kills + ' | 最高 ' + Art.formatCompactNum(it.bestBattleDmg), SCROLL_INNER.right - 14, ry + 58, 'bold 16px sans-serif', '#FDE68A', null, 0, 'right');
      }
    }

    Art.drawGuochaoButton(ctx, 235, 984, 280, 62, { theme: 'wood_pill', label: '关闭', font: 'bold 24px sans-serif', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_dps_close', 235, 984, 280, 62);
  };

  Renderer.prototype._renderSigninModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, null);
    var si = state.save.signin;
    var today = new Date().toISOString().slice(0, 10);
    var canClaim = si.lastClaimDate !== today && si.daysClaimed < 7;

    var _mvp = getViewport(); ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);
    this._drawScrollPanel(ctx, 48, 174, 654, 896, '#FFFBEB');
    this._drawScrollHeader(ctx, '🎁 七日守夜签到', 214, 'bold 28px sans-serif');

    var rewards = Config.SIGNIN_REWARDS;
    for (var i = 0; i < rewards.length; i++) {
      var rw = rewards[i];
      var col = i % 3, row = Math.floor(i / 3);
      var x = i === 6 ? 195 : (156 + col * 151);
      var y = 286 + row * 142;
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

    // Tomorrow's Big Reward teaser card
    var nextIdx = canClaim ? (si.daysClaimed + 1) : si.daysClaimed;
    var nextRw = nextIdx < rewards.length ? rewards[nextIdx] : null;
    var teaserY = 736;
    if (nextRw) {
      var highlight = !canClaim;
      Art.fillRoundRect(ctx, SCROLL_INNER.x, teaserY, SCROLL_INNER.w, 86, 16, highlight ? 'rgba(120, 53, 15, 0.92)' : '#FEF3C7', highlight ? '#FACC15' : '#D97706', highlight ? 3.2 : 2.2);
      var teaserText = '⏰ 明日登录即领：【' + nextRw.label + '】';
      Art.drawStrokedText(ctx, teaserText, 375, teaserY + 32, 'bold 20px sans-serif', highlight ? '#FEF08A' : '#92400E', highlight ? TEXT_STROKE : null, highlight ? 2.8 : 0);
      Art.drawStrokedText(ctx, '第 ' + nextRw.day + ' 天豪华大奖 · 记得明晚来领哦', 375, teaserY + 64, 'bold 17px sans-serif', highlight ? '#FFFBEB' : '#78350F', null, 0);
    } else {
      Art.fillRoundRect(ctx, SCROLL_INNER.x, teaserY, SCROLL_INNER.w, 86, 16, '#DCFCE7', '#16A34A', 2.8);
      Art.drawStrokedText(ctx, '🎉 七日豪礼已全部收入囊中！', 375, teaserY + 43, 'bold 21px sans-serif', '#166534', null, 0);
    }

    Art.drawGuochaoButton(ctx, 164, 852, 198, 68, { theme: canClaim ? 'jade' : 'wood_pill', label: canClaim ? '立即签到' : '今日已签', font: 'bold 22px sans-serif', textColor: canClaim ? '#FFFBEB' : '#6B7280', lightStyle: !canClaim, pressed: this.isPressed('btn_signin_claim') });
    if (canClaim) this.addHit('btn_signin_claim', 164, 852, 198, 68);

    Art.drawGuochaoButton(ctx, 388, 852, 198, 68, { theme: 'wood_pill', label: '关闭', font: 'bold 22px sans-serif', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_signin_close') });
    this.addHit('btn_signin_close', 388, 852, 198, 68);
  };

  Renderer.prototype._renderGachaModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var save = state.save || {};
    var gSt = (NS.Storage && NS.Storage.getGachaState) ? NS.Storage.getGachaState() : { freeRemaining: 1, adRemaining: 5, pityCounter: 0, pityLimit: 5, untilPity: 5, singleCoinCost: 150, multiCoinCost: 680 };
    var anim = state.gachaAnim || { phase: 'idle', timer: 0, dur: 0.55, results: [], hasJackpot: false };
    var t = this.time;

    this._addModalBackdrop(ctx, 0.88);
    this._drawScrollPanel(ctx, 48, 86, 654, 1148, '#FFFBEB');

    var hdrImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_guide_header') : null;
    if (hdrImg) ctx.drawImage(hdrImg, 156, 120, 322, 52);
    else Art.fillRoundRect(ctx, 156, 120, 322, 52, 16, '#B91C1C', '#FACC15', 3);
    Art.drawStrokedText(ctx, '🎰 深夜美食扭蛋机', 317, 146, 'bold 21px sans-serif', '#FFFBEB', '#2A1205', 3.8);
    Art.drawGuochaoButton(ctx, 486, 120, 104, 52, { theme: 'crimson', label: '关闭', font: 'bold 20px sans-serif' });
    this.addHit('btn_gacha_close', 476, 110, 124, 72);

    // Resource + Hard Pity Gauge strictly inside SCROLL_INNER (x=156, w=438)
    Art.fillRoundRect(ctx, SCROLL_INNER.x, 182, SCROLL_INNER.w, 60, 14, '#2D180C', '#D97706', 2.8);
    Art.drawCoinLabel(ctx, Art.formatCompactNum(save.totalCoins || 0), SCROLL_INNER.x + 22, 198, { align: 'left', font: 'bold 18px sans-serif', fill: '#FEF08A', stroke: null, strokeWidth: 0, iconSize: 20 });
    Art.drawStrokedText(ctx, '🧩 ' + (save.skinShards || 0) + '碎   🎫 ' + ((save.privilege && save.privilege.adFreeTickets) || 0) + '免广', SCROLL_INNER.x + SCROLL_INNER.w - 22, 198, 'bold 18px sans-serif', '#FEF08A', null, 0, 'right');
    Art.drawProgressBar25D(ctx, {
      x: SCROLL_INNER.x + 16, y: 212, w: SCROLL_INNER.w - 32, h: 22,
      ratio: Math.min(1, (gSt.pityCounter || 0) / Math.max(1, gSt.pityLimit || 5)),
      theme: 'star', time: t,
      label: '再扭 ' + gSt.untilPity + ' 次必出完整皮肤！（保底5次）',
      font: 'bold 18px sans-serif', labelColor: '#FFFBEB', labelStroke: '#2A1205', labelStrokeW: 3
    });

    // Main Gacha Machine Stage with warm golden radial spotlight & drifting starlight motes
    var gSpot = Art.getCachedRadialGradient
      ? Art.getCachedRadialGradient(ctx, 'gacha_stage_spot', 375, 404, 18, 375, 404, 240, [
          [0, '#783E1A'],
          [0.52, '#4A2613'],
          [1, '#261209']
        ])
      : '#3B2214';
    Art.fillRoundRect(ctx, SCROLL_INNER.x, 250, SCROLL_INNER.w, 314, 18, gSpot, '#FBBF24', 3.2);
    ctx.save();
    for (var gmi = 0; gmi < 10; gmi++) {
      var gmx = SCROLL_INNER.x + 28 + ((gmi * 41 + Math.sin(t * 0.9 + gmi) * 14) % (SCROLL_INNER.w - 56));
      var gmy = 540 - ((t * (14 + (gmi % 3) * 5) + gmi * 32) % 270);
      ctx.globalAlpha = 0.28 + 0.32 * Math.abs(Math.sin(t * 2.1 + gmi));
      ctx.fillStyle = gmi % 2 === 0 ? '#FEF08A' : '#FDE68A';
      ctx.beginPath(); ctx.arc(gmx, gmy, 2.2 + (gmi % 2), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    var machImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_gacha_machine') : null;
    var capGold = NS.Assets ? NS.Assets.getImage('ui', 'ui_gacha_capsule_gold') : null;
    var capPurp = NS.Assets ? NS.Assets.getImage('ui', 'ui_gacha_capsule_purple') : null;
    var isSpinning = anim.phase === 'spinning';
    var isReveal = anim.phase === 'reveal' && anim.results && anim.results.length > 0;
    var shakeX = isSpinning ? Math.sin(t * 58) * 9 : 0;
    var shakeRot = isSpinning ? Math.sin(t * 42) * 0.06 : 0;

    ctx.save();
    ctx.translate(375 + shakeX, 404);
    ctx.rotate(shakeRot);
    if (isSpinning || anim.hasJackpot) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var gg = ctx.createRadialGradient(0, 0, 14, 0, 0, 150);
      gg.addColorStop(0, 'rgba(250, 204, 21, 0.36)');
      gg.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (machImg) Art.drawImageContain(ctx, machImg, 0, 0, 256, 286);
    else Art.drawStrokedText(ctx, '🎰', 0, 0, 'bold 88px sans-serif', '#FACC15', TEXT_STROKE, 5);
    ctx.restore();

    if (isReveal) {
      var capPop = Math.min(1, anim.timer / 0.28);
      var capSc = 0.4 + 0.65 * Math.sin(capPop * Math.PI * 0.65);
      var capSprite = anim.hasJackpot ? capGold : capPurp;
      ctx.save();
      ctx.translate(375, 434);
      ctx.scale(capSc, capSc);
      if (capSprite) Art.drawImageContain(ctx, capSprite, 0, 0, 134, 134);
      else Art.drawStrokedText(ctx, anim.hasJackpot ? '🟡' : '🟣', 0, 0, 'bold 64px sans-serif', '#FACC15', null, 0);
      ctx.restore();
    }

    // Results or Public Probability Box (y=574..750)
    Art.fillRoundRect(ctx, SCROLL_INNER.x, 574, SCROLL_INNER.w, 176, 16, '#FFF6E3', '#B45309', 3);
    if (isSpinning) {
      Art.drawStrokedText(ctx, '✨ 扭蛋机高速运转中...', 375, 662, 'bold 24px sans-serif', '#EA580C', null, 0);
    } else if (isReveal) {
      var items = anim.results;
      if (items.length === 1) {
        var r0 = items[0];
        var isGold0 = r0.capsule === 'gold';
        Art.fillRoundRect(ctx, SCROLL_INNER.x + 18, 592, SCROLL_INNER.w - 36, 140, 14, isGold0 ? '#FEF3C7' : '#FFFDF7', isGold0 ? '#F59E0B' : '#A855F7', 3.5);
        var cImg0 = isGold0 ? capGold : capPurp;
        if (cImg0) Art.drawImageContain(ctx, cImg0, SCROLL_INNER.x + 76, 662, 86, 86);
        Art.drawStrokedText(ctx, r0.title, SCROLL_INNER.x + 132, 640, 'bold 21px sans-serif', isGold0 ? '#B45309' : '#4A2C1D', null, 0, 'left');
        Art.drawStrokedText(ctx, r0.desc, SCROLL_INNER.x + 132, 682, 'bold 16px sans-serif', '#78350F', null, 0, 'left');
      } else {
        for (var ri = 0; ri < Math.min(5, items.length); ri++) {
          var it = items[ri];
          var rx = SCROLL_INNER.x + 10 + ri * 85;
          var isG = it.capsule === 'gold';
          Art.fillRoundRect(ctx, rx, 590, 79, 144, 12, isG ? '#FEF3C7' : '#FFFDF7', isG ? '#F59E0B' : '#A855F7', isG ? 3 : 2);
          var cImg = isG ? capGold : capPurp;
          if (cImg) Art.drawImageContain(ctx, cImg, rx + 39, 632, 50, 50);
          Art.drawWrappedText(ctx, it.title, rx + 39, 690, 74, 19, 'bold 16px sans-serif', isG ? '#B45309' : '#4A2C1D');
        }
      }
    } else {
      Art.drawStrokedText(ctx, '公开概率 · 皮肤获取闭环', 375, 598, 'bold 18px sans-serif', '#92400E', null, 0);
      if (capGold) Art.drawImageContain(ctx, capGold, SCROLL_INNER.x + 34, 640, 34, 34);
      Art.drawStrokedText(ctx, '金胶囊16%：未拥有完整皮(5次必出)', SCROLL_INNER.x + 56, 640, 'bold 19px sans-serif', '#B45309', null, 0, 'left');
      if (capPurp) Art.drawImageContain(ctx, capPurp, SCROLL_INNER.x + 34, 680, 34, 34);
      Art.drawStrokedText(ctx, '紫胶囊44%碎片 · 25%食材币 · 15%券', SCROLL_INNER.x + 56, 680, 'bold 19px sans-serif', '#6B21A8', null, 0, 'left');
      Art.drawStrokedText(ctx, '重复皮转10碎 · 5~20碎直兑整皮', 375, 722, 'bold 18px sans-serif', '#4A2C1D', null, 0);
    }

    // 4 Action Buttons strictly inside SCROLL_INNER (unified 3-tier palette: jade / gold / wood_pill, h=74px)
    var hasFree = gSt.freeRemaining > 0;
    Art.drawGuochaoButton(ctx, SCROLL_INNER.x, 762, 212, 74, {
      theme: hasFree ? 'jade' : 'wood_pill',
      label: hasFree ? '免费扭蛋 (1)' : '今日免费已用',
      font: 'bold 19px sans-serif',
      textColor: hasFree ? '#FFFBEB' : '#6B7280', lightStyle: !hasFree,
      pressed: this.isPressed('btn_gacha_free'), btnKey: 'btn_gacha_free'
    });
    this.addHit('btn_gacha_free', SCROLL_INNER.x, 762, 212, 74);

    var canAdGacha = NS.Ad && NS.Ad.canWatch('AD_11');
    Art.drawGuochaoButton(ctx, SCROLL_INNER.x + 226, 762, 212, 74, {
      theme: canAdGacha ? 'jade' : 'wood_pill',
      label: canAdGacha ? ('🎬 视频扭 (' + gSt.adRemaining + '/5)') : '视频次数已满',
      font: 'bold 19px sans-serif',
      textColor: canAdGacha ? '#FFFBEB' : '#6B7280', lightStyle: !canAdGacha,
      pressed: this.isPressed('btn_gacha_ad'), btnKey: 'btn_gacha_ad'
    });
    if (canAdGacha) this.addHit('btn_gacha_ad', SCROLL_INNER.x + 226, 762, 212, 74);

    Art.drawGuochaoButton(ctx, SCROLL_INNER.x, 846, 212, 74, {
      theme: 'gold', label: ' ',
      font: 'bold 19px sans-serif',
      pressed: this.isPressed('btn_gacha_coin1'), btnKey: 'btn_gacha_coin1'
    });
    Art.drawCoinLabel(ctx, gSt.singleCoinCost + ' 扭1次', SCROLL_INNER.x + 106, 883 + (this.isPressed('btn_gacha_coin1') ? 3 : 0), {
      font: 'bold 19px sans-serif', fill: '#FFFBEB', stroke: '#2A1205', strokeWidth: 3.5, iconSize: 22
    });
    this.addHit('btn_gacha_coin1', SCROLL_INNER.x, 846, 212, 74);

    Art.drawGuochaoButton(ctx, SCROLL_INNER.x + 226, 846, 212, 74, {
      theme: 'gold', label: ' ',
      font: 'bold 19px sans-serif',
      pressed: this.isPressed('btn_gacha_coin5'), btnKey: 'btn_gacha_coin5'
    });
    Art.drawCoinLabel(ctx, gSt.multiCoinCost + ' 五连扭', SCROLL_INNER.x + 332, 883 + (this.isPressed('btn_gacha_coin5') ? 3 : 0), {
      font: 'bold 19px sans-serif', fill: '#FEF08A', stroke: '#2A1205', strokeWidth: 3.5, iconSize: 22
    });
    this.addHit('btn_gacha_coin5', SCROLL_INNER.x + 226, 846, 212, 74);

    Art.drawStrokedText(ctx, '每5次必出未拥有皮 · 重复转10碎', 375, 942, 'bold 18px sans-serif', '#78350F', null, 0);
  };

  Renderer.prototype._renderAchieveModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, null);
    var achState = state.save.achievements;
    var _mvp = getViewport(); ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);
    this._drawScrollPanel(ctx, 48, 118, 654, 1110, '#FFFBEB');
    this._drawScrollHeader(ctx, '🏆 成就与搞笑称号', 156, 'bold 26px sans-serif');

    var list = Config.ACHIEVEMENTS;
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var y = 228 + i * 124;
      var cur = achState.stats[a.stat] || 0;
      var done = cur >= a.target;
      var claimed = Boolean(achState.claimed[a.id]);
      Art.fillRoundRect(ctx, SCROLL_INNER.x, y, SCROLL_INNER.w, 112, 16, claimed ? '#FDE68A' : '#FFF6E3', '#92400E', 3);
      Art.drawRewardSlot(ctx, 166, y + 14, 72, 84, { iconGroup: 'ui', iconKey: 'icon_reward_title_badge', valueLabel: '+' + a.rewardCoins, valFont: 'bold 16px sans-serif', claimed: claimed });
      Art.drawStrokedText(ctx, a.name + ' [' + a.title + ']', 248, y + 28, 'bold 16px sans-serif', '#4A2C1D', null, 0, 'left');
      Art.drawStrokedText(ctx, a.desc, 248, y + 54, 'bold 17px sans-serif', '#78350F', null, 0, 'left');
      Art.drawProgressBar25D(ctx, { x: 248, y: y + 72, w: 212, h: 20, ratio: Math.min(1, cur / Math.max(1, a.target)), theme: done ? 'exp' : 'star', time: this.time, label: Math.min(cur, a.target) + '/' + a.target, font: 'bold 16px sans-serif', labelColor: '#FFFBEB', labelStroke: '#2A1205', labelStrokeW: 3 });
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
    this._addModalBackdrop(ctx, 0.85);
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
    this._addModalBackdrop(ctx, null);
    var coins = state.offlineCoins || 0;
    var _mvp = getViewport(); ctx.fillStyle = 'rgba(20, 10, 5, 0.72)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);
    this._drawScrollPanel(ctx, 95, 330, 560, 560, '#FFFBEB');
    Art.drawStrokedText(ctx, '深夜厨房离线收益', 375, 400, 'bold 36px sans-serif', '#EA580C', null, 0);
    Art.drawStrokedText(ctx, '美食们趁你不在赚到了：', 375, 452, 'bold 22px sans-serif', '#78350F', null, 0);
    Art.drawRewardSlot(ctx, 290, 480, 170, 152, { iconGroup: 'ui', iconKey: 'icon_reward_coins_l', valueLabel: '×' + coins, isGold: true });

    Art.drawGuochaoButton(ctx, 130, 665, 225, 84, { theme: 'wood_pill', label: '直接领取', font: 'bold 24px sans-serif', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_off_base', 130, 665, 225, 84);
    Art.drawGuochaoButton(ctx, 375, 665, 245, 84, { theme: 'gold', label: '🎬 翻倍领取', font: 'bold 24px sans-serif' });
    this.addHit('btn_off_double', 375, 665, 245, 84);
  };

  Renderer.prototype._renderShortcutModal = function (ctx) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, 0.80);
    this._drawScrollPanel(ctx, 72, 340, 606, 520, '#FFFBEB');
    this._drawScrollHeader(ctx, '⭐ 添加到我的小程序', 378, 'bold 26px sans-serif');
    Art.drawWrappedText(ctx, '下次秒开不迷路，随时回来守夜宵！\n首次收藏立领 100 启动金币！', 375, 488, 410, 32, 'bold 22px sans-serif', '#78350F');
    Art.drawRewardSlot(ctx, 298, 540, 154, 126, { iconGroup: 'ui', iconKey: 'icon_reward_coins_l', valueLabel: '×100', isGold: true });
    Art.drawGuochaoButton(ctx, 169, 688, 412, 74, { theme: 'jade', label: '⭐ 立即收藏领 100 金币', font: 'bold 23px sans-serif', pressed: this.isPressed('btn_shortcut_claim') });
    this.addHit('btn_shortcut_claim', 169, 688, 412, 74);
    Art.drawGuochaoButton(ctx, 255, 774, 240, 56, { theme: 'wood_pill', label: '暂不需要', font: 'bold 20px sans-serif', textColor: '#4A2C1D', lightStyle: true, pressed: this.isPressed('btn_shortcut_close') });
    this.addHit('btn_shortcut_close', 255, 774, 240, 56);
  };

  Renderer.prototype._renderHomeMoreModal = function (ctx, state) {
    this._addModalBackdrop(ctx, 0.56);
    var boxLeft = NS.Ad ? Math.max(0, NS.Ad.getLimit('AD_07') - NS.Ad.getUsedCount('AD_07')) : 0;
    var potCoins = (NS.Storage && NS.Storage.getOfflineCoins) ? NS.Storage.getOfflineCoins() : 0;
    var potReady = potCoins >= 10;
    this._drawScrollPanel(ctx, 48, 286, 654, 520, '#FFFBEB');
    var hdrImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_guide_header') : null;
    if (hdrImg) ctx.drawImage(hdrImg, 156, 322, 322, 52);
    else Art.fillRoundRect(ctx, 156, 322, 322, 52, 16, '#B91C1C', '#FACC15', 3);
    Art.drawStrokedText(ctx, '🎁 更多福利与排行', 317, 348, 'bold 21px sans-serif', '#FFFBEB', '#2A1205', 3.8);
    Art.drawGuochaoButton(ctx, 486, 322, 104, 52, { theme: 'crimson', label: '关闭', font: 'bold 20px sans-serif', pressed: this.isPressed('btn_home_more_close') });
    this.addHit('btn_home_more_close', 476, 312, 124, 72);

    var bx = SCROLL_INNER.x + 12, bw = SCROLL_INNER.w - 24;
    Art.drawGuochaoButton(ctx, bx, 404, bw, 84, {
      theme: boxLeft > 0 ? 'gold' : 'wood_pill',
      label: boxLeft > 0 ? ('🎁 免费补给箱（剩 ' + boxLeft + ' 次）') : '🎁 今日补给箱已领完',
      font: 'bold 22px sans-serif',
      textColor: boxLeft > 0 ? '#FFFBEB' : '#4A2C1D',
      lightStyle: boxLeft <= 0,
      pressed: this.isPressed('btn_supply_box')
    });
    this.addHit('btn_supply_box', bx, 404, bw, 84);
    if (boxLeft > 0) Art.drawRedDot(ctx, bx + bw - 14, 416, this.time);

    Art.drawGuochaoButton(ctx, bx, 510, bw, 84, {
      theme: potReady ? 'jade' : 'wood_pill',
      label: potReady ? ('🍲 夜宵聚宝盆（可领 +' + potCoins + '金）') : '🍲 夜宵聚宝盆（慢炖中）',
      font: 'bold 22px sans-serif',
      textColor: potReady ? '#FFFBEB' : '#4A2C1D',
      lightStyle: !potReady,
      pressed: this.isPressed('btn_home_offline_pot')
    });
    this.addHit('btn_home_offline_pot', bx, 510, bw, 84);
    if (potReady) Art.drawRedDot(ctx, bx + bw - 14, 522, this.time);

    Art.drawGuochaoButton(ctx, bx, 616, bw, 84, {
      theme: 'azure',
      label: '🏆 深夜厨神排行榜',
      font: 'bold 22px sans-serif',
      pressed: this.isPressed('btn_rank')
    });
    this.addHit('btn_rank', bx, 616, bw, 84);
  };

  Renderer.prototype._renderPauseModal = function (ctx) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, 0.82);
    this._lastPauseScrollRect = { x: 48, y: 276, w: 654, h: 584 };
    this._drawScrollPanel(ctx, 48, 276, 654, 584, '#FFFBEB');
    this._drawScrollHeader(ctx, '游戏暂停', 332, 'bold 30px sans-serif', { vectorIcon: 'pause' });
    Art.fillRoundRect(ctx, SCROLL_INNER.x, 406, SCROLL_INNER.w, 48, 14, '#FEF3C7', '#D97706', 2.8);
    Art.drawStrokedText(ctx, '守住5份=★★★ · 全丢光可复活', 375, 430, 'bold 20px sans-serif', '#92400E', null, 0);

    // Row 1: Large Emerald Primary CTA (412x86, 28px bold)
    Art.drawGuochaoButton(ctx, 169, 476, 412, 86, { theme: 'jade', vectorIcon: 'play', iconSize: 24, label: '继续守夜', font: 'bold 28px sans-serif', pressed: this.isPressed('btn_pause_resume') });
    this.addHit('btn_pause_resume', 169, 476, 412, 86);

    // Row 2: Symmetrical 2-Column Warm-Gold Functional Cards (198x92 each, single-row icon + text)
    Art.drawGuochaoButton(ctx, 169, 586, 198, 92, { theme: 'gold', vectorIcon: 'retry', iconSize: 24, label: '重新开始', font: 'bold 22px sans-serif', textColor: '#FFFBEB', pressed: this.isPressed('btn_pause_retry') });
    this.addHit('btn_pause_retry', 169, 586, 198, 92);
    Art.drawGuochaoButton(ctx, 383, 586, 198, 92, { theme: 'gold', vectorIcon: 'audio', iconSize: 24, label: '音效设置', font: 'bold 22px sans-serif', textColor: '#FFFBEB', pressed: this.isPressed('btn_pause_settings') });
    this.addHit('btn_pause_settings', 383, 586, 198, 92);

    // Row 3: Symmetrical 2-Column Warm-Wood Secondary Cards (198x92 each, single-row icon + text)
    Art.drawGuochaoButton(ctx, 169, 702, 198, 92, { theme: 'wood_pill', vectorIcon: 'book', iconSize: 24, label: '重温教程', font: 'bold 22px sans-serif', textColor: '#FFFBEB', lightStyle: true, pressed: this.isPressed('btn_replay_tutorial') });
    this.addHit('btn_replay_tutorial', 169, 702, 198, 92);
    Art.drawGuochaoButton(ctx, 383, 702, 198, 92, { theme: 'wood_pill', vectorIcon: 'home', iconSize: 24, label: '返回主页', font: 'bold 22px sans-serif', textColor: '#FFFBEB', lightStyle: true, pressed: this.isPressed('btn_pause_home') });
    this.addHit('btn_pause_home', 383, 702, 198, 92);
  };

  Renderer.prototype._renderNameModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, null);
    var nm = state.nameModal || {};
    var draft = nm.draft || (state.save && state.save.playerName) || '';
    var _mvp = getViewport(); ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);
    this._drawScrollPanel(ctx, 48, 176, 654, 860, '#FFFBEB');
    this._drawScrollHeader(ctx, '🏆 厨神留名仪式', 210, 'bold 28px sans-serif');
    Art.fillRoundRect(ctx, SCROLL_INNER.x + 12, 292, SCROLL_INNER.w - 24, 64, 14, '#FFFBEB', '#D97706', 2.5);
    Art.drawWrappedText(ctx, nm.fromFirstWin ? '首战告捷！留下守护大名刻上荣誉牌匾！' : '修改厨神大名，通关享专属花式表扬！', 375, 324, SCROLL_INNER.w - 48, 26, 'bold 19px sans-serif', '#78350F');

    var pImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_name_plaque') : null;
    if (pImg) ctx.drawImage(pImg, SCROLL_INNER.x + 14, 374, SCROLL_INNER.w - 28, 68);
    else Art.fillRoundRect(ctx, SCROLL_INNER.x + 14, 374, SCROLL_INNER.w - 28, 68, 16, '#4A2812', '#FACC15', 3);
    Art.drawStrokedText(ctx, draft ? ('👑 ' + draft) : '点击下方输入大名或摇骰子', 375, 408, 'bold 22px sans-serif', '#FEF08A', '#2A1205', 3.5);

    Art.drawGuochaoButton(ctx, SCROLL_INNER.x + 14, 456, SCROLL_INNER.w - 28, 74, {
      theme: 'wood_pill', label: draft ? ('✏️ 改名：' + draft) : '✏️ 输入厨神大名（1~8字）', font: 'bold 21px sans-serif', textColor: '#4A2C1D', lightStyle: true
    });
    this.addHit('btn_name_edit', SCROLL_INNER.x + 14, 456, SCROLL_INNER.w - 28, 74);

    Art.drawGuochaoButton(ctx, SCROLL_INNER.x + 14, 546, SCROLL_INNER.w - 28, 74, {
      theme: 'gold', label: '🎲 随机神仙大名', font: 'bold 22px sans-serif'
    });
    this.addHit('btn_name_dice', SCROLL_INNER.x + 14, 546, SCROLL_INNER.w - 28, 74);

    Art.drawGuochaoButton(ctx, SCROLL_INNER.x + 14, 636, SCROLL_INNER.w - 28, 80, {
      theme: 'jade', label: '✨ 鎏金刻名确认', font: 'bold 25px sans-serif'
    });
    this.addHit('btn_name_confirm', SCROLL_INNER.x + 14, 636, SCROLL_INNER.w - 28, 80);

    Art.drawGuochaoButton(ctx, 215, 734, 320, 72, {
      theme: 'wood_pill', label: '稍后再说', font: 'bold 21px sans-serif', textColor: '#4A2C1D', lightStyle: true
    });
    this.addHit('btn_name_close', 215, 734, 320, 72);
  };

  Renderer.prototype._renderSettingsModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, null);
    var st = state.save.settings;
    var _mvp = getViewport(); ctx.fillStyle = 'rgba(16, 8, 4, 0.86)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);
    this._drawScrollPanel(ctx, 48, 128, 654, 1036, '#FFFBEB');
    this._drawScrollHeader(ctx, '厨房设置', 164, 'bold 28px sans-serif');
    var cleanOn = st.cleanVfx !== false;
    var items = [
      { id: 'btn_set_music', label: '背景音乐: ' + (st.music ? '开启' : '关闭'), y: 244, active: st.music },
      { id: 'btn_set_sfx', label: '战斗音效: ' + (st.sfx ? '开启' : '关闭'), y: 326, active: st.sfx },
      { id: 'btn_set_vib', label: '震动反馈: ' + (st.vibration ? '开启' : '关闭'), y: 408, active: st.vibration },
      { id: 'btn_set_qual', label: '画面品质: ' + (st.quality === 'high' ? '高' : (st.quality === 'medium' ? '中' : '低')), y: 490, active: true },
      { id: 'btn_set_clean_vfx', label: '特效模式: ' + (cleanOn ? '清爽(推荐)' : '华丽'), y: 572, active: cleanOn }
    ];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      Art.drawGuochaoButton(ctx, 182, it.y, 386, 72, { theme: it.active ? 'jade' : 'wood_pill', label: it.label, font: 'bold 22px sans-serif', textColor: it.active ? '#FFFBEB' : '#4A2C1D', lightStyle: !it.active, pressed: this.isPressed(it.id) });
      this.addHit(it.id, 182, it.y, 386, 72);
    }

    Art.drawGuochaoButton(ctx, 182, 658, 186, 72, { theme: 'wood_pill', label: '用户协议', font: 'bold 20px sans-serif', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_set_terms', 182, 658, 186, 72);
    Art.drawGuochaoButton(ctx, 382, 658, 186, 72, { theme: 'wood_pill', label: '隐私政策', font: 'bold 20px sans-serif', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_set_privacy', 382, 658, 186, 72);

    Art.drawGuochaoButton(ctx, 182, 744, 386, 72, { theme: 'gold', label: state.save.miniProgramAdded ? '已收藏我的小程序' : '添加到我的小程序 (+50币)', font: 'bold 20px sans-serif' });
    this.addHit('btn_add_my_miniprogram', 182, 744, 386, 72);

    Art.drawGuochaoButton(ctx, 182, 830, 386, 76, { theme: 'jade', label: '完 成', font: 'bold 25px sans-serif' });
    this.addHit('btn_set_close', 182, 830, 386, 76);

    Art.drawStrokedText(ctx, '当前版本：' + (Config.APP_VERSION || 'v1.10.0'), 375, 944, 'bold 20px sans-serif', '#78350F', null, 0);
  };

  Renderer.prototype._renderLegalModal = function (ctx, legalType) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, null);
    var isPrivacy = legalType === 'privacy';
    var _mvp = getViewport(); ctx.fillStyle = 'rgba(16, 8, 4, 0.88)'; ctx.fillRect(_mvp.viewLeft, _mvp.viewTop, _mvp.viewW, _mvp.viewH);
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

    Art.fillRoundRect(ctx, SCROLL_INNER.x, 284, SCROLL_INNER.w, 546, 18, '#FFF6E3', '#D97706', 3);
    for (var i = 0; i < lines.length; i++) {
      Art.drawWrappedText(ctx, lines[i], 375, 356 + i * 124, 398, 26, 'bold 17px sans-serif', '#4A2C1D');
    }

    Art.drawGuochaoButton(ctx, 215, 854, 320, 68, { theme: 'jade', label: '我已知晓', font: 'bold 24px sans-serif' });
    this.addHit('btn_legal_close', 215, 854, 320, 68);
  };

  Renderer.prototype._renderMockAdModal = function (ctx, mockAd) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this._addModalBackdrop(ctx, 0.90);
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
    var wSt = state.wardrobe || { kind: 'food', id: 'food_01', skinId: 'default', previewAnim: 0, yaw: 0, zoom: 1, animMode: 'idle', previewLv: 1 };
    var isEnemy = wSt.kind === 'enemy';
    var themes = isEnemy ? (Config.ENEMY_SKIN_THEMES || []) : (Config.FOOD_SKIN_THEMES || []);
    var info = isEnemy ? (Config.ENEMIES[wSt.id] || {}) : (Config.FOODS[wSt.id] || {});
    var selSkin = wSt.skinId || 'default';
    var theme = (isEnemy ? Config.ENEMY_SKIN_THEME_MAP : Config.FOOD_SKIN_THEME_MAP)[selSkin] || themes[0];
    var save = state.save;
    var quality = (save && save.settings && save.settings.quality) || 'high';

    this._addModalBackdrop(ctx, 0.88);
    this._drawScrollPanel(ctx, 48, 86, 654, 1148, '#FFFBEB');

    var wHeaderImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_guide_header') : null;
    if (wHeaderImg) ctx.drawImage(wHeaderImg, 156, 120, 322, 52);
    else Art.fillRoundRect(ctx, 156, 120, 322, 52, 16, '#B91C1C', '#FACC15', 3);
    Art.drawStrokedText(ctx, '3D赏析 · ' + (info.name || wSt.id), 317, 146, 'bold 20px sans-serif', '#FFFBEB', '#2A1205', 3.8);
    Art.drawGuochaoButton(ctx, 486, 120, 104, 52, { theme: 'crimson', label: '关闭', font: 'bold 20px sans-serif' });
    this.addHit('btn_wardrobe_close', 476, 110, 124, 72);

    // Interactive 2.5D/3D Turntable Showcase strictly inside SCROLL_INNER
    if (Art.drawModelViewerStage) {
      Art.drawModelViewerStage(ctx, wSt, 375, 342, SCROLL_INNER.w, 308, this.time, quality);
    }
    var tierInfo = Config.getSkinTierInfo ? Config.getSkinTierInfo(wSt.kind, wSt.id) : { badge: '🎩 多部件装扮', color: '#38BDF8' };
    Art.fillRoundRect(ctx, 166, 198, 178, 30, 10, 'rgba(30, 15, 8, 0.88)', tierInfo.color, 2);
    Art.drawStrokedText(ctx, tierInfo.badge, 255, 213, 'bold 16px sans-serif', '#FFFBEB', null, 0);
    Art.fillRoundRect(ctx, 434, 198, 150, 30, 10, 'rgba(30, 15, 8, 0.88)', '#FACC15', 2);
    Art.drawStrokedText(ctx, '↔ 拖动3D旋转', 509, 213, 'bold 16px sans-serif', '#FEF08A', null, 0);
    this.addHit('btn_wardrobe_preview', SCROLL_INNER.x, 188, SCROLL_INNER.w, 308);

    // 3D Viewer Controls: Zoom (1x/1.5x/2x), Anim (idle/attack), Lv (1~5)
    var zoomVal = wSt.zoom || 1.0;
    var animMode = wSt.animMode || 'idle';
    var pLv = wSt.previewLv || 1;
    Art.drawGuochaoButton(ctx, SCROLL_INNER.x, 504, 134, 44, { theme: 'azure', label: '🔍 ' + zoomVal + 'x', font: 'bold 16px sans-serif' });
    this.addHit('btn_mv_zoom', SCROLL_INNER.x, 504, 134, 44);
    Art.drawGuochaoButton(ctx, SCROLL_INNER.x + 142, 504, 138, 44, { theme: animMode === 'attack' ? 'crimson' : 'wood_pill', label: animMode === 'attack' ? '⚔️ 攻击态' : '😌 待机态', font: 'bold 16px sans-serif', textColor: animMode === 'attack' ? '#FFFBEB' : '#4A2C1D', lightStyle: animMode !== 'attack' });
    this.addHit('btn_mv_anim', SCROLL_INNER.x + 142, 504, 138, 44);
    if (!isEnemy) {
      Art.drawGuochaoButton(ctx, SCROLL_INNER.x + 288, 504, 150, 44, { theme: 'gold', label: '⭐ 形态 Lv' + pLv, font: 'bold 16px sans-serif' });
      this.addHit('btn_mv_lv', SCROLL_INNER.x + 288, 504, 150, 44);
    } else {
      Art.fillRoundRect(ctx, SCROLL_INNER.x + 288, 504, 150, 44, 12, '#4A2C1D', '#D97706', 2);
      Art.drawStrokedText(ctx, '赏金 ' + (info.gold || 10) + '币', SCROLL_INNER.x + 363, 526, 'bold 18px sans-serif', '#FEF08A', null, 0);
    }

    // 5 Skin Cards strictly inside SCROLL_INNER (82*5 + 7*4 = 438)
    for (var i = 0; i < themes.length; i++) {
      var th = themes[i];
      var cx = SCROLL_INNER.x + i * 89;
      var cy = 558;
      var unlocked = isEnemy
        ? (NS.Storage && NS.Storage.isEnemySkinUnlocked ? NS.Storage.isEnemySkinUnlocked(wSt.id, th.id) : th.id === 'default')
        : (NS.Storage && NS.Storage.isFoodSkinUnlocked ? NS.Storage.isFoodSkinUnlocked(wSt.id, th.id) : th.id === 'default');
      var equipped = isEnemy
        ? ((NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(wSt.id) : 'default') === th.id)
        : ((NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(wSt.id) : 'default') === th.id);
      var isPicked = selSkin === th.id;
      Art.fillRoundRect(ctx, cx, cy, 82, 146, 14, isPicked ? '#FEF3C7' : '#FFF6E3', isPicked ? '#F97316' : '#92400E', isPicked ? 4 : 2.2);
      Art.fillRoundRect(ctx, cx + 6, cy + 8, 70, 24, 7, th.color || '#F59E0B', null, 0);
      Art.drawStrokedText(ctx, th.name, cx + 41, cy + 20, 'bold 16px sans-serif', '#FFFFFF', null, 0);
      var shortLines = (th.shortDesc || th.desc || '').split('\n');
      for (var sl = 0; sl < shortLines.length; sl++) {
        Art.drawStrokedText(ctx, shortLines[sl], cx + 41, cy + 62 + sl * 20, 'bold 16px sans-serif', '#4A2C1D', null, 0);
      }
      Art.drawStrokedText(ctx, unlocked ? (equipped ? '✅穿戴' : '已解锁') : (th.adCost + '广/' + th.shardCost + '碎'), cx + 41, cy + 126, 'bold 16px sans-serif', unlocked ? '#15803D' : '#B45309', null, 0);
      this.addHit('btn_wardrobe_pick_skin', cx, cy, 82, 146, th.id);
    }

    Art.fillRoundRect(ctx, SCROLL_INNER.x, 716, SCROLL_INNER.w, 134, 18, '#FFF6E3', '#B45309', 3);
    Art.drawStrokedText(ctx, '【' + theme.name + '】专属效果与视听', 375, 744, 'bold 19px sans-serif', '#EA580C', null, 0);
    Art.drawWrappedText(ctx, theme.desc + ' | ' + theme.fxDesc, 375, 784, SCROLL_INNER.w - 12, 23, 'bold 18px sans-serif', '#4A2C1D');
    Art.drawStrokedText(ctx, '皮肤碎片：🧩 ' + (save.skinShards || 0) + ' · 扭蛋可获整皮/碎', 375, 828, 'bold 18px sans-serif', '#7C3AED', null, 0);

    var curUnlocked = isEnemy
      ? (NS.Storage && NS.Storage.isEnemySkinUnlocked ? NS.Storage.isEnemySkinUnlocked(wSt.id, selSkin) : selSkin === 'default')
      : (NS.Storage && NS.Storage.isFoodSkinUnlocked ? NS.Storage.isFoodSkinUnlocked(wSt.id, selSkin) : selSkin === 'default');
    var curEquipped = isEnemy
      ? ((NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(wSt.id) : 'default') === selSkin)
      : ((NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(wSt.id) : 'default') === selSkin);

    if (curEquipped) {
      Art.drawGuochaoButton(ctx, 215, 868, 320, 68, { theme: 'jade', label: '✅ 当前已穿戴', font: 'bold 22px sans-serif' });
    } else if (curUnlocked) {
      Art.drawGuochaoButton(ctx, 215, 868, 320, 68, { theme: 'jade', label: '✨ 立即穿戴', font: 'bold 22px sans-serif' });
      this.addHit('btn_wardrobe_equip', 215, 868, 320, 68);
    } else {
      var adProg = NS.Storage && NS.Storage.getSkinAdProgress ? NS.Storage.getSkinAdProgress(wSt.kind, wSt.id, selSkin) : 0;
      Art.drawGuochaoButton(ctx, SCROLL_INNER.x, 868, 212, 68, {
        theme: 'azure', label: '🎬 广告(' + adProg + '/' + theme.adCost + ')', font: 'bold 17px sans-serif'
      });
      this.addHit('btn_wardrobe_ad', SCROLL_INNER.x, 868, 212, 68);

      Art.drawGuochaoButton(ctx, SCROLL_INNER.x + 226, 868, 212, 68, {
        theme: 'gold', label: '🧩 碎片兑换(' + theme.shardCost + ')', font: 'bold 17px sans-serif'
      });
      this.addHit('btn_wardrobe_shard', SCROLL_INNER.x + 226, 868, 212, 68);

      if (Config.MonetizationConfig && Config.MonetizationConfig.ENABLE_IAP === true) {
        var iapLabel = '⚡ ' + String.fromCharCode(165) + theme.iapPrice + ' 直领解锁';
        Art.drawGuochaoButton(ctx, 195, 950, 360, 64, { theme: 'crimson', label: iapLabel, font: 'bold 20px sans-serif' });
        this.addHit('btn_wardrobe_iap', 195, 950, 360, 64);
      }
    }
  };

  Renderer.prototype._renderGuideModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var tab = state.guideTab || 'synergy';
    var save = state.save || { unlockedFoods: [] };

    this._addModalBackdrop(ctx, 0.86);
    this._drawScrollPanel(ctx, 48, 86, 654, 1162, '#FFFBEB');

    var hdrImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_guide_header') : null;
    if (hdrImg) ctx.drawImage(hdrImg, 156, 120, 322, 52);
    else Art.fillRoundRect(ctx, 156, 120, 322, 52, 16, '#B91C1C', '#FACC15', 3);
    Art.drawStrokedText(ctx, '📖 深夜厨房攻略宝典', 317, 146, 'bold 21px sans-serif', '#FFFBEB', '#2A1205', 3.8);
    Art.drawGuochaoButton(ctx, 486, 120, 104, 52, { theme: 'crimson', label: '关闭', font: 'bold 20px sans-serif' });
    this.addHit('btn_guide_close', 476, 110, 124, 72);

    var gTabs = [
      { k: 'synergy', l: '套餐配方' },
      { k: 'roles', l: '美食职阶' },
      { k: 'lineups', l: '推荐阵容' }
    ];
    for (var ti = 0; ti < gTabs.length; ti++) {
      var isAct = tab === gTabs[ti].k;
      Art.drawGuochaoButton(ctx, SCROLL_INNER.x + ti * 150, 184, 138, 46, {
        theme: isAct ? 'gold' : 'wood_pill', label: gTabs[ti].l, font: 'bold 17px sans-serif', textColor: isAct ? '#FFFBEB' : '#4A2C1D', lightStyle: !isAct
      });
      this.addHit('btn_guide_tab', SCROLL_INNER.x + ti * 150, 184, 138, 46, gTabs[ti].k);
    }

    if (tab === 'synergy') {
      var syns = Config.SYNERGIES || [];
      for (var si = 0; si < syns.length; si++) {
        var syn = syns[si];
        var sy = 242 + si * 102;
        var missingNames = [];
        for (var r = 0; r < syn.requires.length; r++) {
          var fid = syn.requires[r];
          if (!save.unlockedFoods || save.unlockedFoods.indexOf(fid) === -1) {
            var fc = Config.FOODS[fid] || {};
            missingNames.push((fc.shortName || fid) + '(第' + (fc.unlockChapter || 1) + '章)');
          }
        }
        Art.fillRoundRect(ctx, SCROLL_INNER.x, sy, SCROLL_INNER.w, 94, 14, '#FFF6E3', syn.color || '#D97706', 2.8);
        for (var fi = 0; fi < syn.requires.length; fi++) {
          var reqId = syn.requires[fi];
          var fx = SCROLL_INNER.x + 28 + fi * 54;
          Art.drawFoodUnit(ctx, reqId, fx, sy + 42, 0.42, 1, this.time, false, false);
          this.addHit('btn_guide_jump_food', fx - 22, sy + 14, 44, 56, reqId);
          if (fi < syn.requires.length - 1) {
            Art.drawStrokedText(ctx, '+', fx + 27, sy + 42, 'bold 16px sans-serif', '#B45309', null, 0);
          }
        }
        Art.drawStrokedText(ctx, '= ' + syn.name, SCROLL_INNER.x + 178, sy + 26, 'bold 17px sans-serif', '#EA580C', null, 0, 'left');
        Art.drawWrappedText(ctx, syn.desc, SCROLL_INNER.x + 178, sy + 50, 250, 20, 'bold 16px sans-serif', '#4A2C1D', 'left', true);
        var stText = missingNames.length === 0 ? '✅ 已解锁' : ('🔒 缺' + missingNames[0]);
        Art.drawStrokedText(ctx, stText, SCROLL_INNER.right - 10, sy + 24, 'bold 16px sans-serif', missingNames.length === 0 ? '#15803D' : '#92400E', null, 0, 'right');
      }
    } else if (tab === 'roles') {
      var roles = Config.CULINARY_ROLES || [];
      for (var ri = 0; ri < roles.length; ri++) {
        var rl = roles[ri];
        var ry = 244 + ri * 204;
        Art.fillRoundRect(ctx, SCROLL_INNER.x, ry, SCROLL_INNER.w, 192, 16, '#FFF6E3', rl.color || '#D97706', 3);
        var bImg = NS.Assets ? NS.Assets.getImage('ui', rl.badgeKey) : null;
        if (bImg) Art.drawImageContain(ctx, bImg, SCROLL_INNER.x + 42, ry + 56, 68, 68);
        Art.drawStrokedText(ctx, rl.name + ' · ' + rl.tag, SCROLL_INNER.x + 84, ry + 24, 'bold 19px sans-serif', rl.color || '#EA580C', null, 0, 'left');
        Art.drawWrappedText(ctx, rl.rangeText + ' | 站位:' + rl.positionTip, SCROLL_INNER.x + 84, ry + 48, 344, 20, 'bold 16px sans-serif', '#78350F', 'left', true);
        Art.drawWrappedText(ctx, '【' + rl.passiveName + '】' + rl.passiveDesc, SCROLL_INNER.x + 84, ry + 78, 344, 20, 'bold 16px sans-serif', '#0369A1', 'left', true);
        for (var mi = 0; mi < rl.members.length && mi < 8; mi++) {
          var mfId = rl.members[mi];
          var mfx = SCROLL_INNER.x + 28 + mi * 54;
          Art.drawFoodUnit(ctx, mfId, mfx, ry + 150, 0.42, 1, this.time, false, false);
          this.addHit('btn_guide_jump_food', mfx - 22, ry + 124, 44, 52, mfId);
        }
      }
    } else {
      var lineups = Config.GUIDE_LINEUPS || [];
      for (var li = 0; li < lineups.length; li++) {
        var lu = lineups[li];
        var ly = 244 + li * 116;
        Art.fillRoundRect(ctx, SCROLL_INNER.x, ly, SCROLL_INNER.w, 108, 14, '#FFF6E3', lu.color || '#D97706', 2.8);
        Art.drawStrokedText(ctx, lu.name + ' [' + lu.tag + ']', SCROLL_INNER.x + 14, ly + 22, 'bold 16px sans-serif', lu.color || '#EA580C', null, 0, 'left');
        Art.drawWrappedText(ctx, lu.desc, SCROLL_INNER.x + 14, ly + 42, SCROLL_INNER.w - 28, 19, 'bold 16px sans-serif', '#4A2C1D', 'left', true);
        for (var lfi = 0; lfi < lu.foods.length; lfi++) {
          var lfid = lu.foods[lfi];
          Art.drawFoodUnit(ctx, lfid, SCROLL_INNER.x + 36 + lfi * 62, ly + 84, 0.36, 1, this.time, false, false);
        }
      }
      var tips = Config.GUIDE_TIPS || [];
      Art.drawStrokedText(ctx, '💡 实战进阶小技巧', 375, 722, 'bold 18px sans-serif', '#B45309', null, 0);
      for (var tpi = 0; tpi < tips.length; tpi++) {
        var tp = tips[tpi];
        var tpy = 740 + tpi * 76;
        Art.fillRoundRect(ctx, SCROLL_INNER.x, tpy, SCROLL_INNER.w, 68, 12, '#FEF3C7', '#D97706', 2.2);
        Art.drawStrokedText(ctx, tp.icon + ' ' + tp.title, SCROLL_INNER.x + 12, tpy + 16, 'bold 18px sans-serif', '#78350F', null, 0, 'left');
        Art.drawWrappedText(ctx, tp.desc, SCROLL_INNER.x + 12, tpy + 35, SCROLL_INNER.w - 24, 19, 'bold 16px sans-serif', '#4A2C1D', 'left', true);
      }
    }
    Art.drawGuochaoButton(ctx, 205, 1064, 340, 52, { theme: 'azure', label: '🎓 重温小白教程', font: 'bold 19px sans-serif' });
    this.addHit('btn_replay_tutorial', 205, 1064, 340, 52);
  };

  return { Renderer: Renderer, drawStrokedText: Art.drawStrokedText };
});
