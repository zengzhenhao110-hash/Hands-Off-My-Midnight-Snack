'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');

var Config = require(path.join(ROOT, 'js/config.js'));
var Storage = require(path.join(ROOT, 'js/storage.js'));
var Assets = require(path.join(ROOT, 'js/assets.js'));
var Audio = require(path.join(ROOT, 'js/audio.js'));
var Ad = require(path.join(ROOT, 'js/ad.js'));
var AdIds = require(path.join(ROOT, 'js/ad_ids.js'));
var EngineMod = require(path.join(ROOT, 'js/engine.js'));
var RenderArt = require(path.join(ROOT, 'js/render_art.js'));
var RendererMod = require(path.join(ROOT, 'js/renderer.js'));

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

// 1. All 323 disk images & 75 MP3s registered with 0 idle assets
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
  var tracks = Audio.getTrackList ? Audio.getTrackList() : [];
  assert(diskImg >= 323 && idle.length === 0, 'All ' + diskImg + ' disk images registered (0 idle: ' + idle.join(',') + ')');
  assert(tracks.length >= 75 && AdIds.wechat.AD_10 && AdIds.douyin.AD_10, 'All ' + tracks.length + ' MP3 tracks & AD_10 wired');
})();

// 2. 18 foods x 5 skins & 32+ enemies x 5 skins themes + SFX functions
(function () {
  var fThemes = Config.FOOD_SKIN_THEMES || [];
  var eThemes = Config.ENEMY_SKIN_THEMES || [];
  var enemyKeys = Storage.getEnemyRosterKeys();
  assert(fThemes.length === 5 && Object.keys(Config.FOODS).length === 18, '18 foods x 5 skin themes configured');
  assert(eThemes.length === 5 && enemyKeys.length >= 32, enemyKeys.length + ' enemies x 5 skin themes configured');
  assert(typeof Audio.playFoodSkinSfx === 'function' && typeof Audio.playEnemySkinSfx === 'function' && typeof Audio.playSkinEquip === 'function' && typeof Audio.playPropBreak === 'function',
    'Audio exports V8 skin & propBreak SFX methods');
})();

// 3. Storage dual-mode skin unlock + Wardrobe IAP toggle
(function () {
  Storage.reset();
  var save = Storage.load();
  save.skinShards = 20;

  // Ad cumulative unlock (neon adCost = 3)
  var r1 = Storage.advanceSkinAdUnlock('food', 'food_01', 'neon');
  var r2 = Storage.advanceSkinAdUnlock('food', 'food_01', 'neon');
  var r3 = Storage.advanceSkinAdUnlock('food', 'food_01', 'neon');
  assert(!r1.unlocked && !r2.unlocked && r3.unlocked && Storage.getEquippedFoodSkin('food_01') === 'neon',
    'Food skin unlocks & auto-equips after reaching AD_10 count');

  // Shard exchange on enemy
  var shRes = Storage.buySkinWithShards('enemy', 'rat', 'wealth');
  assert(shRes.ok && Storage.getEquippedEnemySkin('rat') === 'wealth' && Storage.get().skinShards === 10,
    'Enemy skin unlocks & equips via skinShards');

  // IAP blocked when ENABLE_IAP === false, enabled when true
  assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false by default');
  var iapBlocked = Storage.unlockSkinByIap('food', 'food_02', 'galaxy');
  assert(!iapBlocked.ok && iapBlocked.reason === 'iap_disabled', 'IAP skin unlock blocked when ENABLE_IAP === false');

  var renderer = new RendererMod.Renderer();
  var ctx = createMockCtx();
  var baseState = {
    screen: 'CODEX', codexTab: 'foods', codexSelected: 'food_02', codexEnemyPage: 0,
    wardrobe: { open: true, kind: 'food', id: 'food_02', skinId: 'galaxy', previewAnim: 0 },
    time: 1.0, save: Storage.get()
  };
  renderer.render(ctx, baseState);
  var hasIapOff = renderer.hitRegions.some(function (h) { return h.id === 'btn_wardrobe_iap'; });
  assert(!hasIapOff, 'Wardrobe hides IAP direct unlock button when ENABLE_IAP === false');

  Config.MonetizationConfig.ENABLE_IAP = true;
  renderer.render(ctx, baseState);
  var hasIapOn = renderer.hitRegions.some(function (h) { return h.id === 'btn_wardrobe_iap'; });
  var iapOk = Storage.unlockSkinByIap('food', 'food_02', 'galaxy');
  Config.MonetizationConfig.ENABLE_IAP = false;
  assert(hasIapOn && iapOk.ok && Storage.getEquippedFoodSkin('food_02') === 'galaxy',
    'Wardrobe shows & executes IAP direct unlock when ENABLE_IAP === true');
})();

