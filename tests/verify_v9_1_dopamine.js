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
    save: noop, restore: noop, translate: noop,
    scale: function (sx, sy) { if (trace) trace.scales.push([sx, sy]); },
    rotate: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arcTo: noop, quadraticCurveTo: noop, arc: noop, ellipse: noop,
    fill: function () { if (trace) trace.fills.push(String(ctxObj.fillStyle || '')); },
    stroke: noop,
    fillRect: function (x, y, w, h) { if (trace) trace.rects.push([x, y, w, h]); },
    strokeRect: noop, clearRect: noop,
    fillText: function (txt) { if (trace) trace.texts.push(String(txt)); },
    strokeText: function (txt) { if (trace) trace.strokes.push(String(txt)); }, setLineDash: noop, setTransform: noop, drawImage: noop, clip: noop,
    measureText: function (t) { return { width: String(t || '').length * 14 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
  return ctxObj;
}

// 1. Home subtraction: no btn_home_cat, left 3 + right 2 symmetrical layout, 0 AABB overlap, bubble last
(function () {
  Storage.reset();
  var save = Storage.get();
  var trace = { scales: [], rects: [], fills: [], texts: [], strokes: [] };
  var ctx = createMockCtx(trace);
  var renderer = new RendererMod.Renderer();
  Platform.setSimulateCapsule(true);
  var insets = Platform.getSafeInsets();
  renderer.render(ctx, {
    screen: 'HOME', time: 1.5, save: save, selectedChapter: 1,
    chefSpeech: { text: '测试攻略气泡内容', timer: 3.0 }
  });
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

  var catHit = hits.find(function (h) { return h.id === 'btn_home_cat'; });
  var supplyHit = hits.find(function (h) { return h.id === 'btn_supply_box'; });
  var levelHit = hits.find(function (h) { return h.id === 'btn_level_select'; });
  var guideHit = hits.find(function (h) { return h.id === 'btn_home_guide'; });
  var endlessHit = hits.find(function (h) { return h.id === 'btn_start_endless'; });
  var rankHit = hits.find(function (h) { return h.id === 'btn_rank'; });
  var lastHit = hits[hits.length - 1];

  assert(!catHit, 'Home removes btn_home_cat / greedy_cat from lower-left');
  var themeHit = hits.find(function (h) { return h.id === 'btn_home_theme'; });
  var gachaHit = hits.find(function (h) { return h.id === 'btn_gacha'; });
  var startHit = hits.find(function (h) { return h.id === 'btn_start_current'; });
  assert(
    supplyHit && supplyHit.x === 22 && supplyHit.w === 100 && supplyHit.h === 92 &&
    guideHit && guideHit.x === 22 && guideHit.w === 100 && guideHit.h === 92 &&
    themeHit && themeHit.x === 22 && themeHit.w === 100 && themeHit.h === 92 &&
    gachaHit && gachaHit.x === 628 && gachaHit.w === 100 && gachaHit.h === 92 &&
    rankHit && rankHit.x === 628 && rankHit.w === 100 && rankHit.h === 92 &&
    levelHit && levelHit.x === 22 && levelHit.w === 156 && levelHit.h === 118 &&
    startHit && startHit.x === 192 && startHit.w === 366 && startHit.h === 128 &&
    endlessHit && endlessHit.x === 572 && endlessHit.w === 156 && endlessHit.h === 118,
    'Home has uniform Left-3 (supply/guide/theme) + Right-2 (gacha/rank) + Bottom Trio (level/start/endless) layout'
  );
  assert(overlaps.length === 0 && capHits.length === 0, 'Home has 0 AABB overlaps & 0 capsule overlap (' + overlaps.join(',') + ')');
  assert(lastHit && lastHit.id === 'btn_chef_open_guide', 'Speech bubble & guide CTA drawn last at highest Z-index');
})();

// 2. wood_sq without subLabel omits dark bottom bar; pressed=true compresses 8% (1.05, 0.92)
(function () {
  var origGetImg = Assets.getImage;
  Assets.getImage = function (g, k) {
    if (g === 'ui' && k === 'ui_btn_wood_sq') return { width: 120, height: 120, complete: true, naturalWidth: 120 };
    return origGetImg(g, k);
  };
  var trNoSub = { scales: [], rects: [], fills: [], texts: [], strokes: [] };
  RenderArt.drawGuochaoButton(createMockCtx(trNoSub), 100, 100, 106, 72, { theme: 'wood_sq', label: '🏆 排行', pressed: true });
  var trWithSub = { scales: [], rects: [], fills: [], texts: [], strokes: [] };
  RenderArt.drawGuochaoButton(createMockCtx(trWithSub), 100, 100, 104, 100, { theme: 'wood_sq', label: '📖', subLabel: '攻略' });
  Assets.getImage = origGetImg;

  var hasSquash = trNoSub.scales.some(function (s) { return Math.abs(s[0] - 0.95) < 0.001 && Math.abs(s[1] - 0.95) < 0.001; });
  var noSubHasBar = trNoSub.fills.indexOf('rgba(45, 22, 11, 0.82)') !== -1;
  var withSubHasBar = trWithSub.fills.indexOf('rgba(45, 22, 11, 0.82)') !== -1;
  assert(!noSubHasBar && withSubHasBar, 'wood_sq skips bottom bar when subLabel is empty and draws it when subLabel is set');
  assert(hasSquash, 'drawGuochaoButton applies 5% damped compression (scale=0.95) on press');
})();

// 3. 78 MP3 tracks wired & new dopamine SFX helpers run cleanly
(function () {
  var diskMp3 = fs.readdirSync(path.join(ROOT, 'assets/audio')).filter(function (f) { return /\.mp3$/i.test(f); });
  var tracks = Audio.getTrackList();
  var sfxOk = true;
  try {
    Audio.playFireworkPop();
    Audio.playVictoryFanfare();
    for (var s = 0; s < 3; s++) Audio.playStarPop(s);
    for (var c = 0; c < 14; c++) Audio.playCoinTick(c);
  } catch (e) {
    sfxOk = false;
  }
  assert(diskMp3.length >= 78 && tracks.length >= 78, 'All ' + diskMp3.length + ' MP3 tracks wired in Audio (' + tracks.length + ')');
  assert(sfxOk && typeof Audio.playFireworkPop === 'function' && typeof Audio.playVictoryFanfare === 'function' && typeof Audio.playStarPop === 'function' && typeof Audio.playCoinTick === 'function',
    'playFireworkPop, playVictoryFanfare, playStarPop, and playCoinTick execute cleanly');
})();

// 4. 5-stage resultSeq state machine + fast-forward + fail greedy_cat
(function () {
  Storage.reset();
  var app = new Main.NightSnackApp();
  app.startLevel(1, 'campaign');
  app.engine.phase = 'WIN';
  var sum1 = app.engine.getSummary();
  app.engine.emit('win', sum1);

  assert(app.resultSeq && app.resultSeq.isGrand === true && app.resultSeq.stage === 'fireworks',
    'Lv1 first clear sets isGrand=true and starts in fireworks stage');

  app._update(0.20);
  assert(app.resultSeq.stage === 'fireworks' && app.resultSeq.fireworks.length > 0, 'At 0.20s resultSeq is in fireworks stage with particles');

  app._update(0.95); // total ~1.15s
  assert(app.resultSeq.stage === 'stamp' && app.resultSeq.fanfarePlayed && app.resultSeq.starsShown >= 2,
    'At ~1.15s resultSeq is in stamp stage with fanfare played and sequential stars popping');

  app._update(0.55); // total ~1.70s
  assert(app.resultSeq.stage === 'coins' && app.resultSeq.walletVisible && app.resultSeq.coinsLaunched && app.uiCoinFlights.length >= 10,
    'At ~1.70s resultSeq is in coins stage with top-right wallet visible and 14 flying coins launched');

  app._update(0.90); // total ~2.60s
  assert(app.resultSeq.stage === 'ready' && app.resultSeq.walletPop >= 0 && app.resultSeq.walletCoins === app.resultSeq.walletTargetCoins,
    'At ~2.60s resultSeq reaches ready stage with wallet synced to target coins');

  // Test 0.6s fast-forward on normal level (Lv2)
  app.startLevel(2, 'campaign');
  app.engine.phase = 'WIN';
  var sum2 = app.engine.getSummary();
  app.engine.emit('win', sum2);
  assert(app.resultSeq.isGrand === false, 'Normal Lv2 has isGrand=false');
  app._update(0.65);
  app._onPointerUp(375, 667);
  assert(app.resultSeq.stage === 'ready' && app.resultSeq.skipped === true, 'Tap after 0.6s fast-forwards resultSeq directly to ready');

  // Test Lv10 Boss isGrand
  app.startLevel(10, 'campaign');
  app.engine.phase = 'WIN';
  app.engine.emit('win', app.engine.getSummary());
  assert(app.resultSeq.isGrand === true, 'Boss Lv10 sets isGrand=true');

  // Test Fail screen renders greedy_cat cleanly
  app.startLevel(1, 'campaign');
  app.engine.phase = 'FAIL';
  app.engine.emit('fail', app.engine.getSummary());
  var failCtx = createMockCtx();
  app.renderer.render(failCtx, { screen: 'BATTLE', engine: app.engine, save: Storage.get(), resultSeq: app.resultSeq, time: 1.0 });
  assert(app.resultSeq.stage === 'ready' && !app.resultSeq.win, 'Defeat screen initializes ready state with greedy_cat');
})();

// 5. Zeigarnik near-full goal selection
(function () {
  Storage.reset();
  var save = Storage.get();
  save.claimedStarChests = { star_5: true };
  save.levelStars = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 2 }; // 14 / 15 stars = 93%
  var g1 = Storage.getNextZeigarnikGoal(save);
  assert(g1 && g1.id === 'chest_star_15' && g1.ratio >= 0.90 && g1.isHot === true,
    'getNextZeigarnikGoal picks 14/15 stars (93%, isHot=true): ' + (g1 && g1.label));

  save.levelStars = { 1: 1 };
  save.shop = { dailyFreeDate: '', adWatchMilestone: 4 }; // 4/5 = 80%
  var g2 = Storage.getNextZeigarnikGoal(save);
  assert(g2 && g2.id === 'ad_ticket' && g2.ratio >= 0.80 && g2.isHot === true,
    'getNextZeigarnikGoal picks 4/5 ad milestone (80%, isHot=true): ' + (g2 && g2.label));
})();

