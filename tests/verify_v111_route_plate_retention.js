'use strict';

var fs = require('fs');
var path = require('path');
var cp = require('child_process');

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
var Main = require(path.join(ROOT, 'js/main.js'));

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
    _lineWidth: 1,
    _globalAlpha: 1,
    get font() { return this._font; },
    set font(v) { this._font = v; },
    get fillStyle() { return this._fillStyle; },
    set fillStyle(v) { this._fillStyle = v; },
    get strokeStyle() { return this._strokeStyle; },
    set strokeStyle(v) { this._strokeStyle = v; },
    get lineWidth() { return this._lineWidth; },
    set lineWidth(v) { this._lineWidth = v; },
    get globalAlpha() { return this._globalAlpha; },
    set globalAlpha(v) { this._globalAlpha = v; },
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop, clip: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop,
    bezierCurveTo: noop, arc: noop, arcTo: noop, ellipse: noop, rect: noop, setLineDash: noop,
    fill: noop,
    stroke: function () { if (trace) trace.strokeCalls = (trace.strokeCalls || 0) + 1; if (trace && trace.strokeStyles) trace.strokeStyles.push(this._strokeStyle); },
    clearRect: noop,
    fillRect: function (x, y, w, h) { if (trace && trace.rects) trace.rects.push({ x: x, y: y, w: w, h: h }); },
    strokeRect: noop,
    drawImage: noop,
    fillText: function (txt, x, y) { if (trace && trace.texts) trace.texts.push({ text: String(txt), x: x, y: y, font: this._font, fill: this._fillStyle }); },
    strokeText: function (txt, x, y) { if (trace && trace.strokes) trace.strokes.push({ text: String(txt), x: x, y: y, font: this._font, stroke: this._strokeStyle }); },
    measureText: function (s) { return { width: String(s || '').length * 11 }; },
    createLinearGradient: function () { return { addColorStop: noop }; },
    createRadialGradient: function () { return { addColorStop: noop }; },
    createPattern: function () { return null; },
    setTransform: noop
  };
}

