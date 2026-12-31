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
  var _simulatedDevice = null;
  var _lastViewportMetrics = null;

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

  function getDeviceTier() {
    var sys = _simulatedDevice;
    if (!sys) {
      var api = getMiniGameApi();
      if (api && typeof api.getSystemInfoSync === 'function') {
        try { sys = api.getSystemInfoSync(); } catch (e) { sys = null; }
      }
    }
    if (sys) {
      if (typeof sys.benchmarkLevel === 'number' && sys.benchmarkLevel > 0) {
        if (sys.benchmarkLevel < 15) return 'low';
        if (sys.benchmarkLevel < 30) return 'medium';
        return 'high';
      }
      if (typeof sys.memorySize === 'number' && sys.memorySize > 0) {
        if (sys.memorySize <= 2048) return 'low';
        if (sys.memorySize <= 4096) return 'medium';
      }
      if (sys.platform === 'devtools') return 'high';
      return 'medium';
    }
    if (typeof navigator !== 'undefined' && navigator) {
      if (typeof navigator.deviceMemory === 'number') {
        if (navigator.deviceMemory <= 2) return 'low';
        if (navigator.deviceMemory <= 4) return 'medium';
      }
      if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) {
        return 'low';
      }
    }
    return 'high';
  }

  function getRecommendedDprCap() {
    return getDeviceTier() === 'low' ? 1.5 : 2.0;
  }

  function getDefaultViewportMetrics() {
    var w = Config && Config.CANVAS ? Config.CANVAS.WIDTH : 750;
    var h = Config && Config.CANVAS ? Config.CANVAS.HEIGHT : 1334;
    return {
      logicalW: w, logicalH: h, cssW: w, cssH: h, dpr: 1, scale: 1, offsetX: 0, offsetY: 0,
      viewLeft: 0, viewTop: 0, viewRight: w, viewBottom: h, viewW: w, viewH: h,
      aspectRatio: w / h, deviceClass: 'standard'
    };
  }

  function getViewportMetrics() {
    return _lastViewportMetrics || getDefaultViewportMetrics();
  }

  function createMainCanvas(canvasEl) {
    var api = getMiniGameApi();
    var canvas = canvasEl;
    var logicalW = Config.CANVAS.WIDTH;
    var logicalH = Config.CANVAS.HEIGHT;
    var dprCap = getRecommendedDprCap();
    var dpr = 1;
    var cssW = logicalW;
    var cssH = logicalH;
    var cachedRect = { left: 0, top: 0, width: logicalW, height: logicalH };
    var scale = 1;
    var offsetX = 0;
    var offsetY = 0;
    var lastRectSyncTs = 0;
    var rectDirty = false;

    if (!api && typeof document !== 'undefined') {
      canvas = canvas || document.getElementById('gameCanvas');
    } else if (api && !canvas && typeof api.createCanvas === 'function') {
      canvas = api.createCanvas();
    }

    function readSysOrRect() {
      var hasDomCanvas = !api && canvas && typeof canvas.getBoundingClientRect === 'function' && (typeof document !== 'undefined' || canvas.nodeType === 1);
      var domRect = null;
      if (hasDomCanvas) {
        var rawR = canvas.getBoundingClientRect();
        if (rawR && rawR.width > 10 && rawR.height > 10) domRect = rawR;
      }
      var sys = _simulatedDevice;
      if (!sys && api && typeof api.getSystemInfoSync === 'function') {
        try { sys = api.getSystemInfoSync(); } catch (e) { sys = null; }
      }
      if (sys && sys.windowWidth > 0 && sys.windowHeight > 0) {
        return {
          left: domRect ? (domRect.left || 0) : 0,
          top: domRect ? (domRect.top || 0) : 0,
          rectWidth: domRect ? domRect.width : sys.windowWidth,
          rectHeight: domRect ? domRect.height : sys.windowHeight,
          width: sys.windowWidth,
          height: sys.windowHeight,
          rawDpr: sys.pixelRatio || 2
        };
      }
      if (canvas && typeof canvas.getBoundingClientRect === 'function') {
        var r = domRect || canvas.getBoundingClientRect();
        if (r && r.width > 10 && r.height > 10) {
          return {
            left: r.left || 0,
            top: r.top || 0,
            rectWidth: r.width,
            rectHeight: r.height,
            width: r.width,
            height: r.height,
            rawDpr: root.devicePixelRatio || 1
          };
        }
      }
      return { left: 0, top: 0, rectWidth: 375, rectHeight: 667, width: 375, height: 667, rawDpr: root.devicePixelRatio || 1 };
    }

    function updateMetrics() {
      var info = readSysOrRect();
      var nextDpr = Math.max(1, Math.min(info.rawDpr || 1, dprCap));
      var nextCssW = info.width;
      var nextCssH = info.height;
      cachedRect.left = info.left;
      cachedRect.top = info.top;
      cachedRect.width = info.rectWidth || nextCssW;
      cachedRect.height = info.rectHeight || nextCssH;
      lastRectSyncTs = Date.now();
      rectDirty = false;

      var targetW = Math.max(1, Math.round(nextCssW * nextDpr));
      var targetH = Math.max(1, Math.round(nextCssH * nextDpr));
      dpr = nextDpr;
      cssW = nextCssW;
      cssH = nextCssH;
      if (canvas && (canvas.width !== targetW || canvas.height !== targetH)) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      var physW = canvas ? canvas.width : targetW;
      var physH = canvas ? canvas.height : targetH;
      scale = Math.max(0.01, Math.min(physW / logicalW, physH / logicalH));
      offsetX = (physW - logicalW * scale) * 0.5;
      offsetY = (physH - logicalH * scale) * 0.5;

      var viewLeft = -offsetX / scale;
      var viewTop = -offsetY / scale;
      var viewRight = (physW - offsetX) / scale;
      var viewBottom = (physH - offsetY) / scale;
      var aspect = cssW / Math.max(1, cssH);
      _lastViewportMetrics = {
        logicalW: logicalW,
        logicalH: logicalH,
        cssW: cssW,
        cssH: cssH,
        dpr: dpr,
        scale: scale,
        offsetX: offsetX,
        offsetY: offsetY,
        viewLeft: viewLeft,
        viewTop: viewTop,
        viewRight: viewRight,
        viewBottom: viewBottom,
        viewW: viewRight - viewLeft,
        viewH: viewBottom - viewTop,
        aspectRatio: aspect,
        deviceClass: aspect < 0.52 ? 'tall' : (aspect > 0.64 ? 'wide' : 'standard')
      };
    }

    updateMetrics();

    if (api && typeof api.onWindowResize === 'function') {
      try { api.onWindowResize(function () { updateMetrics(); }); } catch (e) {}
    } else if (!api) {
      if (typeof root.ResizeObserver === 'function' && canvas) {
        try { new root.ResizeObserver(function () { updateMetrics(); }).observe(canvas); } catch (e2) {}
      }
      if (typeof root.addEventListener === 'function') {
        try {
          root.addEventListener('resize', function () { updateMetrics(); });
          root.addEventListener('scroll', function () { rectDirty = true; }, { passive: true });
          root.addEventListener('orientationchange', function () {
            if (typeof setTimeout === 'function') setTimeout(updateMetrics, 80);
            else updateMetrics();
          });
        } catch (e3) {}
      }
      if (root.visualViewport && typeof root.visualViewport.addEventListener === 'function') {
        try { root.visualViewport.addEventListener('resize', function () { updateMetrics(); }); } catch (e4) {}
      }
      if (typeof setTimeout === 'function') {
        setTimeout(updateMetrics, 80);
      }
    }

    function setDprCap(cap) {
      var clamped = Math.max(1.0, Math.min(2.0, Number(cap) || 2.0));
      if (Math.abs(clamped - dprCap) < 0.01) return;
      dprCap = clamped;
      updateMetrics();
    }

    function refreshRectIfNeeded(force) {
      if (api || !canvas || typeof canvas.getBoundingClientRect !== 'function') return;
      if (_simulatedDevice && typeof document === 'undefined' && canvas.nodeType !== 1) return;
      var now = Date.now();
      if (!force && !rectDirty && now - lastRectSyncTs <= 120) return;
      lastRectSyncTs = now;
      rectDirty = false;
      var r = canvas.getBoundingClientRect();
      if (!r || r.width <= 10 || r.height <= 10) return;
      var sizeChanged = Math.abs(r.width - cachedRect.width) > 0.5 || Math.abs(r.height - cachedRect.height) > 0.5;
      cachedRect.left = r.left || 0;
      cachedRect.top = r.top || 0;
      cachedRect.width = r.width;
      cachedRect.height = r.height;
      if (sizeChanged && !_simulatedDevice) {
        updateMetrics();
      }
    }

    function screenToLogical(clientX, clientY) {
      var physW = canvas ? canvas.width : (cssW * dpr);
      var physH = canvas ? canvas.height : (cssH * dpr);
      var effScaleX = physW / Math.max(1, cachedRect.width);
      var effScaleY = physH / Math.max(1, cachedRect.height);
      return {
        x: ((clientX - cachedRect.left) * effScaleX - offsetX) / scale,
        y: ((clientY - cachedRect.top) * effScaleY - offsetY) / scale
      };
    }

    function beginFrame(ctx, overscanColor) {
      if (!ctx || !canvas) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = overscanColor || '#2D160B';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    }

    return {
      canvas: canvas,
      ctx: canvas ? canvas.getContext('2d') : null,
      updateMetrics: updateMetrics,
      refreshRectIfNeeded: refreshRectIfNeeded,
      setDprCap: setDprCap,
      getViewportMetrics: getViewportMetrics,
      screenToLogical: screenToLogical,
      beginFrame: beginFrame
    };
  }

  function getTouchCoord(t) {
    return {
      x: t.clientX !== undefined ? t.clientX : (t.pageX || 0),
      y: t.clientY !== undefined ? t.clientY : (t.pageY || 0)
    };
  }

  function findTouchById(list, id) {
    if (!list || !list.length) return null;
    if (id === null || id === undefined) return list[0];
    for (var i = 0; i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  }

  function bindPointerEvents(canvasHelper, handlers) {
    var api = getMiniGameApi();
    var canvas = canvasHelper.canvas;
    var activeTouchId = null;

    if (api) {
      api.onTouchStart(function (e) {
        if (canvasHelper.refreshRectIfNeeded) canvasHelper.refreshRectIfNeeded();
        var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
        if (!t) return;
        if (activeTouchId !== null) return;
        activeTouchId = t.identifier !== undefined ? t.identifier : 0;
        var tc = getTouchCoord(t);
        if (handlers.onDown) { var p = canvasHelper.screenToLogical(tc.x, tc.y); handlers.onDown(p.x, p.y); }
      });
      api.onTouchMove(function (e) {
        var t = findTouchById(e.touches, activeTouchId) || findTouchById(e.changedTouches, activeTouchId);
        if (!t) return;
        var tc = getTouchCoord(t);
        if (handlers.onMove) { var p = canvasHelper.screenToLogical(tc.x, tc.y); handlers.onMove(p.x, p.y); }
      });
      api.onTouchEnd(function (e) {
        var t = findTouchById(e.changedTouches, activeTouchId);
        if (!t) return;
        activeTouchId = null;
        var tc = getTouchCoord(t);
        if (handlers.onUp) { var p = canvasHelper.screenToLogical(tc.x, tc.y); handlers.onUp(p.x, p.y); }
      });
      if (api.onTouchCancel) {
        api.onTouchCancel(function () {
          activeTouchId = null;
          if (handlers.onCancel) handlers.onCancel();
        });
      }
      return;
    }

    if (!canvas || typeof canvas.addEventListener !== 'function') return;
    var mouseDown = false;

    canvas.addEventListener('touchstart', function (e) {
      e.preventDefault();
      _lastTouchTs = Date.now();
      if (canvasHelper.refreshRectIfNeeded) canvasHelper.refreshRectIfNeeded();
      var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
      if (!t || activeTouchId !== null) return;
      activeTouchId = t.identifier !== undefined ? t.identifier : 0;
      var tc = getTouchCoord(t);
      if (handlers.onDown) { var p = canvasHelper.screenToLogical(tc.x, tc.y); handlers.onDown(p.x, p.y); }
    }, { passive: false });
    canvas.addEventListener('touchmove', function (e) {
      e.preventDefault();
      _lastTouchTs = Date.now();
      var t = findTouchById(e.touches, activeTouchId) || findTouchById(e.changedTouches, activeTouchId);
      if (!t) return;
      var tc = getTouchCoord(t);
      if (handlers.onMove) { var p = canvasHelper.screenToLogical(tc.x, tc.y); handlers.onMove(p.x, p.y); }
    }, { passive: false });
    canvas.addEventListener('touchend', function (e) {
      e.preventDefault();
      _lastTouchTs = Date.now();
      var t = findTouchById(e.changedTouches, activeTouchId);
      if (!t) return;
      activeTouchId = null;
      var tc = getTouchCoord(t);
      if (handlers.onUp) { var p = canvasHelper.screenToLogical(tc.x, tc.y); handlers.onUp(p.x, p.y); }
    }, { passive: false });
    canvas.addEventListener('touchcancel', function () {
      _lastTouchTs = Date.now();
      activeTouchId = null;
      if (handlers.onCancel) handlers.onCancel();
    });

    canvas.addEventListener('mousedown', function (e) {
      if (Date.now() - _lastTouchTs < 500) return;
      if (canvasHelper.refreshRectIfNeeded) canvasHelper.refreshRectIfNeeded();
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
      try { api.vibrateShort({ type: type === 'heavy' ? 'heavy' : (type === 'medium' ? 'medium' : 'light') }); } catch (err) {}
    } else if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(type === 'heavy' ? 35 : (type === 'medium' ? 24 : 15)); } catch (err2) {}
    }
  }

  function vibrateShort(type) {
    vibrate(type || 'light');
  }

  function setSimulateCapsule(flag) {
    _simulateCapsule = Boolean(flag);
  }

  function isSimulatingCapsule() {
    return _simulateCapsule;
  }

  function setSimulatedDevice(profile) {
    _simulatedDevice = profile || null;
    if (!profile) _lastViewportMetrics = null;
  }

  function getSimulatedDevice() {
    return _simulatedDevice;
  }

  function computeDeviceSafeInsets(sys, menu, isSim) {
    var logicalW = Config.CANVAS.WIDTH;
    var logicalH = Config.CANVAS.HEIGHT;
    var winW = (sys && sys.windowWidth > 0) ? sys.windowWidth : 375;
    var winH = (sys && sys.windowHeight > 0) ? sys.windowHeight : 667;
    var scale = Math.max(0.01, Math.min(winW / logicalW, winH / logicalH));
    var offsetX = (winW - logicalW * scale) * 0.5;
    var offsetY = (winH - logicalH * scale) * 0.5;

    var screenLeftX = -offsetX / scale;
    var screenTopY = -offsetY / scale;
    var screenRightX = (winW - offsetX) / scale;
    var screenBottomY = (winH - offsetY) / scale;

    var safeTopCss = (sys && sys.safeArea && typeof sys.safeArea.top === 'number')
      ? sys.safeArea.top
      : ((sys && typeof sys.statusBarHeight === 'number') ? sys.statusBarHeight : 0);
    var safeBottomCss = (sys && sys.safeArea && typeof sys.safeArea.bottom === 'number' && winH > sys.safeArea.bottom)
      ? (winH - sys.safeArea.bottom)
      : 0;

    var top = Math.min(90, Math.max(0, Math.round((safeTopCss - offsetY) / scale)));
    var bottom = Math.min(64, Math.max(0, Math.round((safeBottomCss - offsetY) / scale)));
    var safeTopY = Math.round(screenTopY + safeTopCss / scale);
    var safeBottomY = Math.round(screenBottomY - safeBottomCss / scale);

    if (menu && menu.width > 0) {
      var capLeft = Math.min(logicalW, Math.max(400, Math.round((menu.left - offsetX) / scale)));
      var capBottom = Math.max(0, Math.round((menu.bottom - offsetY) / scale));
      var capTop = Math.max(top, Math.round((menu.top - offsetY) / scale));
      var capTopY = Math.round(screenTopY + menu.top / scale);
      var capLeftX = Math.min(logicalW, Math.max(400, Math.round(screenLeftX + menu.left / scale)));
      var capBottomY = Math.round(screenTopY + menu.bottom / scale) + 10;
      return {
        top: top,
        bottom: bottom,
        capsuleLeft: capLeft,
        capsuleBottom: capBottom,
        capsuleTop: capTop,
        capsuleTopY: capTopY,
        capsuleWidth: Math.round(menu.width / scale),
        capsuleHeight: Math.round(menu.height / scale),
        screenLeftX: screenLeftX,
        screenTopY: screenTopY,
        screenRightX: screenRightX,
        screenBottomY: screenBottomY,
        safeTopY: safeTopY,
        safeBottomY: safeBottomY,
        capsuleLeftX: capLeftX,
        capsuleBottomY: capBottomY,
        hasCapsule: true,
        simulated: Boolean(isSim)
      };
    }

    var fallbackCapBottomY = Math.round(safeTopY + 68);
    return {
      top: Math.max(top, 20),
      bottom: bottom,
      capsuleLeft: 540,
      capsuleBottom: Math.max(112, top + 68),
      capsuleTopY: Math.round(safeTopY + 8),
      capsuleWidth: 174,
      capsuleHeight: 60,
      screenLeftX: screenLeftX,
      screenTopY: screenTopY,
      screenRightX: screenRightX,
      screenBottomY: screenBottomY,
      safeTopY: safeTopY,
      safeBottomY: safeBottomY,
      capsuleLeftX: 540,
      capsuleBottomY: fallbackCapBottomY,
      hasCapsule: Boolean(isSim),
      simulated: Boolean(isSim)
    };
  }

  function getSafeInsets() {
    if (_simulatedDevice) {
      return computeDeviceSafeInsets(_simulatedDevice, _simulatedDevice.menuRect || null, true);
    }
    var vp = getViewportMetrics();
    var api = getMiniGameApi();
    if (api) {
      try {
        var sys = api.getSystemInfoSync ? api.getSystemInfoSync() : { windowWidth: 375, windowHeight: 667 };
        var menu = typeof api.getMenuButtonBoundingClientRect === 'function' ? api.getMenuButtonBoundingClientRect() : null;
        return computeDeviceSafeInsets(sys, menu, false);
      } catch (e) {}
      return {
        top: 44,
        bottom: 0,
        capsuleLeft: 540,
        capsuleBottom: 112,
        capsuleTopY: 44,
        capsuleWidth: 174,
        capsuleHeight: 60,
        screenLeftX: vp.viewLeft,
        screenTopY: vp.viewTop,
        screenRightX: vp.viewRight,
        screenBottomY: vp.viewBottom,
        safeTopY: Math.round(Math.max(vp.viewTop, 44)),
        safeBottomY: Math.round(vp.viewBottom),
        capsuleLeftX: 540,
        capsuleBottomY: 112,
        hasCapsule: true,
        simulated: false
      };
    }
    if (_simulateCapsule) {
      return {
        top: 44,
        bottom: 0,
        capsuleLeft: 550,
        capsuleBottom: 112,
        capsuleTopY: 44,
        capsuleWidth: 174,
        capsuleHeight: 60,
        screenLeftX: vp.viewLeft,
        screenTopY: vp.viewTop,
        screenRightX: vp.viewRight,
        screenBottomY: vp.viewBottom,
        safeTopY: 44,
        safeBottomY: Math.round(vp.viewBottom),
        capsuleLeftX: 550,
        capsuleBottomY: 112,
        hasCapsule: true,
        simulated: true
      };
    }
    return {
      top: 0,
      bottom: 0,
      capsuleLeft: 750,
      capsuleBottom: 0,
      capsuleTopY: Math.round(vp.viewTop),
      capsuleWidth: 0,
      capsuleHeight: 0,
      screenLeftX: vp.viewLeft,
      screenTopY: vp.viewTop,
      screenRightX: vp.viewRight,
      screenBottomY: vp.viewBottom,
      safeTopY: Math.round(vp.viewTop),
      safeBottomY: Math.round(vp.viewBottom),
      capsuleLeftX: 750,
      capsuleBottomY: 0,
      hasCapsule: false,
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
        name: (save.playerName && save.playerName.trim()) ? save.playerName.trim() : '我(夜宵守护者)',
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

  function openTextInput(opts, onConfirm, onCancel) {
    opts = opts || {};
    var defVal = String(opts.defaultValue || '');
    var maxLen = opts.maxLength || 12;
    var api = getMiniGameApi();
    if (api && typeof api.showKeyboard === 'function') {
      try {
        var done = false;
        var finish = function (val, ok) {
          if (done) return;
          done = true;
          try { if (api.offKeyboardConfirm) api.offKeyboardConfirm(onKbConfirm); } catch (e0) {}
          try { if (api.offKeyboardComplete) api.offKeyboardComplete(onKbComplete); } catch (e1) {}
          try { if (api.hideKeyboard) api.hideKeyboard(); } catch (e2) {}
          if (ok && onConfirm) onConfirm(val);
          else if (!ok && onCancel) onCancel();
        };
        var onKbConfirm = function (res) { finish((res && res.value) || '', true); };
        var onKbComplete = function (res) { finish((res && res.value) || '', Boolean(res && res.value)); };
        if (api.onKeyboardConfirm) api.onKeyboardConfirm(onKbConfirm);
        if (api.onKeyboardComplete) api.onKeyboardComplete(onKbComplete);
        api.showKeyboard({
          defaultValue: defVal,
          maxLength: maxLen,
          multiple: false,
          confirmHold: false,
          confirmType: 'done'
        });
        return;
      } catch (e3) {}
    }

    if (typeof document !== 'undefined' && document.body && typeof document.createElement === 'function') {
      var old = document.getElementById('ns-name-input-overlay');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var overlay = document.createElement('div');
      overlay.id = 'ns-name-input-overlay';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(16,8,4,0.72);display:flex;align-items:center;justify-content:center;';
      var box = document.createElement('div');
      box.style.cssText = 'width:300px;background:#FFFBEB;border:4px solid #78350F;border-radius:20px;padding:18px;box-shadow:0 12px 32px rgba(0,0,0,0.45);font-family:sans-serif;text-align:center;';
      var title = document.createElement('div');
      title.textContent = opts.title || '输入厨神大名（最多8汉字）';
      title.style.cssText = 'font-size:16px;font-weight:bold;color:#78350F;margin-bottom:12px;';
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.maxLength = maxLen;
      inp.value = defVal;
      inp.placeholder = opts.placeholder || '例如：深夜干饭王';
      inp.style.cssText = 'width:100%;box-sizing:border-box;padding:10px 12px;font-size:16px;font-weight:bold;color:#4A2C1D;background:#FFF8EB;border:2px solid #D97706;border-radius:10px;outline:none;margin-bottom:14px;';
      var btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:10px;justify-content:center;';
      var btnCancel = document.createElement('button');
      btnCancel.textContent = '取消';
      btnCancel.style.cssText = 'flex:1;padding:9px;border-radius:10px;border:2px solid #94A3B8;background:#E2E8F0;color:#475569;font-weight:bold;font-size:14px;cursor:pointer;';
      var btnOk = document.createElement('button');
      btnOk.textContent = '确定';
      btnOk.style.cssText = 'flex:1;padding:9px;border-radius:10px;border:2px solid #15803D;background:#22C55E;color:#FFF;font-weight:bold;font-size:14px;cursor:pointer;';
      var cleanup = function () {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      };
      btnCancel.onclick = function () { cleanup(); if (onCancel) onCancel(); };
      btnOk.onclick = function () { var val = inp.value; cleanup(); if (onConfirm) onConfirm(val); };
      inp.onkeydown = function (ev) {
        if (ev.key === 'Enter') btnOk.onclick();
        else if (ev.key === 'Escape') btnCancel.onclick();
      };
      btnRow.appendChild(btnCancel);
      btnRow.appendChild(btnOk);
      box.appendChild(title);
      box.appendChild(inp);
      box.appendChild(btnRow);
      overlay.appendChild(box);
      document.body.appendChild(overlay);
      setTimeout(function () { try { inp.focus(); inp.select(); } catch (e4) {} }, 20);
      return;
    }

    if (typeof root.prompt === 'function') {
      var res = root.prompt(opts.title || '输入厨神大名', defVal);
      if (res !== null && onConfirm) onConfirm(res);
      else if (onCancel) onCancel();
      return;
    }
    if (onCancel) onCancel();
  }

  function getTrackLogs() {
    return _logs.slice();
  }

  return {
    env: env,
    getMiniGameApi: getMiniGameApi,
    getDeviceTier: getDeviceTier,
    getRecommendedDprCap: getRecommendedDprCap,
    getViewportMetrics: getViewportMetrics,
    createMainCanvas: createMainCanvas,
    bindPointerEvents: bindPointerEvents,
    vibrate: vibrate,
    vibrateShort: vibrateShort,
    setSimulateCapsule: setSimulateCapsule,
    isSimulatingCapsule: isSimulatingCapsule,
    setSimulatedDevice: setSimulatedDevice,
    getSimulatedDevice: getSimulatedDevice,
    getSafeInsets: getSafeInsets,
    shareReport: shareReport,
    downloadCanvasPng: downloadCanvasPng,
    shareVideoClip: shareVideoClip,
    setFriendRankScore: setFriendRankScore,
    getFriendRankList: getFriendRankList,
    recorderStart: recorderStart,
    recorderStop: recorderStop,
    openTextInput: openTextInput,
    track: track,
    getTrackLogs: getTrackLogs
  };
});
