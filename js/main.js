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
    this.engine = null;
    this.renderer = new RendererMod.Renderer();
    this.canvasHelper = null;
    this.speed = 1;
    this.pauseOpen = false;
    this.settingsOpen = false;
    this.signinOpen = false;
    this.achieveOpen = false;
    this.offlineOpen = false;
    this.offlineCoins = 0;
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
    this.drag = { pending: false, active: false, fromIdx: -1, hoverIdx: -1, startX: 0, startY: 0, x: 0, y: 0 };
    this.selectedCellIdx = -1;
  }

  NightSnackApp.prototype.start = function (canvasEl) {
    var self = this;
    Storage.load();
    if (NS.Assets) NS.Assets.preloadAll();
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

    Platform.track('enter_game', { env: Platform.env });
    Audio.setBgmMode('home');

    var raf = root.requestAnimationFrame || function (fn) { return setTimeout(function () { fn(Date.now()); }, 16); };
    this.lastTs = Date.now();
    var loop = function () {
      var now = Date.now();
      var dt = Math.min(0.05, Math.max(0, (now - self.lastTs) / 1000));
      self.lastTs = now;
      self._update(dt);
      self._render();
      raf(loop);
    };
    raf(loop);
  };

  NightSnackApp.prototype.startLevel = function (levelId, mode) {
    var self = this;
    this.selectedCellIdx = -1;
    Ad.resetSession();
    this.doubleClaimed = false;
    this.doubleMult = 2;
    this.pauseOpen = false;
    this.settingsOpen = false;
    this.signinOpen = false;
    this.achieveOpen = false;
    this.offlineOpen = false;
    this.screen = 'BATTLE';

    var save = Storage.get();
    if (!save.speed2xUnlocked) this.speed = 1;

    this.engine = new EngineMod.BattleEngine(levelId, {
      mode: mode || 'campaign',
      metaCritDmgBonus: Storage.getMetaCritDmgBonus ? Storage.getMetaCritDmgBonus() : 0,
      callbacks: {
        summon: function (d) { Audio.playSummon(); Platform.track('summon', d); },
        merge: function (d) {
          Audio.playMerge(d.level);
          Platform.vibrate('light');
          if (NS.Analytics) NS.Analytics.track('merge_milestone', { foodId: d.foodId, toLevel: d.level });
        },
        shoot: function (fid) { Audio.playShoot(fid); },
        crit: function () { Audio.playCrit(); },
        coin: function () { if (Audio.playCoin) Audio.playCoin(); },
        freeze: function () { Audio.playFreeze(); },
        spatula: function () { Audio.playSpatula(); Platform.vibrate('heavy'); },
        wokHei: function () {
          Audio.playWokHei();
          Audio.setBgmMode('wokhei');
          Platform.vibrate('heavy');
          if (NS.Analytics) NS.Analytics.track('wokhei_trigger', { levelId: levelId });
        },
        lv5Merge: function () { Audio.playLv5Celebration(); Platform.vibrate('heavy'); },
        steal: function () { Audio.playSteal(); },
        recover: function () { Audio.playRecover(); },
        bossWarn: function () {
          Audio.playBossAlarm();
          Audio.setBgmMode('boss');
          if (NS.Analytics) NS.Analytics.track('boss_warn', { levelId: levelId });
        },
        bossActive: function () { Audio.setBgmMode('boss'); },
        roguelikeOpen: function () { if (Audio.playCardFlip) Audio.playCardFlip(); },
        roguelikePick: function (card) {
          if (NS.Analytics) NS.Analytics.track('roguelike_pick', { cardId: card.id, archetype: card.archetype || 'general' });
        },
        tutorialComplete: function (key) {
          var s = Storage.get();
          s.tutorialDone[key] = true;
          if (key === 'lv3') s.speed2xUnlocked = true;
          Storage.save();
          if (NS.Analytics) NS.Analytics.track('guide_step', { step: key });
        },
        win: function (sum) {
          Audio.playWin();
          if (Audio.playStar) {
            for (var si = 0; si < (sum.stars || 0); si++) {
              (function (idx) { setTimeout(function () { Audio.playStar(idx); }, 260 + idx * 240); })(si);
            }
          }
          Audio.setBgmMode('home');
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
            Storage.recordLevelWin(sum.levelId, sum.stars, sum.rewardCoins, sum.rewardIngredients);
          }
          Storage.recordStats({ merges: sum.mergeCount, kills: sum.kills, wins: 1, wokHeis: sum.wokHeiCount, bossKills: sum.bossKills });
          Platform.setFriendRankScore(Storage.get());
          if (NS.Analytics) NS.Analytics.track('level_end', { levelId: sum.levelId, mode: sum.mode, result: 'win', stars: sum.stars, durationSec: sum.elapsed, maxUnitLv: sum.maxLevelReached, reviveCount: sum.reviveCount });
        },
        fail: function (sum) {
          Audio.playFail();
          if (sum.mode === 'endless') {
            var d = Storage.get();
            if (sum.waveReached > d.endlessBestWave) d.endlessBestWave = sum.waveReached;
            d.totalCoins += sum.rewardCoins;
            d.totalIngredients += sum.rewardIngredients;
            Storage.save();
            Storage.recordStats({ endlessBest: sum.waveReached });
          }
          Storage.recordStats({ merges: sum.mergeCount, kills: sum.kills, wokHeis: sum.wokHeiCount, bossKills: sum.bossKills });
          if (NS.Analytics) NS.Analytics.track('level_end', { levelId: sum.levelId, mode: sum.mode, result: 'fail', stars: 0, durationSec: sum.elapsed, maxUnitLv: sum.maxLevelReached, reviveCount: sum.reviveCount });
        }
      }
    });

    Audio.setBgmMode(this.engine.levelCfg.hasBoss ? 'boss' : 'battle');
    Platform.recorderStart();
    if (NS.Analytics) NS.Analytics.track('level_start', { levelId: levelId, mode: mode || 'campaign' });
    self._resetDrag();
  };

  NightSnackApp.prototype._update = function (dt) {
    this.time += dt;
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }
    if (this.doubleAnim > 0) this.doubleAnim = Math.max(0, this.doubleAnim - dt);
    var mockAd = Ad.getMockAdState();
    if (mockAd && mockAd.active) {
      Ad.updateMockAd(dt);
      return;
    }
    if (this.screen === 'BATTLE' && this.engine && !this.pauseOpen && !this.settingsOpen) {
      var prevWok = this.engine.wokHeiTimer;
      this.engine.update(dt * this.speed);
      if (prevWok > 0 && this.engine.wokHeiTimer <= 0 && this.engine.phase === 'PLAYING') {
        Audio.setBgmMode(this.engine.levelCfg.hasBoss ? 'boss' : 'battle');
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
      time: this.time,
      save: Storage.get(),
      engine: this.engine,
      speed: this.speed,
      pauseOpen: this.pauseOpen,
      settingsOpen: this.settingsOpen,
      signinOpen: this.signinOpen,
      achieveOpen: this.achieveOpen,
      offlineOpen: this.offlineOpen,
      offlineCoins: this.offlineCoins,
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
      selectedCellIdx: this.selectedCellIdx
    });
  };

  NightSnackApp.prototype._findCellAt = function (x, y) {
    if (!this.engine) return -1;
    for (var i = 0; i < this.engine.cells.length; i++) {
      var c = this.engine.cells[i];
      var r = EngineMod.getCellRect(c.row, c.col);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  };

  NightSnackApp.prototype._resetDrag = function () {
    this.drag.pending = false;
    this.drag.active = false;
    this.drag.fromIdx = -1;
    this.drag.hoverIdx = -1;
  };

  NightSnackApp.prototype.showToast = function (text, color, duration) {
    this.toast = { text: text, color: color || '#FEF08A', timer: duration || 2.0, maxTimer: duration || 2.0 };
  };

  NightSnackApp.prototype._hasActiveModal = function () {
    var mockAd = Ad.getMockAdState();
    if (mockAd && mockAd.active) return true;
    if (this.signinOpen || this.achieveOpen || this.offlineOpen || this.shareCardOpen || this.settingsOpen || this.legalType || this.pauseOpen) return true;
    if (this.screen === 'BATTLE' && this.engine && (this.engine.phase === 'ROGUELIKE' || this.engine.phase === 'WIN' || this.engine.phase === 'FAIL')) return true;
    return false;
  };

  NightSnackApp.prototype._onPointerDown = function (x, y) {
    Audio.unlock();
    var mockAd = Ad.getMockAdState();
    if (mockAd && mockAd.active) {
      var adHit = this.renderer.hitTest(x, y);
      if (adHit && adHit.id === 'btn_mock_ad_cancel') Ad.cancelMockAd();
      return;
    }

    var hit = this.renderer.hitTest(x, y);
    if (hit && hit.id !== 'modal_backdrop') this.pressedHit = { id: hit.id, data: hit.data };

    if (!this._hasActiveModal() && this.screen === 'BATTLE' && this.engine && this.engine.phase === 'PLAYING') {
      var cellIdx = this._findCellAt(x, y);
      if (cellIdx >= 0 && this.engine.cells[cellIdx].unit) {
        this.drag.pending = true;
        this.drag.active = false;
        this.drag.fromIdx = cellIdx;
        this.drag.hoverIdx = cellIdx;
        this.drag.startX = x;
        this.drag.startY = y;
        this.drag.x = x;
        this.drag.y = y;
      }
    }
  };

  NightSnackApp.prototype._onPointerMove = function (x, y) {
    if (!this.drag.pending && !this.drag.active) return;
    this.drag.x = x;
    this.drag.y = y;
    if (!this.drag.active && Math.hypot(x - this.drag.startX, y - this.drag.startY) >= 12) {
      this.drag.active = true;
      this.selectedCellIdx = -1;
      this.pressedHit = null;
    }
    if (this.drag.active) this.drag.hoverIdx = this._findCellAt(x, y);
  };

  NightSnackApp.prototype._onPointerUp = function (x, y) {
    var wasDragging = this.drag.active;
    var fromIdx = this.drag.fromIdx;
    this._resetDrag();
    this.pressedHit = null;

    if (wasDragging && this.engine && this.engine.phase === 'PLAYING') {
      var toIdx = this._findCellAt(x, y);
      if (toIdx >= 0) {
        var res = this.engine.tryDropUnit(fromIdx, toIdx);
        if (res.action === 'swap') Audio.playButton();
      }
      return;
    }

    var hit = this.renderer.hitTest(x, y);
    if (!hit || hit.id === 'modal_backdrop') {
      if (!this._hasActiveModal() && this.screen === 'BATTLE' && this.engine && this.engine.phase === 'PLAYING') {
        var cIdx = this._findCellAt(x, y);
        if (cIdx >= 0 && this.engine.cells[cIdx].unit) {
          this.selectedCellIdx = (this.selectedCellIdx === cIdx ? -1 : cIdx);
          Audio.playButton();
        } else {
          this.selectedCellIdx = -1;
        }
      }
      return;
    }
    this.selectedCellIdx = -1;
    this._handleButton(hit.id, hit.data);
  };

  NightSnackApp.prototype._handleButton = function (id, data) {
    var self = this;
    var save = Storage.get();
    Audio.playButton();

    switch (id) {
      case 'btn_mock_ad_cancel': Ad.cancelMockAd(); break;
      case 'btn_start_current': this.startLevel(save.unlockedLevel, 'campaign'); break;
      case 'btn_start_endless': this.startLevel(999, 'endless'); break;
      case 'btn_level_select':
        this.selectedChapter = Math.ceil(save.unlockedLevel / 10);
        this.screen = 'LEVEL_SELECT';
        break;
      case 'btn_tab_chapter': this.selectedChapter = data; break;
      case 'btn_star_chest':
        var chestRes = Storage.claimStarChest(data);
        if (chestRes.ok) {
          if (Audio.playChest) Audio.playChest();
          if (NS.Analytics) NS.Analytics.track('star_chest_claim', { chestId: data });
        }
        break;
      case 'btn_back_home': this.screen = 'HOME'; break;
      case 'btn_pick_level': this.startLevel(data, 'campaign'); break;
      case 'btn_codex': this.screen = 'CODEX'; break;
      case 'btn_codex_tab': this.codexTab = data; break;
      case 'btn_codex_pick': this.codexSelected = data; break;
      case 'btn_codex_claim': Storage.claimCodexReward(data.group, data.id); break;
      case 'btn_codex_claim_all': Storage.claimAllCodex(); break;
      case 'btn_codex_upgrade':
        var upRes = Storage.upgradeFoodMeta(data);
        if (upRes.ok) {
          if (Audio.playCoin) Audio.playCoin();
          if (NS.Analytics) NS.Analytics.track('codex_upgrade', { foodId: data, level: upRes.level });
          this.showToast('升至Lv.' + upRes.level + '！永久暴击伤害 +' + upRes.critBonusPct + '%', '#4ADE80', 2.2);
        } else if (upRes.reason === 'NO_ING') {
          this.showToast('还差 ' + upRes.need + ' 份食材！闯关可获取', '#F59E0B', 2.0);
        } else if (upRes.reason === 'MAX_LEVEL') {
          this.showToast('该美食已达满级！', '#FACC15', 1.8);
        }
        break;
      case 'btn_decor': this.screen = 'DECOR'; break;
      case 'btn_decor_upgrade':
        var decRes = Storage.upgradeDecor(data);
        if (decRes.ok) {
          if (Audio.playChest) Audio.playChest();
          if (NS.Analytics) NS.Analytics.track('decor_upgrade', { decorId: data });
        }
        break;
      case 'btn_daily': this.screen = 'DAILY'; break;
      case 'btn_daily_start': this.startLevel(901, 'daily'); break;
      case 'btn_daily_retry_ad':
        Ad.showRewardedAd('AD_08', {
          onReward: function () { self.startLevel(901, 'daily'); }
        });
        break;
      case 'btn_rank': this.screen = 'RANK'; break;
      case 'btn_rank_share': Platform.shareReport({ levelId: save.unlockedLevel }); break;
      case 'btn_signin': this.signinOpen = true; break;
      case 'btn_signin_claim':
        var siRes = Storage.claimSignin();
        if (siRes.ok) {
          if (Audio.playChest) Audio.playChest();
          if (NS.Analytics) NS.Analytics.track('signin_claim', { day: siRes.reward.day, type: siRes.reward.type });
          this.showToast('签到成功：' + siRes.reward.label + '！', '#4ADE80', 2.2);
        }
        break;
      case 'btn_signin_close': this.signinOpen = false; break;
      case 'btn_achieve': this.achieveOpen = true; break;
      case 'btn_ach_claim': Storage.claimAchievement(data); break;
      case 'btn_ach_claim_all': Storage.claimAllAchievements(); break;
      case 'btn_ach_equip': Storage.equipTitle(data); break;
      case 'btn_ach_close': this.achieveOpen = false; break;
      case 'btn_off_base':
        Storage.claimOffline(1);
        this.offlineOpen = false;
        break;
      case 'btn_off_double':
        Ad.showRewardedAd('AD_06', {
          onReward: function () { Storage.claimOffline(2); self.offlineOpen = false; }
        });
        break;
      case 'btn_supply_box':
        Ad.showRewardedAd('AD_07', {
          onReward: function () {
            var d = Storage.get();
            d.summonTickets += 1;
            d.skinShards += 2;
            d.totalCoins += 80;
            Storage.save();
            if (Audio.playChest) Audio.playChest();
            self.showToast('补给箱已领取：+80金币 +1召唤券 +2碎片！', '#4ADE80', 2.4);
          },
          onCancel: function () {
            self.showToast('未完整观看广告，暂未发放奖励', '#F59E0B', 2.0);
          }
        });
        break;
      case 'btn_settings': this.settingsOpen = true; break;
      case 'btn_set_music': save.settings.music = !save.settings.music; Storage.save(); break;
      case 'btn_set_sfx': save.settings.sfx = !save.settings.sfx; Storage.save(); break;
      case 'btn_set_vib': save.settings.vibration = !save.settings.vibration; Storage.save(); break;
      case 'btn_set_qual':
        var order = ['high', 'medium', 'low'];
        save.settings.quality = order[(order.indexOf(save.settings.quality) + 1) % order.length];
        Storage.save();
        break;
      case 'btn_set_terms': this.legalType = 'terms'; break;
      case 'btn_set_privacy': this.legalType = 'privacy'; break;
      case 'btn_legal_close': this.legalType = null; break;
      case 'btn_set_close': this.settingsOpen = false; break;
      case 'btn_pause': this.pauseOpen = true; break;
      case 'btn_pause_resume': this.pauseOpen = false; break;
      case 'btn_pause_retry': this.startLevel(this.engine.levelId, this.engine.mode); break;
      case 'btn_pause_settings': this.settingsOpen = true; break;
      case 'btn_pause_home': this.pauseOpen = false; this.screen = 'HOME'; Audio.setBgmMode('home'); break;
      case 'btn_speed':
        if (save.speed2xUnlocked) this.speed = this.speed === 1 ? 2 : 1;
        else if (this.engine) this.engine.pushBanner('第3关选择流派后解锁 2倍速！', '#38BDF8', 2.0);
        break;
      case 'btn_summon': if (this.engine) this.engine.summon(); break;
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
      case 'btn_rg_refresh':
        if (this.engine) {
          Ad.showRewardedAd('AD_03', {
            onReward: function () { self.engine.refreshRoguelike(); },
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
          Ad.showRewardedAd('AD_02', {
            onReward: function () {
              var isCrit3x = Math.random() < 0.30;
              var mult = isCrit3x ? 3 : 2;
              self.doubleClaimed = true;
              self.doubleMult = mult;
              self.doubleAnim = 0.85;
              Storage.markRunDoubled(self.engine.runId);
              var s = Storage.get();
              s.totalCoins += sum.rewardCoins * (mult - 1);
              s.totalIngredients += sum.rewardIngredients * (mult - 1);
              Storage.save();
              if (Audio.playCoin) Audio.playCoin();
              self.showToast(isCrit3x ? ('💥 3倍暴击！+' + sum.rewardCoins * 3 + '金币 +' + sum.rewardIngredients * 3 + '食材！') : ('+' + sum.rewardCoins * 2 + '金币 +' + sum.rewardIngredients * 2 + '食材 已翻倍到账！'), '#FACC15', 2.5);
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
        if (this.engine) {
          Platform.shareReport(this.engine.getSummary(), this.shareCardCanvas);
          this.shareCardOpen = false;
          this.engine.pushBanner('战报已生成！喊好友一起守夜宵', '#38BDF8', 2.2);
        }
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
      case 'btn_res_next': if (this.engine) this.startLevel(Math.min(50, this.engine.levelId + 1), 'campaign'); break;
      case 'btn_res_retry': if (this.engine) this.startLevel(this.engine.levelId, this.engine.mode); break;
      case 'btn_res_home': this.screen = 'HOME'; Audio.setBgmMode('home'); break;
    }
  };

  function bootstrap(canvasEl) {
    var app = new NightSnackApp();
    app.start(canvasEl);
    /* DEBUG_STRIP_START */
    if (Platform.env === 'WEB_DEBUG') {
      root.NightSnackDebug = {
        jumpLevel: function (lv) { app.startLevel(lv || 1, 'campaign'); },
        switchChapter: function (ch) {
          var c = Math.max(1, Math.min(5, ch || 1));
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

  return { NightSnackApp: NightSnackApp, bootstrap: bootstrap };
});
