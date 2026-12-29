'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = __dirname;
var DIST_DIR = path.join(ROOT, 'dist');
var FIRST_PKG_LIMIT = 3.5 * 1024 * 1024; // 3.5MB safety threshold (< 3.6MB)
var IMG_EXT_RE = /\.(png|jpg|jpeg|webp)$/i;

function rmDirSync(dirPath) {
  if (!fs.existsSync(dirPath)) return;
  fs.readdirSync(dirPath).forEach(function (entry) {
    var full = path.join(dirPath, entry);
    if (fs.statSync(full).isDirectory()) rmDirSync(full);
    else fs.unlinkSync(full);
  });
  fs.rmdirSync(dirPath);
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function scanAndSyncAssets() {
  var cfgPath = path.join(ROOT, 'js/config.js');
  delete require.cache[require.resolve(cfgPath)];
  var cfg = require(cfgPath);
  var manifest = cfg.AssetManifest || { bg: {}, foods: {}, enemies: {} };
  var avail = {};
  var foundFiles = [];

  ['bg', 'foods', 'enemies', 'ui', 'props', 'snacks', 'vfx'].forEach(function (group) {
    var dir = path.join(ROOT, 'assets', group);
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir).forEach(function (file) {
      if (!IMG_EXT_RE.test(file)) return;
      var abs = path.join(dir, file);
      var size = fs.statSync(abs).size;
      var base = file.replace(IMG_EXT_RE, '');
      var rel = 'assets/' + group + '/' + file;
      if (manifest[group] && Object.prototype.hasOwnProperty.call(manifest[group], base)) {
        manifest[group][base] = rel;
        avail[group + ':' + base] = rel;
        foundFiles.push({ group: group, key: base, rel: rel, size: size });
        if (size > 500 * 1024) {
          console.warn('[assets] WARNING: ' + rel + ' is ' + (size / 1024).toFixed(1) + ' KB (>500 KB), consider compressing.');
        }
      } else if (group === 'foods' && manifest.foodEvolutions && Object.prototype.hasOwnProperty.call(manifest.foodEvolutions, base)) {
        manifest.foodEvolutions[base] = rel;
        avail['foodEvolutions:' + base] = rel;
        foundFiles.push({ group: 'foodEvolutions', key: base, rel: rel, size: size });
        if (size > 500 * 1024) {
          console.warn('[assets] WARNING: ' + rel + ' is ' + (size / 1024).toFixed(1) + ' KB (>500 KB), consider compressing.');
        }
      }
    });
  });

  var rawCfg = fs.readFileSync(cfgPath, 'utf8');
  var availRegex = /var AvailableExternalAssets = \{[\s\S]*?\};/;
  var availBlock = 'var AvailableExternalAssets = ' + JSON.stringify(avail, null, 2).replace(/\n/g, '\n  ') + ';';
  if (availRegex.test(rawCfg)) {
    rawCfg = rawCfg.replace(availRegex, availBlock);
    fs.writeFileSync(cfgPath, rawCfg, 'utf8');
  }
  console.log('[assets] Synced ' + foundFiles.length + ' external image(s) into js/config.js (missing assets fall back to vector art, 0x 404).');
  return foundFiles;
}

function copyNonMdAssets(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return 0;
  var copied = 0;
  fs.readdirSync(srcDir).forEach(function (entry) {
    var srcFull = path.join(srcDir, entry);
    var destFull = path.join(destDir, entry);
    var stat = fs.statSync(srcFull);
    if (stat.isDirectory()) {
      copied += copyNonMdAssets(srcFull, destFull);
    } else if (!/\.md$/i.test(entry)) {
      ensureDir(path.dirname(destFull));
      fs.copyFileSync(srcFull, destFull);
      copied++;
    }
  });
  return copied;
}

function calcDirStats(dirPath, excludeSubpkg) {
  var totalBytes = 0;
  var fileCount = 0;
  function walk(d) {
    if (!fs.existsSync(d)) return;
    fs.readdirSync(d).forEach(function (entry) {
      var full = path.join(d, entry);
      if (excludeSubpkg && full.indexOf(path.join(dirPath, 'subpackages')) === 0) return;
      var st = fs.statSync(full);
      if (st.isDirectory()) walk(full);
      else { totalBytes += st.size; fileCount++; }
    });
  }
  walk(dirPath);
  return { fileCount: fileCount, totalBytes: totalBytes };
}

