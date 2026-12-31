'use strict';

var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');

var ROOT = path.resolve(__dirname, '..');

var Config = require(path.join(ROOT, 'js/config.js'));
var Platform = require(path.join(ROOT, 'js/platform.js'));
var Analytics = require(path.join(ROOT, 'js/analytics.js'));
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

function createSeededRng(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createMockCtx(trace) {
  var noop = function () {};
  var grad = { addColorStop: noop };
  var ctx = {
    canvas: { width: 750, height: 1334 },
    save: noop, restore: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, arc: noop, arcTo: noop, ellipse: noop, rect: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, clip: noop,
    translate: noop, scale: noop, rotate: noop, setTransform: noop, transform: noop,
    setLineDash: noop, stroke: noop, fill: noop, clearRect: noop,
    drawImage: noop, strokeRect: noop,
    fillRect: function (x, y, w, h) {
      if (trace && trace.rects) trace.rects.push({ x: x, y: y, w: w, h: h, fill: ctx.fillStyle });
    },
    fillText: function (text, x, y) {
      if (trace && trace.texts) trace.texts.push({ text: String(text), x: x, y: y, font: ctx.font, fill: ctx.fillStyle });
    },
    strokeText: function (text, x, y) {
      if (trace && trace.strokes) trace.strokes.push({ text: String(text), x: x, y: y, font: ctx.font, stroke: ctx.strokeStyle });
    },
    measureText: function (s) { return { width: String(s || '').length * 14 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; },
    createPattern: function () { return null; }
  };
  return ctx;
}

function createMockCanvas(ctx, w, h) {
  return {
    width: w || 750,
    height: h || 1334,
    getContext: function () { return ctx; },
    getBoundingClientRect: function () { return { left: 0, top: 0, width: w || 375, height: h || 667 }; }
  };
}

function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

console.log('=== V1.12.0 Commercial Polish / Modals / Difficulty / Micro-Controls / Gold Sinks / Ops ===');

// 1. Version & Pure IAA
assert(/^v1\.12\./.test(Config.APP_VERSION), 'Config.APP_VERSION matches v1.12.x (' + Config.APP_VERSION + ')');
assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');

// 2. Module 1: Zero legacy modal_backdrop (0,0,W,H), full-viewport backdrop blocks click-through, close hitbox >=120x68
(function () {
  var rendSrc = fs.readFileSync(path.join(ROOT, 'js/renderer.js'), 'utf8');
  assert(rendSrc.indexOf("addHit('modal_backdrop', 0, 0, W, H)") === -1, 'Zero legacy (0,0,W,H) modal_backdrop calls remain in renderer.js');
  assert((rendSrc.match(/this\._addModalBackdrop\(/g) || []).length >= 18, 'All modals use full-viewport _addModalBackdrop helper');

  Storage.reset();
  var app = new Main.NightSnackApp();
  var tr = { rects: [], texts: [], strokes: [] };
  var ctx = createMockCtx(tr);
  app.canvasHelper = { ctx: ctx, beginFrame: function () {} };

  // Test across 390x844, 402x874, 412x915 that gacha backdrop covers full viewport & blocks bottom dock clicks
  [
    { name: '390x844', windowWidth: 390, windowHeight: 844, pixelRatio: 3, safeArea: { top: 47, bottom: 810, left: 0, right: 390 }, menuRect: { left: 294, right: 382, top: 51, bottom: 83, width: 88, height: 32 } },
    { name: '402x874', windowWidth: 402, windowHeight: 874, pixelRatio: 3, safeArea: { top: 62, bottom: 840, left: 0, right: 402 }, menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 } },
    { name: '412x915', windowWidth: 412, windowHeight: 915, pixelRatio: 2.625, safeArea: { top: 36, bottom: 890, left: 0, right: 412 }, menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 } }
  ].forEach(function (prof) {
    Platform.setSimulatedDevice(prof);
    Platform.createMainCanvas(createMockCanvas(ctx, prof.windowWidth, prof.windowHeight));
    var vp = Platform.getViewportMetrics();
    app.pauseOpen = false;
    app.screen = 'HOME';
    app.gachaOpen = true;
    app._render();
    var bd = app.renderer.hitRegions.filter(function (h) { return h.id === 'modal_backdrop'; }).pop();
    var closeBtn = app.renderer.hitRegions.find(function (h) { return h.id === 'btn_gacha_close'; });
    assert(bd && bd.y <= vp.viewTop && bd.y + bd.h >= vp.viewBottom, prof.name + ' modal_backdrop spans full viewport height');
    assert(closeBtn && closeBtn.w >= 120 && closeBtn.h >= 68, prof.name + ' btn_gacha_close hit area >= 120x68 (' + (closeBtn && closeBtn.w) + 'x' + (closeBtn && closeBtn.h) + ')');

    // Tapping bottom outside dock area closes dismissible gacha modal instead of clicking through to Home dock
    app._onPointerUp(375, vp.viewBottom - 20);
    assert(app.gachaOpen === false && app.screen === 'HOME', prof.name + ' tapping outside dismissible modal closes modal with 0 click-through');

    // Mandatory pause modal blocks outside taps
    app.startLevel(1, 'campaign');
    var goldBefore = app.engine.gold;
    app.pauseOpen = true;
    app._render();
    app._onPointerUp(120, vp.viewBottom - 20);
    assert(app.pauseOpen === true && app.engine.gold === goldBefore, prof.name + ' mandatory pause modal blocks bottom summon click-through');
  });
  Platform.setSimulatedDevice(null);

  // First-win Name Ceremony strictly separated from Victory Result Modal
  Storage.reset();
  var appWin = new Main.NightSnackApp();
  appWin.canvasHelper = { ctx: ctx, beginFrame: function () {} };
  appWin.startLevel(1, 'campaign');
  appWin.engine.phase = 'WIN';
  appWin.pendingNameCeremony = true;
  appWin._initResultSeq(appWin.engine.getSummary(), 100, true);
  appWin.fastForwardResultSeq();
  assert(appWin.nameModal.open === false && appWin.pendingNameCeremony === true, 'First-win nameModal does NOT open on top of victory modal');
  appWin._handleButton('btn_res_next');
  assert(appWin.nameModal.open === true && appWin.screen === 'HOME' && appWin.nameModal.nextLevelId === 2, 'Exiting victory modal via Next opens standalone nameModal with nextLevelId=2');
  appWin._handleButton('btn_name_close');
  assert(appWin.nameModal.open === false && appWin.screen === 'BATTLE' && appWin.engine.levelId === 2, 'Closing standalone nameModal transitions cleanly to Level 2');
})();

// 3. Module 2: Strict difficulty curve — AFK vs Mindless vs Active Micro
(function () {
  var hpSeq = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (id) { return Config.getLevelConfig(id).hpScale; });
  var strictInc = true;
  for (var i = 1; i < hpSeq.length; i++) {
    if (!(hpSeq[i] > hpSeq[i - 1])) strictInc = false;
  }
  assert(strictInc, 'Chapter 1 hpScale strictly increases Lv.1..Lv.10: ' + hpSeq.join(','));

  // AFK Lv.1 cannot 3-star (< 5 snacks)
  var afk1 = new EngineMod.BattleEngine(1, { rng: createSeededRng(20260001) });
  for (var s1 = 0; s1 < 12000 && afk1.phase !== 'WIN' && afk1.phase !== 'FAIL'; s1++) {
    if (afk1.phase === 'ROGUELIKE') afk1.pickRoguelike(0);
    afk1.update(0.05);
  }
  assert(afk1.getIntactSnackCount() < 5, 'Pure AFK Lv.1 cannot 3-star full snacks (snacks=' + afk1.getIntactSnackCount() + '/5)');

  // AFK Lv.3,4,5,6,8,10,15,20,30 MUST 100% FAIL
  var afkFailAll = true;
  var afkRes = [];
  [3, 4, 5, 6, 8, 10, 15, 20, 30].forEach(function (lv) {
    var eng = new EngineMod.BattleEngine(lv, { rng: createSeededRng(20260000 + lv) });
    for (var s = 0; s < 12000 && eng.phase !== 'WIN' && eng.phase !== 'FAIL'; s++) {
      if (eng.phase === 'ROGUELIKE') eng.pickRoguelike(0);
      eng.update(0.05);
    }
    afkRes.push(lv + ':' + eng.phase);
    if (eng.phase !== 'FAIL') afkFailAll = false;
  });
  assert(afkFailAll, 'Pure AFK Lv.3,4,5,6,8,10,15,20,30 ALL FAIL (' + afkRes.join(' ') + ')');

  // Mindless (summon + mergeAll only): Lv.1-2 pass; Lv.3-5 not all 5-snack full 3-star; Lv.10 fails
  var mindSnacks = {};
  [1, 2, 3, 4, 5, 10].forEach(function (lv) {
    var eng = new EngineMod.BattleEngine(lv, { rng: createSeededRng(20260000 + lv) });
    for (var s = 0; s < 12000 && eng.phase !== 'WIN' && eng.phase !== 'FAIL'; s++) {
      if (eng.phase === 'ROGUELIKE') eng.pickRoguelike(0);
      if (eng.canSummon()) eng.summon();
      if (eng.getMergeablePairs().length > 0) eng.mergeAll();
      eng.update(0.05);
    }
    mindSnacks[lv] = { phase: eng.phase, snacks: eng.getIntactSnackCount() };
  });
  assert(mindSnacks[1].phase === 'WIN' && mindSnacks[2].phase === 'WIN', 'Mindless play passes tutorial Lv.1 & Lv.2');
  assert(mindSnacks[3].snacks < 5 || mindSnacks[4].snacks < 5 || mindSnacks[5].snacks < 5,
    'Mindless Lv.3..5 cannot breeze all 5-snack full 3-star (' + JSON.stringify([mindSnacks[3], mindSnacks[4], mindSnacks[5]]) + ')');
  assert(mindSnacks[10].phase === 'FAIL' || mindSnacks[10].snacks <= 2,
    'Mindless Lv.10 Boss fails or barely clings <=2 snacks (' + JSON.stringify(mindSnacks[10]) + ')');

  // Active micro player wins Lv.1..10 reliably
  var actAllWin = true;
  var actLog = [];
  [1, 2, 3, 4, 5, 6, 8, 10].forEach(function (lv) {
    var eng = new EngineMod.BattleEngine(lv, { rng: createSeededRng(20260000 + lv) });
    for (var s = 0; s < 12000 && eng.phase !== 'WIN' && eng.phase !== 'FAIL'; s++) {
      if (eng.phase === 'ROGUELIKE') eng.pickRoguelike(0);
      if (eng.canCallWaveEarly() && eng.getBoardUnits().length >= 3 && eng.waveTimer > 0.6) eng.callWaveEarly();
      if (eng.canSummon()) eng.summon();
      if (eng.getMergeablePairs().length > 0) eng.mergeAll();
      var buffEmpty = eng.cells.find(function (c) { return c.unlocked && !c.unit && c.buffType; });
      if (buffEmpty) {
        var nonBuff = eng.cells.find(function (c) { return c.unlocked && c.unit && !c.buffType; });
        if (nonBuff) eng.tryDropUnit(nonBuff.index, buffEmpty.index);
      }
      var prio = eng.enemies.find(function (e) { return !e._dead && !e.inTunnel && (e.carryingSnackIdx >= 0 || e.chargeTimer > 0 || e.isBoss); });
      if (prio) eng.focusedEnemyUid = prio.uid;
      if (eng.spatulaCd <= 0 && (eng.enemies.some(function (e) { return e.chargeTimer > 0; }) || eng.enemies.length >= 3)) eng.triggerSpatula();
      if (eng.getBoardUnits().length >= 5 && eng.gold >= 120) {
        var bc = eng.cells.filter(function (c) { return c.unit && (c.plateLevel || 0) < 3; }).sort(function (a, b) { return b.unit.level - a.unit.level; })[0];
        if (bc) eng.upgradePlate(bc.index);
      }
      eng.update(0.05);
    }
    actLog.push(lv + ':' + eng.phase + '(' + eng.getIntactSnackCount() + ')');
    if (eng.phase !== 'WIN') actAllWin = false;
  });
  assert(actAllWin, 'Active micro player wins Lv.1,2,3,4,5,6,8,10 cleanly (' + actLog.join(' ') + ')');
})();

