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
  if (cond) {
    passed++;
    console.log('PASS:', msg);
  } else {
    failed++;
    console.error('FAIL:', msg);
  }
}

// 1. Module & Config checks
assert(Boolean(Config && Platform && Storage && Assets && Audio && Ad && EngineMod && RendererMod && Main), 'All 9 core modules loaded cleanly');
assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP is strictly false');
assert(Ad.IAPService.isEnabled() === false && Ad.IAPService.getCatalog().length === 0, 'IAPService disabled and catalog empty');
assert(Config.CHAPTER1_LEVELS.length === 10, 'Chapter 1 has 10 levels');
assert(Config.getFoodAtk('food_01', 1) === 12 && Config.getFoodAtk('food_01', 2) === 26 && Config.getFoodAtk('food_01', 5) === 364, 'ATK formula 2.2x->2.3x->2.4x->2.5x verified');

// 2. Summon pricing & 4th-summon pity guarantee
(function () {
  var eng = new EngineMod.BattleEngine(1, { rng: function () { return 0.1; } });
  eng.gold = 2000;
  var initialCount = eng.getBoardUnits().length;
  assert(initialCount === 2, 'Level 1 starts with 2 deployed foods');
  assert(eng.getSummonCost() === 50, '1st summon cost is 50 (first-summon discount)');
  eng.summon();
  assert(eng.getSummonCost() === 70, '2nd summon cost scales to 70');

  // Force 3 non-matching summons (empty board except 1 food_01 Lv2)
  eng.cells.forEach(function (c) { c.unit = null; });
  eng._placeUnit(0, 'food_01', 2, false);
  eng.noMatchStreak = 3;
  var res = eng.summon();
  assert(res.ok && res.unit.id === 'food_01', '4th summon pity guarantees existing board food_01');
})();

// 3. Merge, drag-drop, swap, bounce, and Lv1->Lv5 growth
(function () {
  var eng = new EngineMod.BattleEngine(2);
  var pairs = eng.getMergeablePairs();
  assert(pairs.length >= 1, 'Level 2 presetBoard starts with mergeable pair');
  var mergedCount = eng.mergeAll();
  assert(mergedCount >= 1 && eng.maxLevelReached >= 2, 'mergeAll upgrades unit to Lv2');

  // Manual drag merge
  eng._placeUnit(4, 'food_01', 1, false);
  eng._placeUnit(5, 'food_01', 1, false);
  var dropMerge = eng.tryDropUnit(4, 5);
  assert(dropMerge.ok && dropMerge.action === 'merge' && eng.cells[5].unit.level === 2, 'Manual drag-drop merges identical Lv1->Lv2');

  // Manual drag swap & locked cell bounce
  var dropSwap = eng.tryDropUnit(5, 3);
  assert(dropSwap.ok && dropSwap.action === 'swap', 'Manual drag-drop swaps to unlocked slot');
  var dropBounce = eng.tryDropUnit(3, 10);
  assert(!dropBounce.ok && dropBounce.action === 'bounce', 'Dropping on locked row 3 bounces back');
})();

// 4. Synergy activation (Happy Meal: Burger + Fries + MilkTea adjacent)
(function () {
  var eng = new EngineMod.BattleEngine(1);
  eng.cells.forEach(function (c) { c.unit = null; });
  eng._placeUnit(0, 'food_01', 1, false);
  eng._placeUnit(1, 'food_02', 1, false);
  eng._placeUnit(2, 'food_03', 1, false);
  eng.recomputeSynergies(false);
  assert(eng.activeSynergies.length === 1 && eng.activeSynergies[0].id === 'happy_meal', 'Adjacent Happy Meal synergy activates');
  assert(eng.synergyLinks.length === 2, 'Synergy generates 2 adjacent dashed links');
})();

// 5. Wok Hei 100 -> 10s Frenzy + Chef Spatula pushback & stun
(function () {
  var eng = new EngineMod.BattleEngine(1);
  eng.addWokHei(100);
  assert(eng.wokHeiTimer === 10.0 && eng.wokHei === 0, 'WokHei reaches 100 and triggers 10s frenzy');

  var enemy = eng._spawnEnemy('rat', 0);
  enemy.y = 500;
  var ok = eng.triggerSpatula();
  assert(ok && enemy.y < 500 && enemy.stunTimer >= 2.0, 'Chef Spatula knocks enemies back and stuns for 2s');
})();

// 6. Dynamic snack stealing & recovery
(function () {
  var eng = new EngineMod.BattleEngine(1);
  var e = eng._spawnEnemy('rat', 0);
  e.y = Config.LAYOUT.SNACK_LINE_Y + 2;
  eng.update(0.05);
  assert(e.carryingSnackIdx === 0 && eng.snacks[0].state === 'carried', 'Enemy at bottom grabs snack and enters carried state');
  eng._damageEnemy(e, 9999, {});
  assert(eng.snacks[0].state === 'returning', 'Killing thief puts snack into returning recovery arc');
  for (var t = 0; t < 30; t++) eng.update(0.05);
  assert(eng.snacks[0].state === 'intact', 'Returning snack restores to intact state');
})();

