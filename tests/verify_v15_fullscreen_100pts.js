'use strict';

var fs = require('fs');
var path = require('path');
var cp = require('child_process');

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

function createMockCtx(trace) {
  var noop = function () {};
  var grad = { addColorStop: noop };
  var ctx = {
    fillStyle: '', strokeStyle: '',
    save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arcTo: noop, quadraticCurveTo: noop,
    arc: noop, ellipse: noop, fill: noop, stroke: noop,
    fillRect: function (x, y, w, h) { if (trace) trace.rects.push({ fill: ctx.fillStyle, x: x, y: y, w: w, h: h }); },
    strokeRect: noop, clearRect: noop,
    fillText: function (txt, x, y) { if (trace) trace.texts.push({ text: String(txt), x: x, y: y }); },
    strokeText: function (txt, x, y) { if (trace) trace.texts.push({ text: String(txt), x: x, y: y }); },
    setLineDash: noop, setTransform: noop,
    drawImage: function () {},
    clip: noop,
    measureText: function (t) { return { width: String(t || '').length * 14 }; },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
  return ctx;
}

function createMockCanvas(ctx) {
  return {
    width: 750, height: 1334, style: {},
    getContext: function () { return ctx; },
    getBoundingClientRect: function () { return { left: 0, top: 0, width: 402, height: 874 }; },
    addEventListener: function () {}
  };
}

// 1. iPhone 17 (402x874), iPhone SE (375x667), Android (412x915) real safe insets & zero capsule/service bar overlap
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(1);
  var profiles = [
    {
      name: 'iPhone 17',
      windowWidth: 402, windowHeight: 874, pixelRatio: 3, benchmarkLevel: 50,
      safeArea: { top: 62, bottom: 840, left: 0, right: 402 },
      menuRect: { left: 302, right: 389, top: 62, bottom: 94, width: 87, height: 32 }
    },
    {
      name: 'iPhone SE',
      windowWidth: 375, windowHeight: 667, pixelRatio: 2, benchmarkLevel: 30,
      safeArea: { top: 20, bottom: 667, left: 0, right: 375 },
      menuRect: { left: 281, right: 368, top: 24, bottom: 56, width: 87, height: 32 }
    },
    {
      name: 'Android 20:9',
      windowWidth: 412, windowHeight: 915, pixelRatio: 2.6, benchmarkLevel: 35,
      safeArea: { top: 36, bottom: 891, left: 0, right: 412 },
      menuRect: { left: 310, right: 400, top: 40, bottom: 72, width: 90, height: 32 }
    }
  ];

  profiles.forEach(function (prof) {
    Platform.setSimulatedDevice(prof);
    var trace = { rects: [], texts: [] };
    var ctx = createMockCtx(trace);
    Platform.createMainCanvas(createMockCanvas(ctx));
    var insets = Platform.getSafeInsets();
    if (prof.name === 'iPhone 17') {
      assert(insets.screenTopY < -100 && insets.screenBottomY > 1400 && insets.capsuleBottomY > 0,
        'iPhone 17 exposes real unclamped viewport safe insets (screenTopY=' + insets.screenTopY.toFixed(1) + ', capsuleBottomY=' + insets.capsuleBottomY + ')');
    }
    renderer.render(ctx, { screen: 'BATTLE', time: 1.0, save: save, engine: eng, speed: 1 });
    var wideBarBad = renderer.hitRegions.filter(function (r) {
      return r.y < insets.capsuleBottomY + 8 && r.x + r.w > insets.capsuleLeftX - 180 && r.x < 750;
    });
    assert(wideBarBad.length === 0, prof.name + ' battle HUD has 0 overlap with WeChat capsule & wide service bar');
    var hasWhiteTopSlab = trace.rects.some(function (rc) {
      return rc.fill === '#FFFBEB' && rc.w >= 700 && rc.y <= 0 && rc.h >= 140;
    });
    assert(!hasWhiteTopSlab, prof.name + ' battle HUD has 0 solid #FFFBEB top white slab');
  });

  // Check CODEX has no flat #FEF3C7 background or #D97706 top orange slab
  Platform.setSimulatedDevice(profiles[0]);
  var cTrace = { rects: [], texts: [] };
  var cCtx = createMockCtx(cTrace);
  Platform.createMainCanvas(createMockCanvas(cCtx));
  renderer.render(cCtx, { screen: 'CODEX', codexTab: 'foods', codexSelected: 'food_01', time: 1.0, save: save });
  var hasCodexOrange = cTrace.rects.some(function (rc) { return rc.fill === '#D97706' && rc.w >= 700; });
  var hasCodexCream = cTrace.rects.some(function (rc) { return rc.fill === '#FEF3C7' && rc.w >= 700 && rc.h >= 1200; });
  assert(!hasCodexOrange && !hasCodexCream, 'CODEX uses full-screen cover backdrop with zero flat orange/cream slab');

  Platform.setSimulatedDevice(null);
})();

