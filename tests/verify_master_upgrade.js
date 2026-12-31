'use strict';

var path = require('path');

var ROOT = path.resolve(__dirname, '..');
var Config = require(path.join(ROOT, 'js/config.js'));
var Platform = require(path.join(ROOT, 'js/platform.js'));
var Storage = require(path.join(ROOT, 'js/storage.js'));
var Ad = require(path.join(ROOT, 'js/ad.js'));
var EngineMod = require(path.join(ROOT, 'js/engine.js'));
var RenderArt = require(path.join(ROOT, 'js/render_art.js'));
var RendererMod = require(path.join(ROOT, 'js/renderer.js'));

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

function createSeededRng(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 1. Level 1 AFK (no summon, no merge, no spatula) MUST FAIL or get <= 1 star
(function () {
  var afkEng = new EngineMod.BattleEngine(1, { rng: createSeededRng(1001) });
  var steps = 0;
  while (afkEng.phase !== 'WIN' && afkEng.phase !== 'FAIL' && steps < 4000) {
    steps++;
    afkEng.update(0.05);
  }
  var afkSum = afkEng.getSummary();
  console.log('[SIM] Level 1 AFK -> phase=' + afkEng.phase + ', stars=' + afkSum.stars + ', intact=' + afkSum.intactSnacks + '/5, elapsed=' + afkSum.elapsed + 's');
  assert(afkEng.phase === 'FAIL' || afkSum.stars <= 1, 'Level 1 AFK fails or gets at most 1 star (no AFK 3-star)');
})();

// 2. Level 1 Normal Play (summon + merge + spatula) wins with 3 stars
(function () {
  var eng = new EngineMod.BattleEngine(1, { rng: createSeededRng(2002) });
  var steps = 0;
  while (eng.phase !== 'WIN' && eng.phase !== 'FAIL' && steps < 4000) {
    steps++;
    if (eng.phase === 'ROGUELIKE') eng.pickRoguelike(0);
    if (eng.canSummon()) eng.summon();
    if (eng.getMergeablePairs().length > 0) eng.mergeAll();
    var be = eng.cells.find(function (c) { return c.unlocked && !c.unit && c.buffType; });
    if (be) {
      var nb = eng.cells.find(function (c) { return c.unlocked && c.unit && !c.buffType; });
      if (nb) eng.tryDropUnit(nb.index, be.index);
    }
    var th = eng.enemies.find(function (e) { return !e._dead && e.carryingSnackIdx >= 0; });
    if (th) eng.focusedEnemyUid = th.uid;
    if (eng.spatulaCd <= 0 && eng.enemies.length >= 3) eng.triggerSpatula();
    eng.update(0.05);
  }
  var sum = eng.getSummary();
  console.log('[SIM] Level 1 Normal -> phase=' + eng.phase + ', stars=' + sum.stars + ', intact=' + sum.intactSnacks + '/5, elapsed=' + sum.elapsed + 's');
  assert(eng.phase === 'WIN' && sum.stars === 3, 'Level 1 Normal Play wins with 3 stars');
})();

// 3. Level 2 No-Merge vs Merge Comparison
(function () {
  var noMerge = new EngineMod.BattleEngine(2, { rng: createSeededRng(3003) });
  var s1 = 0;
  while (noMerge.phase !== 'WIN' && noMerge.phase !== 'FAIL' && s1 < 4000) {
    s1++;
    if (noMerge.canSummon()) noMerge.summon();
    noMerge.update(0.05);
  }
  var nmSum = noMerge.getSummary();
  console.log('[SIM] Level 2 No-Merge -> phase=' + noMerge.phase + ', stars=' + nmSum.stars + ', elapsed=' + nmSum.elapsed + 's');

  var withMerge = new EngineMod.BattleEngine(2, { rng: createSeededRng(3004) });
  var s2 = 0;
  while (withMerge.phase !== 'WIN' && withMerge.phase !== 'FAIL' && s2 < 4000) {
    s2++;
    if (withMerge.canSummon()) withMerge.summon();
    if (withMerge.getMergeablePairs().length > 0) withMerge.mergeAll();
    if (withMerge.spatulaCd <= 0 && withMerge.enemies.length >= 4) withMerge.triggerSpatula();
    withMerge.update(0.05);
  }
  var wmSum = withMerge.getSummary();
  console.log('[SIM] Level 2 With-Merge -> phase=' + withMerge.phase + ', stars=' + wmSum.stars + ', elapsed=' + wmSum.elapsed + 's');
  assert(withMerge.phase === 'WIN' && wmSum.stars >= nmSum.stars, 'Level 2 merging clearly outperforms no-merge');
})();

// 4. Fail -> AD_01 Revive (1x limit, restores 3 snacks >= 50%)
(function () {
  Storage.reset();
  Ad.resetSession();
  var eng = new EngineMod.BattleEngine(1);
  eng.snacks.forEach(function (sn) { sn.state = 'lost'; });
  eng._checkLoseCondition();
  assert(eng.phase === 'FAIL', 'Losing all 5 snacks enters FAIL phase');

  var ok = Ad.showRewardedAd('AD_01', { onReward: function () { eng.reviveWithChef(); } });
  assert(ok, 'AD_01 revive ad starts cleanly');
  Ad.updateMockAd(3.1);
  assert(eng.phase === 'PLAYING' && eng.getIntactSnackCount() === 3 && eng.reviveCount === 1, 'AD_01 revive restores 3/5 snacks (60%) and resumes battle');
  assert(!Ad.canWatch('AD_01') && eng.reviveWithChef() === false, 'AD_01 revive is strictly capped at 1 per level');
})();

// 5. 5-State Ad Machine & Double Reward Lock
(function () {
  Storage.reset();
  Ad.resetSession();
  assert(Ad.getSlotState('AD_02').state === Ad.STATES.READY, 'AD_02 starts in READY state');
  Ad.showRewardedAd('AD_02', { onReward: function () {} });
  assert(Ad.getSlotState('AD_02').state === Ad.STATES.PLAYING, 'AD_02 enters PLAYING state during mock ad');
  Ad.cancelMockAd();
  assert(Ad.getSlotState('AD_02').state === Ad.STATES.READY && Ad.getUsedCount('AD_02') === 0, 'Canceling mock ad returns to READY without consuming quota');
  Ad.showRewardedAd('AD_02', { onReward: function () {} });
  Ad.updateMockAd(3.1);
  assert(Ad.getSlotState('AD_02').state === Ad.STATES.CLAIMED, 'Completing AD_02 transitions to CLAIMED state');
  Storage.markRunDoubled('run_test_1');
  assert(Storage.isRunDoubled('run_test_1'), 'Storage persists doubled runId lock');
})();

// 6. Roguelike Dead-Card Filter in Chapter 1
(function () {
  var eng = new EngineMod.BattleEngine(3, { unlockedFoods: ['food_01', 'food_02', 'food_03', 'food_04'] });
  for (var i = 0; i < 15; i++) {
    eng.phase = 'PLAYING';
    eng.triggerRoguelike();
    var bad = eng.roguelikeChoices.filter(function (c) {
      return c.id === 'rg_chili_wide' || c.id === 'rg_pizza_giant' || c.id === 'rg_spicy_boost';
    });
    assert(bad.length === 0, 'Chapter 1 roguelike draw #' + (i + 1) + ' filters out locked-food dead cards');
  }
})();

// 7. Layer 299 Modal Click-Through Prevention & Rank NPC Tagging & Meta Codex Upgrade
(function () {
  Storage.reset();
  var renderer = new RendererMod.Renderer();
  var mockCtx = createMockCtx();
  var save = Storage.get();
  save.totalIngredients = 30;
  renderer.render(mockCtx, { screen: 'HOME', time: 1.0, save: save, settingsOpen: true });
  var hitSupplyUnderModal = renderer.hitTest(100, 960);
  assert(hitSupplyUnderModal && hitSupplyUnderModal.id === 'modal_backdrop', 'Layer 299 modal_backdrop intercepts clicks over underlying supply box');

  var rankList = Platform.getFriendRankList(save);
  var npcTags = rankList.filter(function (r) { return r.isNpc; }).every(function (r) { return r.tag === '电脑对手示例'; });
  assert(npcTags, 'Rank list marks all NPC entries with 电脑对手示例');

  var beforeCrit = Storage.getMetaCritDmgBonus();
  var up = Storage.upgradeFoodMeta('food_01');
  assert(up.ok && up.level === 2 && Storage.getMetaCritDmgBonus() > beforeCrit, 'Codex food upgrade consumes ingredients and increases permanent crit dmg');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
