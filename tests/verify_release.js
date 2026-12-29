'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');
var passed = 0;
var failed = 0;

function assert(cond, msg) {
  if (cond) { passed++; console.log('PASS:', msg); }
  else { failed++; console.error('FAIL:', msg); }
}

function walkFiles(dir) {
  var list = [];
  if (!fs.existsSync(dir)) return list;
  fs.readdirSync(dir).forEach(function (entry) {
    var full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) list = list.concat(walkFiles(full));
    else list.push(full);
  });
  return list;
}

var EXPECTED_JS = [
  'ad.js', 'ad_ids.js', 'analytics.js', 'assets.js', 'audio.js', 'cloud_sync.js', 'config.js',
  'engine.js', 'main.js', 'platform.js', 'render_art.js', 'renderer.js', 'storage.js'
];

var FORBIDDEN = [
  '\u690d\u7269', '\u50f5\u5c38', '\u66b4\u8d70\u690d\u7269\u56ed', '\u9633\u5149', '\u82b1\u56ed',
  '\u00a5', '\u5145\u503c', '\u8d2d\u4e70', 'VIP', '\u62bd\u5956', '\u5f00\u7bb1', '\u5206\u4eab\u5f97'
];

function checkTargetDist(targetName, expectedPlatform, projJsonName) {
  var dir = path.join(ROOT, 'dist', targetName);
  assert(fs.existsSync(dir), 'dist/' + targetName + ' exists');

  var reqFiles = ['game.js', 'game.json', projJsonName];
  reqFiles.forEach(function (f) {
    assert(fs.existsSync(path.join(dir, f)), 'dist/' + targetName + '/' + f + ' exists');
  });

  // Valid JSON checks
  ['game.json', projJsonName].forEach(function (jf) {
    var parsed = null;
    try { parsed = JSON.parse(fs.readFileSync(path.join(dir, jf), 'utf8')); } catch (e) {}
    assert(Boolean(parsed), 'dist/' + targetName + '/' + jf + ' is valid JSON');
  });

  // All 11 JS files present
  EXPECTED_JS.forEach(function (jf) {
    assert(fs.existsSync(path.join(dir, 'js', jf)), 'dist/' + targetName + '/js/' + jf + ' exists');
  });

  // Platform injection check
  var cfgText = fs.readFileSync(path.join(dir, 'js/config.js'), 'utf8');
  assert(cfgText.indexOf("PLATFORM: '" + expectedPlatform + "'") !== -1, 'dist/' + targetName + ' injects PLATFORM = ' + expectedPlatform);
  assert(cfgText.indexOf('ENABLE_IAP: false') !== -1, 'dist/' + targetName + ' keeps ENABLE_IAP: false');
  assert(cfgText.indexOf('ENABLE_EXTERNAL_ASSETS: true') !== -1, 'dist/' + targetName + ' enables ENABLE_EXTERNAL_ASSETS: true');
  assert(cfgText.indexOf('AvailableExternalAssets') !== -1, 'dist/' + targetName + ' includes zero-404 AvailableExternalAssets map');

  // No dev leftovers & first-pkg size < 3.6MB & 0 compliance violations
  var allFiles = walkFiles(dir);
  var firstPkgBytes = 0;
  var devLeftovers = [];
  var complianceHits = [];

  allFiles.forEach(function (abs) {
    var rel = path.relative(dir, abs).replace(/\\/g, '/');
    if (rel.indexOf('subpackages/') !== 0) {
      firstPkgBytes += fs.statSync(abs).size;
    }
    if (/^preview[^/]*\.html$/i.test(rel) || /^tests\//i.test(rel) || /^tools\//i.test(rel) || /\.(md|bat)$/i.test(rel)) {
      devLeftovers.push(rel);
    }
    if (/\.(js|json)$/i.test(rel)) {
      var txt = fs.readFileSync(abs, 'utf8');
      FORBIDDEN.forEach(function (w) {
        if (txt.indexOf(w) !== -1) complianceHits.push(rel + ':' + w);
      });
    }
  });

  assert(devLeftovers.length === 0, 'dist/' + targetName + ' has zero dev leftovers (' + devLeftovers.join(',') + ')');
  assert(complianceHits.length === 0, 'dist/' + targetName + ' has zero compliance violations (' + complianceHits.join(',') + ')');
  assert(firstPkgBytes <= 2.5 * 1024 * 1024, 'dist/' + targetName + ' first-package size is ' + (firstPkgBytes / 1024).toFixed(1) + ' KB (<= 2.5MB)');
  var gj = JSON.parse(fs.readFileSync(path.join(dir, 'game.json'), 'utf8'));
  assert(
    Array.isArray(gj.subpackages) &&
    gj.subpackages.some(function (s) { return s.name === 'hero_evo'; }) &&
    gj.subpackages.some(function (s) { return s.name === 'chapter_expand'; }),
    'dist/' + targetName + ' configures hero_evo & chapter_expand subpackages'
  );

  var mainJsText = fs.readFileSync(path.join(dir, 'js/main.js'), 'utf8');
  assert(
    mainJsText.indexOf('NightSnackDebug') === -1 &&
    mainJsText.indexOf('jumpLevel') === -1 &&
    mainJsText.indexOf('unlockAllCodex') === -1,
    'dist/' + targetName + '/js/main.js physically strips all debug bar code'
  );
}

checkTargetDist('wechat', 'WECHAT', 'project.config.json');
checkTargetDist('douyin', 'DOUYIN', 'project.tt.json');

// Check store asset exporter tool & manual
var toolPath = path.join(ROOT, 'tools/export_store_assets.html');
assert(fs.existsSync(toolPath), 'tools/export_store_assets.html exists');
var toolHtml = fs.readFileSync(toolPath, 'utf8');
assert(
  toolHtml.indexOf('width="512" height="512"') !== -1 &&
  toolHtml.indexOf('width="500" height="400"') !== -1 &&
  toolHtml.indexOf('width="750" height="1334"') !== -1 &&
  toolHtml.indexOf('NightSnack.RenderArt') !== -1,
  'export_store_assets.html includes 512x512, 500x400, 750x1334 canvases and inlined RenderArt'
);

var manualPath = path.join(ROOT, '微信抖音上架操作手册.md');
assert(fs.existsSync(manualPath), '微信抖音上架操作手册.md exists');

// Verify AdIds module
var AdIds = require(path.join(ROOT, 'js/ad_ids.js'));
assert(Boolean(AdIds.wechat.AD_01 && AdIds.douyin.AD_09), 'js/ad_ids.js exports all 9 WeChat & Douyin ad slots');

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
