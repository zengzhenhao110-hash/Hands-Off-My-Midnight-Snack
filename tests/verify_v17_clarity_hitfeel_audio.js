'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');

globalThis.window = globalThis;
globalThis.document = {
  createElement: function () {
    return {
      width: 96, height: 96,
      getContext: function () { return createMockCtx(); }
    };
  },
  addEventListener: function () {}
};

function createMockCtx(track) {
  var noop = function () {};
  var grad = { addColorStop: noop };
  return {
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, arcTo: noop, ellipse: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop, roundRect: noop,
    fill: noop, stroke: noop, clip: noop, clearRect: noop, setLineDash: noop,
    fillRect: function () {},
    strokeRect: function () {},
    drawImage: function () { if (track && track.draws) track.draws++; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; },
    measureText: function (s) { return { width: String(s || '').length * 10 }; },
    fillText: function (txt, x, y) {
      if (track && track.texts) track.texts.push({ text: String(txt), x: x, y: y, font: this.font });
    },
    strokeText: function () {},
    font: 'bold 20px sans-serif',
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, globalCompositeOperation: 'source-over'
  };
}

require(path.join(ROOT, 'js/config.js'));
require(path.join(ROOT, 'js/platform.js'));
require(path.join(ROOT, 'js/storage.js'));
require(path.join(ROOT, 'js/audio.js'));
require(path.join(ROOT, 'js/ad_ids.js'));
require(path.join(ROOT, 'js/ad.js'));
require(path.join(ROOT, 'js/assets.js'));
require(path.join(ROOT, 'js/engine.js'));
require(path.join(ROOT, 'js/render_art.js'));
require(path.join(ROOT, 'js/renderer.js'));

var NS = globalThis.NightSnack;
var Config = NS.Config;
var Storage = NS.Storage;
var Audio = NS.Audio;
var EngineMod = NS.Engine;
var RenderArt = NS.RenderArt;
var RendererMod = NS.Renderer;
var Platform = NS.Platform;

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

console.log('=== V17 Visual Clarity / 6-Layer Hitfeel / Pro Audio Verification ===');

// 1. Version & IAA Compliance
assert(/^v1\.([7-9]|[1-9]\d)\./.test(Config.APP_VERSION), 'Config.APP_VERSION >= v1.7.0 (' + Config.APP_VERSION + ')');
assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');

