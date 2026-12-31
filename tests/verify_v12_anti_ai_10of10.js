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
  var ctxObj = {
    fillStyle: '',
    strokeStyle: '',
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
    arc: function () { if (trace) trace.arcs.push(String(ctxObj.fillStyle || '')); },
    ellipse: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, clearRect: noop,
    fillText: function (txt) { if (trace) trace.texts.push(String(txt)); },
    strokeText: function (txt) { if (trace) trace.texts.push(String(txt)); },
    setLineDash: noop, setTransform: noop, drawImage: noop, clip: noop,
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

// 1. 365 disk images & 88 MP3 tracks 100% registered (0 idle)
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
  assert(diskImg >= 365 && idle.length === 0, 'All ' + diskImg + ' disk images registered (0 idle: ' + idle.join(',') + ')');
  assert(diskMp3.length >= 88 && tracks.length >= 88, 'All ' + diskMp3.length + ' MP3 tracks wired (' + tracks.length + ')');
})();

// 2. ENABLE_IAP === false, zero sensitive files, main packages <= 2.35 MB
(function () {
  assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');
  var bannedFiles = [/vip/i, /icon_pack_pass/i, /icon_pack_starter/i, /icon_top_gem/i];
  function scanDist(target) {
    var dir = path.join(ROOT, 'dist', target);
    var firstPkgBytes = 0;
    var badHits = [];
    function walk(d) {
      fs.readdirSync(d).forEach(function (entry) {
        var full = path.join(d, entry);
        var rel = path.relative(dir, full).replace(/\\/g, '/');
        if (fs.statSync(full).isDirectory()) walk(full);
        else {
          if (rel.indexOf('subpackages/') !== 0) firstPkgBytes += fs.statSync(full).size;
          bannedFiles.forEach(function (re) { if (re.test(entry)) badHits.push(rel); });
        }
      });
    }
    walk(dir);
    return { kb: firstPkgBytes / 1024, badHits: badHits };
  }
  var wx = scanDist('wechat');
  var tt = scanDist('douyin');
  assert(wx.badHits.length === 0 && tt.badHits.length === 0, 'Zero sensitive IAP files in dist/wechat & dist/douyin');
  assert(wx.kb <= 2406 && tt.kb <= 2406,
    'WeChat (' + wx.kb.toFixed(1) + ' KB) & Douyin (' + tt.kb.toFixed(1) + ' KB) first packages <= 2.35 MB');
})();

// 3. No red face circle on food_01 + no orphan bubble punctuation + locked chapter Toast
(function () {
  var src = fs.readFileSync(path.join(ROOT, 'js/render_art.js'), 'utf8');
  var ovMatch = src.match(/function drawAttackWeaponOverlay[\s\S]*?\n  \}/);
  var hasRedBall = ovMatch ? /drawGlossyCircle/.test(ovMatch[0]) : true;
  assert(!hasRedBall, 'drawAttackWeaponOverlay removes red face circle on food_01');

  var ctx = createMockCtx();
  var b = RenderArt.drawSpeechBubble(ctx, 630, 322, '连续3次未出同款，第4次必出可合成同款！', 1, { maxWidth: 204 });
  var orphanPunct = b.lines.some(function (ln) { return /^[，。！？、；：）》】”’~]/.test(ln); });
  assert(!orphanPunct, 'drawSpeechBubble prevents orphan leading punctuation');

  Storage.reset();
  var app = new Main.NightSnackApp();
  app.selectedChapter = 1;
  app._handleButton('btn_home_ch_next');
  assert(app.selectedChapter === 2 && app.toast && app.toast.text.indexOf('未解锁') !== -1,
    'Switching to locked chapter shows unlock requirement Toast');
})();

// 4. Rank share button activates poster modal & sfx_share_snap
(function () {
  Storage.reset();
  var app = new Main.NightSnackApp();
  app.screen = 'RANK';
  app._handleButton('btn_rank_share');
  assert(app.shareCardOpen === true && app.shareCardCanvas !== null && app.toast && app.toast.text.indexOf('邀战') !== -1,
    'btn_rank_share generates invite poster and opens share preview');
  assert(typeof Audio.playShareSnap === 'function', 'Audio.playShareSnap exported');
})();

// 5. All 9 scroll modals strictly inside SCROLL_INNER [150, 600]
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();

  function checkInner(name, state) {
    renderer.render(createMockCtx(), state);
    var allHits = renderer.hitRegions;
    var bdIdx = -1;
    for (var i = allHits.length - 1; i >= 0; i--) {
      if (allHits[i].id === 'modal_backdrop') { bdIdx = i; break; }
    }
    var hits = (bdIdx >= 0 ? allHits.slice(bdIdx + 1) : allHits.slice()).filter(function (h) {
      return h.id !== 'btn_back_home';
    });
    var outX = hits.filter(function (h) { return h.x < 150 || h.x + h.w > 600; });
    assert(hits.length > 0 && outX.length === 0, name + ' hits strictly inside SCROLL_INNER [150,600] (badX=' + outX.length + ')');
  }

  checkInner('DPS_BOARD', { screen: 'HOME', dpsBoardOpen: true, dpsBoardTab: 'levels', save: save, time: 1 });
  checkInner('RANK', { screen: 'RANK', save: save, time: 1 });
  checkInner('MODEL_VIEWER', { screen: 'CODEX', wardrobe: { open: true, kind: 'food', id: 'food_01', skinId: 'default', yaw: 0, zoom: 1, previewLv: 1 }, save: save, time: 1 });
  checkInner('GUIDE', { screen: 'HOME', guideOpen: true, guideTab: 'synergy', save: save, time: 1 });
  checkInner('JUKEBOX', { screen: 'HOME', jukeboxOpen: true, save: save, time: 1 });
  checkInner('ACHIEVE', { screen: 'HOME', achieveOpen: true, save: save, time: 1 });
  checkInner('PAUSE', { screen: 'BATTLE', engine: new EngineMod.BattleEngine(1), pauseOpen: true, save: save, time: 1 });
  checkInner('LEGAL_TERMS', { screen: 'HOME', legalType: 'terms', save: save, time: 1 });
  checkInner('LEGAL_PRIVACY', { screen: 'HOME', legalType: 'privacy', save: save, time: 1 });
})();

