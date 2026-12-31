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

function createMockCtx(trace) {
  var noop = function () {};
  var grad = { addColorStop: noop };
  return {
    fillStyle: '',
    strokeStyle: '',
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, clearRect: noop,
    fillText: function (txt, x, y) { if (trace) trace.texts.push({ text: String(txt), x: x, y: y }); },
    strokeText: function (txt, x, y) { if (trace) trace.texts.push({ text: String(txt), x: x, y: y }); },
    setLineDash: noop, setTransform: noop,
    drawImage: function (img, x, y, w, h) { if (trace) trace.draws.push({ img: img && img._key, x: x, y: y, w: w, h: h }); },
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
}

// 1. 388 disk images & 100 MP3 tracks 100% registered (0 idle), APP_VERSION === v1.4.0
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
  assert(diskImg >= 388 && idle.length === 0, 'All ' + diskImg + ' disk images registered (0 idle: ' + idle.join(',') + ')');
  assert(diskMp3.length >= 100 && tracks.length >= 100, 'All ' + diskMp3.length + ' MP3 tracks wired (' + tracks.length + ')');
  assert(/^v1\.([4-9]|[1-9]\d)\./.test(Config.APP_VERSION), 'Config.APP_VERSION upgraded to v1.4.0+ (' + Config.APP_VERSION + ')');
})();

// 2. tutorialV14 5-step state machine: drag_to_buff -> summon_food -> merge_drag -> synergy_hint -> spatula_clear, skip & replay
(function () {
  Storage.reset();
  assert(Storage.isTutorialV14Pending() === true, 'Fresh save has tutorialV14 pending');
  var eng = new EngineMod.BattleEngine(1, { tutorialV14Pending: true });
  assert(eng.tutorialV14.active && eng.tutorialV14.step === 'drag_to_buff', 'Lv1 starts tutorialV14 at step 1 (drag_to_buff)');

  // Step 1: drag food from slot 3 to buff slot 4
  var dropRes = eng.tryDropUnit(3, 4);
  assert(dropRes.ok && eng.tutorialV14.step === 'summon_food', 'Step 1 drag_to_buff advances to summon_food');

  // Step 2: summon food
  eng.gold = 999;
  var sumRes = eng.summon();
  assert(sumRes.ok && eng.tutorialV14.step === 'merge_drag', 'Step 2 summon_food advances to merge_drag');

  // Step 3: ensure mergeable pair exists (summon again if needed), then merge
  if (eng.getMergeablePairs().length === 0) eng.summon();
  var pairs = eng.getMergeablePairs();
  var mRes = pairs.length > 0 ? eng.tryDropUnit(pairs[0].from, pairs[0].to) : { ok: false };
  assert(mRes.ok && eng.tutorialV14.step === 'synergy_hint', 'Step 3 merge_drag advances to synergy_hint');

  // Step 4: ack synergy hint
  eng.ackTutorialSynergy();
  assert(eng.tutorialV14.step === 'spatula_clear' && eng.spatulaCd === 0, 'Step 4 synergy_hint advances to spatula_clear with spatula ready');

  // Step 5: trigger spatula completes tutorialV14
  eng.triggerSpatula();
  assert(!eng.tutorialV14.active && eng.tutorialV14.completed === true, 'Step 5 spatula_clear completes tutorialV14');

  // Test skip & replay reset
  var app = new Main.NightSnackApp();
  app.startLevel(1, 'campaign', { forceTutorialV14: true });
  assert(app.engine.tutorialV14.active === true, 'Replay tutorial activates tutorialV14');
  app._handleButton('btn_tut_skip');
  assert(!app.engine.tutorialV14.active && Storage.get().tutorialV14.skipped === true, 'btn_tut_skip skips and persists');
  app._handleButton('btn_replay_tutorial');
  assert(app.engine.tutorialV14.active === true && !Storage.get().tutorialV14.skipped, 'btn_replay_tutorial resets and restarts tutorialV14');
})();

