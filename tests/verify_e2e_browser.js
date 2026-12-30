'use strict';

var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.resolve(__dirname, '..');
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

// Load preview_inline.html scripts inside an isolated browser-like VM sandbox
var html = fs.readFileSync(path.join(ROOT, 'preview_inline.html'), 'utf8');
var scriptMatches = html.match(/<script>([\s\S]*?)<\/script>/g) || [];
assert(scriptMatches.length >= 10, 'preview_inline.html contains inlined asset & module scripts (' + scriptMatches.length + ')');

var runtimeErrors = [];
var mockCtx = createMockCtx();
var mockCanvas = {
  width: 750, height: 1334, style: {},
  getContext: function () { return mockCtx; },
  addEventListener: function () {},
  getBoundingClientRect: function () { return { left: 0, top: 0, width: 375, height: 667 }; }
};

var sandbox = {
  console: {
    log: function () {},
    warn: function () {},
    error: function () { runtimeErrors.push(Array.prototype.slice.call(arguments).join(' ')); }
  },
  Math: Math, Date: Date, JSON: JSON, Number: Number, String: String, Boolean: Boolean,
  Array: Array, Object: Object, RegExp: RegExp, Error: Error, Promise: Promise,
  parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, isFinite: isFinite,
  setTimeout: function (fn) { return 1; },
  clearTimeout: function () {},
  setInterval: function () { return 1; },
  clearInterval: function () {},
  requestAnimationFrame: function () { return 1; },
  navigator: { userAgent: 'MockChrome/130.0', hardwareConcurrency: 8, deviceMemory: 8 },
  location: { href: 'http://localhost:8080/preview_inline.html', protocol: 'http:' },
  localStorage: (function () {
    var st = {};
    return {
      getItem: function (k) { return st[k] || null; },
      setItem: function (k, v) { st[k] = String(v); },
      removeItem: function (k) { delete st[k]; }
    };
  })(),
  Image: function () { return { complete: true, naturalWidth: 64, naturalHeight: 64, width: 64, height: 64 }; },
  AudioContext: null,
  document: {
    readyState: 'complete',
    hidden: false,
    addEventListener: function () {},
    querySelector: function () { return { style: {} }; },
    getElementById: function () { return mockCanvas; },
    createElement: function (tag) {
      if (tag === 'canvas') return { width: 750, height: 1334, getContext: function () { return mockCtx; } };
      return { style: {}, click: function () {}, appendChild: function () {} };
    }
  },
  innerWidth: 375, innerHeight: 667, devicePixelRatio: 2,
  addEventListener: function () {}
};
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.globalThis = sandbox;

vm.createContext(sandbox);
for (var i = 0; i < scriptMatches.length; i++) {
  var code = scriptMatches[i].replace(/^<script>|<\/script>$/g, '');
  vm.runInContext(code, sandbox);
}

var NS = sandbox.NightSnack;
var app = NS.App.bootstrap(mockCanvas);

// 1. Switch chapters 1 -> 8 on Home
for (var ch = 1; ch <= 8; ch++) {
  app._handleButton('btn_home_ch_next');
  app._update(0.03);
  app._render();
}
assert(app.selectedChapter >= 1 && app.selectedChapter <= 8, 'E2E Home chapter switcher cycles 1..8 cleanly');

// 2. Open & close DPS Board modal
app._handleButton('btn_dps_board');
app._render();
assert(app.dpsBoardOpen === true, 'E2E DPS Board modal opens cleanly');
app._handleButton('btn_dps_tab', 'last');
app._render();
app._handleButton('btn_dps_close');
assert(app.dpsBoardOpen === false, 'E2E DPS Board modal switches tab and closes cleanly');

// 3. Open Shop, claim daily free gift, return home
app._handleButton('btn_shop');
app._render();
app._handleButton('btn_shop_daily_free');
app._render();
assert(app.screen === 'SHOP' && NS.Storage.get().totalCoins >= 100, 'E2E Shop opens and claims daily free gift');
app._handleButton('btn_back_home');

// 4. Open Daily & Level Select
app._handleButton('btn_daily');
app._render();
assert(app.screen === 'DAILY', 'E2E Daily Menu screen renders cleanly');
app._handleButton('btn_level_select');
app._render();
assert(app.screen === 'LEVEL_SELECT', 'E2E 8-chapter Level Select renders cleanly');

// 5. Level 1 vs Level 2 terrain difference
app.startLevel(1, 'campaign');
app._update(0.05);
app._render();
var lv1Bg = app.engine.terrain.bgKey;
var lv1Name = app.engine.terrain.name;

app.startLevel(2, 'campaign');
app._update(0.05);
app._render();
var lv2Bg = app.engine.terrain.bgKey;
var lv2Name = app.engine.terrain.name;

app.startLevel(3, 'campaign');
app._update(0.05);
app._render();
var lv3Bg = app.engine.terrain.bgKey;
assert(lv1Name !== lv2Name && lv1Bg !== lv3Bg, 'E2E Level 1 (' + lv1Bg + '/' + lv1Name + ') vs Level 2 (' + lv2Name + ') & Level 3 (' + lv3Bg + ') render distinct scenes');

// 6. Endless mode non-black-screen + Roguelike anti-shake
app.startLevel(999, 'endless');
app._update(0.05);
app._render();
assert(app.engine.mode === 'endless' && app.engine.terrain.bgKey === 'bg_endless_rooftop', 'E2E Endless mode starts & renders without black screen');

app.engine.triggerShake(0.5, 10);
app.engine.triggerRoguelike();
app._render();
assert(app.engine.phase === 'ROGUELIKE' && app.engine.shakeTimer === 0, 'E2E Roguelike triggers with shakeTimer === 0 and renders cleanly');

assert(runtimeErrors.length === 0, 'E2E inline runtime produced 0 console.error exceptions (' + runtimeErrors.join('; ') + ')');

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
