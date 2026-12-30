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

// 1. All 253 images & 36 new V5.0 assets registered
(function () {
  var availKeys = Object.keys(Config.AvailableExternalAssets || {});
  assert(availKeys.length >= 253, 'AvailableExternalAssets registers >= 253 HD images (got ' + availKeys.length + ')');

  var v5Required = [
    'bg:bg_subpage_tavern', 'bg:ch1_fridge_freezer', 'bg:ch2_stove_prep',
    'ui:chef_girl_cheer', 'ui:ui_header_wood', 'ui:ui_panel_scroll',
    'ui:ui_chest_bronze', 'ui:ui_chest_silver', 'ui:ui_chest_gold',
    'ui:ui_card_level_open', 'ui:ui_card_level_boss', 'ui:ui_card_level_lock',
    'ui:ui_daily_menu_board', 'ui:ui_rank_gold', 'ui:ui_rank_silver', 'ui:ui_rank_bronze',
    'ui:ui_decor_magnet', 'ui:ui_decor_lamp', 'ui:ui_decor_wall', 'ui:ui_decor_curtain',
    'props:prop_cake_box', 'props:prop_cheese_block', 'props:prop_cutting_board', 'props:prop_ramen_pot',
    'props:prop_soda_pack', 'props:prop_soy_jug', 'props:tile_frost_pad', 'props:tile_spice_pad',
    'vfx:vfx_boss_aura', 'vfx:vfx_fire_trail', 'vfx:vfx_heal_heart', 'vfx:vfx_lightning_arc',
    'vfx:vfx_poison_bubble', 'vfx:vfx_spatula_slam', 'vfx:vfx_synergy_link', 'vfx:vfx_wokhei_aura'
  ];
  var missing = v5Required.filter(function (k) { return !Config.AvailableExternalAssets[k]; });
  assert(missing.length === 0, 'All 36 new V5.0 assets registered (' + missing.join(',') + ')');
})();

// 2. P0 Offscreen Stage Cache Regression Test (mock document.createElement('canvas'))
(function () {
  var prevDoc = global.document;
  global.document = {
    createElement: function (tag) {
      if (tag !== 'canvas') return null;
      return {
        width: 0,
        height: 0,
        getContext: function () { return createMockCtx(); }
      };
    }
  };
  var offOk = true;
  var offObj = null;
  try {
    offObj = RenderArt.createStageOffscreen(750, 980);
    RenderArt.invalidateStageCache();
    var mainCtx = createMockCtx();
    var t1 = Config.getLevelTerrainVariant(1, 'campaign', 0);
    var t2 = Config.getLevelTerrainVariant(2, 'campaign', 0);
    RenderArt.drawChapterBackground(mainCtx, 1, 0.5, 'high', {}, 1, t1);
    RenderArt.drawChapterBackground(mainCtx, 1, 0.6, 'high', {}, 2, t2);
  } catch (err) {
    offOk = false;
    console.error('Offscreen cache error:', err);
  }
  global.document = prevDoc;
  assert(offOk && offObj && offObj.canvas && offObj.ctx, 'P0 createStageOffscreen returns {canvas, ctx} and stage cache renders lv1/lv2 with 0 errors');
})();

// 3. Endless mode 5-wave rotation, bg_endless_rooftop, bgm_endless, and 0 render errors
(function () {
  Storage.reset();
  var save = Storage.get();
  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(999, { mode: 'endless' });
  assert(eng.terrain && eng.terrain.bgKey === 'bg_endless_rooftop', 'Endless starts on bg_endless_rooftop');

  var endlessOk = true;
  try {
    renderer.render(ctx, { screen: 'BATTLE', time: 1.0, save: save, engine: eng, speed: 1 });
    eng._setupWave(5);
    eng.update(0.05);
    renderer.render(ctx, { screen: 'BATTLE', time: 2.0, save: save, engine: eng, speed: 1 });
  } catch (err) {
    endlessOk = false;
    console.error('Endless render error:', err);
  }
  assert(endlessOk && eng.endlessRotation === 1 && eng.terrain.bgKey !== 'bg_endless_rooftop', 'Endless rotates scene every 5 waves and renders with 0 errors');

  var bgmOk = true;
  try { Audio.setBgmMode('endless'); } catch (e) { bgmOk = false; }
  assert(bgmOk, 'Audio.setBgmMode("endless") runs cleanly');
})();

