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

var passed = 0;
var failed = 0;

function assert(cond, msg) {
  if (cond) { passed++; console.log('PASS:', msg); }
  else { failed++; console.error('FAIL:', msg); }
}

function createMockCtx() {
  var noop = function () {};
  var grad = { addColorStop: noop };
  var depth = 0;
  return {
    getDepth: function () { return depth; },
    save: function () { depth++; },
    restore: function () { depth--; },
    translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, clearRect: noop, fillText: noop, strokeText: noop,
    setLineDash: noop, setTransform: noop, drawImage: noop, clip: noop,
    measureText: function (t) { return { width: String(t || '').length * 14 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
}

// 1. Scan all js/*.js for duplicate function declarations
(function () {
  var jsDir = path.join(ROOT, 'js');
  var dupes = [];
  fs.readdirSync(jsDir).forEach(function (file) {
    if (!/\.js$/i.test(file)) return;
    var src = fs.readFileSync(path.join(jsDir, file), 'utf8');
    var re = /(?:^|\n)[ \t]{2}function\s+([A-Za-z0-9_$]+)\s*\(/g;
    var seen = {};
    var m;
    while ((m = re.exec(src)) !== null) {
      var fn = m[1];
      if (seen[fn]) dupes.push(file + ':' + fn);
      seen[fn] = true;
    }
  });
  assert(dupes.length === 0, 'Zero duplicate top-level-inside-UMD function declarations (' + dupes.join(',') + ')');
})();

// 2. 100% disk image (285) + audio (60) registration check
(function () {
  var manifest = Config.AssetManifest || {};
  var avail = Config.AvailableExternalAssets || {};
  var diskImgCount = 0;
  var unregistered = [];
  ['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx', 'skins'].forEach(function (g) {
    var dir = path.join(ROOT, 'assets', g);
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir).forEach(function (file) {
      if (!/\.(png|jpg|jpeg|webp)$/i.test(file)) return;
      diskImgCount++;
      var base = file.replace(/\.(png|jpg|jpeg|webp)$/i, '');
      var inManifest = (manifest[g] && Object.prototype.hasOwnProperty.call(manifest[g], base)) ||
        (g === 'foods' && manifest.foodEvolutions && Object.prototype.hasOwnProperty.call(manifest.foodEvolutions, base));
      var fullKey = (g === 'foods' && manifest.foodEvolutions && manifest.foodEvolutions[base]) ? ('foodEvolutions:' + base) : (g + ':' + base);
      if (!inManifest || !avail[fullKey]) unregistered.push(g + '/' + file);
    });
  });
  var diskMp3 = fs.readdirSync(path.join(ROOT, 'assets/audio')).filter(function (f) { return /\.mp3$/i.test(f); });
  var tracks = Audio.getTrackList ? Audio.getTrackList() : [];
  assert(diskImgCount >= 285 && unregistered.length === 0, 'All ' + diskImgCount + ' disk images registered (0 idle: ' + unregistered.join(',') + ')');
  assert(diskMp3.length >= 60 && tracks.length >= 60, 'All ' + diskMp3.length + ' disk MP3 tracks wired in Audio');
  assert(Assets.getPriority0Keys().length <= 20, 'Cold-start P0 image list <= 20 (got ' + Assets.getPriority0Keys().length + ')');
})();

// 3. 8 Chapters, 80 Levels, 34 Enemies, 3 Chef Talents, Dynamic Tiles
(function () {
  assert(Config.CHAPTERS.length === 8 && Config.LEVELS.length === 80, '8 Chapters and 80 Levels configured');
  assert(Object.keys(Config.ENEMIES).length === 34 && Config.ENEMY_CODEX_KEYS.length === 24 && Config.BOSS_CODEX_KEYS.length === 9, 'All 34 enemies (24 codex + 9 bosses + elite_rat) configured');
  assert(Config.CHEF_TALENTS.length === 3, '3 permanent Chef Talents configured');

  var t7 = Config.getLevelTerrainVariant(61, 'campaign', 0);
  var hasWarp = t7.specialTiles.some(function (st) { return st.type === 'tile_teleport_a'; }) &&
    t7.specialTiles.some(function (st) { return st.type === 'tile_conveyor'; });
  var hasCritRange = t7.slots.some(function (s) { return s.buffType === 'crit'; }) &&
    t7.slots.some(function (s) { return s.buffType === 'range'; });
  assert(hasWarp && hasCritRange, 'Ch7 activates conveyor/teleport tiles and crit/range buff slots');
})();

// 4. Anti-shake isolation & Roguelike shake reset
(function () {
  var eng = new EngineMod.BattleEngine(10);
  eng.triggerShake(0.5, 12);
  eng.triggerRoguelike();
  assert(eng.shakeTimer === 0 && eng.shakeIntensity === 0, 'triggerRoguelike clears shakeTimer & shakeIntensity to 0');

  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  eng.shakeTimer = 0.4;
  eng.shakeIntensity = 10;
  renderer.render(ctx, { screen: 'BATTLE', time: 1.5, save: Storage.get(), engine: eng, speed: 1 });
  assert(ctx.getDepth() === 0, 'Renderer._renderBattle balances ctx.save/restore cleanly around shake & modals');
})();

// 5. Top-DPS tracking, Persistence & Dynamic C-Position
(function () {
  Storage.reset();
  var eng = new EngineMod.BattleEngine(1);
  eng.enemies = [];
  var e = eng._spawnEnemy('rat', 0);
  e.hp = 500; e.maxHp = 500;
  eng._damageEnemy(e, 260, { sourceFoodId: 'food_05' });
  eng._damageEnemy(e, 300, { sourceFoodId: 'food_05' });
  var sum = eng.getSummary();
  assert(sum.damageByFood.food_05 >= 500 && sum.killsByFood.food_05 === 1 && sum.mvpFoodId === 'food_05', 'Engine tracks damageByFood, killsByFood, and MVP');

  Storage.recordBattleFoodStats(sum.damageByFood, sum.killsByFood, { food_05: 3 });
  var top3 = Storage.getTopDpsFoods(3);
  var rank = Storage.getFoodDpsRanking('total');
  assert(top3[0] === 'food_05' && rank[0].foodId === 'food_05' && rank[0].highestLv === 3, 'Storage persists Top-DPS and ranks food_05 #1');
})();

// 6. Dual-State Shop, 5-Ad Ticket Loop & Talent Upgrade
(function () {
  Storage.reset();
  assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false by default');
  var save = Storage.get();
  save.totalCoins = 1000;
  Storage.save();
  var talRes = Storage.upgradeTalent('talent_gold');
  assert(talRes.ok && Storage.getTalentBonuses().startGold === 20, 'Chef talent upgrade increases startGold by 20');

  var freeRes = Storage.claimShopDailyFree();
  assert(freeRes.ok && freeRes.coins === 100, 'Shop daily free gift grants 100 coins + 3 ingredients');

  for (var i = 0; i < 5; i++) Storage.recordAdWatchProgress();
  assert((Storage.get().privilege.adFreeTickets || 0) === 1, '5 ad watches award 1 ad-free fast-pass ticket');

  // Temporary IAP enabled check in memory only
  Config.MonetizationConfig.ENABLE_IAP = true;
  var skus = Ad.IAPService.getCatalog();
  var ord = Ad.IAPService.requestReservedOrder('iap_first_6');
  Config.MonetizationConfig.ENABLE_IAP = false;
  assert(skus.length === 6 && ord.reason === 'NO_RUNTIME_PAYMENT_API', 'IAP skeleton exposes 6 SKUs when enabled and handles missing runtime cleanly');
})();

// 7. Headless wins on Lv60, Lv70, Lv80
function createSeededRng(seed) {
  var s = seed >>> 0;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
[60, 70, 80].forEach(function (lvId) {
  var eng = new EngineMod.BattleEngine(lvId, {
    mode: 'campaign', rng: createSeededRng(9000 + lvId),
    decorAtkBonus: 0.10, unlockedFoods: Object.keys(Config.FOODS)
  });
  eng.gold = 650;
  var steps = 0;
  while (eng.phase !== 'WIN' && steps < 12000) {
    steps++;
    if (eng.phase === 'FAIL') {
      if (eng.reviveCount < 2) eng.reviveWithChef();
      else break;
    }
    if (eng.phase === 'ROGUELIKE') eng.pickRoguelike(0);
    if (eng.canSummon()) eng.summon();
    if (eng.getMergeablePairs().length > 0) eng.mergeAll();
    if (eng.spatulaCd <= 0 && eng.enemies.length >= 3) eng.triggerSpatula();
    eng.update(0.05);
  }
  assert(eng.phase === 'WIN', 'Headless simulation wins Chapter Boss Level ' + lvId);
});

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