// 7. Roguelike 3-choice, diminishing returns, refresh & take-all
(function () {
  var eng = new EngineMod.BattleEngine(3);
  eng.triggerRoguelike();
  assert(eng.phase === 'ROGUELIKE' && eng.roguelikeChoices.length === 3, 'Roguelike 3-choice opens with 3 cards');
  var rOk = eng.refreshRoguelike();
  assert(rOk && eng.roguelikeChoices.length === 3, 'Roguelike refresh draws 3 new cards');
  eng.pickRoguelike(0);
  assert(eng.phase === 'PLAYING' && eng.pickedCards.length === 1, 'Picking roguelike card resumes battle');
})();

// 8. Headless full-level simulation for Levels 1, 2, 3, and 10 (Boss)
function createSeededRng(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function simulateLevel(levelId) {
  var eng = new EngineMod.BattleEngine(levelId, { rng: createSeededRng(20260000 + levelId) });
  var steps = 0;
  while (eng.phase !== 'WIN' && eng.phase !== 'FAIL' && steps < 8000) {
    steps++;
    if (eng.phase === 'ROGUELIKE') {
      eng.pickRoguelike(0);
    }
    if (levelId >= 10 && eng.canCallWaveEarly && eng.canCallWaveEarly() && eng.getBoardUnits().length >= 3 && eng.waveTimer > 0.6) {
      eng.callWaveEarly();
    }
    if (eng.canSummon()) {
      eng.summon();
    }
    if (eng.getMergeablePairs().length > 0) {
      eng.mergeAll();
    }
    if (levelId >= 10) {
      var buffEmpty = eng.cells.find(function (c) { return c.unlocked && !c.unit && c.buffType; });
      if (buffEmpty) {
        var nonBuff = eng.cells.find(function (c) { return c.unlocked && c.unit && !c.buffType; });
        if (nonBuff) eng.tryDropUnit(nonBuff.index, buffEmpty.index);
      }
      var prio = eng.enemies.find(function (e) { return !e._dead && !e.inTunnel && (e.carryingSnackIdx >= 0 || e.chargeTimer > 0 || e.isBoss); });
      if (prio) eng.focusedEnemyUid = prio.uid;
      if (eng.getBoardUnits().length >= 5 && eng.gold >= 120) {
        var bestCell = eng.cells.filter(function (c) { return c.unit && (c.plateLevel || 0) < 3; })
          .sort(function (a, b) { return b.unit.level - a.unit.level; })[0];
        if (bestCell) eng.upgradePlate(bestCell.index);
      }
    }
    if (eng.spatulaCd <= 0 && (eng.enemies.some(function (e) { return e.chargeTimer > 0; }) || eng.enemies.length >= 3)) {
      eng.triggerSpatula();
    }
    eng.update(0.05);
  }
  return eng;
}

[1, 2, 3, 10].forEach(function (lvId) {
  var sim = simulateLevel(lvId);
  assert(sim.phase === 'WIN', 'Headless simulation wins Level ' + lvId + ' cleanly (elapsed ' + Math.round(sim.elapsed) + 's)');
});

// 9. Web Mock Ad 3s countdown flow
(function () {
  Ad.resetSession();
  var rewarded = false;
  Ad.showRewardedAd('AD_05', {
    onReward: function () { rewarded = true; }
  });
  assert(Ad.getMockAdState() && Ad.getMockAdState().active, 'Mock ad modal activates in headless/web env');
  Ad.updateMockAd(3.1);
  assert(rewarded && !Ad.getMockAdState(), 'Mock ad completes after 3s and grants reward');
})();

// 10. Compliance & Originality Scan across deliverable files
(function () {
  var forbidden = [
    '\u690d\u7269',
    '\u50f5\u5c38',
    '\u66b4\u8d70\u690d\u7269\u56ed',
    '\u9633\u5149',
    '\u82b1\u56ed',
    '\u00a5',
    '\u5145\u503c',
    '\u8d2d\u4e70',
    'VIP',
    '\u62bd\u5956',
    '\u5f00\u7bb1',
    '\u5206\u4eab\u5f97'
  ];
  var filesToScan = [
    'preview.html',
    'game.js',
    'assets/README.md',
    'js/config.js',
    'js/platform.js',
    'js/storage.js',
    'js/assets.js',
    'js/audio.js',
    'js/ad.js',
    'js/engine.js',
    'js/renderer.js',
    'js/main.js'
  ];
  var violations = [];
  filesToScan.forEach(function (rel) {
    var content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    forbidden.forEach(function (word) {
      if (content.indexOf(word) !== -1) {
        violations.push(rel + ' contains ' + word);
      }
    });
  });
  assert(violations.length === 0, 'Zero compliance/originality violations (' + violations.join('; ') + ')');
})();

// 11. Package size check (< 4MB)
(function () {
  var totalBytes = 0;
  var dirs = ['js'];
  dirs.forEach(function (d) {
    fs.readdirSync(path.join(ROOT, d)).forEach(function (f) {
      totalBytes += fs.statSync(path.join(ROOT, d, f)).size;
    });
  });
  ['game.js', 'game.json'].forEach(function (f) {
    totalBytes += fs.statSync(path.join(ROOT, f)).size;
  });
  var kb = (totalBytes / 1024).toFixed(1);
  assert(totalBytes < 4 * 1024 * 1024, 'Mini-game first package size is ' + kb + ' KB (<< 4MB)');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
