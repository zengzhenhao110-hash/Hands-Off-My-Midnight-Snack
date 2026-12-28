(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.Platform = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS, root) {
  'use strict';

  var Config = NS.Config;
  var _logs = [];
  var _lastTouchTs = 0;
  var _simulateCapsule = false;

  function detectEnv() {
    if (Config && Config.MonetizationConfig && Config.MonetizationConfig.PLATFORM !== 'AUTO') {
      return Config.MonetizationConfig.PLATFORM;
    }
    if (typeof root.tt !== 'undefined' && root.tt && typeof root.tt.createCanvas === 'function') return 'DOUYIN';
    if (typeof root.wx !== 'undefined' && root.wx && typeof root.wx.createCanvas === 'function') return 'WECHAT';
    if (typeof document !== 'undefined') return 'WEB_DEBUG';
    return 'NODE_HEADLESS';
  }

  var env = detectEnv();

  function getMiniGameApi() {
    if (env === 'DOUYIN') return root.tt;
    if (env === 'WECHAT') return root.wx;
    return null;
  }

  function createMainCanvas(canvasEl) {
    var api = getMiniGameApi();
    var canvas = canvasEl;
    var logicalW = Config.CANVAS.WIDTH;
    var logicalH = Config.CANVAS.HEIGHT;
    var dpr = 1;
    var cssW = logicalW;
    var cssH = logicalH;

    if (api) {
      var sys = api.getSystemInfoSync ? api.getSystemInfoSync() : { windowWidth: 375, windowHeight: 667, pixelRatio: 2 };
      dpr = Math.min(sys.pixelRatio || 2, 2);
      cssW = sys.windowWidth || 375;
      cssH = sys.windowHeight || 667;
      canvas = canvas || api.createCanvas();
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    } else if (typeof document !== 'undefined') {
      canvas = canvas || document.getElementById('gameCanvas');
      dpr = Math.min(root.devicePixelRatio || 1, 2);
      var rect = canvas && canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
      cssW = rect.width > 10 ? rect.width : 375;
      cssH = rect.height > 10 ? rect.height : 667;
      if (canvas) {
        canvas.width = Math.max(1, Math.round(cssW * dpr));
        canvas.height = Math.max(1, Math.round(cssH * dpr));
      }
    }

    var scale = Math.max(0.01, Math.min((cssW * dpr) / logicalW, (cssH * dpr) / logicalH));
    var offsetX = (cssW * dpr - logicalW * scale) * 0.5;
    var offsetY = (cssH * dpr - logicalH * scale) * 0.5;

    function updateMetrics() {
      if (api) {
        var sysInfo = api.getSystemInfoSync ? api.getSystemInfoSync() : null;
        if (sysInfo && sysInfo.windowWidth > 0 && sysInfo.windowHeight > 0) {
          dpr = Math.min(sysInfo.pixelRatio || 2, 2);
          cssW = sysInfo.windowWidth;
          cssH = sysInfo.windowHeight;
          canvas.width = Math.max(1, Math.round(cssW * dpr));
          canvas.height = Math.max(1, Math.round(cssH * dpr));
        }
      } else if (typeof document !== 'undefined' && canvas && canvas.getBoundingClientRect) {
        var r = canvas.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) {
          dpr = Math.min(root.devicePixelRatio || 1, 2);
          if (Math.abs(r.width - cssW) > 0.5 || Math.abs(r.height - cssH) > 0.5) {
            cssW = r.width;
            cssH = r.height;
            canvas.width = Math.max(1, Math.round(cssW * dpr));
            canvas.height = Math.max(1, Math.round(cssH * dpr));
          }
        }
      }
      scale = Math.max(0.01, Math.min((cssW * dpr) / logicalW, (cssH * dpr) / logicalH));
      offsetX = (cssW * dpr - logicalW * scale) * 0.5;
      offsetY = (cssH * dpr - logicalH * scale) * 0.5;
    }

    if (!api && typeof root.ResizeObserver === 'function' && canvas) {
      try {
        new root.ResizeObserver(function () { updateMetrics(); }).observe(canvas);
      } catch (e) {}
    }
    if (!api && typeof setTimeout === 'function') {
      setTimeout(updateMetrics, 80);
    }

    function screenToLogical(clientX, clientY) {
      var left = 0;
      var top = 0;
      if (!api && canvas && canvas.getBoundingClientRect) {
        var rectNow = canvas.getBoundingClientRect();
        left = rectNow.left;
        top = rectNow.top;
      }
      return {
        x: ((clientX - left) * dpr - offsetX) / scale,
        y: ((clientY - top) * dpr - offsetY) / scale
      };
    }

    function beginFrame(ctx) {
      if (!api && canvas && canvas.getBoundingClientRect) {
        var curRect = canvas.getBoundingClientRect();
        if (curRect.width > 10 && curRect.height > 10 &&
          (Math.abs(curRect.width - cssW) > 1 || Math.abs(curRect.height - cssH) > 1)) {
          updateMetrics();
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    }

    return {
      canvas: canvas,
      ctx: canvas ? canvas.getContext('2d') : null,
      updateMetrics: updateMetrics,
      screenToLogical: screenToLogical,
      beginFrame: beginFrame
    };
  }

  function bindPointerEvents(canvasHelper, handlers) {
    var api = getMiniGameApi();
    var canvas = canvasHelper.canvas;

    if (api) {
      api.onTouchStart(function (e) {
        var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
        if (t && handlers.onDown) { var p = canvasHelper.screenToLogical(t.clientX, t.clientY); handlers.onDown(p.x, p.y); }
      });
      api.onTouchMove(function (e) {
        var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
        if (t && handlers.onMove) { var p = canvasHelper.screenToLogical(t.clientX, t.clientY); handlers.onMove(p.x, p.y); }
      });
      api.onTouchEnd(function (e) {
        var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
        if (t && handlers.onUp) { var p = canvasHelper.screenToLogical(t.clientX, t.clientY); handlers.onUp(p.x, p.y); }
      });
      if (api.onTouchCancel) api.onTouchCancel(function () { if (handlers.onCancel) handlers.onCancel(); });
      return;
    }

    if (!canvas || typeof canvas.addEventListener !== 'function') return;
    var mouseDown = false;

    canvas.addEventListener('touchstart', function (e) {
      e.preventDefault();
      _lastTouchTs = Date.now();
      var t = e.touches && e.touches[0];
      if (t && handlers.onDown) { var p = canvasHelper.screenToLogical(t.clientX, t.clientY); handlers.onDown(p.x, p.y); }
    }, { passive: false });
    canvas.addEventListener('touchmove', function (e) {
      e.preventDefault();
      _lastTouchTs = Date.now();
      var t = e.touches && e.touches[0];
      if (t && handlers.onMove) { var p = canvasHelper.screenToLogical(t.clientX, t.clientY); handlers.onMove(p.x, p.y); }
    }, { passive: false });
    canvas.addEventListener('touchend', function (e) {
      e.preventDefault();
      _lastTouchTs = Date.now();
      var t = e.changedTouches && e.changedTouches[0];
      if (t && handlers.onUp) { var p = canvasHelper.screenToLogical(t.clientX, t.clientY); handlers.onUp(p.x, p.y); }
    }, { passive: false });
    canvas.addEventListener('touchcancel', function () {
      _lastTouchTs = Date.now();
      if (handlers.onCancel) handlers.onCancel();
    });

    canvas.addEventListener('mousedown', function (e) {
      if (Date.now() - _lastTouchTs < 500) return;
      mouseDown = true;
      var p = canvasHelper.screenToLogical(e.clientX, e.clientY);
      if (handlers.onDown) handlers.onDown(p.x, p.y);
    });
    root.addEventListener('mousemove', function (e) {
      if (!mouseDown || Date.now() - _lastTouchTs < 500) return;
      var p = canvasHelper.screenToLogical(e.clientX, e.clientY);
      if (handlers.onMove) handlers.onMove(p.x, p.y);
    });
    root.addEventListener('mouseup', function (e) {
      if (!mouseDown || Date.now() - _lastTouchTs < 500) return;
      mouseDown = false;
      var p = canvasHelper.screenToLogical(e.clientX, e.clientY);
      if (handlers.onUp) handlers.onUp(p.x, p.y);
    });
    canvas.addEventListener('mouseleave', function () {
      if (mouseDown) { mouseDown = false; if (handlers.onCancel) handlers.onCancel(); }
    });
  }

  function vibrate(type) {
    if (NS.Storage && !NS.Storage.get().settings.vibration) return;
    var api = getMiniGameApi();
    if (api && api.vibrateShort) {
      try { api.vibrateShort({ type: type === 'heavy' ? 'heavy' : 'light' }); } catch (err) {}
    } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(type === 'heavy' ? 35 : 15); } catch (err2) {}
    }
  }

  function setSimulateCapsule(flag) {
    _simulateCapsule = Boolean(flag);
  }

  function isSimulatingCapsule() {
    return _simulateCapsule;
  }

  function getSafeInsets() {
    var api = getMiniGameApi();
    if (api) {
      if (typeof api.getMenuButtonBoundingClientRect === 'function') {
        try {
          var sys = api.getSystemInfoSync ? api.getSystemInfoSync() : { windowWidth: 375, windowHeight: 667 };
          var menu = api.getMenuButtonBoundingClientRect();
          if (menu && menu.width > 0) {
            var logicalW = Config.CANVAS.WIDTH;
            var logicalH = Config.CANVAS.HEIGHT;
            var scale = Math.min(sys.windowWidth / logicalW, sys.windowHeight / logicalH);
            var offsetX = (sys.windowWidth - logicalW * scale) * 0.5;
            var offsetY = (sys.windowHeight - logicalH * scale) * 0.5;
            var capLeft = Math.round((menu.left - offsetX) / scale);
            var capBottom = Math.round((menu.bottom - offsetY) / scale);
            var capTop = Math.max(0, Math.round((menu.top - offsetY) / scale));
            return {
              top: capTop,
              capsuleLeft: Math.min(logicalW, Math.max(400, capLeft)),
              capsuleBottom: Math.max(0, capBottom),
              capsuleWidth: Math.round(menu.width / scale),
              capsuleHeight: Math.round(menu.height / scale),
              simulated: false
            };
          }
        } catch (e) {}
      }
      return {
        top: 44,
        capsuleLeft: 540,
        capsuleBottom: 112,
        capsuleWidth: 174,
        capsuleHeight: 60,
        simulated: false
      };
    }
    if (_simulateCapsule) {
      return {
        top: 44,
        capsuleLeft: 550,
        capsuleBottom: 112,
        capsuleWidth: 174,
        capsuleHeight: 60,
        simulated: true
      };
    }
    return {
      top: 0,
      capsuleLeft: 750,
      capsuleBottom: 0,
      capsuleWidth: 0,
      capsuleHeight: 0,
      simulated: false
    };
  }

  function shareReport(summary, shareCanvas) {
    var title = '《别动我的夜宵》我在第' + (summary.levelId || 1) + '关守住了夜宵！你敢来守几波？';
    var api = getMiniGameApi();
    if (api && api.shareAppMessage) {
      var opts = { title: title };
      if (shareCanvas && typeof shareCanvas.toTempFilePathSync === 'function') {
        try { opts.imageUrl = shareCanvas.toTempFilePathSync(); } catch (e) {}
      }
      api.shareAppMessage(opts);
      return { ok: true, mode: env, title: title };
    }
    track('share', summary);
    return { ok: true, mode: 'WEB_PREVIEW', title: title };
  }

  function downloadCanvasPng(canvasEl, filename) {
    if (!canvasEl || typeof document === 'undefined' || typeof canvasEl.toDataURL !== 'function') return false;
    try {
      var url = canvasEl.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url;
      a.download = filename || 'night_snack_report.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return true;
    } catch (e) {
      return false;
    }
  }

  function shareVideoClip(summary) {
    var api = getMiniGameApi();
    if (env === 'DOUYIN' && api && api.shareAppMessage) {
      try {
        api.shareAppMessage({
          channel: 'video',
          title: '《别动我的夜宵》高光守夜！'
        });
      } catch (e) {}
    }
    track('share_video', summary);
    return { ok: true, env: env };
  }

  function setFriendRankScore(data) {
    var api = getMiniGameApi();
    if (env === 'WECHAT' && api && api.setUserCloudStorage) {
      try {
        api.setUserCloudStorage({
          KVDataList: [
            { key: 'maxLevel', value: String(data.unlockedLevel || 1) },
            { key: 'endlessWave', value: String(data.endlessBestWave || 0) }
          ]
        });
      } catch (e) {}
    }
  }

  function getFriendRankList(save) {
    var list = [
      { name: '冰箱守夜人', title: '锅气厨神', level: 24, endless: 14, isSelf: false, isNpc: true, tag: '电脑对手示例' },
      { name: '灶台鼠王', title: '夜宵守护者', level: 16, endless: 9, isSelf: false, isNpc: true, tag: '电脑对手示例' },
      { name: '深夜汉堡王', title: '老鼠克星', level: 10, endless: 6, isSelf: false, isNpc: true, tag: '电脑对手示例' },
      { name: '珍珠奶茶仙', title: '', level: 5, endless: 3, isSelf: false, isNpc: true, tag: '电脑对手示例' },
      {
        name: '我(夜宵守护者)',
        title: (save.achievements && save.achievements.equippedTitle) || '新手大厨',
        level: save.unlockedLevel || 1,
        endless: save.endlessBestWave || 0,
        isSelf: true,
        isNpc: false,
        tag: '本地战绩'
      }
    ];
    list.sort(function (a, b) {
      if (b.level !== a.level) return b.level - a.level;
      return b.endless - a.endless;
    });
    return list;
  }

  function recorderStart() {
    var api = getMiniGameApi();
    if (env === 'DOUYIN' && api && api.getGameRecorderManager) {
      try { api.getGameRecorderManager().start({ duration: 30 }); } catch (e) {}
    }
  }

  function recorderStop() {
    var api = getMiniGameApi();
    if (env === 'DOUYIN' && api && api.getGameRecorderManager) {
      try { api.getGameRecorderManager().stop(); } catch (e) {}
    }
  }

  function track(eventName, payload) {
    var item = { event: eventName, ts: Date.now(), env: env, data: payload || {} };
    _logs.push(item);
    if (_logs.length > 200) _logs.shift();
    var api = getMiniGameApi();
    if (api && api.reportAnalytics) {
      try { api.reportAnalytics(eventName, payload || {}); } catch (e) {}
    }
  }

  function getTrackLogs() {
    return _logs.slice();
  }

  return {
    env: env,
    getMiniGameApi: getMiniGameApi,
    createMainCanvas: createMainCanvas,
    bindPointerEvents: bindPointerEvents,
    vibrate: vibrate,
    setSimulateCapsule: setSimulateCapsule,
    isSimulatingCapsule: isSimulatingCapsule,
    getSafeInsets: getSafeInsets,
    shareReport: shareReport,
    downloadCanvasPng: downloadCanvasPng,
    shareVideoClip: shareVideoClip,
    setFriendRankScore: setFriendRankScore,
    getFriendRankList: getFriendRankList,
    recorderStart: recorderStart,
    recorderStop: recorderStop,
    track: track,
    getTrackLogs: getTrackLogs
  };
});
