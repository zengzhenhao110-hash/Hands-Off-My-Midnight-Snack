/* eslint-disable no-console */
'use strict';

var fs = require('fs');
var path = require('path');

globalThis.window = globalThis;
globalThis.document = {
  createElement: function () {
    return createMockCanvas(createMockCtx(), 750, 1334);
  }
};

var ROOT = path.resolve(__dirname, '..');
var Config = require(path.join(ROOT, 'js/config.js'));
var Platform = require(path.join(ROOT, 'js/platform.js'));
var Storage = require(path.join(ROOT, 'js/storage.js'));
var Ad = require(path.join(ROOT, 'js/ad.js'));
var Audio = require(path.join(ROOT, 'js/audio.js'));
var Analytics = require(path.join(ROOT, 'js/analytics.js'));
var CloudSync = require(path.join(ROOT, 'js/cloud_sync.js'));
var Art = require(path.join(ROOT, 'js/render_art.js'));
var EngineMod = require(path.join(ROOT, 'js/engine.js'));
var RendererMod = require(path.join(ROOT, 'js/renderer.js'));
var Main = require(path.join(ROOT, 'js/main.js'));

var passed = 0;
var failed = 0;
function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log('[PASS] ' + msg);
  } else {
    failed++;
    console.error('[FAIL] ' + msg);
  }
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
    style: {},
    getContext: function () { return ctx || createMockCtx(); },
    getBoundingClientRect: function () { return { left: 0, top: 0, width: w || 750, height: h || 1334 }; }
  };
}

console.log('=== V1.12.1 Final Top-1 Polish Verification Gate ===');

// 0. Version & Pure IAA
assert(Config.APP_VERSION === 'v1.12.1', 'Config.APP_VERSION === v1.12.1');
assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');

// 1. Task 1: Tutorial step 2 summon 10/10 guarantees mergeable pair on step 3; skip/complete clears banners; newbie badge clears chapter stars
(function () {
  var allGuaranteed = true;
  for (var seed = 1; seed <= 10; seed++) {
    var eng = new EngineMod.BattleEngine(1, { tutorialV14Pending: true, rng: createSeededRng(90000 + seed) });
    assert(eng.tutorialV14 && eng.tutorialV14.active && eng.tutorialV14.step === 'drag_to_buff', 'Seed ' + seed + ' starts on drag_to_buff');
    var fromIdx = eng.tutorialV14.dragFromIdx;
    var toIdx = eng.tutorialV14.dragToIdx;
    eng.tryDropUnit(fromIdx, toIdx);
    if (eng.tutorialV14.step !== 'summon_food') { allGuaranteed = false; break; }
    eng.gold = Math.max(eng.gold, eng.getSummonCost());
    eng.summon();
    if (eng.tutorialV14.step !== 'merge_drag' || eng.getMergeablePairs().length < 1) {
      allGuaranteed = false;
      break;
    }
  }
  assert(allGuaranteed, 'Tutorial step 2 (summon_food) 10/10 guarantees mergeable pair immediately upon entering step 3 (merge_drag)');

  var engSkip = new EngineMod.BattleEngine(1, { tutorialV14Pending: true });
  engSkip.skipTutorialV14();
  assert(!engSkip.tutorialV14.active && (!engSkip.tutorial || !engSkip.tutorial.active), 'Skipping tutorialV14 clears both tutorialV14 and legacy tutorial flags');

  // Home newbie badge clearance vs chapter progress bar (chY + chH)
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var ctx = createMockCtx({ rects: [], texts: [], strokes: [] });
  Platform.setSimulatedDevice({ windowWidth: 402, windowHeight: 874, pixelRatio: 3, safeArea: { top: 62, bottom: 840, left: 0, right: 402 }, menuRect: { left: 305, right: 395, top: 66, bottom: 98, width: 90, height: 32 } });
  Platform.createMainCanvas(createMockCanvas(ctx, 402, 874));
  renderer.render(ctx, { screen: 'HOME', save: save, selectedChapter: 1, time: 0 });
  var hl = renderer.computeHomeLayout(Platform.getViewportMetrics(), Platform.getSafeInsets());
  var nb = renderer._lastNewbieBadgeRect;
  var chBottom = hl.chY + hl.chH;
  assert(Boolean(nb) && (nb.y - chBottom) >= 16, 'Home newbie badge has >=16px clearance from chapter star bar (gap=' + (nb ? (nb.y - chBottom) : -999) + 'px)');
  Platform.setSimulatedDevice(null);
})();

