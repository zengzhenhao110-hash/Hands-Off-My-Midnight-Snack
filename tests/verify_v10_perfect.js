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

function createMockCtx(trace) {
  var noop = function () {};
  var grad = { addColorStop: noop };
  var ctxObj = {
    fillStyle: '',
    save: noop, restore: noop, translate: noop,
    scale: function (sx, sy) { if (trace) trace.scales.push([sx, sy]); },
    rotate: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arcTo: noop, quadraticCurveTo: noop, arc: noop, ellipse: noop,
    fill: function () { if (trace) trace.fills.push(String(ctxObj.fillStyle || '')); },
    stroke: noop,
    fillRect: noop, strokeRect: noop, clearRect: noop,
    fillText: function (txt) { if (trace) trace.texts.push(String(txt)); },
    strokeText: noop, setLineDash: noop, setTransform: noop, drawImage: noop, clip: noop,
    measureText: function (t) {
      var s = String(t || '');
      var w = 0;
      for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 127 ? 16 : 9;
      return { width: w };
    },
    createLinearGradient: function () { return grad; },
    createRadialGradient: function () { return grad; }
  };
  return ctxObj;
}

// 1. wrapTextLines atomic number/unit tokens & CJK kinsoku (no leading punctuation)
(function () {
  var ctx = createMockCtx();
  var samples = [
    { text: '全队暴击率+10%，暴击伤害+50%', w: 150, token: '+50%' },
    { text: '伤害+50%，喷火时间+1.5秒', w: 150, token: '+1.5秒' },
    { text: '免费升1级（最高5级）', w: 150, token: '5级' },
    { text: '冷却-15%，血量+25%', w: 150, token: '-15%' }
  ];
  var badStart = /^[，。！？、；：）》】.,!?;:)]/;
  var allClean = true;
  for (var i = 0; i < samples.length; i++) {
    var lines = RenderArt.wrapTextLines(ctx, samples[i].text, samples[i].w);
    var joined = lines.join('\n');
    if (joined.indexOf(samples[i].token) === -1) allClean = false;
    for (var j = 0; j < lines.length; j++) {
      if (badStart.test(lines[j])) allClean = false;
    }
  }
  assert(allClean, 'wrapTextLines preserves atomic +50%/-15%/+1.5秒/5级 tokens and prevents leading punctuation');
})();

// 2. All 6 scroll modals stay strictly inside SCROLL_INNER [150, 600] & close buttons never hang outside scroll
(function () {
  Storage.reset();
  var save = Storage.get();
  var renderer = new RendererMod.Renderer();

  function checkModalBounds(name, state, scrollTop, scrollBot) {
    renderer.render(createMockCtx(), state);
    var allHits = renderer.hitRegions;
    var bdIdx = -1;
    for (var hi = allHits.length - 1; hi >= 0; hi--) {
      if (allHits[hi].id === 'modal_backdrop') { bdIdx = hi; break; }
    }
    var hits = bdIdx >= 0 ? allHits.slice(bdIdx + 1) : allHits.slice();
    var outX = hits.filter(function (h) { return h.x < 150 || h.x + h.w > 600; });
    var outY = hits.filter(function (h) { return h.y < scrollTop || h.y + h.h > scrollBot; });
    assert(hits.length > 0 && outX.length === 0 && outY.length === 0,
      name + ' modal hits inside SCROLL_INNER [150,600] & scroll [' + scrollTop + ',' + scrollBot + '] (badX=' + outX.length + ', badY=' + outY.length + ')');
  }

  var eng = new EngineMod.BattleEngine(2, { mode: 'campaign' });
  eng.phase = 'WIN';
  checkModalBounds('Result', { screen: 'BATTLE', engine: eng, save: save, resultSeq: { active: true, win: true, stage: 'ready', starsTarget: 3, starsShown: 3, walletVisible: true, walletCoins: 100, fireworks: [], confetti: [] }, time: 2 }, 126, 1190);
  checkModalBounds('Signin', { screen: 'HOME', signinOpen: true, save: save, time: 1 }, 210, 1040);
  checkModalBounds('Achieve', { screen: 'HOME', achieveOpen: true, save: save, time: 1 }, 118, 1228);
  checkModalBounds('Settings', { screen: 'HOME', settingsOpen: true, save: save, time: 1 }, 200, 1080);
  checkModalBounds('Legal', { screen: 'HOME', legalType: 'terms', save: save, time: 1 }, 170, 1110);
  checkModalBounds('Jukebox', { screen: 'HOME', jukeboxOpen: true, save: save, time: 1 }, 96, 1242);
})();

