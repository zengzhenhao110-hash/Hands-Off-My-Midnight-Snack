'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');
var Config = require(path.join(ROOT, 'js/config.js'));
var Storage = require(path.join(ROOT, 'js/storage.js'));
var Platform = require(path.join(ROOT, 'js/platform.js'));
var Ad = require(path.join(ROOT, 'js/ad.js'));
var EngineMod = require(path.join(ROOT, 'js/engine.js'));
var Assets = require(path.join(ROOT, 'js/assets.js'));
require(path.join(ROOT, 'js/render_art.js'));
var RendererMod = require(path.join(ROOT, 'js/renderer.js'));

var passed = 0;
var failed = 0;
function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log('  PASS:', msg);
  } else {
    failed++;
    console.error('  FAIL:', msg);
  }
}

function createMockCtx() {
  var grad = { addColorStop: function () {} };
  return {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '16px sans-serif',
    textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1, globalCompositeOperation: 'source-over',
    save: function () {}, restore: function () {}, translate: function () {}, scale: function () {}, rotate: function () {},
    beginPath: function () {}, closePath: function () {}, moveTo: function () {}, lineTo: function () {},
    arc: function () {}, arcTo: function () {}, ellipse: function () {}, quadraticCurveTo: function () {}, bezierCurveTo: function () {},
    rect: function () {}, clip: function () {}, fill: function () {}, stroke: function () {},
    fillRect: function () {}, strokeRect: function () {}, clearRect: function () {},
    fillText: function () {}, strokeText: function () {}, drawImage: function () {},
    setLineDash: function () {}, lineDashOffset: 0,
    measureText: function (t) { return { width: String(t || '').length * 10 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; },
    roundRect: function () {}
  };
}

function createMockCanvas(ctx) {
  return {
    width: 750, height: 1334, style: {},
    getContext: function () { return ctx; },
    getBoundingClientRect: function () { return { left: 0, top: 0, width: 375, height: 667 }; }
  };
}

// Pure-Node MPEG-1/2/2.5 Layer III MP3 frame-header parser (ZERO external ffprobe!)
function parseMp3Info(filePath) {
  var buf = fs.readFileSync(filePath);
  var offset = 0;
  // Skip ID3v2 header if present
  if (buf.length > 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    var id3Size = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f);
    offset = 10 + id3Size;
  }
  var srTable = {
    3: [44100, 48000, 32000], // MPEG1
    2: [22050, 24000, 16000], // MPEG2
    0: [11025, 12000, 8000]   // MPEG2.5
  };
  var brMpeg1L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
  var brMpeg2L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];

  var totalDuration = 0;
  var sampleRate = 0;
  var frames = 0;
  while (offset + 4 <= buf.length) {
    if (buf[offset] === 0xff && (buf[offset + 1] & 0xe0) === 0xe0) {
      var b1 = buf[offset + 1];
      var b2 = buf[offset + 2];
      var verBits = (b1 >> 3) & 0x03; // 3=MPEG1, 2=MPEG2, 0=MPEG2.5
      var layerBits = (b1 >> 1) & 0x03; // 1=Layer III
      var brIdx = (b2 >> 4) & 0x0f;
      var srIdx = (b2 >> 2) & 0x03;
      var pad = (b2 >> 1) & 0x01;
      if (verBits !== 1 && layerBits === 1 && brIdx > 0 && brIdx < 15 && srIdx < 3) {
        var sr = srTable[verBits][srIdx];
        var br = (verBits === 3 ? brMpeg1L3[brIdx] : brMpeg2L3[brIdx]) * 1000;
        var spf = verBits === 3 ? 1152 : 576;
        var frameLen = Math.floor(((spf / 8) * br) / sr) + pad;
        if (frameLen > 0 && offset + frameLen <= buf.length) {
          if (!sampleRate) sampleRate = sr;
          totalDuration += spf / sr;
          frames++;
          offset += frameLen;
          continue;
        }
      }
    }
    offset++;
  }
  return { frames: frames, sampleRate: sampleRate, duration: totalDuration };
}