// 2. Full-site typography floor (0 code fonts <= 15px in renderer.js & render_art.js)
(function () {
  ['js/renderer.js', 'js/render_art.js'].forEach(function (rel) {
    var src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    var codeLines = src.split('\n').filter(function (ln) { return !/^\s*\/\//.test(ln); });
    var tiny = [];
    codeLines.forEach(function (ln, idx) {
      var m = ln.match(/bold\s+([0-9]|1[0-5])(?:\.[0-9]+)?px/);
      if (m) tiny.push((idx + 1) + ':' + m[0]);
    });
    assert(tiny.length === 0, rel + ' has ZERO <16px bold code fonts (' + (tiny.length ? tiny.join(', ') : '0') + ')');
  });

  var rendererSrc = fs.readFileSync(path.join(ROOT, 'js/renderer.js'), 'utf8');
  assert(/bold 29px sans-serif/.test(rendererSrc), 'Battle dock 3 button titles >= 28-30px');
  assert(/subFont:\s*'bold 20px sans-serif'/.test(rendererSrc), 'Battle dock 3 button subtitles >= 20px');
  assert(/bold 22px sans-serif/.test(rendererSrc) && /bold 24px sans-serif/.test(rendererSrc), 'Battle HUD Row 1/2 uses 22-24px bold');
  assert(/var pageSize = 8;/.test(rendererSrc), 'Jukebox uses spacious pageSize = 8');

  var artSrc = fs.readFileSync(path.join(ROOT, 'js/render_art.js'), 'utf8');
  assert(/drawImageContain\(ctx, foodDrawImg, 0, -8, 106, 106\)/.test(artSrc), 'drawFoodUnit enlarged base sprite box === 106x106 (>= 104)');
  assert(/bold 19px sans-serif/.test(artSrc), 'Food Lv badge enlarged to 19px bold');
  assert(/bold 18px sans-serif/.test(artSrc), 'Slot buff tag enlarged to 18px bold');
})();

// 3. Enlarged enemy radii & decluttered ground-layer VFX
(function () {
  var enemyKeys = Object.keys(Config.ENEMIES);
  assert(enemyKeys.length === 34, 'All 34 ENEMIES defined');
  var minNonBoss = 999, minBoss = 999;
  enemyKeys.forEach(function (k) {
    var e = Config.ENEMIES[k];
    if (e.isBoss) minBoss = Math.min(minBoss, e.radius);
    else minNonBoss = Math.min(minNonBoss, e.radius);
  });
  assert(minNonBoss >= 26, 'All non-boss enemies radius >= 26 (min=' + minNonBoss + ')');
  assert(minBoss >= 60, 'All boss enemies radius >= 60 (min=' + minBoss + ')');

  var artSrc = fs.readFileSync(path.join(ROOT, 'js/render_art.js'), 'utf8');
  var rendererSrc = fs.readFileSync(path.join(ROOT, 'js/renderer.js'), 'utf8');
  assert(typeof RenderArt.getWhiteSilhouetteSprite === 'function', 'RenderArt.getWhiteSilhouetteSprite exported');
  assert(typeof RenderArt.isCleanVfxMode === 'function', 'RenderArt.isCleanVfxMode exported');
  assert(RenderArt.isCleanVfxMode() === true, 'settings.cleanVfx defaults to true');
  assert(!/ctx\.fillStyle = '#FFFFFF';\s*ctx\.beginPath\(\); ctx\.arc\(0, -r \* 0\.1/.test(artSrc), 'drawEnemy removed solid white circle flash');
  assert(/getWhiteSilhouetteSprite\(eDrawImg/.test(artSrc), 'drawEnemy uses cached white silhouette flash');
  assert(/function drawTierEvolutionFront[\s\S]{0,160}return;/.test(artSrc), 'drawTierEvolutionFront orbital stars removed');
  assert(/ctx\.scale\(1, 0\.45\)[\s\S]{0,120}wokAuraImg/.test(rendererSrc) || /wokAuraImg[\s\S]{0,200}ctx\.scale\(1, 0\.45\)/.test(rendererSrc), 'vfx_wokhei_aura flattened underneath feet (scaleY=0.45)');
  var wokIdx = rendererSrc.indexOf('ctx.drawImage(wokAuraImg');
  var foodIdx = rendererSrc.indexOf('Art.drawFoodUnit(ctx, unit.id');
  assert(wokIdx > 0 && foodIdx > wokIdx, 'vfx_wokhei_aura rendered strictly BEFORE drawFoodUnit');
  assert(/ctx\.lineWidth = synPulse > 0 \? \(3\.5 \+ 3\.0 \* synPulse\) : 3\.5/.test(rendererSrc), 'synergyLinks thinned to 3.5px under feet with 0.6s pulse');
})();

// 4. 6-Layer Hitfeel (recoil, directional shake without normal shake, silhouette jolt, comic knock-away, star particles, 4-layer audio)
(function () {
  var save = Storage.get();
  save.settings.vibration = true;
  save.settings.quality = 'high';
  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  eng.phase = 'PLAYING';
  // Normal hit does NOT shake
  var enemy = {
    uid: 999, id: 'rat', x: 300, y: 400, hp: 500, maxHp: 500, shield: 0, maxShield: 0,
    radius: 32, gold: 10, hitFlash: 0, hitSquash: 0, _dead: false, carryingSnackIdx: -1
  };
  eng.enemies.push(enemy);
  eng.shakeTimer = 0; eng.shakeIntensity = 0;
  eng._damageEnemy(enemy, 10, { isCrit: false, unitLevel: 4, hitDirX: 1, hitDirY: 0, sourceFoodId: 'food_02' });
  assert(eng.shakeTimer === 0, 'Normal Lv4 hit triggers ZERO screen shake');
  assert(Math.abs(enemy.hitFlash - 0.06) < 0.001, 'Hit sets enemy.hitFlash = 0.06s');
  assert(Math.abs(enemy.hitJoltX - 4) < 0.01, 'Hit sets directional enemy.hitJoltX = 4px');

  // Directional shake vector
  eng.triggerShake(0.32, 13, 0, 1);
  assert(eng.shakeDirX === 0 && eng.shakeDirY === 1 && eng.shakeIntensity === 13, 'Directional triggerShake stores normalized vector (0,1) & mag 13');

  // Recoil in computeUnitTransform
  var tf0 = RenderArt.computeUnitTransform({ aimAngle: 0, recoilTimer: 0, recoilDur: 0.12, recoilAngle: 0, recoilPower: 12 }, 0, 'food_01');
  var tf1 = RenderArt.computeUnitTransform({ aimAngle: 0, recoilTimer: 0.12, recoilDur: 0.12, recoilAngle: 0, recoilPower: 12 }, 0, 'food_01');
  assert(tf1.offsetX < tf0.offsetX - 8, 'computeUnitTransform kicks unit backwards along -recoilAngle (' + tf1.offsetX.toFixed(1) + ')');

  // Kill comic knock-away + star particles
  eng.particles = [];
  eng.fleeingEnemies = [];
  var killPopSeen = null;
  eng.callbacks = { killPop: function (m) { killPopSeen = m; } };
  eng._killEnemy(enemy, 0, 'food_01', 1, 0);
  assert(eng.fleeingEnemies.length === 1 && eng.fleeingEnemies[0].maxTimer === 0.32 && eng.fleeingEnemies[0].isKnockout === true, 'Kill spawns 0.32s comic knock-away fleeingEnemy');
  assert(eng.particles.filter(function (p) { return p.shape === 'star'; }).length >= 6, 'Kill spawns >= 6 crisp colorful star particles');
  assert(Boolean(killPopSeen && typeof killPopSeen.x === 'number'), 'Kill emits killPop event with spatial x coord');
  assert(typeof Audio.playKillPop === 'function', 'Audio.playKillPop (4th audio layer) exists');
})();

// 5. Pro Audio System + One-Tap Mute + Top Bar 0 Capsule Overlap
(function () {
  assert(typeof Audio.isMuted === 'function' && typeof Audio.toggleMute === 'function', 'Global mute API exists');
  var st = Storage.get().settings;
  st.music = true; st.sfx = true; st.muted = false;
  Audio.setMuted(true);
  assert(Audio.isMuted() === true && st.music === true && st.sfx === true, 'Global mute preserves underlying music/sfx preferences');
  Audio.resumeFromBackground();
  assert(Audio.isMuted() === true, 'resumeFromBackground stays silent when globally muted');
  Audio.setMuted(false);
  assert(Audio.isMuted() === false && st.music === true, 'Unmuting restores previous preferences');

  var rates = [];
  for (var i = 0; i < 12; i++) rates.push(Audio.computePitchRate(1.0, 0.09));
  var minR = Math.min.apply(null, rates), maxR = Math.max.apply(null, rates);
  assert(minR >= 0.90 && maxR <= 1.10 && maxR > minR, 'Pitch Shift ±9% produces varied playback rates (' + minR.toFixed(3) + '..' + maxR.toFixed(3) + ')');

  var pool = Audio.getAudioPoolStats();
  assert(pool.maxPerKey === 4 && pool.minCooldownMs === 50 && pool.highPriorityKeys.indexOf('sfx_spatula') !== -1, 'Audio pool enforces 4 channels/key, 50ms cooldown, and high-priority lane');

  var dg = Audio.duckBgm(0.15, 6);
  assert(Math.abs(dg - 0.501) < 0.02 && Math.abs(Audio.getDuckGain() - 0.501) < 0.02, 'duckBgm drops gain by -6dB (~0.501)');

  assert(Audio.computeSpatialPan(0) === -0.65 && Audio.computeSpatialPan(375) === 0 && Audio.computeSpatialPan(750) === 0.65, 'Spatial pan maps [0..750] -> [-0.65..+0.65]');

  assert(Audio.setAdaptiveIntensity(0.8) === 0.8 && Audio.getAdaptiveIntensity() === 0.8, 'Adaptive music intensity updates cleanly');
  Audio.setAdaptiveIntensity(0);

  // Check btn_toggle_mute exists on Home & Battle top bar with 0 WeChat capsule overlap
  Platform.getSafeInsets = function () {
    return { top: 100, bottom: 34, safeTopY: -10, safeBottomY: 1410, capsuleBottom: 158, capsuleBottomY: 158, capsuleLeft: 552, hasCapsule: true };
  };
  var renderer = new RendererMod.Renderer();
  renderer.render(createMockCtx(), { screen: 'HOME', time: 1, save: Storage.get(), selectedChapter: 1 });
  var homeMute = renderer.hitRegions.find(function (h) { return h.id === 'btn_toggle_mute'; });
  assert(Boolean(homeMute && homeMute.x + homeMute.w <= 542), 'Home btn_toggle_mute strictly left of WeChat capsule (' + (homeMute && (homeMute.x + homeMute.w)) + ' <= 542)');

  var eng = new EngineMod.BattleEngine(1, { mode: 'campaign' });
  renderer.render(createMockCtx(), { screen: 'BATTLE', time: 1, save: Storage.get(), engine: eng, speed: 1 });
  var battleMute = renderer.hitRegions.find(function (h) { return h.id === 'btn_toggle_mute'; });
  assert(Boolean(battleMute && battleMute.y >= 166), 'Battle btn_toggle_mute strictly below WeChat capsule (' + (battleMute && battleMute.y) + ' >= 166)');
})();

// 6. First-package budget <= 2356 KB (2.30 MB) on WeChat & Douyin
(function () {
  function firstPkgBytes(dir) {
    var sum = 0;
    function walk(d) {
      fs.readdirSync(d).forEach(function (entry) {
        var full = path.join(d, entry);
        var rel = path.relative(dir, full).replace(/\\/g, '/');
        if (rel.indexOf('subpackages/') === 0) return;
        if (fs.statSync(full).isDirectory()) walk(full);
        else sum += fs.statSync(full).size;
      });
    }
    walk(dir);
    return sum;
  }
  var wxKB = firstPkgBytes(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttKB = firstPkgBytes(path.join(ROOT, 'dist/douyin')) / 1024;
  assert(wxKB <= 2356 && ttKB <= 2356, 'Dual first packages <= 2356 KB (wx=' + wxKB.toFixed(1) + 'KB, tt=' + ttKB.toFixed(1) + 'KB)');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
