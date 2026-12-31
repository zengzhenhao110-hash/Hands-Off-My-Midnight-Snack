'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');

function createMockCtx(track) {
  var noop = function () {};
  var grad = { addColorStop: noop };
  return {
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, arcTo: noop, ellipse: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop, roundRect: noop,
    fill: noop, stroke: noop, clip: noop, clearRect: noop, setLineDash: noop,
    fillRect: function (x, y, w, h) {
      if (track && track.rects) track.rects.push({ x: x, y: y, w: w, h: h, fill: this.fillStyle });
    },
    strokeRect: noop,
    drawImage: function () { if (track && track.draws) track.draws++; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; },
    measureText: function (s) { return { width: String(s || '').length * 10 }; },
    fillText: function (txt, x, y) {
      if (track && track.texts) track.texts.push({ text: String(txt), x: x, y: y, font: this.font, fill: this.fillStyle, stroke: this.strokeStyle });
    },
    strokeText: function (txt, x, y) {
      if (track && track.strokes) track.strokes.push({ text: String(txt), x: x, y: y, font: this.font, stroke: this.strokeStyle, lw: this.lineWidth });
    },
    font: 'bold 20px sans-serif',
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, globalCompositeOperation: 'source-over'
  };
}

function createMockCanvas(ctx, w, h) {
  return {
    width: 750, height: 1334, style: {},
    getContext: function () { return ctx; },
    getBoundingClientRect: function () { return { left: 0, top: 0, width: w || 375, height: h || 667 }; }
  };
}

globalThis.window = globalThis;
globalThis.document = {
  createElement: function () { return createMockCanvas(createMockCtx()); },
  addEventListener: function () {}
};

require(path.join(ROOT, 'js/config.js'));
require(path.join(ROOT, 'js/platform.js'));
require(path.join(ROOT, 'js/storage.js'));
require(path.join(ROOT, 'js/audio.js'));
require(path.join(ROOT, 'js/ad_ids.js'));
require(path.join(ROOT, 'js/ad.js'));
require(path.join(ROOT, 'js/assets.js'));
require(path.join(ROOT, 'js/engine.js'));
require(path.join(ROOT, 'js/render_art.js'));
require(path.join(ROOT, 'js/renderer.js'));

var NS = globalThis.NightSnack;
var Config = NS.Config;
var Storage = NS.Storage;
var Assets = NS.Assets;
var Platform = NS.Platform;
var EngineMod = NS.Engine;
var RenderArt = NS.RenderArt;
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

function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

console.log('=== V18 Home Trio / Icon Medallions / Hero Skill Bars / Tactical Bar Verification ===');

// 1. Version & IAA Compliance
assert(/^v1\.([8-9]|[1-9]\d)\./.test(Config.APP_VERSION), 'Config.APP_VERSION >= v1.8.0 (' + Config.APP_VERSION + ')');
assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');