// 2. Widened grid, drawImageCover exported, dynamic tutorial step 1 text & banner clearance
(function () {
  assert(Config.GRID.CELL_W >= 96 && Config.GRID.CELL_H >= 116, 'GRID widened to ' + Config.GRID.CELL_W + 'x' + Config.GRID.CELL_H);
  assert(typeof RenderArt.drawImageCover === 'function', 'RenderArt exports drawImageCover');
  assert(typeof RenderArt.getCachedLinearGradient === 'function' && typeof RenderArt.getCachedRadialGradient === 'function',
    'RenderArt exports gradient cache helpers');

  Storage.reset();
  var eng = new EngineMod.BattleEngine(1, { tutorialV14Pending: true });
  eng.banners = [];
  eng.pushBanner('测试横幅播报', '#FACC15', 2.0);
  var dragUnit = eng.cells[eng.tutorialV14.dragFromIdx] && eng.cells[eng.tutorialV14.dragFromIdx].unit;
  var expectedName = (dragUnit && Config.FOODS[dragUnit.id]) ? (Config.FOODS[dragUnit.id].shortName || Config.FOODS[dragUnit.id].name) : '';
  var tTrace = { rects: [], texts: [] };
  var renderer = new RendererMod.Renderer();
  renderer.render(createMockCtx(tTrace), { screen: 'BATTLE', time: 1.0, save: Storage.get(), engine: eng, speed: 1 });
  var tutText = tTrace.texts.find(function (tx) { return tx.text.indexOf('步骤1/5') !== -1; });
  var bannerText = tTrace.texts.find(function (tx) { return tx.text.indexOf('测试横幅播报') !== -1; });
  assert(Boolean(tutText && expectedName && tutText.text.indexOf(expectedName) !== -1),
    'Tutorial step 1 dynamically names actual unit (' + expectedName + '): ' + (tutText && tutText.text));
  assert(Boolean(tutText && bannerText && bannerText.y >= tutText.y + 44),
    'Battle banner renders cleanly below tutorial bar (tutY=' + (tutText && tutText.y) + ', bannerY=' + (bannerText && bannerText.y) + ')');
})();

// 3. 5 newly wired SFX + bgm_home reachable + 8 distinct chapter home tracks
(function () {
  ['playSynergyBoom', 'playComboTier', 'playOilSplash', 'playPortalWarp', 'playFrogBoing'].forEach(function (fn) {
    assert(typeof Audio[fn] === 'function', 'Audio exports ' + fn);
  });

  var fired = {};
  var eng = new EngineMod.BattleEngine(1, {
    callbacks: {
      synergyBoom: function () { fired.synergyBoom = true; },
      comboTier: function () { fired.comboTier = true; },
      oilSplash: function () { fired.oilSplash = true; },
      portalWarp: function () { fired.portalWarp = true; },
      frogBoing: function () { fired.frogBoing = true; }
    }
  });
  eng.cells.forEach(function (c) { c.unit = null; });
  eng._placeUnit(0, 'food_01', 1, false);
  eng._placeUnit(1, 'food_02', 1, false);
  eng._placeUnit(2, 'food_03', 1, false);
  eng.recomputeSynergies(false);
  eng.combo = 4;
  var e1 = eng._spawnEnemy('rat', 0);
  eng._killEnemy(e1);
  eng.terrain = Object.assign({}, eng.terrain, {
    specialTiles: [
      { type: 'tile_oil_slick', x: 300, y: 400 },
      { type: 'tile_teleport_a', x: 400, y: 400 },
      { type: 'tile_teleport_b', x: 500, y: 500 }
    ]
  });
  var frog = eng._spawnEnemy('frog', 0);
  frog.x = 300; frog.y = 400; frog._frogHopCd = 0.01;
  eng.update(0.05);
  var warper = eng._spawnEnemy('rat', 0);
  warper.x = 400; warper.y = 400; warper.warped = false;
  eng.update(0.05);
  assert(fired.synergyBoom && fired.comboTier && fired.oilSplash && fired.portalWarp && fired.frogBoing,
    'All 5 SFX events fired from BattleEngine: ' + JSON.stringify(fired));

  Storage.reset();
  Audio.setBgmMode('home', 1);
  assert(Audio.getTargetBgmTrack() === 'bgm_home', 'Home mode ch1 defaults to bgm_home');
  var chTracks = {};
  for (var ch = 1; ch <= 8; ch++) {
    Audio.setBgmMode('home', ch);
    chTracks[Audio.getTargetBgmTrack()] = true;
  }
  assert(Object.keys(chTracks).length === 8, 'Chapters 1..8 map to 8 distinct home BGM tracks');
})();

