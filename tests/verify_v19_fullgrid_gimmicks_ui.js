'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
globalThis.NightSnack = globalThis.NightSnack || {};
require(path.join(ROOT, 'js/config.js'));
require(path.join(ROOT, 'js/platform.js'));
require(path.join(ROOT, 'js/storage.js'));
require(path.join(ROOT, 'js/ad_ids.js'));
require(path.join(ROOT, 'js/ad.js'));
require(path.join(ROOT, 'js/assets.js'));
require(path.join(ROOT, 'js/audio.js'));
require(path.join(ROOT, 'js/engine.js'));
require(path.join(ROOT, 'js/render_art.js'));
require(path.join(ROOT, 'js/renderer.js'));

var NS = globalThis.NightSnack;
var Config = NS.Config;
var Platform = NS.Platform;
var Storage = NS.Storage;
var EngineMod = NS.Engine;
var Art = NS.RenderArt;
var RendererMod = NS.Renderer;

var passed = 0;
var failed = 0;
function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log('  [PASS] ' + msg);
  } else {
    failed++;
    console.error('  [FAIL] ' + msg);
  }
}

function createMockCtx(trace) {
  var noop = function () {};
  return {
    _font: 'bold 20px sans-serif',
    _fillStyle: '#FFFFFF',
    _strokeStyle: '#000000',
    get font() { return this._font; },
    set font(v) { this._font = v; },
    get fillStyle() { return this._fillStyle; },
    set fillStyle(v) { this._fillStyle = v; },
    get strokeStyle() { return this._strokeStyle; },
    set strokeStyle(v) { this._strokeStyle = v; },
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop, clip: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop,
    bezierCurveTo: noop, arc: noop, arcTo: noop, ellipse: noop, rect: noop, setLineDash: noop,
    fill: noop, stroke: noop, clearRect: noop,
    fillRect: function (x, y, w, h) { if (trace && trace.rects) trace.rects.push({ x: x, y: y, w: w, h: h }); },
    strokeRect: noop,
    drawImage: noop,
    fillText: function (txt, x, y) {
      if (trace && trace.texts) trace.texts.push({ text: String(txt), x: x, y: y, font: this._font, fill: this._fillStyle });
    },
    strokeText: function (txt, x, y) {
      if (trace && trace.strokes) trace.strokes.push({ text: String(txt), x: x, y: y, font: this._font, stroke: this._strokeStyle });
    },
    measureText: function (s) { return { width: String(s || '').length * 11 }; },
    createLinearGradient: function () { return { addColorStop: noop }; },
    createRadialGradient: function () { return { addColorStop: noop }; },
    setTransform: noop
  };
}

function createMockCanvas(ctx, w, h) {
  return {
    width: w || 750,
    height: h || 1334,
    style: {},
    getContext: function () { return ctx; }
  };
}

