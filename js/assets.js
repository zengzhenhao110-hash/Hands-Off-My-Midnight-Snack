(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Assets = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS, root) {
  'use strict';

  var Config = NS.Config;
  var _cache = {};
  var _loadingKeys = {};
  var _queued = [];
  var _queueTimer = null;
  var _loading = false;
  var _loadedSubpackages = {};
  var _subpackageState = {};

  function getSubpackageState(name) {
    if (_loadedSubpackages[name]) return 'loaded';
    return _subpackageState[name] || 'idle';
  }

  function loadSubpackage(name, onDone, opts) {
    opts = opts || {};
    if (!name || _loadedSubpackages[name]) {
      _subpackageState[name] = 'loaded';
      if (onDone) onDone({ ok: true, cached: true });
      return;
    }
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && typeof api.loadSubpackage === 'function') {
      if (_subpackageState[name] === 'loading') return;
      _subpackageState[name] = 'loading';
      var showLoad = Boolean(opts.blocking && typeof api.showLoading === 'function');
      if (showLoad) {
        try { api.showLoading({ title: opts.title || '资源加载中...', mask: false }); } catch (e0) {}
      }
      var maxRetries = typeof opts.retries === 'number' ? opts.retries : 2;
      var attemptLoad = function (attempt) {
        try {
          api.loadSubpackage({
            name: name,
            success: function () {
              _loadedSubpackages[name] = true;
              _subpackageState[name] = 'loaded';
              if (showLoad && typeof api.hideLoading === 'function') { try { api.hideLoading(); } catch (e1) {} }
              if (onDone) onDone({ ok: true, attempt: attempt });
            },
            fail: function () {
              if (attempt < maxRetries && typeof setTimeout === 'function') {
                setTimeout(function () { attemptLoad(attempt + 1); }, attempt === 0 ? 400 : 900);
                return;
              }
              _subpackageState[name] = 'failed';
              if (showLoad && typeof api.hideLoading === 'function') { try { api.hideLoading(); } catch (e2) {} }
              if (onDone) onDone({ ok: false, retried: attempt });
            }
          });
        } catch (e3) {
          _subpackageState[name] = 'failed';
          if (showLoad && typeof api.hideLoading === 'function') { try { api.hideLoading(); } catch (e4) {} }
          if (onDone) onDone({ ok: false, error: true });
        }
      };
      attemptLoad(0);
      return;
    }
    _loadedSubpackages[name] = true;
    _subpackageState[name] = 'loaded';
    if (onDone) onDone({ ok: true, web: true });
  }

  function createImg() {
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && api.createImage) return api.createImage();
    if (typeof root.Image !== 'undefined') return new root.Image();
    return null;
  }

  function resolveEntrySrc(group, key) {
    var manifest = Config.AssetManifest || {};
    var avail = Config.AvailableExternalAssets;
    var hasAvailMap = Boolean(avail && typeof avail === 'object');
    var inlineData = root.__INLINE_ASSET_DATA__ || null;
    var fullKey = group + ':' + key;
    if (inlineData && inlineData[fullKey]) return inlineData[fullKey];
    if (hasAvailMap) {
      if (!avail[fullKey]) return null;
      return typeof avail[fullKey] === 'string' ? avail[fullKey] : (manifest[group] && manifest[group][key]);
    }
    return (manifest[group] && manifest[group][key]) || null;
  }

  function loadOne(group, key, src, onComplete) {
    var fullKey = group + ':' + key;
    if (_cache[fullKey] || _loadingKeys[fullKey] || !src) {
      if (onComplete) onComplete();
      return;
    }
    var img = createImg();
    if (!img) {
      if (onComplete) onComplete();
      return;
    }
    _loadingKeys[fullKey] = true;
    img.onload = function () {
      _cache[fullKey] = img;
      delete _loadingKeys[fullKey];
      if ((group === 'bg' || group === 'props') && NS.RenderArt && typeof NS.RenderArt.invalidateStageCache === 'function') {
        NS.RenderArt.invalidateStageCache();
      }
      if (onComplete) onComplete();
    };
    img.onerror = function () {
      delete _loadingKeys[fullKey];
      if (onComplete) onComplete();
    };
    img.src = src;
  }

  var P0_KEYS = {
    'bg:bg_lv01': true,
    'ui:logo_title': true,
    'ui:home_stage_podium': true,
    'ui:home_banner_ribbon': true,
    'ui:home_btn_play': true,
    'ui:home_dock_bar': true,
    'ui:chef_girl': true,
    'ui:icon_nav_guide': true,
    'ui:ui_ch_preview_1': true,
    'ui:ui_dps_badge_frame': true,
    'ui:icon_dps_crown': true,
    'ui:ui_btn_wood_sq': true,
    'ui:ui_btn_wood_pill': true,
    'ui:ui_btn_arrow_left': true,
    'ui:ui_btn_arrow_right': true,
    'ui:icon_top_coin': true,
    'ui:icon_top_star': true,
    'ui:icon_top_meat': true,
    'foods:food_01': true,
    'foods:food_02': true
  };

  function getPriority0Keys() {
    return Object.keys(P0_KEYS);
  }

  function getBgSubpackageForChapter(chapterId) {
    var ch = Math.max(1, Math.min(8, chapterId || 1));
    return 'bg_ch' + ch;
  }

  function isPriority1(group, key) {
    return Boolean(P0_KEYS[group + ':' + key]);
  }

  function drainQueue(onAllDone) {
    if (_queued.length === 0) {
      _queueTimer = null;
      if (onAllDone) onAllDone();
      return;
    }
    var batch = _queued.splice(0, 2);
    var left = batch.length;
    for (var i = 0; i < batch.length; i++) {
      var item = batch[i];
      loadOne(item.group, item.key, item.src, function () {
        left--;
        if (left <= 0) {
          if (typeof setTimeout === 'function' && _queued.length > 0) {
            _queueTimer = setTimeout(function () { drainQueue(onAllDone); }, 80);
          } else {
            drainQueue(onAllDone);
          }
        }
      });
    }
  }

  function preloadAll(onDone) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) {
      if (onDone) onDone();
      return;
    }
    if (_loading) return;
    _loading = true;

    var p1 = [];
    var p2 = [];
    var manifest = Config.AssetManifest || {};
    ['bg', 'foods', 'foodEvolutions', 'enemies', 'ui', 'props', 'snacks', 'vfx', 'skins'].forEach(function (group) {
      var map = manifest[group] || {};
      Object.keys(map).forEach(function (key) {
        // Defer per-level backgrounds bg_lv02..bg_lv80 to on-demand chapter subpackage preload
        if (group === 'bg' && /^bg_lv\d{2}$/.test(key) && key !== 'bg_lv01') return;
        var src = resolveEntrySrc(group, key);
        if (!src) return;
        var item = { group: group, key: key, src: src };
        if (isPriority1(group, key)) p1.push(item);
        else p2.push(item);
      });
    });

    _queued = p2;
    if (p1.length === 0) {
      drainQueue(onDone);
      return;
    }

    var pending = p1.length;
    var p1Done = false;
    function finishP1() {
      pending--;
      if (pending <= 0 && !p1Done) {
        p1Done = true;
        if (onDone) onDone();
        drainQueue();
      }
    }
    for (var i = 0; i < p1.length; i++) {
      loadOne(p1[i].group, p1[i].key, p1[i].src, finishP1);
    }
  }

  function preloadChapter(chapterId) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) return;
    var ch = Math.max(1, Math.min(8, chapterId || 1));
    var subName = getBgSubpackageForChapter(ch);
    var loadChBgs = function () {
      var startLv = (ch - 1) * 10 + 1;
      var endLv = ch * 10;
      for (var lv = startLv; lv <= endLv; lv++) {
        var pad = lv < 10 ? ('0' + lv) : String(lv);
        var key = 'bg_lv' + pad;
        loadOne('bg', key, resolveEntrySrc('bg', key));
      }
    };
    loadSubpackage(subName, function () { loadChBgs(); });
    loadOne('ui', 'ui_ch_preview_' + ch, resolveEntrySrc('ui', 'ui_ch_preview_' + ch));
    var propsMap = (Config.AssetManifest && Config.AssetManifest.props) || {};
    Object.keys(propsMap).forEach(function (pk) {
      loadOne('props', pk, resolveEntrySrc('props', pk));
    });
    var enemyMap = (Config.AssetManifest && Config.AssetManifest.enemies) || {};
    Object.keys(enemyMap).forEach(function (ek) {
      loadOne('enemies', ek, resolveEntrySrc('enemies', ek));
    });
  }

  function getImage(group, id) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) return null;
    var fullKey = group + ':' + id;
    var img = _cache[fullKey];
    if (img && (img.complete === undefined || img.complete) && (img.naturalWidth === undefined || img.naturalWidth > 0)) {
      return img;
    }
    if (!img && !_loadingKeys[fullKey]) {
      var src = resolveEntrySrc(group, id);
      if (src) loadOne(group, id, src);
    }
    return null;
  }

  function getFoodImage(id, level, overrideSkinId) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) return null;
    var lv = level || 1;
    var skinId = overrideSkinId || (NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(id) : 'default');
    if (skinId && skinId !== 'default') {
      var skinImgCustom = getImage('skins', 'skin_' + id + '_' + skinId);
      if (skinImgCustom) return skinImgCustom;
    }
    if (id === 'food_01' && NS.Storage && NS.Storage.get().skins && NS.Storage.get().skins.golden_burger) {
      var skinImg = getImage('foodEvolutions', 'food_01_lv5');
      if (skinImg) return skinImg;
    }
    if (lv >= 5) {
      var img5 = getImage('foodEvolutions', id + '_lv5');
      if (img5) return img5;
    }
    if (lv === 4) {
      var img4 = getImage('foodEvolutions', id + '_lv4') || getImage('foodEvolutions', id + '_lv3');
      if (img4) return img4;
    }
    if (lv >= 3) {
      var img3 = getImage('foodEvolutions', id + '_lv3');
      if (img3) return img3;
    }
    if (lv === 2) {
      var img2 = getImage('foodEvolutions', id + '_lv2');
      if (img2) return img2;
    }
    return getImage('foods', id);
  }

  function getEnemyImage(id, overrideSkinId) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) return null;
    var skinId = overrideSkinId || (NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(id) : 'default');
    if (skinId && skinId !== 'default' && (id === 'rat' || id === 'elite_rat')) {
      var ratSkin = getImage('skins', 'skin_enemy_rat_' + skinId);
      if (ratSkin) return ratSkin;
    }
    return getImage('enemies', id);
  }

  function getLevelBg(levelId, fallbackBgKey) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) return null;
    if (typeof levelId === 'number' && levelId >= 1 && levelId <= 80) {
      var pad = levelId < 10 ? ('0' + levelId) : String(levelId);
      var lvKey = 'bg_lv' + pad;
      var ch = Math.max(1, Math.min(8, Math.ceil(levelId / 10)));
      if (levelId > 1 && getSubpackageState('bg_ch' + ch) === 'idle') {
        loadSubpackage('bg_ch' + ch, function () {
          loadOne('bg', lvKey, resolveEntrySrc('bg', lvKey));
        });
      }
      var avail = Config.AvailableExternalAssets;
      if (avail && avail['bg:' + lvKey]) {
        var lvImg = getImage('bg', lvKey);
        if (lvImg) return lvImg;
      }
    }
    if (fallbackBgKey) {
      var fbImg = getImage('bg', fallbackBgKey);
      if (fbImg) return fbImg;
    }
    return getImage('bg', 'bg_lv01');
  }

  function getLoadedKeys() {
    return Object.keys(_cache);
  }

  return {
    preloadAll: preloadAll,
    preloadChapter: preloadChapter,
    loadSubpackage: loadSubpackage,
    getSubpackageState: getSubpackageState,
    getBgSubpackageForChapter: getBgSubpackageForChapter,
    getPriority0Keys: getPriority0Keys,
    getImage: getImage,
    getLevelBg: getLevelBg,
    getFoodImage: getFoodImage,
    getEnemyImage: getEnemyImage,
    getLoadedKeys: getLoadedKeys
  };
});
