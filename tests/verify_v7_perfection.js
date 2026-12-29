'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');

var Config = require(path.join(ROOT, 'js/config.js'));
var Platform = require(path.join(ROOT, 'js/platform.js'));
var Storage = require(path.join(ROOT, 'js/storage.js'));
var Assets = require(path.join(ROOT, 'js/assets.js'));
var Audio = require(path.join(ROOT, 'js/audio.js'));
var Ad = require(path.join(ROOT, 'js/ad.js'));
var EngineMod = require(path.join(ROOT, 'js/engine.js'));
var RenderArt = require(path.join(ROOT, 'js/render_art.js'));
var RendererMod = require(path.join(ROOT, 'js/renderer.js'));
var Main = require(path.join(ROOT, 'js/main.js'));

var passed = 0;
var failed = 0;

function assert(cond, msg) {
  if (cond) { passed++; console.log('PASS:', msg); }
  else { failed++; console.error('FAIL:', msg); }
}

function createMockCtx() {
  var noop = function () {};
  var grad = { addColorStop: noop };
  return {
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, clearRect: noop, fillText: noop, strokeText: noop,
    setLineDash: noop, setTransform: noop, drawImage: noop, clip: noop,
    measureText: function (t) { return { width: String(t || '').length * 14 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
}

// 1. All 299 images & 65 MP3 tracks registered (0 idle)
(function () {
  var availKeys = Object.keys(Config.AvailableExternalAssets || {});
  assert(availKeys.length >= 299, 'AvailableExternalAssets registers >= 299 HD images (got ' + availKeys.length + ')');
  var v7Ui = [
    'ui:icon_music_jukebox', 'ui:ui_bgm_bar_frame', 'ui:ui_mascot_cushion', 'ui:ui_dps_level_tag', 'ui:icon_tip_bulb',
    'ui:ui_reward_slot_normal', 'ui:ui_reward_slot_gold', 'ui:icon_reward_coins_s', 'ui:icon_reward_coins_l',
    'ui:icon_reward_ticket', 'ui:icon_reward_ingredients', 'ui:icon_reward_shards', 'ui:icon_reward_skin_burger', 'ui:icon_reward_title_badge'
  ];
  var miss = v7Ui.filter(function (k) { return !Config.AvailableExternalAssets[k]; });
  assert(miss.length === 0, 'All 14 new V7.0 UI/Reward sprites registered (' + miss.join(',') + ')');

  var tracks = Audio.getTrackList();
  var bgms = tracks.filter(function (t) { return t.indexOf('bgm_') === 0; });
  assert(tracks.length >= 65 && bgms.length >= 12, 'Audio wires all ' + tracks.length + ' tracks including ' + bgms.length + ' independent BGMs');
})();

// 2. Home zero-overlap AABB layout & capsule avoidance
(function () {
  Storage.reset();
  var save = Storage.get();
  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  Platform.setSimulateCapsule(true);
  var insets = Platform.getSafeInsets();

  renderer.render(ctx, { screen: 'HOME', time: 2.0, save: save, selectedChapter: 1 });
  var hits = renderer.hitRegions.slice();

  function aabbOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  var overlaps = [];
  for (var i = 0; i < hits.length; i++) {
    for (var j = i + 1; j < hits.length; j++) {
      if (aabbOverlap(hits[i], hits[j])) {
        overlaps.push(hits[i].id + '<->' + hits[j].id);
      }
    }
  }
  var capHits = hits.filter(function (r) {
    return r.x + r.w > insets.capsuleLeft && r.x < 750 && r.y < insets.capsuleBottom && r.y + r.h > 0;
  });
  var hasCatHit = hits.some(function (h) { return h.id === 'btn_home_cat'; });
  var hasChefHit = hits.some(function (h) { return h.id === 'btn_home_chef'; });
  var hasJukeboxHit = hits.some(function (h) { return h.id === 'btn_jukebox'; });
  Platform.setSimulateCapsule(false);
  assert(overlaps.length === 0 && capHits.length === 0 && !hasCatHit && hasChefHit && hasJukeboxHit,
    'Home hit regions have 0 AABB overlaps (' + overlaps.join(',') + '), 0 capsule overlap, and no home cat');
})();

// 3. 12 BGMs chapter auto-switch + Jukebox manual override + 8-chapter distinct home bgKeys
(function () {
  Storage.reset();
  var bgKeys = {};
  var bgmTracks = {};
  for (var ch = 1; ch <= 8; ch++) {
    bgKeys[Config.CHAPTERS[ch - 1].bgKey] = true;
    Audio.setBgmMode('home', ch);
    bgmTracks[Audio.getTargetBgmTrack()] = true;
  }
  assert(Object.keys(bgKeys).length === 8 && Object.keys(bgmTracks).length === 8,
    'All 8 chapters map to 8 distinct home background keys and 8 distinct chapter BGM tracks');

  Audio.setUserBgmTrack('bgm_endless');
  assert(Audio.getTargetBgmTrack() === 'bgm_endless', 'Jukebox fixed track overrides chapter BGM');
  Audio.setUserBgmTrack('auto');
  Audio.setBgmMode('boss', 1);
  assert(Audio.getTargetBgmTrack() === 'bgm_boss', 'Jukebox auto mode restores boss BGM');
})();

// 4. 7-day signin icon metadata + Jukebox & RewardSlot render cleanly
(function () {
  var allHaveIcons = Config.SIGNIN_REWARDS.length === 7 && Config.SIGNIN_REWARDS.every(function (r) {
    return Boolean(r.iconKey && r.shortVal);
  });
  assert(allHaveIcons, 'All 7 signin days have dedicated reward iconKey and shortVal');

  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  var save = Storage.get();
  var renderOk = true;
  try {
    renderer.render(ctx, { screen: 'HOME', time: 1.5, save: save, jukeboxOpen: true });
    renderer.render(ctx, { screen: 'HOME', time: 1.5, save: save, signinOpen: true });
    renderer.render(ctx, { screen: 'HOME', time: 1.5, save: save, achieveOpen: true });
    renderer.render(ctx, { screen: 'HOME', time: 1.5, save: save, offlineOpen: true, offlineCoins: 240 });
    renderer.render(ctx, { screen: 'SHOP', time: 1.5, save: save });
    renderer.render(ctx, { screen: 'DAILY', time: 1.5, save: save });
  } catch (err) {
    renderOk = false;
    console.error('V7 UI render error:', err);
  }
  assert(renderOk, 'Jukebox modal and all 6 RewardSlot screens render with 0 errors');
})();

// 5. Chef shuffle-bag tips (10 consecutive clicks -> 0 adjacent repeats)
(function () {
  var app = new Main.NightSnackApp();
  var chefSeq = [];
  var adjRepeat = false;
  for (var i = 0; i < 10; i++) {
    app._handleButton('btn_home_chef');
    chefSeq.push(app.chefSpeech && app.chefSpeech.text);
    if (i > 0 && chefSeq[i] === chefSeq[i - 1]) {
      adjRepeat = true;
    }
  }
  assert(!adjRepeat && Config.CHEF_TIPS.length >= 16 && Config.CAT_TIPS.length >= 14,
    'Chef (16 tips) shuffle-bag prevents consecutive repeats across 10 taps and Cat tips remain for defeat screen');
})();

// 6. Level-by-level DPS history persistence & 3-tab modal render
(function () {
  Storage.reset();
  Storage.recordBattleStats({
    levelId: 2,
    mode: 'campaign',
    win: true,
    mvpFoodId: 'food_02',
    damageByFood: { food_02: 9200, food_01: 4500 },
    killsByFood: { food_02: 18, food_01: 7 },
    highestLvByFood: { food_02: 3, food_01: 2 },
    dpsBreakdown: [
      { foodId: 'food_02', name: '薯条射手', shortName: '薯条', dmg: 9200, ratio: 1 },
      { foodId: 'food_01', name: '汉堡队长', shortName: '汉堡', dmg: 4500, ratio: 0.49 }
    ]
  });
  var hist = Storage.getLevelDpsHistory();
  assert(hist.length === 1 && hist[0].levelId === 2 && hist[0].totalDmg === 13700 && hist[0].mvpName === '薯条射手',
    'Storage.recordBattleStats persists levelId, totalDmg, and mvpName into levelDpsHistory');

  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  var okDps = true;
  try {
    ['levels', 'total', 'last'].forEach(function (tab) {
      renderer.render(ctx, { screen: 'HOME', time: 1.5, save: Storage.get(), dpsBoardOpen: true, dpsBoardTab: tab });
    });
  } catch (e) { okDps = false; }
  assert(okDps, '3-tab DPS Board modal (levels/total/last) renders cleanly');
})();

// 7. Main package <= 2.35MB (2406.4 KB) & ENABLE_IAP === false
(function () {
  assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');
  function calcFirstPkgBytes(dir) {
    var sum = 0;
    function walk(d) {
      fs.readdirSync(d).forEach(function (entry) {
        var full = path.join(d, entry);
        if (path.relative(dir, full).replace(/\\/g, '/').indexOf('subpackages/') === 0) return;
        if (fs.statSync(full).isDirectory()) walk(full);
        else sum += fs.statSync(full).size;
      });
    }
    walk(dir);
    return sum;
  }
  var wxBytes = calcFirstPkgBytes(path.join(ROOT, 'dist/wechat'));
  var ttBytes = calcFirstPkgBytes(path.join(ROOT, 'dist/douyin'));
  assert(wxBytes <= 2.35 * 1024 * 1024 && ttBytes <= 2.35 * 1024 * 1024,
    'WeChat (' + (wxBytes / 1024).toFixed(1) + ' KB) & Douyin (' + (ttBytes / 1024).toFixed(1) + ' KB) first packages <= 2.35 MB');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