function createMockCanvas(ctx, w, h) {
  return { width: w || 750, height: h || 1334, style: {}, getContext: function () { return ctx; } };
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

console.log('=== V1.11.0 Route Clarity / 2.5D Ceramic Plates / Tap-to-Summon / D1-D7 Retention ===');

// 1. Version & Pure IAA
assert(/^v1\.(1[1-9]|[2-9]\d)\./.test(Config.APP_VERSION), 'Config.APP_VERSION >= v1.11.0 (' + Config.APP_VERSION + ')');
assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');

// 2. Module 1: Low-quality route arrows & teleport vortices/badges NEVER disappear + 5-layer dual-lane road + 2.8s wave guide
(function () {
  var eng5 = new EngineMod.BattleEngine(5, { mode: 'campaign' }); // Lv.5 has teleport portal
  assert(Math.abs(eng5.waveGuideTimer - 2.8) < 0.01, 'Wave start sets waveGuideTimer === 2.8s (' + eng5.waveGuideTimer + ')');
  assert(Boolean(eng5.waveWarningBubble && eng5.waveWarningBubble.enemyType), 'waveWarningBubble exposes enemyType (' + (eng5.waveWarningBubble && eng5.waveWarningBubble.enemyType) + ')');

  Art.invalidateStageCache();
  var lowTrace = { strokeCalls: 0, strokeStyles: [], texts: [], strokes: [] };
  Art.drawTerrainPathsAndObstacles(createMockCtx(lowTrace), eng5.chapter, 1.2, 0, 'low', eng5.terrain);
  var hasInBadge = lowTrace.texts.some(function (t) { return t.text === '入'; });
  var hasOutBadge = lowTrace.texts.some(function (t) { return t.text === '出'; });
  var hasDownGate = lowTrace.texts.some(function (t) { return t.text === '▼'; });
  assert(lowTrace.strokeCalls > 20 && hasInBadge && hasOutBadge && hasDownGate,
    'Low quality (waveGuideTimer=0) STILL draws lane arrows, gate ▼ indicator, and teleport 入/出 vortices (strokes=' + lowTrace.strokeCalls + ')');

  var eng3 = new EngineMod.BattleEngine(3, { mode: 'campaign' }); // Dual-lane
  var roadTrace = { strokeCalls: 0, strokeStyles: [], texts: [], strokes: [] };
  Art.drawTerrainPathsAndObstacles(createMockCtx(roadTrace), eng3.chapter, 0.5, 2.0, 'high', eng3.terrain);
  var hasCurb = roadTrace.strokeStyles.indexOf('#4A2511') !== -1;
  var hasMainDash = roadTrace.strokeStyles.some(function (c) { return String(c).indexOf('250, 204, 21') !== -1; });
  var hasSubDash = roadTrace.strokeStyles.some(function (c) { return String(c).indexOf('56, 189, 248') !== -1; });
  assert(hasCurb && hasMainDash && hasSubDash, 'Dual-lane Lv.3 draws dark cocoa curb + gold main / cyan secondary lane dashes');

  // Snack platter low-snack heartbeat glow (<=2 intact)
  var pTrace = { strokeCalls: 0, strokeStyles: [] };
  Art.drawSnackPlatter(createMockCtx(pTrace), [
    { x: 200, y: 1052, state: 'intact' },
    { x: 280, y: 1052, state: 'intact' },
    { x: 360, y: 1052, state: 'stolen' }
  ], 1.1, 1, 1140, { viewLeft: 0, viewW: 750 });
  var hasDangerPulse = pTrace.strokeStyles.some(function (c) { return String(c).indexOf('239, 68, 68') !== -1; });
  assert(hasDangerPulse, 'drawSnackPlatter pulses red-gold heartbeat rim when <=2 snacks remain');
})();

// 3. Module 2: Clean slot_pad_normal.png (0 pink halo) + 2.5D tiered ceramic plates Lv.1-Lv.5 + tap-to-summon
(function () {
  var pinkCount = Number(cp.execFileSync('python3', ['-c',
    "from PIL import Image\n" +
    "im=Image.open('assets/props/slot_pad_normal.png').convert('RGBA')\n" +
    "px=im.load()\n" +
    "c=sum(1 for y in range(im.height) for x in range(im.width) if px[x,y][3]>0 and px[x,y][0]>150 and px[x,y][2]>110 and px[x,y][1]<min(px[x,y][0],px[x,y][2])-16)\n" +
    "print(c)"
  ], { cwd: ROOT }).toString().trim());
  assert(pinkCount === 0, 'assets/props/slot_pad_normal.png has 0 pinkish halo pixels (got ' + pinkCount + ')');

  var rect = EngineMod.getCellRect(2, 2);
  var plateOk = true;
  var mergeTextSeen = false;
  try {
    for (var lv = 1; lv <= 5; lv++) {
      var tr = { strokeCalls: 0, strokeStyles: [], texts: [], strokes: [] };
      Art.drawGridCell3D(createMockCtx(tr), rect, { row: 2, col: 2, unlocked: true, buffType: lv === 3 ? 'atk' : null, unit: { id: 'food_01', level: lv } }, lv === 2, lv === 2, 1.0, 1, { isMergePartner: lv === 2, isDragMergePartner: lv === 2 });
      if (tr.texts.some(function (t) { return t.text === '可合↑'; })) mergeTextSeen = true;
    }
    Art.drawGridCell3D(createMockCtx(), rect, { row: 2, col: 2, unlocked: true, unit: null }, false, false, 1.0, 1, { canAffordSummon: true });
    Art.drawGridCell3D(createMockCtx(), rect, { row: 2, col: 2, unlocked: false, unit: null }, false, false, 1.0, 1, {});
  } catch (e) {
    plateOk = false;
  }
  assert(plateOk && mergeTextSeen, 'drawGridCell3D renders Lv.1-Lv.5, empty +, merge 可合↑, buff, and locked plates with 0 errors');

  // summonAtCell unit tests + end-to-end NightSnackApp._onPointerUp
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  eng.phase = 'PLAYING';
  var emptyCell = eng.cells.find(function (c) { return c.unlocked && !c.unit; });
  var lockedCell = eng.cells.find(function (c) { return !c.unlocked; });
  eng.gold = 200;
  var rOk = eng.summonAtCell(emptyCell.index, 'food_01');
  assert(rOk.ok && rOk.cellIndex === emptyCell.index && eng.cells[emptyCell.index].unit && emptyCell.summonBounce > 0,
    'summonAtCell places hero directly at tapped empty cell (' + emptyCell.row + ',' + emptyCell.col + ') with bounce');

  var empty2 = eng.cells.find(function (c) { return c.unlocked && !c.unit; });
  eng.gold = 0;
  var rNoGold = eng.summonAtCell(empty2.index, 'food_01');
  assert(!rNoGold.ok && rNoGold.reason === 'NO_GOLD' && empty2.shakeTimer > 0,
    'summonAtCell returns NO_GOLD and triggers shakeTimer when short on gold');

  var rLocked = eng.summonAtCell(lockedCell.index, 'food_01');
  assert(!rLocked.ok && rLocked.reason === 'LOCKED', 'summonAtCell rejects locked plate cleanly');

  // End-to-end app tap test
  Storage.reset();
  Platform.setSimulatedDevice(null);
  var app = new Main.NightSnackApp();
  app.startLevel(1, 'campaign');
  app.engine.phase = 'PLAYING';
  app.engine.gold = 0;
  var appEmpty = app.engine.cells.find(function (c) { return c.unlocked && !c.unit; });
  var appLocked = app.engine.cells.find(function (c) { return !c.unlocked; });
  var eCenter = EngineMod.getCellCenter(appEmpty.row, appEmpty.col);
  app._onPointerUp(eCenter.x, eCenter.y);
  assert(app.toast && app.toast.text.indexOf('金币不足') !== -1, 'App tap on empty plate with low gold shows 金币不足 hint');
  if (appLocked) {
    var lCenter = EngineMod.getCellCenter(appLocked.row, appLocked.col);
    app._onPointerUp(lCenter.x, lCenter.y);
    assert(app.toast && app.toast.text.indexOf('解锁') !== -1, 'App tap on locked plate shows unlock hint');
  }
  app.engine.gold = 200;
  app._onPointerUp(eCenter.x, eCenter.y);
  assert(Boolean(appEmpty.unit), 'App tap on empty plate with enough gold directly summons hero');
})();

// 4. Module 3: Staggered hero unlocks, 15-min offline pot, 2-loss chef aid, daily 3-step quests, winStreak, defeat diagnosis, shortcut reward
(function () {
  Storage.reset();
  var h1 = Storage.getNextHeroUnlockHint();
  assert(h1 && h1.foodId === 'food_05' && h1.targetLevel === 2 && h1.foodName === Config.FOODS.food_05.name,
    'Next hero teaser dynamically points to food_05 (' + (h1 && h1.foodName) + ') at Lv.2');

  Storage.recordLevelWin(2, 3, 100, 5);
  assert(Storage.get().unlockedFoods.indexOf('food_05') !== -1 && Storage.get().unlockedFoods.indexOf('food_06') === -1, 'Lv.2 unlocks food_05');
  Storage.recordLevelWin(4, 3, 100, 5);
  assert(Storage.get().unlockedFoods.indexOf('food_06') !== -1 && Storage.get().unlockedFoods.indexOf('food_07') === -1, 'Lv.4 unlocks food_06');
  Storage.recordLevelWin(6, 3, 100, 5);
  assert(Storage.get().unlockedFoods.indexOf('food_07') !== -1 && Storage.get().unlockedFoods.indexOf('food_08') === -1, 'Lv.6 unlocks food_07');
  Storage.recordLevelWin(9, 3, 100, 5);
  assert(Storage.get().unlockedFoods.indexOf('food_08') !== -1, 'Lv.9 unlocks food_08');

  // Offline coins 15-min threshold
  Storage.reset();
  var now = Date.now();
  Storage.get().offline.lastActiveTs = now - 840 * 1000;
  assert(Storage.getOfflineCoins(now) === 0, 'Offline coins === 0 at 14 minutes (840s)');
  Storage.get().offline.lastActiveTs = now - 900 * 1000;
  var c15 = Storage.getOfflineCoins(now);
  assert(c15 >= 12, 'Offline coins >= 12 at 15 minutes (900s, got ' + c15 + ')');
  Storage.get().offline.lastActiveTs = now - 40000 * 1000;
  var cCap = Storage.getOfflineCoins(now);
  assert(cCap === 384, 'Offline coins capped at 8 hours (got ' + cCap + ')');

  // 2-loss Chef Aid (+120 start gold)
  Storage.reset();
  Storage.recordLevelFail(5);
  var eng1Loss = new EngineMod.BattleEngine(5, { mode: 'campaign' });
  assert(eng1Loss.chefAidBonusGold === 0, '1 failure does not trigger chef aid yet');
  Storage.recordLevelFail(5);
  var eng2Loss = new EngineMod.BattleEngine(5, { mode: 'campaign' });
  assert(eng2Loss.chefAidBonusGold === 120 && eng2Loss.gold >= 180,
    '2 consecutive failures grant +120 chef aid start gold (gold=' + eng2Loss.gold + ')');
  Storage.recordLevelWin(5, 3, 100, 5);
  assert(Storage.getLevelFailStreak(5) === 0, 'Winning clears fail streak for that level');

  // Win streak bonus (2 -> 10%, 6 -> 30% cap)
  assert(Storage.getWinStreakBonusPct(1) === 0 && Storage.getWinStreakBonusPct(2) === 10 && Storage.getWinStreakBonusPct(6) === 30 && Storage.getWinStreakBonusPct(10) === 30,
    'winStreak bonus scales 0% -> 10% (x2) -> 30% cap (x6+)');

  // Daily 3-step light quests + attendance chest
  Storage.reset();
  Storage.recordDailyQuestProgress({ wins: 1, merges: 8, props: 5 });
  var dqSt = Storage.getDailyQuestState();
  assert(dqSt.allDone && Storage.hasClaimableDailyQuest() && Storage.getHomeRedDots().daily === true,
    'Daily 3-step quests complete cleanly and trigger daily red dot');
  var cBefore = Storage.get().totalCoins;
  var iBefore = Storage.get().totalIngredients;
  var tBefore = Storage.get().summonTickets;
  var shBefore = Storage.get().skinShards;
  assert(Storage.claimDailyQuest('dq_win').ok && Storage.claimDailyQuest('dq_merge').ok && Storage.claimDailyQuest('dq_prop_daily').ok,
    'All 3 daily quests claim individually');
  assert(Storage.claimDailyQuestChest().ok, 'Daily full-attendance chest claims cleanly');
  assert(
    Storage.get().totalCoins === cBefore + 350 &&
    Storage.get().totalIngredients === iBefore + 6 &&
    Storage.get().summonTickets === tBefore + 1 &&
    Storage.get().skinShards === shBefore + 3,
    'Daily quest + chest rewards grant exact totals (+350c, +6ing, +1ticket, +3shards)'
  );

  // Defeat diagnosis priority: food upgrade -> decor -> tactical tip
  Storage.reset();
  var sd = Storage.get();
  sd.totalIngredients = 10;
  var dgFood = Storage.getDefeatDiagnosis(sd);
  assert(dgFood.kind === 'upgrade_food' && dgFood.actionId === 'btn_defeat_go_upgrade', 'Defeat diagnosis prioritizes food upgrade');
  sd.totalIngredients = 0;
  sd.totalCoins = 500;
  var dgDecor = Storage.getDefeatDiagnosis(sd);
  assert(dgDecor.kind === 'decor' && dgDecor.actionId === 'btn_defeat_go_decor', 'Defeat diagnosis falls back to kitchen upgrade/decor');
  sd.totalCoins = 0;
  var dgTip = Storage.getDefeatDiagnosis(sd);
  assert(dgTip.kind === 'tip' && dgTip.btnLabel === null, 'Defeat diagnosis shows tactical tip when no upgrades affordable');

  // Shortcut guide reward (+100 coins, once)
  Storage.reset();
  var sc1 = Storage.claimShortcutGuideReward();
  var sc2 = Storage.claimShortcutGuideReward();
  assert(sc1.ok && sc1.coins === 100 && !sc2.ok && Storage.get().totalCoins === 100,
    'Shortcut guide grants +100 coins once only');
})();

// 5. All 5 Devices Home (with btn_home_offline_pot) 0 AABB/capsule overlap + Signin teaser + Daily screen + Shortcut modal
(function () {
  Storage.reset();
  var save = Storage.get();
  save.offline.lastActiveTs = Date.now() - 1800 * 1000;
  var renderer = new RendererMod.Renderer();
  var profiles = [
    { name: 'SE 16:9', windowWidth: 375, windowHeight: 667, pixelRatio: 2, safeArea: { top: 20, bottom: 667, left: 0, right: 375 }, menuRect: { left: 281, right: 368, top: 24, bottom: 56, width: 87, height: 32 } },
    { name: 'iPhone 17', windowWidth: 402, windowHeight: 874, pixelRatio: 3, safeArea: { top: 62, bottom: 840, left: 0, right: 402 }, menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 } },
    { name: 'Android 20:9', windowWidth: 412, windowHeight: 915, pixelRatio: 2.625, safeArea: { top: 36, bottom: 890, left: 0, right: 412 }, menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 } },
    { name: 'Android 21:9', windowWidth: 360, windowHeight: 840, pixelRatio: 3, safeArea: { top: 34, bottom: 820, left: 0, right: 360 }, menuRect: { left: 266, right: 352, top: 38, bottom: 70, width: 86, height: 32 } },
    { name: 'iPad 3:4', windowWidth: 768, windowHeight: 1024, pixelRatio: 2, safeArea: { top: 24, bottom: 1004, left: 0, right: 768 }, menuRect: null }
  ];
  for (var pi = 0; pi < profiles.length; pi++) {
    var prof = profiles[pi];
    Platform.setSimulatedDevice(prof);
    var tr = { rects: [], texts: [], strokes: [] };
    var ctx = createMockCtx(tr);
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
    var hasMore = hits.some(function (h) { return h.id === 'btn_home_more_welfare'; });
    assert(hasMore && ov.length === 0 && capBad.length === 0,
      prof.name + ' Home (with 更多福利 drawer entry) 0 AABB/capsule overlap (' + ov.join(',') + ')');
  }
  Platform.setSimulatedDevice(null);
  renderer.render(createMockCtx({ rects: [], texts: [], strokes: [] }), { screen: 'HOME', save: save, homeMoreOpen: true, selectedChapter: 1, time: 1.0 });
  assert(renderer.hitRegions.some(function (h) { return h.id === 'btn_home_offline_pot'; }),
    'More Welfare drawer exposes btn_home_offline_pot');

  // Sign-in modal Tomorrow's Big Reward teaser
  var siTr = { texts: [], strokes: [] };
  renderer.render(createMockCtx(siTr), { screen: 'HOME', save: save, signinOpen: true, time: 1.0 });
  assert(siTr.texts.some(function (t) { return t.text.indexOf('明日登录即领') !== -1; }),
    'Sign-in modal displays Tomorrow\'s Big Reward teaser card');

  // Shortcut guide modal
  var scTr = { texts: [], strokes: [] };
  renderer.render(createMockCtx(scTr), { screen: 'HOME', save: save, shortcutModalOpen: true, time: 1.0 });
  assert(renderer.hitRegions.some(function (h) { return h.id === 'btn_shortcut_claim'; }) &&
    scTr.texts.some(function (t) { return t.text.indexOf('100') !== -1; }),
    'Shortcut guide modal renders claim CTA for +100 coins');

  // Daily screen renders quests + challenge board
  var dqTr = { texts: [], strokes: [] };
  renderer.render(createMockCtx(dqTr), { screen: 'DAILY', save: save, time: 1.0 });
  assert(dqTr.texts.some(function (t) { return t.text.indexOf('今日 3 步轻任务') !== -1; }) &&
    renderer.hitRegions.some(function (h) { return h.id === 'btn_daily_start'; }),
    'Daily screen renders 3-step light quest chain alongside challenge board');
})();

// 6. Package Red Lines (First pkg <= 1950 KB, Total <= 25 MB)
(function () {
  var wxFKB = firstPkgSize(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttFKB = firstPkgSize(path.join(ROOT, 'dist/douyin')) / 1024;
  var wxTMB = dirSize(path.join(ROOT, 'dist/wechat')) / (1024 * 1024);
  var ttTMB = dirSize(path.join(ROOT, 'dist/douyin')) / (1024 * 1024);
  assert(wxFKB > 0 && wxFKB <= 1950 && ttFKB > 0 && ttFKB <= 1950,
    'WeChat (' + wxFKB.toFixed(1) + ' KB) & Douyin (' + ttFKB.toFixed(1) + ' KB) first packages <= 1950 KB');
  assert(wxTMB > 0 && wxTMB <= 25 && ttTMB > 0 && ttTMB <= 25,
    'WeChat (' + wxTMB.toFixed(2) + ' MB) & Douyin (' + ttTMB.toFixed(2) + ' MB) total packages <= 25 MB');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
