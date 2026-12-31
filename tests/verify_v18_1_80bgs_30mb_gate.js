'use strict';

var fs = require('fs');
var path = require('path');
var cp = require('child_process');

var ROOT = path.resolve(__dirname, '..');

globalThis.window = globalThis;
globalThis.document = {
  createElement: function () { return { width: 750, height: 1334, getContext: function () { return {}; } }; },
  addEventListener: function () {}
};

require(path.join(ROOT, 'js/config.js'));
require(path.join(ROOT, 'js/platform.js'));
require(path.join(ROOT, 'js/storage.js'));
require(path.join(ROOT, 'js/assets.js'));

var NS = globalThis.NightSnack;
var Config = NS.Config;
var Assets = NS.Assets;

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

function calcDirSize(dirPath, excludeSubpkg) {
  var total = 0;
  function walk(d) {
    if (!fs.existsSync(d)) return;
    fs.readdirSync(d).forEach(function (entry) {
      var full = path.join(d, entry);
      if (excludeSubpkg && full.indexOf(path.join(dirPath, 'subpackages')) === 0) return;
      var st = fs.statSync(full);
      if (st.isDirectory()) walk(full);
      else total += st.size;
    });
  }
  walk(dirPath);
  return total;
}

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
  var totalDuration = 0, sampleRate = 0, bitrates = [];
  while (offset + 4 <= buf.length) {
    if (buf[offset] === 0xff && (buf[offset + 1] & 0xe0) === 0xe0) {
      var b1 = buf[offset + 1], b2 = buf[offset + 2];
      var verBits = (b1 >> 3) & 0x03, layerBits = (b1 >> 1) & 0x03;
      var brIdx = (b2 >> 4) & 0x0f, srIdx = (b2 >> 2) & 0x03, pad = (b2 >> 1) & 0x01;
      if (verBits !== 1 && layerBits === 1 && brIdx > 0 && brIdx < 15 && srIdx < 3) {
        var sr = srTable[verBits][srIdx];
        var brK = verBits === 3 ? brMpeg1L3[brIdx] : brMpeg2L3[brIdx];
        var spf = verBits === 3 ? 1152 : 576;
        var frameLen = Math.floor(((spf / 8) * (brK * 1000)) / sr) + pad;
        if (frameLen > 0 && offset + frameLen <= buf.length) {
          if (!sampleRate) sampleRate = sr;
          bitrates.push(brK);
          totalDuration += spf / sr;
          offset += frameLen;
          continue;
        }
      }
    }
    offset++;
  }
  var avgBr = bitrates.length ? bitrates.reduce(function (a, b) { return a + b; }, 0) / bitrates.length : 0;
  return { sampleRate: sampleRate, duration: totalDuration, avgBitrateKbps: avgBr };
}

console.log('=== V18.1 80 Per-Level BGs + 64kbps BGMs + 30MB Total Package Red-Line Gate ===');

// 1. All 80 bg_lv01..bg_lv80 exist, exact 600x1067 Progressive JPEG, total <= 7.5 MB
(function () {
  var auditOut = cp.execFileSync('python3', ['-c',
    'import os, json\n' +
    'from PIL import Image\n' +
    'bad = []\n' +
    'total = 0\n' +
    'for i in range(1, 81):\n' +
    '  fn = f"assets/bg/bg_lv{i:02d}.jpg"\n' +
    '  if not os.path.exists(fn):\n' +
    '    bad.append(f"missing:{fn}")\n' +
    '    continue\n' +
    '  total += os.path.getsize(fn)\n' +
    '  im = Image.open(fn)\n' +
    '  if im.size != (600, 1067) or not im.info.get("progressive"):\n' +
    '    bad.append(f"{fn}:{im.size}:prog={im.info.get(\'progressive\')}")\n' +
    'print(json.dumps({"totalBytes": total, "bad": bad}))\n'
  ], { cwd: ROOT }).toString().trim();
  var res = JSON.parse(auditOut);
  var totalMB = res.totalBytes / (1024 * 1024);
  assert(res.bad.length === 0, 'All 80 bg_lv01..bg_lv80 exist at exact 600x1067 Progressive JPEG (' + (res.bad.length ? res.bad.join(',') : '80/80 OK') + ')');
  assert(totalMB <= 7.5, 'Total size of 80 per-level BGs <= 7.5 MB (got ' + totalMB.toFixed(2) + ' MB)');
})();

// 2. All 16 redundant old chapter battle BGs deleted; 8 retained BGs intact; 0 idle assets
(function () {
  var deletedOld = [
    'ch1_fridge.jpg', 'ch1_fridge_freezer.jpg', 'ch2_stove.jpg', 'ch2_stove_prep.jpg',
    'ch3_table.jpg', 'ch3_table_midnight.jpg', 'ch4_locker.jpg', 'ch4_locker_rain.jpg',
    'ch5_izakaya.jpg', 'ch5_izakaya_lantern.jpg', 'ch6_bbq_stall.jpg', 'ch6_bbq_ember.jpg',
    'ch7_night_market.jpg', 'ch7_market_neon.jpg', 'ch8_hotpot_palace.jpg', 'ch8_hotpot_gold.jpg'
  ];
  var leftover = deletedOld.filter(function (f) { return fs.existsSync(path.join(ROOT, 'assets/bg', f)); });
  assert(leftover.length === 0, 'All 16 redundant old chapter battle BGs removed (' + (leftover.length ? leftover.join(',') : '0 leftover') + ')');

  var retained = [
    'bg_endless_rooftop.jpg', 'bg_subpage_tavern.jpg', 'home_kitchen.jpg', 'home_lobby_vip.jpg',
    'home_night_market.jpg', 'home_hotpot_hall.jpg', 'home_sakura_izakaya.jpg', 'home_snow_oden.jpg'
  ];
  var missingRetained = retained.filter(function (f) { return !fs.existsSync(path.join(ROOT, 'assets/bg', f)); });
  assert(missingRetained.length === 0, 'All 8 home/endless/subpage BGs retained');

  var bgFiles = fs.readdirSync(path.join(ROOT, 'assets/bg')).filter(function (f) { return /\.(png|jpg|jpeg|webp)$/i.test(f); });
  assert(bgFiles.length === 88, 'assets/bg contains exact 88 images (80 per-level + 8 retained, got ' + bgFiles.length + ')');
})();