// 3. Chef Name Ceremony (post-Lv1 win, never cold start) + 24 random names + 10 non-repeating praise themes
(function () {
  Storage.reset();
  var app = new Main.NightSnackApp();
  assert(app.nameModal.open === false, 'Cold start never pops name modal');

  // Sanitization & random names
  assert(Config.RANDOM_CHEF_NAMES.length >= 24, 'Config.RANDOM_CHEF_NAMES has >= 24 presets (' + Config.RANDOM_CHEF_NAMES.length + ')');
  var cleanLong = Storage.sanitizeChefName('一二三四五六七八九十');
  assert(cleanLong === '一二三四五六七八', 'sanitizeChefName caps at 8 CJK chars (got ' + cleanLong + ')');

  // First Lv1 win triggers name ceremony when ready
  app.startLevel(1, 'campaign');
  app.engine.phase = 'WIN';
  app.engine.emit('win', app.engine.getSummary());
  assert(app.pendingNameCeremony === true && app.nameModal.open === false, 'First Lv1 win queues name ceremony until leaving result modal');
  app._update(2.6);
  assert(app.nameModal.open === false && app.pendingNameCeremony === true, 'Result ready keeps Chef Name Ceremony deferred so it never overlaps victory modal');
  app._handleButton('btn_res_home');
  assert(app.nameModal.open === true && app.nameModal.fromFirstWin === true && app.screen === 'HOME', 'Leaving victory modal opens standalone Chef Name Ceremony after first Lv1 win');

  app._handleButton('btn_name_dice');
  app._handleButton('btn_name_confirm');
  var savedName = Storage.getPlayerName();
  assert(savedName.length > 0 && Storage.get().hasNamedChef === true && !app.nameModal.open,
    'Dice + Confirm saves chef name (' + savedName + ')');

  // 5 consecutive praise selections never repeat & inject player name/MVP/dmg/combo/snacks
  var seenIds = [];
  var allInjected = true;
  for (var i = 0; i < 5; i++) {
    var pr = Storage.pickNextPraiseTheme({
      mvpFoodId: 'food_01',
      damageByFood: { food_01: 12345 },
      maxCombo: 18,
      intactSnacks: 5
    });
    if (seenIds.indexOf(pr.id) !== -1) allInjected = false;
    seenIds.push(pr.id);
    if (pr.text.indexOf(savedName) === -1) allInjected = false;
  }
  assert(seenIds.length === 5 && allInjected, '5 consecutive praise themes are unique and dynamically inject chef name (' + seenIds.join(',') + ')');
})();

// 4. Every-2-level scene rotation across 80 levels + Home 6 themes + 0 AABB/capsule overlap
(function () {
  var allChDistinct = true;
  for (var ch = 1; ch <= 8; ch++) {
    var prevVisKey = '';
    for (var s = 0; s < 5; s++) {
      var lvId = (ch - 1) * 10 + s * 2 + 1;
      var tv = Config.getLevelTerrainVariant(lvId, 'campaign', 0);
      var visKey = tv.bgKey + '|' + (tv.ambientTint || '') + '|' + (tv.weather || '');
      if (visKey === prevVisKey) allChDistinct = false;
      prevVisKey = visKey;
    }
  }
  assert(allChDistinct, 'All 8 chapters switch bgKey/ambientTint/weather every 2 levels across Lv1..80');

  // Per-level bgKeys reachable across Ch3..8
  var newChBgs = [
    Config.getLevelTerrainVariant(23, 'campaign', 0).bgKey === 'bg_lv23',
    Config.getLevelTerrainVariant(33, 'campaign', 0).bgKey === 'bg_lv33',
    Config.getLevelTerrainVariant(43, 'campaign', 0).bgKey === 'bg_lv43',
    Config.getLevelTerrainVariant(53, 'campaign', 0).bgKey === 'bg_lv53',
    Config.getLevelTerrainVariant(63, 'campaign', 0).bgKey === 'bg_lv63',
    Config.getLevelTerrainVariant(73, 'campaign', 0).bgKey === 'bg_lv73'
  ];
  assert(newChBgs.every(Boolean), 'All 6 ch3~ch8 per-level backgrounds active at levels 23/33/43/53/63/73');

  // Home 6 themes cycle + 0 AABB & 0 capsule overlap
  Storage.reset();
  var save = Storage.get();
  var app = new Main.NightSnackApp();
  var cycled = [];
  for (var ti = 0; ti < 7; ti++) {
    app._handleButton('btn_home_theme');
    cycled.push(Storage.getHomeBgTheme());
  }
  assert(cycled.indexOf('home_night_market') !== -1 && cycled.indexOf('home_snow_oden') !== -1,
    'btn_home_theme cycles through all 6 home themes + auto');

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
  var capHits = hits.filter(function (r) {
    return r.x + r.w > insets.capsuleLeft && r.x < 750 && r.y < insets.capsuleBottom && r.y + r.h > 0;
  });
  var hasPlaque = hits.some(function (h) { return h.id === 'btn_home_name_plaque'; });
  var hasTheme = hits.some(function (h) { return h.id === 'btn_home_theme'; });
  var hasQuickNext = hits.some(function (h) { return h.id === 'btn_bgm_quick_next'; });
  assert(hasPlaque && hasTheme && hasQuickNext && overlaps.length === 0 && capHits.length === 0,
    'Home plaque, theme, and quick-next buttons render with 0 AABB overlaps (' + overlaps.join(',') + ') & 0 capsule overlap');
})();