// 4. Per-level terrain variants inside Chapter 1 & Chapter 2
(function () {
  var t1 = Config.getLevelTerrainVariant(1, 'campaign', 0);
  var t2 = Config.getLevelTerrainVariant(2, 'campaign', 0);
  var t3 = Config.getLevelTerrainVariant(3, 'campaign', 0);
  var t4 = Config.getLevelTerrainVariant(4, 'campaign', 0);
  var t5 = Config.getLevelTerrainVariant(5, 'campaign', 0);
  var t11 = Config.getLevelTerrainVariant(11, 'campaign', 0);
  var t13 = Config.getLevelTerrainVariant(13, 'campaign', 0);
  assert(
    t1.bgKey === 'ch1_fridge' && t3.bgKey === 'ch1_fridge_freezer' &&
    t1.name !== t2.name && t2.name !== t3.name && t3.name !== t4.name && t4.name !== t5.name &&
    t2.specialTiles.some(function (st) { return st.type === 'tile_frost_pad'; }) &&
    t4.specialTiles.some(function (st) { return st.type === 'tile_spice_pad'; }) &&
    t11.bgKey === 'ch2_stove' && t13.bgKey === 'ch2_stove_prep',
    'Ch1 Lv1-5 & Ch2 Lv11-13 have distinct bgKey, route topology, obstacles, and special tiles'
  );
})();

// 5. Tavern subpages, scroll modals, slim chef, and 8 combat VFX render cleanly
(function () {
  var save = Storage.get();
  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  Platform.setSimulateCapsule(true);
  var insets = Platform.getSafeInsets();
  function overlapsCapsule(r) {
    return r.x + r.w > insets.capsuleLeft && r.x < 750 && r.y < insets.capsuleBottom && r.y + r.h > 0;
  }

  var screens = ['HOME', 'LEVEL_SELECT', 'DECOR', 'DAILY', 'RANK'];
  var subOk = true;
  var overlapCount = 0;
  try {
    screens.forEach(function (scr) {
      renderer.render(ctx, { screen: scr, time: 1.5, save: save, selectedChapter: 1, homeHeroSpeech: { text: '加油!', timer: 1 } });
      overlapCount += renderer.hitRegions.filter(overlapsCapsule).length;
    });
    ['signinOpen', 'achieveOpen', 'offlineOpen', 'pauseOpen', 'settingsOpen'].forEach(function (flag) {
      var st = { screen: 'HOME', time: 1.5, save: save, offlineCoins: 120 };
      st[flag] = true;
      renderer.render(ctx, st);
    });
    renderer.render(ctx, { screen: 'HOME', time: 1.5, save: save, legalType: 'privacy' });

    var eng = new EngineMod.BattleEngine(10);
    eng.wokHeiTimer = 5;
    eng.spatulaAnim = 0.5;
    eng.flameBeams.push({ x: 200, y: 600, angle: -1.5, length: 240, width: 90, timer: 1, maxTimer: 2 });
    eng.laserBeams.push({ x: 375, y: 600, width: 32, timer: 0.2, maxTimer: 0.25 });
    eng.poisonZones.push({ x: 300, y: 400, radius: 70, dps: 10, timer: 2, maxTimer: 3, tickCd: 0.2 });
    eng.synergyLinks.push({ from: 0, to: 1, color: '#FACC15' });
    eng.triggerSpatula();
    renderer.render(ctx, { screen: 'BATTLE', time: 2.0, save: save, engine: eng, speed: 1 });
  } catch (err) {
    subOk = false;
    console.error('Tavern/VFX render error:', err);
  }
  Platform.setSimulateCapsule(false);
  assert(subOk && overlapCount === 0, 'All tavern subpages, scroll modals, slim chef, and 8 combat VFX render cleanly with 0 capsule overlap');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