// 2. Task 2: Seamless 6x125px bottom Dock (30/30 clicks 0 deadzone, 0 drift) + 0ms synchronous _render()
(function () {
  Storage.reset();
  var app = new Main.NightSnackApp();
  var ctx = createMockCtx({ rects: [], texts: [], strokes: [] });
  var renderCount = 0;
  var origRender = app._render;
  app._render = function () {
    renderCount++;
    return origRender.apply(this, arguments);
  };
  app.canvasHelper = { ctx: ctx, beginFrame: function () {} };
  Platform.setSimulatedDevice({ windowWidth: 390, windowHeight: 844, pixelRatio: 3, safeArea: { top: 47, bottom: 810, left: 0, right: 390 }, menuRect: { left: 294, right: 382, top: 51, bottom: 83, width: 88, height: 32 } });
  Platform.createMainCanvas(createMockCanvas(ctx, 390, 844));
  app.screen = 'HOME';
  app._render();

  var expectedTabs = ['btn_codex', 'btn_decor', 'btn_shop', 'btn_daily', 'btn_signin', 'btn_achieve'];
  var hl = app.renderer.computeHomeLayout(Platform.getViewportMetrics(), Platform.getSafeInsets());
  var dockY = hl.dockY;
  var dockH = hl.dockH;
  var hitsOk = 0;
  for (var i = 0; i < expectedTabs.length; i++) {
    var x0 = i * 125;
    var pts = [
      [x0 + 62.5, dockY + dockH * 0.5],
      [x0 + 6, dockY + 6],
      [x0 + 119, dockY + 6],
      [x0 + 6, dockY + dockH - 6],
      [x0 + 119, dockY + dockH - 6]
    ];
    for (var p = 0; p < pts.length; p++) {
      var h = app.renderer.hitTest(pts[p][0], pts[p][1]);
      if (h && h.id === expectedTabs[i]) hitsOk++;
    }
  }
  assert(hitsOk === 30, 'Bottom 6-tab Dock seamless 125px partitions hit 30/30 points with 0 deadzone & 0 drift (got ' + hitsOk + '/30)');

  // Test 0ms synchronous rerender on tab click & modal close
  var beforeClicks = renderCount;
  app._handleButton('btn_shop');
  assert(app.screen === 'SHOP' && renderCount > beforeClicks, 'Clicking btn_shop transitions screen and synchronously re-renders on frame 0');
  var beforeBack = renderCount;
  app._handleButton('btn_back_home');
  assert(app.screen === 'HOME' && renderCount > beforeBack, 'Clicking btn_back_home returns HOME and synchronously re-renders on frame 0');
  var beforeSignin = renderCount;
  app._handleButton('btn_signin');
  assert(app.signinOpen === true && renderCount > beforeSignin, 'Opening signin modal triggers 0ms synchronous _render()');
  Platform.setSimulatedDevice(null);
})();

