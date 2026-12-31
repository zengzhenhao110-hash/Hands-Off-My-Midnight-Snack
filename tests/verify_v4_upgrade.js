'use strict';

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
var MainMod = require(path.join(ROOT, 'js/main.js'));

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

// 1. 217 images & 60 audio tracks registered
(function () {
  var availKeys = Object.keys(Config.AvailableExternalAssets || {});
  assert(availKeys.length >= 217, 'AvailableExternalAssets registers >= 217 HD images (got ' + availKeys.length + ')');

  var v4Required = [
    'ui:ui_boss_alert_frame', 'ui:ui_card_legendary_frame', 'ui:ui_stamp_victory', 'ui:ui_stamp_defeat',
    'vfx:vfx_walk_dust', 'vfx:vfx_fly_feather', 'vfx:vfx_slime_trail', 'vfx:vfx_steal_sweat',
    'vfx:vfx_enemy_bite', 'vfx:vfx_enemy_shockwave', 'vfx:vfx_enemy_web', 'vfx:vfx_enemy_ink',
    'vfx:vfx_hit_spark', 'vfx:vfx_hit_element', 'vfx:vfx_hit_shield', 'vfx:vfx_status_dizzy',
    'vfx:vfx_shop_burst', 'vfx:vfx_chest_open_glow', 'vfx:vfx_upgrade_arrow', 'vfx:vfx_coin_shower'
  ];
  var missing = v4Required.filter(function (k) { return !Config.AvailableExternalAssets[k]; });
  assert(missing.length === 0, 'All 20 new V4.0 VFX/UI images registered (' + missing.join(',') + ')');

  var tracks = Audio.getTrackList();
  assert(tracks.length >= 60, 'Audio registers >= 60 MP3 tracks (got ' + tracks.length + ')');
  assert(
    typeof Audio.playEnemyWalk === 'function' &&
    typeof Audio.playEnemyAttack === 'function' &&
    typeof Audio.playHitKind === 'function' &&
    typeof Audio.playEnemyFlee === 'function' &&
    typeof Audio.playShopBuy === 'function' &&
    typeof Audio.playUpgradePower === 'function' &&
    typeof Audio.playShopCoinsFly === 'function' &&
    typeof Audio.playErrorBuzz === 'function',
    'Audio exports all V4.0 enemy/shop/error playback helpers'
  );
  var audioOk = true;
  try {
    Audio.playEnemyWalk('ground');
    Audio.playEnemyWalk('fly');
    Audio.playEnemyWalk('slime');
    Audio.playEnemyWalk('roll');
    Audio.playEnemyAttack('chomp');
    Audio.playEnemyAttack('pounce');
    Audio.playEnemyAttack('web');
    Audio.playEnemyAttack('boss_roar');
    Audio.playHitKind('phys');
    Audio.playHitKind('burn');
    Audio.playHitKind('freeze');
    Audio.playHitKind('shield');
    Audio.playEnemyFlee();
    Audio.playShopBuy();
    Audio.playUpgradePower();
    Audio.playShopCoinsFly();
    Audio.playErrorBuzz();
  } catch (e) {
    audioOk = false;
  }
  assert(audioOk, 'All V4.0 Audio methods execute safely with 0 errors');
})();

// 2. 12-group enemy VFX & SFX events
(function () {
  var events = [];
  var eng = new EngineMod.BattleEngine(10, {
    callbacks: {
      enemyWalk: function (k) { events.push('walk:' + k); },
      enemyAttack: function (k) { events.push('atk:' + k); },
      hitKind: function (k) { events.push('hit:' + k); },
      enemyFlee: function () { events.push('flee'); }
    }
  });
  eng.enemies = [];

  var rat = eng._spawnEnemy('rat', 0);
  rat.dustCd = 0;
  var fly = eng._spawnEnemy('fly', 1);
  fly.moveVfxCd = 0;
  var snail = eng._spawnEnemy('snail', 2);
  snail.moveVfxCd = 0;
  var roll = eng._spawnEnemy('hedgehog', 3);
  roll.moveVfxCd = 0;
  eng.update(0.02);

  var hasWalkVfx = eng.effects.some(function (e) { return e.imgKey === 'vfx_walk_dust'; }) &&
    eng.effects.some(function (e) { return e.imgKey === 'vfx_fly_feather'; }) &&
    eng.effects.some(function (e) { return e.imgKey === 'vfx_slime_trail'; });
  assert(hasWalkVfx && events.indexOf('walk:fly') !== -1 && events.indexOf('walk:slime') !== -1 && events.indexOf('walk:roll') !== -1, 'Ground/fly/slime/roll enemy walk VFX & SFX triggered');

  // Hit kinds: shield, freeze, burn, phys
  eng.effects = [];
  rat.shield = 50;
  eng._damageEnemy(rat, 10, {});
  rat.shield = 0;
  eng._damageEnemy(rat, 10, { projType: 'ice' });
  eng._damageEnemy(rat, 10, { projType: 'flame' });
  eng._damageEnemy(rat, 10, {});
  assert(
    events.indexOf('hit:shield') !== -1 &&
    events.indexOf('hit:freeze') !== -1 &&
    events.indexOf('hit:burn') !== -1 &&
    events.indexOf('hit:phys') !== -1 &&
    eng.effects.some(function (e) { return e.imgKey === 'vfx_hit_shield'; }) &&
    eng.effects.some(function (e) { return e.imgKey === 'vfx_hit_element'; }) &&
    eng.effects.some(function (e) { return e.imgKey === 'vfx_hit_spark'; }),
    'Physical, element, and shield hit VFX & SFX triggered'
  );

  // Cat pounce + spider web + boss roar + flee
  var cat = eng._spawnEnemy('cat', 0);
  cat.abilityCd = 0;
  var spider = eng._spawnEnemy('spider', 1);
  spider.abilityCd = 0;
  eng.update(0.02);
  for (var ti = 0; ti < 32; ti++) eng.update(0.05);
  var boss = eng._spawnEnemy('boss_rat', 1);
  eng._damageEnemy(boss, boss.maxHp * 0.6, {});
  eng._killEnemy(rat, 0);
  assert(
    events.indexOf('atk:pounce') !== -1 &&
    events.indexOf('atk:web') !== -1 &&
    events.indexOf('atk:boss_roar') !== -1 &&
    events.indexOf('flee') !== -1 &&
    boss.enraged === true &&
    eng.bossWarning && eng.bossWarning.active === true,
    'Enemy pounce, web, boss roar/enrage banner, and flee SFX triggered'
  );
})();

