(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Ad = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS) {
  'use strict';

  var Config = NS.Config;
  var Platform = NS.Platform;

  var _sessionCounts = {};
  var _cooldownUntil = {};
  var _mockAd = null;
  var DAILY_SLOTS = { AD_06: true, AD_07: true, AD_08: true };
  var SESSION_ONCE_SLOTS = { AD_01: true, AD_02: true, AD_04: true, AD_05: true, AD_09: true };
  var STATES = {
    READY: 'READY',
    PLAYING: 'PLAYING',
    CLAIMED: 'CLAIMED',
    COOLDOWN: 'COOLDOWN',
    LIMIT_REACHED: 'LIMIT_REACHED'
  };

  function resetSession() {
    _sessionCounts = {};
    _cooldownUntil = {};
    _mockAd = null;
  }

  function _syncDailyAdStats() {
    if (!NS.Storage) return null;
    var data = NS.Storage.get();
    var today = new Date().toISOString().slice(0, 10);
    if (!data.adStats) data.adStats = { day: today, totalCount: 0, dailySlots: {} };
    if (data.adStats.day !== today) {
      data.adStats.day = today;
      data.adStats.totalCount = 0;
      data.adStats.dailySlots = {};
    }
    if (!data.adStats.dailySlots) data.adStats.dailySlots = {};
    return data.adStats;
  }

  function getUsedCount(slotId) {
    if (DAILY_SLOTS[slotId] && NS.Storage) {
      var stats = _syncDailyAdStats();
      return (stats && stats.dailySlots[slotId]) || 0;
    }
    return _sessionCounts[slotId] || 0;
  }

  function getLimit(slotId) {
    return (Config.MonetizationConfig.AD_LIMITS && Config.MonetizationConfig.AD_LIMITS[slotId]) || 99;
  }

  function getDailyGlobalTotal() {
    var stats = _syncDailyAdStats();
    return stats ? (stats.totalCount || 0) : 0;
  }

  function getSlotState(slotId, opts) {
    opts = opts || {};
    var used = getUsedCount(slotId);
    var limit = getLimit(slotId);
    var remaining = Math.max(0, limit - used);
    var globalLimit = (Config.MonetizationConfig && Config.MonetizationConfig.AD_DAILY_GLOBAL_LIMIT) || 15;

    if (!Config.MonetizationConfig.ENABLE_ADS) {
      return { state: STATES.LIMIT_REACHED, used: used, limit: limit, remaining: 0, canClick: false, label: '暂不可用' };
    }
    if (_mockAd && _mockAd.active && _mockAd.slotId === slotId) {
      return { state: STATES.PLAYING, used: used, limit: limit, remaining: remaining, canClick: false, label: '广告播放中' };
    }
    if (opts.claimed) {
      return { state: STATES.CLAIMED, used: used, limit: limit, remaining: 0, canClick: false, label: '已领取' };
    }
    var cdEnd = _cooldownUntil[slotId] || 0;
    if (cdEnd > Date.now()) {
      return { state: STATES.COOLDOWN, used: used, limit: limit, remaining: remaining, canClick: false, label: '冷却中' };
    }
    if (used >= limit) {
      if (SESSION_ONCE_SLOTS[slotId]) {
        return { state: STATES.CLAIMED, used: used, limit: limit, remaining: 0, canClick: false, label: '本局已领' };
      }
      return { state: STATES.LIMIT_REACHED, used: used, limit: limit, remaining: 0, canClick: false, label: '今日已达上限' };
    }
    if (getDailyGlobalTotal() >= globalLimit) {
      return { state: STATES.LIMIT_REACHED, used: used, limit: limit, remaining: 0, canClick: false, label: '今日已达上限' };
    }
    return { state: STATES.READY, used: used, limit: limit, remaining: remaining, canClick: true, label: '可领取' };
  }

  function canWatch(slotId, opts) {
    return getSlotState(slotId, opts).canClick;
  }

  function markWatched(slotId) {
    if (!DAILY_SLOTS[slotId]) {
      _sessionCounts[slotId] = (_sessionCounts[slotId] || 0) + 1;
    }
    if (NS.Storage) {
      var stats = _syncDailyAdStats();
      if (stats) {
        if (DAILY_SLOTS[slotId]) {
          stats.dailySlots[slotId] = (stats.dailySlots[slotId] || 0) + 1;
        }
        stats.totalCount += 1;
        NS.Storage.save();
      }
    }
  }

  function showRewardedAd(slotId, callbacks) {
    callbacks = callbacks || {};
    var onReward = callbacks.onReward || function () {};
    var onCancel = callbacks.onCancel || function () {};
    var onFallback = callbacks.onFallback || function () {};

    if (!canWatch(slotId)) {
      onCancel('已达次数上限');
      return false;
    }

    if (NS.Analytics) NS.Analytics.track('ad_trigger', { slotId: slotId });
    else if (Platform) Platform.track('ad_show', { slotId: slotId });

    // Privilege ad-free instant claim when IAP privilege is active
    if (IAPService.isEnabled() && NS.Storage) {
      var priv = NS.Storage.get().privilege || {};
      if (priv.adFreeForever || priv.adFreeTickets > 0) {
        if (!priv.adFreeForever) {
          priv.adFreeTickets = Math.max(0, priv.adFreeTickets - 1);
          NS.Storage.save();
        }
        markWatched(slotId);
        if (NS.Audio && NS.Audio.playCoin) NS.Audio.playCoin();
        if (NS.Analytics) NS.Analytics.track('ad_complete', { slotId: slotId, skippedByPrivilege: true });
        onReward({ skippedByPrivilege: true });
        return true;
      }
    }

    var api = Platform ? Platform.getMiniGameApi() : null;
    if (api && typeof api.createRewardedVideoAd === 'function') {
      var envKey = Platform.env === 'DOUYIN' ? 'douyin' : 'wechat';
      var adIdsTable = (NS.AdIds && NS.AdIds[envKey]) || (Config.MonetizationConfig.AD_UNIT_IDS && Config.MonetizationConfig.AD_UNIT_IDS[envKey]) || {};
      var unitId = adIdsTable[slotId] || '';
      try {
        var videoAd = api.createRewardedVideoAd({ adUnitId: unitId });
        var handled = false;
        var closeHandler = function (res) {
          if (handled) return;
          handled = true;
          if (videoAd.offClose) videoAd.offClose(closeHandler);
          if (!res || res.isEnded) {
            markWatched(slotId);
            if (NS.Analytics) NS.Analytics.track('ad_complete', { slotId: slotId, skippedByPrivilege: false });
            onReward({ fallback: false });
          } else {
            if (NS.Analytics) NS.Analytics.track('ad_cancel', { slotId: slotId });
            onCancel('未完整观看');
          }
        };
        if (videoAd.onClose) videoAd.onClose(closeHandler);
        videoAd.show().catch(function () {
          videoAd.load().then(function () {
            return videoAd.show();
          }).catch(function () {
            if (handled) return;
            handled = true;
            markWatched(slotId);
            if (NS.Analytics) NS.Analytics.track('ad_fallback', { slotId: slotId });
            onFallback('网络开小差，大厨免费送你一次！');
            onReward({ fallback: true });
          });
        });
        return true;
      } catch (e) {
        markWatched(slotId);
        if (NS.Analytics) NS.Analytics.track('ad_fallback', { slotId: slotId });
        onFallback('网络开小差，大厨免费送你一次！');
        onReward({ fallback: true });
        return true;
      }
    }

    var meta = (Config.MonetizationConfig.AD_META && Config.MonetizationConfig.AD_META[slotId]) || {
      title: '模拟激励视频',
      desc: '观看完成即可获得对应奖励'
    };

    _mockAd = {
      active: true,
      slotId: slotId,
      title: meta.title,
      desc: meta.desc,
      duration: 3.0,
      remaining: 3.0,
      onReward: function (info) {
        markWatched(slotId);
        if (NS.Analytics) NS.Analytics.track('ad_complete', { slotId: slotId, mock: true, skippedByPrivilege: false });
        onReward(info);
      },
      onCancel: function () {
        if (NS.Analytics) NS.Analytics.track('ad_cancel', { slotId: slotId, mock: true });
        onCancel('已取消');
      }
    };
    return true;
  }

  function updateMockAd(dt) {
    if (!_mockAd || !_mockAd.active) return;
    _mockAd.remaining -= dt;
    if (_mockAd.remaining <= 0) {
      var cb = _mockAd.onReward;
      _mockAd = null;
      if (cb) cb({ mock: true });
    }
  }

  function cancelMockAd() {
    if (!_mockAd) return;
    var cb = _mockAd.onCancel;
    _mockAd = null;
    if (cb) cb();
  }

  function getMockAdState() {
    return _mockAd;
  }

  var IAPService = {
    isEnabled: function () {
      return Boolean(Config.MonetizationConfig && Config.MonetizationConfig.ENABLE_IAP === true);
    },
    getCatalog: function () {
      if (!this.isEnabled()) return [];
      return Config.IAP_SKUS || Config.MonetizationConfig.RESERVED_IAP_SKUS || [];
    },
    requestReservedOrder: function () {
      if (!this.isEnabled()) return { ok: false, reason: 'IAP_DISABLED' };
      return { ok: false, reason: 'NOT_IMPLEMENTED' };
    }
  };

  return {
    STATES: STATES,
    resetSession: resetSession,
    getUsedCount: getUsedCount,
    getLimit: getLimit,
    getDailyGlobalTotal: getDailyGlobalTotal,
    getSlotState: getSlotState,
    canWatch: canWatch,
    showRewardedAd: showRewardedAd,
    updateMockAd: updateMockAd,
    cancelMockAd: cancelMockAd,
    getMockAdState: getMockAdState,
    IAPService: IAPService
  };
});