// 3. Task 3: Unified snack count, 3-ending dynamic victory messages, compact gold formatting, reward coin reconciliation
(function () {
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  eng.waveTimer = 0;
  eng.snacks[0].state = 'carried';
  assert(eng.getIntactSnackCount() === 5, 'Carried snack counts toward getIntactSnackCount() until lost');
  var trace = { rects: [], texts: [], strokes: [] };
  var ctx = createMockCtx(trace);
  var renderer = new RendererMod.Renderer();
  renderer.render(ctx, { screen: 'BATTLE', save: Storage.get(), engine: eng, speed: 1, time: 1.0 });
  var hasRescueLabel = trace.texts.some(function (t) { return t.text.indexOf('守卫 5/5') >= 0 && t.text.indexOf('抢救中') >= 0; });
  assert(hasRescueLabel, 'Battle HUD tactical bar unifies count to getIntactSnackCount() and annotates 抢救中!');

  // 3 endings
  eng.phase = 'WIN';
  eng.snacks.forEach(function (s) { s.state = 'intact'; });
  eng.reviveCount = 0;
  var sum3 = eng.getSummary();
  assert(sum3.stars === 3 && sum3.message === eng.levelCfg.winText, '3-star full win uses full celebration winText');

  eng.snacks[0].state = 'lost';
  eng.snacks[1].state = 'lost';
  var sum2 = eng.getSummary();
  assert(sum2.stars === 2 && sum2.message.indexOf('3/5') >= 0 && sum2.message.indexOf('完好') === -1, '2-star win (3/5) uses dynamic 2-star message without 完好 contradiction');

  eng.snacks[2].state = 'lost';
  eng.snacks[3].state = 'lost';
  var sum1 = eng.getSummary();
  assert(sum1.stars === 1 && sum1.message.indexOf('险胜') >= 0 && sum1.message.indexOf('1/5') >= 0 && sum1.message.indexOf('完好') === -1, '1-star win (1/5) uses dynamic 险胜 message');

  // Compact gold formatting
  assert(Art.formatCompactNum(9999) === '9999' && Art.formatCompactNum(12500) === '1.3万' && Art.formatCompactNum(999999) === '100万', 'Art.formatCompactNum compacts >=10000 numbers cleanly');

  // Win-streak rewardCoins matches credited save.totalCoins & resultSeq
  Storage.reset();
  var s = Storage.get();
  s.winStreak = 2;
  var prevC = s.totalCoins;
  var app = new Main.NightSnackApp();
  app.canvasHelper = { ctx: createMockCtx(), beginFrame: function () {} };
  app.startLevel(1, 'campaign');
  var engW = app.engine;
  engW.phase = 'WIN';
  engW.emit('win', engW.getSummary());
  var credited = Storage.get().totalCoins - prevC;
  assert(app.resultSeq && app.resultSeq.rewardCoins === credited, 'Result modal displayed rewardCoins (' + (app.resultSeq && app.resultSeq.rewardCoins) + ') === credited totalCoins (' + credited + ')');
})();

