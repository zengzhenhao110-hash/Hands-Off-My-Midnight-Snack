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

// 1. All 10 modules loaded
assert(Boolean(Config && Platform && Storage && Assets && Audio && Ad && EngineMod && RenderArt && RendererMod && Main), 'All 10 Stage 2 modules loaded cleanly');

// 2. Full Stage 2 content tables
assert(Object.keys(Config.FOODS).length === 18, 'All 18 food units configured');
assert(Config.ENEMY_CODEX_KEYS.length >= 12, 'All 12+ enemy types configured');
assert(Config.BOSS_CODEX_KEYS.length >= 5, 'All 5+ chapter bosses configured');
assert(Config.CHAPTERS.length >= 5 && Config.LEVELS.length >= 50, 'All 5+ chapters and 50+ levels configured');
assert(Config.getLevelConfig(11).openSlots === 10 && Config.getLevelConfig(21).openSlots === 12, 'Grid slots scale 8 -> 10 -> 12 across chapters');

// 3. Meta-progression: Decor (+10% cap), Codex, Signin, Achievements, Offline
(function () {
  Storage.reset();
  Storage.unlockAllForDebug();
  assert(Storage.get().unlockedLevel >= 50, 'unlockAllForDebug unlocks all levels');

  var bonusBefore = Storage.getGlobalDecorAtkBonus();
  assert(bonusBefore === 0, 'Initial decor attack bonus is 0%');
  Config.DECOR_ITEMS.forEach(function (it) {
    var r = Storage.upgradeDecor(it.id);
    assert(r.ok, 'Upgraded decor: ' + it.id);
  });
  assert(Storage.getGlobalDecorAtkBonus() === 0.10, 'Decor attack bonus caps cleanly at +10%');

  var codexRes = Storage.claimCodexReward('foods', 'food_01');
  assert(codexRes.ok && codexRes.coins === 40, 'Codex unlock claim grants 40 coins');

  var signRes = Storage.claimSignin();
  assert(signRes.ok && Storage.get().signin.daysClaimed === 1, '7-day sign-in claims Day 1 reward');

  Storage.recordStats({ merges: 12, kills: 120, wins: 6, wokHeis: 4, bossKills: 2, endlessBest: 10 });
  var achRes = Storage.claimAchievement('ach_merge_10');
  assert(achRes.ok && Storage.get().achievements.equippedTitle === '合成大师', 'Achievement claim grants coins and equips title');

  var threeHoursAgo = Date.now() - 3 * 3600 * 1000;
  Storage.get().offline.lastActiveTs = threeHoursAgo;
  assert(Storage.getOfflineCoins() > 0, 'Offline coins accrue after 2+ hours');
})();

// 4. All 8 Ad Slots (AD_01 .. AD_08) + IAP strictly disabled
(function () {
  assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');
  assert(Ad.IAPService.isEnabled() === false && Ad.IAPService.getCatalog().length === 0, 'IAPService disabled');

  ['AD_06', 'AD_07', 'AD_08'].forEach(function (slot) {
    Ad.resetSession();
    var rewarded = false;
    var ok = Ad.showRewardedAd(slot, { onReward: function () { rewarded = true; } });
    assert(ok, 'Ad slot ' + slot + ' triggers mock ad cleanly');
    Ad.updateMockAd(3.1);
    assert(rewarded, 'Ad slot ' + slot + ' grants reward after 3s');
  });
})();

