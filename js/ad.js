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
  var _lastSlotShowAt = {};
  var _mockAd = null;
  var _adInstanceCache = {};
  var SHOW_THROTTLE_MS = 500;
  var MAX_DAILY_FALLBACK = 2;
  var DAILY_SLOTS = { AD_06: true, AD_07: true, AD_08: true, AD_10: true, AD_11: true };
  var SESSION_ONCE_SLOTS = { AD_01: true, AD_02: true, AD_03: true, AD_04: true, AD_05: true, AD_09: true };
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
    _lastSlotShowAt = {};
    _mockAd = null;
  }

  function _syncDailyAdStats() {
    if (!NS.Storage) return null;
    var data = NS.Storage.get();
    var today = new Date().toISOString().slice(0, 10);
    if (!data.adStats) data.adStats = { day: today, totalCount: 0, fallbackCount: 0, dailySlots: {} };
    if (data.adStats.day !== today) {
      data.adStats.day = today;
      data.adStats.totalCount = 0;
      data.adStats.fallbackCount = 0;
      data.adStats.dailySlots = {};
    }
    if (typeof data.adStats.fallbackCount !== 'number') data.adStats.fallbackCount = 0;
    if (!data.adStats.dailySlots) data.adStats.dailySlots = {};
    return data.adStats;
  }

  function getDailyFallbackCount() {
    var stats = _syncDailyAdStats();
    return stats ? (stats.fallbackCount || 0) : 0;
  }

  function _canGrantFallback() {
    return getDailyFallbackCount() < MAX_DAILY_FALLBACK;
  }

  function _recordFallback() {
    var stats = _syncDailyAdStats();
    if (stats) {
      stats.fallbackCount = (stats.fallbackCount || 0) + 1;
      NS.Storage.save({ reason: 'ad_fallback' });
    }
  }

  function _resolveUnitId(slotId) {
    var envKey = Platform && Platform.env === 'DOUYIN' ? 'douyin' : 'wechat';
    var adIdsTable = (NS.AdIds && NS.AdIds[envKey]) || (Config.MonetizationConfig.AD_UNIT_IDS && Config.MonetizationConfig.AD_UNIT_IDS[envKey]) || {};
    return adIdsTable[slotId] || '';
  }

  function getOrCreateVideoAd(api, unitId) {
    if (!api || typeof api.createRewardedVideoAd !== 'function' || !unitId) return null;
    if (_adInstanceCache[unitId]) return _adInstanceCache[unitId];
    try {
      var inst = api.createRewardedVideoAd({ adUnitId: unitId });
      if (inst && typeof inst.onError === 'function') {
        inst.onError(function () {});
      }
      _adInstanceCache[unitId] = inst;
      return inst;
    } catch (e) {
      return null;
    }
  }

  function preloadAds(slotIds) {
    var api = Platform ? Platform.getMiniGameApi() : null;
    if (!api || typeof api.createRewardedVideoAd !== 'function') return;
    var list = slotIds || ['AD_01', 'AD_02', 'AD_03', 'AD_05'];
    for (var i = 0; i < list.length; i++) {
      var unitId = _resolveUnitId(list[i]);
      var inst = getOrCreateVideoAd(api, unitId);
      if (inst && typeof inst.load === 'function') {
        try {
          var p = inst.load();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } catch (e) {}
      }
    }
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

  function trackOpportunity(slotId, extra) {
    if (NS.Analytics) {
      var payload = Object.assign({ slotId: slotId }, extra || {});
      NS.Analytics.track('ad_opportunity', payload);
      NS.Analytics.track('ad_exposure', payload);
    }
  }

  function showRewardedAd(slotId, callbacks) {
    callbacks = callbacks || {};
    var onReward = callbacks.onReward || function () {};
    var onCancel = callbacks.onCancel || function () {};
    var onFallback = callbacks.onFallback || function () {};

    if (_mockAd && _mockAd.active) {
      return false;
    }
    var nowMs = Date.now();
    if (_lastSlotShowAt[slotId] && (nowMs - _lastSlotShowAt[slotId]) < SHOW_THROTTLE_MS) {
      return false;
    }
    if (!canWatch(slotId)) {
      onCancel('已达次数上限');
      return false;
    }
    _lastSlotShowAt[slotId] = nowMs;

    if (NS.Analytics) {
      NS.Analytics.track('ad_click', { slotId: slotId });
      NS.Analytics.track('ad_trigger', { slotId: slotId });
    } else if (Platform) Platform.track('ad_show', { slotId: slotId });

    // Ad-free ticket works in both IAA & IAP states; permanent ad-free requires IAP enabled
    if (NS.Storage) {
      var priv = NS.Storage.get().privilege || {};
      var useForever = IAPService.isEnabled() && priv.adFreeForever;
      var useTicket = !useForever && (priv.adFreeTickets || 0) > 0;
      if (useForever || useTicket) {
        if (useTicket) {
          priv.adFreeTickets = Math.max(0, priv.adFreeTickets - 1);
          NS.Storage.save();
        }
        markWatched(slotId);
        if (NS.Audio && NS.Audio.playCoin) NS.Audio.playCoin();
        if (NS.Analytics) {
          NS.Analytics.track('ad_complete', { slotId: slotId, skippedByPrivilege: true });
          NS.Analytics.track('ad_reward_claimed', { slotId: slotId, skippedByPrivilege: true });
        }
        onReward({ skippedByPrivilege: true, usedTicket: useTicket });
        return true;
      }
    }

    function pauseAudioForAd() {
      if (NS.Audio && typeof NS.Audio.pauseForBackground === 'function') NS.Audio.pauseForBackground();
    }
    function resumeAudioAfterAd() {
      if (NS.Audio && typeof NS.Audio.resumeFromBackground === 'function') NS.Audio.resumeFromBackground();
    }

    var api = Platform ? Platform.getMiniGameApi() : null;
    if (api && typeof api.createRewardedVideoAd === 'function') {
      var unitId = _resolveUnitId(slotId);
      var videoAd = getOrCreateVideoAd(api, unitId);
      if (videoAd) {
        try {
          var handled = false;
          var closeHandler = function (res) {
            if (handled) return;
            handled = true;
            if (videoAd.offClose) videoAd.offClose(closeHandler);
            resumeAudioAfterAd();
            if (!res || res.isEnded) {
              markWatched(slotId);
              if (NS.Storage && NS.Storage.recordAdWatchProgress) NS.Storage.recordAdWatchProgress();
              if (NS.Analytics) {
                NS.Analytics.track('ad_complete', { slotId: slotId, skippedByPrivilege: false });
                NS.Analytics.track('ad_reward_claimed', { slotId: slotId, skippedByPrivilege: false });
              }
              onReward({ fallback: false });
            } else {
              if (NS.Analytics) NS.Analytics.track('ad_cancel', { slotId: slotId });
              onCancel('未完整观看');
            }
          };
          if (videoAd.offClose) videoAd.offClose(closeHandler);
          if (videoAd.onClose) videoAd.onClose(closeHandler);
          pauseAudioForAd();
          videoAd.show().catch(function () {
            videoAd.load().then(function () {
              return videoAd.show();
            }).catch(function () {
              if (handled) return;
              handled = true;
              if (videoAd.offClose) videoAd.offClose(closeHandler);
              resumeAudioAfterAd();
              if (_canGrantFallback()) {
                _recordFallback();
                markWatched(slotId);
                if (NS.Analytics) NS.Analytics.track('ad_fallback', { slotId: slotId });
                onFallback('网络开小差，大厨免费送你一次！');
                onReward({ fallback: true });
              } else {
                onCancel('当前暂无可用广告，请检查网络后重试');
              }
            });
          });
          return true;
        } catch (e) {
          resumeAudioAfterAd();
          if (_canGrantFallback()) {
            _recordFallback();
            markWatched(slotId);
            if (NS.Analytics) NS.Analytics.track('ad_fallback', { slotId: slotId });
            onFallback('网络开小差，大厨免费送你一次！');
            onReward({ fallback: true });
          } else {
            onCancel('当前暂无可用广告，请检查网络后重试');
          }
          return true;
        }
      }
    }

    var meta = (Config.MonetizationConfig.AD_META && Config.MonetizationConfig.AD_META[slotId]) || {
      title: '模拟激励视频',
      desc: '观看完成即可获得对应奖励'
    };

    pauseAudioForAd();
    _mockAd = {
      active: true,
      slotId: slotId,
      title: meta.title,
      desc: meta.desc,
      duration: 3.0,
      remaining: 3.0,
      onReward: function (info) {
        resumeAudioAfterAd();
        markWatched(slotId);
        if (NS.Storage && NS.Storage.recordAdWatchProgress) NS.Storage.recordAdWatchProgress();
        if (NS.Analytics) {
          NS.Analytics.track('ad_complete', { slotId: slotId, mock: true, skippedByPrivilege: false });
          NS.Analytics.track('ad_reward_claimed', { slotId: slotId, mock: true, skippedByPrivilege: false });
        }
        onReward(info);
      },
      onCancel: function () {
        resumeAudioAfterAd();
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
      var doneSlot = _mockAd.slotId;
      var cb = _mockAd.onReward;
      _mockAd = null;
      if (doneSlot) _lastSlotShowAt[doneSlot] = 0;
      if (cb) cb({ mock: true });
    }
  }

  function cancelMockAd() {
    if (!_mockAd) return;
    var cancelSlot = _mockAd.slotId;
    var cb = _mockAd.onCancel;
    _mockAd = null;
    if (cancelSlot) _lastSlotShowAt[cancelSlot] = 0;
    if (cb) cb();
  }

  function getMockAdState() {
    return _mockAd;
  }

  function watch(slotId, cb) {
    return showRewardedAd(slotId, {
      onReward: function (info) { if (typeof cb === 'function') cb(Object.assign({ ok: true }, info || {})); },
      onCancel: function (reason) { if (typeof cb === 'function') cb({ ok: false, reason: reason }); }
    });
  }

  var _processedOrders = {};

  var IAPService = {
    isEnabled: function () {
      return Boolean(Config.MonetizationConfig && Config.MonetizationConfig.ENABLE_IAP === true);
    },
    getCatalog: function () {
      if (!this.isEnabled()) return [];
      return Config.IAP_SKUS || Config.MonetizationConfig.RESERVED_IAP_SKUS || [];
    },
    requestReservedOrder: function (skuId, callbacks) {
      callbacks = callbacks || {};
      if (!this.isEnabled()) return { ok: false, reason: 'IAP_DISABLED' };
      var catalog = this.getCatalog();
      var sku = null;
      for (var i = 0; i < catalog.length; i++) {
        if (catalog[i].id === skuId) { sku = catalog[i]; break; }
      }
      if (!sku) return { ok: false, reason: 'SKU_NOT_FOUND' };
      var orderId = 'ord_' + skuId + '_' + Date.now();
      if (_processedOrders[orderId]) return { ok: false, reason: 'DUPLICATE_ORDER' };
      _processedOrders[orderId] = true;
      var api = Platform ? Platform.getMiniGameApi() : null;
      if (api && Platform && Platform.env === 'WECHAT' && typeof api.requestMidasPayment === 'function') {
        api.requestMidasPayment({
          mode: 'game', env: 0, offerId: 'placeholder-offer', currencyType: 'CNY',
          buyQuantity: sku.priceCny * 10, platform: 'android',
          success: function () { if (callbacks.onSuccess) callbacks.onSuccess({ orderId: orderId, sku: sku }); },
          fail: function (err) { if (callbacks.onFail) callbacks.onFail(err); }
        });
        return { ok: true, pending: true, orderId: orderId, channel: 'wx_midas' };
      }
      if (api && Platform && Platform.env === 'DOUYIN' && typeof api.requestGamePayment === 'function') {
        api.requestGamePayment({
          mode: 'game', env: 0, currencyType: 'CNY', buyQuantity: sku.priceCny * 10,
          customId: orderId,
          success: function () { if (callbacks.onSuccess) callbacks.onSuccess({ orderId: orderId, sku: sku }); },
          fail: function (err) { if (callbacks.onFail) callbacks.onFail(err); }
        });
        return { ok: true, pending: true, orderId: orderId, channel: 'tt_payment' };
      }
      return { ok: false, reason: 'NO_RUNTIME_PAYMENT_API', orderId: orderId };
    }
  };

  return {
    STATES: STATES,
    MAX_DAILY_FALLBACK: MAX_DAILY_FALLBACK,
    resetSession: resetSession,
    getUsedCount: getUsedCount,
    getLimit: getLimit,
    getDailyGlobalTotal: getDailyGlobalTotal,
    getDailyFallbackCount: getDailyFallbackCount,
    preloadAds: preloadAds,
    getSlotState: getSlotState,
    canWatch: canWatch,
    trackOpportunity: trackOpportunity,
    showRewardedAd: showRewardedAd,
    watch: watch,
    updateMockAd: updateMockAd,
    cancelMockAd: cancelMockAd,
    getMockAdState: getMockAdState,
    IAPService: IAPService
  };
});