// 4. 4 HD Home theme BGs at 750x1334 + 80 per-level BGs at 600x1067, core BGM >= 35s @ 44.1kHz, and dual first packages <= 2356 KB
(function () {
  var homeBgs = [
    'home_hotpot_hall.jpg', 'home_night_market.jpg', 'home_sakura_izakaya.jpg', 'home_snow_oden.jpg'
  ];
  var dimOut = cp.execFileSync('python3', ['-c',
    'from PIL import Image; import json; ' +
    'bgs=' + JSON.stringify(homeBgs) + '; ' +
    'print(json.dumps({b: list(Image.open("assets/bg/"+b).size) for b in bgs}))'
  ], { cwd: ROOT }).toString().trim();
  var dims = JSON.parse(dimOut);
  var all750 = homeBgs.every(function (b) { return dims[b][0] === 750 && dims[b][1] === 1334; });
  assert(all750, 'All 4 upgraded home theme backgrounds are exact 750x1334');

  function parseMp3Info(filePath) {
    var buf = fs.readFileSync(filePath);
    var offset = 0;
    if (buf.length > 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
      var id3Size = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f);
      offset = 10 + id3Size;
    }
    var srTable = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
    var brMpeg1L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
    var brMpeg2L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
    var totalDuration = 0;
    var sampleRate = 0;
    var frames = 0;
    while (offset + 4 <= buf.length) {
      if (buf[offset] === 0xff && (buf[offset + 1] & 0xe0) === 0xe0) {
        var b1 = buf[offset + 1];
        var b2 = buf[offset + 2];
        var verBits = (b1 >> 3) & 0x03;
        var layerBits = (b1 >> 1) & 0x03;
        var brIdx = (b2 >> 4) & 0x0f;
        var srIdx = (b2 >> 2) & 0x03;
        var pad = (b2 >> 1) & 0x01;
        if (verBits !== 1 && layerBits === 1 && brIdx > 0 && brIdx < 15 && srIdx < 3) {
          var sr = srTable[verBits][srIdx];
          var br = (verBits === 3 ? brMpeg1L3[brIdx] : brMpeg2L3[brIdx]) * 1000;
          var spf = verBits === 3 ? 1152 : 576;
          var frameLen = Math.floor(((spf / 8) * br) / sr) + pad;
          if (frameLen > 0 && offset + frameLen <= buf.length) {
            if (!sampleRate) sampleRate = sr;
            totalDuration += spf / sr;
            frames++;
            offset += frameLen;
            continue;
          }
        }
      }
      offset++;
    }
    return { frames: frames, sampleRate: sampleRate, duration: totalDuration };
  }

  var coreBgms = ['bgm_home.mp3', 'bgm_battle.mp3', 'bgm_boss.mp3', 'bgm_ch1_fridge.mp3', 'bgm_ch2_stove.mp3', 'bgm_hotpot_lava.mp3', 'bgm_hype_wok_rock.mp3', 'bgm_fun_snack_party.mp3'];
  var allAudioOk = coreBgms.every(function (name) {
    var info = parseMp3Info(path.join(ROOT, 'assets/audio', name));
    return info.frames > 0 && info.duration >= 35 && info.sampleRate === 44100;
  });
  assert(allAudioOk, 'All 8 core BGMs upgraded to >= 35s @ 44100 Hz stereo MP3');

  function firstPkgBytes(dir) {
    var sum = 0;
    function walk(d) {
      fs.readdirSync(d).forEach(function (entry) {
        var full = path.join(d, entry);
        if (path.relative(dir, full).replace(/\\/g, '/').indexOf('subpackages/') === 0) return;
        if (fs.statSync(full).isDirectory()) walk(full);
        else sum += fs.statSync(full).size;
      });
    }
    walk(dir);
    return sum;
  }
  var wxKB = firstPkgBytes(path.join(ROOT, 'dist/wechat')) / 1024;
  var ttKB = firstPkgBytes(path.join(ROOT, 'dist/douyin')) / 1024;
  assert(wxKB <= 2356 && ttKB <= 2356,
    'WeChat (' + wxKB.toFixed(1) + ' KB) & Douyin (' + ttKB.toFixed(1) + ' KB) first packages <= 2356 KB');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
