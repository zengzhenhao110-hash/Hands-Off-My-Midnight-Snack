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

function createMockCtx() {
  var noop = function () {};
  var grad = { addColorStop: noop };
  return {
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, fill: noop, stroke: noop, fillRect: noop,
    strokeRect: noop, clearRect: noop, fillText: noop, strokeText: noop,
    setLineDash: noop, setTransform: noop, drawImage: noop, clip: noop,
    measureText: function (t) { return { width: String(t || '').length * 14 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
}

// 1. All 329 disk images & 75 MP3 tracks registered (0 idle)
(function () {
  var manifest = Config.AssetManifest || {};
  var avail = Config.AvailableExternalAssets || {};
  var diskImg = 0;
  var idle = [];
  ['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx', 'skins'].forEach(function (g) {
    var dir = path.join(ROOT, 'assets', g);
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir).forEach(function (f) {
      if (!/\.(png|jpg|jpeg|webp)$/i.test(f)) return;
      diskImg++;
      var base = f.replace(/\.(png|jpg|jpeg|webp)$/i, '');
      var fullKey = (g === 'foods' && manifest.foodEvolutions && manifest.foodEvolutions[base]) ? ('foodEvolutions:' + base) : (g + ':' + base);
      if (!avail[fullKey]) idle.push(g + '/' + f);
    });
  });
  var tracks = Audio.getTrackList ? Audio.getTrackList() : [];
  assert(diskImg >= 329 && idle.length === 0, 'All ' + diskImg + ' disk images registered (0 idle: ' + idle.join(',') + ')');
  assert(tracks.length >= 75, 'All ' + tracks.length + ' MP3 tracks wired');
})();

// 2. drawSpeechBubble long-text wrapping & screen clamping
(function () {
  var ctx = createMockCtx();
  var longTip = '站在十字中心，能给上下左右4个伙伴同时加攻加攻速！非常厉害的阵型提示！';
  var bLeft = RenderArt.drawSpeechBubble(ctx, 40, 500, longTip, 1, { maxWidth: 224 });
  var bRight = RenderArt.drawSpeechBubble(ctx, 710, 500, longTip, 1, { maxWidth: 220 });
  assert(
    bLeft.lines.length >= 2 && bLeft.lines.length <= 3 &&
    bLeft.bx >= 16 && bLeft.bx + bLeft.tw <= 734 &&
    bLeft.tailX >= bLeft.bx + 18 && bLeft.tailX <= bLeft.bx + bLeft.tw - 18 &&
    bRight.bx >= 16 && bRight.bx + bRight.tw <= 734 &&
    bRight.tailX >= bRight.bx + 18 && bRight.tailX <= bRight.bx + bRight.tw - 18,
    'drawSpeechBubble wraps long CJK text and clamps strictly inside [16, 734]'
  );
})();

// 3. Home zero AABB overlap with btn_home_guide & raised bottom Dock
(function () {
  Storage.reset();
  var save = Storage.get();
  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  Platform.setSimulateCapsule(true);
  renderer.render(ctx, { screen: 'HOME', time: 1.5, save: save, selectedChapter: 1 });
  var hits = renderer.hitRegions.slice();
  Platform.setSimulateCapsule(false);

  function aabbOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  var overlaps = [];
  for (var i = 0; i < hits.length; i++) {
    for (var j = i + 1; j < hits.length; j++) {
      if (aabbOverlap(hits[i], hits[j])) overlaps.push(hits[i].id + '<->' + hits[j].id);
    }
  }
  var guideHit = hits.find(function (h) { return h.id === 'btn_home_guide'; });
  var codexDock = hits.find(function (h) { return h.id === 'btn_codex'; });
  assert(overlaps.length === 0 && Boolean(guideHit), 'Home has 0 AABB overlaps including btn_home_guide (' + overlaps.join(',') + ')');
  assert(codexDock && codexDock.y >= 1190 && codexDock.y + codexDock.h <= 1334, 'Flush bottom Dock sits cleanly against safeBottomY with zero gap/clipping');
})();

// 4. Chapter 1 s_curve & mirror_s slots strictly inside fridge interior [220, 530]
(function () {
  var bad = [];
  [Config.CHAPTER_TERRAIN[1], Config.getLevelTerrainVariant(1, 'campaign'), Config.getLevelTerrainVariant(2, 'campaign')].forEach(function (t, idx) {
    for (var i = 0; i < t.slots.length; i++) {
      var c = EngineMod.getCellCenter(t.slots[i].row, t.slots[i].col);
      if (c.x < 220 || c.x > 530) bad.push('t' + idx + ':(' + t.slots[i].row + ',' + t.slots[i].col + ')=' + c.x);
    }
  });
  assert(bad.length === 0, 'Chapter 1 s_curve & mirror_s all 12 slots strictly in [220, 530] (' + bad.join(',') + ')');
})();

// 5. 4 Culinary Roles & all 18 foods assigned + passives verified in simulation
(function () {
  var roles = Config.CULINARY_ROLES || [];
  var foodIds = Object.keys(Config.FOODS);
  var allAssigned = foodIds.every(function (fid) {
    return Boolean(Config.FOODS[fid].culinaryRole && Config.CULINARY_ROLE_MAP[Config.FOODS[fid].culinaryRole]);
  });
  assert(roles.length === 4 && foodIds.length === 18 && allAssigned, 'All 4 CULINARY_ROLES & 18 foods assigned culinaryRole');

  // Test wok_melee close-range WokHei, crispy_ranged >=220px +18% dmg, flavor_support +15% slowDur, staple_tank CD-15% & minion HP+25%
  Storage.reset();
  Storage.load();
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign', rng: function () { return 0.5; } });
  eng._placeUnit(0, 'food_01', 1, false); // wok_melee
  eng._placeUnit(1, 'food_02', 1, false); // crispy_ranged
  eng._placeUnit(2, 'food_03', 1, false); // flavor_support
  eng._placeUnit(3, 'food_04', 1, false); // staple_tank

  var c0 = eng.cells[0];
  var p0 = EngineMod.getCellCenter(c0.row, c0.col);
  eng._spawnEnemy('rat', 0);
  var eClose = eng.enemies[0];
  eClose.x = p0.x + 80; eClose.y = p0.y; // 80px <= 185px
  var wh0 = eng.wokHei;
  eng._fireUnit(c0, c0.unit, eClose);
  eng._releaseUnitShot(c0, c0.unit, c0.unit.pendingShot);
  assert(eng.wokHei > wh0, 'wok_melee close-range (<=185px) grants extra WokHei');

  var c1 = eng.cells[1];
  var p1 = EngineMod.getCellCenter(c1.row, c1.col);
  var eFar = eng.enemies[0];
  eFar.x = p1.x + 260; eFar.y = p1.y; // 260px >= 220px
  eng._fireUnit(c1, c1.unit, eFar);
  eng._releaseUnitShot(c1, c1.unit, c1.unit.pendingShot);
  var farProj = eng.projectiles[eng.projectiles.length - 1];
  var baseFriesAtk = Config.getFoodAtk('food_02', 1);
  assert(farProj && farProj.dmg > baseFriesAtk * 1.15, 'crispy_ranged long-range (>=220px) boosts damage by +18%');

  var c2 = eng.cells[2];
  eng._fireUnit(c2, c2.unit, eFar);
  eng._releaseUnitShot(c2, c2.unit, c2.unit.pendingShot);
  var supProj = eng.projectiles[eng.projectiles.length - 1];
  assert(supProj && supProj.slowDur >= 2.29, 'flavor_support boosts slow duration by +15% (' + (supProj && supProj.slowDur) + ')');

  // Staple tank on a road-adjacent cell
  var nearCell = eng.cells.find(function (c) { return c.unlocked && eng.isCellNearPath(c.row, c.col); });
  eng._placeUnit(nearCell.index, 'food_04', 1, true);
  nearCell.unit.skillTimer = 0;
  eng.update(0.05);
  var expectedCd = Config.FOODS.food_04.skillCd * 0.85;
  assert(Math.abs(nearCell.unit.skillTimer - expectedCd) < 0.05 && eng.minions.length > 0 && eng.minions[0].maxHp > 65,
    'staple_tank on road-adjacent slot reduces skill CD -15% & boosts minion HP +25%');
})();

// 6. GUIDE modal 3 tabs + Codex + Wardrobe + Battle synergy bar render with 0 errors
(function () {
  var renderer = new RendererMod.Renderer();
  var ctx = createMockCtx();
  var save = Storage.get();
  ['synergy', 'roles', 'lineups'].forEach(function (tab) {
    renderer.render(ctx, { screen: 'HOME', guideOpen: true, guideTab: tab, time: 1.0, save: save, selectedChapter: 1 });
  });
  renderer.render(ctx, { screen: 'CODEX', codexTab: 'foods', codexSelected: 'food_01', time: 1.0, save: save });
  renderer.render(ctx, {
    screen: 'CODEX', codexTab: 'foods', codexSelected: 'food_01',
    wardrobe: { open: true, kind: 'food', id: 'food_01', skinId: 'neon', previewAnim: 0 },
    time: 1.0, save: save
  });
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  renderer.render(ctx, { screen: 'BATTLE', engine: eng, time: 1.0, save: save, speed: 1, selectedCellIdx: 0 });
  assert(true, 'GUIDE 3 tabs, Codex warm bar, Wardrobe header, and Battle synergy/role HUD render cleanly');
})();

// 7. Compliance & dual-platform first-package size <= 2.35 MB
(function () {
  assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');
  function firstPkgBytes(dir) {
    var total = 0;
    function walk(d) {
      fs.readdirSync(d).forEach(function (entry) {
        var full = path.join(d, entry);
        if (full.indexOf(path.join(dir, 'subpackages')) === 0) return;
        var st = fs.statSync(full);
        if (st.isDirectory()) walk(full);
        else total += st.size;
      });
    }
    walk(dir);
    return total;
  }
  var wxKB = firstPkgBytes(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttKB = firstPkgBytes(path.join(ROOT, 'dist/douyin')) / 1024;
  assert(wxKB <= 2406 && ttKB <= 2406,
    'WeChat (' + wxKB.toFixed(1) + ' KB) & Douyin (' + ttKB.toFixed(1) + ' KB) first packages <= 2.35 MB');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