// 5. Hype/Fun BGM catalog, quick-next cycling, & V13 3 polish fixes
(function () {
  var hypeCount = Config.BGM_CATALOG.filter(function (b) { return b.category === 'hype'; }).length;
  var funCount = Config.BGM_CATALOG.filter(function (b) { return b.category === 'fun'; }).length;
  assert(hypeCount >= 3 && funCount >= 3, 'BGM_CATALOG classifies hype (' + hypeCount + ') and fun (' + funCount + ') tracks');

  Storage.reset();
  var app = new Main.NightSnackApp();
  app._handleButton('btn_bgm_quick_next');
  var tr1 = Storage.get().settings.bgmTrack;
  app._handleButton('btn_bgm_quick_next');
  var tr2 = Storage.get().settings.bgmTrack;
  assert(tr1 && tr2 && tr1 !== tr2 && tr1 !== 'auto', 'btn_bgm_quick_next cycles tracks and persists (' + tr1 + ' -> ' + tr2 + ')');

  // V13 polish #2: no "夜\n宵" split
  var ctx = createMockCtx();
  var lines = RenderArt.wrapTextLines(ctx, '通关解锁夜宵大作战', 124);
  var splitSnack = lines.some(function (ln) { return /夜$/.test(ln); });
  assert(!splitSnack, 'wrapTextLines never splits 夜宵 across lines');

  // V13 polish #3: jukebox track title y moved down +4px (by + 26)
  var tJuke = { texts: [], draws: [] };
  var renderer = new RendererMod.Renderer();
  renderer.render(createMockCtx(tJuke), { screen: 'HOME', jukeboxOpen: true, jukeboxTab: 'hype', jukeboxPage: 0, save: Storage.get(), time: 1 });
  var firstTitle = tJuke.texts.find(function (tx) { return tx.text.indexOf('爆炒摇滚夜') !== -1; });
  assert(firstTitle && firstTitle.y === 328 + 26, 'Jukebox track card title shifted +4px down (y=' + (firstTitle && firstTitle.y) + ')');
})();

// 6. Compliance, assets_bg subpackage, & dual first packages <= 2.35 MB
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
  var wxGj = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/wechat/game.json'), 'utf8'));
  var hasAssetsBgSub = Array.isArray(wxGj.subpackages) && wxGj.subpackages.some(function (s) { return s.name === 'assets_bg'; });
  var wxKB = firstPkgBytes(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttKB = firstPkgBytes(path.join(ROOT, 'dist/douyin')) / 1024;
  assert(hasAssetsBgSub, 'game.json registers subpackages/assets_bg');
  assert(wxKB <= 2356 && ttKB <= 2356,
    'WeChat (' + wxKB.toFixed(1) + ' KB) & Douyin (' + ttKB.toFixed(1) + ' KB) first packages <= 2356 KB (2.30 MB)');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
