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
var AdIds = require(path.join(ROOT, 'js/ad_ids.js'));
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

function createMockCtx(trace) {
  var noop = function () {};
  var grad = { addColorStop: noop };
  var ctxObj = {
    fillStyle: '',
    strokeStyle: '',
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, clearRect: noop,
    fillText: function (txt) { if (trace) trace.texts.push(String(txt)); },
    strokeText: function (txt) { if (trace) trace.texts.push(String(txt)); },
    setLineDash: noop, setTransform: noop, drawImage: function (img, x, y, w, h) {
      if (trace) trace.draws.push({ img: img && img._key, x: x, y: y, w: w, h: h });
    },
    clip: noop,
    measureText: function (t) {
      var s = String(t || '');
      var w = 0;
      for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 127 ? 16 : 9;
      return { width: w };
    },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
  return ctxObj;
}

// 1. 374 disk images & 91 MP3 tracks 100% registered (0 idle), APP_VERSION === v1.3.0
(function () {
  var manifest = Config.AssetManifest || {};
  var avail = Config.AvailableExternalAssets || {};
  var diskImg = 0;
  var idle = [];
  ['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx', 'skins'].forEach(function (g) {
    var dir = path.join(ROOT, 'assets', g);
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir).forEach(function (f) {
      if (!/\.(png|jpg|jpeg|webp)$/i.test(f)) return;
      diskImg++;
      var base = f.replace(/\.(png|jpg|jpeg|webp)$/i, '');
      var fullKey = (g === 'foods' && manifest.foodEvolutions && manifest.foodEvolutions[base]) ? ('foodEvolutions:' + base) : (g + ':' + base);
      if (!avail[fullKey]) idle.push(g + '/' + f);
    });
  });
  var diskMp3 = fs.readdirSync(path.join(ROOT, 'assets/audio')).filter(function (f) { return /\.mp3$/i.test(f); });
  var tracks = Audio.getTrackList ? Audio.getTrackList() : [];
  assert(diskImg >= 374 && idle.length === 0, 'All ' + diskImg + ' disk images registered (0 idle: ' + idle.join(',') + ')');
  assert(diskMp3.length >= 91 && tracks.length >= 91, 'All ' + diskMp3.length + ' MP3 tracks wired (' + tracks.length + ')');
  assert(/^v1\.([3-9]|[1-9]\d)\./.test(Config.APP_VERSION), 'Config.APP_VERSION upgraded to v1.3.0+ (' + Config.APP_VERSION + ')');
  assert(AdIds.wechat.AD_11 && AdIds.douyin.AD_11 && Config.MonetizationConfig.AD_LIMITS.AD_11 === 5,
    'AD_11 wired across AdIds & Config (limit=5)');
})();

// 2. P0 fix: btn_wardrobe_ad never crashes & Ad.watch alias works
(function () {
  Storage.reset();
  Ad.resetSession();
  var app = new Main.NightSnackApp();
  app.wardrobe = { open: true, kind: 'food', id: 'food_01', skinId: 'neon', previewAnim: 0, yaw: 0, zoom: 1, previewLv: 1 };
  var threw = false;
  try {
    app._handleButton('btn_wardrobe_ad');
    Ad.updateMockAd(3.5);
  } catch (e) {
    threw = true;
  }
  var prog = Storage.getSkinAdProgress('food', 'food_01', 'neon');
  assert(!threw && prog === 1, 'btn_wardrobe_ad uses Ad.showRewardedAd without throwing and advances progress (' + prog + ')');

  var watchCalled = false;
  Ad.watch('AD_10', function (res) { if (res && res.ok) watchCalled = true; });
  Ad.updateMockAd(3.5);
  assert(watchCalled === true && typeof Ad.watch === 'function', 'Ad.watch compatibility alias resolves cleanly');
})();