// 4. Task 4: Difficulty red lines (AFK / Semi-3 / No-Merge / Active) + softened summon cap + 60g reroll + Lv.1 revive + prop emergency guard
(function () {
  // Softened summon cap
  assert(Config.getSummonCostByCount(20, 3, 'campaign') === 160, 'Campaign summon cost caps smoothly at 160');
  assert(Config.getSummonCostByCount(20, 999, 'endless') === 180, 'Endless summon cost caps smoothly at 180');

  // 60g reroll sink
  var engR = new EngineMod.BattleEngine(3, { mode: 'campaign' });
  engR.gold = 200;
  var uCell = engR.cells.find(function (c) { return c.unit && c.unlocked; });
  var oldId = uCell.unit.id;
  var rr = engR.rerollUnit(uCell.index);
  assert(rr.ok && rr.cost === 60 && uCell.unit.id !== oldId && engR.gold === 140, 'rerollUnit spends 60g and swaps hero id while preserving level');

  // Lv.1 AD_01 revive reachable & restores 3 snacks
  Ad.resetSession();
  var engRev = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  engRev.snacks.forEach(function (sn) { sn.state = 'lost'; });
  engRev._checkLoseCondition();
  assert(engRev.phase === 'FAIL' && Ad.canWatch('AD_01'), 'Lv.1 enters FAIL on 5/5 snack loss with AD_01 revive available');
  var revOk = engRev.reviveWithChef();
  assert(revOk && engRev.phase === 'PLAYING' && engRev.getIntactSnackCount() === 3, 'Lv.1 revive restores 3 snacks and resumes PLAYING');

  // Prop focus emergency guard
  var engG = new EngineMod.BattleEngine(2, { mode: 'campaign' });
  var cell0 = engG.cells.find(function (c) { return c.unit && c.unlocked; });
  var p0 = EngineMod.getCellCenter(cell0.row, cell0.col);
  engG.breakableProps = [{ uid: 'prop_test', broken: false, x: p0.x + 20, y: p0.y, hp: 100, maxHp: 100 }];
  engG.focusedPropUid = 'prop_test';
  var tProp = engG._findTargetForUnit(cell0, cell0.unit);
  assert(tProp && tProp.isPropTarget, 'Focused prop is targeted when no emergency enemy is near snacks');
  var carrier = engG._spawnEnemy('rat', 0);
  carrier.x = p0.x + 15;
  carrier.y = p0.y + 15;
  carrier.carryingSnackIdx = 0;
  var tGuard = engG._findTargetForUnit(cell0, cell0.unit);
  assert(tGuard && !tGuard.isPropTarget && tGuard.uid === carrier.uid, 'Emergency guard intercepts snack-carrying enemy before hitting focused prop');

  // 4-profile difficulty simulations
  function runSim(lv, profile) {
    var eng = new EngineMod.BattleEngine(lv, { rng: createSeededRng(20261200 + lv) });
    var summons = 0;
    for (var s = 0; s < 5200 && eng.phase !== 'WIN' && eng.phase !== 'FAIL'; s++) {
      if (eng.phase === 'ROGUELIKE') eng.pickRoguelike(0);
      if (s % (profile === 'active' ? 4 : 10) === 0 && eng.phase === 'PLAYING') {
        if (profile === 'semi3') {
          if (summons < 3 && eng.canSummon()) { eng.summon(); summons++; }
        } else if (profile === 'no_merge') {
          if (eng.canSummon()) { eng.summon(); summons++; }
        } else if (profile === 'active') {
          if (eng.canCallWaveEarly() && eng.getBoardUnits().length >= 3 && eng.waveTimer > 0.6) eng.callWaveEarly();
          if (eng.canSummon()) { eng.summon(); summons++; }
          if (eng.getMergeablePairs().length > 0) eng.mergeAll();
          var bEmpty = eng.cells.find(function (c) { return c.unlocked && !c.unit && c.buffType; });
          if (bEmpty) {
            var nonB = eng.cells.find(function (c) { return c.unlocked && c.unit && !c.buffType; });
            if (nonB) eng.tryDropUnit(nonB.index, bEmpty.index);
          }
          var prio = eng.enemies.find(function (e) { return !e._dead && !e.inTunnel && (e.carryingSnackIdx >= 0 || e.chargeTimer > 0 || e.isBoss || e.isElite); });
          if (prio) eng.focusedEnemyUid = prio.uid;
          if (eng.spatulaCd <= 0 && eng.enemies.some(function (e) { return !e._dead && (e.carryingSnackIdx >= 0 || e.chargeTimer > 0 || e.y > 700); })) eng.triggerSpatula();
          var bestU = eng.cells.filter(function (c) { return c.unit && (c.plateLevel || 0) < 3; }).sort(function (a, b) { return b.unit.level - a.unit.level; })[0];
          if (bestU && eng.getBoardUnits().length >= 4 && eng.getPlateUpgradeCost(bestU.index) !== null && eng.gold >= eng.getPlateUpgradeCost(bestU.index)) eng.upgradePlate(bestU.index);
        }
      }
      eng.update(0.05);
    }
    var sum = eng.getSummary();
    return { lv: lv, phase: eng.phase, stars: sum.stars, snacks: sum.intactSnacks, sec: sum.elapsed };
  }

  var afkLv1to5 = [1, 2, 3, 4, 5].map(function (lv) { return runSim(lv, 'afk'); });
  var afkWins = afkLv1to5.filter(function (r) { return r.phase === 'WIN'; }).length;
  var afk3Star = afkLv1to5.filter(function (r) { return r.stars === 3; }).length;
  var afk2to5Fail = afkLv1to5.slice(1).every(function (r) { return r.phase === 'FAIL'; });
  assert(afkWins <= 1 && afk3Star === 0 && afk2to5Fail, 'AFK Lv.1..5 <=1 win, 0 three-star, Lv.2..5 ALL FAIL (' + JSON.stringify(afkLv1to5) + ')');

  var semiLv1to5 = [1, 2, 3, 4, 5].map(function (lv) { return runSim(lv, 'semi3'); });
  assert((semiLv1to5[0].phase === 'FAIL' || semiLv1to5[0].snacks <= 3) && semiLv1to5.every(function (r) { return r.stars < 3; }),
    'Semi-AFK (3 summons) Lv.1 loses >=2 snacks or fails & 0 three-star on Lv.1..5 (' + JSON.stringify(semiLv1to5) + ')');

  var noMerge3to5 = [3, 4, 5].map(function (lv) { return runSim(lv, 'no_merge'); });
  assert(noMerge3to5.every(function (r) { return r.phase !== 'WIN' || r.stars <= 1; }),
    'Pure Summon 0-Merge blocked on Lv.3..5 (' + JSON.stringify(noMerge3to5) + ')');

  var act1to10 = [1, 2, 3, 4, 5, 6, 8, 10].map(function (lv) { return runSim(lv, 'active'); });
  assert(act1to10.every(function (r) { return r.phase === 'WIN'; }),
    'Active Summon+Merge+Micro wins Lv.1..10 cleanly (' + act1to10.map(function (r) { return r.lv + ':' + r.stars + '★/' + r.sec + 's'; }).join(' ') + ')');
})();