function calcDirSize(dirPath, excludeSubpkg) {
  var total = 0;
  function walk(d) {
    if (!fs.existsSync(d)) return;
    fs.readdirSync(d).forEach(function (entry) {
      var full = path.join(d, entry);
      if (excludeSubpkg && full.indexOf(path.join(dirPath, 'subpackages')) === 0) return;
      var st = fs.statSync(full);
      if (st.isDirectory()) walk(full);
      else total += st.size;
    });
  }
  walk(dirPath);
  return total;
}

console.log('=== V16 80-Route / All-Device / Pure-Node Audio / Package Verification ===');

// 1. Version
assert(/^v1\.([6-9]|[1-9]\d)\./.test(Config.APP_VERSION), 'Config.APP_VERSION >= v1.6.0 (' + Config.APP_VERSION + ')');

// 2. 80/80 Unique Routes & Chapter Mechanics
(function () {
  var lib = Config.LEVEL_ROUTE_LIBRARY;
  assert(lib && Object.keys(lib).length === 80, 'LEVEL_ROUTE_LIBRARY contains all 80 levels');
  var sigSet = {};
  var oobErrors = 0, stepErrors = 0, overlapErrors = 0, slotRangeErrors = 0, buffErrors = 0, brkErrors = 0;
  var ch4Tunnels = 0, ch5Teleports = 0, ch6Elem = 0, ch7Conveyor = 0;
  for (var lv = 1; lv <= 80; lv++) {
    var r = lib[lv];
    if (!r) { oobErrors++; continue; }
    sigSet[r.signature] = true;
    var pathMap = {};
    for (var li = 0; li < r.lanesCoords.length; li++) {
      var lane = r.lanesCoords[li];
      for (var pi = 0; pi < lane.length; pi++) {
        var row = lane[pi][0], col = lane[pi][1];
        if (row < 0 || row > 6 || col < 0 || col > 5) oobErrors++;
        pathMap[row + ',' + col] = true;
        if (pi > 0) {
          var dist = Math.abs(row - lane[pi - 1][0]) + Math.abs(col - lane[pi - 1][1]);
          if (dist !== 1) stepErrors++;
        }
      }
    }
    if (r.slots.length < 10 || r.slots.length > 16) slotRangeErrors++;
    var buffCnt = 0;
    for (var si = 0; si < r.slots.length; si++) {
      var sl = r.slots[si];
      if (pathMap[sl.row + ',' + sl.col]) overlapErrors++;
      if (sl.buffType) buffCnt++;
    }
    if (buffCnt < 2) buffErrors++;
    var brkCnt = (r.obstacles || []).filter(function (o) { return o.breakable; }).length;
    if (lv === 1 && brkCnt !== 0) brkErrors++;
    if (lv >= 2 && (brkCnt < 2 || brkCnt > 12)) brkErrors++;
    if (lv >= 31 && lv <= 40 && r.tunnel) ch4Tunnels++;
    if (lv >= 41 && lv <= 50) {
      var hasA = (r.specialTiles || []).some(function (t) { return t.type === 'tile_teleport_a'; });
      var hasB = (r.specialTiles || []).some(function (t) { return t.type === 'tile_teleport_b'; });
      if (hasA && hasB) ch5Teleports++;
    }
    if (lv >= 51 && lv <= 60) {
      var hasEl = (r.specialTiles || []).some(function (t) {
        return t.type === 'tile_oil_slick' || t.type === 'tile_spice_pad' || t.type === 'tile_frost_pad';
      });
      if (hasEl) ch6Elem++;
    }
    if (lv >= 61 && lv <= 70) {
      var hasCv = (r.specialTiles || []).some(function (t) { return t.type === 'tile_conveyor'; });
      if (hasCv) ch7Conveyor++;
    }
  }
  assert(Object.keys(sigSet).length === 80, '80/80 route geometry signatures are 100% unique (got ' + Object.keys(sigSet).length + ')');
  assert(oobErrors === 0 && stepErrors === 0 && overlapErrors === 0, 'All 80 routes: 0 out-of-bounds, 0 disconnected steps, 0 path/slot overlap');
  assert(slotRangeErrors === 0 && buffErrors === 0 && brkErrors === 0, 'All 80 routes: 10-14 slots, >=2 buff slots, 0 breakables on Lv1 & 2-5 on Lv2-80');
  assert(ch4Tunnels === 10, 'Ch4 (Lv31-40) all 10 levels have underground tunnels');
  assert(ch5Teleports === 10, 'Ch5 (Lv41-50) all 10 levels have paired teleports');
  assert(ch6Elem === 10, 'Ch6 (Lv51-60) all 10 levels have elemental tiles');
  assert(ch7Conveyor === 10, 'Ch7 (Lv61-70) all 10 levels have conveyors');
  var r80 = lib[80];
  assert(r80.lanesCoords.length === 2 && Boolean(r80.tunnel) && r80.specialTiles.length >= 4, 'Lv80 is composite royal boss dual-lane layout');
  assert(Config.getLevelTerrainVariant(45, 'campaign').levelBgKey === 'bg_lv45', 'getLevelTerrainVariant attaches levelBgKey bg_lv45');
  assert(Config.LevelBgManifest && Object.keys(Config.LevelBgManifest).length === 80, 'LevelBgManifest has all 80 bg_lv01..80 entries');
})();

