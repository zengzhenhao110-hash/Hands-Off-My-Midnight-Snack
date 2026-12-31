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
  var rectCalls = [];
  return {
    rectCalls: rectCalls,
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, fill: noop, stroke: noop,
    fillRect: function (x, y, w, h) { rectCalls.push({ x: x, y: y, w: w, h: h }); },
    strokeRect: noop, clearRect: noop, fillText: noop, strokeText: noop,
    setLineDash: noop, setTransform: noop, drawImage: noop,
    measureText: function (t) { return { width: String(t || '').length * 14 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
}

function createMockCanvas(ctx) {
  var rectCount = 0;
  return {
    width: 0,
    height: 0,
    getRectCallCount: function () { return rectCount; },
    getBoundingClientRect: function () {
      rectCount++;
      return { left: 0, top: 0, width: 375, height: 667 };
    },
    getContext: function () { return ctx; }
  };
}

var DEVICE_PROFILES = [
  {
    name: 'iPhone SE (16:9)',
    windowWidth: 375, windowHeight: 667, pixelRatio: 2, benchmarkLevel: 40,
    safeArea: { top: 20, bottom: 667, left: 0, right: 375 },
    menuRect: { left: 278, right: 365, top: 24, bottom: 56, width: 87, height: 32 },
    expectedTier: 'high', maxDpr: 2.0
  },
  {
    name: 'iPhone 15 Pro (19.5:9 Dynamic Island)',
    windowWidth: 393, windowHeight: 852, pixelRatio: 3, benchmarkLevel: 50,
    safeArea: { top: 59, bottom: 818, left: 0, right: 393 },
    menuRect: { left: 296, right: 383, top: 54, bottom: 86, width: 87, height: 32 },
    expectedTier: 'high', maxDpr: 2.0
  },
  {
    name: 'Android 20:9 Punch-Hole (Douyin)',
    windowWidth: 360, windowHeight: 800, pixelRatio: 3, benchmarkLevel: 22,
    statusBarHeight: 32,
    safeArea: { top: 32, bottom: 780, left: 0, right: 360 },
    menuRect: { left: 262, right: 350, top: 38, bottom: 70, width: 88, height: 32 },
    expectedTier: 'medium', maxDpr: 2.0
  },
  {
    name: 'Android 21:9 Low-Tier (benchmarkLevel=12)',
    windowWidth: 412, windowHeight: 915, pixelRatio: 2.625, benchmarkLevel: 12,
    statusBarHeight: 36,
    safeArea: { top: 36, bottom: 890, left: 0, right: 412 },
    menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 },
    expectedTier: 'low', maxDpr: 1.5
  },
  {
    name: 'iPad (3:4 Wide)',
    windowWidth: 768, windowHeight: 1024, pixelRatio: 2, benchmarkLevel: 45,
    safeArea: { top: 24, bottom: 1004, left: 0, right: 768 },
    menuRect: { left: 664, right: 754, top: 28, bottom: 60, width: 90, height: 32 },
    expectedTier: 'high', maxDpr: 2.0
  },
  {
    name: 'Foldable Unfolded (Near-Square)',
    windowWidth: 717, windowHeight: 841, pixelRatio: 2, benchmarkLevel: 35,
    safeArea: { top: 24, bottom: 841, left: 0, right: 717 },
    menuRect: { left: 615, right: 705, top: 28, bottom: 60, width: 90, height: 32 },
    expectedTier: 'high', maxDpr: 2.0
  }
];

// 1. Multi-Device Screen Adaptation, DPR Cap, Overscan & 0 Capsule Overlap
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(10);

  function overlapsCapsule(r, insets) {
    var capLeft = (typeof insets.capsuleLeftX === 'number') ? insets.capsuleLeftX : insets.capsuleLeft;
    var capTop = (typeof insets.screenTopY === 'number') ? insets.screenTopY : 0;
    var capBot = (typeof insets.capsuleBottomY === 'number') ? insets.capsuleBottomY : insets.capsuleBottom;
    if (capBot <= capTop) return false;
    return r.x + r.w > capLeft && r.x < 750 && r.y < capBot && r.y + r.h > capTop;
  }

  DEVICE_PROFILES.forEach(function (prof) {
    Platform.setSimulatedDevice(prof);
    var tier = Platform.getDeviceTier();
    assert(tier === prof.expectedTier, prof.name + ' detects device tier = ' + prof.expectedTier);

    var mockCtx = createMockCtx();
    var mockCanvas = createMockCanvas(mockCtx);
    var helper = Platform.createMainCanvas(mockCanvas);
    var vp = helper.getViewportMetrics();

    assert(vp.dpr <= prof.maxDpr + 0.001, prof.name + ' caps DPR <= ' + prof.maxDpr + ' (got ' + vp.dpr + ')');
    assert(vp.viewLeft <= 0.01 && vp.viewRight >= 749.99 && vp.viewTop <= 0.01 && vp.viewBottom >= 1333.99,
      prof.name + ' overscan covers full 750x1334 arena');

    // Coordinate mapping accuracy
    var cx = prof.windowWidth * 0.5;
    var cy = prof.windowHeight * 0.5;
    var centerLog = helper.screenToLogical(cx, cy);
    assert(Math.abs(centerLog.x - 375) < 0.6 && Math.abs(centerLog.y - 667) < 0.6,
      prof.name + ' screenToLogical maps screen center to (375, 667)');

    // beginFrame fills full physical canvas (no transparent letterbox) & avoids reflow
    var rectCallsBefore = mockCanvas.getRectCallCount();
    mockCtx.rectCalls.length = 0;
    helper.beginFrame(mockCtx);
    assert(mockCanvas.getRectCallCount() === rectCallsBefore, prof.name + ' beginFrame triggers 0 getBoundingClientRect calls');
    assert(mockCtx.rectCalls.some(function (rc) {
      return rc.x === 0 && rc.y === 0 && rc.w === mockCanvas.width && rc.h === mockCanvas.height;
    }), prof.name + ' beginFrame paints full overscan background');

    // Safe insets & 0 capsule overlap across all 7 screens
    var insets = Platform.getSafeInsets();
    assert(insets.top >= 0 && insets.bottom >= 0 && insets.capsuleBottom >= 0, prof.name + ' safe insets valid');

    var overlapCount = 0;
    ['HOME', 'BATTLE', 'LEVEL_SELECT', 'CODEX', 'DECOR', 'DAILY', 'RANK'].forEach(function (scr) {
      renderer.render(mockCtx, { screen: scr, selectedChapter: 1, codexTab: 'foods', codexSelected: 'food_01', time: 1.0, save: save, engine: eng, speed: 1 });
      var bad = renderer.hitRegions.filter(function (r) { return overlapsCapsule(r, insets); });
      overlapCount += bad.length;
    });
    assert(overlapCount === 0, prof.name + ' has zero capsule overlap across all 7 screens');
  });

  // Dynamic Foldable resize transition
  Platform.setSimulatedDevice(DEVICE_PROFILES[5]);
  var foldCtx = createMockCtx();
  var foldCanvas = createMockCanvas(foldCtx);
  var foldHelper = Platform.createMainCanvas(foldCanvas);
  var wideVp = foldHelper.getViewportMetrics();
  Platform.setSimulatedDevice({
    windowWidth: 360, windowHeight: 841, pixelRatio: 2, benchmarkLevel: 35,
    safeArea: { top: 32, bottom: 820, left: 0, right: 360 }
  });
  foldHelper.updateMetrics();
  var tallVp = foldHelper.getViewportMetrics();
  assert(wideVp.deviceClass === 'wide' && tallVp.deviceClass === 'tall', 'Foldable resize updates deviceClass wide -> tall');

  Platform.setSimulatedDevice(null);
})();