// 4. Module 3: 4 Tactical Micro-Controls + 3 Gold Sinks unit tests
(function () {
  Analytics.clearEvents();
  var eng = new EngineMod.BattleEngine(6, { mode: 'campaign' });
  eng.gold = 500;

  // Micro 1: Focus fire enemy (+15% dmg, +15 precision bounty)
  var e = eng._spawnEnemy('rat', 0);
  var tap = eng.tapEnemyAt(e.x, e.y);
  assert(tap.hit && tap.focused && eng.focusedEnemyUid === e.uid, 'tapEnemyAt sets focusedEnemyUid');
  var gBeforeKill = eng.gold;
  eng._damageEnemy(e, 9999, {});
  assert(eng.focusedEnemyUid === null && eng.gold >= gBeforeKill + e.gold + 15, 'Killing focused enemy clears reticle & awards +15 precision bounty');

  // Micro 2: Boss charge interrupt (+60g, 3.5s stun, -45% shield)
  var boss = eng._spawnEnemy('boss_rat', 0);
  boss.shield = 200;
  boss.chargeTimer = 1.8;
  eng.spatulaCd = 0;
  var gBeforeInt = eng.gold;
  eng.triggerSpatula();
  assert(boss.chargeTimer === 0 && boss.stunTimer >= 3.5 && boss.shield <= 110 && eng.gold >= gBeforeInt + 60,
    'Spatula during Boss charge executes perfect interrupt (+60g, 3.5s stun, -45% shield)');

  // Micro 2b: Unit dodge telegraph (+25% aspd for 4s)
  var uCell = eng.cells.find(function (c) { return c.unit && c.unlocked; });
  var emptyCell = eng.cells.find(function (c) { return !c.unit && c.unlocked && c.index !== uCell.index; });
  eng.hazardTelegraphs.push({ cellIdx: uCell.index, unitUid: uCell.unit.uid, enemyUid: 999, kind: 'web', timer: 1.2, maxTimer: 1.5 });
  eng.tryDropUnit(uCell.index, emptyCell.index);
  assert(emptyCell.unit.dodgeFrenzyTimer === 4.0 && eng.hazardTelegraphs.length === 0, 'Dragging hero off hazard telegraph triggers 4s limit dodge frenzy');

  // Micro 3: Slider rail drift reload (+20% aspd for 2.5s on 3s cd)
  var railCell = eng.cells[eng.sliderRail.cellIndex];
  if (!railCell.unit) eng._placeUnit(railCell.index, 'food_01', 1, false);
  eng.railDriftCd = 0;
  var nextNode = (eng.sliderRail.activeIndex + 1) % eng.sliderRail.nodes.length;
  eng.slideRailTo(nextNode);
  assert(railCell.unit.driftReloadTimer === 2.5 && eng.railDriftCd === 3.0, 'Sliding rail carriage triggers 2.5s drift reload (+20% aspd)');

  // Gold Sink A: Plate upgrade (90 -> 180 -> 300) & recycle
  var upCell = eng.cells.find(function (c) { return c.unit && c.unlocked; });
  eng.gold = 1000;
  var r1 = eng.upgradePlate(upCell.index);
  var r2 = eng.upgradePlate(upCell.index);
  var r3 = eng.upgradePlate(upCell.index);
  var r4 = eng.upgradePlate(upCell.index);
  assert(r1.ok && r1.cost === 90 && r2.cost === 180 && r3.cost === 300 && !r4.ok, 'Plate upgrade follows 90/180/300 tier ladder');
  var gBeforeRec = eng.gold;
  var rec = eng.recycleUnit(upCell.index);
  assert(rec.ok && rec.refund > 0 && !upCell.unit && eng.gold === gBeforeRec + rec.refund, 'Unit recycle removes unit and refunds gold');

  // Gold Sink B: Roguelike gold refresh (80 -> 120)
  eng.triggerRoguelike();
  var gr1 = eng.refreshRoguelikeWithGold();
  assert(gr1.ok && gr1.cost === 80 && eng.getRoguelikeGoldRefreshCost() === 120, 'Roguelike gold refresh scales 80 -> 120');
  eng.pickRoguelike(0);

  // Gold Sink C: Early wave call (+45g)
  eng.waveTimer = 1.5;
  var gBeforeEw = eng.gold;
  var ew = eng.callWaveEarly();
  assert(ew.ok && eng.waveTimer === 0 && eng.gold === gBeforeEw + 45, 'Early wave call spawns wave immediately and grants +45g');
})();

