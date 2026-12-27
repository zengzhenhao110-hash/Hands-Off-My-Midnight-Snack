'use strict';

var fs = require('fs');
var path = require('path');

var ROOT = __dirname;
var PREVIEW_HTML = path.join(ROOT, 'preview.html');
var OUTPUT_HTML = path.join(ROOT, 'preview_inline.html');

var MODULE_ORDER = [
  'js/config.js',
  'js/platform.js',
  'js/storage.js',
  'js/assets.js',
  'js/audio.js',
  'js/ad_ids.js',
  'js/ad.js',
  'js/engine.js',
  'js/render_art.js',
  'js/renderer.js',
  'js/main.js'
];

function escapeInlineScript(code) {
  return code.replace(/<\/script>/gi, '<\\/script>');
}

function build() {
  var relMod = require('./build_release.js');
  if (relMod && typeof relMod.scanAndSyncAssets === 'function') {
    relMod.scanAndSyncAssets();
  }
  var html = fs.readFileSync(PREVIEW_HTML, 'utf8');

  var inlineBlocks = MODULE_ORDER.map(function (relPath) {
    var abs = path.join(ROOT, relPath);
    var code = fs.readFileSync(abs, 'utf8');
    return '  <!-- inline: ' + relPath + ' -->\n  <script>\n' + escapeInlineScript(code) + '\n  </script>';
  }).join('\n');

  var scriptBlockRegex = /(?:[ \t]*<script\s+src="js\/[^"]+"\s*><\/script>\s*\r?\n?)+/;
  if (!scriptBlockRegex.test(html)) {
    throw new Error('Could not locate external js/*.js script tags in preview.html');
  }

  var outHtml = html.replace(scriptBlockRegex, inlineBlocks + '\n');
  fs.writeFileSync(OUTPUT_HTML, outHtml, 'utf8');
  var kb = (Buffer.byteLength(outHtml, 'utf8') / 1024).toFixed(1);
  console.log('Generated ' + OUTPUT_HTML + ' (' + kb + ' KB, 0 external script deps).');

  // Also sync inline dependencies into tools/export_store_assets.html
  var exportToolPath = path.join(ROOT, 'tools/export_store_assets.html');
  if (fs.existsSync(exportToolPath)) {
    var toolHtml = fs.readFileSync(exportToolPath, 'utf8');
    var toolDeps = ['js/config.js', 'js/render_art.js'].map(function (rel) {
      var code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      return '  <!-- inline: ' + rel + ' -->\n  <script>\n' + escapeInlineScript(code) + '\n  </script>';
    }).join('\n');
    var depRegex = /<!-- INLINE_DEPS_START -->[\s\S]*?<!-- INLINE_DEPS_END -->/;
    if (depRegex.test(toolHtml)) {
      toolHtml = toolHtml.replace(depRegex, '<!-- INLINE_DEPS_START -->\n' + toolDeps + '\n  <!-- INLINE_DEPS_END -->');
      fs.writeFileSync(exportToolPath, toolHtml, 'utf8');
      console.log('Synced inline dependencies into ' + exportToolPath);
    }
  }
}

build();