// 5. Headless campaign simulation for Boss Levels 10, 20, 30, 40, 50 + Daily + Endless
function createSeededRng(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function simBattle(lvId, mode, maxSteps) {
  var eng = new EngineMod.BattleEngine(lvId, {
    mode: mode || 'campaign',
    rng: createSeededRng(20261228 + lvId),
    decorAtkBonus: 0.10,
    unlockedFoods: Object.keys(Config.FOODS)
  });
  eng.gold = 350;
  var steps = 0;
  while (eng.phase !== 'WIN' && steps < (maxSteps || 5000)) {
    steps++;
    if (eng.phase === 'FAIL') {
      if (eng.reviveCount < 2) eng.reviveWithChef();
      else break;
    }
    if (eng.phase === 'ROGUELIKE') eng.pickRoguelike(0);
    if (eng.canCallWaveEarly && eng.canCallWaveEarly() && eng.getBoardUnits().length >= 3 && eng.waveTimer > 0.6) eng.callWaveEarly();
    if (eng.canSummon()) eng.summon();
    if (eng.getMergeablePairs().length > 0) eng.mergeAll();
    var buffEmpty = eng.cells.find(function (c) { return c.unlocked && !c.unit && c.buffType; });
    if (buffEmpty) {
      var nonBuff = eng.cells.find(function (c) { return c.unlocked && c.unit && !c.buffType; });
      if (nonBuff) eng.tryDropUnit(nonBuff.index, buffEmpty.index);
    }
    var prio = eng.enemies.find(function (e) { return !e._dead && !e.inTunnel && (e.carryingSnackIdx >= 0 || e.chargeTimer > 0 || e.isBoss); });
    if (prio) eng.focusedEnemyUid = prio.uid;
    if (eng.getBoardUnits().length >= 6 && eng.gold >= 120) {
      var bc = eng.cells.filter(function (c) { return c.unit && (c.plateLevel || 0) < 3; }).sort(function (a, b) { return b.unit.level - a.unit.level; })[0];
      if (bc) eng.upgradePlate(bc.index);
    }
    if (eng.spatulaCd <= 0 && (eng.enemies.some(function (e) { return e.chargeTimer > 0; }) || eng.enemies.length >= 3)) eng.triggerSpatula();
    if (!eng.trialUsed && eng.waveIndex >= 4 && eng.getUnlockedEmptyCells().length > 0) eng.spawnTrialDurian();
    eng.update(0.05);
  }
  return eng;
}

[1, 10, 20, 30, 40, 50].forEach(function (lvId) {
  var sim = simBattle(lvId, 'campaign', 9000);
  assert(sim.phase === 'WIN', 'Headless simulation wins Level ' + lvId + ' (Boss/Campaign)');
});

var dailySim = simBattle(901, 'daily', 6000);
assert(dailySim.phase === 'WIN', 'Daily menu challenge simulation wins cleanly');

var endlessSim = simBattle(999, 'endless', 2400);
assert(endlessSim.waveIndex >= 2 && endlessSim.phase === 'PLAYING', 'Endless mode advances waves continuously without crash');

// 6. Compliance & Originality Scan
(function () {
  var forbidden = ['\u690d\u7269', '\u50f5\u5c38', '\u66b4\u8d70\u690d\u7269\u56ed', '\u9633\u5149', '\u82b1\u56ed', '\u00a5', '\u5145\u503c', '\u8d2d\u4e70', 'VIP', '\u62bd\u5956', '\u5f00\u7bb1', '\u5206\u4eab\u5f97'];
  var files = ['preview.html', 'game.js', 'assets/README.md', 'js/config.js', 'js/platform.js', 'js/storage.js', 'js/assets.js', 'js/audio.js', 'js/ad.js', 'js/engine.js', 'js/render_art.js', 'js/renderer.js', 'js/main.js'];
  var hits = [];
  files.forEach(function (rel) {
    var content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    forbidden.forEach(function (w) { if (content.indexOf(w) !== -1) hits.push(rel + ':' + w); });
  });
  assert(hits.length === 0, 'Zero compliance/originality violations (' + hits.join(', ') + ')');
})();

// 7. First package size < 4MB
(function () {
  var totalBytes = 0;
  fs.readdirSync(path.join(ROOT, 'js')).forEach(function (f) { totalBytes += fs.statSync(path.join(ROOT, 'js', f)).size; });
  ['game.js', 'game.json'].forEach(function (f) { totalBytes += fs.statSync(path.join(ROOT, f)).size; });
  assert(totalBytes < 4 * 1024 * 1024, 'Mini-game first package size is ' + (totalBytes / 1024).toFixed(1) + ' KB (<< 4MB)');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
