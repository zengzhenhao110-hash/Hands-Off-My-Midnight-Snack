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
    setLineDash: noop, setTransform: noop, drawImage: noop,
    measureText: function (t) { return { width: String(t || '').length * 14 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
}

// 1. Red Dots & Claim-All
(function () {
  Storage.reset();
  Ad.resetSession();
  var dots = Storage.getRedDots();
  assert(dots.signin === true && dots.supplyBox === true && dots.codex === true, 'Initial red dots active for signin, supplyBox, codex');

  var codexAll = Storage.claimAllCodex();
  assert(codexAll.count >= 4 && codexAll.coins === codexAll.count * 40, 'claimAllCodex claims all unlocked entries in one click');
  assert(Storage.getRedDots().codex === false, 'Codex red dot clears after claimAllCodex');

  Storage.recordStats({ merges: 15, kills: 120, wins: 6, wokHeis: 4, bossKills: 2 });
  assert(Storage.getRedDots().achieve === true, 'Achievement red dot lights up when stats reach target');
  var achAll = Storage.claimAllAchievements();
  assert(achAll.count >= 4 && achAll.coins > 0, 'claimAllAchievements claims all eligible achievements');
  assert(Storage.getRedDots().achieve === false, 'Achievement red dot clears after claimAllAchievements');
})();

// 2. Capsule Safe-Area Avoidance on HOME and BATTLE
(function () {
  Platform.setSimulateCapsule(true);
  var insets = Platform.getSafeInsets();
  assert(insets.simulated && insets.capsuleBottom === 112 && insets.capsuleLeft === 550, 'Simulated capsule insets active');

  var renderer = new RendererMod.Renderer();
  var mockCtx = createMockCtx();
  var save = Storage.get();

  function overlapsCapsule(r) {
    return r.x + r.w > insets.capsuleLeft && r.x < 750 && r.y < insets.capsuleBottom && r.y + r.h > 0;
  }

  renderer.render(mockCtx, { screen: 'HOME', time: 1.0, save: save });
  var homeOverlap = renderer.hitRegions.filter(overlapsCapsule);
  assert(homeOverlap.length === 0, 'HOME buttons have zero overlap with platform capsule');

  var eng = new EngineMod.BattleEngine(10);
  renderer.render(mockCtx, { screen: 'BATTLE', time: 1.0, save: save, engine: eng, speed: 1 });
  var battleOverlap = renderer.hitRegions.filter(overlapsCapsule);
  assert(battleOverlap.length === 0, 'BATTLE buttons have zero overlap with platform capsule');

  Storage.reset();
  var freshSave = Storage.get();
  renderer.render(mockCtx, { screen: 'CODEX', codexTab: 'foods', codexSelected: 'food_01', time: 1.0, save: freshSave });
  var codexClaimBtn = renderer.hitRegions.filter(function (r) { return r.id === 'btn_codex_claim_all'; })[0];
  var codexOverlap = renderer.hitRegions.filter(overlapsCapsule);
  assert(Boolean(codexClaimBtn) && codexOverlap.length === 0, 'CODEX claim-all button renders cleanly with zero overlap with platform capsule');

  ['LEVEL_SELECT', 'DECOR', 'DAILY', 'RANK'].forEach(function (scr) {
    renderer.render(mockCtx, { screen: scr, selectedChapter: 1, time: 1.0, save: freshSave });
    var scrOverlap = renderer.hitRegions.filter(overlapsCapsule);
    assert(scrOverlap.length === 0, scr + ' buttons have zero overlap with platform capsule');
  });

  Platform.setSimulateCapsule(false);
})();

// 3. Boss 1.2s Warning, Lv.5 Celebration, Speech Bubbles, Combo, and Shake Tiers
(function () {
  var lv5Fired = false;
  var bossWarnFired = false;
  var eng = new EngineMod.BattleEngine(10, {
    callbacks: {
      lv5Merge: function () { lv5Fired = true; },
      bossWarn: function () { bossWarnFired = true; }
    }
  });

  // Boss wave warning
  eng._setupWave(4);
  assert(bossWarnFired && eng.bossWarning && eng.bossWarning.active && eng.bossWarning.timer === 1.2, 'Boss wave triggers 1.2s warning banner');
  if (eng.phase === 'ROGUELIKE') eng.pickRoguelike(0);

  // Lv.5 merge celebration + speech bubble
  eng.cells[0].unit = null;
  eng.cells[1].unit = null;
  eng._placeUnit(0, 'food_01', 4, false);
  eng._placeUnit(1, 'food_01', 4, false);
  var res = eng.tryDropUnit(0, 1);
  assert(res.ok && res.level === 5 && lv5Fired, 'Merging to Lv.5 fires celebration callback');
  assert(eng.speechBubbles.length >= 1, 'Merge spawns dynamic speech bubble');

  // Combo 20 milestone
  eng.wokHei = 0;
  for (var k = 0; k < 20; k++) {
    var e = eng._spawnEnemy('ant', k % 4);
    eng._damageEnemy(e, 9999, {});
  }
  assert(eng.combo === 20 && eng.wokHei >= 30, '20-kill combo triggers milestone and grants bonus WokHei');

  // Low quality disables screen shake
  Storage.get().settings.quality = 'low';
  eng.shakeTimer = 0;
  eng.triggerShake(0.35, 9);
  assert(eng.shakeTimer === 0, 'Screen shake respects low quality setting');
  Storage.get().settings.quality = 'high';
})();

// 4. Offscreen Share Card Generator
(function () {
  var eng = new EngineMod.BattleEngine(1);
  var sum = eng.getSummary();
  var card = RenderArt.generateShareCard(sum, Storage.get());
  assert(Boolean(card && card.width === 540 && card.height === 840), 'generateShareCard produces 540x840 vertical report card');
})();

// 5. Audio auto-unlock API check
assert(typeof Audio.bindAutoUnlock === 'function' && typeof Audio.playLv5Celebration === 'function', 'Audio module exports bindAutoUnlock and Stage 3 SFX');

// 6. Synced preview_inline.html & Compliance Scan
(function () {
  var inlineHtml = fs.readFileSync(path.join(ROOT, 'preview_inline.html'), 'utf8');
  assert(!/<script\s+src=/i.test(inlineHtml), 'preview_inline.html has zero external script dependencies');
  assert(inlineHtml.indexOf('generateShareCard') !== -1 && inlineHtml.indexOf('getRedDots') !== -1 && inlineHtml.indexOf('getSafeInsets') !== -1, 'preview_inline.html contains latest Stage 3 features');

  var forbidden = ['\u690d\u7269', '\u50f5\u5c38', '\u66b4\u8d70\u690d\u7269\u56ed', '\u9633\u5149', '\u82b1\u56ed', '\u00a5', '\u5145\u503c', '\u8d2d\u4e70', 'VIP', '\u62bd\u5956', '\u5f00\u7bb1', '\u5206\u4eab\u5f97'];
  var files = ['preview.html', 'preview_inline.html', 'game.js', 'assets/README.md', 'js/config.js', 'js/platform.js', 'js/storage.js', 'js/cloud_sync.js', 'js/assets.js', 'js/audio.js', 'js/ad.js', 'js/engine.js', 'js/render_art.js', 'js/renderer.js', 'js/main.js'];
  var hits = [];
  files.forEach(function (rel) {
    var content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    if (rel === 'preview_inline.html') {
      content = content.replace(/window\.__INLINE_ASSET_DATA__\s*=\s*\{[\s\S]*?\};/, '');
    }
    forbidden.forEach(function (w) { if (content.indexOf(w) !== -1) hits.push(rel + ':' + w); });
  });
  assert(hits.length === 0, 'Zero compliance/originality violations across all files (' + hits.join(', ') + ')');
})();

// 7. 2.5D Seamless Scene & No Text-Box Obstacles Check
(function () {
  var hasObstacleLabel = false;
  for (var ch = 1; ch <= 5; ch++) {
    var obs = (Config.CHAPTER_TERRAIN[ch] && Config.CHAPTER_TERRAIN[ch].obstacles) || [];
    for (var i = 0; i < obs.length; i++) {
      if (obs[i].label) hasObstacleLabel = true;
    }
  }
  assert(!hasObstacleLabel, 'CHAPTER_TERRAIN obstacles contain zero text labels');

  var renderArtSrc = fs.readFileSync(path.join(ROOT, 'js/render_art.js'), 'utf8');
  var bgSection = renderArtSrc.slice(renderArtSrc.indexOf('function drawChapterBackground'), renderArtSrc.indexOf('function drawMiniSnackIcon'));
  var bannedBgText = ['\u522b\u52a8\u6211\u7684\u591c\u5bb5', '\u9c9c\u5976\u76d2', '\u9c9c\u86cb\u6258', '\u6c64\u9505\u969c\u788d', '\u67dc\u67f1\u969c\u788d'];
  var artHits = bannedBgText.filter(function (w) { return bgSection.indexOf(w) !== -1 || renderArtSrc.indexOf('\u9c9c\u5976\u76d2') !== -1; });
  assert(artHits.length === 0, 'render_art.js removes sticky note in battle bg and obstacle text labels (' + artHits.join(',') + ')');

  var renderer = new RendererMod.Renderer();
  var mockCtx = createMockCtx();
  var save = Storage.get();
  var chRenderOk = true;
  try {
    for (var c = 1; c <= 5; c++) {
      var lvId = (c - 1) * 10 + 1;
      var eng = new EngineMod.BattleEngine(lvId);
      eng.waveGuideTimer = 2.0;
      renderer.render(mockCtx, { screen: 'BATTLE', time: 0.6, save: save, engine: eng, speed: 1 });
      eng.waveGuideTimer = 0;
      renderer.render(mockCtx, { screen: 'BATTLE', time: 2.8, save: save, engine: eng, speed: 1 });
    }
  } catch (err) {
    chRenderOk = false;
    console.error('Chapter render error:', err);
  }
  assert(chRenderOk, 'Chapters 1-5 render cleanly with 2.5D obstacles, mats, and wave guide fade');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
