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
  var _mockAd = null;
  var DAILY_SLOTS = { AD_06: true, AD_07: true, AD_08: true };

  function resetSession() {
    _sessionCounts = {};
    _mockAd = null;
  }

  function getUsedCount(slotId) {
    if (DAILY_SLOTS[slotId] && NS.Storage) {
      var data = NS.Storage.get();
      var today = new Date().toISOString().slice(0, 10);
      if (data.adStats.day !== today) {
        data.adStats.day = today;
        data.adStats.totalCount = 0;
        data.adStats.dailySlots = {};
      }
      return (data.adStats.dailySlots && data.adStats.dailySlots[slotId]) || 0;
    }
    return _sessionCounts[slotId] || 0;
  }

  function getLimit(slotId) {
    return (Config.MonetizationConfig.AD_LIMITS && Config.MonetizationConfig.AD_LIMITS[slotId]) || 99;
  }

  function canWatch(slotId) {
    if (!Config.MonetizationConfig.ENABLE_ADS) return false;
    return getUsedCount(slotId) < getLimit(slotId);
  }

  function markWatched(slotId) {
    if (!DAILY_SLOTS[slotId]) {
      _sessionCounts[slotId] = (_sessionCounts[slotId] || 0) + 1;
    }
    if (NS.Storage) {
      var data = NS.Storage.get();
      var today = new Date().toISOString().slice(0, 10);
      if (data.adStats.day !== today) {
        data.adStats.day = today;
        data.adStats.totalCount = 0;
        data.adStats.dailySlots = {};
      }
      if (!data.adStats.dailySlots) data.adStats.dailySlots = {};
      if (DAILY_SLOTS[slotId]) {
        data.adStats.dailySlots[slotId] = (data.adStats.dailySlots[slotId] || 0) + 1;
      }
      data.adStats.totalCount += 1;
      NS.Storage.save();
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

    if (Platform) Platform.track('ad_show', { slotId: slotId });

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
            if (Platform) Platform.track('ad_complete', { slotId: slotId });
            onReward({ fallback: false });
          } else {
            if (Platform) Platform.track('ad_close', { slotId: slotId });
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
            onFallback('网络开小差，大厨免费送你一次！');
            onReward({ fallback: true });
          });
        });
        return true;
      } catch (e) {
        markWatched(slotId);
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
        if (Platform) Platform.track('ad_complete', { slotId: slotId, mock: true });
        onReward(info);
      },
      onCancel: function () {
        if (Platform) Platform.track('ad_close', { slotId: slotId, mock: true });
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
      return Config.MonetizationConfig.RESERVED_IAP_SKUS || [];
    },
    requestReservedOrder: function () {
      if (!this.isEnabled()) return { ok: false, reason: 'IAP_DISABLED' };
      return { ok: false, reason: 'NOT_IMPLEMENTED' };
    }
  };

  return {
    resetSession: resetSession,
    getUsedCount: getUsedCount,
    getLimit: getLimit,
    canWatch: canWatch,
    showRewardedAd: showRewardedAd,
    updateMockAd: updateMockAd,
    cancelMockAd: cancelMockAd,
    getMockAdState: getMockAdState,
    IAPService: IAPService
  };
});