// 3. 100% 1-to-1 level-to-BG wiring in Config & Chapters 1..8 preview mapping
(function () {
  var manifestMissing = [];
  var availMissing = [];
  var terrainBad = [];
  for (var lv = 1; lv <= 80; lv++) {
    var pad = lv < 10 ? ('0' + lv) : String(lv);
    var key = 'bg_lv' + pad;
    if (!Config.AssetManifest.bg[key]) manifestMissing.push(key);
    if (!Config.AvailableExternalAssets['bg:' + key]) availMissing.push(key);
    var tv = Config.getLevelTerrainVariant(lv, 'campaign', 0);
    if (!tv || tv.bgKey !== key || tv.levelBgKey !== key) terrainBad.push(lv + ':' + (tv && tv.bgKey));
  }
  assert(manifestMissing.length === 0 && availMissing.length === 0, 'All 80 bg_lv01..80 registered in AssetManifest.bg & AvailableExternalAssets');
  assert(terrainBad.length === 0, 'All 80 campaign levels directly map 1-to-1 to bg_lv01..bg_lv80');

  var expectedChBgs = ['bg_lv01', 'bg_lv11', 'bg_lv21', 'bg_lv31', 'bg_lv41', 'bg_lv51', 'bg_lv61', 'bg_lv71'];
  var chOk = Config.CHAPTERS.every(function (c, i) { return c.bgKey === expectedChBgs[i]; });
  assert(chOk, 'Chapters 1..8 Home preview bgKey mapped to bg_lv01/11/21/31/41/51/61/71');
  assert(Assets.getPriority0Keys().indexOf('bg:bg_lv01') !== -1 && Assets.getPriority0Keys().length <= 20, 'P0_KEYS uses bg:bg_lv01 and stays <= 20');
})();

// 4. All 20 BGMs optimized to 64~72kbps @ 44.1kHz stereo, >= 35s
(function () {
  var audioDir = path.join(ROOT, 'assets/audio');
  var bgms = fs.readdirSync(audioDir).filter(function (f) { return /^bgm_.*\.mp3$/i.test(f); }).sort();
  assert(bgms.length === 20, 'All 20 bgm_*.mp3 files present');
  var bad = [];
  bgms.forEach(function (f) {
    var info = parseMp3Info(path.join(audioDir, f));
    if (info.sampleRate !== 44100 || info.duration < 35.0 || info.avgBitrateKbps < 60 || info.avgBitrateKbps > 76) {
      bad.push(f + '(' + info.sampleRate + 'Hz,' + info.duration.toFixed(1) + 's,' + info.avgBitrateKbps.toFixed(0) + 'kbps)');
    }
  });
  assert(bad.length === 0, 'All 20 BGMs are 44.1kHz, >= 35s, 64~72kbps' + (bad.length ? (' BAD: ' + bad.join(',')) : ''));
})();

// 5. Dual Red Lines: WeChat & Douyin first-pkg <= 2356 KB, total-pkg <= 28 MB, all bg_ch1..8 subpackages intact
(function () {
  ['wechat', 'douyin'].forEach(function (plat) {
    var dir = path.join(ROOT, 'dist', plat);
    var firstKB = calcDirSize(dir, true) / 1024;
    var totalMB = calcDirSize(dir, false) / (1024 * 1024);
    assert(firstKB <= 2356, plat + ' first-pkg <= 2356 KB (got ' + firstKB.toFixed(1) + ' KB)');
    assert(totalMB <= 28.0, plat + ' total-pkg <= 28.0 MB (got ' + totalMB.toFixed(2) + ' MB)');

    var gj = JSON.parse(fs.readFileSync(path.join(dir, 'game.json'), 'utf8'));
    var subNames = (gj.subpackages || []).map(function (s) { return s.name; });
    var allBgSubs = ['bg_ch1', 'bg_ch2', 'bg_ch3', 'bg_ch4', 'bg_ch5', 'bg_ch6', 'bg_ch7', 'bg_ch8', 'assets_bg', 'hero_evo', 'chapter_expand'].every(function (sn) {
      return subNames.indexOf(sn) !== -1 && fs.existsSync(path.join(dir, 'subpackages', sn, 'game.js'));
    });
    assert(allBgSubs, plat + ' game.json registers all 11 subpackages including bg_ch1..bg_ch8');

    // Verify bg_lv01 in first-pkg and bg_lv02..bg_lv80 present in dist subpackages
    var missingInDist = [];
    if (!fs.existsSync(path.join(dir, 'assets/bg/bg_lv01.jpg'))) missingInDist.push('bg_lv01');
    for (var lv = 2; lv <= 80; lv++) {
      var pad = lv < 10 ? ('0' + lv) : String(lv);
      var ch = Math.ceil(lv / 10);
      var subP = path.join(dir, 'subpackages', 'bg_ch' + ch, 'assets/bg', 'bg_lv' + pad + '.jpg');
      if (!fs.existsSync(subP)) missingInDist.push('bg_lv' + pad);
    }
    assert(missingInDist.length === 0, plat + ' dist contains all 80 bg_lv01..bg_lv80 across first-pkg + bg_ch1..8');
  });
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
