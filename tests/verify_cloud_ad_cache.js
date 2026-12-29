'use strict';

var path = require('path');

var ROOT = path.resolve(__dirname, '..');

var Config = require(path.join(ROOT, 'js/config.js'));
var Platform = require(path.join(ROOT, 'js/platform.js'));
var Storage = require(path.join(ROOT, 'js/storage.js'));
var CloudSync = require(path.join(ROOT, 'js/cloud_sync.js'));
var Audio = require(path.join(ROOT, 'js/audio.js'));
var AdIds = require(path.join(ROOT, 'js/ad_ids.js'));
var Ad = require(path.join(ROOT, 'js/ad.js'));

var passed = 0;
var failed = 0;

function assert(cond, msg) {
  if (cond) { passed++; console.log('PASS:', msg); }
  else { failed++; console.error('FAIL:', msg); }
}

// 1. Dual-slot backup recovery test
(function () {
  var fakeStore = {};
  globalThis.localStorage = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(fakeStore, k) ? fakeStore[k] : null; },
    setItem: function (k, v) { fakeStore[k] = String(v); }
  };
  Storage.reset();
  var d = Storage.get();
  d.unlockedLevel = 18;
  d.totalCoins = 777;
  Storage.save({ skipCloudSync: true });

  assert(Boolean(fakeStore[Storage.STORAGE_KEY]) && Boolean(fakeStore[Storage.BACKUP_KEY]), 'Storage writes both primary and _bak backup keys');

  // Corrupt primary key
  fakeStore[Storage.STORAGE_KEY] = '{CORRUPTED_JSON_DATA';
  var recovered = Storage.load();
  assert(recovered.unlockedLevel === 18 && recovered.totalCoins === 777, 'Storage.load recovers cleanly from _bak when primary save is corrupted');
  assert(recovered.schemaVersion === Storage.SCHEMA_VERSION && Boolean(recovered.saveId), 'Storage maintains schemaVersion and saveId');
  delete globalThis.localStorage;
})();

// 2. Smart mergeRemoteSave conflict resolution
(function () {
  Storage.reset();
  var local = Storage.get();
  local.unlockedLevel = 12;
  local.levelStars = { 1: 3, 2: 2 };
  local.totalCoins = 300;
  local.updatedAt = 2000;
  local.unlockedFoods = ['food_01', 'food_02'];
  local.decor = { fridge_magnet: 1, lamp: 0 };

  // Older remote save with higher level 15 & star 3 on Lv2, but lower coins (100)
  var res1 = Storage.mergeRemoteSave({
    unlockedLevel: 15,
    levelStars: { 2: 3, 3: 2 },
    totalCoins: 100,
    updatedAt: 1000,
    unlockedFoods: ['food_02', 'food_05'],
    decor: { fridge_magnet: 0, lamp: 1 },
    skins: { golden_burger: true }
  });
  var merged = Storage.get();
  assert(res1.merged && res1.changed, 'mergeRemoteSave reports merged & changed');
  assert(merged.unlockedLevel === 15, 'mergeRemoteSave takes max unlockedLevel (15)');
  assert(merged.levelStars[1] === 3 && merged.levelStars[2] === 3 && merged.levelStars[3] === 2, 'mergeRemoteSave takes per-level max stars');
  assert(merged.unlockedFoods.indexOf('food_05') !== -1 && merged.unlockedFoods.indexOf('food_01') !== -1, 'mergeRemoteSave unions unlockedFoods');
  assert(merged.decor.fridge_magnet === 1 && merged.decor.lamp === 1, 'mergeRemoteSave merges decor progress');
  assert(merged.skins.golden_burger === true, 'mergeRemoteSave unions skins');
  assert(merged.totalCoins === 300, 'Older remote save NEVER overwrites newer local coins');

  // Newer remote save updates currency
  Storage.mergeRemoteSave({
    unlockedLevel: 10,
    totalCoins: 999,
    updatedAt: Date.now() + 5000
  });
  assert(Storage.get().totalCoins === 999 && Storage.get().unlockedLevel === 15, 'Newer remote save updates coins while keeping max unlockedLevel');
})();