// 6. Codex 4x3 layout, meat upgrade icon (no gem emoji), & 3D Model Viewer drag rotate + zoom
(function () {
  Storage.reset();
  var save = Storage.get();
  var trace = { texts: [], arcs: [] };
  var renderer = new RendererMod.Renderer();
  renderer.render(createMockCtx(trace), { screen: 'CODEX', codexTab: 'foods', codexFoodPage: 0, codexSelected: 'food_01', save: save, time: 1 });
  var foodPicks = renderer.hitRegions.filter(function (h) { return h.id === 'btn_codex_pick'; });
  var hasGem = trace.texts.some(function (t) { return t.indexOf('💎') !== -1; });
  assert(foodPicks.length === 12 && !hasGem, 'Codex displays 4x3 (12 items/page) and replaces gem with meat icon');

  var app = new Main.NightSnackApp();
  app.screen = 'CODEX';
  app._handleButton('btn_codex_pick', 'food_01');
  assert(app.wardrobe.open === true && app.wardrobe.id === 'food_01', 'Clicking unlocked food opens 3D Model Viewer');

  app.renderer.render(createMockCtx(), { screen: 'CODEX', codexTab: 'foods', codexSelected: 'food_01', wardrobe: app.wardrobe, save: save, time: 1 });
  app._onPointerDown(375, 320);
  app._onPointerMove(465, 320);
  app._onPointerUp(465, 320);
  var yawAfterDrag = app.wardrobe.yaw;
  app._handleButton('btn_mv_zoom');
  assert(yawAfterDrag > 0.2 && app.wardrobe.zoom === 1.5,
    '3D Model Viewer supports horizontal drag rotation (yaw=' + yawAfterDrag.toFixed(2) + ') and zoom (' + app.wardrobe.zoom + 'x)');
})();

// 7. Full skins: food_01~08 + rat + elite_rat collector skins; others multi-part acc_food_*
(function () {
  var cIds = Config.COLLECTOR_SKIN_IDS || {};
  var hasAll8 = ['food_01', 'food_02', 'food_03', 'food_04', 'food_05', 'food_06', 'food_07', 'food_08', 'rat', 'elite_rat'].every(function (id) {
    return Boolean(cIds[id]);
  });
  var hasAcc = Config.FOOD_SKIN_THEMES.filter(function (t) { return t.id !== 'default'; }).every(function (t) {
    return Boolean(t.accKey && Config.AssetManifest.skins[t.accKey]);
  });
  assert(hasAll8 && hasAcc, 'COLLECTOR_SKIN_IDS covers food_01~08 + rat/elite_rat & themes bind acc_food_*');
})();

// 8. No bgm_* IDs in Jukebox & no 185px/220px debug strings in Guide
(function () {
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var tJuke = { texts: [], arcs: [] };
  renderer.render(createMockCtx(tJuke), { screen: 'HOME', jukeboxOpen: true, save: save, time: 1 });
  var leakedBgm = tJuke.texts.some(function (t) { return /bgm_/i.test(t); });
  assert(!leakedBgm, 'Jukebox renders Chinese track titles with zero bgm_* ID leaks');

  var tGuide = { texts: [], arcs: [] };
  ['synergy', 'roles', 'lineups'].forEach(function (tab) {
    renderer.render(createMockCtx(tGuide), { screen: 'HOME', guideOpen: true, guideTab: tab, save: save, time: 1 });
  });
  var leakedPx = tGuide.texts.some(function (t) { return /185px|220px/.test(t); });
  assert(!leakedPx, 'Guide 3 tabs contain zero 185px/220px debug strings');
})();

// 9. 6-layer boiling broth <= 15FPS rate limit + low-quality skip + roadside herbs
(function () {
  var origDoc = globalThis.document;
  globalThis.document = {
    createElement: function () { return { width: 180, height: 180, getContext: function () { return createMockCtx(); } }; }
  };
  var ctx = createMockCtx();
  var s0 = RenderArt.getBrothStats().updates;
  RenderArt.drawBoilingBrothOverlay(ctx, 8, false, 1.00, 'high');
  RenderArt.drawBoilingBrothOverlay(ctx, 8, false, 1.02, 'high'); // < 66ms -> skipped
  RenderArt.drawBoilingBrothOverlay(ctx, 8, false, 1.08, 'high'); // >= 66ms -> updates
  var s1 = RenderArt.getBrothStats().updates;
  var lowSkipped = RenderArt.drawBoilingBrothOverlay(ctx, 8, true, 2.0, 'low') === false;
  globalThis.document = origDoc;
  assert((s1 - s0) === 2 && lowSkipped, '6-layer broth offscreen updates <= 15FPS and skips on low quality');

  var eng = new EngineMod.BattleEngine(1);
  eng._spawnEnemy('rat', 0);
  RenderArt.drawRoadsideHerbs(ctx, eng.terrain, eng.enemies, 1.0, 'high');
  assert(true, 'Roadside herbs bend physics renders with 0 errors');
})();

// 10. APP_VERSION === v1.2.0
(function () {
  assert(/^v1\.([2-9]|[1-9]\d)\./.test(Config.APP_VERSION), 'Config.APP_VERSION upgraded to v1.2.0+ (' + Config.APP_VERSION + ')');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
