(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Analytics = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS) {
  'use strict';

  var MAX_BUFFER = 200;
  var _events = [];

  var EVENT_NAMES = [
    'guide_step',
    'level_start',
    'level_end',
    'level_win_stars',
    'level_fail_wave',
    'manual_focus_enemy',
    'boss_interrupt',
    'unit_dodge',
    'plate_upgrade',
    'early_wave_call',
    'merge_milestone',
    'roguelike_pick',
    'ad_opportunity',
    'ad_exposure',
    'ad_click',
    'ad_trigger',
    'ad_complete',
    'ad_reward_claimed',
    'ad_cancel',
    'ad_fallback',
    'signin_claim',
    'star_chest_claim',
    'codex_upgrade',
    'decor_upgrade',
    'talent_upgrade',
    'shop_open',
    'dps_board_open',
    'share_report',
    'boss_warn',
    'wokhei_trigger',
    'iap_exposure',
    'iap_success'
  ];

  function sanitizeParams(params) {
    var out = {};
    if (!params || typeof params !== 'object') return out;
    Object.keys(params).forEach(function (k) {
      var v = params[k];
      if (v !== undefined && v !== null && typeof v !== 'function') {
        out[k] = typeof v === 'object' ? JSON.stringify(v) : v;
      }
    });
    return out;
  }

  function track(eventName, params) {
    if (!eventName) return;
    var clean = sanitizeParams(params);
    _events.push({ event: eventName, params: clean, ts: Date.now() });
    if (_events.length > MAX_BUFFER) _events.shift();

    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api) {
      if (NS.Platform.env === 'WECHAT' && typeof api.reportEvent === 'function') {
        try { api.reportEvent(eventName, clean); } catch (e) {}
      } else if (NS.Platform.env === 'DOUYIN' && typeof api.reportAnalytics === 'function') {
        try { api.reportAnalytics(eventName, clean); } catch (e2) {}
      }
    }
    if (NS.Platform && typeof NS.Platform.track === 'function') {
      NS.Platform.track(eventName, clean);
    }
  }

  function getEvents() {
    return _events.slice();
  }

  function clearEvents() {
    _events = [];
  }

  return {
    EVENT_NAMES: EVENT_NAMES,
    STANDARD_EVENTS: EVENT_NAMES,
    track: track,
    getEvents: getEvents,
    clearEvents: clearEvents
  };
});