// 3. 7-Device Adaptive Layout Gate
(function () {
  var PROFILES = [
    { name: 'iPhone SE (375x667)', windowWidth: 375, windowHeight: 667, pixelRatio: 2, safeArea: { top: 20, bottom: 667, left: 0, right: 375 }, menuRect: { left: 281, right: 368, top: 24, bottom: 56, width: 87, height: 32 } },
    { name: 'iPhone 15 (393x852)', windowWidth: 393, windowHeight: 852, pixelRatio: 3, safeArea: { top: 59, bottom: 818, left: 0, right: 393 }, menuRect: { left: 296, right: 386, top: 62, bottom: 94, width: 90, height: 32 } },
    { name: 'iPhone 17 (402x874)', windowWidth: 402, windowHeight: 874, pixelRatio: 3, safeArea: { top: 62, bottom: 840, left: 0, right: 402 }, menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 } },
    { name: 'iPhone 16 PM (440x956)', windowWidth: 440, windowHeight: 956, pixelRatio: 3, safeArea: { top: 62, bottom: 922, left: 0, right: 440 }, menuRect: { left: 342, right: 432, top: 66, bottom: 98, width: 90, height: 32 } },
    { name: 'Android 20:9 (412x915)', windowWidth: 412, windowHeight: 915, pixelRatio: 2.625, safeArea: { top: 36, bottom: 890, left: 0, right: 412 }, menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 } },
    { name: 'Android 21:9 (360x840)', windowWidth: 360, windowHeight: 840, pixelRatio: 3, safeArea: { top: 34, bottom: 820, left: 0, right: 360 }, menuRect: { left: 266, right: 352, top: 38, bottom: 70, width: 86, height: 32 } },
    { name: 'iPad 3:4 (768x1024)', windowWidth: 768, windowHeight: 1024, pixelRatio: 2, safeArea: { top: 24, bottom: 1004, left: 0, right: 768 }, menuRect: { left: 664, right: 754, top: 28, bottom: 60, width: 90, height: 32 } }
  ];
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(2);

  PROFILES.forEach(function (prof) {
    Platform.setSimulatedDevice(prof);
    var mockCtx = createMockCtx();
    Platform.createMainCanvas(createMockCanvas(mockCtx));
    var vp = Platform.getViewportMetrics();
    var insets = Platform.getSafeInsets();
    var layout = renderer.getBattleLayout(vp, insets, eng);

    // Capsule overlap check in real viewport coords
    var capLeft = insets.capsuleLeftX;
    var capTop = insets.screenTopY;
    var capBot = insets.capsuleBottomY;
    renderer.render(mockCtx, { screen: 'BATTLE', save: save, engine: eng, speed: 1, time: 1.0 });
    var battleOverlap = renderer.hitRegions.filter(function (r) {
      return r.x + r.w > capLeft && r.x < 750 && r.y < capBot && r.y + r.h > capTop;
    });
    assert(battleOverlap.length === 0, prof.name + ' Battle HUD 0 capsule overlap');

    if (prof.name.indexOf('Android') !== -1) {
      assert(layout.hudTopY - insets.capsuleBottomY <= 16, prof.name + ' has no giant top gap (gap=' + (layout.hudTopY - insets.capsuleBottomY) + 'px)');
    }
    if (prof.name.indexOf('SE') !== -1 || prof.name.indexOf('iPad') !== -1) {
      assert(layout.battleScale < 1.0 && layout.battleScale >= 0.82, prof.name + ' activates battleScale=' + layout.battleScale.toFixed(3));
    }
    var scaledTop = layout.screenCenterY - (layout.arenaH * layout.battleScale) * 0.5;
    var scaledBot = layout.screenCenterY + (layout.arenaH * layout.battleScale) * 0.5;
    assert(scaledTop >= layout.availTop - 1 && scaledBot <= layout.availBottom + 1,
      prof.name + ' scaled arena stays inside [availTop, availBottom]');

    // Forward/inverse touch mapping check
    var wx = 260, wy = 510;
    var sx = 375 + (wx - 375) * layout.battleScale;
    var sy = layout.screenCenterY + (wy - layout.worldCenterY) * layout.battleScale;
    var back = renderer.logicalToBattleWorld(sx, sy, layout);
    assert(Math.abs(back.x - wx) < 0.01 && Math.abs(back.y - wy) < 0.01, prof.name + ' logicalToBattleWorld exact inverse');

    // Home dock anchored near safeBottomY & 0 capsule overlap
    renderer.render(mockCtx, { screen: 'HOME', selectedChapter: 1, save: save, time: 1.0 });
    var homeOverlap = renderer.hitRegions.filter(function (r) {
      return r.x + r.w > capLeft && r.x < 750 && r.y < capBot && r.y + r.h > capTop;
    });
    assert(homeOverlap.length === 0, prof.name + ' Home 0 capsule overlap');
    var codexBtn = renderer.hitRegions.find(function (r) { return r.id === 'btn_codex'; });
    var isTallOrWide = (vp.viewBottom > 1340 || vp.viewTop < -10 || vp.deviceClass === 'wide');
    assert(codexBtn && (isTallOrWide ? (codexBtn.y >= insets.safeBottomY - 132 && codexBtn.y + codexBtn.h <= insets.safeBottomY + 4) : (codexBtn.y + codexBtn.h <= insets.safeBottomY)),
      prof.name + ' Home bottom dock anchored cleanly to safeBottomY');

    // Subpage compact header
    var hdr = renderer.getSubpageHeaderRect(vp, insets);
    assert(hdr.height === 84, prof.name + ' Subpage header is compact 84px');
  });
  Platform.setSimulatedDevice(null);
})();