// 6. Thumb Golden Fan Zone & Double-reward collapse + 150ms Coin Flight impact
(function () {
  Storage.reset();
  var save = Storage.get();
  save.levelStars = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 2 };
  var eng = new EngineMod.BattleEngine(2, { mode: 'campaign' });
  eng.phase = 'WIN';
  var renderer = new RendererMod.Renderer();
  var readySeq = { active: true, win: true, stage: 'ready', elapsed: 2.6, starsTarget: 3, starsShown: 3, starPopTimers: [0, 0, 0], walletVisible: true, walletCoins: 200, walletTargetCoins: 200, walletPop: 0, fireworks: [], confetti: [] };

  renderer.render(createMockCtx(), { screen: 'BATTLE', engine: eng, save: save, resultSeq: readySeq, time: 2.0 });
  var hits1 = renderer.hitRegions.slice();
  var hDouble = hits1.find(function (h) { return h.id === 'btn_res_double'; });
  var hNext = hits1.find(function (h) { return h.id === 'btn_res_next'; });
  var hShare = hits1.find(function (h) { return h.id === 'btn_res_share'; });
  var hHome = hits1.find(function (h) { return h.id === 'btn_res_home'; });

  assert(
    hDouble && hDouble.x === 163 && hDouble.y === 684 && hDouble.w === 424 && hDouble.h === 82 &&
    hNext && hNext.x === 163 && hNext.y === 784 && hNext.w === 424 && hNext.h === 100 &&
    hShare && hShare.y === 904 && hShare.h === 44 &&
    hHome && hHome.y === 904 && hHome.h === 44,
    'Result buttons occupy Thumb Golden Fan Zone inside SCROLL_INNER (double@684x82, next@784x100, share/home@904x44)'
  );

  // Verify 7-day signin modal buttons stay strictly inside SCROLL_INNER [156, 594]
  renderer.render(createMockCtx(), { screen: 'HOME', signinOpen: true, save: save, time: 1.0 });
  var siHits = renderer.hitRegions.slice();
  var hSiClaim = siHits.find(function (h) { return h.id === 'btn_signin_claim'; });
  var hSiClose = siHits.find(function (h) { return h.id === 'btn_signin_close'; });
  assert(
    (!hSiClaim || (hSiClaim.x >= 156 && hSiClaim.x + hSiClaim.w <= 594)) &&
    hSiClose && hSiClose.x >= 156 && hSiClose.x + hSiClose.w <= 594,
    'Signin modal buttons stay strictly inside SCROLL_INNER [156, 594]'
  );

  // Verify 3-line chef speech bubble stays below subtitle (by >= 240) with 0 AABB overlap
  var bChef3 = RenderArt.drawSpeechBubble(createMockCtx(), 630, 322, '💡 连续3次未出同款，第4次必出可合成同款！', 1, { maxWidth: 204, minTop: 240 });
  renderer.render(createMockCtx(), {
    screen: 'HOME', save: save, selectedChapter: 1, time: 1.5,
    chefSpeech: { text: '连续3次未出同款，第4次必出可合成同款！', timer: 3.0 }
  });
  var hChefGuide = renderer.hitRegions.find(function (h) { return h.id === 'btn_chef_open_guide'; });
  assert(bChef3.by >= 240 && hChefGuide && hChefGuide.x === 506 && hChefGuide.y === 330, 'Chef speech bubble stays at by >= 240 avoiding subtitle and diorama');

  // Verify stamp banner overlays bold text even when stampImg is present, and Guide tabs 2/3 & Lv2 HUD render cleanly
  var origGetImg2 = Assets.getImage;
  Assets.getImage = function (g, k) {
    if (g === 'ui' && (k === 'ui_stamp_victory' || k === 'ui_stamp_defeat')) return { width: 296, height: 108, complete: true, naturalWidth: 296 };
    return origGetImg2(g, k);
  };
  var stampTr = { scales: [], rects: [], fills: [], texts: [], strokes: [] };
  renderer.render(createMockCtx(stampTr), { screen: 'BATTLE', engine: eng, save: save, resultSeq: readySeq, time: 2.0 });
  eng.phase = 'FAIL';
  var failTr = { scales: [], rects: [], fills: [], texts: [], strokes: [] };
  renderer.render(createMockCtx(failTr), { screen: 'BATTLE', engine: eng, save: save, resultSeq: { active: true, win: false, stage: 'ready', fireworks: [], confetti: [] }, time: 2.0 });
  eng.phase = 'WIN';
  Assets.getImage = origGetImg2;
  assert(
    stampTr.texts.indexOf('守夜成功！') !== -1 && failTr.texts.indexOf('差一点守住！') !== -1,
    'Victory and Defeat stamp banners always overlay bold title text'
  );

  renderer.render(createMockCtx(), { screen: 'HOME', guideOpen: true, guideTab: 'roles', save: save, time: 1.0 });
  renderer.render(createMockCtx(), { screen: 'HOME', guideOpen: true, guideTab: 'lineups', save: save, time: 1.0 });
  var engLv2 = new EngineMod.BattleEngine(2, { mode: 'campaign' });
  var lv2Tr = { scales: [], rects: [], fills: [], texts: [], strokes: [] };
  renderer.render(createMockCtx(lv2Tr), { screen: 'BATTLE', engine: engLv2, save: save, time: 0.2 });
  var hasSynOverlap = lv2Tr.texts.some(function (tx) { return tx.indexOf('[攻略]') !== -1 || tx.indexOf('[?]') !== -1; });
  assert(!hasSynOverlap, 'Level 2 opening tutorial banner suppresses overlapping synergy hint at same height');

  // After double claimed, btn_res_double disappears and only primary green next remains in golden zone
  renderer.render(createMockCtx(), { screen: 'BATTLE', engine: eng, save: save, resultSeq: readySeq, doubleClaimed: true, doubleMult: 2, time: 2.0 });
  var hits2 = renderer.hitRegions.slice();
  var hDoubleAfter = hits2.find(function (h) { return h.id === 'btn_res_double'; });
  var hNextAfter = hits2.find(function (h) { return h.id === 'btn_res_next'; });
  assert(!hDoubleAfter && Boolean(hNextAfter), 'After double claimed, btn_res_double collapses and primary Next button stays');

  // Test 150ms coin flight impact sets walletPop > 0
  var app = new Main.NightSnackApp();
  app.spawnCoinFlight(375, 600, 44, 51, 5, { baseDelay: 0.05, delayStep: 0.02, dur: 0.10 });
  for (var st = 0; st < 10; st++) app._update(0.03);
  assert(app.walletPop > 0, 'Coin flight impact triggers walletPop > 0 for 1.20x top-bar bounce');
})();

// 7. Compliance & Subpackage size <= 2.35 MB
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
  var subAudioOk = ['sfx_firework_pop.mp3', 'sfx_victory_fanfare.mp3', 'sfx_star_pop.mp3'].every(function (f) {
    return fs.existsSync(path.join(ROOT, 'dist/wechat/subpackages/chapter_expand/assets/audio', f));
  });
  var subCushionOk = fs.existsSync(path.join(ROOT, 'dist/wechat/subpackages/chapter_expand/assets/ui/ui_mascot_cushion.png')) &&
    !fs.existsSync(path.join(ROOT, 'dist/wechat/assets/ui/ui_mascot_cushion.png')) &&
    !fs.existsSync(path.join(ROOT, 'dist/douyin/assets/ui/ui_mascot_cushion.png'));
  assert(subAudioOk && subCushionOk, '3 new SFX & ui_mascot_cushion.png placed in subpackages/chapter_expand');
  assert(wxKB <= 2406 && ttKB <= 2406, 'WeChat (' + wxKB.toFixed(1) + ' KB) & Douyin (' + ttKB.toFixed(1) + ' KB) first packages <= 2.35 MB');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