// 3. Gacha closed-loop: free, AD_11, coin_1 (150), coin_5 (680), 5-pull hard pity, duplicate -> 10 shards
(function () {
  Storage.reset();
  Ad.resetSession();
  var st0 = Storage.getGachaState();
  assert(st0.freeRemaining === 1 && st0.adRemaining === 5 && st0.untilPity === 5, 'Initial gacha state ready');

  var rFree = Storage.rollGacha('free', function () { return 0.9; }); // non-skin on pull 1
  var rDupFree = Storage.rollGacha('free', function () { return 0.9; });
  assert(rFree.ok && !rDupFree.ok && rDupFree.reason === 'FREE_USED', 'Daily free gacha allowed once per day');

  // Pulls 2..5 via coin_5? Wait: test hard pity at pull #5 cleanly with coin_1
  Storage.get().totalCoins = 2000;
  var p2 = Storage.rollGacha('coin_1', function () { return 0.7; });
  var p3 = Storage.rollGacha('coin_1', function () { return 0.7; });
  var p4 = Storage.rollGacha('coin_1', function () { return 0.7; });
  var p5 = Storage.rollGacha('coin_1', function () { return 0.95; }); // 5th pull MUST hit pity skin!
  assert(p2.ok && p3.ok && p4.ok && p5.ok && p5.hasJackpot && p5.items[0].type === 'skin' && p5.pityCounter === 0,
    'Gacha 5th pull hard pity guarantees unowned skin & resets pityCounter');

  // coin_5 costs 680 and grants 5 items
  var coinsBefore = Storage.get().totalCoins;
  var r5 = Storage.rollGacha('coin_5', function () { return 0.5; });
  assert(r5.ok && r5.items.length === 5 && Storage.get().totalCoins === coinsBefore - 680,
    'Gacha coin_5 deducts 680 coins and returns 5 items');

  // Duplicate convert to +10 shards when all skins owned
  var cfgFoods = Object.keys(Config.FOODS);
  var cfgEnemies = Storage.getEnemyRosterKeys();
  cfgFoods.forEach(function (fid) {
    Config.FOOD_SKIN_THEMES.forEach(function (t) {
      if (t.id !== 'default') Storage.get().foodSkins.unlocked[fid + ':' + t.id] = true;
    });
  });
  cfgEnemies.forEach(function (eid) {
    Config.ENEMY_SKIN_THEMES.forEach(function (t) {
      if (t.id !== 'default') Storage.get().enemySkins.unlocked[eid + ':' + t.id] = true;
    });
  });
  var shBefore = Storage.get().skinShards;
  var rAllFull = Storage.rollGacha('coin_1', function () { return 0.05; });
  assert(rAllFull.ok && rAllFull.items[0].duplicateConvert === true && Storage.get().skinShards === shBefore + 10,
    'Gacha converts duplicate full-pool skin into +10 shards');
})();

// 4. Home btn_gacha 0 AABB overlap + Gacha modal strictly inside SCROLL_INNER
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  Platform.setSimulateCapsule(true);
  var insets = Platform.getSafeInsets();
  renderer.render(createMockCtx(), { screen: 'HOME', save: save, selectedChapter: 1, time: 1.5 });
  var hits = renderer.hitRegions.slice();
  Platform.setSimulateCapsule(false);

  function aabbOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  var overlaps = [];
  for (var i = 0; i < hits.length; i++) {
    for (var j = i + 1; j < hits.length; j++) {
      if (aabbOverlap(hits[i], hits[j])) overlaps.push(hits[i].id + '<->' + hits[j].id);
    }
  }
  var gachaHit = hits.find(function (h) { return h.id === 'btn_gacha'; });
  var capHits = hits.filter(function (r) {
    return r.x + r.w > insets.capsuleLeft && r.x < 750 && r.y < insets.capsuleBottom && r.y + r.h > 0;
  });
  assert(gachaHit && overlaps.length === 0 && capHits.length === 0,
    'Home btn_gacha renders with 0 AABB overlaps & 0 capsule overlap');

  renderer.render(createMockCtx(), { screen: 'HOME', gachaOpen: true, gachaAnim: { phase: 'idle', timer: 0, results: [] }, save: save, time: 1 });
  var allHits = renderer.hitRegions;
  var bdIdx = -1;
  for (var k = allHits.length - 1; k >= 0; k--) if (allHits[k].id === 'modal_backdrop') { bdIdx = k; break; }
  var mHits = bdIdx >= 0 ? allHits.slice(bdIdx + 1) : [];
  var outX = mHits.filter(function (h) { return h.x < 150 || h.x + h.w > 600; });
  assert(mHits.length >= 5 && outX.length === 0, 'GACHA modal hits strictly inside SCROLL_INNER [150, 600]');
})();