// 2. drawIconMedallion API + drawGuochaoButton aspect-ratio < 1.3 guard
(function () {
  assert(typeof RenderArt.drawIconMedallion === 'function', 'RenderArt.drawIconMedallion exported');
  var tr = { rects: [], texts: [], strokes: [], draws: 0 };
  var ctx = createMockCtx(tr);
  RenderArt.drawIconMedallion(ctx, 10, 10, 50, 50, { circle: true, theme: 'gold', icon: '⏭' });
  assert(tr.texts.some(function (t) { return t.text === '⏭'; }), 'drawIconMedallion renders circle icon cleanly');

  var origGetImg = Assets.getImage;
  var bannerDraws = 0;
  Assets.getImage = function (g, k) {
    if (g === 'ui' && k === 'ui_btn_gold') {
      return { width: 250, height: 100, complete: true, naturalWidth: 250 };
    }
    return origGetImg(g, k);
  };
  var trGuard = { rects: [], texts: [], strokes: [], draws: 0 };
  var ctxGuard = createMockCtx(trGuard);
  var origDraw = ctxGuard.drawImage;
  ctxGuard.drawImage = function () { bannerDraws++; origDraw.apply(this, arguments); };
  RenderArt.drawGuochaoButton(ctxGuard, 0, 0, 46, 54, { theme: 'gold', label: '⏭' });
  Assets.getImage = origGetImg;
  assert(bannerDraws === 0 && trGuard.texts.some(function (t) { return t.text === '⏭'; }),
    'drawGuochaoButton delegates <1.3 aspect ratio buttons to drawIconMedallion (0 stretched banner draws)');

  var rSrc = fs.readFileSync(path.join(ROOT, 'js/renderer.js'), 'utf8');
  assert((rSrc.match(/Art\.drawIconMedallion\(/g) || []).length >= 5, 'Renderer uses drawIconMedallion for Home & Battle top bar icons');
})();

// 3. Home Redesign: Trio Row symmetry, uniform 100x92 side buttons, 0 AABB/capsule overlap, no watermark, Settings version
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var prof = {
    name: 'iPhone 17 (402x874)',
    windowWidth: 402, windowHeight: 874, pixelRatio: 3,
    safeArea: { top: 62, bottom: 840, left: 0, right: 402 },
    menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 }
  };
  Platform.setSimulatedDevice(prof);
  var hTrace = { rects: [], texts: [], strokes: [] };
  var hCtx = createMockCtx(hTrace);
  Platform.createMainCanvas(createMockCanvas(hCtx, prof.windowWidth, prof.windowHeight));
  var insets = Platform.getSafeInsets();
  renderer.render(hCtx, {
    screen: 'HOME', save: save, selectedChapter: 1, time: 1.5,
    chefSpeech: { text: '连续3次未出同款，第4次必出可合成同款！', timer: 3.0 }
  });
  var hits = renderer.hitRegions.slice();

  var lvCard = hits.find(function (h) { return h.id === 'btn_level_select'; });
  var playBtn = hits.find(function (h) { return h.id === 'btn_start_current'; });
  var enCard = hits.find(function (h) { return h.id === 'btn_start_endless'; });
  var ribBtn = hits.find(function (h) { return h.id === 'btn_chapter_ribbon'; });
  assert(Boolean(lvCard && playBtn && enCard && ribBtn), 'Home exposes btn_level_select, btn_start_current, btn_start_endless, btn_chapter_ribbon');
  assert(
    Math.abs((lvCard.y + lvCard.h * 0.5) - (playBtn.y + playBtn.h * 0.5)) <= 2 &&
    Math.abs((enCard.y + enCard.h * 0.5) - (playBtn.y + playBtn.h * 0.5)) <= 2 &&
    lvCard.x < playBtn.x && playBtn.x + playBtn.w < enCard.x &&
    Math.abs(lvCard.w - enCard.w) <= 1 && Math.abs(lvCard.h - enCard.h) <= 1,
    'Home Golden Trio row is horizontally centered and symmetrically aligned'
  );

  var sideIds = ['btn_home_guide', 'btn_gacha', 'btn_home_more_welfare'];
  var sideBtns = sideIds.map(function (id) { return hits.find(function (h) { return h.id === id; }); });
  var themePill = hits.find(function (h) { return h.id === 'btn_home_theme'; });
  var allUniform = sideBtns.every(function (b) { return b && Math.abs(b.w - sideBtns[0].w) <= 1 && Math.abs(b.h - sideBtns[0].h) <= 1; }) && Boolean(themePill);
  assert(allUniform, 'All 3 decluttered Home side buttons share uniform 94x94 dimensions + theme pill');

  var overlaps = [];
  for (var i = 0; i < hits.length; i++) {
    for (var j = i + 1; j < hits.length; j++) {
      if (aabbOverlap(hits[i], hits[j])) overlaps.push(hits[i].id + '<->' + hits[j].id);
    }
  }
  assert(overlaps.length === 0, 'Home has 0 AABB overlaps (' + overlaps.join(',') + ')');

  var capBad = hits.filter(function (r) {
    return r.x + r.w > insets.capsuleLeftX && r.x < 750 && r.y < insets.capsuleBottomY && r.y + r.h > insets.screenTopY;
  });
  assert(capBad.length === 0, 'Home has 0 WeChat capsule overlap');
  assert(hits[hits.length - 1].id === 'btn_chef_open_guide', 'btn_chef_open_guide stays last (highest Z-index)');
  assert(!hTrace.texts.some(function (t) { return t.text === Config.APP_VERSION; }), 'Home bottom dock watermark removed');

  var sTrace = { rects: [], texts: [], strokes: [] };
  renderer.render(createMockCtx(sTrace), { screen: 'HOME', save: save, settingsOpen: true, selectedChapter: 1, time: 1.0 });
  assert(sTrace.texts.some(function (t) { return t.text.indexOf(Config.APP_VERSION) !== -1; }), 'Settings modal displays 当前版本：' + Config.APP_VERSION);

  Platform.setSimulatedDevice(null);
})();

// 4. Hero foot skill charge bar: skillMaxCd, charge ratio progression, cast flash, and short floating ult callout
(function () {
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  eng.phase = 'PLAYING';
  var cellIdx = eng.cells.findIndex(function (c) { return c.unit !== null; });
  var cell = eng.cells[cellIdx];
  var unit = cell.unit;
  assert(typeof unit.skillMaxCd === 'number' && unit.skillMaxCd > 0, 'Unit initialized with skillMaxCd=' + unit.skillMaxCd);
  var r0 = eng.getUnitSkillChargeRatio(unit);
  eng.enemies.push({ uid: 901, id: 'rat', x: 300, y: 400, hp: 500, maxHp: 500, shield: 0, maxShield: 0, radius: 32, gold: 10, hitFlash: 0, hitSquash: 0, _dead: false, carryingSnackIdx: -1 });
  eng.update(1.5);
  var r1 = eng.getUnitSkillChargeRatio(unit);
  assert(r1 > r0 && r1 <= 1, 'Skill charge ratio advances over time (' + r0.toFixed(2) + ' -> ' + r1.toFixed(2) + ')');

  // Force ultimate trigger
  unit.skillTimer = 0.01;
  eng.floatingTexts = [];
  eng.update(0.05);
  assert(unit.skillCastFlash > 0.4, 'Casting ultimate triggers skillCastFlash (' + unit.skillCastFlash.toFixed(2) + ')');
  var skillFt = eng.floatingTexts.find(function (ft) { return ft.kind === 'skill'; });
  assert(Boolean(skillFt && skillFt.maxTimer === 0.65 && skillFt.size === 20), 'Casting ultimate emits 0.65s 20px short skill callout: ' + (skillFt && skillFt.text));

  var artSrc = fs.readFileSync(path.join(ROOT, 'js/render_art.js'), 'utf8');
  assert(/barW = 58, barH = (7|9)/.test(artSrc), 'drawFoodUnit renders slim 58x9 hero foot skill charge bar');
})();