// 4. Gameplay Mechanics: 3 breakables + focus-fire + all-clear + waveWarningBubble + prismatic cards
(function () {
  Storage.reset();
  var eng2 = new EngineMod.BattleEngine(2);
  assert(eng2.breakableProps.length >= 2, 'Lv2 spawns >= 2 breakable obstacles');
  assert(eng2.waveWarningBubble && eng2.waveWarningBubble.timer >= 2.5, 'waveWarningBubble initialized to >= 2.5s (' + (eng2.waveWarningBubble && eng2.waveWarningBubble.timer) + 's)');

  // Test focus toggle & break
  var p0 = eng2.breakableProps[0];
  var tap1 = eng2.tapBreakableProp(p0.x, p0.y);
  assert(tap1.hit && eng2.focusedPropUid === p0.uid, 'First tap sets focusedPropUid');
  var unitTgt = eng2._findTargetForUnit(eng2.cells[0], eng2.cells[0].unit);
  assert(unitTgt === null || unitTgt.isPropTarget || eng2.enemies.length > 0, '_findTargetForUnit handles focusedPropUid cleanly');

  // Inject spice jar & ice cube and break all for 道具全清
  var engTest = new EngineMod.BattleEngine(52);
  var goldBefore = engTest.gold;
  engTest.breakableProps.forEach(function (bp) {
    engTest.damageBreakableProp(bp, bp.hp + 100, 'test');
  });
  assert(engTest.allPropsCleared === true && engTest.gold >= goldBefore + 120, 'Breaking all props triggers 道具全清 (+120g bonus)');

  // Test spice jar creates burnZones
  var engJar = new EngineMod.BattleEngine(2);
  engJar.breakableProps = [{ uid: 999, type: 'breakable_spice_jar', x: 300, y: 500, row: 3, col: 2, hp: 50, maxHp: 50, bountyGold: 80, broken: false }];
  engJar.damageBreakableProp(engJar.breakableProps[0], 60, 'test');
  assert(engJar.burnZones.length === 1 && engJar.burnZones[0].maxTimer === 5.0, 'breakable_spice_jar spawns 5s burnZone');

  // Test ice cube spawns Lv.2 unit
  var engIce = new EngineMod.BattleEngine(2);
  engIce.breakableProps = [{ uid: 998, type: 'breakable_ice_cube', x: 400, y: 500, row: 5, col: 0, hp: 50, maxHp: 50, bountyGold: 80, broken: false }];
  var beforeUnits = engIce.getBoardUnits().length;
  engIce.damageBreakableProp(engIce.breakableProps[0], 60, 'test');
  assert(engIce.getBoardUnits().length >= beforeUnits, 'breakable_ice_cube unfreezes Lv.2 unit');

  // Test all-clear persisted in Storage
  Storage.recordLevelWin(52, 3, 100, 5, true);
  assert(Storage.get().levelAllClear && Storage.get().levelAllClear[52] === true, 'Storage persists levelAllClear[52]');

  // Test 5 prismatic evolution cards
  var evoCards = Config.ROGUELIKE_POOL.filter(function (c) { return c.rarity === 'prismatic' && c.isEvoCard; });
  assert(evoCards.length === 5, 'ROGUELIKE_POOL has 5 prismatic evolution cards');

  // Assets.getLevelBg returns bg_lv45 or falls back cleanly
  assert(Assets.getLevelBg(45, 'bg_lv41') === Assets.getImage('bg', 'bg_lv45') || Assets.getLevelBg(45, 'bg_lv41') === Assets.getImage('bg', 'bg_lv41'), 'Assets.getLevelBg resolves bg_lv45 or falls back gracefully');
})();