// 3. CloudSync LOCAL_ONLY, WX_CLOUD, and HTTP_API modes
(function () {
  Storage.reset();
  Config.CloudConfig.MODE = 'LOCAL_ONLY';
  var localInit = null;
  CloudSync.init(function (r) { localInit = r; });
  assert(localInit && localInit.ok && localInit.mode === 'LOCAL_ONLY' && CloudSync.getStatus().state === 'local', 'CloudSync runs cleanly in LOCAL_ONLY mode');

  // Mock WX_CLOUD
  var wxUpdates = 0;
  var wxAdds = 0;
  globalThis.wx = {
    cloud: {
      init: function () {},
      database: function () {
        return {
          collection: function () {
            return {
              limit: function () {
                return {
                  get: function () {
                    return Promise.resolve({
                      data: [{ _id: 'doc_1', data: { unlockedLevel: 22, updatedAt: Date.now() + 10000, totalCoins: 555 } }]
                    });
                  }
                };
              },
              doc: function () {
                return {
                  update: function () { wxUpdates++; return Promise.resolve({}); }
                };
              },
              add: function () { wxAdds++; return Promise.resolve({ _id: 'doc_new' }); }
            };
          }
        };
      }
    }
  };

  Config.CloudConfig.MODE = 'WX_CLOUD';
  Config.CloudConfig.WX_CLOUD_ENV = 'test-env-id';
  CloudSync.init(function () {
    assert(Storage.get().unlockedLevel === 22 && Storage.get().totalCoins === 555, 'CloudSync WX_CLOUD pulls & merges remote doc');
    CloudSync.flushNow('test_sync', function (res) {
      assert(res.ok && wxUpdates === 1 && wxAdds === 0, 'CloudSync WX_CLOUD updates existing doc on flushNow');

      // Mock HTTP_API sequentially after WX_CLOUD completes
      Config.CloudConfig.MODE = 'HTTP_API';
      Config.CloudConfig.API_BASE_URL = 'https://api.example.com';
      var httpCalls = [];
      globalThis.fetch = function (url, opts) {
        httpCalls.push({ url: url, method: (opts && opts.method) || 'GET' });
        if ((opts && opts.method) === 'POST') {
          return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve({ ok: true }); } });
        }
        return Promise.resolve({
          ok: true, status: 200,
          json: function () { return Promise.resolve({ data: { unlockedLevel: 28 } }); }
        });
      };
      CloudSync.init(function () {
        assert(Storage.get().unlockedLevel === 28, 'CloudSync HTTP_API pulls & merges remote JSON');
        CloudSync.flushNow('test_http', function (resHttp) {
          assert(resHttp.ok && httpCalls.some(function (c) { return c.method === 'POST' && c.url.indexOf('/saves/sync') !== -1; }), 'CloudSync HTTP_API syncs via POST /saves/sync');
          Config.CloudConfig.MODE = 'LOCAL_ONLY';
          Config.CloudConfig.WX_CLOUD_ENV = '';
          Config.CloudConfig.API_BASE_URL = '';
          delete globalThis.wx;
          delete globalThis.fetch;
        });
      });
    });
  });
})();

// 4. Rewarded Ad Hardening: Singleton reuse, preloadAds, BGM pause/resume, and daily fallback cap
setTimeout(function () {
  Storage.reset();
  Ad.resetSession();

  var createdUnits = [];
  var loadCount = 0;
  var errorBound = 0;
  var closeHandlers = [];
  var shouldFailShow = false;
  var pauseCount = 0;
  var resumeCount = 0;

  var origPause = Audio.pauseForBackground;
  var origResume = Audio.resumeFromBackground;
  Audio.pauseForBackground = function () { pauseCount++; };
  Audio.resumeFromBackground = function () { resumeCount++; };

  var origGetMini = Platform.getMiniGameApi;
  Platform.getMiniGameApi = function () {
    return {
      createRewardedVideoAd: function (opts) {
        createdUnits.push(opts.adUnitId);
        return {
          onError: function () { errorBound++; },
          onClose: function (fn) { closeHandlers.push(fn); },
          offClose: function (fn) {
            var idx = closeHandlers.indexOf(fn);
            if (idx !== -1) closeHandlers.splice(idx, 1);
          },
          load: function () {
            loadCount++;
            return shouldFailShow ? Promise.reject(new Error('NET_ERR')) : Promise.resolve();
          },
          show: function () {
            return shouldFailShow ? Promise.reject(new Error('SHOW_ERR')) : Promise.resolve();
          }
        };
      }
    };
  };

  Ad.preloadAds(['AD_01', 'AD_01', 'AD_02']);
  assert(createdUnits.length === 2 && errorBound === 2 && loadCount === 3, 'Ad.preloadAds reuses singleton videoAd per unitId and binds onError once');

  // Show AD_01 & complete -> pauses and resumes BGM
  var rewarded = false;
  Ad.showRewardedAd('AD_01', { onReward: function () { rewarded = true; } });
  assert(pauseCount === 1 && closeHandlers.length === 1, 'showRewardedAd pauses game audio before video playback');
  closeHandlers[0]({ isEnded: true });
  assert(rewarded && resumeCount === 1, 'Ad completion grants reward and resumes game audio');

  // Test daily fallback cap (MAX_DAILY_FALLBACK = 2)
  shouldFailShow = true;
  var fbRewards = 0;
  var fbCancels = 0;
  Ad.showRewardedAd('AD_02', { onReward: function () { fbRewards++; }, onCancel: function () { fbCancels++; } });
  setTimeout(function () {
    Ad.showRewardedAd('AD_03', { onReward: function () { fbRewards++; }, onCancel: function () { fbCancels++; } });
    setTimeout(function () {
      Ad.showRewardedAd('AD_04', { onReward: function () { fbRewards++; }, onCancel: function () { fbCancels++; } });
      setTimeout(function () {
        assert(fbRewards === 2 && fbCancels === 1 && Ad.getDailyFallbackCount() === 2, 'Daily ad fallback cap limits free fallbacks to <= 2/day and cancels 3rd failure');

        Audio.pauseForBackground = origPause;
        Audio.resumeFromBackground = origResume;
        Platform.getMiniGameApi = origGetMini;

        console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
        process.exit(failed > 0 ? 1 : 0);
      }, 30);
    }, 30);
  }, 30);
}, 40);
