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

  function Renderer() {
    this.hitRegions = [];
    this.time = 0;
    this.pressedId = null;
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
    this.clearHitRegions();

    if (state.screen === 'HOME') this._renderHome(ctx, state);
    else if (state.screen === 'LEVEL_SELECT') this._renderLevelSelect(ctx, state);
    else if (state.screen === 'CODEX') this._renderCodex(ctx, state);
    else if (state.screen === 'DECOR') this._renderDecor(ctx, state);
    else if (state.screen === 'DAILY') this._renderDaily(ctx, state);
    else if (state.screen === 'RANK') this._renderRank(ctx, state);
    else if (state.screen === 'BATTLE') this._renderBattle(ctx, state);

    if (state.signinOpen) this._renderSigninModal(ctx, state);
    if (state.achieveOpen) this._renderAchieveModal(ctx, state);
    if (state.offlineOpen) this._renderOfflineModal(ctx, state);
    if (state.shareCardOpen) this._renderShareCardModal(ctx, state);
    if (state.settingsOpen) this._renderSettingsModal(ctx, state);
    if (state.legalType) this._renderLegalModal(ctx, state.legalType);
    if (state.pauseOpen) this._renderPauseModal(ctx, state);
    if (state.mockAd && state.mockAd.active) this._renderMockAdModal(ctx, state.mockAd);

    if (state.toast && state.toast.timer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.toast.timer * 3);
      Art.fillRoundRect(ctx, 85, 138, 580, 62, 20, 'rgba(30, 15, 8, 0.94)', state.toast.color || '#FACC15', 3.5);
      Art.drawStrokedText(ctx, state.toast.text, 375, 169, 'bold 23px sans-serif', state.toast.color || '#FEF08A', TEXT_STROKE, 3.5);
      ctx.restore();
    }

    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { simulated: false };
    if (insets && insets.simulated) {
      Art.fillRoundRect(ctx, insets.capsuleLeft, insets.top, insets.capsuleWidth, insets.capsuleHeight, 26, 'rgba(15, 23, 42, 0.72)', '#94A3B8', 2.5);
      Art.drawStrokedText(ctx, '•••  |  ◎', insets.capsuleLeft + insets.capsuleWidth * 0.5, insets.top + insets.capsuleHeight * 0.5, 'bold 20px sans-serif', '#FFFFFF', null, 0);
    }
  };

  // ==================== HOME SCREEN ====================
  Renderer.prototype._renderHome = function (ctx, state) {
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    var save = state.save;
    var quality = (save && save.settings && save.settings.quality) || 'high';
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { top: 0, capsuleBottom: 0 };
    var safeTop = insets.capsuleBottom > 0 ? (insets.capsuleBottom + 10) : 24;
    var dots = NS.Storage ? NS.Storage.getRedDots() : {};

    var extHomeBg = NS.Assets ? NS.Assets.getImage('bg', 'home_kitchen') : null;
    if (extHomeBg) {
      ctx.drawImage(extHomeBg, 0, 0, W, H);
      ctx.fillStyle = 'rgba(255, 251, 235, 0.22)';
      ctx.fillRect(0, 0, W, H);
    } else {
      var grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#FFFBEB');
      grad.addColorStop(0.5, '#E0F2FE');
      grad.addColorStop(1, '#FDE68A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    // Rotating Sunburst & floating particles behind Captain Burger
    Art.drawSunburst(ctx, 375, 495, 540, this.time, quality !== 'low');

    // Top-left resources pill (stays below/left of safe area)
    Art.fillRoundRect(ctx, 20, safeTop + 2, 330, 54, 18, 'rgba(74, 44, 29, 0.88)', '#FBBF24', 3.5);
    Art.drawStrokedText(ctx, '🪙 ' + save.totalCoins + '   🥩 ' + save.totalIngredients + '   ★ ' + NS.Storage.getTotalStars(), 185, safeTop + 29, 'bold 21px sans-serif', '#FFFBEB', null, 0);

    // Top-right Sign-in / Achieve / Settings buttons (shifted below capsule if needed)
    Art.drawCandyButton(ctx, 376, safeTop, 110, 58, { label: '签到', font: 'bold 22px sans-serif', topColor: '#F472B6', botColor: '#DB2777', bevelColor: '#831843', pressed: this.isPressed('btn_signin') });
    this.addHit('btn_signin', 376, safeTop, 110, 58);
    if (dots.signin) Art.drawRedDot(ctx, 478, safeTop + 6, this.time);
    if (save.signin.daysClaimed < 2) {
      Art.fillRoundRect(ctx, 356, safeTop + 62, 150, 22, 9, '#4A2C1D', '#FACC15', 2);
      Art.drawStrokedText(ctx, 'D2送寿司忍者!', 431, safeTop + 73, 'bold 13px sans-serif', '#FEF08A', null, 0);
    }

    Art.drawCandyButton(ctx, 498, safeTop, 110, 58, { label: '成就', font: 'bold 22px sans-serif', topColor: '#A78BFA', botColor: '#7C3AED', bevelColor: '#4C1D95', pressed: this.isPressed('btn_achieve') });
    this.addHit('btn_achieve', 498, safeTop, 110, 58);
    if (dots.achieve) Art.drawRedDot(ctx, 600, safeTop + 6, this.time);

    Art.drawCandyButton(ctx, 620, safeTop, 110, 58, { label: '设置', font: 'bold 22px sans-serif', topColor: '#F8FAFC', botColor: '#CBD5E1', bevelColor: '#64748B', textColor: '#4A2C1D', pressed: this.isPressed('btn_settings') });
    this.addHit('btn_settings', 620, safeTop, 110, 58);

    // Title sign (external commercial logo if loaded, fallback vector)
    var titleY = Math.max(116, safeTop + 84);
    if (!Art.drawLogoTitle || !Art.drawLogoTitle(ctx, 375, titleY + 84, 580, 195, this.time)) {
      Art.fillRoundRect(ctx, 85, titleY, 580, 170, 28, '#FEF08A', OUTLINE, 6);
      Art.fillRoundRect(ctx, 98, titleY + 10, 554, 150, 22, '#FFFBEB', '#F59E0B', 3);
      Art.drawStrokedText(ctx, '别动我的夜宵', 375, titleY + 68, 'bold 60px sans-serif', '#F97316', TEXT_STROKE, 8);
      Art.drawStrokedText(ctx, '深夜厨房 · 美食军团守卫战', 375, titleY + 128, 'bold 24px sans-serif', '#FFFBEB', TEXT_STROKE, 4.5);
    }

    // Hero dynamic Captain Burger & peeking greedy cat mascot (clean Lv1 hero art)
    Art.drawFoodUnit(ctx, 'food_01', 350, 495, 2.35, 1, this.time, false, false);
    Art.drawFoodUnit(ctx, 'food_02', 165, 540, 1.55, 1, this.time + 0.8, false, false);
    Art.drawFoodUnit(ctx, 'food_03', 530, 540, 1.55, 1, this.time + 1.6, false, false);
    if (Art.drawGreedyCatMascot) {
      Art.drawGreedyCatMascot(ctx, 636, 610, 1.05, this.time);
    } else {
      Art.drawEnemy(ctx, { id: 'rat', x: 635, y: 615, radius: 26, walkPhase: this.time * 5, hp: 30, maxHp: 30, shield: 0, carryingSnackIdx: -1 }, this.time);
    }

    var titleStr = save.achievements.equippedTitle ? ('【' + save.achievements.equippedTitle + '】') : '';
    Art.drawStrokedText(ctx, titleStr + ' “夜宵在，我在！老鼠退散！”', 375, 678, 'bold 26px sans-serif', '#FEF08A', TEXT_STROKE, 5);

    // Big 3D Start Button
    Art.drawCandyButton(ctx, 165, 760, 420, 118, {
      label: '开始守夜 (第' + save.unlockedLevel + '关)',
      subLabel: '全队装修加成 +' + Math.round(NS.Storage.getGlobalDecorAtkBonus() * 100) + '% 攻击力',
      font: 'bold 34px sans-serif',
      subFont: 'bold 19px sans-serif',
      topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D',
      radius: 28,
      pressed: this.isPressed('btn_start_current')
    });
    this.addHit('btn_start_current', 165, 760, 420, 118);

    // Bottom-left Supply Box (AD_07)
    var boxLeft = NS.Ad.getLimit('AD_07') - NS.Ad.getUsedCount('AD_07');
    var boxWobble = boxLeft > 0 ? Math.sin(this.time * 5) * 4 : 0;
    var extSupplyImg = NS.Assets ? NS.Assets.getImage('ui', 'supply_box') : null;
    Art.drawCandyButton(ctx, 24, 926 + boxWobble, 210, 86, {
      label: extSupplyImg ? '  补给箱' : '🎁 补给箱',
      subLabel: boxLeft > 0 ? ('免费领(' + boxLeft + '次)') : '今日已领完',
      font: 'bold 24px sans-serif',
      subFont: 'bold 17px sans-serif',
      topColor: boxLeft > 0 ? '#FBBF24' : '#9CA3AF',
      botColor: boxLeft > 0 ? '#D97706' : '#6B7280',
      bevelColor: '#78350F',
      pressed: this.isPressed('btn_supply_box')
    });
    if (extSupplyImg) ctx.drawImage(extSupplyImg, 34, 938 + boxWobble, 42, 42);
    this.addHit('btn_supply_box', 24, 926, 210, 86);
    if (dots.supplyBox) Art.drawRedDot(ctx, 224, 932 + boxWobble, this.time);

    // Endless quick banner button
    Art.drawCandyButton(ctx, 256, 926, 470, 86, {
      label: '🌙 无尽守夜模式',
      subLabel: '历史最高波次：第 ' + (save.endlessBestWave || 0) + ' 波',
      font: 'bold 26px sans-serif',
      subFont: 'bold 18px sans-serif',
      topColor: '#818CF8', botColor: '#4F46E5', bevelColor: '#312E81',
      pressed: this.isPressed('btn_start_endless')
    });
    this.addHit('btn_start_endless', 256, 926, 470, 86);

    // Bottom 5 feature entrances
    var navs = [
      { id: 'btn_level_select', label: '关卡', icon: '🗺️', top: '#60A5FA', bot: '#2563EB', bev: '#1E3A8A', dot: false },
      { id: 'btn_codex', label: '图鉴', icon: '📖', top: '#FBBF24', bot: '#D97706', bev: '#78350F', dot: dots.codex },
      { id: 'btn_decor', label: '装修', icon: '🏠', top: '#F472B6', bot: '#DB2777', bev: '#831843', dot: dots.decor },
      { id: 'btn_daily', label: '每日', icon: '📅', top: '#34D399', bot: '#059669', bev: '#064E3B', dot: !save.daily.completed },
      { id: 'btn_rank', label: '排行', icon: '🏆', top: '#FB923C', bot: '#EA580C', bev: '#7C2D12', dot: false }
    ];
    for (var i = 0; i < navs.length; i++) {
      var nx = 22 + i * 143;
      var n = navs[i];
      Art.drawCandyButton(ctx, nx, 1110, 132, 128, {
        label: n.icon, subLabel: n.label, font: 'bold 38px sans-serif', subFont: 'bold 22px sans-serif', subColor: '#FFFFFF',
        topColor: n.top, botColor: n.bot, bevelColor: n.bev, radius: 22,
        pressed: this.isPressed(n.id)
      });
      this.addHit(n.id, nx, 1110, 132, 128);
      if (n.dot) Art.drawRedDot(ctx, nx + 120, 1118, this.time);
    }
    Art.drawStrokedText(ctx, '单手竖屏塔防 · 纯正美食原创 · 免费游玩', 375, 1286, 'bold 20px sans-serif', '#78350F', null, 0);
  };

  // ==================== 5 CHAPTERS 50 LEVELS ====================
  Renderer.prototype._renderLevelSelect = function (ctx, state) {
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    var ch = state.selectedChapter || 1;
    var save = state.save;

    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0, capsuleLeft: 750 };
    var hasCap = insets.capsuleBottom > 0;
    ctx.fillStyle = '#FFFBEB';
    ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 0, 0, W, 112, 0, Config.CHAPTERS[ch - 1].themeColor, OUTLINE, 4);
    Art.drawStrokedText(ctx, Config.CHAPTERS[ch - 1].name, hasCap ? 335 : 415, 58, hasCap ? 'bold 28px sans-serif' : 'bold 32px sans-serif', '#FFFFFF', TEXT_STROKE, 5);
    Art.drawCandyButton(ctx, 20, 26, 116, 58, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D', pressed: this.isPressed('btn_back_home') });
    this.addHit('btn_back_home', 20, 26, 116, 58);

    // 5 chapter tabs
    for (var t = 0; t < Config.CHAPTERS.length; t++) {
      var chItem = Config.CHAPTERS[t];
      var tx = 20 + t * 143;
      var active = chItem.id === ch;
      Art.drawCandyButton(ctx, tx, 126, 135, 58, {
        label: chItem.shortName,
        font: 'bold 22px sans-serif',
        topColor: active ? chItem.themeColor : '#F1F5F9',
        botColor: active ? chItem.themeColor : '#CBD5E1',
        bevelColor: '#475569',
        textColor: active ? '#FFFFFF' : '#4A2C1D',
        radius: 16,
        pressed: this.isPressed('btn_tab_chapter', chItem.id)
      });
      this.addHit('btn_tab_chapter', tx, 126, 135, 58, chItem.id);
    }

    var startLv = (ch - 1) * 10 + 1;
    var totalStars = NS.Storage ? NS.Storage.getTotalStars() : 0;
    var chests = Config.STAR_CHESTS || [];
    var extChestImg = NS.Assets ? NS.Assets.getImage('ui', 'star_chest') : null;
    Art.fillRoundRect(ctx, 28, 196, 694, 78, 18, '#FEF3C7', OUTLINE, 3.5);
    Art.drawProgressBar25D(ctx, { x: 138, y: 254, w: 562, h: 14, ratio: Math.min(1, totalStars / 30), theme: 'star', time: this.time });
    Art.drawStrokedText(ctx, '★ ' + totalStars, 78, 235, 'bold 26px sans-serif', '#EA580C', null, 0);
    for (var ci = 0; ci < chests.length; ci++) {
      var chest = chests[ci];
      var cx = 148 + ci * 192;
      var claimed = save.claimedStarChests && save.claimedStarChests[chest.id];
      var ready = !claimed && totalStars >= chest.stars;
      var wob = ready ? Math.sin(this.time * 8 + ci) * 2.5 : 0;
      Art.drawCandyButton(ctx, cx, 202 + wob, 174, 50, {
        label: claimed ? ('✅ ' + chest.label) : (ready ? ((extChestImg ? '  领' : '🎁 领') + chest.label) : ('🔒 ' + chest.label)),
        font: 'bold 18px sans-serif',
        topColor: claimed ? '#9CA3AF' : (ready ? '#FACC15' : '#FFFFFF'),
        botColor: claimed ? '#6B7280' : (ready ? '#EA580C' : '#E2E8F0'),
        bevelColor: '#475569',
        textColor: claimed || ready ? '#FFFFFF' : '#4A2C1D',
        radius: 14
      });
      if (extChestImg && !claimed && ready) ctx.drawImage(extChestImg, cx + 10, 208 + wob, 34, 34);
      if (ready) this.addHit('btn_star_chest', cx, 202, 174, 50, chest.id);
    }

    var cardW = 324, cardH = 154, startX = 36, startY = 290, gapX = 30, gapY = 14;
    for (var i = 0; i < 10; i++) {
      var lv = Config.getLevelConfig(startLv + i);
      var col = i % 2, row = Math.floor(i / 2);
      var x = startX + col * (cardW + gapX), y = startY + row * (cardH + gapY);
      var unlocked = lv.id <= save.unlockedLevel;
      var stars = save.levelStars[lv.id] || 0;

      Art.fillRoundRect(ctx, x, y, cardW, cardH, 20, unlocked ? (lv.hasBoss ? '#FEE2E2' : '#FFFFFF') : '#E5E7EB', unlocked ? OUTLINE : '#9CA3AF', 4.5);
      Art.drawStrokedText(ctx, (lv.hasBoss ? '👑 ' : '') + lv.name, x + cardW * 0.5, y + 40, 'bold 24px sans-serif', unlocked ? '#4A2C1D' : '#6B7280', null, 0);
      Art.drawWrappedText(ctx, lv.hint, x + cardW * 0.5, y + 86, cardW - 26, 24, 'bold 18px sans-serif', unlocked ? '#78350F' : '#9CA3AF');
      var starStr = '';
      for (var s = 0; s < 3; s++) starStr += s < stars ? '★' : '☆';
      Art.drawStrokedText(ctx, unlocked ? starStr : '🔒 未解锁', x + cardW * 0.5, y + 136, 'bold 24px sans-serif', unlocked ? '#F59E0B' : '#6B7280', unlocked ? TEXT_STROKE : null, unlocked ? 3 : 0);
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

    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0, capsuleLeft: 750 };
    var hasCap = insets.capsuleBottom > 0;
    var codexDots = NS.Storage ? NS.Storage.getRedDots().codex : false;

    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 0, 0, W, 108, 0, '#D97706', OUTLINE, 4);
    Art.drawCandyButton(ctx, 20, 24, 110, 56, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_back_home', 20, 24, 110, 56);
    var titleX = hasCap ? (codexDots ? 258 : 330) : (codexDots ? 345 : 395);
    var titleFont = hasCap ? 'bold 26px sans-serif' : 'bold 34px sans-serif';
    Art.drawStrokedText(ctx, '深夜美食养成架', titleX, 54, titleFont, '#FFFFFF', TEXT_STROKE, 4.5);
    if (codexDots) {
      var claimW = 148;
      var claimX = hasCap ? Math.min(560, insets.capsuleLeft - claimW - 14) : 574;
      Art.drawCandyButton(ctx, claimX, 24, claimW, 56, { label: '一键领取', font: 'bold 20px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D' });
      this.addHit('btn_codex_claim_all', claimX, 24, claimW, 56);
    }

    var tabs = [{ k: 'foods', l: '美食军团 (12)' }, { k: 'enemies', l: '偷吃敌人 (12)' }, { k: 'bosses', l: '章节首领 (5)' }];
    for (var i = 0; i < tabs.length; i++) {
      var act = tab === tabs[i].k;
      Art.drawCandyButton(ctx, 30 + i * 235, 120, 220, 52, {
        label: tabs[i].l, font: 'bold 21px sans-serif',
        topColor: act ? '#F97316' : '#FFFFFF', botColor: act ? '#EA580C' : '#E2E8F0', bevelColor: '#7C2D12',
        textColor: act ? '#FFFFFF' : '#4A2C1D', lightStyle: !act
      });
      this.addHit('btn_codex_tab', 30 + i * 235, 120, 220, 52, tabs[i].k);
    }

    var keys = tab === 'foods' ? Object.keys(Config.FOODS) : (tab === 'enemies' ? Config.ENEMY_CODEX_KEYS : Config.BOSS_CODEX_KEYS);
    var selKey = state.codexSelected || keys[0];
    if (keys.indexOf(selKey) === -1) selKey = keys[0];

    var gridTopY = 210;
    var rowStep = 180;

    if (tab === 'foods') {
      // Concept-art Chef Mascot + Chalkboard + Blue Countertop above wooden shelves
      Art.fillRoundRect(ctx, 20, 184, W - 40, 188, 22, '#FDE68A', OUTLINE, 3.5);
      var critBonusPct = NS.Storage && NS.Storage.getMetaCritDmgBonus ? Math.round(NS.Storage.getMetaCritDmgBonus() * 100) : 6;
      if (Art.drawChalkboard) Art.drawChalkboard(ctx, 44, 212, 160, 118, '暴击伤害', '+' + critBonusPct + '%');
      if (Art.drawChefMascot) Art.drawChefMascot(ctx, 366, 268, this.time);
      Art.fillRoundRect(ctx, 186, 326, 360, 44, 10, '#3B82F6', OUTLINE, 3);
      Art.fillRoundRect(ctx, 196, 330, 340, 10, 4, '#60A5FA', null, 0);
      Art.drawStrokedText(ctx, '✨ 永久暴伤 +' + critBonusPct + '% · 已收录 ' + save.unlockedFoods.length + '/12', 366, 352, 'bold 17px sans-serif', '#FFFBEB', '#1E3A8A', 2.5);
      if (Art.drawSpeechBubble) Art.drawSpeechBubble(ctx, 578, 226, '升级美食永久加暴伤！', 1);

      gridTopY = 392;
      rowStep = 166;
      if (!Art.drawWoodShelfBackdrop || !Art.drawWoodShelfBackdrop(ctx, 18, gridTopY - 12, W - 36, rowStep * 3 + 14)) {
        for (var sr = 0; sr < 3; sr++) {
          if (Art.drawWoodShelfTier) Art.drawWoodShelfTier(ctx, 18, gridTopY + sr * rowStep + 106, W - 36, 30);
        }
      }
    }

    for (var idx = 0; idx < keys.length; idx++) {
      var k = keys[idx];
      var col = idx % 4, row = Math.floor(idx / 4);
      var x = 28 + col * 176, y = gridTopY + row * rowStep;
      var unlocked = tab === 'foods' ? save.unlockedFoods.indexOf(k) !== -1 : (tab === 'enemies' ? save.seenEnemies.indexOf(k) !== -1 : save.seenBosses.indexOf(k) !== -1);
      var isSel = k === selKey;

      if (tab === 'foods') {
        if (isSel) Art.fillRoundRect(ctx, x + 4, y - 4, 154, 142, 18, 'rgba(250, 204, 21, 0.25)', '#FACC15', 4);
        if (Art.drawCeramicBowl) Art.drawCeramicBowl(ctx, x + 81, y + 88, 1.1);
        if (unlocked) {
          var mLv = NS.Storage && NS.Storage.getFoodMetaLevel ? NS.Storage.getFoodMetaLevel(k) : 1;
          Art.drawFoodUnit(ctx, k, x + 81, y + 60, 1.02, Math.min(5, mLv), this.time, false, false);
          Art.fillRoundRect(ctx, x + 12, y + 108, 138, 30, 10, '#4A2C1D', isSel ? '#FACC15' : '#92400E', 2.5);
          Art.drawStrokedText(ctx, mLv + '  ' + Config.FOODS[k].shortName, x + 81, y + 123, 'bold 17px sans-serif', '#FEF3C7', null, 0);
        } else {
          Art.drawStrokedText(ctx, '🔒', x + 81, y + 58, 'bold 34px sans-serif', '#78716C', null, 0);
          Art.fillRoundRect(ctx, x + 18, y + 108, 126, 30, 10, '#57534E', '#292524', 2);
          Art.drawStrokedText(ctx, '未解锁', x + 81, y + 123, 'bold 16px sans-serif', '#E7E5E4', null, 0);
        }
        this.addHit('btn_codex_pick', x, y, 162, 142, k);
      } else {
        Art.fillRoundRect(ctx, x, y, 162, 164, 18, isSel ? '#FEF3C7' : '#FFFFFF', isSel ? '#F97316' : OUTLINE, isSel ? 5 : 3.5);
        if (unlocked) {
          Art.drawEnemy(ctx, { id: k, x: x + 81, y: y + 72, radius: tab === 'bosses' ? 36 : 26, walkPhase: this.time * 3, flying: Config.ENEMIES[k].flying, isBoss: tab === 'bosses', hp: 100, maxHp: 100, shield: 0, carryingSnackIdx: -1 }, this.time);
          Art.drawStrokedText(ctx, Config.ENEMIES[k].name, x + 81, y + 136, 'bold 20px sans-serif', '#4A2C1D', null, 0);
        } else {
          Art.drawStrokedText(ctx, '?', x + 81, y + 70, 'bold 46px sans-serif', '#9CA3AF', null, 0);
          Art.drawStrokedText(ctx, '未解锁', x + 81, y + 136, 'bold 18px sans-serif', '#9CA3AF', null, 0);
        }
        this.addHit('btn_codex_pick', x, y, 162, 164, k);
      }
    }

    // Detail card
    var info = tab === 'foods' ? Config.FOODS[selKey] : Config.ENEMIES[selKey];
    var selUnlocked = tab === 'foods' ? save.unlockedFoods.indexOf(selKey) !== -1 : (tab === 'enemies' ? save.seenEnemies.indexOf(selKey) !== -1 : save.seenBosses.indexOf(selKey) !== -1);
    var cardY = tab === 'foods' ? 916 : 860;
    var cardH = tab === 'foods' ? 386 : 420;
    Art.fillRoundRect(ctx, 28, cardY, 694, cardH, 26, '#FFFFFF', OUTLINE, 5);
    if (info && selUnlocked) {
      var curMetaLv = tab === 'foods' && NS.Storage && NS.Storage.getFoodMetaLevel ? NS.Storage.getFoodMetaLevel(selKey) : 1;
      Art.drawStrokedText(ctx, info.name + (tab === 'foods' ? (' Lv.' + curMetaLv + ' · ' + info.role) : ''), 375, cardY + 48, 'bold 28px sans-serif', '#EA580C', null, 0);
      var sub1 = tab === 'foods' ? ('性格：' + info.personality + ' | 1级攻' + info.baseAtk + ' 攻速' + info.baseAspd) : ('说明：' + info.desc);
      var sub2 = tab === 'foods' ? ('技能：' + info.skillDesc) : ('克制：' + info.weakness);
      var sub3 = tab === 'foods' ? ('台词：“' + info.lines[0] + '” | 拥有食材：🥩 ' + save.totalIngredients) : ('掉落金币：' + info.gold);
      Art.drawWrappedText(ctx, sub1, 375, cardY + 104, 630, 28, 'bold 20px sans-serif', '#4A2C1D');
      Art.drawWrappedText(ctx, sub2, 375, cardY + 162, 630, 28, 'bold 20px sans-serif', '#0369A1');
      Art.drawStrokedText(ctx, sub3, 375, cardY + 220, 'bold 21px sans-serif', '#B45309', null, 0);

      var claimed = save.codexClaimed[tab + ':' + selKey];
      if (tab === 'foods') {
        var upCost = curMetaLv * 5;
        var canUp = curMetaLv < 10 && save.totalIngredients >= upCost;
        Art.drawCandyButton(ctx, 64, cardY + 278, 290, 74, {
          label: curMetaLv >= 10 ? '已满级' : ('食材升级 (-' + upCost + '🥩)'),
          font: 'bold 22px sans-serif',
          topColor: canUp ? '#FBBF24' : '#9CA3AF',
          botColor: canUp ? '#D97706' : '#6B7280',
          bevelColor: '#78350F'
        });
        if (curMetaLv < 10) this.addHit('btn_codex_upgrade', 64, cardY + 278, 290, 74, selKey);

        Art.drawCandyButton(ctx, 394, cardY + 278, 290, 74, {
          label: claimed ? '已领图鉴奖励' : '领图鉴奖励 (+40币)',
          font: 'bold 22px sans-serif',
          topColor: claimed ? '#9CA3AF' : '#4ADE80',
          botColor: claimed ? '#6B7280' : '#16A34A',
          bevelColor: '#14532D'
        });
        if (!claimed) this.addHit('btn_codex_claim', 394, cardY + 278, 290, 74, { group: tab, id: selKey });
      } else {
        Art.drawCandyButton(ctx, 205, cardY + 304, 340, 76, {
          label: claimed ? '已领图鉴奖励' : '领取解锁奖励 (+40币)',
          font: 'bold 24px sans-serif',
          topColor: claimed ? '#9CA3AF' : '#4ADE80',
          botColor: claimed ? '#6B7280' : '#16A34A',
          bevelColor: '#14532D'
        });
        if (!claimed) this.addHit('btn_codex_claim', 205, cardY + 304, 340, 76, { group: tab, id: selKey });
      }
    } else {
      Art.drawStrokedText(ctx, '通关对应章节或击败敌人即可解锁图鉴！', 375, cardY + 190, 'bold 26px sans-serif', '#6B7280', null, 0);
    }
  };

  Renderer.prototype._renderDecor = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var save = state.save;
    var stars = NS.Storage.getTotalStars();
    var bonusPct = Math.round(NS.Storage.getGlobalDecorAtkBonus() * 100);

    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0 };
    var hasCap = insets.capsuleBottom > 0;
    ctx.fillStyle = '#FFFBEB'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 0, 0, W, 112, 0, '#EC4899', OUTLINE, 4);
    Art.drawStrokedText(ctx, '厨房温馨装修', hasCap ? 335 : 400, 58, hasCap ? 'bold 30px sans-serif' : 'bold 34px sans-serif', '#FFFFFF', TEXT_STROKE, 5);
    Art.drawCandyButton(ctx, 20, 26, 116, 58, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D' });
    this.addHit('btn_back_home', 20, 26, 116, 58);

    Art.fillRoundRect(ctx, 30, 134, 690, 96, 22, '#FEF3C7', OUTLINE, 4);
    Art.drawStrokedText(ctx, '当前全局攻击加成：+' + bonusPct + '%（最高+10%）', 375, 166, 'bold 26px sans-serif', '#EA580C', null, 0);
    Art.drawStrokedText(ctx, '拥有星星：★ ' + stars + '    |    食材：🥩 ' + save.totalIngredients, 375, 204, 'bold 22px sans-serif', '#78350F', null, 0);

    var items = Config.DECOR_ITEMS;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var y = 258 + i * 196;
      var owned = (save.decor[it.id] || 0) > 0;
      var canBuy = !owned && stars >= it.starCost && save.totalIngredients >= it.ingCost;
      Art.fillRoundRect(ctx, 30, y, 690, 174, 22, owned ? '#DCFCE7' : '#FFFFFF', OUTLINE, 4);
      Art.drawStrokedText(ctx, '【' + it.slotName + '】' + it.name, 54, y + 46, 'bold 26px sans-serif', '#4A2C1D', null, 0, 'left');
      Art.drawStrokedText(ctx, it.desc, 54, y + 90, 'bold 20px sans-serif', '#78350F', null, 0, 'left');
      Art.drawStrokedText(ctx, '需要：★ ' + it.starCost + ' + 食材 ' + it.ingCost, 54, y + 132, 'bold 20px sans-serif', '#0369A1', null, 0, 'left');

      Art.drawCandyButton(ctx, 510, y + 46, 186, 84, {
        label: owned ? '已装备' : (canBuy ? '升级装备' : '材料不足'),
        font: 'bold 22px sans-serif',
        topColor: owned ? '#34D399' : (canBuy ? '#FBBF24' : '#9CA3AF'),
        botColor: owned ? '#059669' : (canBuy ? '#D97706' : '#6B7280'),
        bevelColor: '#475569'
      });
      if (canBuy) this.addHit('btn_decor_upgrade', 510, y + 46, 186, 84, it.id);
    }
  };

  Renderer.prototype._renderDaily = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var save = state.save;
    var dCfg = Config.getDailyChallengeConfig();

    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0 };
    var hasCap = insets.capsuleBottom > 0;
    ctx.fillStyle = '#FFFBEB'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 0, 0, W, 112, 0, '#10B981', OUTLINE, 4);
    Art.drawStrokedText(ctx, '每日菜单挑战', hasCap ? 335 : 400, 58, hasCap ? 'bold 30px sans-serif' : 'bold 34px sans-serif', '#FFFFFF', TEXT_STROKE, 5);
    Art.drawCandyButton(ctx, 20, 26, 116, 58, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D' });
    this.addHit('btn_back_home', 20, 26, 116, 58);

    Art.fillRoundRect(ctx, 55, 180, 640, 620, 28, '#FFFFFF', OUTLINE, 5);
    Art.drawStrokedText(ctx, dCfg.name, 375, 250, 'bold 34px sans-serif', '#EA580C', null, 0);
    Art.drawStrokedText(ctx, '日期：' + dCfg.date + '（全服同种子）', 375, 304, 'bold 22px sans-serif', '#64748B', null, 0);
    Art.drawWrappedText(ctx, dCfg.hint, 375, 370, 540, 30, 'bold 22px sans-serif', '#4A2C1D');
    Art.fillRoundRect(ctx, 115, 440, 520, 150, 20, '#FEF3C7', OUTLINE, 3);
    Art.drawStrokedText(ctx, '通关奖励：金币×' + dCfg.rewardCoins + '  食材×' + dCfg.rewardIngredients + '  碎片×' + dCfg.rewardShards, 375, 495, 'bold 22px sans-serif', '#B45309', null, 0);
    Art.drawStrokedText(ctx, save.daily.completed ? '今日状态：✅ 已通关（最快 ' + save.daily.bestTime + 's）' : '今日状态：未完成', 375, 548, 'bold 22px sans-serif', save.daily.completed ? '#16A34A' : '#DC2626', null, 0);

    Art.drawCandyButton(ctx, 155, 650, 440, 102, {
      label: save.daily.completed ? '再次挑战' : '开始今日菜单',
      font: 'bold 30px sans-serif',
      topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D'
    });
    this.addHit('btn_daily_start', 155, 650, 440, 102);

    if (!save.daily.completed && NS.Ad.canWatch('AD_08')) {
      Art.drawCandyButton(ctx, 175, 840, 400, 82, {
        label: '🎬 看广告获取额外重试',
        font: 'bold 24px sans-serif',
        topColor: '#38BDF8', botColor: '#0284C7', bevelColor: '#0C4A6E'
      });
      this.addHit('btn_daily_retry_ad', 175, 840, 400, 82);
    }
  };

  Renderer.prototype._renderRank = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    var list = NS.Platform.getFriendRankList(state.save);

    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { capsuleBottom: 0 };
    var hasCap = insets.capsuleBottom > 0;
    ctx.fillStyle = '#FFFBEB'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 0, 0, W, 112, 0, '#F97316', OUTLINE, 4);
    Art.drawStrokedText(ctx, '深夜守夜排行榜', hasCap ? 335 : 400, 58, hasCap ? 'bold 29px sans-serif' : 'bold 34px sans-serif', '#FFFFFF', TEXT_STROKE, 5);
    Art.drawCandyButton(ctx, 20, 26, 116, 58, { label: '← 返回', font: 'bold 22px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D', lightStyle: true });
    this.addHit('btn_back_home', 20, 26, 116, 58);

    Art.fillRoundRect(ctx, 36, 126, 678, 42, 12, '#FEF3C7', '#D97706', 2.5);
    Art.drawStrokedText(ctx, '本地电脑对手示例（接入微信/抖音真机后显示真实好友）', 375, 147, 'bold 19px sans-serif', '#92400E', null, 0);

    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var y = 184 + i * 144;
      Art.fillRoundRect(ctx, 36, y, 678, 124, 22, item.isSelf ? '#FEF3C7' : '#FFFFFF', item.isSelf ? '#F59E0B' : OUTLINE, item.isSelf ? 5 : 3.5);
      Art.drawStrokedText(ctx, '#' + (i + 1), 86, y + 62, 'bold 34px sans-serif', i === 0 ? '#EF4444' : '#F59E0B', TEXT_STROKE, 4);
      Art.drawStrokedText(ctx, item.name + (item.title ? (' [' + item.title + ']') : ''), 148, y + 42, 'bold 24px sans-serif', '#4A2C1D', null, 0, 'left');
      Art.drawStrokedText(ctx, '主线：第' + item.level + '关   |   无尽：第' + item.endless + '波', 148, y + 86, 'bold 21px sans-serif', '#78350F', null, 0, 'left');
      if (item.tag) {
        Art.fillRoundRect(ctx, 540, y + 14, 152, 30, 10, item.isSelf ? '#DCFCE7' : '#E2E8F0', null, 0);
        Art.drawStrokedText(ctx, item.tag, 616, y + 29, 'bold 15px sans-serif', item.isSelf ? '#166534' : '#475569', null, 0);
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

    // Layer 0: 5-chapter background + kitchen terrain routes & 2.5D props
    Art.drawChapterBackground(ctx, eng.chapter, this.time, quality, state.save ? state.save.decor : {});
    Art.drawTerrainPathsAndObstacles(ctx, eng.chapter, this.time, eng.waveGuideTimer);

    // Layer 1: Strategic 6x7 Slots & Range Preview
    for (var i = 0; i < eng.cells.length; i++) {
      var cell = eng.cells[i];
      var rect = EngineMod.getCellRect(cell.row, cell.col);
      var isHover = state.drag && state.drag.active && state.drag.hoverIdx === i;
      var dragUnit = (isHover && eng.cells[state.drag.fromIdx]) ? eng.cells[state.drag.fromIdx].unit : null;
      var canMergeHover = Boolean(dragUnit && cell.unit && cell.unit.id === dragUnit.id && cell.unit.level === dragUnit.level && cell.unit.level < 5);
      Art.drawGridCell3D(ctx, rect, cell, isHover, canMergeHover, this.time, eng.chapter);
    }

    var terrain = Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[eng.chapter];
    if (Art.drawRangePreview) {
      var previewUnit = null, previewX = 0, previewY = 0;
      if (state.drag && state.drag.active && eng.cells[state.drag.fromIdx] && eng.cells[state.drag.fromIdx].unit) {
        previewUnit = eng.cells[state.drag.fromIdx].unit;
        var hovCell = state.drag.hoverIdx >= 0 ? eng.cells[state.drag.hoverIdx] : null;
        if (hovCell && hovCell.unlocked) {
          var hp = EngineMod.getCellCenter(hovCell.row, hovCell.col);
          previewX = hp.x; previewY = hp.y;
        } else {
          previewX = state.drag.x; previewY = state.drag.y;
        }
      } else if (state.selectedCellIdx >= 0 && eng.cells[state.selectedCellIdx] && eng.cells[state.selectedCellIdx].unit) {
        var selCell = eng.cells[state.selectedCellIdx];
        previewUnit = selCell.unit;
        var sp = EngineMod.getCellCenter(selCell.row, selCell.col);
        previewX = sp.x; previewY = sp.y;
      }
      if (previewUnit) {
        var uCfg = Config.FOODS[previewUnit.id] || {};
        var uRange = (uCfg.range || 280) * (1 + (previewUnit.level - 1) * 0.05);
        Art.drawRangePreview(ctx, previewX, previewY, uRange, terrain, this.time);
      }
    }

    // Synergy dashed lines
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

      unit.expr = eng.phase === 'WIN' ? 'victory' : (eng.wokHeiTimer > 0 ? 'frenzy' : (unit.attackAnim > 0 ? 'attack' : 'idle'));
      Art.drawFoodUnit(ctx, unit.id, center.x, center.y - 6, 0.96, unit.level, this.time, unit, true);
      if (unit.muzzleFlash > 0) {
        var mAng = unit.aimAngle !== undefined ? unit.aimAngle : -Math.PI * 0.5;
        Art.drawMuzzleFlash(ctx, center.x + Math.cos(mAng) * 28, center.y - 6 + Math.sin(mAng) * 28, 1 - unit.muzzleFlash / 0.10);
      }

      if (unit.stunTimer > 0) Art.drawStrokedText(ctx, '💫晕', center.x, center.y - 40, 'bold 18px sans-serif', '#F43F5E', TEXT_STROKE, 3);
      if (unit.webTimer > 0) Art.drawStrokedText(ctx, '🕸️', center.x + 26, center.y - 34, 'bold 18px sans-serif', '#E2E8F0', null, 0);
      if (eng.wokHeiTimer > 0 && quality !== 'low') {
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

    for (var pgIdx = 0; pgIdx < eng.projectiles.length; pgIdx++) {
      Art.drawProjectileGlow(ctx, eng.projectiles[pgIdx]);
      Art.drawProjectile(ctx, eng.projectiles[pgIdx]);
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
      ctx.save();
      var pulse = 0.35 + 0.22 * Math.sin(this.time * 8);
      var vig = ctx.createRadialGradient(W * 0.5, H * 0.5, 220, W * 0.5, H * 0.5, 760);
      vig.addColorStop(0, 'rgba(249, 115, 22, 0)');
      vig.addColorStop(0.7, 'rgba(249, 115, 22, ' + (pulse * 0.45) + ')');
      vig.addColorStop(1, 'rgba(220, 38, 38, ' + pulse + ')');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    for (var ftIdx = 0; ftIdx < eng.floatingTexts.length; ftIdx++) {
      var ft = eng.floatingTexts[ftIdx];
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.timer / ft.maxTimer) * 1.4);
      var popScale = ft.isCrit && ft.age < 0.14 ? (1.35 - ft.age * 1.8) : 1.0;
      var fSize = Math.round((ft.isCrit ? ft.size * 1.15 : ft.size) * popScale);
      var fillCol = ft.color;
      if (ft.isCrit) {
        var cg = ctx.createLinearGradient(ft.x, ft.y - 24, ft.x, ft.y + 18);
        cg.addColorStop(0, '#FEF08A');
        cg.addColorStop(0.5, '#FACC15');
        cg.addColorStop(1, '#EF4444');
        fillCol = cg;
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

    if (state.drag && state.drag.active) {
      var dragCell = eng.cells[state.drag.fromIdx];
      if (dragCell && dragCell.unit) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        Art.drawFoodUnit(ctx, dragCell.unit.id, state.drag.x, state.drag.y, 1.08, dragCell.unit.level, this.time, false, true);
        ctx.restore();
      }
    }

    // Layer 4: 3D Candy HUD & Buttons
    this._renderBattleHud(ctx, state);
    ctx.restore();
  };

  Renderer.prototype._renderBattleHud = function (ctx, state) {
    var eng = state.engine;
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    var insets = NS.Platform ? NS.Platform.getSafeInsets() : { top: 0, capsuleBottom: 0, capsuleLeft: 750 };
    var hasCap = insets.capsuleBottom > 0;
    var hudH = hasCap ? Math.max(174, insets.capsuleBottom + 62) : 146;

    Art.fillRoundRect(ctx, 0, 0, W, hudH, 0, '#FFFBEB', OUTLINE, 4);
    var leftTop = hasCap ? Math.max(18, insets.top) : 22;
    Art.drawStrokedText(ctx, eng.levelCfg.name, 26, leftTop + 12, 'bold 25px sans-serif', '#4A2C1D', null, 0, 'left');
    var totalWaves = eng.mode === 'endless' ? 5 : Math.max(1, eng.levelCfg.waves.length);
    var waveText = eng.mode === 'endless' ? ('第 ' + (eng.waveIndex + 1) + ' 波') : ('波次 ' + (eng.waveIndex + 1) + '/' + totalWaves);
    Art.drawStrokedText(ctx, waveText, 26, leftTop + 48, 'bold 20px sans-serif', '#EA580C', null, 0, 'left');

    // 2.5D Wave progress bar (240x18) with node beads
    var waveRatio = eng.mode === 'endless' ? (((eng.waveIndex % 5) + 1) / 5) : ((eng.waveIndex + 1) / totalWaves);
    Art.drawProgressBar25D(ctx, {
      x: 170, y: leftTop + 40, w: 240, h: 18,
      ratio: waveRatio, theme: 'wave', time: this.time,
      nodes: totalWaves, activeNode: eng.mode === 'endless' ? (eng.waveIndex % 5) : eng.waveIndex,
      bossEndNode: Boolean(eng.levelCfg.hasBoss || eng.mode === 'endless')
    });

    Art.fillRoundRect(ctx, 290, leftTop - 6, 162, 40, 16, '#FEF08A', OUTLINE, 3);
    Art.drawStrokedText(ctx, '🪙 ' + eng.gold, 371, leftTop + 14, 'bold 24px sans-serif', '#B45309', null, 0);

    // 2.5D WokHei gauge with break-out fire badge & flowing candy stripes
    var whY = leftTop + 76;
    var whPct = eng.wokHeiTimer > 0 ? (eng.wokHeiTimer / 10) : (eng.wokHei / 100);
    var extWokIcon = NS.Assets ? NS.Assets.getImage('ui', 'icon_wokhei') : null;
    Art.drawProgressBar25D(ctx, {
      x: 40, y: whY, w: 412, h: 34,
      ratio: whPct, theme: 'wok', frenzy: eng.wokHeiTimer > 0, time: this.time,
      badgeIcon: '🔥', badgeImg: extWokIcon,
      label: eng.wokHeiTimer > 0 ? ('🔥 深夜放毒暴走 ' + eng.wokHeiTimer.toFixed(1) + 's') : ('锅气暴走 ' + Math.round(eng.wokHei) + '/100'),
      font: 'bold 17px sans-serif'
    });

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

    if (eng.activeSynergies.length > 0) {
      var synText = eng.activeSynergies.map(function (sy) { return '✨' + sy.name; }).join(' ');
      var synY = boss ? 968 : (hudH + 3);
      var synW = boss ? 340 : 460;
      Art.fillRoundRect(ctx, 24, synY, synW, 26, 12, 'rgba(74, 44, 29, 0.90)', '#FACC15', 2.2);
      Art.drawStrokedText(ctx, synText, 24 + synW * 0.5, synY + 13, 'bold 16px sans-serif', '#FEF08A', null, 0);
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
      Art.fillRoundRect(ctx, 20, 410, W - 40, 118, 22, '#18181B', '#EF4444', 6);
      Art.fillRoundRect(ctx, 28, 418, W - 56, 16, 4, '#FACC15', null, 0);
      Art.fillRoundRect(ctx, 28, 504, W - 56, 16, 4, '#FACC15', null, 0);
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

    for (var b = 0; b < eng.banners.length; b++) {
      var bn = eng.banners[b];
      var by = 280 + b * 66;
      ctx.save();
      ctx.globalAlpha = Math.min(1, bn.timer * 2.5);
      Art.fillRoundRect(ctx, 55, by, 640, 56, 20, 'rgba(42, 22, 10, 0.92)', bn.color, 4);
      Art.drawStrokedText(ctx, bn.text, 375, by + 28, 'bold 27px sans-serif', '#FEF08A', TEXT_STROKE, 4);
      ctx.restore();
    }

    // Bottom 3 3D Candy Buttons
    Art.fillRoundRect(ctx, 0, 1124, W, 210, 0, '#4A2C1D', null, 0);
    var sumCost = eng.getSummonCost(), canSum = eng.canSummon();
    var hasEmptySlot = eng.getUnlockedEmptyCells().length > 0;
    var diffCoins = Math.max(0, sumCost - eng.gold);
    var sumSubLabel;
    if (!hasEmptySlot) sumSubLabel = '阵地已满';
    else if (eng.phase !== 'PLAYING' || diffCoins === 0) sumSubLabel = (eng.summonCount === 0 ? ('🪙 ' + sumCost + ' 首召优惠') : ('🪙 ' + sumCost + ' 金币'));
    else sumSubLabel = '差 ' + diffCoins + ' 币';
    Art.drawCandyButton(ctx, 26, 1138, 224, 144, {
      label: '召唤美食', subLabel: sumSubLabel,
      topColor: canSum ? '#4ADE80' : '#9CA3AF', botColor: canSum ? '#16A34A' : '#6B7280', bevelColor: canSum ? '#14532D' : '#374151',
      pressed: this.isPressed('btn_summon')
    });
    this.addHit('btn_summon', 26, 1138, 224, 144);

    var pairs = eng.getMergeablePairs();
    Art.drawCandyButton(ctx, 264, 1138, 222, 144, {
      label: '一键合成', subLabel: pairs.length > 0 ? ('可合成 ' + pairs.length + ' 对!') : '暂无可合成',
      topColor: pairs.length > 0 ? '#FBBF24' : '#9CA3AF', botColor: pairs.length > 0 ? '#D97706' : '#6B7280', bevelColor: pairs.length > 0 ? '#78350F' : '#374151',
      pressed: this.isPressed('btn_merge_all')
    });
    this.addHit('btn_merge_all', 264, 1138, 222, 144);

    var cdReady = eng.spatulaCd <= 0;
    Art.drawCandyButton(ctx, 500, 1138, 224, 144, {
      label: '大厨锅铲', subLabel: cdReady ? '全屏拍退眩晕' : ('冷却 ' + Math.ceil(eng.spatulaCd) + 's'),
      topColor: cdReady ? '#F87171' : '#9CA3AF', botColor: cdReady ? '#DC2626' : '#6B7280', bevelColor: cdReady ? '#7F1D1D' : '#374151',
      pressed: this.isPressed('btn_spatula')
    });
    this.addHit('btn_spatula', 500, 1138, 224, 144);

    if (eng.tutorial && eng.tutorial.active && !eng.tutorial.done && eng.phase === 'PLAYING') {
      var bob = Math.sin(this.time * 6) * 4;
      if (eng.tutorial.step === 'wait_summon' && eng.gold >= sumCost) {
        Art.fillRoundRect(ctx, 20, 964 + bob, 276, 46, 16, 'rgba(42, 22, 10, 0.94)', '#FACC15', 3.5);
        Art.drawStrokedText(ctx, '花' + sumCost + '金币召唤伙伴 ↓', 158, 987 + bob, 'bold 21px sans-serif', '#FEF08A', TEXT_STROKE, 3);
      } else if (eng.tutorial.step === 'wait_merge' && pairs.length > 0) {
        Art.fillRoundRect(ctx, 215, 964 + bob, 320, 46, 16, 'rgba(42, 22, 10, 0.94)', '#FACC15', 3.5);
        Art.drawStrokedText(ctx, '同款可合成变强 ↓', 375, 987 + bob, 'bold 22px sans-serif', '#FEF08A', TEXT_STROKE, 3);
      }
    } else if (eng.phase === 'PLAYING' && eng.canOfferLv5Boost && eng.canOfferLv5Boost() && NS.Ad.canWatch('AD_09')) {
      Art.drawCandyButton(ctx, 26, 968, 256, 42, {
        label: '🎬 缺1合Lv5! 免费补位',
        font: 'bold 17px sans-serif',
        topColor: '#FBBF24', botColor: '#EA580C', bevelColor: '#7C2D12', radius: 14
      });
      this.addHit('btn_ad09_lv5boost', 26, 968, 256, 42);
    }

    if (eng.phase === 'ROGUELIKE') this._renderRoguelikeModal(ctx, eng);
    else if (eng.phase === 'WIN' || eng.phase === 'FAIL') this._renderResultModal(ctx, eng, state);
  };

  // ==================== MODALS ====================
  Renderer.prototype._renderRoguelikeModal = function (ctx, eng) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    ctx.fillStyle = 'rgba(20, 10, 5, 0.72)'; ctx.fillRect(0, 0, W, H);
    Art.drawStrokedText(ctx, '夜宵流派 · 三选一', 375, 210, 'bold 46px sans-serif', '#FACC15', TEXT_STROKE, 7);
    Art.drawStrokedText(ctx, '点击选择一项强化（数值立刻生效）', 375, 266, 'bold 24px sans-serif', '#FFFBEB', TEXT_STROKE, 4);

    if (NS.Ad.canWatch('AD_03')) {
      Art.drawCandyButton(ctx, 510, 118, 210, 56, { label: '🎬 刷新 (' + (2 - eng.roguelikeRefreshes) + ')', font: 'bold 22px sans-serif', topColor: '#38BDF8', botColor: '#0284C7', bevelColor: '#0C4A6E' });
      this.addHit('btn_rg_refresh', 510, 118, 210, 56);
    }

    var cards = eng.roguelikeChoices || [];
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var x = 33 + i * 234, y = 330, cardW = 216, cardH = 420;
      var rar = Config.RARITY_STYLES[card.rarity] || Config.RARITY_STYLES.common;
      var cat = Config.CATEGORY_META[card.category] || Config.CATEGORY_META.general;
      Art.fillRoundRect(ctx, x, y, cardW, cardH, 24, '#FFFDF7', rar.border, 6);
      Art.fillRoundRect(ctx, x + 18, y + 18, cardW - 36, 40, 14, rar.color, rar.border, 3);
      Art.drawStrokedText(ctx, rar.label + ' · ' + cat.label, x + cardW * 0.5, y + 38, 'bold 18px sans-serif', rar.text, null, 0);
      Art.drawStrokedText(ctx, cat.icon, x + cardW * 0.5, y + 124, 'bold 54px sans-serif', '#FFFFFF', null, 0);
      Art.drawStrokedText(ctx, card.name, x + cardW * 0.5, y + 198, 'bold 26px sans-serif', '#4A2C1D', null, 0);
      Art.drawWrappedText(ctx, card.desc, x + cardW * 0.5, y + 292, cardW - 32, 30, 'bold 22px sans-serif', '#374151');
      if (eng.tutorial && eng.tutorial.active && eng.tutorial.step === 'wait_roguelike' && i === 0) {
        Art.fillRoundRect(ctx, x + 33, y - 22, 150, 38, 12, '#EF4444', '#FFFBEB', 3);
        Art.drawStrokedText(ctx, '新手推荐', x + cardW * 0.5, y - 3, 'bold 20px sans-serif', '#FFFFFF', TEXT_STROKE, 3);
      }
      Art.drawCandyButton(ctx, x + 24, y + 354, cardW - 48, 48, { label: '选择', font: 'bold 22px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D', radius: 14 });
      this.addHit('btn_rg_pick', x, y, cardW, cardH, i);
    }

    if (eng.hasLegendaryChoice() && !eng.roguelikeTakeAllUsed && NS.Ad.canWatch('AD_04')) {
      Art.drawCandyButton(ctx, 165, 800, 420, 82, { label: '🎬 传说福利：全员都要！', font: 'bold 28px sans-serif', topColor: '#FBBF24', botColor: '#D97706', bevelColor: '#78350F' });
      this.addHit('btn_rg_takeall', 165, 800, 420, 82);
    }
  };

  Renderer.prototype._renderResultModal = function (ctx, eng, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var sum = eng.getSummary();
    var isDoubled = Boolean((state && state.doubleClaimed) || (NS.Storage && NS.Storage.isRunDoubled && NS.Storage.isRunDoubled(eng.runId)));
    var mult = isDoubled ? ((state && state.doubleMult) || 2) : 1;
    var dispCoins = sum.rewardCoins * mult;
    var dispIng = sum.rewardIngredients * mult;

    ctx.fillStyle = 'rgba(20, 10, 5, 0.78)'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 65, 210, 620, 860, 32, '#FFFBEB', OUTLINE, 6);

    var chefResImg = NS.Assets ? NS.Assets.getImage('ui', sum.win ? 'chef_girl_happy' : 'chef_girl_shock') : null;
    if (chefResImg) {
      ctx.drawImage(chefResImg, 84, 222, 118, 118);
    }

    if (sum.win) {
      Art.drawStrokedText(ctx, '守夜成功！', 395, 286, 'bold 48px sans-serif', '#22C55E', TEXT_STROKE, 7);
      var starStr = '';
      for (var s = 0; s < 3; s++) starStr += s < sum.stars ? '★ ' : '☆ ';
      Art.drawStrokedText(ctx, starStr.trim(), 375, 362, 'bold 52px sans-serif', '#FACC15', TEXT_STROKE, 6);
    } else {
      Art.drawStrokedText(ctx, eng.mode === 'endless' ? ('无尽守夜 第' + sum.waveReached + '波') : '夜宵被偷光啦！', 395, 286, 'bold 40px sans-serif', '#EF4444', TEXT_STROKE, 7);
      var bossHint = (eng.lastBossHpPct > 0 && eng.lastBossHpPct < 100)
        ? ('Boss 仅剩 ' + eng.lastBossHpPct + '% 血！请大厨救场直接翻盘')
        : '汉堡队长：下次一定守住！';
      Art.drawStrokedText(ctx, bossHint, 375, 354, 'bold 22px sans-serif', '#B91C1C', null, 0);
      if (Art.drawGreedyCatMascot) Art.drawGreedyCatMascot(ctx, 626, 266, 0.85, this.time);
    }

    Art.fillRoundRect(ctx, 110, 412, 530, 200, 20, '#FEF3C7', OUTLINE, 3.5);
    Art.drawStrokedText(ctx, '击退敌人: ' + sum.kills + '   |   合成次数: ' + sum.mergeCount, 375, 456, 'bold 24px sans-serif', '#4A2C1D', null, 0);
    var coinAnimScale = (state && state.doubleAnim > 0) ? (1 + Math.sin((state.doubleAnim / 0.85) * Math.PI) * 0.18) : 1;
    ctx.save();
    ctx.translate(375, 504);
    ctx.scale(coinAnimScale, coinAnimScale);
    Art.drawStrokedText(ctx, '奖励金币: +' + dispCoins + '   |   食材: +' + dispIng + (isDoubled ? (' (×' + mult + '已领)') : ''), 0, 0, 'bold 23px sans-serif', isDoubled ? '#16A34A' : '#B45309', null, 0);
    ctx.restore();
    Art.drawWrappedText(ctx, sum.message, 375, 564, 480, 30, 'bold 22px sans-serif', '#78350F');

    if (sum.win) {
      var doubleState = NS.Ad.getSlotState ? NS.Ad.getSlotState('AD_02', { claimed: isDoubled }) : { canClick: !isDoubled };
      Art.drawCandyButton(ctx, 125, 650, 500, 82, {
        label: isDoubled ? ('✅ 已领取 ×' + mult + ' 奖励') : (doubleState.canClick ? '🔥 看广告翻倍 (30%暴击3倍!)' : doubleState.label),
        font: 'bold 26px sans-serif',
        topColor: isDoubled || !doubleState.canClick ? '#9CA3AF' : '#FBBF24',
        botColor: isDoubled || !doubleState.canClick ? '#6B7280' : '#D97706',
        bevelColor: isDoubled ? '#374151' : '#78350F'
      });
      if (!isDoubled && doubleState.canClick) this.addHit('btn_res_double', 125, 650, 500, 82);

      Art.drawCandyButton(ctx, 125, 756, 238, 76, { label: '炫耀战绩', font: 'bold 26px sans-serif', topColor: '#38BDF8', botColor: '#0284C7', bevelColor: '#0C4A6E' });
      this.addHit('btn_res_share', 125, 756, 238, 76);
      var hasNext = eng.mode === 'campaign' && eng.levelId < 50;
      Art.drawCandyButton(ctx, 387, 756, 238, 76, { label: hasNext ? '下一关 →' : '再来一局', font: 'bold 26px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D' });
      this.addHit(hasNext ? 'btn_res_next' : 'btn_res_retry', 387, 756, 238, 76);
      Art.drawCandyButton(ctx, 225, 862, 300, 68, { label: '返回主页', font: 'bold 24px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D', lightStyle: true });
      this.addHit('btn_res_home', 225, 862, 300, 68);
    } else {
      var revState = NS.Ad.getSlotState ? NS.Ad.getSlotState('AD_01', { claimed: eng.reviveCount >= 1 }) : { canClick: eng.reviveCount < 1 };
      var canRevive = eng.reviveCount < 1 && revState.canClick;
      if (canRevive) {
        Art.drawCandyButton(ctx, 105, 650, 276, 90, { label: '🎬 复活继续守(剩1次)', font: 'bold 21px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D' });
        this.addHit('btn_res_revive', 105, 650, 276, 90);
        Art.drawCandyButton(ctx, 395, 650, 250, 90, { label: '免费重开', font: 'bold 26px sans-serif', topColor: '#FBBF24', botColor: '#D97706', bevelColor: '#78350F' });
        this.addHit('btn_res_retry', 395, 650, 250, 90);
      } else {
        Art.drawCandyButton(ctx, 175, 650, 400, 90, { label: '免费重开本关', font: 'bold 30px sans-serif', topColor: '#FBBF24', botColor: '#D97706', bevelColor: '#78350F' });
        this.addHit('btn_res_retry', 175, 650, 400, 90);
      }
      Art.drawCandyButton(ctx, 225, 780, 300, 72, { label: '返回主页', font: 'bold 26px sans-serif', topColor: '#FFFFFF', botColor: '#E2E8F0', bevelColor: '#94A3B8', textColor: '#4A2C1D', lightStyle: true });
      this.addHit('btn_res_home', 225, 780, 300, 72);
    }
  };

  Renderer.prototype._renderSigninModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var si = state.save.signin;
    var today = new Date().toISOString().slice(0, 10);
    var canClaim = si.lastClaimDate !== today && si.daysClaimed < 7;

    ctx.fillStyle = 'rgba(20, 10, 5, 0.72)'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 65, 240, 620, 760, 28, '#FFFBEB', OUTLINE, 5);
    Art.drawStrokedText(ctx, '七日守夜签到', 375, 302, 'bold 38px sans-serif', '#EA580C', null, 0);

    var rewards = Config.SIGNIN_REWARDS;
    for (var i = 0; i < rewards.length; i++) {
      var col = i % 3, row = Math.floor(i / 3);
      var x = i === 6 ? 195 : (105 + col * 185);
      var y = 355 + row * 145;
      var w = i === 6 ? 360 : 165;
      var claimed = i < si.daysClaimed;
      Art.fillRoundRect(ctx, x, y, w, 124, 18, claimed ? '#DCFCE7' : '#FFFFFF', claimed ? '#16A34A' : OUTLINE, 3.5);
      Art.drawStrokedText(ctx, '第' + rewards[i].day + '天', x + w * 0.5, y + 34, 'bold 20px sans-serif', '#78350F', null, 0);
      Art.drawStrokedText(ctx, rewards[i].label, x + w * 0.5, y + 78, 'bold 21px sans-serif', claimed ? '#16A34A' : '#EA580C', null, 0);
    }

    Art.drawCandyButton(ctx, 135, 810, 240, 76, { label: canClaim ? '立即签到' : '今日已签', font: 'bold 26px sans-serif', topColor: canClaim ? '#4ADE80' : '#9CA3AF', botColor: canClaim ? '#16A34A' : '#6B7280', bevelColor: '#14532D' });
    if (canClaim) this.addHit('btn_signin_claim', 135, 810, 240, 76);

    Art.drawCandyButton(ctx, 405, 810, 210, 76, { label: '关闭', font: 'bold 26px sans-serif', topColor: '#FFFFFF', botColor: '#CBD5E1', bevelColor: '#64748B', textColor: '#4A2C1D' });
    this.addHit('btn_signin_close', 405, 810, 210, 76);
  };

  Renderer.prototype._renderAchieveModal = function (ctx, state) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var achState = state.save.achievements;
    ctx.fillStyle = 'rgba(20, 10, 5, 0.72)'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 50, 160, 650, 1000, 28, '#FFFBEB', OUTLINE, 5);
    Art.drawStrokedText(ctx, '成就与搞笑称号', 375, 220, 'bold 36px sans-serif', '#7C3AED', null, 0);

    var list = Config.ACHIEVEMENTS;
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var y = 270 + i * 124;
      var cur = achState.stats[a.stat] || 0;
      var done = cur >= a.target;
      var claimed = Boolean(achState.claimed[a.id]);
      Art.fillRoundRect(ctx, 80, y, 590, 108, 18, claimed ? '#F3E8FF' : '#FFFFFF', OUTLINE, 3.5);
      Art.drawStrokedText(ctx, a.name + ' [' + a.title + ']', 102, y + 36, 'bold 22px sans-serif', '#4A2C1D', null, 0, 'left');
      Art.drawStrokedText(ctx, a.desc + ' (' + Math.min(cur, a.target) + '/' + a.target + ')', 102, y + 74, 'bold 18px sans-serif', '#64748B', null, 0, 'left');
      Art.drawCandyButton(ctx, 494, y + 20, 156, 66, {
        label: claimed ? '佩戴称号' : (done ? ('领' + a.rewardCoins + '币') : '未达成'),
        font: 'bold 19px sans-serif',
        topColor: claimed ? '#A78BFA' : (done ? '#4ADE80' : '#9CA3AF'),
        botColor: claimed ? '#7C3AED' : (done ? '#16A34A' : '#6B7280'),
        bevelColor: '#4C1D95'
      });
      if (claimed) this.addHit('btn_ach_equip', 494, y + 20, 156, 66, a.title);
      else if (done) this.addHit('btn_ach_claim', 494, y + 20, 156, 66, a.id);
    }

    var achDots = NS.Storage ? NS.Storage.getRedDots().achieve : false;
    if (achDots) {
      Art.drawCandyButton(ctx, 110, 1046, 250, 74, { label: '一键领取', font: 'bold 26px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D' });
      this.addHit('btn_ach_claim_all', 110, 1046, 250, 74);
      Art.drawCandyButton(ctx, 390, 1046, 250, 74, { label: '关闭', font: 'bold 26px sans-serif', topColor: '#FFFFFF', botColor: '#CBD5E1', bevelColor: '#64748B', textColor: '#4A2C1D' });
      this.addHit('btn_ach_close', 390, 1046, 250, 74);
    } else {
      Art.drawCandyButton(ctx, 235, 1046, 280, 74, { label: '关闭', font: 'bold 26px sans-serif', topColor: '#FFFFFF', botColor: '#CBD5E1', bevelColor: '#64748B', textColor: '#4A2C1D' });
      this.addHit('btn_ach_close', 235, 1046, 280, 74);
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
    Art.fillRoundRect(ctx, 95, 360, 560, 520, 28, '#FFFBEB', OUTLINE, 5);
    Art.drawStrokedText(ctx, '深夜厨房离线收益', 375, 430, 'bold 36px sans-serif', '#EA580C', null, 0);
    Art.drawStrokedText(ctx, '美食们趁你不在赚到了：', 375, 495, 'bold 24px sans-serif', '#78350F', null, 0);
    Art.drawStrokedText(ctx, '🪙 ' + coins + ' 金币', 375, 565, 'bold 46px sans-serif', '#F59E0B', TEXT_STROKE, 5);

    Art.drawCandyButton(ctx, 130, 645, 225, 84, { label: '直接领取', font: 'bold 24px sans-serif', topColor: '#FFFFFF', botColor: '#CBD5E1', bevelColor: '#64748B', textColor: '#4A2C1D' });
    this.addHit('btn_off_base', 130, 645, 225, 84);
    Art.drawCandyButton(ctx, 375, 645, 245, 84, { label: '🎬 翻倍领取', font: 'bold 24px sans-serif', topColor: '#FBBF24', botColor: '#D97706', bevelColor: '#78350F' });
    this.addHit('btn_off_double', 375, 645, 245, 84);
  };

  Renderer.prototype._renderPauseModal = function (ctx) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    ctx.fillStyle = 'rgba(20, 10, 5, 0.72)'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 135, 340, 480, 560, 28, '#FFFBEB', OUTLINE, 5);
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
    ctx.fillStyle = 'rgba(20, 10, 5, 0.72)'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 115, 250, 520, 740, 28, '#FFFBEB', OUTLINE, 5);
    Art.drawStrokedText(ctx, '厨房设置', 375, 314, 'bold 38px sans-serif', '#4A2C1D', null, 0);
    var items = [
      { id: 'btn_set_music', label: '背景音乐: ' + (st.music ? '开启' : '关闭'), y: 374, active: st.music },
      { id: 'btn_set_sfx', label: '战斗音效: ' + (st.sfx ? '开启' : '关闭'), y: 464, active: st.sfx },
      { id: 'btn_set_vib', label: '震动反馈: ' + (st.vibration ? '开启' : '关闭'), y: 554, active: st.vibration },
      { id: 'btn_set_qual', label: '画面品质: ' + (st.quality === 'high' ? '高' : (st.quality === 'medium' ? '中' : '低')), y: 644, active: true }
    ];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      Art.drawCandyButton(ctx, 175, it.y, 400, 70, { label: it.label, font: 'bold 25px sans-serif', topColor: it.active ? '#4ADE80' : '#9CA3AF', botColor: it.active ? '#16A34A' : '#6B7280', bevelColor: '#374151' });
      this.addHit(it.id, 175, it.y, 400, 70);
    }

    Art.drawCandyButton(ctx, 175, 742, 190, 62, { label: '用户协议', font: 'bold 22px sans-serif', topColor: '#7DD3FC', botColor: '#0284C7', bevelColor: '#0C4A6E', radius: 16 });
    this.addHit('btn_set_terms', 175, 742, 190, 62);
    Art.drawCandyButton(ctx, 385, 742, 190, 62, { label: '隐私政策', font: 'bold 22px sans-serif', topColor: '#7DD3FC', botColor: '#0284C7', bevelColor: '#0C4A6E', radius: 16 });
    this.addHit('btn_set_privacy', 385, 742, 190, 62);

    Art.drawCandyButton(ctx, 235, 836, 280, 70, { label: '完成', font: 'bold 28px sans-serif', topColor: '#FBBF24', botColor: '#D97706', bevelColor: '#78350F' });
    this.addHit('btn_set_close', 235, 836, 280, 70);
  };

  Renderer.prototype._renderLegalModal = function (ctx, legalType) {
    var W = Config.CANVAS.WIDTH, H = Config.CANVAS.HEIGHT;
    this.addHit('modal_backdrop', 0, 0, W, H);
    var isPrivacy = legalType === 'privacy';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)'; ctx.fillRect(0, 0, W, H);
    Art.fillRoundRect(ctx, 65, 200, 620, 860, 28, '#FFFBEB', OUTLINE, 5);
    Art.drawStrokedText(ctx, isPrivacy ? '隐私保护政策' : '用户服务协议', 375, 266, 'bold 36px sans-serif', '#4A2C1D', null, 0);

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

    Art.fillRoundRect(ctx, 95, 316, 560, 560, 20, '#FFFFFF', '#D97706', 3);
    for (var i = 0; i < lines.length; i++) {
      Art.drawWrappedText(ctx, lines[i], 375, 392 + i * 124, 510, 30, 'bold 21px sans-serif', '#4A2C1D');
    }

    Art.drawCandyButton(ctx, 235, 922, 280, 76, { label: '我已知晓', font: 'bold 26px sans-serif', topColor: '#4ADE80', botColor: '#16A34A', bevelColor: '#14532D' });
    this.addHit('btn_legal_close', 235, 922, 280, 76);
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

  return { Renderer: Renderer, drawStrokedText: Art.drawStrokedText };
});