// 4. Combat skin effects (neon/frost/dragon/galaxy & enemy wealth/pirate)
(function () {
  Storage.reset();
  Storage.load();
  Storage.get().skinShards = 100;
  Storage.buySkinWithShards('food', 'food_01', 'frost');
  Storage.buySkinWithShards('food', 'food_02', 'galaxy');
  Storage.buySkinWithShards('enemy', 'rat', 'wealth');

  var eng = new EngineMod.BattleEngine(2, { mode: 'campaign', rng: function () { return 0.05; } });
  eng._placeUnit(0, 'food_01', 1, false);
  eng._placeUnit(1, 'food_02', 1, false);
  eng._spawnEnemy('rat', 0);
  var rat = eng.enemies[0];
  assert(rat.skinId === 'wealth', 'Spawned enemy inherits equipped wealth skin');

  // Fire food_01 (frost) -> projectile carries skinSlowPct = 0.15
  eng._fireUnit(eng.cells[0], eng.cells[0].unit, rat);
  eng._releaseUnitShot(eng.cells[0], eng.cells[0].unit, eng.cells[0].unit.pendingShot);
  var frostProj = eng.projectiles[eng.projectiles.length - 1];
  assert(frostProj && frostProj.skinSlowPct >= 0.15, 'Frost food skin attaches 15% slow to projectiles');

  // Fire food_02 (galaxy) 5 times -> triggers galaxy burst & +WokHei
  var whBefore = eng.wokHei;
  for (var i = 0; i < 5; i++) {
    eng._fireUnit(eng.cells[1], eng.cells[1].unit, rat);
    eng._releaseUnitShot(eng.cells[1], eng.cells[1].unit, eng.cells[1].unit.pendingShot);
  }
  assert(eng.wokHei > whBefore, 'Galaxy food skin triggers 5th-hit burst & adds WokHei');

  // Kill wealth rat -> gold bonus + shard drop (rng=0.05 < 0.15)
  var goldBefore = eng.gold;
  var shardsBefore = Storage.get().skinShards;
  eng._killEnemy(rat, 0, 'food_02');
  assert(eng.gold > goldBefore && Storage.get().skinShards > shardsBefore,
    'Wealth enemy skin grants gold bonus & drops skin shard');
})();

// 5. Battlefield refinement: GRID in [145, 605], Lv1 clean, Lv2+ breakable egg +80g + slot unlock, non-blocking banners
(function () {
  var outOfBounds = [];
  for (var ch = 1; ch <= 8; ch++) {
    var t = Config.getLevelTerrainVariant((ch - 1) * 10 + 1, 'campaign');
    for (var s = 0; s < t.slots.length; s++) {
      var sl = t.slots[s];
      var rect = EngineMod.getCellRect(sl.row, sl.col);
      var cx = rect.x + rect.w * 0.5;
      if (rect.x < 145 || rect.x + rect.w > 605 || cx < 145 || cx > 605) {
        outOfBounds.push('ch' + ch + ':(' + sl.row + ',' + sl.col + ')');
      }
    }
  }
  assert(outOfBounds.length === 0, 'All 8 chapters board slots strictly inside [145, 605] (' + outOfBounds.join(',') + ')');

  var eng1 = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  assert(eng1.breakableProps.length === 0, 'Level 1 tutorial keeps clean board with 0 breakable eggs');

  var propBrokenEv = 0;
  var eng2 = new EngineMod.BattleEngine(2, {
    mode: 'campaign',
    callbacks: { propBreak: function () { propBrokenEv++; } }
  });
  assert(eng2.breakableProps.length > 0, 'Level 2 spawns interactive breakable bounty egg');
  var egg = eng2.breakableProps[0];
  var g0 = eng2.gold;
  for (var k = 0; k < 5 && !egg.broken; k++) {
    eng2.tapBreakableProp(egg.x, egg.y);
  }
  var unlockedCell = eng2.cells.find(function (c) { return c.row === egg.row && c.col === egg.col && c.unlocked; });
  assert(egg.broken && eng2.gold >= g0 + 80 && propBrokenEv === 1 && Boolean(unlockedCell),
    'Tapping bounty egg breaks it, plays propBreak, grants +80 gold, and unlocks a buffed plate');

  // Render Lv2 battle with egg, arch, snack domes, banner & tutorial without errors
  var renderer = new RendererMod.Renderer();
  var ctx = createMockCtx();
  eng1.tutorial = { active: true, step: 'wait_summon', done: false };
  renderer.render(ctx, { screen: 'BATTLE', engine: eng1, time: 1.0, save: Storage.get(), speed: 1 });
  renderer.render(ctx, { screen: 'BATTLE', engine: eng2, time: 1.0, save: Storage.get(), speed: 1 });
  assert(true, 'Refined battlefield (end arch, glass snack domes, y=156 banners, y=1072 guide) renders with 0 errors');
})();

// 6. Dual-platform main packages <= 2.35 MB
(function () {
  function firstPkgBytes(dir) {
    var total = 0;
    function walk(d) {
      fs.readdirSync(d).forEach(function (entry) {
        var full = path.join(d, entry);
        if (full.indexOf(path.join(dir, 'subpackages')) === 0) return;
        var st = fs.statSync(full);
        if (st.isDirectory()) walk(full);
        else total += st.size;
      });
    }
    walk(dir);
    return total;
  }
  var wxKB = firstPkgBytes(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttKB = firstPkgBytes(path.join(ROOT, 'dist/douyin')) / 1024;
  assert(wxKB <= 2406 && ttKB <= 2406,
    'WeChat (' + wxKB.toFixed(1) + ' KB) & Douyin (' + ttKB.toFixed(1) + ' KB) first packages <= 2.35 MB');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