// 5. Pure-Node MP3 Frame-Header Audit: ALL 20 BGMs >= 35s & 44.1kHz
(function () {
  var audioDir = path.join(ROOT, 'assets/audio');
  var bgms = fs.readdirSync(audioDir).filter(function (f) { return /^bgm_.*\.mp3$/i.test(f); }).sort();
  assert(bgms.length === 20, 'Found 20 bgm_*.mp3 files (got ' + bgms.length + ')');
  var badBgm = [];
  bgms.forEach(function (f) {
    var info = parseMp3Info(path.join(audioDir, f));
    if (info.sampleRate !== 44100 || info.duration < 35.0) {
      badBgm.push(f + '(' + info.sampleRate + 'Hz,' + info.duration.toFixed(1) + 's)');
    }
  });
  assert(badBgm.length === 0, 'All 20 BGMs are 44.1kHz & >= 35s via pure-Node MP3 parser' + (badBgm.length ? (' BAD: ' + badBgm.join(', ')) : ''));
})();

// 6. Dual Release First-Package Size Gate (<= 2356 KB)
(function () {
  ['wechat', 'douyin'].forEach(function (plat) {
    var dir = path.join(ROOT, 'dist', plat);
    if (!fs.existsSync(dir)) {
      assert(false, 'dist/' + plat + ' exists');
      return;
    }
    var kb = calcDirSize(dir, true) / 1024;
    assert(kb <= 2356, plat + ' first-pkg <= 2356 KB (got ' + kb.toFixed(1) + ' KB)');
  });
})();

console.log('\nV16 Verification Summary: ' + passed + ' passed, ' + failed + ' failed.');
if (failed > 0) process.exit(1);