// 2. Engine Hard Caps & 1000-Tick Heavy Battle Benchmark
(function () {
  Storage.reset();
  Storage.get().settings.quality = 'low';
  var eng = new EngineMod.BattleEngine(50);
  for (var i = 0; i < 300; i++) {
    eng._spawnParticles(300, 400, '#FACC15', 5, 100, true);
    eng._pushEffect({ type: 'impact_ring', x: 300, y: 400, radius: 40, timer: 0.3, maxTimer: 0.3 });
    eng.addFloatingText(100 + (i % 6) * 80, 300 + (i % 5) * 60, String(i), '#FFF', 22, false);
    eng._pushProjectile({ x: 100, y: 500, targetX: 100, targetY: 200, targetUid: 1, speed: 300, dmg: 10, trail: [] });
  }
  assert(eng.particles.length <= 45, 'Low quality caps particles <= 45 (' + eng.particles.length + ')');
  assert(eng.effects.length <= 20, 'Low quality caps effects <= 20 (' + eng.effects.length + ')');
  assert(eng.floatingTexts.length <= 16, 'Low quality caps floatingTexts <= 16 (' + eng.floatingTexts.length + ')');
  assert(eng.projectiles.length <= 96, 'Hard cap keeps projectiles <= 96 (' + eng.projectiles.length + ')');

  // Heavy battle benchmark: Level 50, 12 units, 1000 ticks at 0.05s (50s simulated at 2x speed)
  Storage.get().settings.quality = 'high';
  var benchEng = new EngineMod.BattleEngine(50);
  var foodKeys = Object.keys(Config.FOODS);
  for (var c = 0; c < benchEng.cells.length; c++) {
    benchEng._placeUnit(c, foodKeys[c % foodKeys.length], 3, false);
  }
  var t0 = Date.now();
  for (var step = 0; step < 1000; step++) {
    if (benchEng.phase === 'ROGUELIKE') benchEng.pickRoguelike(0);
    if (benchEng.phase === 'WIN' || benchEng.phase === 'FAIL') break;
    benchEng.update(0.05);
  }
  var elapsedMs = Date.now() - t0;
  assert(elapsedMs < 350, '1000-tick Level 50 heavy battle completes in ' + elapsedMs + ' ms (< 350ms)');
})();