// 5. Module 4: Contextual Durian badge, Home declutter + 5 devices 0 overlap, Analytics events, --strict-release gate
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var ctx = createMockCtx({ rects: [], texts: [], strokes: [] });

  // Durian badge hidden on wave 0 full snacks, visible on wave 2
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  renderer.render(ctx, { screen: 'BATTLE', save: save, engine: eng, speed: 1, time: 1.0 });
  assert(!renderer.hitRegions.some(function (h) { return h.id === 'btn_trial_durian'; }), 'Durian trial badge hidden on wave 0 with 5 snacks');
  eng.waveIndex = 2;
  renderer.render(ctx, { screen: 'BATTLE', save: save, engine: eng, speed: 1, time: 1.0 });
  assert(renderer.hitRegions.some(function (h) { return h.id === 'btn_trial_durian' && h.w === 58 && h.h === 58; }), 'Durian trial circular badge shown at wave>=2');

  // Home 5-device overlap check + decluttered sidebars
  var profiles = [
    { name: 'SE 16:9', windowWidth: 375, windowHeight: 667, pixelRatio: 2, safeArea: { top: 20, bottom: 667, left: 0, right: 375 }, menuRect: { left: 281, right: 368, top: 24, bottom: 56, width: 87, height: 32 } },
    { name: 'iPhone 17', windowWidth: 402, windowHeight: 874, pixelRatio: 3, safeArea: { top: 62, bottom: 840, left: 0, right: 402 }, menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 } },
    { name: 'Android 20:9', windowWidth: 412, windowHeight: 915, pixelRatio: 2.625, safeArea: { top: 36, bottom: 890, left: 0, right: 412 }, menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 } },
    { name: 'Android 21:9', windowWidth: 360, windowHeight: 840, pixelRatio: 3, safeArea: { top: 34, bottom: 820, left: 0, right: 360 }, menuRect: { left: 266, right: 352, top: 38, bottom: 70, width: 86, height: 32 } },
    { name: 'iPad 3:4', windowWidth: 768, windowHeight: 1024, pixelRatio: 2, safeArea: { top: 24, bottom: 1004, left: 0, right: 768 }, menuRect: null }
  ];
  profiles.forEach(function (prof) {
    Platform.setSimulatedDevice(prof);
    Platform.createMainCanvas(createMockCanvas(ctx, prof.windowWidth, prof.windowHeight));
    renderer.render(ctx, { screen: 'HOME', save: save, selectedChapter: 1, time: 1.0 });
    var hits = renderer.hitRegions.slice();
    var ov = [];
    for (var i = 0; i < hits.length; i++) {
      for (var j = i + 1; j < hits.length; j++) {
        if (aabbOverlap(hits[i], hits[j])) ov.push(hits[i].id + '<->' + hits[j].id);
      }
    }
    var ins = Platform.getSafeInsets();
    var capBad = ins.hasCapsule ? hits.filter(function (r) {
      return r.x + r.w > ins.capsuleLeftX && r.x < 750 && r.y < ins.capsuleBottomY && r.y + r.h > ins.screenTopY;
    }) : [];
    assert(ov.length === 0 && capBad.length === 0 && hits.some(function (h) { return h.id === 'btn_home_more_welfare'; }) && !hits.some(function (h) { return h.id === 'btn_supply_box'; }),
      prof.name + ' decluttered Home 0 AABB/capsule overlap & supply/pot/rank tucked in drawer');
  });
  Platform.setSimulatedDevice(null);

  // Analytics standard events check
  var reqEvents = ['level_start', 'level_win_stars', 'level_fail_wave', 'manual_focus_enemy', 'boss_interrupt', 'unit_dodge', 'plate_upgrade', 'early_wave_call', 'ad_exposure', 'ad_complete'];
  var missingEv = reqEvents.filter(function (ev) { return Analytics.EVENT_NAMES.indexOf(ev) < 0; });
  assert(missingEv.length === 0, 'Analytics exports all 10 required v1.12.0 standard events');

  // ad_exposure event emission check
  Analytics.clearEvents();
  Ad.trackOpportunity('AD_05', { wave: 3 });
  assert(Analytics.getEvents().some(function (ev) { return ev.event === 'ad_exposure'; }), 'Ad.trackOpportunity emits ad_exposure');

  // build_release.js --strict-release blocks placeholder adUnitIds
  var strictFailed = false;
  try {
    childProcess.execFileSync(process.execPath, [path.join(ROOT, 'build_release.js'), '--strict-release'], { stdio: 'pipe' });
  } catch (err) {
    strictFailed = true;
  }
  assert(strictFailed, 'build_release.js --strict-release fails cleanly when placeholder adUnitIds exist');
})();

// 6. Dual release package budget (<= 1950 KB first-pkg, <= 25 MB total)
(function () {
  function calc(dir, exSub) {
    var b = 0;
    function walk(d) {
      if (!fs.existsSync(d)) return;
      fs.readdirSync(d).forEach(function (f) {
        var fp = path.join(d, f);
        if (exSub && fp.indexOf(path.join(dir, 'subpackages')) === 0) return;
        var st = fs.statSync(fp);
        if (st.isDirectory()) walk(fp); else b += st.size;
      });
    }
    walk(dir);
    return b;
  }
  var wxFirst = calc(path.join(ROOT, 'dist/wechat'), true) / 1024;
  var dyFirst = calc(path.join(ROOT, 'dist/douyin'), true) / 1024;
  var wxTotal = calc(path.join(ROOT, 'dist/wechat'), false) / (1024 * 1024);
  assert(wxFirst <= 1950 && dyFirst <= 1950 && wxTotal <= 25,
    'Dual first-pkg <= 1950 KB (wx=' + wxFirst.toFixed(1) + 'KB, dy=' + dyFirst.toFixed(1) + 'KB) & total <= 25MB (' + wxTotal.toFixed(2) + 'MB)');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