// 5. Roguelike 2.5D element frames, refresh moved to bottom, 眩晕 atomic wrap, distinct icons
(function () {
  var origGetImg = Assets.getImage;
  Assets.getImage = function (g, k) {
    return { _key: g + ':' + k, width: 224, height: 440, complete: true, naturalWidth: 224 };
  };
  var trace = { texts: [], draws: [] };
  var ctx = createMockCtx(trace);
  var eng = new EngineMod.BattleEngine(3);
  eng.phase = 'ROGUELIKE';
  eng.roguelikeChoices = [
    Config.ROGUELIKE_POOL.find(function (c) { return c.category === 'spicy'; }),
    Config.ROGUELIKE_POOL.find(function (c) { return c.category === 'freeze'; }),
    Config.ROGUELIKE_POOL.find(function (c) { return c.category === 'crit'; })
  ];
  var renderer = new RendererMod.Renderer();
  renderer.render(ctx, { screen: 'BATTLE', engine: eng, save: Storage.get(), time: 1, speed: 1 });
  Assets.getImage = origGetImg;

  var elemUsed = ['ui:ui_card_elem_spicy', 'ui:ui_card_elem_freeze', 'ui:ui_card_elem_crit'].every(function (k) {
    return trace.draws.some(function (d) { return d.img === k; });
  });
  var refHit = renderer.hitRegions.find(function (h) { return h.id === 'btn_rg_refresh'; });
  assert(elemUsed && refHit && refHit.y >= 780,
    'Roguelike uses 2.5D element frames & moves btn_rg_refresh to bottom (y=' + (refHit ? refHit.y : 'none') + ')');

  var stunLines = RenderArt.wrapTextLines(ctx, '小笼包血量移速 +50%，阵亡强力击退并眩晕', 150);
  var splitStun = stunLines.some(function (ln) { return /眩$/.test(ln); });
  assert(!splitStun && stunLines.join('\n').indexOf('眩晕') !== -1, 'wrapTextLines keeps 眩晕 atomic across lines');

  var boom = Config.ROGUELIKE_POOL.find(function (c) { return c.id === 'rg_swarm_boom'; });
  var aspd = Config.ROGUELIKE_POOL.find(function (c) { return c.id === 'rg_gen_aspd'; });
  var atk = Config.ROGUELIKE_POOL.find(function (c) { return c.id === 'rg_gen_atk'; });
  assert(boom.iconKey !== aspd.iconKey && aspd.iconKey !== atk.iconKey,
    'Roguelike general/swarm cards use differentiated iconKeys');
})();

// 6. P1/P2 fixes: 3D turntable <= 380px, Jukebox warm capsule, Settings 386px, preview.html 390x844
(function () {
  var origGetImg = Assets.getImage;
  Assets.getImage = function (g, k) {
    return { _key: g + ':' + k, width: 320, height: 120, complete: true, naturalWidth: 320 };
  };
  var tr3d = { texts: [], draws: [] };
  RenderArt.drawModelViewerStage(createMockCtx(tr3d), { kind: 'food', id: 'food_01', skinId: 'dragon', yaw: 0, zoom: 1, previewLv: 1 }, 375, 342, 438, 308, 1, 'high');
  Assets.getImage = origGetImg;
  var ttDraw = tr3d.draws.find(function (d) { return d.img === 'ui:ui_3d_turntable'; });
  assert(ttDraw && ttDraw.w <= 380, '3D turntable pedestal width <= 380px (' + (ttDraw ? ttDraw.w : 'none') + ')');

  var renderer = new RendererMod.Renderer();
  renderer.render(createMockCtx(), { screen: 'HOME', settingsOpen: true, save: Storage.get(), time: 1 });
  var setBtn = renderer.hitRegions.find(function (h) { return h.id === 'btn_set_music'; });
  assert(setBtn && setBtn.w === 386, 'Settings switch buttons narrowed to 386px inside scroll');

  var previewHtml = fs.readFileSync(path.join(ROOT, 'preview.html'), 'utf8');
  assert(previewHtml.indexOf('.debug-bar { display: none !important;') !== -1 && previewHtml.indexOf('background: #2A1409;') !== -1,
    'preview.html hides debug-bar with dark #2A1409 backdrop on 390x844 mobile viewports');
})();

// 7. Compliance & dual first packages <= 2.35 MB
(function () {
  assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');
  function firstPkgBytes(dir) {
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
  var wxKB = firstPkgBytes(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttKB = firstPkgBytes(path.join(ROOT, 'dist/douyin')) / 1024;
  assert(wxKB <= 2356 && ttKB <= 2356,
    'WeChat (' + wxKB.toFixed(1) + ' KB) & Douyin (' + ttKB.toFixed(1) + ' KB) first packages <= 2356 KB (2.30 MB)');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