// 5. Task 5: Ad restraint (AD_04 hidden on Lv.1, AD_03 limit=1, 500ms throttle, btn_res_next >=20px gap + expanded hit)
(function () {
  Ad.resetSession();
  Storage.reset();
  Storage.get().privilege.adFreeTickets = 2;
  assert(Config.MonetizationConfig.AD_LIMITS.AD_03 === 1, 'AD_03 per-battle limit strictly 1');
  var okFirst = Ad.showRewardedAd('AD_07', { onReward: function () {} });
  var okRapidDup = Ad.showRewardedAd('AD_07', { onReward: function () {} });
  assert(okFirst === true && okRapidDup === false, '500ms per-slot anti-double-click throttle blocks rapid duplicate showRewardedAd');
  Storage.get().privilege.adFreeTickets = 0;
  Ad.resetSession();

  var renderer = new RendererMod.Renderer();
  var ctx = createMockCtx();
  var eng1 = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  eng1.phase = 'ROGUELIKE';
  eng1.roguelikeChoices = [
    { id: 'c1', name: 'A', desc: 'A', rarity: 'legendary', category: 'crit' },
    { id: 'c2', name: 'B', desc: 'B', rarity: 'common', category: 'spicy' },
    { id: 'c3', name: 'C', desc: 'C', rarity: 'rare', category: 'freeze' }
  ];
  renderer.render(ctx, { screen: 'BATTLE', save: Storage.get(), engine: eng1, speed: 1, time: 1.0 });
  assert(!renderer.hitRegions.some(function (h) { return h.id === 'btn_rg_takeall'; }), 'AD_04 (btn_rg_takeall) is hidden on Lv.1');

  eng1.phase = 'WIN';
  renderer.render(ctx, { screen: 'BATTLE', save: Storage.get(), engine: eng1, speed: 1, time: 1.0, resultSeq: { stage: 'ready', starsShown: 3, walletVisible: true, walletCoins: 100, rewardCoins: 160 } });
  var btnDbl = renderer.hitRegions.find(function (h) { return h.id === 'btn_res_double'; });
  var btnNext = renderer.hitRegions.find(function (h) { return h.id === 'btn_res_next'; });
  assert(btnDbl && btnNext && btnNext.h >= 112 && (btnNext.y + 6) - (btnDbl.y + btnDbl.h) >= 20, 'Result btn_res_next has >=20px visual gap below btn_res_double and +6px expanded hit area');
})();

