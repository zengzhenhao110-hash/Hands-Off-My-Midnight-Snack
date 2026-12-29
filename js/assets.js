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
  var _loading = false;

  function createImg() {
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && api.createImage) return api.createImage();
    if (typeof root.Image !== 'undefined') return new root.Image();
    return null;
  }

  function preloadAll(onDone) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) {
      if (onDone) onDone();
      return;
    }
    if (_loading) return;
    _loading = true;

    var entries = [];
    var manifest = Config.AssetManifest || {};
    var avail = Config.AvailableExternalAssets;
    var hasAvailMap = Boolean(avail && typeof avail === 'object');
    var inlineData = root.__INLINE_ASSET_DATA__ || null;
    ['bg', 'foods', 'foodEvolutions', 'enemies', 'ui', 'props', 'snacks', 'vfx'].forEach(function (group) {
      var map = manifest[group] || {};
      Object.keys(map).forEach(function (key) {
        var fullKey = group + ':' + key;
        if (inlineData && inlineData[fullKey]) {
          entries.push({ key: fullKey, src: inlineData[fullKey] });
          return;
        }
        if (hasAvailMap && !avail[fullKey]) return;
        entries.push({ key: fullKey, src: (hasAvailMap && typeof avail[fullKey] === 'string') ? avail[fullKey] : map[key] });
      });
    });

    if (entries.length === 0) {
      if (onDone) onDone();
      return;
    }

    var pending = entries.length;
    function finishOne() {
      pending--;
      if (pending <= 0 && onDone) onDone();
    }

    entries.forEach(function (item) {
      var img = createImg();
      if (!img) {
        finishOne();
        return;
      }
      img.onload = function () {
        _cache[item.key] = img;
        finishOne();
      };
      img.onerror = function () {
        finishOne();
      };
      img.src = item.src;
    });
  }

  function getImage(group, id) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) return null;
    var img = _cache[group + ':' + id];
    if (img && (img.complete === undefined || img.complete) && (img.naturalWidth === undefined || img.naturalWidth > 0)) {
      return img;
    }
    return null;
  }

  function getFoodImage(id, level) {
    if (!Config.MonetizationConfig.ENABLE_EXTERNAL_ASSETS) return null;
    var lv = level || 1;
    if (id === 'food_01' && NS.Storage && NS.Storage.get().skins && NS.Storage.get().skins.golden_burger) {
      var skinImg = getImage('foodEvolutions', 'food_01_lv5');
      if (skinImg) return skinImg;
    }
    if (lv >= 5) {
      var img5 = getImage('foodEvolutions', id + '_lv5');
      if (img5) return img5;
    }
    if (lv >= 3) {
      var img3 = getImage('foodEvolutions', id + '_lv3');
      if (img3) return img3;
    }
    return getImage('foods', id);
  }

  function getLoadedKeys() {
    return Object.keys(_cache);
  }

  return {
    preloadAll: preloadAll,
    getImage: getImage,
    getFoodImage: getFoodImage,
    getLoadedKeys: getLoadedKeys
  };
});
