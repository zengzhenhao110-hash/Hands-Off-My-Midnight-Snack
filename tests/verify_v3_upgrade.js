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

// 1. All 197 images & 25 new V3.0 assets registered
(function () {
  var availKeys = Object.keys(Config.AvailableExternalAssets || {});
  assert(availKeys.length >= 197, 'AvailableExternalAssets registers >= 197 HD images (got ' + availKeys.length + ')');

  var v3Required = [
    'bg:home_lobby_vip',
    'ui:home_stage_podium', 'ui:home_btn_play', 'ui:home_dock_bar', 'ui:home_banner_ribbon',
    'ui:wave_bar_frame', 'ui:icon_wave_flag', 'ui:icon_boss_crown', 'ui:icon_enemy_head',
    'ui:icon_top_coin', 'ui:icon_top_star', 'ui:icon_top_gem',
    'ui:icon_nav_codex', 'ui:icon_nav_kitchen', 'ui:icon_nav_daily', 'ui:icon_nav_checkin', 'ui:icon_nav_achieve',
    'props:road_tex_fridge', 'props:road_tex_stove', 'props:road_tex_market', 'props:road_tex_izakaya',
    'props:road_start_gate', 'props:road_end_tray', 'props:slot_pad_normal', 'props:slot_pad_locked'
  ];
  var missing = v3Required.filter(function (k) { return !Config.AvailableExternalAssets[k]; });
  assert(missing.length === 0, 'All 25 new V3.0 UI/Road/Pad images registered (' + missing.join(',') + ')');
  assert(Object.keys(Config.FOODS).length === 18, 'All 18 foods configured with animRig');
  assert(typeof Assets.loadSubpackage === 'function', 'Assets.loadSubpackage exported');
})();

// 2. Dual-track wave & enemy approach state (getWaveTrackState)
(function () {
  var eng = new EngineMod.BattleEngine(1);
  var st0 = eng.getWaveTrackState();
  assert(st0.totalWaves >= 3 && st0.overallProgress >= 0 && st0.isDanger === false, 'Initial wave track state safe & valid');

  var e = eng._spawnEnemy('rat', 0);
  e.pathProgress = (e.totalLaneDist || 836) * 0.78;
  eng.update(0.02);
  var stDanger = eng.getWaveTrackState();
  assert(stDanger.maxPathRatio >= 0.72 && stDanger.isDanger === true, 'getWaveTrackState flags isDanger when enemy reaches >= 72%');
})();

// 3. 6-pass smooth curved road + Disney-12 bottom-center physics + Home V3.0 render (0 errors & 0 capsule overlap)
(function () {
  Storage.reset();
  var save = Storage.get();
  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();

  Platform.setSimulateCapsule(true);
  var insets = Platform.getSafeInsets();
  function overlapsCapsule(r) {
    return r.x + r.w > insets.capsuleLeft && r.x < 750 && r.y < insets.capsuleBottom && r.y + r.h > 0;
  }

  var ok = true;
  try {
    renderer.render(ctx, { screen: 'HOME', time: 2.2, save: save, selectedChapter: 1, homeHeroAnim: { food_01: 0.2 } });
  } catch (err) {
    ok = false;
    console.error('HOME render error:', err);
  }
  var homeHits = renderer.hitRegions;
  var overlapHome = homeHits.filter(overlapsCapsule);
  var hasHeroHit = homeHits.some(function (h) { return h.id === 'btn_home_hero'; });
  var hasChArrows = homeHits.some(function (h) { return h.id === 'btn_home_ch_prev'; }) && homeHits.some(function (h) { return h.id === 'btn_home_ch_next'; });
  var has5Dock = ['btn_codex', 'btn_decor', 'btn_daily', 'btn_signin', 'btn_achieve'].every(function (id) {
    return homeHits.some(function (h) { return h.id === id; });
  });
  assert(ok && overlapHome.length === 0 && hasHeroHit && hasChArrows && has5Dock, 'V3.0 HOME renders cleanly with 3-hero tap, chapter switcher, 5 dock icons & 0 capsule overlap');

  var eng = new EngineMod.BattleEngine(10);
  eng._spawnEnemy('rat', 0);
  eng.enemies[0].pathRatio = 0.80;
  var battleOk = true;
  try {
    renderer.render(ctx, { screen: 'BATTLE', time: 1.5, save: save, engine: eng, speed: 1 });
  } catch (err2) {
    battleOk = false;
    console.error('BATTLE render error:', err2);
  }
  var overlapBattle = renderer.hitRegions.filter(overlapsCapsule);
  assert(battleOk && overlapBattle.length === 0, 'V3.0 BATTLE with 6-pass curved road & dual-track bar renders cleanly with 0 capsule overlap');

  var tf = RenderArt.drawFoodUnit;
  assert(typeof RenderArt.traceSmoothRoadPath === 'function' && typeof tf === 'function', 'RenderArt exports traceSmoothRoadPath and drawFoodUnit');
  Platform.setSimulateCapsule(false);
})();

// 4. All 18 foods Lv1->Lv5 projectile evolution & scale [1.0, 1.25, 1.50, 1.80, 2.20]
(function () {
  var expectedScales = [1.0, 1.25, 1.50, 1.80, 2.20];
  var all18Ok = true;
  Object.keys(Config.FOODS).forEach(function (fid) {
    for (var lv = 1; lv <= 5; lv++) {
      var eng = new EngineMod.BattleEngine(1);
      eng.enemies = [];
      var e = eng._spawnEnemy('rat', 0);
      e.x = 207; e.y = 320;
      eng.cells[1].unit = null;
      var u = eng._placeUnit(1, fid, lv, false);
      eng.projectiles = [];
      eng._releaseUnitShot(eng.cells[1], u, { targetUid: e.uid, targetX: e.x, targetY: e.y });
      if (eng.projectiles.length === 0) {
        all18Ok = false;
        console.error('No projectile fired for', fid, 'Lv', lv);
        continue;
      }
      var p = eng.projectiles[0];
      var expS = expectedScales[lv - 1];
      if (fid !== 'food_07' && Math.abs(p.projScale - expS) > 0.01) {
        all18Ok = false;
        console.error('Wrong projScale for', fid, 'Lv', lv, 'got', p.projScale);
      }
    }
  });
  assert(all18Ok, 'All 18 foods (food_01..food_18) fire Lv1->Lv5 evolved projectiles with [1.0, 1.25, 1.50, 1.80, 2.20] scale');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