function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function dirSize(dir) {
  if (!fs.existsSync(dir)) return 0;
  var total = 0;
  var entries = fs.readdirSync(dir, { withFileTypes: true });
  for (var i = 0; i < entries.length; i++) {
    var full = path.join(dir, entries[i].name);
    if (entries[i].isDirectory()) total += dirSize(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

function firstPkgSize(distDir) {
  if (!fs.existsSync(distDir)) return 0;
  var total = 0;
  var entries = fs.readdirSync(distDir, { withFileTypes: true });
  for (var i = 0; i < entries.length; i++) {
    if (entries[i].name === 'subpackages') continue;
    var full = path.join(distDir, entries[i].name);
    if (entries[i].isDirectory()) total += dirSize(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

console.log('=== V19 Full-Grid Gimmicks / Slider Rail / Harmonized UI / 5-Device Verification ===');

// 1. Version & Pure IAA Compliance
assert(/^v1\.(1[0-9]|[2-9]\d)\./.test(Config.APP_VERSION), 'Config.APP_VERSION >= v1.10.0 (' + Config.APP_VERSION + ')');
assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');

// 2. Full-Grid Density (>=90%, empty <= 4) & Breakables (>=5 on Lv.2..80) & 80/80 unique routes
(function () {
  var lib = Config.LEVEL_ROUTE_LIBRARY;
  var sigs = {};
  var minFill = 1;
  var maxEmpty = 0;
  var minBrk2 = 99;
  var vaultLevels = 0;
  var railLevels = 0;
  for (var lv = 1; lv <= 80; lv++) {
    var r = lib[lv];
    sigs[r.signature] = true;
    var pathSet = {};
    for (var pi = 0; pi < r.pathCells.length; pi++) pathSet[r.pathCells[pi][0] + ',' + r.pathCells[pi][1]] = true;
    var occ = {};
    for (var si = 0; si < r.slots.length; si++) occ[r.slots[si].row + ',' + r.slots[si].col] = true;
    if (r.sliderRail && r.sliderRail.nodes) {
      railLevels++;
      for (var ni = 0; ni < r.sliderRail.nodes.length; ni++) occ[r.sliderRail.nodes[ni][0] + ',' + r.sliderRail.nodes[ni][1]] = true;
    }
    var brkCnt = 0;
    var hasVault = false;
    for (var oi = 0; oi < (r.obstacles || []).length; oi++) {
      var ob = r.obstacles[oi];
      if (ob.breakable) brkCnt++;
      if (ob.type === 'breakable_vault') hasVault = true;
      if (typeof ob.row === 'number' && typeof ob.col === 'number') occ[ob.row + ',' + ob.col] = true;
    }
    if (hasVault) vaultLevels++;
    var nonPath = 42 - Object.keys(pathSet).length;
    var occCnt = Object.keys(occ).length;
    var fill = occCnt / Math.max(1, nonPath);
    var empty = nonPath - occCnt;
    if (fill < minFill) minFill = fill;
    if (empty > maxEmpty) maxEmpty = empty;
    if (lv >= 2 && brkCnt < minBrk2) minBrk2 = brkCnt;
  }
  assert(Object.keys(sigs).length === 80, 'All 80 levels have 80/80 unique route signatures');
  assert(minFill >= 0.90 && maxEmpty <= 4, 'All 80 levels achieve >=90% non-path grid fill (min=' + (minFill * 100).toFixed(1) + '%, maxEmpty=' + maxEmpty + ')');
  assert(minBrk2 >= 5, 'Lv.2..80 all have >=5 breakable obstacles (min=' + minBrk2 + ')');
  assert(vaultLevels >= 70 && railLevels >= 20, 'breakable_vault (' + vaultLevels + ' lvs) & sliderRail (' + railLevels + ' lvs) spread across campaign');
})();

// 3. Chapter 1 (Lv.1..10) Early Gimmicks Cadence & Zero-Error Runtime
(function () {
  var lib = Config.LEVEL_ROUTE_LIBRARY;
  var hasDualCh1 = false, hasPortalCh1 = false, hasRailCh1 = false, hasTunnelCh1 = false, hasConveyorCh1 = false;
  var ch1RuntimeOk = true;
  for (var lv = 1; lv <= 10; lv++) {
    var r = lib[lv];
    if (r.lanes.length >= 2) hasDualCh1 = true;
    if ((r.specialTiles || []).some(function (t) { return t.type === 'tile_teleport_a'; }) &&
        (r.specialTiles || []).some(function (t) { return t.type === 'tile_teleport_b'; })) hasPortalCh1 = true;
    if (r.sliderRail && r.sliderRail.nodes && r.sliderRail.nodes.length >= 2) hasRailCh1 = true;
    if (r.tunnel) hasTunnelCh1 = true;
    if ((r.specialTiles || []).some(function (t) { return t.type === 'tile_conveyor'; })) hasConveyorCh1 = true;
    try {
      var eng = new EngineMod.BattleEngine(lv, { mode: 'campaign' });
      eng.phase = 'PLAYING';
      eng.update(0.1);
    } catch (e) {
      ch1RuntimeOk = false;
    }
  }
  assert(hasDualCh1 && hasPortalCh1 && hasRailCh1 && hasTunnelCh1 && hasConveyorCh1,
    'Chapter 1 (Lv.1..10) showcases Dual-Lane, Teleport Portal, Slider Rail, Tunnel, and Conveyor');
  assert(ch1RuntimeOk, 'All Chapter 1 levels (Lv.1..10) instantiate and tick cleanly');
})();

// 4. Slider Rail Unit Test (sliding between nodes + +15% aspd bonus) & breakable_vault (+160g)
(function () {
  var eng = new EngineMod.BattleEngine(6, { mode: 'campaign' });
  eng.phase = 'PLAYING';
  assert(Boolean(eng.sliderRail && eng.sliderRail.nodes.length >= 2), 'Lv.6 initializes sliderRail (' + (eng.sliderRail ? eng.sliderRail.nodes.length : 0) + ' nodes)');
  var sliderCell = eng.cells[eng.sliderRail.cellIndex];
  assert(Boolean(sliderCell && sliderCell.isSlider && sliderCell.unlocked), 'Slider rail cell is unlocked and flagged isSlider=true');

  // Place hero on slider cell & normal non-buff cell, compare lastAspdMult
  var normalCell = eng.cells.find(function (c) { return !c.isSlider && !c.buffType && c.unlocked; });
  eng.cells.forEach(function (c) { c.unit = null; });
  eng._placeUnit(sliderCell.index, 'food_01', 1, false);
  eng._placeUnit(normalCell.index, 'food_01', 1, false);
  eng.update(0.05);
  var sliderAspd = sliderCell.unit.lastAspdMult;
  var normalAspd = normalCell.unit.lastAspdMult;
  assert(Math.abs((sliderAspd - normalAspd) - 0.15) < 0.001, 'Slider rail grants exact +15% attack speed bonus (' + sliderAspd.toFixed(2) + ' vs ' + normalAspd.toFixed(2) + ')');

  // Slide carriage to a different rail node
  var targetNode = eng.sliderRail.activeIndex === 0 ? 1 : 0;
  var expectedPos = eng.sliderRail.nodes[targetNode];
  var res = eng.slideRailTo(targetNode);
  assert(res.ok && res.moved && sliderCell.row === expectedPos[0] && sliderCell.col === expectedPos[1] && eng.sliderRail.activeIndex === targetNode,
    'slideRailTo moves hero freely to node ' + targetNode + ' (' + expectedPos[0] + ',' + expectedPos[1] + ')');

  // Break a breakable_vault prop
  var vault = eng.breakableProps.find(function (p) { return p.type === 'breakable_vault'; });
  assert(Boolean(vault), 'Lv.6 contains breakable_vault golden treasure chest');
  var goldBefore = eng.gold;
  eng.damageBreakableProp(vault, vault.hp + 50, 'tap');
  assert(vault.broken && eng.gold >= goldBefore + 160, 'Breaking breakable_vault grants +160 gold (' + (eng.gold - goldBefore) + ')');
})();

// 5. Zero Coin Emoji Mojibake ('🪙') across renderer.js & render_art.js + Art.drawCoinLabel API
(function () {
  var rSrc = fs.readFileSync(path.join(ROOT, 'js/renderer.js'), 'utf8');
  var aSrc = fs.readFileSync(path.join(ROOT, 'js/render_art.js'), 'utf8');
  var coinChar = '\uD83E\uDE99';
  assert(rSrc.indexOf(coinChar) === -1 && aSrc.indexOf(coinChar) === -1, 'Zero coin emoji characters remain in js/renderer.js & js/render_art.js');
  var tr = { texts: [], strokes: [] };
  var w = Art.drawCoinLabel(createMockCtx(tr), '128', 200, 100, { prefix: '金币：' });
  assert(typeof Art.drawCoinLabel === 'function' && w > 40 && tr.texts.some(function (t) { return t.text === '128'; }),
    'Art.drawCoinLabel renders icon + stroked number cleanly');
})();

// 6. Pause Modal Redesign + Harmonized Settings & Name Modals
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  eng.phase = 'PLAYING';

  Platform.setSimulatedDevice(null);
  renderer.render(createMockCtx(), { screen: 'BATTLE', engine: eng, save: save, pauseOpen: true, time: 1.0 });
  var pHits = renderer.hitRegions.slice();
  var hRes = pHits.find(function (h) { return h.id === 'btn_pause_resume'; });
  var hRet = pHits.find(function (h) { return h.id === 'btn_pause_retry'; });
  var hSet = pHits.find(function (h) { return h.id === 'btn_pause_settings'; });
  var hTut = pHits.find(function (h) { return h.id === 'btn_replay_tutorial'; });
  var hHom = pHits.find(function (h) { return h.id === 'btn_pause_home'; });
  assert(Boolean(hRes && hRet && hSet && hTut && hHom), 'Pause modal exposes all 5 core action buttons');
  assert(hRes.h >= 80 && hRes.w >= 400, 'Pause primary CTA is large (' + hRes.w + 'x' + hRes.h + ')');
  assert(
    hRet.w === hSet.w && hRet.h === hSet.h && hTut.w === hHom.w && hTut.h === hHom.h &&
    hRet.w === hTut.w && hRet.h === hTut.h && hRet.h >= 86 &&
    hRet.y === hSet.y && hTut.y === hHom.y &&
    hRet.x >= 156 && hSet.x + hSet.w <= 594,
    'Pause 2x2 action matrix has equal card sizes (' + hRet.w + 'x' + hRet.h + ') strictly inside SCROLL_INNER'
  );

  var sTrace = { texts: [], strokes: [] };
  renderer.render(createMockCtx(sTrace), { screen: 'HOME', save: save, settingsOpen: true, time: 1.0 });
  var sClose = renderer.hitRegions.find(function (h) { return h.id === 'btn_set_close'; });
  var sMusic = renderer.hitRegions.find(function (h) { return h.id === 'btn_set_music'; });
  assert(sClose && sClose.h >= 72 && sMusic && sMusic.h >= 72 && sTrace.texts.some(function (t) { return t.text.indexOf(Config.APP_VERSION) !== -1; }),
    'Settings modal buttons >= 72px & displays 当前版本：' + Config.APP_VERSION);
})();

// 7. All 5 Device Classes: Home Elastic Layout (TOP_GAP, BOT_GAP, Flush Dock, Chapter Stars <= 30) & Bidirectional Battle Layout
(function () {
  Storage.reset();
  var save = Storage.get();
  // Fill all 80 levels with 3 stars = 240 total stars to verify chapter star cap (30/30, NEVER 240/30!)
  save.unlockedLevel = 80;
  for (var lv = 1; lv <= 80; lv++) save.levelStars[lv] = 3;

  assert(Storage.getTotalStars() === 240 && Storage.getChapterStars(1) === 30 && Storage.getChapterStars(8) === 30,
    'Storage.getChapterStars(ch) computes exact per-chapter stars (30/30, not 240/30)');

  var profiles = [
    { name: 'iPhone SE 16:9 (375x667)', windowWidth: 375, windowHeight: 667, pixelRatio: 2, safeArea: { top: 20, bottom: 667, left: 0, right: 375 }, menuRect: { left: 281, right: 368, top: 24, bottom: 56, width: 87, height: 32 } },
    { name: 'iPhone 17 19.56:9 (402x874)', windowWidth: 402, windowHeight: 874, pixelRatio: 3, safeArea: { top: 62, bottom: 840, left: 0, right: 402 }, menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 } },
    { name: 'Android 20:9 (412x915)', windowWidth: 412, windowHeight: 915, pixelRatio: 2.625, safeArea: { top: 36, bottom: 890, left: 0, right: 412 }, menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 } },
    { name: 'Android 21:9 (360x840)', windowWidth: 360, windowHeight: 840, pixelRatio: 3, safeArea: { top: 34, bottom: 820, left: 0, right: 360 }, menuRect: { left: 266, right: 352, top: 38, bottom: 70, width: 86, height: 32 } },
    { name: 'Foldable/iPad 3:4 (768x1024)', windowWidth: 768, windowHeight: 1024, pixelRatio: 2, safeArea: { top: 24, bottom: 1004, left: 0, right: 768 }, menuRect: null }
  ];

  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(6, { mode: 'campaign' });
  eng.phase = 'PLAYING';

  for (var pi = 0; pi < profiles.length; pi++) {
    var prof = profiles[pi];
    Platform.setSimulatedDevice(prof);
    var hTrace = { rects: [], texts: [], strokes: [] };
    var hCtx = createMockCtx(hTrace);
    Platform.createMainCanvas(createMockCanvas(hCtx, prof.windowWidth, prof.windowHeight));
    var vp = Platform.getViewportMetrics();
    var ins = Platform.getSafeInsets();
    var hl = renderer.computeHomeLayout(vp, ins);

    assert(hl.topGap >= 10 && hl.topGap <= 42 && hl.botGap >= 14 && hl.botGap <= 34 && hl.stageScale >= 0.86 && hl.stageScale <= 1.16,
      prof.name + ' Home gaps & scale valid (TOP_GAP=' + hl.topGap + ', BOT_GAP=' + hl.botGap + ', stageScale=' + hl.stageScale.toFixed(2) + ')');
    assert(Math.abs((hl.dockY + hl.dockH) - Math.round(hl.safeBottomY)) <= 1,
      prof.name + ' Home Dock strictly flush to safeBottomY (' + (hl.dockY + hl.dockH) + ' vs ' + Math.round(hl.safeBottomY) + ')');

    renderer.render(hCtx, {
      screen: 'HOME', save: save, selectedChapter: 1, time: 1.2,
      chefSpeech: { text: '点击滑轨可以拖动美食英雄支援两路！', timer: 3.0 }
    });
    var hits = renderer.hitRegions.slice();
    var ov = [];
    for (var i = 0; i < hits.length; i++) {
      for (var j = i + 1; j < hits.length; j++) {
        if (aabbOverlap(hits[i], hits[j])) ov.push(hits[i].id + '<->' + hits[j].id);
      }
    }
    var capBad = ins.hasCapsule ? hits.filter(function (r) {
      return r.x + r.w > ins.capsuleLeftX && r.x < 750 && r.y < ins.capsuleBottomY && r.y + r.h > ins.screenTopY;
    }) : [];
    assert(ov.length === 0 && capBad.length === 0, prof.name + ' Home 0 AABB/capsule overlap (' + ov.join(',') + ')');

    var hasStarOverflow = hTrace.texts.some(function (t) { return t.text.indexOf('240 / 30') !== -1; });
    var hasChapterStarOk = hTrace.texts.some(function (t) { return t.text.indexOf('30 / 30') !== -1; });
    assert(!hasStarOverflow && hasChapterStarOk, prof.name + ' Home chapter star bar shows 本章 ★ 30 / 30 (zero 240/30 overflow)');

    // Dock text clearance (>= 16px bottom margin)
    var codexTxt = hTrace.texts.find(function (t) { return t.text === '图鉴'; });
    assert(codexTxt && (hl.dockY + hl.dockH) - (codexTxt.y + 11) >= 16,
      prof.name + ' Home Dock text bottom margin >= 16px (' + (codexTxt ? ((hl.dockY + hl.dockH) - (codexTxt.y + 11)) : -1) + 'px)');

    // Battle layout check
    var bl = renderer.getBattleLayout(vp, ins, eng);
    var gap = bl.dockTopY - bl.snackBottomScreenY;
    var topClear = (bl.screenCenterY - (bl.arenaH * bl.battleScale) * 0.5) >= bl.availTop - 2;
    assert(topClear && gap >= 66 && gap <= 92 && bl.battleScale >= 0.84 && bl.battleScale <= 1.14,
      prof.name + ' Battle bidirectional scale=' + bl.battleScale.toFixed(2) + ', 0 clip, snack-to-dock gap=' + gap.toFixed(1) + 'px');

    // Exact inverse touch mapping check
    var testW = renderer.logicalToBattleWorld(375, bl.screenCenterY, bl);
    assert(Math.abs(testW.x - 375) < 0.01 && Math.abs(testW.y - bl.worldCenterY) < 0.01,
      prof.name + ' logicalToBattleWorld inverse exact at battleScale=' + bl.battleScale.toFixed(2));
  }
  Platform.setSimulatedDevice(null);
})();

// 8. 80 Level BGs + Dual Red Lines (First Pkg <= 2356 KB, Total Pkg <= 28 MB)
(function () {
  var bgMissing = 0;
  for (var lv = 1; lv <= 80; lv++) {
    var key = 'bg_lv' + (lv < 10 ? ('0' + lv) : String(lv));
    if (!Config.AssetManifest.bg[key] || !fs.existsSync(path.join(ROOT, Config.AssetManifest.bg[key]))) bgMissing++;
  }
  assert(bgMissing === 0, 'All 80 per-level backgrounds (bg_lv01..bg_lv80) registered and present on disk');

  var wxFirstKB = firstPkgSize(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttFirstKB = firstPkgSize(path.join(ROOT, 'dist/douyin')) / 1024;
  var wxTotalMB = dirSize(path.join(ROOT, 'dist/wechat')) / (1024 * 1024);
  var ttTotalMB = dirSize(path.join(ROOT, 'dist/douyin')) / (1024 * 1024);
  assert(wxFirstKB > 0 && wxFirstKB <= 2356 && ttFirstKB > 0 && ttFirstKB <= 2356,
    'WeChat (' + wxFirstKB.toFixed(1) + ' KB) & Douyin (' + ttFirstKB.toFixed(1) + ' KB) first packages <= 2356 KB');
  assert(wxTotalMB > 0 && wxTotalMB <= 28 && ttTotalMB > 0 && ttTotalMB <= 28,
    'WeChat (' + wxTotalMB.toFixed(2) + ' MB) & Douyin (' + ttTotalMB.toFixed(2) + ' MB) total packages <= 28 MB');
})();

// 9. v1.10.0 Perfection Polish Assertions
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  eng.phase = 'PLAYING';

  // 9.1 Default Home speech bubble single-line, zero full-width quotes, 0 overlap with theme/settings/name plaque
  var bTrace = { rects: [], texts: [], strokes: [] };
  var bCtx = createMockCtx(bTrace);
  Platform.setSimulatedDevice({
    name: 'iPhone 17 (402x874)',
    windowWidth: 402, windowHeight: 874, pixelRatio: 3,
    safeArea: { top: 62, bottom: 840, left: 0, right: 402 },
    menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 }
  });
  Platform.createMainCanvas(createMockCanvas(bCtx, 402, 874));
  renderer.render(bCtx, { screen: 'HOME', save: save, selectedChapter: 1, time: 1.0 });
  var br = renderer._lastHomeBubbleRect;
  var bubBox = br ? { x: br.bx, y: br.by, w: br.tw, h: br.bh } : null;
  var hTheme = renderer.hitRegions.find(function (h) { return h.id === 'btn_home_theme'; });
  var hSet = renderer.hitRegions.find(function (h) { return h.id === 'btn_settings'; });
  var hPlaq = renderer.hitRegions.find(function (h) { return h.id === 'btn_home_name_plaque'; });
  assert(Boolean(br && br.lines && br.lines.length === 1 && br.lines[0] === '点我查看厨房攻略~' && br.lines[0].indexOf('\u201C') === -1 && br.lines[0].indexOf('\u201D') === -1),
    'v1.10 Default Home speech bubble is single-line without full-width quotes: ' + JSON.stringify(br && br.lines));
  assert(Boolean(bubBox && hTheme && hSet && hPlaq && !aabbOverlap(bubBox, hTheme) && !aabbOverlap(bubBox, hSet) && !aabbOverlap(bubBox, hPlaq)),
    'v1.10 Default Home speech bubble has 0 overlap with btn_home_theme, btn_settings, btn_home_name_plaque');
  assert(Boolean(hTheme && hTheme.x === 22 && hTheme.w === 96 && hTheme.h === 38),
    'v1.10 btn_home_theme moved to upper-left stage safe zone (x=22)');

  // 9.2 5-device Home Zone B voids tightened
  var stageProfs = [
    { name: 'SE 16:9', windowWidth: 375, windowHeight: 667, pixelRatio: 2, safeArea: { top: 20, bottom: 667, left: 0, right: 375 }, menuRect: { left: 281, right: 368, top: 24, bottom: 56, width: 87, height: 32 }, maxTop: 115 },
    { name: 'iPhone 17', windowWidth: 402, windowHeight: 874, pixelRatio: 3, safeArea: { top: 62, bottom: 840, left: 0, right: 402 }, menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 }, maxTop: 96 },
    { name: 'Android 20:9', windowWidth: 412, windowHeight: 915, pixelRatio: 2.625, safeArea: { top: 36, bottom: 890, left: 0, right: 412 }, menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 }, maxTop: 115 },
    { name: 'Android 21:9', windowWidth: 360, windowHeight: 840, pixelRatio: 3, safeArea: { top: 34, bottom: 820, left: 0, right: 360 }, menuRect: { left: 266, right: 352, top: 38, bottom: 70, width: 86, height: 32 }, maxTop: 115 },
    { name: 'iPad 3:4', windowWidth: 768, windowHeight: 1024, pixelRatio: 2, safeArea: { top: 24, bottom: 1004, left: 0, right: 768 }, menuRect: null, maxTop: 115 }
  ];
  for (var si = 0; si < stageProfs.length; si++) {
    var sp = stageProfs[si];
    Platform.setSimulatedDevice(sp);
    Platform.createMainCanvas(createMockCanvas(createMockCtx(), sp.windowWidth, sp.windowHeight));
    renderer.render(createMockCtx(), { screen: 'HOME', save: save, selectedChapter: 1, time: 1.0 });
    var sm = renderer._lastHomeStageMetrics;
    assert(Boolean(sm && sm.topVoid <= sp.maxTop && sm.botVoid <= 80),
      'v1.10 ' + sp.name + ' Home Zone B voids tightened (top=' + (sm && sm.topVoid) + '<=' + sp.maxTop + ', bot=' + (sm && sm.botVoid) + '<=80)');
  }

  // 9.3 Compact pause modal + vector icon helper
  Platform.setSimulatedDevice(null);
  renderer.render(createMockCtx(), { screen: 'BATTLE', engine: eng, save: save, pauseOpen: true, time: 1.0 });
  var pRect = renderer._lastPauseScrollRect;
  var hLastRow = renderer.hitRegions.find(function (h) { return h.id === 'btn_pause_home'; });
  var pBottomMargin = (pRect && hLastRow) ? ((pRect.y + pRect.h) - (hLastRow.y + hLastRow.h)) : -1;
  assert(Boolean(pRect && pRect.h <= 600 && pBottomMargin >= 54 && pBottomMargin <= 72 && typeof Art.drawUiVectorIcon === 'function'),
    'v1.10 Pause scroll compact (h=' + (pRect && pRect.h) + ', bottomMargin=' + pBottomMargin + 'px) & Art.drawUiVectorIcon exported');

  // 9.4 Obstacle plaque width 88 <= 90 without pulse + 9px hero skill bar
  var artSrc = fs.readFileSync(path.join(ROOT, 'js/render_art.js'), 'utf8');
  assert(/barW = 58, barH = 9/.test(artSrc), 'v1.10 drawFoodUnit hero skill bar height upgraded to 9px');
  assert(/fillRoundRect\(ctx, cx - 44, cy \+ 21, 88, 22/.test(artSrc) && !/112, 24/.test(artSrc) && /cy \+ 32, 'bold 16px sans-serif'/.test(artSrc),
    'v1.10 drawBreakableProp bottom plaque shrunk to static 88x22 (<=90px, zero adjacent overlap)');

  // 9.5 20:9 Simulator unclamped capsuleTopY & real DOM touch mapping
  Platform.setSimulatedDevice({
    name: 'Sim 20:9 (360x800)',
    windowWidth: 360, windowHeight: 800, pixelRatio: 3,
    safeArea: { top: 34, bottom: 780, left: 0, right: 360 },
    menuRect: { left: 266, right: 352, top: 38, bottom: 70, width: 86, height: 32 }
  });
  var domCanvas = {
    nodeType: 1,
    width: 750, height: 1334, style: {},
    getContext: function () { return createMockCtx(); },
    getBoundingClientRect: function () { return { left: 420, top: 56, width: 340, height: 755 }; }
  };
  var helper = Platform.createMainCanvas(domCanvas);
  var simIns = Platform.getSafeInsets();
  var mapped = helper.screenToLogical(420 + 170, 56 + 377.5);
  assert(typeof simIns.capsuleTopY === 'number' && simIns.capsuleTopY < 0,
    'v1.10 20:9 simulator exposes unclamped capsuleTopY (' + simIns.capsuleTopY + ' < 0)');
  assert(Math.abs(mapped.x - 375) < 0.5 && Math.abs(mapped.y - 667) < 0.5,
    'v1.10 20:9 DOM canvas touch inverse maps center accurately (' + mapped.x.toFixed(2) + ',' + mapped.y.toFixed(2) + ')');
  Platform.setSimulatedDevice(null);

  // 9.6 First-package slimming <= 1950 KB & total package <= 25 MB
  var wxFKB = firstPkgSize(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttFKB = firstPkgSize(path.join(ROOT, 'dist/douyin')) / 1024;
  var wxTMB = dirSize(path.join(ROOT, 'dist/wechat')) / (1024 * 1024);
  var ttTMB = dirSize(path.join(ROOT, 'dist/douyin')) / (1024 * 1024);
  assert(wxFKB > 0 && wxFKB <= 1950 && ttFKB > 0 && ttFKB <= 1950,
    'v1.10 WeChat (' + wxFKB.toFixed(1) + ' KB) & Douyin (' + ttFKB.toFixed(1) + ' KB) first packages <= 1950 KB');
  assert(wxTMB > 0 && wxTMB <= 25 && ttTMB > 0 && ttTMB <= 25,
    'v1.10 WeChat (' + wxTMB.toFixed(2) + ' MB) & Douyin (' + ttTMB.toFixed(2) + ' MB) total packages <= 25 MB');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