// 3. Rolling FPS Governor & Manual Override
(function () {
  Storage.reset();
  var app = new Main.NightSnackApp();
  app.screen = 'BATTLE';
  app.engine = new EngineMod.BattleEngine(1);
  app.canvasHelper = Platform.createMainCanvas(createMockCanvas(createMockCtx()));
  Storage.get().settings.quality = 'high';

  // Feed 80 frames of 45ms (~22 FPS) -> 3.6s -> should downgrade high -> medium
  for (var i = 0; i < 80; i++) app.recordFrameMs(45);
  assert(Storage.get().settings.quality === 'medium', 'FPS governor auto-downgrades high -> medium under sustained <38 FPS');

  // Feed another 80 frames of 45ms -> should downgrade medium -> low
  for (var j = 0; j < 80; j++) app.recordFrameMs(45);
  assert(Storage.get().settings.quality === 'low', 'FPS governor auto-downgrades medium -> low under sustained <38 FPS');

  // Manual override locks governor
  Storage.get().settings.quality = 'high';
  app._manualQualityOverride = true;
  for (var k = 0; k < 100; k++) app.recordFrameMs(45);
  assert(Storage.get().settings.quality === 'high', 'FPS governor respects manual quality override');
})();

// 4. Tiered Assets & Audio API + Responsive HTML Check
(function () {
  assert(typeof Assets.preloadChapter === 'function', 'Assets exports preloadChapter for on-demand chapter loading');
  assert(typeof RenderArt.invalidateStageCache === 'function', 'RenderArt exports invalidateStageCache');
  assert(typeof Audio.bindAutoUnlock === 'function', 'Audio exports bindAutoUnlock');

  ['index.html', 'preview.html'].forEach(function (file) {
    var html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert(html.indexOf('viewport-fit=cover') !== -1 && html.indexOf('100dvh') !== -1 && html.indexOf('aspect-ratio: auto') !== -1 && html.indexOf('touch-action: none') !== -1,
      file + ' includes full-screen responsive mobile CSS & viewport-fit=cover');
  });
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