// 3. 5-step shop/upgrade VFX, rolling counter, 4px shake, 45px magnet, vibrateShort, hide auto-pause
(function () {
  Storage.reset();
  var save = Storage.get();
  save.totalIngredients = 20;
  var app = new MainMod.NightSnackApp();
  app._syncRollingResources(0.016);

  // Step 1-4: Codex upgrade success -> burst + coin flight + rolling counter
  app._handleButton('btn_codex_upgrade', 'food_01');
  assert(app.uiEffects.length >= 2 && app.uiCoinFlights.length >= 3, 'Shop/upgrade spawns burst & coin shower flights');
  save.totalCoins += 100;
  app._syncRollingResources(0.016);
  assert(app.displayRes.coins.timer > 0 && app.displayRes.coins.val < save.totalCoins, 'Rolling counter interpolates smoothly over 0.35s');
  app._syncRollingResources(0.40);
  assert(app.displayRes.coins.val === save.totalCoins, 'Rolling counter reaches exact target after 0.35s');

  // Step 5: Insufficient ingredients -> 4px shake
  save.totalIngredients = 0;
  app._handleButton('btn_codex_upgrade', 'food_01');
  assert(app.uiBtnShakes['btn_codex_upgrade'] > 0, 'Insufficient material triggers 4px button shake');

  // Platform vibrateShort
  var vibOk = true;
  try { Platform.vibrateShort('light'); Platform.vibrateShort('heavy'); } catch (e) { vibOk = false; }
  assert(vibOk && typeof Platform.vibrateShort === 'function', 'Platform.vibrateShort works safely');

  // 45px drag magnet & hide auto-pause
  app.startLevel(1, 'campaign');
  app.engine.cells[0].unit = null;
  app.engine.cells[1].unit = null;
  app.engine._placeUnit(0, 'food_01', 1, false);
  app.engine._placeUnit(1, 'food_01', 1, false);
  var r1 = EngineMod.getCellRect(app.engine.cells[1].row, app.engine.cells[1].col);
  var mag = app._findCellWithMagnet(r1.x + r1.w * 0.5, r1.y - 30, 0);
  assert(mag.idx === 1 && mag.snapped === true, '45px drag magnet snaps to nearby mergeable cell');

  app.pauseOpen = false;
  app.handleAppHide();
  assert(app.isHidden === true && app.pauseOpen === true, 'handleAppHide auto-pauses active battle');
  app.handleAppShow();
  assert(app.isHidden === false && app.pauseOpen === true, 'handleAppShow resumes loop while keeping pause modal safely');
})();

// 4. 4 ritual UIs render cleanly with 0 errors
(function () {
  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  var save = Storage.get();
  var eng = new EngineMod.BattleEngine(10);
  eng.bossWarning = { active: true, timer: 1.0, maxTimer: 1.2, bossId: 'boss_rat', bossName: '偷吃大老鼠' };
  eng.roguelikeChoices = [{ id: 'lg', name: '传说', desc: '全伤+40%', rarity: 'legendary', category: 'crit' }];
  eng.phase = 'ROGUELIKE';
  var ok1 = true;
  try {
    renderer.render(ctx, { screen: 'BATTLE', time: 1.0, save: save, engine: eng, speed: 1 });
    eng.phase = 'WIN';
    renderer.render(ctx, { screen: 'BATTLE', time: 1.2, save: save, engine: eng, speed: 1, resultStampTimer: 0.15 });
    eng.phase = 'FAIL';
    renderer.render(ctx, { screen: 'BATTLE', time: 1.4, save: save, engine: eng, speed: 1, resultStampTimer: 0.25 });
  } catch (e) {
    ok1 = false;
    console.error('Ritual UI render error:', e);
  }
  assert(ok1, 'Boss alert frame, legendary card frame, victory/defeat stamp slam render with 0 errors');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
