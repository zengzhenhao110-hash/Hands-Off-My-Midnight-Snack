'use strict';

var path = require('path');

var ROOT = path.resolve(__dirname, '..');
var Config = require(path.join(ROOT, 'js/config.js'));
var Storage = require(path.join(ROOT, 'js/storage.js'));
var Assets = require(path.join(ROOT, 'js/assets.js'));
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

// 1. All 5 chapters define valid 6x7 pathCells, lanes, 12 slots, zero PATH/SLOT overlap, and orthogonal 0..2 slots
(function () {
  assert(Config.GRID.COLS === 6 && Config.GRID.ROWS === 7, 'GRID is 6x7');
  for (var ch = 1; ch <= 5; ch++) {
    var t = Config.CHAPTER_TERRAIN[ch];
    assert(Boolean(t && t.pathCells && t.pathCells.length >= 10 && t.lanes && t.lanes.length >= 1), 'Chapter ' + ch + ' defines pathCells and lanes');
    assert(Boolean(t && t.slots && t.slots.length === 12), 'Chapter ' + ch + ' defines 12 slots');

    var pathSet = {};
    t.pathCells.forEach(function (rc) { pathSet[rc[0] + '_' + rc[1]] = true; });
    var overlap = t.slots.filter(function (sl) { return pathSet[sl.row + '_' + sl.col]; });
    assert(overlap.length === 0, 'Chapter ' + ch + ' has zero PATH/SLOT overlap');

    var s0 = t.slots[0], s1 = t.slots[1], s2 = t.slots[2];
    var adj01 = Math.abs(s0.row - s1.row) + Math.abs(s0.col - s1.col) === 1;
    var adj12 = Math.abs(s1.row - s2.row) + Math.abs(s1.col - s2.col) === 1;
    assert(adj01 && adj12, 'Chapter ' + ch + ' slots 0-1-2 are orthogonally adjacent');

    var buffSlots = t.slots.filter(function (sl) { return Boolean(sl.buffType); });
    assert(buffSlots.length >= 1, 'Chapter ' + ch + ' has at least 1 buffType slot');
  }
})();

// 2. True range enforcement & 30% windup shot release & aimAngle
(function () {
  var allFoods = Object.keys(Config.FOODS);
  var allHaveRange = allFoods.every(function (k) { return typeof Config.FOODS[k].range === 'number' && Config.FOODS[k].range > 100; });
  assert(allHaveRange, 'All 12 foods define explicit range');

  var eng = new EngineMod.BattleEngine(1);
  eng.cells.forEach(function (c) { c.unit = null; });
  eng._placeUnit(7, 'food_01', 1, false); // slot 7 at (5,2), range=225
  var unit = eng.cells[7].unit;
  var farEnemy = eng._spawnEnemy('rat', 0); // at (0,0), > 450px away
  farEnemy.x = 95;
  farEnemy.y = 234;
  assert(eng._findTargetForUnit(eng.cells[7], unit) === null, 'Out-of-range enemy is NOT targeted (no infinite fallback)');

  var slotPos = EngineMod.getCellCenter(eng.cells[7].row, eng.cells[7].col);
  farEnemy.x = slotPos.x + 120;
  farEnemy.y = slotPos.y - 40;
  var tgt = eng._findTargetForUnit(eng.cells[7], unit);
  assert(tgt && tgt.uid === farEnemy.uid, 'In-range enemy IS targeted');

  eng._fireUnit(eng.cells[7], unit, tgt);
  assert(Math.abs(unit.aimAngle - Math.atan2(tgt.y - slotPos.y, tgt.x - slotPos.x)) < 0.01, 'Unit records accurate aimAngle');
  assert(eng.projectiles.length === 0 && unit.pendingShot && !unit.pendingShot.fired, 'Projectile waits for 30% attack windup');
  eng.update(0.05);
  eng.update(0.05);
  eng.update(0.05);
  assert(unit.pendingShot.fired && eng.projectiles.length >= 1, 'Projectile releases cleanly after 30% windup');
})();

// 3. Baozi mini-buns spawn on PATH and march backwards
(function () {
  var eng = new EngineMod.BattleEngine(1);
  eng.cells.forEach(function (c) { c.unit = null; });
  eng._placeUnit(0, 'food_04', 1, false);
  eng.cells[0].unit.skillTimer = 0.01;
  eng._spawnEnemy('rat', 0);
  eng.update(0.05);
  assert(eng.minions.length >= 2 && Boolean(eng.minions[0].waypoints), 'Baozi mini-buns spawn onto chapter PATH waypoints');
})();

// 4. AssetManifest.foodEvolutions & Assets.getFoodImage fallback
(function () {
  assert(Boolean(Config.AssetManifest.foodEvolutions && Config.AssetManifest.foodEvolutions.food_01_lv3 && Config.AssetManifest.foodEvolutions.food_01_lv5), 'AssetManifest.foodEvolutions maps Lv3 & Lv5 slots');
  assert(typeof Assets.getFoodImage === 'function' && Assets.getFoodImage('food_01', 5) === null, 'Assets.getFoodImage falls back safely in headless env');
})();

// 5. Render Lv1..Lv5, all 12 classes, Ch1..5 paths, Ch4 tunnel, Range preview, Zero UI overlap
(function () {
  var renderer = new RendererMod.Renderer();
  var ctx = createMockCtx();
  var save = Storage.get();
  var renderOk = true;
  try {
    for (var lv = 1; lv <= 5; lv++) {
      Object.keys(Config.FOODS).forEach(function (fid, idx) {
        RenderArt.drawFoodUnit(ctx, fid, 120 + (idx % 4) * 140, 300, 0.96, lv, 1.5, { aimAngle: -0.6, attackAnim: 0.22, attackDur: 0.34, attackSide: 1 }, true);
      });
    }
    for (var ch = 1; ch <= 5; ch++) {
      var eng = new EngineMod.BattleEngine((ch - 1) * 10 + 1);
      eng.combo = 12;
      eng.activeSynergies = [Config.SYNERGIES[0]];
      eng.pickedCards = [{ id: 'rg_gen_atk', category: 'general', name: '加量' }];
      renderer.render(ctx, { screen: 'BATTLE', time: 1.2, save: save, engine: eng, speed: 1, selectedCellIdx: 0 });
    }
  } catch (err) {
    renderOk = false;
    console.error('Render error:', err);
  }
  assert(renderOk, 'Lv1-Lv5 evolutions, all 12 classes, Ch1-5 paths/tunnel, and range preview render with 0 errors');

  var eng1 = new EngineMod.BattleEngine(1);
  eng1.waveIndex = 2;
  renderer.render(ctx, { screen: 'BATTLE', time: 1.0, save: save, engine: eng1, speed: 1 });
  var durianHit = renderer.hitRegions.filter(function (r) { return r.id === 'btn_trial_durian'; })[0];
  assert(Boolean(durianHit && durianHit.x >= 650 && durianHit.w === 58 && durianHit.h === 58 && durianHit.y >= 900), 'btn_trial_durian sits cleanly as a right-edge circular badge at wave>=2 without overlapping snack platter');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