function moveCh2To5BgsToSubpackage(outDir) {
  var bgDir = path.join(outDir, 'assets', 'bg');
  if (!fs.existsSync(bgDir)) return false;
  var subDir = path.join(outDir, 'subpackages', 'ch_bg');
  ensureDir(subDir);
  var moved = {};
  fs.readdirSync(bgDir).forEach(function (file) {
    if (/^ch[2-5]_/i.test(file)) {
      fs.renameSync(path.join(bgDir, file), path.join(subDir, file));
      moved['assets/bg/' + file] = 'subpackages/ch_bg/' + file;
    }
  });
  if (Object.keys(moved).length === 0) return false;
  fs.writeFileSync(path.join(subDir, 'game.js'), "'use strict';\n", 'utf8');

  var cfgPath = path.join(outDir, 'js/config.js');
  var cfgText = fs.readFileSync(cfgPath, 'utf8');
  Object.keys(moved).forEach(function (oldPath) {
    cfgText = cfgText.split(oldPath).join(moved[oldPath]);
  });
  fs.writeFileSync(cfgPath, cfgText, 'utf8');

  var gjPath = path.join(outDir, 'game.json');
  var gj = JSON.parse(fs.readFileSync(gjPath, 'utf8'));
  gj.subpackages = [{ name: 'ch_bg', root: 'subpackages/ch_bg/' }];
  fs.writeFileSync(gjPath, JSON.stringify(gj, null, 2) + '\n', 'utf8');
  return true;
}

function buildTarget(targetName, platformConst, projectConfigFile) {
  var outDir = path.join(DIST_DIR, targetName);
  rmDirSync(outDir);
  ensureDir(outDir);
  ensureDir(path.join(outDir, 'js'));

  fs.copyFileSync(path.join(ROOT, 'game.js'), path.join(outDir, 'game.js'));
  copyNonMdAssets(path.join(ROOT, 'assets'), path.join(outDir, 'assets'));

  var gameJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'game.json'), 'utf8'));
  gameJson.subpackages = [];
  fs.writeFileSync(path.join(outDir, 'game.json'), JSON.stringify(gameJson, null, 2) + '\n', 'utf8');
  fs.copyFileSync(path.join(ROOT, projectConfigFile), path.join(outDir, projectConfigFile));

  fs.readdirSync(path.join(ROOT, 'js')).forEach(function (file) {
    if (!/\.js$/i.test(file)) return;
    var content = fs.readFileSync(path.join(ROOT, 'js', file), 'utf8');
    if (file === 'config.js') {
      content = content.replace("PLATFORM: 'AUTO'", "PLATFORM: '" + platformConst + "'");
    }
    if (file === 'main.js') {
      content = content.replace(/\/\* DEBUG_STRIP_START \*\/[\s\S]*?\/\* DEBUG_STRIP_END \*\//g, '');
    }
    fs.writeFileSync(path.join(outDir, 'js', file), content, 'utf8');
  });

  var stats = calcDirStats(outDir, true);
  if (stats.totalBytes > FIRST_PKG_LIMIT) {
    if (moveCh2To5BgsToSubpackage(outDir)) {
      stats = calcDirStats(outDir, true);
      console.log('[build_release] ' + targetName + ' exceeded 3.6MB; moved ch2~5 BGs into subpackages/ch_bg/');
    }
  }
  console.log('[build_release] ' + targetName + ' -> first-pkg ' + stats.fileCount + ' files, ' + (stats.totalBytes / 1024).toFixed(1) + ' KB');
  return stats;
}

if (require.main === module) {
  scanAndSyncAssets();
  ensureDir(DIST_DIR);
  buildTarget('wechat', 'WECHAT', 'project.config.json');
  buildTarget('douyin', 'DOUYIN', 'project.tt.json');
}

module.exports = { scanAndSyncAssets: scanAndSyncAssets };