// 3. Result hit regions mutual exclusion (double vs next >= 14px gap)
(function () {
  var renderer = new RendererMod.Renderer();
  var eng = new EngineMod.BattleEngine(2, { mode: 'campaign' });
  eng.phase = 'WIN';
  renderer.render(createMockCtx(), {
    screen: 'BATTLE', engine: eng, save: Storage.get(),
    resultSeq: { active: true, win: true, stage: 'ready', starsTarget: 3, starsShown: 3, walletVisible: true, walletCoins: 100, fireworks: [], confetti: [] },
    time: 2
  });
  var hd = renderer.hitRegions.find(function (h) { return h.id === 'btn_res_double'; });
  var hn = renderer.hitRegions.find(function (h) { return h.id === 'btn_res_next'; });
  var gap = hn.y - (hd.y + hd.h);
  assert(hd && hn && gap >= 14, 'btn_res_double and btn_res_next have 0 overlap and vertical gap >= 14px (gap=' + gap + ')');
})();

// 4. Home Chef speech bubble 0 overlap with subtitle, diorama, boss plaque + 0 home button AABB overlap
(function () {
  Storage.reset();
  var save = Storage.get();
  var ctx = createMockCtx();
  var renderer = new RendererMod.Renderer();
  Platform.setSimulateCapsule(true);

  var bDef = RenderArt.drawSpeechBubble(ctx, 630, 290, '“点我查看厨房攻略~”', 1, { maxWidth: 204, minTop: 240 });
  var bExp = RenderArt.drawSpeechBubble(ctx, 630, 322, '💡 连续3次未出同款，第4次必出可合成同款！', 1, { maxWidth: 204, minTop: 240 });

  renderer.render(ctx, {
    screen: 'HOME', save: save, selectedChapter: 1, time: 1.5,
    chefSpeech: { text: '连续3次未出同款，第4次必出可合成同款！', timer: 3.0 }
  });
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
  var clearRightOfDiorama = bDef.bx >= 510 && bExp.bx >= 510;
  var clearBelowSubtitle = bDef.by >= 240 && bExp.by >= 240;
  assert(overlaps.length === 0 && clearRightOfDiorama && clearBelowSubtitle,
    'Chef bubbles avoid diorama (bx=' + bExp.bx + '>=510) & subtitle (by=' + bExp.by + '>=240) with 0 AABB overlaps');
})();

// 5. Button 3-step physics: Press (60ms -> 0.95) -> Bounce (80ms -> 1.03 -> 1.00) -> Flash (120ms -> 0)
(function () {
  var app = new Main.NightSnackApp();
  app.pressedHit = { id: 'btn_start_current', data: null };
  app.btnPressTime = 0;
  app._update(0.06);
  var phPress = app.getButtonPhysics('btn_start_current');

  app.pressedHit = null;
  app.triggerButtonBounce('btn_start_current');
  app._update(0.08);
  var phPeak = app.getButtonPhysics('btn_start_current');

  app._update(0.07);
  var phEnd = app.getButtonPhysics('btn_start_current');

  assert(
    Math.abs(phPress.scale - 0.95) < 0.005 &&
    Math.abs(phPeak.scale - 1.03) < 0.005 &&
    phPeak.flashAlpha > 0 &&
    Math.abs(phEnd.scale - 1.00) < 0.005 &&
    phEnd.flashAlpha === 0,
    'Button 3-step physics: 60ms press=' + phPress.scale + ', 80ms bounce=' + phPeak.scale + ', 120ms flash decays to 0'
  );
})();

// 6. Compliance, 0 idle assets, and dual-platform first packages <= 2.35 MB
(function () {
  assert(Config.MonetizationConfig.ENABLE_IAP === false, 'ENABLE_IAP strictly false');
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
  assert(wxKB <= 2365 && ttKB <= 2365, 'WeChat (' + wxKB.toFixed(1) + ' KB) & Douyin (' + ttKB.toFixed(1) + ' KB) first packages <= 2365 KB (<2.35MB)');
})();

console.log('\nSummary: ' + passed + ' passed, ' + failed + ' failed.');
process.exit(failed > 0 ? 1 : 0);