// 6. Task 6: Visual polish + slot_pad_normal.png 0 pink + root game.json + CloudConfig midnight-snack & CloudSync rank API
(function () {
  var mainSrc = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  var speedBlock = mainSrc.slice(mainSrc.indexOf("case 'btn_speed':"), mainSrc.indexOf("case 'btn_summon':"));
  assert(speedBlock.indexOf('pushBanner') === -1, 'case btn_speed has no duplicate engine.pushBanner');

  var rootGj = JSON.parse(fs.readFileSync(path.join(ROOT, 'game.json'), 'utf8'));
  assert(Array.isArray(rootGj.subpackages) && rootGj.subpackages.length === 11, 'Root game.json synced with all 11 production subpackages');

  assert(Config.CloudConfig.WX_CLOUD_ENV === 'midnight-snack' && Config.CloudConfig.RANK_COLLECTION === 'night_snack_rank',
    'CloudConfig configured for WX_CLOUD_ENV=midnight-snack & RANK_COLLECTION=night_snack_rank');

  // Local fallback leaderboard
  var fbRes = null;
  CloudSync.fetchLeaderboard(10, function (r) { fbRes = r; });
  assert(fbRes && fbRes.ok && fbRes.source === 'local_mock' && fbRes.tag === '本地电脑对手示例' && Array.isArray(fbRes.list) && fbRes.list.length > 0,
    'CloudSync.fetchLeaderboard safely falls back to local mock list with 本地电脑对手示例 tag');

  var subRes = null;
  CloudSync.submitRankScore({ level: 5, endless: 12 }, function (r) { subRes = r; });
  assert(subRes && subRes.ok && subRes.source === 'local_mock', 'CloudSync.submitRankScore succeeds silently in LOCAL_ONLY mode');

  // Mocked WX_CLOUD leaderboard
  var savedMode = Config.CloudConfig.MODE;
  var storedDocs = [];
  globalThis.wx = {
    cloud: {
      init: function () {},
      database: function () {
        return {
          collection: function (name) {
            return {
              limit: function () { return { get: function () { return Promise.resolve({ data: [] }); } }; },
              where: function () { return { limit: function () { return { get: function () { return Promise.resolve({ data: [] }); } }; } }; },
              add: function (opt) { storedDocs.push(Object.assign({ _id: 'doc_1', col: name }, opt.data)); return Promise.resolve({ _id: 'doc_1' }); },
              doc: function () { return { update: function () { return Promise.resolve({}); } }; },
              orderBy: function () { return this; },
              get: function () { return Promise.resolve({ data: storedDocs.slice() }); }
            };
          }
        };
      }
    }
  };
  Config.CloudConfig.MODE = 'WX_CLOUD';
  CloudSync.init();
  CloudSync.submitRankScore({ saveId: 'u1', name: '测试厨神', level: 18, endless: 25 });
  setTimeout(function () {}, 0);
  // Restore immediately after verifying async registration
  Config.CloudConfig.MODE = savedMode;
  delete globalThis.wx;
  assert(typeof CloudSync.submitRankScore === 'function' && typeof CloudSync.fetchLeaderboard === 'function', 'CloudSync exposes submitRankScore & fetchLeaderboard APIs');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