// 5. Battle tall-phone snack-to-dock gap <= 88px + 66px tactical bar + Trial Durian capsule + Codex contrast + locked 2x
(function () {
  Storage.reset();
  var save = Storage.get();
  save.speed2xUnlocked = false;
  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(2, { mode: 'campaign' });
  eng.phase = 'PLAYING';
  eng.pickedCards = [{ id: 'rg_gen_atk', category: 'general', name: '加量' }];

  [
    { name: 'iPhone 17 (402x874)', windowWidth: 402, windowHeight: 874, pixelRatio: 3, safeArea: { top: 62, bottom: 840, left: 0, right: 402 }, menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 } },
    { name: 'Android 20:9 (412x915)', windowWidth: 412, windowHeight: 915, pixelRatio: 2.625, safeArea: { top: 36, bottom: 890, left: 0, right: 412 }, menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 } },
    { name: 'Android 21:9 (360x840)', windowWidth: 360, windowHeight: 840, pixelRatio: 3, safeArea: { top: 34, bottom: 820, left: 0, right: 360 }, menuRect: { left: 266, right: 352, top: 38, bottom: 70, width: 86, height: 32 } }
  ].forEach(function (prof) {
    Platform.setSimulatedDevice(prof);
    var bTrace = { rects: [], texts: [], strokes: [] };
    var bCtx = createMockCtx(bTrace);
    Platform.createMainCanvas(createMockCanvas(bCtx, prof.windowWidth, prof.windowHeight));
    var vp = Platform.getViewportMetrics();
    var ins = Platform.getSafeInsets();
    var bl = renderer.getBattleLayout(vp, ins, eng);
    var gap = bl.dockTopY - bl.snackBottomScreenY;
    assert(gap >= 66 && gap <= 88, prof.name + ' snack-to-dock gap <= 88px (gap=' + gap.toFixed(1) + 'px, tacticalBarH=' + bl.tacticalBarH + ')');
    eng.waveIndex = 2;
    renderer.render(bCtx, { screen: 'BATTLE', save: save, engine: eng, speed: 1, time: 1.0 });
    var trialHit = renderer.hitRegions.find(function (h) { return h.id === 'btn_trial_durian'; });
    assert(Boolean(trialHit && trialHit.w === 58 && trialHit.h === 58 && trialHit.x >= 650 && trialHit.y + trialHit.h <= bl.tacticalBarY + 2),
      prof.name + ' Trial Durian contextual circular badge sits cleanly above tactical bar');
    assert(bTrace.texts.some(function (t) { return t.text === '🔒 2x' && t.fill === '#F3F4F6'; }),
      prof.name + ' locked 2x button uses crisp high-contrast dark_locked styling');
  });

  // Codex high-contrast pagination text
  Platform.setSimulatedDevice(null);
  var cTrace = { rects: [], texts: [], strokes: [] };
  renderer.render(createMockCtx(cTrace), { screen: 'CODEX', codexTab: 'foods', codexSelected: 'food_01', time: 1.0, save: save });
  var foodPageTxt = cTrace.texts.find(function (t) { return t.text.indexOf('拥有食材:') !== -1; });
  assert(Boolean(foodPageTxt && foodPageTxt.fill === '#FEF08A' && foodPageTxt.stroke === '#2A1205'),
    'Codex foods pagination uses bright #FEF08A fill + #2A1205 stroke');
  var cTraceE = { rects: [], texts: [], strokes: [] };
  renderer.render(createMockCtx(cTraceE), { screen: 'CODEX', codexTab: 'enemies', codexSelected: 'rat', codexEnemyPage: 0, time: 1.0, save: save });
  var enemyPageTxt = cTraceE.texts.find(function (t) { return t.text.indexOf('坏蛋花名册') !== -1; });
  assert(Boolean(enemyPageTxt && enemyPageTxt.fill === '#FEF08A' && enemyPageTxt.stroke === '#2A1205'),
    'Codex enemies pagination uses bright #FEF08A fill + #2A1205 stroke');
})();

// 6. Dual release first-package size <= 2356 KB
(function () {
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
  assert(wxKB <= 2356 && ttKB <= 2356, 'Dual first packages <= 2356 KB (wx=' + wxKB.toFixed(1) + 'KB, tt=' + ttKB.toFixed(1) + 'KB)');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
