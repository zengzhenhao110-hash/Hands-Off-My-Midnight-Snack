(function (root, factory) {
  var ns = (root.NightSnack = root.NightSnack || {});
  var exported = factory(ns, root);
  ns.RenderArt = exported;
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (NS) {
  'use strict';

  var Config = NS.Config;
  var OUTLINE = '#2D160B';
  var TEXT_STROKE = '#2D160B';

  var _gradCache = {};
  var _gradCacheCount = 0;
  var _gradCacheCtx = null;
  var _stageCache = { key: '', canvas: null, ctx: null };
  var _stageCacheStats = { builds: 0, hits: 0 };
  var _btnFeedback = { pressTime: 0, flashes: {} };
  var _tintedSpriteCache = {};
  var _tintedSpriteCount = 0;
  var _brothCache = { canvas: null, ctx: null, lastUpdateTime: -1, updateCount: 0 };

  function getTintedSkinSprite(img, cacheKey, tintColor, alpha) {
    if (!img || !tintColor) return img;
    var fullKey = cacheKey + '|' + tintColor;
    if (_tintedSpriteCache[fullKey]) return _tintedSpriteCache[fullKey];
    var off = createStageOffscreen(96, 96);
    if (!off || !off.ctx) return img;
    var octx = off.ctx;
    try {
      octx.clearRect(0, 0, 96, 96);
      drawImageContain(octx, img, 48, 48, 88, 88);
      octx.save();
      octx.globalCompositeOperation = 'source-atop';
      octx.globalAlpha = alpha || 0.22;
      octx.fillStyle = tintColor;
      octx.fillRect(0, 0, 96, 96);
      octx.restore();
      if (_tintedSpriteCount >= 48) {
        _tintedSpriteCache = {};
        _tintedSpriteCount = 0;
      }
      _tintedSpriteCache[fullKey] = off.canvas;
      _tintedSpriteCount++;
      return off.canvas;
    } catch (e) {
      return img;
    }
  }

  var _whiteSilhouetteCache = {};
  var _whiteSilhouetteCount = 0;

  function getWhiteSilhouetteSprite(img, cacheKey) {
    if (!img) return null;
    var fullKey = cacheKey || 'sil';
    if (_whiteSilhouetteCache[fullKey]) return _whiteSilhouetteCache[fullKey];
    var off = createStageOffscreen(96, 96);
    if (!off || !off.ctx) return null;
    var octx = off.ctx;
    try {
      octx.clearRect(0, 0, 96, 96);
      drawImageContain(octx, img, 48, 48, 88, 88);
      octx.save();
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(0, 0, 96, 96);
      octx.restore();
      if (_whiteSilhouetteCount >= 64) {
        _whiteSilhouetteCache = {};
        _whiteSilhouetteCount = 0;
      }
      _whiteSilhouetteCache[fullKey] = off.canvas;
      _whiteSilhouetteCount++;
      return off.canvas;
    } catch (e) {
      return null;
    }
  }

  var _enemyOutlineCache = {};
  var _enemyOutlineCount = 0;

  function getEnemyOutlineSprite(img, cacheKey, strokeColor) {
    if (!img) return null;
    var col = strokeColor || '#2A0F08';
    var fullKey = (cacheKey || 'eo') + ':' + col;
    if (_enemyOutlineCache[fullKey]) return _enemyOutlineCache[fullKey];
    var sz = 104;
    var off = createStageOffscreen(sz, sz);
    var sil = createStageOffscreen(sz, sz);
    if (!off || !off.ctx || !sil || !sil.ctx) return null;
    try {
      var sctx = sil.ctx;
      sctx.clearRect(0, 0, sz, sz);
      drawImageContain(sctx, img, sz * 0.5, sz * 0.5, 88, 88);
      sctx.save();
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = col;
      sctx.fillRect(0, 0, sz, sz);
      sctx.restore();
      var octx = off.ctx;
      octx.clearRect(0, 0, sz, sz);
      var r = 3.5;
      var dirs = [[r,0],[-r,0],[0,r],[0,-r],[r*0.7,r*0.7],[-r*0.7,r*0.7],[r*0.7,-r*0.7],[-r*0.7,-r*0.7]];
      for (var i = 0; i < dirs.length; i++) {
        octx.drawImage(sil.canvas, dirs[i][0], dirs[i][1]);
      }
      if (_enemyOutlineCount >= 64) {
        _enemyOutlineCache = {};
        _enemyOutlineCount = 0;
      }
      _enemyOutlineCache[fullKey] = off.canvas;
      _enemyOutlineCount++;
      return off.canvas;
    } catch (e) {
      return null;
    }
  }

  function isCleanVfxMode() {
    if (!NS.Storage || !NS.Storage.get) return true;
    var st = NS.Storage.get().settings;
    return !(st && st.cleanVfx === false);
  }

  function setButtonFeedbackState(st) {
    _btnFeedback.pressTime = (st && typeof st.pressTime === 'number') ? st.pressTime : 0;
    _btnFeedback.flashes = (st && st.flashes) || {};
  }

  function getCachedLinearGrad(ctx, key, x0, y0, x1, y1, stops) {
    if (_gradCacheCtx !== ctx) {
      _gradCache = {};
      _gradCacheCount = 0;
      _gradCacheCtx = ctx;
    }
    var g = _gradCache[key];
    if (g) return g;
    g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], stops[i][1]);
    }
    if (_gradCacheCount >= 64) {
      _gradCache = {};
      _gradCacheCount = 0;
    }
    _gradCache[key] = g;
    _gradCacheCount++;
    return g;
  }

  function invalidateStageCache() {
    _stageCache.key = '';
  }

  function createStageOffscreen(w, h) {
    var api = NS.Platform && NS.Platform.getMiniGameApi ? NS.Platform.getMiniGameApi() : null;
    var c = null;
    if (api && typeof api.createCanvas === 'function') {
      try { c = api.createCanvas(); } catch (e) { c = null; }
    } else if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      try { c = document.createElement('canvas'); } catch (e2) { c = null; }
    }
    if (!c) return null;
    c.width = w;
    c.height = h;
    var cctx = typeof c.getContext === 'function' ? c.getContext('2d') : null;
    if (!cctx || typeof cctx.fillRect !== 'function' || typeof cctx.drawImage !== 'function' || typeof cctx.arcTo !== 'function') {
      return null;
    }
    return { canvas: c, ctx: cctx };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 12, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth) {
    roundRectPath(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 4; ctx.stroke(); }
  }

  function drawStrokedText(ctx, text, x, y, font, fillColor, strokeColor, lineWidth, align) {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    if (strokeColor && lineWidth > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = fillColor || '#FFFFFF';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  var NO_LINE_START_RE = /^[，。！？、；：）》】」』”’~.,!?;:)\]｝]+$/;
  var NO_LINE_END_RE = /^[（《【「『“‘(\[｛]+$/;
  var TEXT_TOKEN_RE = /眩晕|击退|灼烧|冰冻|暴击|穿透|减速|夜宵|美食|首领|厨神|火锅|烧烤|夜市|冰箱|[+-]?\d+(?:\.\d+)?(?:%|秒|级|次|币|格|★|倍|x|X)?|[A-Za-z0-9_.'-]+|\s+|./g;

  function wrapTextLines(ctx, text, maxW) {
    var raw = String(text || '');
    var paragraphs = raw.split('\n');
    var lines = [];
    for (var pi = 0; pi < paragraphs.length; pi++) {
      var tokens = paragraphs[pi].match(TEXT_TOKEN_RE) || [];
      var curTokens = [];
      var curStr = '';
      for (var ti = 0; ti < tokens.length; ti++) {
        var tok = tokens[ti];
        if (curTokens.length === 0 && tok === ' ') continue;
        var testStr = curStr + tok;
        if (ctx.measureText(testStr).width > maxW && curTokens.length > 0) {
          if (NO_LINE_START_RE.test(tok)) {
            if (ctx.measureText(testStr).width <= maxW + 10) {
              curTokens.push(tok);
              lines.push(curTokens.join(''));
              curTokens = [];
              curStr = '';
              continue;
            }
            var prevTok = curTokens.pop();
            if (curTokens.length > 0) {
              lines.push(curTokens.join(''));
              curTokens = [prevTok, tok];
              curStr = prevTok + tok;
            } else {
              lines.push(prevTok + tok);
              curTokens = [];
              curStr = '';
            }
            continue;
          }
          var lastTok = curTokens[curTokens.length - 1];
          if (NO_LINE_END_RE.test(lastTok) && curTokens.length > 1) {
            curTokens.pop();
            lines.push(curTokens.join(''));
            curTokens = [lastTok, tok];
            curStr = lastTok + tok;
            continue;
          }
          lines.push(curStr);
          if (tok === ' ') {
            curTokens = [];
            curStr = '';
          } else {
            curTokens = [tok];
            curStr = tok;
          }
        } else {
          curTokens.push(tok);
          curStr = testStr;
        }
      }
      if (curStr) lines.push(curStr);
      if (tokens.length === 0) lines.push('');
    }
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, font, color, align, topAlign, strokeColor, strokeWidth) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    var lines = wrapTextLines(ctx, text, maxW);
    var startY = topAlign ? y : (y - ((lines.length - 1) * lineH) * 0.5);
    for (var j = 0; j < lines.length; j++) {
      if (strokeColor && strokeWidth) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        ctx.strokeText(lines[j], x, startY + j * lineH);
      }
      ctx.fillText(lines[j], x, startY + j * lineH);
    }
    ctx.restore();
  }

  function formatCompactNum(n) {
    var num = Math.max(0, Math.round(Number(n) || 0));
    if (num >= 100000000) return (num / 100000000).toFixed(1).replace(/\.0$/, '') + '亿';
    if (num >= 10000) return (num / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    return String(num);
  }

  function drawNineSlice(ctx, img, x, y, w, h, border) {
    if (!img) return false;
    var iw = img.naturalWidth || img.width || 0;
    var ih = img.naturalHeight || img.height || 0;
    if (iw <= 0 || ih <= 0) {
      try { ctx.drawImage(img, x, y, w, h); return true; } catch (e0) { return false; }
    }
    var b = Math.min(border || 24, Math.floor(iw * 0.4), Math.floor(ih * 0.4), Math.floor(w * 0.45), Math.floor(h * 0.45));
    if (b <= 2 || w <= b * 2 || h <= b * 2) {
      ctx.drawImage(img, x, y, w, h);
      return true;
    }
    var sb = Math.min(b, Math.floor(iw * 0.38), Math.floor(ih * 0.38));
    var sw = iw - sb * 2;
    var sh = ih - sb * 2;
    var dw = w - b * 2;
    var dh = h - b * 2;
    // Top row
    ctx.drawImage(img, 0, 0, sb, sb, x, y, b, b);
    ctx.drawImage(img, sb, 0, sw, sb, x + b, y, dw, b);
    ctx.drawImage(img, iw - sb, 0, sb, sb, x + b + dw, y, b, b);
    // Middle row
    ctx.drawImage(img, 0, sb, sb, sh, x, y + b, b, dh);
    ctx.drawImage(img, sb, sb, sw, sh, x + b, y + b, dw, dh);
    ctx.drawImage(img, iw - sb, sb, sb, sh, x + b + dw, y + b, b, dh);
    // Bottom row
    ctx.drawImage(img, 0, ih - sb, sb, sb, x, y + b + dh, b, b);
    ctx.drawImage(img, sb, ih - sb, sw, sb, x + b, y + b + dh, dw, b);
    ctx.drawImage(img, iw - sb, ih - sb, sb, sb, x + b + dw, y + b + dh, b, b);
    return true;
  }

  var GUOCHAO_BTN_IMG_MAP = {
    jade: 'ui_btn_jade',
    gold: 'ui_btn_gold',
    crimson: 'ui_btn_crimson',
    azure: 'ui_btn_azure',
    wood_sq: 'ui_btn_wood_sq',
    wood_pill: 'ui_btn_wood_pill',
    arrow_l: 'ui_btn_arrow_left',
    arrow_r: 'ui_btn_arrow_right'
  };

  function inferGuochaoTheme(opts) {
    if (opts.theme && GUOCHAO_BTN_IMG_MAP[opts.theme]) return opts.theme;
    if (opts.lightStyle || opts.textColor === '#4A2C1D') return 'wood_pill';
    var top = String(opts.topColor || '').toUpperCase();
    if (top === '#9CA3AF' || top === '#6B7280' || top === '#E5E7EB') return null;
    if (top === '#4ADE80' || top === '#34D399' || top === '#22C55E') return 'jade';
    if (top === '#FBBF24' || top === '#F59E0B' || top === '#FACC15' || top === '#FDE68A') return 'gold';
    if (top === '#F87171' || top === '#EF4444' || top === '#DC2626') return 'crimson';
    if (top === '#38BDF8' || top === '#7DD3FC' || top === '#60A5FA' || top === '#818CF8' || top === '#A78BFA') return 'azure';
    return null;
  }

  function resolveBtnPhysics(opts) {
    var pressed = Boolean(opts.pressed);
    var pressEase = 1.0;
    if (pressed) {
      var pt = opts.pressTime !== undefined ? opts.pressTime : (_btnFeedback.pressTime > 0 ? _btnFeedback.pressTime : 0.06);
      var pn = Math.max(0, Math.min(1, pt / 0.06));
      pressEase = 1 - Math.pow(1 - pn, 2);
    }
    var bounceSc = (!pressed && opts.bounceScale) ? opts.bounceScale : 1.0;
    var scale = pressed ? (1 - 0.05 * pressEase) : bounceSc;
    var flashAlpha = 0;
    if (opts.flashAlpha !== undefined) {
      flashAlpha = opts.flashAlpha;
    } else if (opts.btnKey && _btnFeedback.flashes && _btnFeedback.flashes[opts.btnKey] > 0) {
      flashAlpha = 0.38 * Math.min(1, _btnFeedback.flashes[opts.btnKey] / 0.12);
    }
    return { pressed: pressed, pressEase: pressEase, scale: scale, flashAlpha: flashAlpha };
  }

  var ICON_MEDALLION_THEMES = {
    wood: { bgTop: '#5C3218', bgBot: '#2E160A', borderColor: '#F59E0B', innerBorderColor: 'rgba(254, 240, 138, 0.48)', bevel: '#1C0D05' },
    jade: { bgTop: '#22C55E', bgBot: '#15803D', borderColor: '#FACC15', innerBorderColor: 'rgba(220, 252, 231, 0.50)', bevel: '#0F4D26' },
    crimson: { bgTop: '#EF4444', bgBot: '#991B1B', borderColor: '#FCA5A5', innerBorderColor: 'rgba(254, 226, 226, 0.45)', bevel: '#5C0E0E' },
    gold: { bgTop: '#F59E0B', bgBot: '#B45309', borderColor: '#FEF08A', innerBorderColor: 'rgba(255, 251, 235, 0.55)', bevel: '#6B2F04' },
    dark_locked: { bgTop: '#3E2314', bgBot: '#231108', borderColor: '#D97706', innerBorderColor: 'rgba(254, 240, 138, 0.35)', bevel: '#140904' }
  };

  function drawIconMedallion(ctx, x, y, w, h, opts) {
    opts = opts || {};
    var themeCfg = ICON_MEDALLION_THEMES[opts.theme || 'wood'] || ICON_MEDALLION_THEMES.wood;
    var phys = resolveBtnPhysics(opts);
    var pressed = phys.pressed;
    var disabled = Boolean(opts.disabled);
    var cx = x + w * 0.5;
    var cy = y + h * 0.5 + (pressed ? (3 * phys.pressEase) : 0);
    var textVal = (opts.icon !== undefined && opts.icon !== '') ? opts.icon : (opts.label || '');
    var labelColor = opts.labelColor || '#FEF08A';
    var font = opts.font || 'bold 22px sans-serif';
    var strokeColor = opts.strokeColor || '#2A1205';

    ctx.save();
    if (disabled) ctx.globalAlpha = 0.72;
    ctx.translate(cx, cy);
    ctx.scale(phys.scale, phys.scale);

    if (opts.circle) {
      var r = Math.min(w, h) * 0.5 - 1;
      // Drop shadow
      ctx.fillStyle = themeCfg.bevel;
      ctx.beginPath(); ctx.arc(0, 2.5, r, 0, Math.PI * 2); ctx.fill();
      // Gradient medallion body
      var cg = ctx.createLinearGradient(0, -r, 0, r);
      cg.addColorStop(0, themeCfg.bgTop);
      cg.addColorStop(1, themeCfg.bgBot);
      ctx.fillStyle = cg;
      ctx.strokeStyle = themeCfg.borderColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Inner warm rim
      ctx.strokeStyle = themeCfg.innerBorderColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, Math.max(4, r - 3.5), 0, Math.PI * 2); ctx.stroke();
      // Top specular arc highlight
      ctx.fillStyle = 'rgba(255, 251, 235, 0.22)';
      ctx.beginPath(); ctx.ellipse(0, -r * 0.42, r * 0.56, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
      if (opts.img) {
        var cImgSz = opts.imgSize || Math.round(r * 1.25);
        drawImageContain(ctx, opts.img, 0, 0, cImgSz, cImgSz);
      } else if (textVal) {
        drawStrokedText(ctx, textVal, 0, 0.5, font, labelColor, strokeColor, 3.2);
      }
      if (phys.flashAlpha > 0.01) {
        ctx.fillStyle = 'rgba(255, 255, 245, ' + phys.flashAlpha.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      var hw = w * 0.5, hh = h * 0.5;
      var rad = opts.radius || Math.min(16, Math.round(Math.min(w, h) * 0.30));
      // Bottom 3D bevel lip
      fillRoundRect(ctx, -hw, -hh + 3, w, h, rad, themeCfg.bevel, null, 0);
      // Body gradient
      var rg = ctx.createLinearGradient(0, -hh, 0, hh);
      rg.addColorStop(0, themeCfg.bgTop);
      rg.addColorStop(1, themeCfg.bgBot);
      fillRoundRect(ctx, -hw, -hh, w, h, rad, rg, themeCfg.borderColor, 2.8);
      // Inner highlight rim
      roundRectPath(ctx, -hw + 3, -hh + 3, w - 6, h - 6, Math.max(4, rad - 3));
      ctx.strokeStyle = themeCfg.innerBorderColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Top glossy highlight band (top 36%)
      fillRoundRect(ctx, -hw + 5, -hh + 4, w - 10, Math.max(6, Math.round(h * 0.34)), Math.max(4, rad - 4), 'rgba(255, 251, 235, 0.18)', null, 0);
      if (opts.img) {
        var rImgSz = opts.imgSize || Math.round(Math.min(w, h) * 0.64);
        drawImageContain(ctx, opts.img, 0, 0, rImgSz, rImgSz);
      } else if (textVal) {
        drawStrokedText(ctx, textVal, 0, 0.5, font, labelColor, strokeColor, 3.2);
      }
      if (phys.flashAlpha > 0.01) {
        fillRoundRect(ctx, -hw + 1, -hh + 1, w - 2, h - 2, rad, 'rgba(255, 255, 245, ' + phys.flashAlpha.toFixed(3) + ')', null, 0);
      }
    }
    ctx.restore();
  }

  // v1.10.0: 暖国潮手绘 Canvas 矢量小图标（替代系统橙色方块 Emoji，清晰不压边）
  function drawUiVectorIcon(ctx, kind, cx, cy, size, color, strokeColor) {
    var sz = size || 24;
    var r = sz * 0.5;
    var col = color || '#FFFBEB';
    var stk = strokeColor || '#2A1205';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (kind === 'pause') {
      var bw = sz * 0.24;
      var bh = sz * 0.72;
      var gap = sz * 0.11;
      fillRoundRect(ctx, -gap - bw, -bh * 0.5, bw, bh, bw * 0.4, col, stk, Math.max(1.8, sz * 0.09));
      fillRoundRect(ctx, gap, -bh * 0.5, bw, bh, bw * 0.4, col, stk, Math.max(1.8, sz * 0.09));
    } else if (kind === 'play') {
      ctx.fillStyle = col;
      ctx.strokeStyle = stk;
      ctx.lineWidth = Math.max(2, sz * 0.11);
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.68);
      ctx.lineTo(r * 0.70, 0);
      ctx.lineTo(-r * 0.48, r * 0.68);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else if (kind === 'retry' || kind === 'refresh') {
      var arcR = r * 0.66;
      ctx.strokeStyle = stk;
      ctx.lineWidth = Math.max(4.4, sz * 0.24);
      ctx.beginPath();
      ctx.arc(0, 0, arcR, -Math.PI * 0.78, Math.PI * 0.76);
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2.4, sz * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, arcR, -Math.PI * 0.78, Math.PI * 0.76);
      ctx.stroke();
      var ax = Math.cos(-Math.PI * 0.78) * arcR;
      var ay = Math.sin(-Math.PI * 0.78) * arcR;
      ctx.fillStyle = col;
      ctx.strokeStyle = stk;
      ctx.lineWidth = Math.max(1.4, sz * 0.07);
      ctx.beginPath();
      ctx.moveTo(ax - r * 0.26, ay + r * 0.30);
      ctx.lineTo(ax - r * 0.08, ay - r * 0.24);
      ctx.lineTo(ax + r * 0.38, ay + r * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'audio') {
      ctx.fillStyle = col;
      ctx.strokeStyle = stk;
      ctx.lineWidth = Math.max(1.8, sz * 0.09);
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, -r * 0.28);
      ctx.lineTo(-r * 0.36, -r * 0.28);
      ctx.lineTo(r * 0.08, -r * 0.64);
      ctx.lineTo(r * 0.08, r * 0.64);
      ctx.lineTo(-r * 0.36, r * 0.28);
      ctx.lineTo(-r * 0.78, r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2, sz * 0.10);
      ctx.beginPath(); ctx.arc(r * 0.14, 0, r * 0.32, -0.78, 0.78); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 0.14, 0, r * 0.58, -0.72, 0.72); ctx.stroke();
    } else if (kind === 'book') {
      ctx.fillStyle = col;
      ctx.strokeStyle = stk;
      ctx.lineWidth = Math.max(1.8, sz * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.44);
      ctx.lineTo(-r * 0.76, -r * 0.58);
      ctx.lineTo(-r * 0.76, r * 0.46);
      ctx.lineTo(0, r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.44);
      ctx.lineTo(r * 0.76, -r * 0.58);
      ctx.lineTo(r * 0.76, r * 0.46);
      ctx.lineTo(0, r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = stk;
      ctx.lineWidth = Math.max(1.4, sz * 0.07);
      ctx.beginPath(); ctx.moveTo(0, -r * 0.44); ctx.lineTo(0, r * 0.62); ctx.stroke();
    } else if (kind === 'home') {
      ctx.fillStyle = col;
      ctx.strokeStyle = stk;
      ctx.lineWidth = Math.max(1.8, sz * 0.09);
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, -r * 0.04);
      ctx.lineTo(-r * 0.58, r * 0.64);
      ctx.lineTo(r * 0.58, r * 0.64);
      ctx.lineTo(r * 0.58, -r * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.80, r * 0.02);
      ctx.lineTo(0, -r * 0.72);
      ctx.lineTo(r * 0.80, r * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      fillRoundRect(ctx, -r * 0.20, r * 0.18, r * 0.40, r * 0.46, r * 0.16, stk, null, 0);
    }
    ctx.restore();
  }

  function drawGuochaoButton(ctx, x, y, w, h, opts) {
    opts = opts || {};
    var theme = opts.theme || 'jade';
    // Guard against squashing wide-banner sprites (2.5:1) into narrow square buttons (< 1.3 ratio)
    if (theme !== 'wood_sq' && theme !== 'arrow_l' && theme !== 'arrow_r' && (w / Math.max(1, h) < 1.3)) {
      drawIconMedallion(ctx, x, y, w, h, Object.assign({}, opts, { icon: opts.label || opts.icon }));
      return;
    }
    var phys = resolveBtnPhysics(opts);
    var pressed = phys.pressed;
    var disabled = Boolean(opts.disabled);
    var hasSub = Boolean(opts.subLabel && String(opts.subLabel).trim().length > 0);
    var hasVecIcon = Boolean(opts.vectorIcon && !hasSub && theme !== 'arrow_l' && theme !== 'arrow_r');
    var imgKey = GUOCHAO_BTN_IMG_MAP[theme] || 'ui_btn_jade';
    var btnImg = NS.Assets ? NS.Assets.getImage('ui', imgKey) : null;

    var cx = x + w * 0.5;
    var cy = y + h * 0.5 + (pressed ? (3 * phys.pressEase) : 0);
    var scaleX = phys.scale;
    var scaleY = phys.scale;

    if (!btnImg) {
      var candyOpts = hasVecIcon ? Object.assign({}, opts, { legacyCandy: true, label: '' }) : Object.assign({}, opts, { legacyCandy: true });
      drawCandyButton(ctx, x, y, w, h, candyOpts);
      if (hasVecIcon) {
        ctx.save();
        if (disabled) ctx.globalAlpha = 0.48;
        ctx.translate(cx, cy);
        ctx.scale(scaleX, scaleY);
        var fFallback = opts.font || 'bold 22px sans-serif';
        ctx.font = fFallback;
        var lTextFb = String(opts.label || '');
        var lWFb = lTextFb ? ctx.measureText(lTextFb).width : 0;
        var icSzFb = opts.iconSize || 24;
        var gapFb = lTextFb ? 8 : 0;
        var totWFb = icSzFb + gapFb + lWFb;
        var startXFb = -totWFb * 0.5;
        var icColFb = opts.iconColor || opts.textColor || '#FFFBEB';
        drawUiVectorIcon(ctx, opts.vectorIcon, startXFb + icSzFb * 0.5, 0, icSzFb, icColFb, '#2A1205');
        if (lTextFb) {
          drawStrokedText(ctx, lTextFb, startXFb + icSzFb + gapFb, 0, fFallback, opts.textColor || '#FFFBEB', '#2A1205', 3.8, 'left');
        }
        ctx.restore();
      }
      return;
    }

    ctx.save();
    if (disabled) ctx.globalAlpha = 0.48;
    ctx.translate(cx, cy);
    ctx.scale(scaleX, scaleY);
    if (theme === 'arrow_l' || theme === 'arrow_r') {
      drawImageContain(ctx, btnImg, 0, 0, w, h);
    } else if (theme === 'wood_sq') {
      drawNineSlice(ctx, btnImg, -w * 0.5, -h * 0.5, w, h, Math.min(22, Math.round(Math.min(w, h) * 0.24)));
      if (hasSub) {
        fillRoundRect(ctx, -w * 0.44, h * 0.14, w * 0.88, h * 0.30, 8, 'rgba(45, 22, 11, 0.82)', null, 0);
      }
    } else {
      drawNineSlice(ctx, btnImg, -w * 0.5, -h * 0.5, w, h, Math.min(26, Math.round(Math.min(w, h) * 0.34)));
    }

    if (hasVecIcon) {
      var isWoodPillVec = theme === 'wood_pill' || (opts.lightStyle && theme !== 'wood_sq');
      if (isWoodPillVec) {
        fillRoundRect(ctx, -w * 0.44, -h * 0.36, w * 0.88, h * 0.72, Math.min(14, h * 0.3), 'rgba(36, 16, 6, 0.56)', null, 0);
      }
      var vFont = opts.font || 'bold 22px sans-serif';
      ctx.font = vFont;
      var vLabel = String(opts.label || '');
      var vLabelW = vLabel ? ctx.measureText(vLabel).width : 0;
      var vIconSz = opts.iconSize || 24;
      var vGap = vLabel ? 8 : 0;
      var vTotalW = vIconSz + vGap + vLabelW;
      var vStartX = -vTotalW * 0.5;
      var vTextCol = isWoodPillVec ? '#FFFBEB' : (opts.textColor || '#FFFBEB');
      var vIconCol = opts.iconColor || vTextCol;
      drawUiVectorIcon(ctx, opts.vectorIcon, vStartX + vIconSz * 0.5, 0, vIconSz, vIconCol, '#2A1205');
      if (vLabel) {
        drawStrokedText(ctx, vLabel, vStartX + vIconSz + vGap, 0, vFont, vTextCol, '#2A1205', 3.8, 'left');
      }
    } else if (opts.label && theme !== 'arrow_l' && theme !== 'arrow_r') {
      var labelY = hasSub ? (theme === 'wood_sq' ? (-h * 0.14) : (-h * 0.16)) : 0;
      var isWoodPill = theme === 'wood_pill' || (opts.lightStyle && theme !== 'wood_sq');
      if (isWoodPill) {
        fillRoundRect(ctx, -w * 0.44, -h * 0.36, w * 0.88, h * 0.72, Math.min(14, h * 0.3), 'rgba(36, 16, 6, 0.56)', null, 0);
        drawStrokedText(ctx, opts.label, 0, labelY, opts.font || 'bold 24px sans-serif', '#FFFBEB', '#2A1205', 3.8);
      } else {
        var tColor = theme === 'wood_sq' ? '#FFFBEB' : (opts.textColor || '#FFFBEB');
        drawStrokedText(ctx, opts.label, 0, labelY, opts.font || 'bold 28px sans-serif', tColor, '#2A1205', theme === 'wood_sq' ? 3.8 : 4.5);
      }
    }
    if (hasSub && theme !== 'arrow_l' && theme !== 'arrow_r') {
      var subY = theme === 'wood_sq' ? (h * 0.29) : (h * 0.22);
      drawStrokedText(
        ctx, opts.subLabel, 0, subY,
        opts.subFont || 'bold 18px sans-serif',
        theme === 'wood_sq' ? '#FFFBEB' : (opts.subColor || '#FEF08A'),
        '#3B1F0E',
        theme === 'wood_sq' ? 3.5 : 3
      );
    }
    if (phys.flashAlpha > 0.01 && theme !== 'arrow_l' && theme !== 'arrow_r') {
      fillRoundRect(ctx, -w * 0.48, -h * 0.46, w * 0.96, h * 0.92, Math.min(20, h * 0.32), 'rgba(255, 255, 245, ' + phys.flashAlpha.toFixed(3) + ')', null, 0);
    }
    ctx.restore();
  }

  function drawRewardSlot(ctx, x, y, w, h, opts) {
    opts = opts || {};
    var isGold = Boolean(opts.isGold);
    var claimed = Boolean(opts.claimed);
    var slotKey = isGold ? 'ui_reward_slot_gold' : 'ui_reward_slot_normal';
    var slotImg = NS.Assets ? NS.Assets.getImage('ui', slotKey) : null;
    if (slotImg) {
      drawNineSlice(ctx, slotImg, x, y, w, h, Math.min(20, Math.round(Math.min(w, h) * 0.2)));
    } else {
      fillRoundRect(ctx, x, y, w, h, 16, claimed ? '#DCFCE7' : (isGold ? '#FEF3C7' : '#FFF8EB'), isGold ? '#F59E0B' : '#92400E', 3.5);
    }
    var topOff = opts.topOffset !== undefined ? opts.topOffset : 20;
    var botOff = opts.bottomOffset !== undefined ? opts.bottomOffset : 18;
    if (opts.topLabel) {
      drawStrokedText(ctx, opts.topLabel, x + w * 0.5, y + topOff, opts.topFont || 'bold 18px sans-serif', '#FFFBEB', '#3B1F0E', 3);
    }
    var iconGroup = opts.iconGroup || 'ui';
    var iconImg = (NS.Assets && opts.iconKey) ? NS.Assets.getImage(iconGroup, opts.iconKey) : null;
    var iconCy = y + h * (opts.topLabel ? 0.52 : 0.44);
    var maxIconSz = opts.maxIconSize !== undefined ? opts.maxIconSize : Math.min(w * 0.58, h * 0.44);
    if (iconImg) {
      drawImageContain(ctx, iconImg, x + w * 0.5, iconCy, maxIconSz, maxIconSz);
    } else if (opts.fallbackEmoji) {
      drawStrokedText(ctx, opts.fallbackEmoji, x + w * 0.5, iconCy, 'bold 30px sans-serif', '#FACC15', '#3B1F0E', 3);
    }
    if (opts.valueLabel) {
      drawStrokedText(ctx, opts.valueLabel, x + w * 0.5, y + h - botOff, opts.valFont || 'bold 18px sans-serif', claimed ? '#86EFAC' : '#FEF08A', '#3B1F0E', 3.5);
    }
    if (claimed) {
      drawStrokedText(ctx, '✅', x + w - 18, y + topOff, 'bold 18px sans-serif', '#22C55E', null, 0);
    }
  }

  function drawCandyButton(ctx, x, y, w, h, opts) {
    opts = opts || {};
    if (!opts.legacyCandy) {
      var inferred = inferGuochaoTheme(opts);
      if (inferred) {
        var imgKey = GUOCHAO_BTN_IMG_MAP[inferred];
        if (imgKey && NS.Assets && NS.Assets.getImage('ui', imgKey)) {
          drawGuochaoButton(ctx, x, y, w, h, Object.assign({}, opts, { theme: inferred }));
          return;
        }
      }
    }
    var phys = resolveBtnPhysics(opts);
    var pressed = phys.pressed;
    var disabled = Boolean(opts.disabled);
    var dy = pressed ? (3 * phys.pressEase) : 0;
    var r = opts.radius || 22;
    var topColor = opts.topColor || '#4ADE80';
    var botColor = opts.botColor || '#16A34A';
    var bevelColor = opts.bevelColor || '#14532D';
    var strokeColor = opts.strokeColor || OUTLINE;

    ctx.save();
    if (disabled) ctx.globalAlpha = 0.48;
    if (phys.scale !== 1) {
      ctx.translate(x + w * 0.5, y + h * 0.5);
      ctx.scale(phys.scale, phys.scale);
      ctx.translate(-(x + w * 0.5), -(y + h * 0.5));
    }

    // Bottom 3D depth lip
    if (!pressed) {
      fillRoundRect(ctx, x, y + 6, w, h, r, bevelColor, strokeColor, 4.5);
    }
    // Main candy body
    var gKey = 'btn:' + Math.round(y + dy) + ':' + Math.round(h) + ':' + topColor + ':' + botColor;
    var grad = getCachedLinearGrad(ctx, gKey, x, y + dy, x, y + dy + h, [[0, topColor], [1, botColor]]);
    fillRoundRect(ctx, x, y + dy, w, h, r, grad, strokeColor, 4.5);

    // Top glossy highlight
    ctx.save();
    ctx.globalAlpha = 0.35;
    fillRoundRect(ctx, x + 10, y + dy + 5, w - 20, Math.min(18, h * 0.24), Math.max(6, r - 6), '#FFFFFF', null, 0);
    ctx.restore();

    if (opts.label) {
      var labelY = opts.subLabel ? (y + dy + h * 0.38) : (y + dy + h * 0.52);
      var tColor = opts.textColor || '#FFFFFF';
      var isDarkText = opts.lightStyle || tColor === '#4A2C1D' || tColor === '#3B1F0E' || tColor === '#2D160B';
      if (isDarkText) {
        drawStrokedText(ctx, opts.label, x + w * 0.5, labelY + 1.5, opts.font || 'bold 30px sans-serif', 'rgba(255,255,255,0.72)', null, 0);
        drawStrokedText(ctx, opts.label, x + w * 0.5, labelY, opts.font || 'bold 30px sans-serif', tColor, null, 0);
      } else {
        drawStrokedText(ctx, opts.label, x + w * 0.5, labelY, opts.font || 'bold 30px sans-serif', tColor, TEXT_STROKE, 5);
      }
    }
    if (opts.subLabel) {
      drawStrokedText(
        ctx, opts.subLabel, x + w * 0.5, y + dy + h * 0.72,
        opts.subFont || 'bold 21px sans-serif',
        opts.subColor || '#FEF08A', TEXT_STROKE, 3.5
      );
    }
    if (phys.flashAlpha > 0.01) {
      fillRoundRect(ctx, x + 2, y + dy + 2, w - 4, h - 4, Math.max(6, r - 2), 'rgba(255, 255, 245, ' + phys.flashAlpha.toFixed(3) + ')', null, 0);
    }
    ctx.restore();
  }

  function drawCuteEyes(ctx, cx, cy, spread, expr, time, seed) {
    var mode = (expr === true) ? 'attack' : (expr === false || !expr ? 'idle' : expr);
    var blinkPhase = ((time || 0) * 1.1 + (seed || 0)) % 4.2;
    var isBlinking = mode === 'idle' && blinkPhase > 4.05;

    if (mode === 'victory') {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx - spread, cy + 1, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + spread, cy + 1, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (mode === 'frenzy') {
      drawStrokedText(ctx, '★', cx - spread, cy, 'bold 18px sans-serif', '#FACC15', OUTLINE, 2.5);
      drawStrokedText(ctx, '★', cx + spread, cy, 'bold 18px sans-serif', '#FACC15', OUTLINE, 2.5);
    } else if (isBlinking) {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - spread - 5, cy);
      ctx.lineTo(cx - spread + 5, cy);
      ctx.moveTo(cx + spread - 5, cy);
      ctx.lineTo(cx + spread + 5, cy);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#29170B';
      ctx.beginPath();
      ctx.arc(cx - spread, cy, mode === 'attack' ? 5.2 : 4.8, 0, Math.PI * 2);
      ctx.arc(cx + spread, cy, mode === 'attack' ? 5.2 : 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - spread - 1.5, cy - 1.8, 2.1, 0, Math.PI * 2);
      ctx.arc(cx + spread - 1.5, cy - 1.8, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - spread + 1.6, cy + 1.6, 1.0, 0, Math.PI * 2);
      ctx.arc(cx + spread + 1.6, cy + 1.6, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy pink blush
    ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - spread - 6, cy + 6, 5.2, 3.0, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + spread + 6, cy + 6, 5.2, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();

    if (mode === 'attack' || mode === 'frenzy') {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(cx - spread - 6, cy - 7.5);
      ctx.lineTo(cx - spread + 4, cy - 4.5);
      ctx.moveTo(cx + spread + 6, cy - 7.5);
      ctx.lineTo(cx + spread - 4, cy - 4.5);
      ctx.stroke();
    }

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    if (mode === 'attack') {
      fillRoundRect(ctx, cx - 5, cy + 4, 10, 6, 3, '#FFFFFF', OUTLINE, 2);
    } else if (mode === 'victory' || mode === 'frenzy') {
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.arc(cx, cy + 5, 5.5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx - 2.2, cy + 5, 2.5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(cx + 2.2, cy + 5, 2.5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }
  }

  function drawLimbs(ctx, color, time, isAttacking) {
    var swing = Math.sin((time || 0) * 5.5) * 4;
    var armY = isAttacking ? -8 : (2 + swing);
    ctx.save();
    ctx.fillStyle = color || '#FEF3C7';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    // Little feet
    ctx.beginPath(); ctx.ellipse(-12, 25, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(12, 25, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Little hands
    ctx.beginPath(); ctx.arc(-32, armY, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(32, isAttacking ? -10 : (2 - swing), 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawGlossyCircle(ctx, cx, cy, r, lightCol, baseCol, strokeW) {
    var grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    grad.addColorStop(0, lightCol);
    grad.addColorStop(1, baseCol);
    ctx.fillStyle = grad;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = strokeW || 4;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Bottom crescent shadow
    ctx.save();
    ctx.fillStyle = 'rgba(74, 44, 29, 0.18)';
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.12, r * 0.88, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill();
    // Top-left glossy highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.34, cy - r * 0.36, r * 0.24, r * 0.13, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function easeOutBack(t) {
    var c1 = 1.70158;
    var c3 = c1 + 1;
    var x = t - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function computeUnitTransform(anim, time, foodId) {
    var phase = (anim && anim.idlePhase) || 0;
    var w = (time || 0) * 4.0 + phase;
    var scaleX = 1 + Math.sin(w) * 0.032;
    var scaleY = 1 - Math.sin(w) * 0.042;
    var offsetX = 0;
    var offsetY = 0;
    var rotation = Math.sin(w * 0.5) * 0.04;
    var aim = (anim && anim.aimAngle !== undefined) ? anim.aimAngle : -Math.PI * 0.5;
    var facingDir = Math.cos(aim) < -0.15 ? -1 : 1;
    var rawTilt = Math.max(-0.21, Math.min(0.21, Math.cos(aim) * 0.21));

    if (anim && anim.spawnAnim > 0) {
      var p = 1 - anim.spawnAnim / 0.45;
      if (p < 0.35) {
        offsetY = -65 * (1 - p / 0.35);
        scaleX = 0.85; scaleY = 1.18;
      } else if (p < 0.65) {
        var sq = Math.sin(((p - 0.35) / 0.3) * Math.PI);
        scaleX = 1 + sq * 0.4;
        scaleY = 1 - sq * 0.4;
      } else {
        var rec = Math.sin(((p - 0.65) / 0.35) * Math.PI);
        scaleX = 1 - rec * 0.12;
        scaleY = 1 + rec * 0.12;
      }
    } else if (anim && anim.mergeAnim > 0) {
      var mp = 1 - anim.mergeAnim / 0.50;
      if (mp < 0.32) {
        var sIn = mp / 0.32;
        scaleX = 0.4 + sIn * 0.95;
        scaleY = 0.4 + sIn * 0.95;
      } else {
        var pop = Math.sin(((mp - 0.32) / 0.68) * Math.PI) * 0.32;
        scaleX = 1 + pop;
        scaleY = 1 + pop;
      }
    } else if (anim && anim.attackAnim > 0) {
      var dur = anim.attackDur || 0.34;
      var prog = Math.max(0, Math.min(1, (dur - anim.attackAnim) / dur));
      var cx = Math.cos(aim), sy = Math.sin(aim);
      var fid = foodId || anim.id || '';
      var rig = (Config.FOODS[fid] && Config.FOODS[fid].animRig) || 'rig_boxer';
      rotation += rawTilt;

      if (prog < 0.25) {
        // Phase 1: Anticipation squash & counter-lean
        var wp = prog / 0.25;
        if (rig === 'rig_cannon' || rig === 'rig_tank') {
          scaleX = 1 + wp * 0.20; scaleY = 1 - wp * 0.18;
        } else if (rig === 'rig_mage') {
          offsetY = -8 * wp; rotation -= 0.14 * wp; scaleX = 0.94; scaleY = 1.08;
        } else if (rig === 'rig_spinner') {
          rotation -= 0.45 * wp; scaleX = 1.08; scaleY = 0.92;
        } else {
          offsetX = -cx * 6 * wp; offsetY = -sy * 6 * wp;
          scaleX = 1 + wp * 0.18; scaleY = 1 - wp * 0.16;
        }
      } else if (prog < 0.42) {
        // Phase 2: Explosive stretch lunge
        var sp = (prog - 0.25) / 0.17;
        var snap = Math.sin(sp * Math.PI * 0.5);
        if (rig === 'rig_cannon') {
          offsetX = -cx * 12 * snap; offsetY = -sy * 12 * snap;
          scaleX = 1.22; scaleY = 0.80;
        } else if (rig === 'rig_spinner') {
          rotation += 1.2 * snap;
          offsetX = cx * 12 * snap; offsetY = sy * 12 * snap;
        } else {
          offsetX = cx * 14 * snap; offsetY = sy * 14 * snap;
          scaleX = 0.84; scaleY = 1.24;
        }
      } else if (prog < 0.68) {
        // Phase 3: easeOutBack recoil overshoot
        var rp = (prog - 0.42) / 0.26;
        var ov = easeOutBack(rp);
        offsetX = cx * (14 - 18 * ov);
        offsetY = sy * (14 - 18 * ov);
        scaleX = 0.84 + 0.26 * ov;
        scaleY = 1.24 - 0.30 * ov;
      } else {
        // Phase 4: Damped 2nd-order spring settle
        var ep = (prog - 0.68) / 0.32;
        var damp = Math.exp(-6 * ep) * Math.cos(12 * ep);
        offsetX = -cx * 4 * damp;
        offsetY = -sy * 4 * damp;
        scaleX = 1 + 0.08 * damp;
        scaleY = 1 - 0.08 * damp;
      }
    }

    if (anim && anim.recoilTimer > 0) {
      var rDur = anim.recoilDur || 0.12;
      var rpNorm = Math.max(0, Math.min(1, anim.recoilTimer / rDur));
      var rCurve = Math.pow(rpNorm, 1.6);
      var rAng = (typeof anim.recoilAngle === 'number') ? anim.recoilAngle : aim;
      var rPow = anim.recoilPower || 8;
      offsetX -= Math.cos(rAng) * rPow * rCurve;
      offsetY -= Math.sin(rAng) * rPow * rCurve;
      scaleX *= (1 - 0.10 * rpNorm);
      scaleY *= (1 + 0.10 * rpNorm);
    }

    if (anim && anim.skillCastFlash > 0) {
      var sfP = Math.min(1, anim.skillCastFlash / 0.55);
      var sfHop = Math.sin(sfP * Math.PI);
      offsetY -= sfHop * 7;
      scaleX *= (1 + sfHop * 0.08);
      scaleY *= (1 + sfHop * 0.08);
    }

    return { scaleX: scaleX, scaleY: scaleY, offsetX: offsetX, offsetY: offsetY, rotation: rotation, facingDir: facingDir };
  }

  function drawSmallPadlock(ctx, cx, cy, scale) {
    var s = scale || 1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -6, 7, Math.PI, 0);
    ctx.stroke();
    fillRoundRect(ctx, -10, -4, 20, 16, 5, '#FACC15', OUTLINE, 2.8);
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(0, 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGridCell3D(ctx, rect, cell, isHover, canMergeHover, time, chapter, opts) {
    opts = opts || {};
    var ch = chapter || 1;
    var cx = rect.x + rect.w * 0.5;
    var cy = rect.y + rect.h * 0.58;
    var rx = Math.min(48, rect.w * 0.47);
    var ry = Math.min(34, rect.h * 0.28);
    var padW = Math.min(94, rect.w * 0.96);
    var padH = Math.min(68, rect.h * 0.58);
    var lv = cell.unit ? cell.unit.level : 0;
    var t = time || 0;

    var bounceT = (cell.summonBounce && cell.summonBounce > 0) ? (cell.summonBounce / 0.18) : 0;
    var shakeX = (cell.shakeTimer && cell.shakeTimer > 0) ? Math.sin(t * 72) * 5 * Math.min(1, cell.shakeTimer / 0.18) : 0;
    var bScaleX = bounceT > 0 ? (1 + Math.sin(bounceT * Math.PI) * 0.10) : 1;
    var bScaleY = bounceT > 0 ? (1 - Math.sin(bounceT * Math.PI) * 0.12) : 1;
    var bOffsetY = bounceT > 0 ? (Math.sin(bounceT * Math.PI) * 4) : 0;

    if (cell.unlocked) {
      ctx.save();
      ctx.translate(cx + shakeX, cy + bOffsetY);
      ctx.scale(bScaleX, bScaleY);

      var padNormalImg = NS.Assets ? NS.Assets.getImage('props', 'slot_pad_normal') : null;
      var buffKey = cell.buffType === 'aspd' ? 'slot_buff_aspd' : (cell.buffType === 'atk' ? 'slot_buff_atk' : (cell.buffType === 'crit' ? 'slot_buff_crit' : (cell.buffType === 'range' ? 'slot_buff_range' : null)));
      var bPropImg = (buffKey && NS.Assets) ? NS.Assets.getImage('props', buffKey) : null;

      var plateTiers = [
        { wall: '#8C5A3C', rim: '#EAB308', inner: '#FEF3C7', face: '#FFFBEB', glow: null, ring: 'rgba(217, 119, 6, 0.55)' }, // Lv0/1 ivory gold
        { wall: '#8C5A3C', rim: '#D97706', inner: '#FDE68A', face: '#FFFBEB', glow: null, ring: 'rgba(217, 119, 6, 0.65)' }, // Lv1 ivory gold
        { wall: '#065F46', rim: '#10B981', inner: '#A7F3D0', face: '#ECFDF5', glow: 'rgba(16, 185, 129, 0.24)', ring: '#10B981' }, // Lv2 celadon jade
        { wall: '#581C87', rim: '#C084FC', inner: '#FDE047', face: '#FAF5FF', glow: 'rgba(168, 85, 247, 0.26)', ring: '#A855F7' }, // Lv3 imperial purple-gold
        { wall: '#7C2D12', rim: '#F59E0B', inner: '#7DD3FC', face: '#FFF7ED', glow: 'rgba(56, 189, 248, 0.28)', ring: '#F472B6' }, // Lv4 glazed rainbow
        { wall: '#713F12', rim: '#FACC15', inner: '#FEF08A', face: '#FEF9C3', glow: 'rgba(250, 204, 21, 0.34)', ring: '#FACC15' }  // Lv5 dragon imperial gold
      ];
      var pt = plateTiers[Math.min(5, Math.max(0, lv))];

      // 1. Contact shadow standing firmly on tabletop
      ctx.fillStyle = 'rgba(32, 14, 5, 0.34)';
      ctx.beginPath(); ctx.ellipse(0, 7, rx + 2, ry, 0, 0, Math.PI * 2); ctx.fill();

      // 2. Lv5 slow flat golden halo underneath plate
      if (lv >= 5) {
        var mergeRingImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_merge_ring') : null;
        if (mergeRingImg) {
          ctx.save();
          ctx.globalAlpha = 0.42;
          ctx.scale(1, 0.62);
          ctx.rotate(t * 0.55);
          drawImageContain(ctx, mergeRingImg, 0, 0, padW * 1.18, padW * 1.18);
          ctx.restore();
        } else {
          ctx.save();
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 6]);
          ctx.lineDashOffset = -t * 16;
          ctx.beginPath(); ctx.ellipse(0, 0, rx + 6, ry + 5, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // 3. Soft tier glow halo
      if (pt.glow) {
        ctx.fillStyle = pt.glow;
        ctx.beginPath(); ctx.ellipse(0, 1, rx + 4, ry + 3, 0, 0, Math.PI * 2); ctx.fill();
      }

      // 4. 2.5D ceramic side wall pedestal thickness
      ctx.fillStyle = pt.wall;
      ctx.beginPath(); ctx.ellipse(0, 4, rx, ry - 1, 0, 0, Math.PI * 2); ctx.fill();

      // 5. External plate sprite OR high-craft procedural guochao ceramic plate
      if (bPropImg) {
        drawImageContain(ctx, bPropImg, 0, 0, padW, padH);
      } else if (padNormalImg) {
        drawImageContain(ctx, padNormalImg, 0, 0, padW, padH);
      } else {
        ctx.fillStyle = pt.face;
        ctx.strokeStyle = pt.rim;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // 6. Tiered double ceramic rim & specular crescent sheen
      ctx.strokeStyle = lv >= 2 ? pt.ring : (ch === 1 ? 'rgba(56, 189, 248, 0.55)' : pt.ring);
      ctx.lineWidth = lv >= 4 ? 3.2 : (lv >= 2 ? 2.6 : 1.8);
      ctx.beginPath(); ctx.ellipse(0, 0, rx - 1, ry - 2, 0, 0, Math.PI * 2); ctx.stroke();

      if (lv >= 3) {
        ctx.strokeStyle = pt.inner;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, -1, rx - 7, ry - 6, 0, 0, Math.PI * 2); ctx.stroke();
      }

      // Mirror inner glaze sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath(); ctx.ellipse(-10, -8, 16, 7, -0.22, 0, Math.PI * 2); ctx.fill();

      // v1.12 Plate upgrade golden trim & stars
      var pUpLv = cell.plateLevel || 0;
      if (pUpLv > 0) {
        ctx.save();
        ctx.strokeStyle = pUpLv >= 3 ? '#FEF08A' : '#FACC15';
        ctx.lineWidth = 2.6 + pUpLv * 0.6;
        ctx.beginPath(); ctx.ellipse(0, 0, rx + 2, ry + 1, 0, 0, Math.PI * 2); ctx.stroke();
        var starTxt = pUpLv === 1 ? '★' : (pUpLv === 2 ? '★★' : '★★★');
        drawStrokedText(ctx, starTxt, 0, ry - 4, 'bold 16px sans-serif', '#FEF08A', '#2A1205', 3.0);
        ctx.restore();
      }

      // 7. Subtle element watermark inside buff plates (keeps 9px hero bar clean)
      if (cell.buffType) {
        var wmSym = cell.buffType === 'aspd' ? '⚡' : (cell.buffType === 'crit' ? '✦' : (cell.buffType === 'range' ? '◎' : '🔥'));
        ctx.save();
        ctx.globalAlpha = cell.unit ? 0.16 : 0.34;
        drawStrokedText(ctx, wmSym, 0, -2, 'bold 22px sans-serif', '#FFFFFF', null, 0);
        ctx.restore();
      }

      // 8. Empty plate '+' breathing callout (prompts direct tap-to-summon)
      if (!cell.unit && !isHover) {
        var canAff = Boolean(opts.canAffordSummon);
        var pAlpha = canAff ? (0.44 + 0.34 * Math.sin(t * 4.2)) : 0.24;
        var pCol = canAff ? ('rgba(250, 204, 21, ' + pAlpha.toFixed(2) + ')') : ('rgba(255, 251, 235, ' + pAlpha.toFixed(2) + ')');
        ctx.save();
        ctx.strokeStyle = canAff ? ('rgba(120, 53, 15, ' + (pAlpha * 0.85).toFixed(2) + ')') : 'rgba(42, 18, 6, 0.20)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-9, -1); ctx.lineTo(9, -1);
        ctx.moveTo(0, -10); ctx.lineTo(0, 8);
        ctx.stroke();
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-9, -1); ctx.lineTo(9, -1);
        ctx.moveTo(0, -10); ctx.lineTo(0, 8);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Slider rail mobile plate rim highlight
      if (cell.isSlider) {
        var slPulse = 0.65 + 0.35 * Math.sin(t * 4.2);
        ctx.save();
        fillRoundRect(ctx, -rx - 4, -ry - 2, (rx + 4) * 2, (ry + 2) * 2, 16, 'rgba(14, 116, 144, 0.26)', '#38BDF8', 3.0);
        ctx.strokeStyle = 'rgba(254, 240, 138, ' + (0.65 * slPulse + 0.3).toFixed(2) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 0, rx + 2, ry + 1, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 10. Linked merge partner & hover double-ring highlight + mini '可合↑' pill
      var isStrongMerge = Boolean(canMergeHover || opts.isDragMergePartner);
      var isMildMerge = Boolean(opts.isMergePartner && !opts.isDragActive);
      if (isStrongMerge || isMildMerge) {
        var mPulse = 0.5 + 0.5 * Math.sin(t * (isStrongMerge ? 8 : 4.5));
        ctx.save();
        ctx.strokeStyle = isStrongMerge ? '#FACC15' : ('rgba(250, 204, 21, ' + (0.55 + mPulse * 0.38).toFixed(2) + ')');
        ctx.lineWidth = isStrongMerge ? 4.2 : 2.8;
        ctx.beginPath(); ctx.ellipse(0, 0, rx + 3, ry + 2, 0, 0, Math.PI * 2); ctx.stroke();
        if (isStrongMerge) {
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.ellipse(0, 0, rx + 8 + mPulse * 2, ry + 6 + mPulse * 1.5, 0, 0, Math.PI * 2); ctx.stroke();
        }
        var mpY = -ry - 42;
        ctx.globalAlpha = isStrongMerge ? 1 : (0.78 + mPulse * 0.22);
        fillRoundRect(ctx, -30, mpY, 60, 22, 9, '#78350F', '#FACC15', 2);
        drawStrokedText(ctx, '可合↑', 0, mpY + 11, 'bold 16px sans-serif', '#FEF08A', OUTLINE, 2.2);
        ctx.restore();
      } else if (isHover) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.ellipse(0, 0, rx + 3, ry + 2, 0, 0, Math.PI * 2); ctx.stroke();
      }

      // 11. Compact bottom label tucked cleanly against plate bottom curve (w<=88, h=21)
      var tagTopRel = (rect.y + rect.h - 21) - cy;
      if (cell.isSlider && !cell.buffType) {
        var sTagW = Math.min(88, rect.w - 6);
        fillRoundRect(ctx, -sTagW * 0.5, tagTopRel, sTagW, 21, 9, '#0369A1', '#7DD3FC', 2.2);
        drawStrokedText(ctx, '滑轨+15%', 0, tagTopRel + 10.5, 'bold 16px sans-serif', '#FEF08A', OUTLINE, 2.2);
      } else if (cell.buffType) {
        var bLabel = cell.buffType === 'aspd' ? '速+25%' : (cell.buffType === 'crit' ? '暴+20%' : (cell.buffType === 'range' ? '射+25%' : '攻+30%'));
        var bBg = cell.buffType === 'aspd' ? '#D97706' : (cell.buffType === 'crit' ? '#7C3AED' : (cell.buffType === 'range' ? '#0284C7' : '#DC2626'));
        var bTagW = Math.min(88, rect.w - 6);
        fillRoundRect(ctx, -bTagW * 0.5, tagTopRel, bTagW, 21, 9, bBg, OUTLINE, 2.2);
        drawStrokedText(ctx, bLabel, 0, tagTopRel + 10.5, 'bold 16px sans-serif', '#FEF08A', OUTLINE, 2.2);
      }
      ctx.restore();
      return;
    }

    // Locked / Frozen plate with translucent glass/ice cloche dome & golden lock
    ctx.save();
    ctx.fillStyle = isHover ? 'rgba(239, 68, 68, 0.28)' : 'rgba(74, 44, 29, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, Math.max(20, rx - 2), Math.max(14, ry - 3), 0, 0, Math.PI * 2);
    ctx.fill();

    var lockImg = NS.Assets ? (ch === 1 ? (NS.Assets.getImage('props', 'slot_ice_lock') || NS.Assets.getImage('props', 'slot_pad_locked')) : NS.Assets.getImage('props', 'slot_pad_locked')) : null;
    if (lockImg) {
      drawImageContain(ctx, lockImg, cx, cy - 2, padW * 0.96, padH * 1.15);
    } else if (ch === 1) {
      var ix = cx - 36, iy = cy - 26, iw = 72, ih = 48;
      fillRoundRect(ctx, ix, iy + 6, iw, ih - 6, 14, 'rgba(125, 211, 252, 0.56)', isHover ? '#EF4444' : '#7DD3FC', 2.8);
      fillRoundRect(ctx, ix + 4, iy, iw - 8, ih - 12, 12, 'rgba(224, 242, 254, 0.72)', 'rgba(255, 255, 255, 0.92)', 2);
      drawSmallPadlock(ctx, cx, cy, 0.85);
    } else {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
      ctx.strokeStyle = isHover ? '#EF4444' : '#FACC15';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(cx, cy + 6, 44, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      var domeG = ctx.createRadialGradient(cx - 10, cy - 18, 4, cx, cy - 4, 42);
      domeG.addColorStop(0, 'rgba(255, 255, 255, 0.82)'); domeG.addColorStop(0.55, 'rgba(203, 213, 225, 0.52)'); domeG.addColorStop(1, 'rgba(100, 116, 139, 0.65)');
      ctx.fillStyle = domeG;
      ctx.beginPath(); ctx.arc(cx, cy + 4, 34, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.80)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy + 4, 27, Math.PI * 1.15, Math.PI * 1.48); ctx.stroke();
      drawGlossyCircle(ctx, cx, cy - 32, 6, '#FEF08A', '#B45309', 2);
      drawSmallPadlock(ctx, cx, cy - 4, 0.85);
    }
    ctx.restore();
  }

  // ==================== 5 CHAPTER LAYERED BACKGROUNDS ====================
  function drawChapterBackgroundStatic(ctx, chapter, quality, decor, terrain) {
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    var vp = (NS.Platform && NS.Platform.getViewportMetrics)
      ? NS.Platform.getViewportMetrics()
      : { viewLeft: 0, viewTop: 0, viewRight: W, viewBottom: H, viewW: W, viewH: H };
    decor = decor || {};
    var chCfg = Config.CHAPTERS[(chapter || 1) - 1] || Config.CHAPTERS[0];
    var bgKey = (terrain && terrain.bgKey) ? terrain.bgKey : chCfg.bgKey;
    var extBg = NS.Assets ? (NS.Assets.getLevelBg ? NS.Assets.getLevelBg(terrain && terrain.levelId, bgKey) : NS.Assets.getImage('bg', bgKey)) : null;
    if (extBg) {
      drawImageCover(ctx, extBg, vp.viewLeft - 16, vp.viewTop - 16, vp.viewW + 32, vp.viewH + 32);
      if (terrain && terrain.ambientTint) {
        ctx.fillStyle = terrain.ambientTint;
        ctx.fillRect(vp.viewLeft - 16, vp.viewTop - 16, vp.viewW + 32, vp.viewH + 32);
      }
      // Subtle focus mask: quiet vignette around edges so foreground units & enemies pop
      ctx.fillStyle = 'rgba(20, 10, 4, 0.20)';
      ctx.fillRect(vp.viewLeft - 16, vp.viewTop - 16, vp.viewW + 32, vp.viewH + 32);
      if (typeof ctx.createRadialGradient === 'function') {
        var focusG = getCachedRadialGradient(ctx, 'battle_focus_' + Math.round(vp.viewH), W * 0.5, H * 0.48, 120, W * 0.5, H * 0.48, Math.max(W, vp.viewH) * 0.72, [
          [0, 'rgba(255, 251, 235, 0.08)'],
          [0.62, 'rgba(24, 12, 6, 0.02)'],
          [1, 'rgba(18, 9, 4, 0.42)']
        ]);
        ctx.fillStyle = focusG;
        ctx.fillRect(vp.viewLeft - 16, vp.viewTop - 16, vp.viewW + 32, vp.viewH + 32);
      }
      return;
    }

    var colStarts = [43, 209, 375, 541];
    var colW = 166;
    var rowTop = 146;
    var rowStep = 140;

    if (chapter === 2) {
      // Chapter 2: Seamless 2.5D Stove & Cutting Board Checkerboard
      var g2 = ctx.createLinearGradient(0, 146, 0, 1130);
      g2.addColorStop(0, '#FFEDD5');
      g2.addColorStop(0.55, '#FEF3C7');
      g2.addColorStop(1, '#FDE68A');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);

      // Side kitchen counter trims
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(0, 146, 43, 980);
      ctx.fillRect(707, 146, 43, 980);

      // 4-column alternating warm wood & cream tile lanes
      for (var c2 = 0; c2 < 4; c2++) {
        for (var r2 = 0; r2 < 7; r2++) {
          var isAlt2 = (c2 + r2) % 2 === 0;
          ctx.fillStyle = isAlt2 ? 'rgba(255, 251, 235, 0.72)' : 'rgba(253, 230, 138, 0.56)';
          ctx.fillRect(colStarts[c2], rowTop + r2 * rowStep, colW, rowStep);
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(colStarts[c2], rowTop + r2 * rowStep, colW, rowStep);
        }
      }
      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.08)';
      ctx.lineWidth = 2;
      for (var wg = 0; wg < 4; wg++) {
        ctx.beginPath();
        ctx.moveTo(colStarts[wg] + 28, 160);
        ctx.lineTo(colStarts[wg] + 28, 1020);
        ctx.stroke();
      }
      // Side spice jars (pure props)
      fillRoundRect(ctx, 8, 290, 26, 56, 8, '#FCA5A5', OUTLINE, 2.5);
      fillRoundRect(ctx, 8, 366, 26, 56, 8, '#86EFAC', OUTLINE, 2.5);
      fillRoundRect(ctx, W - 36, 300, 28, 78, 10, '#CBD5E1', OUTLINE, 2.5);
    } else if (chapter === 3) {
      // Chapter 3: Seamless Dining Table Plaid Tablecloth
      var g3 = ctx.createLinearGradient(0, 146, 0, 1130);
      g3.addColorStop(0, '#FFFBEB');
      g3.addColorStop(1, '#FDE68A');
      ctx.fillStyle = g3;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, 146, 43, 980);
      ctx.fillRect(707, 146, 43, 980);
      ctx.fillStyle = 'rgba(255, 251, 235, 0.45)';
      ctx.fillRect(0, 146, 43, 980);
      ctx.fillRect(707, 146, 43, 980);

      for (var c3 = 0; c3 < 4; c3++) {
        for (var r3 = 0; r3 < 7; r3++) {
          var isAlt3 = (c3 + r3) % 2 === 0;
          ctx.fillStyle = isAlt3 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(254, 215, 170, 0.52)';
          ctx.fillRect(colStarts[c3], rowTop + r3 * rowStep, colW, rowStep);
        }
      }
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.1)';
      ctx.lineWidth = 6;
      for (var px3 = 43; px3 <= 707; px3 += colW) {
        ctx.beginPath(); ctx.moveTo(px3, 146); ctx.lineTo(px3, 1120); ctx.stroke();
      }
      // Top-right warm desk lamp glow
      var lampG = ctx.createRadialGradient(670, 175, 15, 670, 175, 280);
      lampG.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
      lampG.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = lampG;
      ctx.fillRect(350, 146, 400, 340);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(20, 340, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(W - 20, 420, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (chapter === 4) {
      // Chapter 4: Seamless Delivery Locker Night Tiles
      var g4 = ctx.createLinearGradient(0, 146, 0, 1130);
      g4.addColorStop(0, '#1E1B4B');
      g4.addColorStop(0.32, '#312E81');
      g4.addColorStop(1, '#3730A3');
      ctx.fillStyle = g4;
      ctx.fillRect(0, 0, W, H);

      // Crescent moon & stars at top
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath(); ctx.arc(654, 184, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath(); ctx.arc(665, 178, 20, 0, Math.PI * 2); ctx.fill();

      // Top 4 cartoon locker doors (pure shapes, no brand text)
      for (var lc = 0; lc < 4; lc++) {
        var lx4 = 52 + lc * 164;
        fillRoundRect(ctx, lx4, 156, 150, 48, 10, lc === 1 ? '#FACC15' : '#4F46E5', '#1E1B4B', 3);
        fillRoundRect(ctx, lx4 + 14, 168, 26, 8, 4, lc === 1 ? '#FEF9C3' : '#A5B4FC', null, 0);
        ctx.fillStyle = lc === 1 ? '#EF4444' : '#34D399';
        ctx.beginPath(); ctx.arc(lx4 + 132, 180, 5, 0, Math.PI * 2); ctx.fill();
      }

      // 4-column glowing pavement tiles extending seamlessly to bottom bar
      for (var c4 = 0; c4 < 4; c4++) {
        for (var r4 = 0; r4 < 7; r4++) {
          var isAlt4 = (c4 + r4) % 2 === 0;
          ctx.fillStyle = isAlt4 ? 'rgba(224, 231, 255, 0.22)' : 'rgba(165, 180, 252, 0.14)';
          ctx.fillRect(colStarts[c4], 210 + r4 * 130, colW, 130);
          ctx.strokeStyle = 'rgba(129, 140, 248, 0.28)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(colStarts[c4], 210 + r4 * 130, colW, 130);
        }
      }
    } else if (chapter === 5) {
      // Chapter 5: Seamless Late-Night Diner Hardwood Floor
      var g5 = ctx.createLinearGradient(0, 146, 0, 1130);
      g5.addColorStop(0, '#78350F');
      g5.addColorStop(0.5, '#92400E');
      g5.addColorStop(1, '#B45309');
      ctx.fillStyle = g5;
      ctx.fillRect(0, 0, W, H);

      // Alternating warm hardwood lane planks
      for (var c5 = 0; c5 < 4; c5++) {
        for (var r5 = 0; r5 < 7; r5++) {
          var isAlt5 = (c5 + r5) % 2 === 0;
          ctx.fillStyle = isAlt5 ? 'rgba(254, 243, 199, 0.36)' : 'rgba(253, 230, 138, 0.24)';
          ctx.fillRect(colStarts[c5], rowTop + r5 * rowStep, colW, rowStep);
          ctx.strokeStyle = 'rgba(120, 53, 15, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(colStarts[c5], rowTop + r5 * rowStep, colW, rowStep);
        }
      }

      // 3 warm paper lanterns & floor light pools
      var sway = 0;
      [140, 375, 610].forEach(function (lx) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
        ctx.beginPath(); ctx.ellipse(lx, 260, 88, 36, 0, 0, Math.PI * 2); ctx.fill();
        fillRoundRect(ctx, lx - 22 + sway, 154, 44, 52, 18, '#FBBF24', OUTLINE, 3);
        fillRoundRect(ctx, lx - 12 + sway, 150, 24, 8, 3, '#78350F', OUTLINE, 2);
      });
    } else {
      // Chapter 1: Seamless Fridge Interior (Frosted Glass 4-Column Checkerboard, NO sticky note)
      var g1 = ctx.createLinearGradient(0, 146, 0, 1130);
      g1.addColorStop(0, '#BAE6FD');
      g1.addColorStop(0.45, '#E0F2FE');
      g1.addColorStop(1, '#FEF3C7');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);

      // Side fridge inner walls
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.fillRect(0, 146, 43, 980);
      ctx.fillRect(707, 146, 43, 980);

      // Top fridge warm night-light radial glow
      var topGlow = ctx.createRadialGradient(375, 150, 20, 375, 220, 360);
      topGlow.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
      topGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 146, W, 360);

      // 4-column alternating frosted glass tiles
      for (var c1 = 0; c1 < 4; c1++) {
        for (var r1 = 0; r1 < 7; r1++) {
          var isAlt1 = (c1 + r1) % 2 === 0;
          ctx.fillStyle = isAlt1 ? 'rgba(255, 255, 255, 0.66)' : 'rgba(224, 242, 254, 0.58)';
          ctx.fillRect(colStarts[c1], rowTop + r1 * rowStep, colW, rowStep);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(colStarts[c1], rowTop + r1 * rowStep, colW, rowStep);
        }
      }

      // Subtle diagonal glass reflections
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(86, 360); ctx.lineTo(156, 230);
      ctx.moveTo(450, 520); ctx.lineTo(510, 410);
      ctx.stroke();
      ctx.restore();

      // Left edge Milk Carton + Jam Jar + Veggie Box (pure decorative props)
      fillRoundRect(ctx, 6, 258, 30, 70, 6, '#FFFFFF', OUTLINE, 2.5);
      fillRoundRect(ctx, 6, 274, 30, 24, 2, '#60A5FA', null, 0);
      fillRoundRect(ctx, 8, 356, 26, 46, 8, '#FCA5A5', OUTLINE, 2.5);
      fillRoundRect(ctx, 8, 350, 26, 10, 4, '#FDE047', OUTLINE, 2);
      fillRoundRect(ctx, 6, 440, 30, 66, 8, '#BBF7D0', OUTLINE, 2.5);

      // Right edge Egg Tray (pure decorative prop)
      fillRoundRect(ctx, W - 36, 280, 30, 102, 8, '#FEF3C7', OUTLINE, 2.5);
      [298, 328, 358].forEach(function (ey) {
        ctx.fillStyle = '#FFFBEB';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(W - 21, ey, 8, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });

      // Compact top-right thermometer badge
      fillRoundRect(ctx, W - 110, 154, 88, 38, 12, '#ECFEFF', '#0891B2', 2.5);
      drawStrokedText(ctx, '❄️ 4℃', W - 66, 173, 'bold 18px sans-serif', '#0E7490', null, 0);

      if (quality !== 'low') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        for (var m = 0; m < 5; m++) {
          var mx = ((m * 165) % (W - 60)) + 30;
          var my = 212 + (m % 2) * 8;
          ctx.beginPath(); ctx.ellipse(mx, my, 42, 12, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Equipped Decor subtle visual props
    if (decor.fridge_magnet > 0) {
      fillRoundRect(ctx, 20, 158, 34, 34, 10, '#F472B6', OUTLINE, 2.5);
      drawStrokedText(ctx, '★', 37, 175, 'bold 18px sans-serif', '#FEF08A', null, 0);
    }
    if (decor.lamp > 0) {
      var lGlow = ctx.createRadialGradient(690, 210, 10, 690, 210, 160);
      lGlow.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
      lGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = lGlow;
      ctx.fillRect(520, 146, 230, 220);
    }

    // Subtle Tyndall light beam
    if (quality !== 'low') {
      ctx.save();
      var beam = ctx.createLinearGradient(220, 146, 460, 680);
      beam.addColorStop(0, 'rgba(255, 251, 235, 0.22)');
      beam.addColorStop(1, 'rgba(255, 251, 235, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(140, 146); ctx.lineTo(420, 146); ctx.lineTo(590, 700); ctx.lineTo(240, 700);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  function getRoadTexKey(chapter) {
    if (chapter === 2 || chapter === 6) return 'road_tex_stove';
    if (chapter === 3 || chapter === 4 || chapter === 7) return 'road_tex_market';
    if (chapter === 5 || chapter === 8) return 'road_tex_izakaya';
    return 'road_tex_fridge';
  }

  function getOrBuildStageCache(chapter, quality, decor, levelId, terrain, extraKey) {
    var ch = chapter || 1;
    var q = quality || 'high';
    var lv = levelId || ch;
    decor = decor || {};
    var chCfg = Config.CHAPTERS[ch - 1] || Config.CHAPTERS[0];
    terrain = terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[ch]);
    var bgKey = (terrain && terrain.bgKey) ? terrain.bgKey : chCfg.bgKey;
    var hasBg = Boolean(NS.Assets && (NS.Assets.getLevelBg ? NS.Assets.getLevelBg(terrain && terrain.levelId, bgKey) : NS.Assets.getImage('bg', bgKey)));
    var hasRoadTex = Boolean(NS.Assets && NS.Assets.getImage('props', getRoadTexKey(ch)));
    var hasGate = Boolean(NS.Assets && NS.Assets.getImage('props', 'road_start_gate'));
    var propMask = 0;
    if (NS.Assets && terrain && terrain.obstacles) {
      var propMap = {
        milk: 'prop_milk', egg_tray: 'prop_egg', pot: 'prop_pot', bowl: 'prop_bowl',
        locker_post: 'prop_locker', barrel: 'prop_barrel', cheese_block: 'prop_cheese_block',
        soda_pack: 'prop_soda_pack', cake_box: 'prop_cake_box', cutting_board: 'prop_cutting_board',
        soy_jug: 'prop_soy_jug', ramen_pot: 'prop_ramen_pot',
        bbq_grill: 'prop_bbq_grill', beer_crate: 'prop_beer_crate', hotpot_cauldron: 'prop_hotpot_cauldron',
        ice_cooler: 'prop_ice_cooler', lantern_post: 'prop_lantern_post', spice_rack: 'prop_spice_rack'
      };
      for (var oi = 0; oi < terrain.obstacles.length; oi++) {
        var pk = propMap[terrain.obstacles[oi].type];
        if (pk && NS.Assets.getImage('props', pk)) propMask |= (1 << oi);
      }
    }
    var tileMask = 0;
    if (NS.Assets && terrain && terrain.specialTiles) {
      for (var ti = 0; ti < terrain.specialTiles.length; ti++) {
        if (NS.Assets.getImage('props', terrain.specialTiles[ti].type)) tileMask |= (1 << ti);
      }
    }
    var key = lv + '|' + ch + '|' + bgKey + '|' + ((terrain && terrain.visualStage) || 1) + '|' + ((terrain && terrain.ambientTint) || '') + '|' + ((terrain && terrain.name) || '') + '|' + q + '|' + (decor.fridge_magnet ? 1 : 0) + '|' + (decor.lamp ? 1 : 0) + '|' + (hasBg ? 1 : 0) + '|' + (hasRoadTex ? 1 : 0) + '|' + (hasGate ? 1 : 0) + '|' + propMask + '|' + tileMask + '|' + (extraKey || '');
    if (_stageCache.key === key && _stageCache.canvas) {
      _stageCacheStats.hits++;
      return _stageCache.canvas;
    }

    var off = _stageCache.canvas
      ? { canvas: _stageCache.canvas, ctx: _stageCache.ctx }
      : createStageOffscreen(Config.CANVAS.WIDTH, 1040);
    if (!off || !off.canvas || !off.ctx) return null;

    _stageCache.canvas = off.canvas;
    _stageCache.ctx = off.ctx;
    _stageCache.key = key;
    _stageCacheStats.builds++;

    var octx = off.ctx;
    octx.save();
    octx.clearRect(0, 0, Config.CANVAS.WIDTH, 1040);
    octx.translate(0, -140);
    drawTerrainStaticLayer(octx, ch, terrain);
    octx.restore();
    return _stageCache.canvas;
  }

  function getStageCacheStats() {
    return { builds: _stageCacheStats.builds, hits: _stageCacheStats.hits, key: _stageCache.key };
  }

  function drawTerrainStageLayer(ctx, chapter, time, quality, decor, levelId, terrain, extraKey) {
    var cached = getOrBuildStageCache(chapter, quality, decor, levelId, terrain, extraKey);
    if (cached) {
      ctx.drawImage(cached, 0, 140);
    }
    if (quality === 'high') {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      for (var dm = 0; dm < 8; dm++) {
        var dx = (dm * 97 + Math.sin(time * 0.8 + dm) * 28) % Config.CANVAS.WIDTH;
        var dy = 200 + ((dm * 73 + time * 14) % 480);
        ctx.beginPath(); ctx.arc(dx, dy, 2.2 + (dm % 2), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawChapterBackground(ctx, chapter, time, quality, decor, levelId, terrain, extraKey, worldOffsetY) {
    drawChapterBackgroundStatic(ctx, chapter, quality, decor, terrain);
    var cached = getOrBuildStageCache(chapter, quality, decor, levelId, terrain, extraKey);
    if (cached) {
      ctx.drawImage(cached, 0, 140 + (worldOffsetY || 0));
    }
    if (quality === 'high') {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      for (var dm = 0; dm < 8; dm++) {
        var dx = (dm * 97 + Math.sin(time * 0.8 + dm) * 28) % Config.CANVAS.WIDTH;
        var dy = 200 + ((dm * 73 + time * 14) % 480);
        ctx.beginPath(); ctx.arc(dx, dy, 2.2 + (dm % 2), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  // ==================== WOODEN PLATTER + 5 MINI SNACK ICONS ====================
  function drawMiniSnackIcon(ctx, idx, x, y, scale) {
    var snackKeys = ['snack_burger', 'snack_onigiri', 'snack_fries', 'snack_milktea', 'snack_baozi'];
    var extSnack = (NS.Assets && snackKeys[idx]) ? NS.Assets.getImage('snacks', snackKeys[idx]) : null;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale || 1, scale || 1);
    if (extSnack) {
      drawImageContain(ctx, extSnack, 0, 0, 50, 44);
      ctx.restore();
      return;
    }
    ctx.lineJoin = 'round';
    if (idx === 0) {
      // Mini burger
      fillRoundRect(ctx, -18, 2, 36, 12, 5, '#F59E0B', OUTLINE, 2.5);
      fillRoundRect(ctx, -20, -4, 40, 7, 3, '#4ADE80', OUTLINE, 2);
      ctx.fillStyle = '#FBBF24'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, -3, 18, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (idx === 1) {
      // Mini sushi
      fillRoundRect(ctx, -18, -10, 36, 22, 8, '#FFFFFF', OUTLINE, 2.5);
      fillRoundRect(ctx, -14, -14, 28, 10, 5, '#FB7185', OUTLINE, 2.5);
      fillRoundRect(ctx, -6, -10, 12, 22, 2, '#1F2937', null, 0);
    } else if (idx === 2) {
      // Mini fries
      [-9, -2, 5].forEach(function (fx) {
        fillRoundRect(ctx, fx, -18, 6, 16, 2, '#FACC15', OUTLINE, 2);
      });
      fillRoundRect(ctx, -14, -6, 28, 20, 5, '#EF4444', OUTLINE, 2.5);
    } else if (idx === 3) {
      // Mini milk tea
      fillRoundRect(ctx, -12, -12, 24, 26, 6, '#FDE68A', OUTLINE, 2.5);
      fillRoundRect(ctx, -10, -4, 20, 16, 4, '#D97706', null, 0);
      fillRoundRect(ctx, -14, -16, 28, 6, 3, '#FFFFFF', OUTLINE, 2);
    } else {
      // Mini dumpling
      ctx.fillStyle = '#FEF3C7'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 2, 20, 14, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 4, 20, 10, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSnackPlatter(ctx, snacks, time, chapter, dockTopY, vp) {
    var endTrayImg = NS.Assets ? NS.Assets.getImage('props', 'road_end_tray') : null;
    var snackLineY = (Config.LAYOUT && Config.LAYOUT.SNACK_LINE_Y) || 1052;
    var trayY = snackLineY - 18;
    var trayH = 108;
    ctx.save();
    if (typeof dockTopY === 'number' && dockTopY > trayY + trayH - 22) {
      var apronY = trayY + trayH - 22;
      var apronH = Math.max(0, dockTopY - apronY + 28);
      if (apronH > 0) {
        var apronX = -180;
        var apronW = 1110;
        if (vp && typeof vp.viewLeft === 'number' && typeof vp.viewW === 'number') {
          apronX = Math.min(apronX, vp.viewLeft - 60);
          apronW = Math.max(apronW, vp.viewW + 120);
        }
        var apG = getCachedLinearGradient(ctx, 'platter_apron_' + Math.round(apronY) + '_' + Math.round(apronH), 0, apronY, 0, apronY + apronH, [
          [0, '#5C3118'],
          [0.35, '#4A2611'],
          [1, '#32180A']
        ]);
        ctx.fillStyle = apG;
        ctx.fillRect(apronX, apronY, apronW, apronH);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
        ctx.fillRect(apronX, apronY, apronW, 4);
        ctx.fillStyle = 'rgba(255, 251, 235, 0.06)';
        for (var wy = apronY + 18; wy < apronY + apronH - 8; wy += 24) {
          ctx.fillRect(apronX, wy, apronW, 2);
        }
      }
    }
    if (endTrayImg) {
      ctx.drawImage(endTrayImg, 62, trayY, 626, trayH);
    } else {
      ctx.fillStyle = 'rgba(45, 22, 11, 0.24)';
      roundRectPath(ctx, 82, trayY + 20, 586, 82, 24);
      ctx.fill();
      var pGrad = getCachedLinearGradient(ctx, 'platter_' + (chapter === 4 ? '4' : 'd') + '_' + trayY, 0, trayY + 12, 0, trayY + 96, [
        [0, chapter === 4 ? '#C7D2FE' : '#FDE68A'],
        [1, chapter === 4 ? '#818CF8' : '#D97706']
      ]);
      fillRoundRect(ctx, 84, trayY + 12, 582, 78, 22, pGrad, 'rgba(120, 53, 15, 0.55)', 3);
      fillRoundRect(ctx, 94, trayY + 19, 562, 62, 16, chapter === 4 ? 'rgba(238, 242, 255, 0.88)' : '#FFFBEB', 'rgba(180, 83, 9, 0.28)', 2);
    }
    var intactPlatterCnt = 0;
    for (var ipc = 0; ipc < (snacks ? snacks.length : 0); ipc++) {
      if (snacks[ipc].state === 'intact') intactPlatterCnt++;
    }
    if (intactPlatterCnt > 0 && intactPlatterCnt <= 2) {
      var hbPulse = 0.5 + 0.5 * Math.sin((time || 0) * 5.2);
      ctx.strokeStyle = 'rgba(239, 68, 68, ' + (0.35 + hbPulse * 0.45).toFixed(2) + ')';
      ctx.lineWidth = 5;
      roundRectPath(ctx, 72, trayY + 6, 606, trayH - 12, 24);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(250, 204, 21, ' + (0.28 + hbPulse * 0.42).toFixed(2) + ')';
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, 76, trayY + 10, 598, trayH - 20, 21);
      ctx.stroke();
    }
    ctx.restore();

    var domeImg = NS.Assets ? NS.Assets.getImage('props', 'prop_snack_dome') : null;
    for (var i = 0; i < snacks.length; i++) {
      var sn = snacks[i];
      if (sn.state === 'intact') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(sn.x, sn.y + 2, 32, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawMiniSnackIcon(ctx, i, sn.x, sn.y - 2 + Math.sin(time * 3 + i) * 1.5, 0.98);
        if (domeImg) {
          ctx.save();
          ctx.globalAlpha = 0.86;
          drawImageContain(ctx, domeImg, sn.x, sn.y - 6, 70, 60);
          ctx.restore();
        } else {
          ctx.save();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(sn.x, sn.y + 2, 31, Math.PI, 0); ctx.stroke();
          ctx.restore();
        }
      } else if (sn.state === 'returning') {
        var rx = sn.returnFromX + (sn.x - sn.returnFromX) * sn.returnT;
        var ry = sn.returnFromY + (sn.y - sn.returnFromY) * sn.returnT - Math.sin(sn.returnT * Math.PI) * 100;
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.beginPath(); ctx.arc(rx, ry, 34, 0, Math.PI * 2); ctx.fill();
        drawMiniSnackIcon(ctx, i, rx, ry, 1.22);
        ctx.restore();
      } else {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = sn.state === 'carried' ? '#EF4444' : '#94A3B8';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(sn.x, sn.y + 2, 30, 20, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        if (sn.state === 'carried') {
          fillRoundRect(ctx, sn.x - 36, sn.y - 12, 72, 26, 10, 'rgba(42, 16, 10, 0.90)', '#FB7185', 2);
          drawStrokedText(ctx, '被叼走', sn.x, sn.y + 1, 'bold 17px sans-serif', '#FFE4E6', '#4C0519', 3.2);
        } else {
          fillRoundRect(ctx, sn.x - 30, sn.y - 11, 60, 24, 10, 'rgba(30, 14, 6, 0.72)', '#94A3B8', 1.6);
          drawStrokedText(ctx, '空盘', sn.x, sn.y + 1, 'bold 16px sans-serif', '#E2E8F0', '#1E293B', 2.4);
        }
      }
    }
  }

  var _gradWeakCache = (typeof WeakMap === 'function') ? new WeakMap() : null;
  function _getCtxGradMap(ctx) {
    if (!ctx || typeof ctx !== 'object') return null;
    if (_gradWeakCache) {
      var m = _gradWeakCache.get(ctx);
      if (!m) { m = {}; _gradWeakCache.set(ctx, m); }
      return m;
    }
    return null;
  }
  function getCachedLinearGradient(ctx, key, x0, y0, x1, y1, stops) {
    var map = _getCtxGradMap(ctx);
    if (map && map[key]) return map[key];
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    if (stops && g && typeof g.addColorStop === 'function') {
      for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    }
    if (map) {
      if (Object.keys(map).length > 160) _gradWeakCache.set(ctx, {});
      map[key] = g;
    }
    return g;
  }
  function getCachedRadialGradient(ctx, key, x0, y0, r0, x1, y1, r1, stops) {
    var map = _getCtxGradMap(ctx);
    if (map && map[key]) return map[key];
    var g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    if (stops && g && typeof g.addColorStop === 'function') {
      for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    }
    if (map) {
      if (Object.keys(map).length > 160) _gradWeakCache.set(ctx, {});
      map[key] = g;
    }
    return g;
  }

  function drawImageContain(ctx, img, cx, cy, maxW, maxH) {
    var iw = img.naturalWidth || img.width || maxW;
    var ih = img.naturalHeight || img.height || maxH;
    var ratio = Math.min(maxW / Math.max(1, iw), maxH / Math.max(1, ih));
    var dw = iw * ratio;
    var dh = ih * ratio;
    ctx.drawImage(img, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
  }

  function drawImageCover(ctx, img, x, y, w, h) {
    var iw = img.naturalWidth || img.width || w;
    var ih = img.naturalHeight || img.height || h;
    if (iw <= 0 || ih <= 0 || w <= 0 || h <= 0) return;
    var srcRatio = iw / ih;
    var dstRatio = w / h;
    var sx = 0, sy = 0, sw = iw, sh = ih;
    if (srcRatio > dstRatio) {
      sw = ih * dstRatio;
      sx = (iw - sw) * 0.5;
    } else if (srcRatio < dstRatio) {
      sh = iw / dstRatio;
      sy = (ih - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function drawAttackWeaponOverlay(ctx, id, anim, time) {
    if (!anim || !anim.attackAnim || anim.attackAnim <= 0) return;
    var dur = anim.attackDur || 0.34;
    var prog = Math.max(0, Math.min(1, (dur - anim.attackAnim) / dur));
    var aim = (anim.aimAngle !== undefined) ? anim.aimAngle : -Math.PI * 0.5;
    ctx.save();
    ctx.rotate(aim);
    if (id === 'food_01') {
      if (prog >= 0.22 && prog <= 0.72) {
        var wp = (prog - 0.22) / 0.50;
        var dist = 46 + wp * 32;
        var sideY = (anim.attackSide || 1) * 10;
        var windImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_punch_wind') : null;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - wp * 0.85);
        if (windImg) {
          drawImageContain(ctx, windImg, dist, sideY, 46 + wp * 14, 46 + wp * 14);
        } else {
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.arc(dist, sideY, 16 + wp * 6, -0.85, 0.85); ctx.stroke();
          ctx.strokeStyle = '#FB923C';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(dist - 6, sideY, 12 + wp * 4, -0.7, 0.7); ctx.stroke();
        }
        ctx.restore();
      }
    } else if (id === 'food_02') {
      var pull = prog < 0.30 ? (prog / 0.30) * 12 : 0;
      ctx.strokeStyle = '#D97706'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(16, 0, 20, -1.0, 1.0); ctx.stroke();
      ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(26, -17);
      ctx.lineTo(26 - pull, 0);
      ctx.lineTo(26, 17);
      ctx.stroke();
      if (prog < 0.34) {
        fillRoundRect(ctx, 14 - pull, -3, 24, 6, 2, '#FACC15', OUTLINE, 2);
      }
    } else if (id === 'food_03' || id === 'food_12') {
      if (prog >= 0.28 && prog <= 0.65) {
        var ringP = (prog - 0.28) / 0.37;
        ctx.globalAlpha = 1 - ringP;
        ctx.strokeStyle = id === 'food_12' ? '#A3E635' : '#FEF08A';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(32 + ringP * 14, 0, 6 + ringP * 5, 13 + ringP * 9, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (id === 'food_05' && prog >= 0.25 && prog <= 0.70) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.72)';
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.lineTo(48, -16); ctx.lineTo(48, 16); ctx.closePath(); ctx.fill();
    } else if (id === 'food_08' && prog >= 0.25 && prog <= 0.65) {
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(22, 0, 24, -1.1, 1.1); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSparkleStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || '#FEF08A';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.28, -r * 0.28);
    ctx.lineTo(r, 0);
    ctx.lineTo(r * 0.28, r * 0.28);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.28, r * 0.28);
    ctx.lineTo(-r, 0);
    ctx.lineTo(-r * 0.28, -r * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTierEvolutionBack(ctx, id, lv, time, quality) {
    if (lv < 2) return;
    var t = time || 0;
    ctx.save();
    // Flat ground perspective pedestal under feet (scaleY = 0.42, alpha <= 0.45, rot <= 0.6 rad/s, NO lighter!)
    ctx.translate(0, 24);
    ctx.scale(1, 0.42);
    if (quality === 'low') {
      ctx.strokeStyle = lv >= 5 ? '#FACC15' : (lv === 4 ? '#C084FC' : (lv === 3 ? '#38BDF8' : '#4ADE80'));
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, lv >= 5 ? 46 : 42, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      return;
    }
    if (lv === 2) {
      ctx.fillStyle = '#4ADE80';
      ctx.globalAlpha = 0.24;
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#86EFAC';
      ctx.globalAlpha = 0.40;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
    } else if (lv === 3) {
      ctx.fillStyle = '#38BDF8';
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(0, 0, 45, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(t * 0.45);
      ctx.strokeStyle = '#38BDF8';
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([16, 10]);
      ctx.beginPath(); ctx.arc(0, 0, 45, 0, Math.PI * 2); ctx.stroke();
    } else if (lv === 4) {
      ctx.fillStyle = '#C084FC';
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(t * 0.50);
      ctx.strokeStyle = '#C084FC';
      ctx.globalAlpha = 0.44;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#FACC15';
      ctx.globalAlpha = 0.40;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(0, 0, 39, 0, Math.PI * 2); ctx.stroke();
    } else {
      var breathe = 0.38 + 0.06 * Math.sin(t * 3);
      ctx.fillStyle = '#FACC15';
      ctx.globalAlpha = 0.24;
      ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(t * 0.55);
      ctx.strokeStyle = '#FACC15';
      ctx.globalAlpha = Math.min(0.45, breathe);
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#FEF08A';
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawTierEvolutionFront(ctx, id, lv, time) {
    // v17: All evolution effects live on the ground pedestal underneath the unit (no orbital stars blocking face).
    return;
  }

  // ==================== 18 Q-VERSION FOOD CHARACTERS ====================
  function drawFoodUnit(ctx, id, x, y, scale, level, time, animOrRecoil, showBadge, quality, overrideSkinId) {
    var lv = level || 1;
    var anim = (animOrRecoil && typeof animOrRecoil === 'object')
      ? animOrRecoil
      : { idlePhase: x * 0.02, attackAnim: animOrRecoil ? 0.20 : 0 };
    var skinId = overrideSkinId || anim.skinId || (NS.Storage && NS.Storage.getEquippedFoodSkin ? NS.Storage.getEquippedFoodSkin(id) : 'default');
    var extImg = NS.Assets && NS.Assets.getFoodImage ? NS.Assets.getFoodImage(id, lv, skinId) : (NS.Assets ? NS.Assets.getImage('foods', id) : null);
    var tierScales = [1.00, 1.07, 1.14, 1.20, 1.26];
    var tierScale = tierScales[Math.max(0, Math.min(4, lv - 1))];
    var s = (scale || 1) * tierScale;
    var tf = computeUnitTransform(anim, time, id);
    var sx = s * tf.scaleX;
    var sy = s * tf.scaleY;
    var shadowScale = Math.max(0.55, 1 + tf.offsetY * 0.008);
    var t = time || 0;
    var footY = y + 24 * s;
    var skinTheme = (skinId && skinId !== 'default' && Config.FOOD_SKIN_THEME_MAP) ? Config.FOOD_SKIN_THEME_MAP[skinId] : null;
    var isCollectorFood = Boolean(Config.COLLECTOR_SKIN_IDS && Config.COLLECTOR_SKIN_IDS[id]);

    // Ground contact shadow (warm-dark 0.34 for crisp figure-ground pop)
    ctx.save();
    ctx.fillStyle = 'rgba(45, 22, 11, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, footY + 4 * s, 38 * s * shadowScale, 14 * s * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ground layer: Tier pedestal & Skin aura strictly underneath feet (no lighter glare, no face overlap)
    ctx.save();
    ctx.translate(x, y + (footY - y));
    ctx.scale(s, s);
    ctx.translate(0, -24);
    if (skinTheme) {
      var auraImg = (skinTheme.auraKey && NS.Assets) ? NS.Assets.getImage('vfx', skinTheme.auraKey) : null;
      if (auraImg && quality !== 'low') {
        ctx.save();
        ctx.translate(0, 24);
        ctx.scale(1, 0.40);
        ctx.globalAlpha = 0.40;
        ctx.rotate(t * 0.45);
        drawImageContain(ctx, auraImg, 0, 0, 114, 114);
        ctx.restore();
      }
    }
    drawTierEvolutionBack(ctx, id, lv, t, quality);
    // Layer 1: Muzzle flash ground bounce (0.06s soft warm reflection on plate)
    if (anim && anim.muzzleFlash > 0.01 && quality !== 'low') {
      var mBounce = Math.min(1, anim.muzzleFlash / 0.06);
      ctx.save();
      ctx.translate(0, 24);
      ctx.scale(1, 0.42);
      ctx.globalAlpha = mBounce * 0.28;
      ctx.fillStyle = anim.muzzleColor || '#FACC15';
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Lv3/4/5 attack motion afterimages (subtle, behind unit)
    if (anim && anim.attackAnim > 0 && lv >= 3 && quality !== 'low') {
      var ghostCount = lv >= 4 ? 2 : 1;
      for (var gi = 1; gi <= ghostCount; gi++) {
        ctx.save();
        ctx.globalAlpha = lv >= 5 ? (0.22 / gi) : (0.16 / gi);
        ctx.translate(x + (tf.offsetX || 0) * (1 - gi * 0.45), footY + tf.offsetY * (1 - gi * 0.45));
        ctx.scale(sx * tf.facingDir, sy);
        ctx.translate(0, -24);
        if (extImg) drawImageContain(ctx, extImg, 0, -8, 106, 106);
        ctx.restore();
      }
    }

    // Pivot at bottom-center foot anchor so feet never float!
    ctx.save();
    ctx.translate(x + (tf.offsetX || 0), footY + tf.offsetY);
    ctx.rotate(tf.rotation);
    ctx.scale(sx * tf.facingDir, sy);
    ctx.translate(0, -24);

    if (extImg) {
      var foodDrawImg = (skinTheme && !isCollectorFood && skinTheme.tintColor)
        ? getTintedSkinSprite(extImg, 'food:' + id + ':' + lv, skinTheme.tintColor, 0.22)
        : extImg;
      drawImageContain(ctx, foodDrawImg, 0, -8, 106, 106);
      // Layer 1: 1-frame subtle directional warm rim light on muzzle side
      if (anim && anim.muzzleFlash > 0.045 && quality !== 'low') {
        ctx.save();
        ctx.strokeStyle = anim.muzzleColor || '#FEF08A';
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -8, 42, -0.75, 0.75);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      var expr = (anim && anim.expr) || ((anim && anim.attackAnim > 0) ? 'attack' : 'idle');
      var isAtk = expr === 'attack' || (anim && anim.attackAnim > 0);
      drawLimbs(ctx, '#FDE68A', t + x * 0.02, isAtk);

      if (id === 'food_01') {
        fillRoundRect(ctx, -28, 0, 56, 20, 10, '#EA580C', OUTLINE, 4.5);
        fillRoundRect(ctx, -31, -8, 62, 11, 5, '#78350F', OUTLINE, 4);
        // Wavy lettuce
        ctx.fillStyle = '#4ADE80'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-32, -10);
        for (var lx = -24; lx <= 32; lx += 12) {
          ctx.quadraticCurveTo(lx - 6, -18, lx, -10);
        }
        ctx.lineTo(30, -6); ctx.lineTo(-30, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Melted cheese corners
        ctx.fillStyle = '#FDE047'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-22, -8); ctx.lineTo(-10, 5); ctx.lineTo(2, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(18, 3); ctx.lineTo(26, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
        var bGrad = ctx.createRadialGradient(-10, -28, 4, 0, -14, 30);
        bGrad.addColorStop(0, '#FDE047'); bGrad.addColorStop(1, '#F59E0B');
        ctx.fillStyle = bGrad; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(0, -12, 29, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFBEB';
        [[-14, -27], [0, -33], [13, -26]].forEach(function (sd) {
          ctx.beginPath(); ctx.ellipse(sd[0], sd[1], 3.0, 1.8, 0.3, 0, Math.PI * 2); ctx.fill();
        });
        drawCuteEyes(ctx, 0, -19, 10, expr, t, x);
        // White naval captain cap with golden anchor badge
        fillRoundRect(ctx, -20, -45, 40, 14, 6, '#FFFFFF', OUTLINE, 3.5);
        fillRoundRect(ctx, -16, -34, 32, 6, 3, '#1E3A8A', OUTLINE, 2.5);
        drawGlossyCircle(ctx, 0, -39, 4.5, '#FEF08A', '#D97706', 2);
        // Red boxing gloves on both sides
        var punch = isAtk ? -6 : Math.sin(t * 5) * 2;
        drawGlossyCircle(ctx, -31, -2 + punch, 9, '#FCA5A5', '#DC2626', 3.2);
        drawGlossyCircle(ctx, 31, -2 - punch, 9, '#FCA5A5', '#DC2626', 3.2);
      } else if (id === 'food_02') {
        var friesX = [-18, -12, -6, 0, 6, 12, 18];
        for (var fi = 0; fi < friesX.length; fi++) {
          if (isAtk && fi === 3) continue;
          var fh = 24 + (fi % 3) * 4;
          fillRoundRect(ctx, friesX[fi] - 4, -18 - fh, 8, fh, 3, '#FACC15', OUTLINE, 3.2);
          fillRoundRect(ctx, friesX[fi] - 2, -16 - fh, 3, fh - 6, 1.5, '#FEF08A', null, 0);
        }
        var fGrad = ctx.createLinearGradient(-20, -18, 20, 22);
        fGrad.addColorStop(0, '#F87171'); fGrad.addColorStop(1, '#DC2626');
        ctx.fillStyle = fGrad; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(-25, -18); ctx.lineTo(25, -18); ctx.lineTo(18, 22); ctx.lineTo(-18, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Ranger red headband & golden fry bow
        fillRoundRect(ctx, -23, -22, 46, 7, 3, '#EF4444', OUTLINE, 2.5);
        ctx.strokeStyle = '#D97706'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(22, -2, 16, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
        ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(23, -17); ctx.lineTo(23, 13); ctx.stroke();
        drawCuteEyes(ctx, 0, 0, 9, expr, t, x);
      } else if (id === 'food_03') {
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(6, -18); ctx.lineTo(14, -42); ctx.stroke();
        ctx.fillStyle = '#F5F5F4'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(-22, -20); ctx.lineTo(22, -20); ctx.lineTo(17, 22); ctx.lineTo(-17, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
        var mGrad = ctx.createLinearGradient(0, -12, 0, 18);
        mGrad.addColorStop(0, '#F59E0B'); mGrad.addColorStop(1, '#B45309');
        ctx.fillStyle = mGrad; ctx.fillRect(-17, -12, 34, 30);
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-14, -10, 6, 26);
        ctx.fillStyle = '#292524';
        [-9, 0, 9].forEach(function (px) { ctx.beginPath(); ctx.arc(px, 14 + Math.sin(t * 4 + px) * 1.5, 4, 0, Math.PI * 2); ctx.fill(); });
        fillRoundRect(ctx, -24, -25, 48, 8, 4, '#FDE68A', OUTLINE, 4);
        // Side-mounted wooden boba cannon barrel
        ctx.save();
        ctx.translate(18, 2);
        ctx.rotate(-0.35);
        fillRoundRect(ctx, -4, -7, 24, 14, 5, '#B45309', OUTLINE, 3);
        fillRoundRect(ctx, 16, -9, 6, 18, 3, '#FACC15', OUTLINE, 2.5);
        ctx.restore();
        drawCuteEyes(ctx, 0, -2, 9, expr, t, x);
      } else if (id === 'food_04') {
        var bzGrad = ctx.createRadialGradient(-10, -10, 4, 0, 2, 32);
        bzGrad.addColorStop(0, '#FFFFFF'); bzGrad.addColorStop(1, '#FEF3C7');
        ctx.fillStyle = bzGrad; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.ellipse(0, 4, 29, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Purple starry wizard hat
        ctx.fillStyle = '#7C3AED'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-26, -12); ctx.lineTo(26, -12); ctx.lineTo(2, -46); ctx.closePath(); ctx.fill(); ctx.stroke();
        fillRoundRect(ctx, -28, -15, 56, 7, 3, '#FACC15', OUTLINE, 2.5);
        // Star wand on right
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(24, 12); ctx.lineTo(32, -16); ctx.stroke();
        drawGlossyCircle(ctx, 32, -18, 6, '#FEF08A', '#F59E0B', 2.5);
        drawCuteEyes(ctx, 0, 2, 9, expr, t, x);
      } else if (id === 'food_05') {
        fillRoundRect(ctx, -18, -16, 36, 40, 12, '#EF4444', OUTLINE, 4.5);
        fillRoundRect(ctx, -13, -12, 8, 28, 4, 'rgba(255,255,255,0.35)', null, 0);
        fillRoundRect(ctx, -12, -32, 24, 18, 6, '#DC2626', OUTLINE, 4);
        fillRoundRect(ctx, -14, -38, 28, 10, 4, '#FACC15', OUTLINE, 3.5);
        // Cool black comic sunglasses
        fillRoundRect(ctx, -16, -6, 14, 10, 3, '#18181B', OUTLINE, 2.5);
        fillRoundRect(ctx, 2, -6, 14, 10, 3, '#18181B', OUTLINE, 2.5);
        fillRoundRect(ctx, -2, -3, 4, 3, 1, '#18181B', null, 0);
      } else if (id === 'food_06') {
        // Waffle cone + crosshatch + dual scoops + wafer roll + blush
        ctx.fillStyle = '#F59E0B'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-19, -2); ctx.lineTo(19, -2); ctx.lineTo(0, 31); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#B45309'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-11, 5); ctx.lineTo(6, 19);
        ctx.moveTo(11, 5); ctx.lineTo(-6, 19);
        ctx.stroke();
        // Wafer stick
        ctx.save(); ctx.translate(16, -24); ctx.rotate(0.42);
        fillRoundRect(ctx, -4, -14, 8, 22, 3, '#D97706', OUTLINE, 2.5);
        ctx.restore();
        drawGlossyCircle(ctx, -10, -13, 16, '#E0F2FE', '#0284C7', 4);
        drawGlossyCircle(ctx, 10, -15, 15, '#FCE7F3', '#DB2777', 4);
        // Whipped cream top
        drawGlossyCircle(ctx, 0, -25, 8, '#FFFFFF', '#E2E8F0', 2.8);
        drawCuteEyes(ctx, 0, -12, 8, expr, t, x);
      } else if (id === 'food_07') {
        ctx.fillStyle = '#FDE047'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(-26, -24); ctx.lineTo(26, -24); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
        fillRoundRect(ctx, -28, -30, 56, 10, 5, '#D97706', OUTLINE, 3.5);
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.arc(-9, -8, 5, 0, Math.PI * 2); ctx.arc(10, -6, 4.5, 0, Math.PI * 2); ctx.fill();
        drawCuteEyes(ctx, 0, -10, 8, expr, t, x);
      } else if (id === 'food_08') {
        // Dual katanas
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-20, 6); ctx.lineTo(-34, -20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(34, -20); ctx.stroke();
        fillRoundRect(ctx, -24, -14, 48, 34, 12, '#FFFFFF', OUTLINE, 4.5);
        fillRoundRect(ctx, -24, -16, 48, 10, 4, '#EF4444', OUTLINE, 3.2);
        fillRoundRect(ctx, -24, 4, 48, 10, 2, '#1F2937', null, 0);
        // Salmon roe top
        ctx.fillStyle = '#FB923C';
        [-10, 0, 10].forEach(function (rx) {
          ctx.beginPath(); ctx.arc(rx, -19, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        drawCuteEyes(ctx, 0, -2, 9, expr, t, x);
      } else if (id === 'food_09') {
        [-13, 13].forEach(function (dx, di) {
          var dg = ctx.createRadialGradient(dx - 4, -4, 3, dx, 2, 18);
          dg.addColorStop(0, '#FFFBEB'); dg.addColorStop(1, '#FDE68A');
          ctx.fillStyle = dg; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.8;
          ctx.beginPath(); ctx.ellipse(dx, 3, 17, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Crimped dumpling pleats along top arc
          ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(dx, -9, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
          drawCuteEyes(ctx, dx, 1, 5, expr, t, x + di * 7);
        });
      } else if (id === 'food_10') {
        // Wavy golden noodle crown + narutomaki + chopsticks + crimson bowl
        ctx.strokeStyle = '#92400E'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(14, -18); ctx.lineTo(34, -36); ctx.moveTo(20, -14); ctx.lineTo(38, -28); ctx.stroke();
        fillRoundRect(ctx, -25, -24, 50, 19, 9, '#FACC15', OUTLINE, 3.8);
        drawGlossyCircle(ctx, -12, -23, 7, '#FFFFFF', '#FBCFE8', 2.5);
        ctx.fillStyle = '#EC4899';
        ctx.beginPath(); ctx.arc(-12, -23, 2.5, 0, Math.PI * 2); ctx.fill();
        var rGrad = ctx.createLinearGradient(0, -6, 0, 24);
        rGrad.addColorStop(0, '#EF4444'); rGrad.addColorStop(1, '#991B1B');
        ctx.fillStyle = rGrad; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.arc(0, -6, 27, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
        fillRoundRect(ctx, -27, -9, 54, 7, 3, '#FEF08A', OUTLINE, 2.8);
        drawCuteEyes(ctx, 0, 5, 8, expr, t, x);
      } else if (id === 'food_11') {
        // Two-tier princess cake with scalloped frosting drips & cherry tiara
        fillRoundRect(ctx, -25, -2, 50, 25, 10, '#F472B6', OUTLINE, 4.2);
        fillRoundRect(ctx, -25, -5, 50, 10, 5, '#FFF1F2', OUTLINE, 3);
        fillRoundRect(ctx, -18, -21, 36, 18, 8, '#FBCFE8', OUTLINE, 3.8);
        ctx.fillStyle = '#FACC15'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-10, -21); ctx.lineTo(-6, -30); ctx.lineTo(0, -24); ctx.lineTo(6, -30); ctx.lineTo(10, -21); ctx.closePath(); ctx.fill(); ctx.stroke();
        drawGlossyCircle(ctx, 0, -32, 6, '#FCA5A5', '#DC2626', 2.5);
        drawCuteEyes(ctx, 0, 9, 8, expr, t, x);
      } else {
        // Spiky Durian Cannon with wooden wheels & steampunk goggles
        drawGlossyCircle(ctx, 0, -4, 26, '#BEF264', '#65A30D', 4.5);
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5;
        for (var a = 0; a < 8; a++) {
          var ang = (a / 8) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(Math.cos(ang) * 22, -4 + Math.sin(ang) * 22); ctx.lineTo(Math.cos(ang) * 33, -4 + Math.sin(ang) * 33); ctx.stroke();
        }
        // Brass cannon barrel
        fillRoundRect(ctx, 10, -14, 24, 16, 5, '#D97706', OUTLINE, 3);
        fillRoundRect(ctx, 30, -16, 7, 20, 3, '#FACC15', OUTLINE, 2.5);
        // Wooden wheels
        drawGlossyCircle(ctx, -14, 22, 9, '#D97706', '#78350F', 3);
        drawGlossyCircle(ctx, 14, 22, 9, '#D97706', '#78350F', 3);
        // Steampunk goggles
        drawGlossyCircle(ctx, -8, -10, 8, '#7DD3FC', '#0284C7', 2.8);
        drawGlossyCircle(ctx, 8, -10, 8, '#7DD3FC', '#0284C7', 2.8);
      }

    }
    if (skinTheme && !isCollectorFood && skinTheme.accKey && NS.Assets) {
      var accImg = NS.Assets.getImage('skins', skinTheme.accKey);
      if (accImg) {
        drawImageContain(ctx, accImg, 0, -34, 72, 54);
      }
    }
    drawTierEvolutionFront(ctx, id, lv, t);
    drawAttackWeaponOverlay(ctx, id, anim, t);
    ctx.restore();

    if (showBadge !== false) {
      var bs = Math.min(1.16, scale || 1);
      var badgeColor = lv >= 5 ? '#F59E0B' : (lv === 4 ? '#C026D3' : (lv === 3 ? '#7C3AED' : (lv === 2 ? '#10B981' : '#3B82F6')));
      var badgeText = lv >= 5 ? '👑Lv5' : (lv === 4 ? '✦Lv4' : (lv === 3 ? '⚡Lv3' : 'Lv' + lv));
      var badgeW = lv >= 3 ? 64 : 50;
      var badgeY = y + 6 * bs;
      fillRoundRect(ctx, x + 8 * bs, badgeY, badgeW, 24, 9, badgeColor, OUTLINE, 2.8);
      drawStrokedText(ctx, badgeText, x + 8 * bs + badgeW * 0.5, badgeY + 12, 'bold 19px sans-serif', '#FFFFFF', TEXT_STROKE, 3);

      // v18: Ultra-slim hero foot skill charge bar (clear of character face, Lv badge, and slot buff tag)
      if (anim && typeof anim.skillMaxCd === 'number' && anim.skillMaxCd > 0) {
        var chargeRatio = Math.max(0, Math.min(1,
          typeof anim.skillChargeRatio === 'number'
            ? anim.skillChargeRatio
            : (1 - Math.max(0, anim.skillTimer || 0) / Math.max(0.1, anim.skillMaxCd))
        ));
        var castFlash = anim.skillCastFlash > 0 ? Math.min(1, anim.skillCastFlash / 0.55) : 0;
        if (castFlash > 0) {
          ctx.save();
          ctx.translate(x, footY + 4);
          ctx.scale(1, 0.42);
          ctx.globalAlpha = castFlash * 0.65;
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, 26 + (1 - castFlash) * 28, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        var barW = 58, barH = 9;
        var barX = Math.round(x - 29);
        var barY = Math.round(footY + 6);
        var readyPulse = chargeRatio >= 0.90 ? (0.5 + 0.5 * Math.sin(t * 10)) : 0;
        if (chargeRatio >= 0.90 && castFlash <= 0) {
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.30 * readyPulse;
          fillRoundRect(ctx, barX - 2, barY - 2, barW + 4, barH + 4, 6, '#FACC15', null, 0);
          ctx.restore();
        }
        fillRoundRect(ctx, barX, barY, barW, barH, 4.5, 'rgba(20, 9, 4, 0.90)', '#1C0D06', 2);
        roundRectPath(ctx, barX + 1, barY + 1, barW - 2, barH - 2, 3.5);
        ctx.strokeStyle = castFlash > 0 ? '#FEF08A' : (chargeRatio >= 0.90 ? '#FDE047' : '#D97706');
        ctx.lineWidth = 1;
        ctx.stroke();
        var effRatio = castFlash > 0 ? 1 : chargeRatio;
        var fillW = Math.round((barW - 4) * effRatio);
        if (fillW >= 2) {
          var barFill = castFlash > 0
            ? '#FFFBEB'
            : (chargeRatio >= 0.90 ? '#FACC15' : '#38BDF8');
          fillRoundRect(ctx, barX + 2, barY + 2, fillW, barH - 4, 2.5, barFill, null, 0);
          var sheenColor = castFlash > 0
            ? 'rgba(254, 240, 138, 0.92)'
            : (chargeRatio >= 0.90 ? ('rgba(254, 240, 138, ' + (0.50 + 0.40 * readyPulse).toFixed(2) + ')') : '#7DD3FC');
          ctx.fillStyle = sheenColor;
          ctx.fillRect(barX + 2.5, barY + 2, Math.max(1, fillW - 1), 2);
        }
      }
    }
  }

  // ==================== 12+ ENEMIES + BOSSES ====================
  function drawEnemy(ctx, e, time, overrideSkinId) {
    var skinId = overrideSkinId || e.skinId || (NS.Storage && NS.Storage.getEquippedEnemySkin ? NS.Storage.getEquippedEnemySkin(e.id) : 'default');
    var extImg = (NS.Assets && NS.Assets.getEnemyImage) ? NS.Assets.getEnemyImage(e.id, skinId) : (NS.Assets ? NS.Assets.getImage('enemies', e.id) : null);
    var wp = e.walkPhase || 0;
    var hop = e.flying ? Math.sin(wp * 1.4) * 6 : -Math.abs(Math.sin(wp)) * 8;
    var tilt = e.flying ? Math.sin(wp) * 0.08 : Math.sin(wp) * 0.14;
    var turnTilt = e.moveAngle !== undefined ? Math.max(-0.22, Math.min(0.22, Math.cos(e.moveAngle) * 0.18)) : 0;
    var popScale = (e.spawnPopTimer && e.spawnPopTimer > 0) ? (0.2 + 0.8 * (1 - e.spawnPopTimer / 0.25)) : 1.0;
    var sq = e.hitSquash > 0 ? Math.sin((e.hitSquash / 0.08) * Math.PI) : 0;
    var flat = (e.flatTimer && e.flatTimer > 0) ? Math.min(1, e.flatTimer / 0.25) : 0;
    var sx = (flat > 0 ? (1 + 0.45 * flat) : (1 + sq * 0.22)) * popScale;
    var sy = (flat > 0 ? (1 - 0.68 * flat) : (1 - sq * 0.22)) * popScale;
    var r = e.radius;
    var flash = e.hitFlash > 0;
    var joltX = e.hitJoltTimer > 0 ? (e.hitJoltX || 0) * Math.min(1, e.hitJoltTimer / 0.08) : 0;
    var joltY = e.hitJoltTimer > 0 ? (e.hitJoltY || 0) * Math.min(1, e.hitJoltTimer / 0.08) : 0;
    var shScale = Math.max(0.55, 1 + hop * 0.018) * popScale;
    var footY = e.y + r * 0.82;

    // Boss ground aura (flat perspective underneath feet, NO lighter glare, rot <= 0.5 rad/s)
    if (e.isBoss) {
      var bossAuraImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_boss_aura') : null;
      if (bossAuraImg) {
        ctx.save();
        ctx.globalAlpha = e.enraged ? 0.48 : 0.40;
        ctx.translate(e.x, footY);
        ctx.scale(1, 0.40);
        ctx.rotate((time || 0) * (e.enraged ? 0.50 : 0.35));
        drawImageContain(ctx, bossAuraImg, 0, 0, r * 3.0, r * 3.0);
        ctx.restore();
      }
    }

    // Dynamic ground contact shadow fading with hop height
    ctx.save();
    ctx.fillStyle = 'rgba(45, 22, 11, ' + (0.30 * shScale).toFixed(2) + ')';
    ctx.beginPath(); ctx.ellipse(e.x, footY, r * 0.94 * shScale, r * 0.36 * shScale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Bottom-center foot anchor pivot (1.25x enlarged for crisp mobile readability)
    ctx.save();
    ctx.translate(e.x + joltX, footY + hop + joltY);
    ctx.rotate(tilt + turnTilt);
    ctx.scale(sx * 1.25, sy * 1.25);
    ctx.translate(0, -r * 0.82);

    var eTheme = (skinId && skinId !== 'default' && e.id !== 'rat' && e.id !== 'elite_rat' && Config.ENEMY_SKIN_THEME_MAP)
      ? Config.ENEMY_SKIN_THEME_MAP[skinId]
      : null;

    if (extImg) {
      var eDrawImg = (eTheme && eTheme.color)
        ? getTintedSkinSprite(extImg, 'enemy:' + e.id, eTheme.color, 0.18)
        : extImg;
      var eoCol = (e.isBoss || e.isElite) ? '#991B1B' : '#2A0F08';
      var eoImg = getEnemyOutlineSprite(eDrawImg, 'eo:' + e.id + ':' + (skinId || 'default'), eoCol);
      if (eoImg) drawImageContain(ctx, eoImg, 0, -r * 0.1, r * 2.83, r * 2.83);
      drawImageContain(ctx, eDrawImg, 0, -r * 0.1, r * 2.4, r * 2.4);
      if (flash) {
        var silImg = getWhiteSilhouetteSprite(eDrawImg, 'enemy_sil:' + e.id + ':' + (skinId || 'default'));
        if (silImg) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.88, (e.hitFlash / (e.hitFlashMax || 0.06)) * 0.88);
          drawImageContain(ctx, silImg, 0, -r * 0.1, r * 2.4, r * 2.4);
          ctx.restore();
        }
      }
    } else {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      var cfg = Config.ENEMIES[e.id] || Config.ENEMIES.rat;
      var bodyColor = flash ? '#FFFFFF' : cfg.color;

      if (e.id === 'rat' || e.id === 'elite_rat' || e.id === 'boss_rat') {
        // Wagging pink tail
        ctx.strokeStyle = '#FDA4AF'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.3); ctx.quadraticCurveTo(-r * 1.3, Math.sin(time * 8) * 14, -r * 1.15, -r * 0.25); ctx.stroke();
        // Big ears with pink inner
        ctx.fillStyle = flash ? '#FFFFFF' : '#D1D5DB'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(-r * 0.58, -r * 0.58, r * 0.38, 0, Math.PI * 2); ctx.arc(r * 0.58, -r * 0.58, r * 0.38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FBCFE8';
        ctx.beginPath(); ctx.arc(-r * 0.58, -r * 0.58, r * 0.22, 0, Math.PI * 2); ctx.arc(r * 0.58, -r * 0.58, r * 0.22, 0, Math.PI * 2); ctx.fill();
        drawGlossyCircle(ctx, 0, 0, r * 0.88, flash ? '#FFFFFF' : '#D1D5DB', bodyColor, 4);
        // 3 whiskers per side
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.2;
        [-1, 1].forEach(function (side) {
          [-4, 2, 8].forEach(function (wy) {
            ctx.beginPath(); ctx.moveTo(side * r * 0.45, wy); ctx.lineTo(side * r * 1.05, wy + (wy - 2) * 0.5); ctx.stroke();
          });
        });
        // Cheese with holes
        ctx.fillStyle = '#FBBF24'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(4, 8); ctx.lineTo(r * 0.9, 14); ctx.lineTo(2, r * 0.72); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#D97706';
        ctx.beginPath(); ctx.arc(12, 16, 2.6, 0, Math.PI * 2); ctx.fill();
        if (e.isBoss) {
          ctx.fillStyle = '#FACC15'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(-20, -r * 0.72); ctx.lineTo(-12, -r * 1.12); ctx.lineTo(0, -r * 0.82); ctx.lineTo(12, -r * 1.12); ctx.lineTo(20, -r * 0.72); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        drawCuteEyes(ctx, 0, -2, r * 0.34, 'attack', time, e.uid);
      } else if (e.id === 'cat' || e.id === 'boss_cat') {
        ctx.fillStyle = bodyColor; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-r * 0.65, -r * 0.3); ctx.lineTo(-r * 0.5, -r * 0.95); ctx.lineTo(-r * 0.1, -r * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r * 0.65, -r * 0.3); ctx.lineTo(r * 0.5, -r * 0.95); ctx.lineTo(r * 0.1, -r * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
        drawGlossyCircle(ctx, 0, 0, r * 0.85, flash ? '#FFFFFF' : '#FED7AA', bodyColor, 4);
        drawCuteEyes(ctx, 0, -2, r * 0.34, true, time, e.uid);
      } else if (e.flying) {
        var wing = Math.sin(time * 28) * 6;
        ctx.fillStyle = 'rgba(224, 242, 254, 0.88)'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(-r * 0.85, -4 + wing, r * 0.58, r * 0.34, -0.35, 0, Math.PI * 2);
        ctx.ellipse(r * 0.85, -4 + wing, r * 0.58, r * 0.34, 0.35, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        drawGlossyCircle(ctx, 0, 0, r * 0.78, flash ? '#FFFFFF' : '#64748B', bodyColor, 4);
        drawCuteEyes(ctx, 0, -1, r * 0.32, true, time, e.uid);
      } else if (e.id === 'cockroach' || e.id === 'boss_cockroach' || e.id === 'beetle') {
        ctx.fillStyle = bodyColor; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.86, r * 0.96, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        fillRoundRect(ctx, -r * 0.5, -r * 0.95, r, r * 0.4, 6, cfg.accent, OUTLINE, 3);
        drawCuteEyes(ctx, 0, -2, r * 0.32, true, time, e.uid);
      } else {
        drawGlossyCircle(ctx, 0, 0, r * 0.86, flash ? '#FFFFFF' : cfg.accent, bodyColor, 4);
        if (e.isBoss) fillRoundRect(ctx, -20, -r * 0.95, 40, 16, 6, '#FACC15', OUTLINE, 3);
        drawCuteEyes(ctx, 0, -2, r * 0.32, true, time, e.uid);
      }
    }

    if (skinId && skinId !== 'default' && e.id !== 'rat' && e.id !== 'elite_rat') {
      var eTheme = Config.ENEMY_SKIN_THEME_MAP && Config.ENEMY_SKIN_THEME_MAP[skinId];
      var hatImg = (eTheme && eTheme.hatKey && NS.Assets) ? NS.Assets.getImage('skins', eTheme.hatKey) : null;
      if (hatImg) {
        drawImageContain(ctx, hatImg, 0, -r * 0.92, r * 1.6, r * 1.25);
      }
    }

    if (e.carryingSnackIdx >= 0) {
      drawMiniSnackIcon(ctx, e.carryingSnackIdx, 0, -r - 20, 0.85);
      var sweatImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_steal_sweat') : null;
      if (sweatImg) drawImageContain(ctx, sweatImg, r * 0.65, -r - 12 + Math.sin(time * 9) * 3, 28, 28);
    }
    if (e.freezeTimer > 0) fillRoundRect(ctx, -r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2, 14, 'rgba(56, 189, 248, 0.42)', '#BAE6FD', 3);
    if (e.burnTimer > 0) drawStrokedText(ctx, '🔥', r * 0.65, -r * 0.7, 'bold 20px sans-serif', '#F97316', null, 0);
    if (e.slowTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, r * 0.85, r * 1.05, r * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (e.stunTimer > 0) {
      var dizzyImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_status_dizzy') : null;
      if (dizzyImg) {
        ctx.save();
        ctx.translate(0, -r - 16);
        ctx.rotate(time * 5);
        drawImageContain(ctx, dizzyImg, 0, 0, 44, 28);
        ctx.restore();
      } else {
        drawStrokedText(ctx, '★ 晕 ★', 0, -r - 12, 'bold 18px sans-serif', '#FACC15', TEXT_STROKE, 3);
      }
    }

    ctx.restore();

    if (!e.isBoss && !e.hideHpBar) {
      var barW = Math.max(54, r * 2), barX = e.x - barW * 0.5, barY = e.y - r - 20;
      var barH = e.isElite ? 12 : 10;
      var hpRatio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
      var lagRatio = Math.max(hpRatio, Math.min(1, (e.lagHp !== undefined ? e.lagHp : e.hp) / Math.max(1, e.maxHp)));
      var shRatio = (e.shield > 0 && e.maxShield > 0) ? Math.min(1, e.shield / e.maxShield) : 0;
      ctx.fillStyle = '#2A1409';
      ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
      ctx.fillStyle = '#1F1109';
      ctx.fillRect(barX, barY, barW, barH);
      if (lagRatio > hpRatio + 0.01) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(barX + 1, barY + 1, Math.max(2, (barW - 2) * lagRatio), barH - 2);
      }
      if (hpRatio > 0) {
        ctx.fillStyle = e.isElite ? '#F97316' : '#EF4444';
        ctx.fillRect(barX + 1, barY + 1, Math.max(2, (barW - 2) * hpRatio), barH - 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(barX + 1, barY + 1, Math.max(2, (barW - 2) * hpRatio), 2);
      }
      if (shRatio > 0.01) {
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(barX + 1, barY + 1, Math.max(2, (barW - 2) * shRatio), 4);
      }
    }

    if (e.isFocused) {
      ctx.save();
      ctx.translate(e.x, e.y);
      var fRad = Math.max(30, r * 1.15);
      ctx.rotate((time || 0) * 2.8);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(0, 0, fRad, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(-fRad - 6, 0); ctx.lineTo(-fRad + 8, 0);
      ctx.moveTo(fRad - 8, 0); ctx.lineTo(fRad + 6, 0);
      ctx.moveTo(0, -fRad - 6); ctx.lineTo(0, -fRad + 8);
      ctx.moveTo(0, fRad - 8); ctx.lineTo(0, fRad + 6);
      ctx.stroke();
      ctx.restore();
      fillRoundRect(ctx, e.x - 38, e.y - r - 48, 76, 22, 9, '#991B1B', '#FEF08A', 2);
      drawStrokedText(ctx, '🎯 集火', e.x, e.y - r - 37, 'bold 16px sans-serif', '#FEF08A', '#2A0F08', 2.2);
    }

    if (e.chargeTimer > 0) {
      var cMax = Math.max(0.1, e.chargeMax || 2.2);
      var cRatio = Math.max(0, Math.min(1, 1 - e.chargeTimer / cMax));
      var cw = Math.max(96, r * 2.2);
      var cxBar = e.x - cw * 0.5;
      var cyBar = e.y - r - (e.isBoss ? 36 : 42);
      ctx.save();
      fillRoundRect(ctx, cxBar, cyBar, cw, 12, 5, '#1C0A06', '#FEF08A', 2);
      if (cRatio > 0.01) fillRoundRect(ctx, cxBar + 2, cyBar + 2, Math.max(4, (cw - 4) * cRatio), 8, 4, '#EF4444', null, 0);
      fillRoundRect(ctx, e.x - 86, cyBar - 26, 172, 22, 8, 'rgba(153, 27, 27, 0.94)', '#FEF08A', 2);
      drawStrokedText(ctx, '⚠️ 蓄力 · 拍锅铲!', e.x, cyBar - 15, 'bold 16px sans-serif', '#FEF08A', '#2A0F08', 2.2);
      ctx.restore();
    }
  }

  function drawHazardTelegraph(ctx, rect, tele, time) {
    if (!rect || !tele) return;
    var cx = rect.x + rect.w * 0.5;
    var cy = rect.y + rect.h * 0.5;
    var p = Math.max(0, Math.min(1, 1 - tele.timer / Math.max(0.1, tele.maxTimer || 1.5)));
    var pulse = 0.55 + 0.45 * Math.sin((time || 0) * 14);
    ctx.save();
    ctx.strokeStyle = tele.kind === 'web' ? 'rgba(192, 132, 252, ' + pulse.toFixed(2) + ')' : 'rgba(244, 63, 94, ' + pulse.toFixed(2) + ')';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.ellipse(cx, cy + 8, 46, 28, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = tele.kind === 'web' ? 'rgba(168, 85, 247, 0.22)' : 'rgba(239, 68, 68, 0.24)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 8, 44 * p, 26 * p, 0, 0, Math.PI * 2); ctx.fill();
    fillRoundRect(ctx, cx - 44, cy - 58, 88, 22, 9, '#991B1B', '#FEF08A', 2);
    drawStrokedText(ctx, '⚠️ 快拖走!', cx, cy - 47, 'bold 16px sans-serif', '#FEF08A', '#2A0F08', 2.2);
    ctx.restore();
  }

  function drawFleeingEnemy(ctx, fl, time) {
    var p = Math.max(0, Math.min(1, fl.timer / Math.max(0.01, fl.maxTimer || 0.32)));
    var alpha = Math.min(1, p * 1.4);
    var sc = 0.45 + 0.65 * p;
    var r = (fl.radius || 26);
    var eType = fl.type || fl.id || 'rat';
    var eImg = (NS.Assets && NS.Assets.getEnemyImage) ? NS.Assets.getEnemyImage(eType, 'default') : (NS.Assets ? NS.Assets.getImage('enemies', eType) : null);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(fl.x, fl.y);
    ctx.save();
    ctx.rotate(fl.angle || 0);
    ctx.scale(sc, sc);
    if (eImg) {
      drawImageContain(ctx, eImg, 0, 0, r * 2.4, r * 2.4);
    } else {
      drawGlossyCircle(ctx, 0, 0, r * 0.9, fl.color || '#64748B', '#334155', 3.5);
    }
    ctx.restore();

    // Comic impact star ticks (no muddy circle)
    for (var s = 0; s < 3; s++) {
      var ang = (time || 0) * 10 + (s * Math.PI * 2) / 3;
      drawSparkleStar(ctx, Math.cos(ang) * (r * sc + 10), Math.sin(ang) * (r * sc + 10) - 8, 6 * p + 2, s % 2 === 0 ? '#FACC15' : '#FB923C');
    }
    if (fl.line) drawStrokedText(ctx, fl.line, 0, -r - 36, 'bold 24px sans-serif', '#FCA5A5', TEXT_STROKE, 4);
    ctx.restore();
  }

  // ==================== ADDITIVE GLOWING VFX ====================
  function drawMuzzleFlash(ctx, x, y, progress, scale, elementColor) {
    var prog = Math.max(0, Math.min(1, progress || 0));
    var sc = scale || 1;
    var col = elementColor || '#F97316';
    ctx.save();
    if (prog < 0.30) {
      // Stage 1 (first 30%): crisp incandescent white core snap
      var coreR = 14 * sc * (1 - prog * 0.5);
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var ang = (i / 8) * Math.PI * 2;
        var rad = i % 2 === 0 ? coreR : coreR * 0.36;
        if (i === 0) ctx.moveTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
        else ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      // Stage 2 (last 70%): element-tinted fast scatter fade
      var sp = (prog - 0.30) / 0.70;
      var outR = (10 + sp * 14) * sc;
      ctx.globalAlpha = (1 - sp) * 0.72;
      ctx.fillStyle = col;
      ctx.beginPath();
      for (var j = 0; j < 6; j++) {
        var aj = (j / 6) * Math.PI * 2 + sp * 0.35;
        var rj = j % 2 === 0 ? outR : outR * 0.45;
        if (j === 0) ctx.moveTo(x + Math.cos(aj) * rj, y + Math.sin(aj) * rj);
        else ctx.lineTo(x + Math.cos(aj) * rj, y + Math.sin(aj) * rj);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawProjectileGlow(ctx, proj, quality) {
    if (quality === 'low') return;
    var clean = isCleanVfxMode();
    var rMult = clean ? 0.60 : 0.85;
    var aCap = clean ? 0.30 : 0.45;
    var ps = (proj.projScale || 1) * rMult;
    var glowCol = proj.skinTrailColor || (proj.projType === 'flame' ? '#EF4444' : (proj.projType === 'ice' || proj.projType === 'ice_jelly' ? '#38BDF8' : (proj.projType === 'boba' ? '#F59E0B' : (proj.projType === 'tofu' ? '#4ADE80' : '#FDE047'))));
    ctx.save();
    if (!clean) ctx.globalCompositeOperation = 'lighter';
    if (quality !== 'medium') {
      for (var i = 0; i < proj.trail.length; i++) {
        var pt = proj.trail[i];
        ctx.globalAlpha = Math.min(aCap, ((i + 1) / proj.trail.length) * (clean ? 0.24 : 0.36));
        ctx.fillStyle = glowCol;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (3.2 + i * 1.1) * Math.min(1.6, ps), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = aCap;
    ctx.fillStyle = glowCol;
    ctx.beginPath(); ctx.arc(proj.x, proj.y, 16 * ps, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawAdditiveEffects(ctx, effects) {
    var critBurstImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_crit_burst') : null;
    var clean = isCleanVfxMode();
    var burstScale = clean ? 0.65 : 0.90;
    ctx.save();
    if (!clean) ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < effects.length; i++) {
      var ef = effects[i];
      var prog = 1 - ef.timer / Math.max(0.01, ef.maxTimer);
      ctx.globalAlpha = Math.max(0, (1 - prog) * (clean ? 0.72 : 0.90));
      if (ef.type === 'vfx_sprite' && ef.additive) {
        var spImg = NS.Assets ? NS.Assets.getImage('vfx', ef.imgKey) : null;
        if (spImg) {
          var sSz = (ef.size || 48) * (0.76 + prog * 0.38) * (clean ? 0.85 : 1.0);
          drawImageContain(ctx, spImg, ef.x, ef.y, sSz, sSz);
        }
      } else if (ef.type === 'crit_burst') {
        var bRad = (ef.radius || 52) * burstScale;
        if (critBurstImg) {
          var bs = bRad * (0.7 + prog * 0.55);
          drawImageContain(ctx, critBurstImg, ef.x, ef.y, bs * 1.5, bs * 1.5);
        } else {
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.arc(ef.x, ef.y, 12 + prog * bRad, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (ef.type === 'impact_ring' || ef.type === 'merge_burst') {
        ctx.strokeStyle = ef.color || '#FACC15';
        ctx.lineWidth = ef.type === 'merge_burst' ? 6 : 3.5;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, 10 + prog * (ef.radius || 56) * (clean ? 0.82 : 1.0), 0, Math.PI * 2); ctx.stroke();
      } else if (ef.type === 'durian_boom' || ef.type === 'splash') {
        ctx.fillStyle = ef.type === 'durian_boom' ? '#84CC16' : '#FB923C';
        ctx.globalAlpha *= (clean ? 0.30 : 0.42);
        ctx.beginPath(); ctx.arc(ef.x, ef.y, (ef.radius || 75) * burstScale * (0.45 + prog * 0.55), 0, Math.PI * 2); ctx.fill();
      } else if (ef.type === 'magic_circle') {
        var mr = (ef.radius || 52) * (0.65 + prog * 0.35);
        ctx.strokeStyle = '#C084FC';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(ef.x, ef.y, mr, mr * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        for (var h1 = 0; h1 < 3; h1++) {
          var a1 = prog * 2 + (h1 * Math.PI * 2) / 3;
          var hx = ef.x + Math.cos(a1) * mr * 0.85, hy = ef.y + Math.sin(a1) * mr * 0.45;
          if (h1 === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.stroke();
      } else if (ef.type === 'slash_line') {
        ctx.save();
        ctx.translate(ef.x, ef.y);
        ctx.rotate(ef.angle || 0.5);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 7 * (1 - prog);
        ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(48, 0); ctx.stroke();
        ctx.restore();
      } else if (ef.type === 'noodle_whip') {
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 8 * (1 - prog * 0.6);
        ctx.lineCap = 'round';
        ctx.beginPath();
        var mx = (ef.x1 + ef.x2) * 0.5 + Math.sin(prog * 14) * 18;
        var my = (ef.y1 + ef.y2) * 0.5 - Math.cos(prog * 14) * 14;
        ctx.moveTo(ef.x1, ef.y1);
        ctx.quadraticCurveTo(mx, my, ef.x2, ef.y2);
        ctx.stroke();
      } else if (ef.type === 'heart_wave') {
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, 24 + prog * (ef.radius || 120), 0, Math.PI * 2); ctx.stroke();
      } else if (ef.type === 'tutorial_range_flash') {
        var tr = (ef.range || 240) * (0.65 + prog * 0.45);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 6 * (1 - prog * 0.5);
        ctx.beginPath(); ctx.arc(ef.x, ef.y, tr, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawWeatherParticles(ctx, weather, time, quality) {
    if (!weather || quality === 'low') return;
    var count = quality === 'medium' ? 8 : 14;
    var t = time || 0;
    ctx.save();
    for (var i = 0; i < count; i++) {
      var seed = i * 73.13;
      if (weather === 'snow' || weather === 'snowstorm') {
        var spd = weather === 'snowstorm' ? 95 : 48;
        var sx = (seed * 3.1 + t * (weather === 'snowstorm' ? 65 : 18) + Math.sin(t * 2 + i) * 18) % 750;
        var sy = 160 + ((seed * 5.7 + t * spd) % 860);
        ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 3 + i);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(sx, sy, weather === 'snowstorm' ? 3.5 : 2.8, 0, Math.PI * 2); ctx.fill();
      } else if (weather === 'rain' || weather === 'storm') {
        var rx = (seed * 4.3 + t * 50) % 750;
        var ry = 160 + ((seed * 7.1 + t * 340) % 860);
        ctx.globalAlpha = weather === 'storm' ? 0.48 : 0.34;
        ctx.strokeStyle = weather === 'storm' ? '#C4B5FD' : '#7DD3FC';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 18); ctx.stroke();
      } else if (weather === 'sparks' || weather === 'steam') {
        var fx = (seed * 2.9 + Math.sin(t * 1.8 + i) * 24) % 750;
        var fy = 1020 - ((seed * 4.1 + t * (weather === 'sparks' ? 68 : 42)) % 840);
        ctx.globalAlpha = 0.42 + 0.25 * Math.sin(t * 4 + i);
        ctx.fillStyle = weather === 'sparks' ? '#FB923C' : 'rgba(255,255,255,0.65)';
        ctx.beginPath(); ctx.arc(fx, fy, weather === 'sparks' ? 3.2 : 5.5, 0, Math.PI * 2); ctx.fill();
      } else if (weather === 'sakura' || weather === 'gold' || weather === 'neon') {
        var gx = (seed * 3.7 + Math.sin(t * 1.4 + i) * 26) % 750;
        var gy = 160 + ((seed * 5.3 + t * 44) % 860);
        ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 2.5 + i);
        ctx.fillStyle = weather === 'sakura' ? '#F9A8D4' : (weather === 'neon' ? (i % 2 === 0 ? '#22D3EE' : '#F472B6') : '#FACC15');
        ctx.beginPath(); ctx.arc(gx, gy, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawSpriteEffects(ctx, effects, passMode) {
    if (!effects || effects.length === 0) return;
    ctx.save();
    for (var i = 0; i < effects.length; i++) {
      var ef = effects[i];
      var match = passMode === 'ground'
        ? (ef.type === 'vfx_ground')
        : (ef.type === 'vfx_sprite' && !ef.additive);
      if (!match) continue;
      var prog = 1 - ef.timer / Math.max(0.01, ef.maxTimer);
      var img = NS.Assets ? NS.Assets.getImage('vfx', ef.imgKey) : null;
      if (!img) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, (1 - prog) * 1.25));
      var sc = passMode === 'ground' ? (0.9 + prog * 0.15) : (0.8 + Math.sin(Math.min(1, prog * 2) * Math.PI * 0.5) * 0.3);
      var sz = (ef.size || 44) * sc;
      drawImageContain(ctx, img, ef.x, ef.y, sz, sz);
    }
    ctx.restore();
  }

  function drawMiniBun(ctx, m, time) {
    var hop = -Math.abs(Math.sin(m.walkPhase || 0)) * 5;
    var extBun = NS.Assets ? NS.Assets.getImage('foods', 'minion_bun') : null;
    ctx.save();
    ctx.translate(m.x, m.y + hop);
    ctx.fillStyle = 'rgba(74, 44, 29, 0.2)';
    ctx.beginPath(); ctx.ellipse(0, 18, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    if (extBun) {
      drawImageContain(ctx, extBun, 0, -2, 42, 42);
    } else {
      drawGlossyCircle(ctx, 0, 0, 17, '#FFFFFF', '#FEF3C7', 3.5);
      drawCuteEyes(ctx, 0, -1, 5.5, 'attack', time, m.x);
    }
    fillRoundRect(ctx, -14, -24, 28, 5, 2, '#3B1F0E', null, 0);
    fillRoundRect(ctx, -13, -23, 26 * Math.max(0, m.hp / m.maxHp), 3, 1, '#22C55E', null, 0);
    ctx.restore();
  }

  function drawObstacleProp(ctx, ob, time) {
    var cx = ob.x;
    var cy = ob.y;
    var propMap = {
      milk: 'prop_milk', egg_tray: 'prop_egg', pot: 'prop_pot', bowl: 'prop_bowl',
      locker_post: 'prop_locker', barrel: 'prop_barrel', cheese_block: 'prop_cheese_block',
      soda_pack: 'prop_soda_pack', cake_box: 'prop_cake_box', cutting_board: 'prop_cutting_board',
      soy_jug: 'prop_soy_jug', ramen_pot: 'prop_ramen_pot',
      bbq_grill: 'prop_bbq_grill', beer_crate: 'prop_beer_crate', hotpot_cauldron: 'prop_hotpot_cauldron',
      ice_cooler: 'prop_ice_cooler', lantern_post: 'prop_lantern_post', spice_rack: 'prop_spice_rack'
    };
    var propKey = propMap[ob.type];
    var extProp = (NS.Assets && propKey) ? NS.Assets.getImage('props', propKey) : null;
    ctx.save();
    // Soft ground contact shadow
    ctx.fillStyle = 'rgba(74, 44, 29, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + ob.h * 0.42, ob.w * 0.46, ob.h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    if (extProp) {
      drawImageContain(ctx, extProp, cx, cy - 6, Math.max(96, ob.w * 1.12), Math.max(96, ob.h * 1.25));
      ctx.restore();
      return;
    }
    ctx.fillStyle = 'rgba(74, 44, 29, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + ob.h * 0.42, ob.w * 0.46, ob.h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    if (ob.type === 'milk') {
      // 2.5D Blue & white gable-top milk carton (pure vector, zero text)
      var mx = cx - 34, my = cy - 30;
      fillRoundRect(ctx, mx, my, 52, 68, 6, '#FFFFFF', OUTLINE, 3.5);
      // Right 3D shaded side
      ctx.fillStyle = '#DBEAFE'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(mx + 52, my); ctx.lineTo(mx + 70, my - 8); ctx.lineTo(mx + 70, my + 60); ctx.lineTo(mx + 52, my + 68);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Slanted gable roof
      ctx.fillStyle = '#60A5FA';
      ctx.beginPath();
      ctx.moveTo(mx, my); ctx.lineTo(mx + 26, my - 20); ctx.lineTo(mx + 52, my);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3B82F6';
      ctx.beginPath();
      ctx.moveTo(mx + 26, my - 20); ctx.lineTo(mx + 44, my - 26); ctx.lineTo(mx + 70, my - 8); ctx.lineTo(mx + 52, my);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Cap & blue waist band + white milk drop icon
      drawGlossyCircle(ctx, mx + 36, my - 15, 7, '#FFFFFF', '#2563EB', 2.5);
      fillRoundRect(ctx, mx + 3, my + 24, 46, 22, 3, '#3B82F6', null, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(mx + 26, my + 27);
      ctx.quadraticCurveTo(mx + 34, my + 38, mx + 26, my + 42);
      ctx.quadraticCurveTo(mx + 18, my + 38, mx + 26, my + 27);
      ctx.fill();
    } else if (ob.type === 'egg_tray') {
      // 2.5D Pulp egg tray with 4 plump eggs
      fillRoundRect(ctx, cx - 64, cy - 10, 128, 42, 14, '#D97706', OUTLINE, 3.5);
      fillRoundRect(ctx, cx - 60, cy - 18, 120, 34, 12, '#FDE68A', OUTLINE, 3);
      var eggOffsets = [-38, -13, 13, 38];
      for (var ei = 0; ei < eggOffsets.length; ei++) {
        var ex = cx + eggOffsets[ei];
        var ey = cy - 14;
        var eg = ctx.createRadialGradient(ex - 4, ey - 8, 2, ex, ey, 16);
        eg.addColorStop(0, '#FFFFFF');
        eg.addColorStop(1, ei % 2 === 0 ? '#FEF3C7' : '#FDBA74');
        ctx.fillStyle = eg;
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 13, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (ob.type === 'pot') {
      // 2.5D Stainless steel soup pot with glass lid, dual handles & steam
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx - 56, cy - 4, 14, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 56, cy - 4, 14, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      var potG = ctx.createLinearGradient(cx - 52, cy, cx + 52, cy);
      potG.addColorStop(0, '#94A3B8');
      potG.addColorStop(0.35, '#F1F5F9');
      potG.addColorStop(1, '#64748B');
      fillRoundRect(ctx, cx - 54, cy - 18, 108, 52, 20, potG, OUTLINE, 4);
      // Glass dome lid
      var lidG = ctx.createRadialGradient(cx - 16, cy - 34, 4, cx, cy - 18, 52);
      lidG.addColorStop(0, 'rgba(255,255,255,0.92)');
      lidG.addColorStop(1, 'rgba(186, 230, 253, 0.72)');
      ctx.fillStyle = lidG; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy - 14, 48, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      drawGlossyCircle(ctx, cx, cy - 64, 8, '#FEF08A', '#D97706', 3);
      // Rising steam puffs
      ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
      for (var sp = 0; sp < 3; sp++) {
        var syOff = ((time * 26 + sp * 18) % 44);
        ctx.beginPath();
        ctx.arc(cx - 18 + sp * 18 + Math.sin(time * 3 + sp) * 4, cy - 72 - syOff, 8 - syOff * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ob.type === 'bowl') {
      // 2.5D Ceramic bowl + wooden chopsticks
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 42, 0, Math.PI);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FB7185';
      ctx.beginPath(); ctx.ellipse(cx, cy - 6, 42, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#92400E'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 28, cy - 20); ctx.lineTo(cx + 38, cy - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 24, cy - 28); ctx.lineTo(cx + 36, cy - 12); ctx.stroke();
    } else if (ob.type === 'locker_post') {
      // 2.5D Insulated delivery thermal box (no text)
      fillRoundRect(ctx, cx - 44, cy - 26, 88, 62, 14, '#F59E0B', OUTLINE, 3.5);
      fillRoundRect(ctx, cx - 48, cy - 34, 96, 22, 10, '#FACC15', OUTLINE, 3.5);
      fillRoundRect(ctx, cx - 26, cy - 34, 10, 68, 3, '#1E293B', null, 0);
      fillRoundRect(ctx, cx + 16, cy - 34, 10, 68, 3, '#1E293B', null, 0);
      fillRoundRect(ctx, cx - 36, cy + 12, 72, 8, 4, '#FEF08A', null, 0);
    } else {
      // 2.5D Diner wooden sauce barrel
      fillRoundRect(ctx, cx - 38, cy - 32, 76, 70, 18, '#B45309', OUTLINE, 3.5);
      fillRoundRect(ctx, cx - 38, cy - 14, 76, 10, 3, '#64748B', OUTLINE, 2.5);
      fillRoundRect(ctx, cx - 38, cy + 12, 76, 10, 3, '#64748B', OUTLINE, 2.5);
      ctx.fillStyle = '#FDE68A'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy - 30, 36, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function traceSmoothRoadPath(ctx, pts, radius) {
    if (!pts || pts.length < 2) return;
    var rad = radius || 38;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length - 1; i++) {
      var prev = pts[i - 1];
      var cur = pts[i];
      var next = pts[i + 1];
      var dx1 = cur.x - prev.x, dy1 = cur.y - prev.y;
      var dx2 = next.x - cur.x, dy2 = next.y - cur.y;
      var len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
      var len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
      if (len1 < 1 || len2 < 1) {
        ctx.lineTo(cur.x, cur.y);
        continue;
      }
      var r = Math.min(rad, len1 * 0.45, len2 * 0.45);
      var sx = cur.x - (dx1 / len1) * r;
      var sy = cur.y - (dy1 / len1) * r;
      var ex = cur.x + (dx2 / len2) * r;
      var ey = cur.y + (dy2 / len2) * r;
      ctx.lineTo(sx, sy);
      ctx.quadraticCurveTo(cur.x, cur.y, ex, ey);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }

  function drawTerrainStaticLayer(ctx, chapter, terrain) {
    terrain = terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[chapter || 1]);
    if (!terrain) return;

    var roadStyles = {
      fridge: { shoulder: '#7DD3FC', fill: '#E0F2FE' },
      stove: { shoulder: '#FDBA74', fill: '#FFEDD5' },
      table: { shoulder: '#FDA4AF', fill: '#FFE4E6' },
      locker: { shoulder: '#818CF8', fill: '#312E81' },
      izakaya: { shoulder: '#F59E0B', fill: '#92400E' }
    };
    var rs = roadStyles[terrain.pathStyle] || roadStyles.fridge;
    var roadTexImg = NS.Assets ? NS.Assets.getImage('props', getRoadTexKey(chapter)) : null;
    var texPattern = null;
    if (roadTexImg && typeof ctx.createPattern === 'function') {
      try { texPattern = ctx.createPattern(roadTexImg, 'repeat'); } catch (e) { texPattern = null; }
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var isDualLane = terrain.lanes.length >= 2;
    for (var l = 0; l < terrain.lanes.length; l++) {
      var pts = terrain.lanes[l];
      if (!pts || pts.length < 2) continue;

      // (a) Ground warm-brown shadow (+6px Y)
      ctx.save();
      ctx.translate(0, 6);
      traceSmoothRoadPath(ctx, pts, 32);
      ctx.strokeStyle = 'rgba(30, 14, 6, 0.32)';
      ctx.lineWidth = 84;
      ctx.stroke();
      ctx.restore();

      // (b) High-contrast dark cocoa outer curb (#4A2511, 78) + chapter 3D shoulder (72)
      ctx.save();
      ctx.globalAlpha = 0.92;
      traceSmoothRoadPath(ctx, pts, 32);
      ctx.strokeStyle = '#4A2511';
      ctx.lineWidth = 78;
      ctx.stroke();
      ctx.globalAlpha = 0.88;
      traceSmoothRoadPath(ctx, pts, 32);
      ctx.strokeStyle = rs.shoulder;
      ctx.lineWidth = 72;
      ctx.stroke();
      ctx.restore();

      // (c) Mid road texture / gradient fill (60)
      ctx.save();
      ctx.globalAlpha = 0.92;
      traceSmoothRoadPath(ctx, pts, 32);
      ctx.strokeStyle = texPattern || rs.fill;
      ctx.lineWidth = 60;
      ctx.stroke();
      ctx.restore();

      // (d) Center inset dashed lane groove
      ctx.save();
      traceSmoothRoadPath(ctx, pts, 32);
      ctx.strokeStyle = 'rgba(42, 20, 8, 0.24)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 14]);
      ctx.stroke();
      // (e) Dual-lane visual distinction (main lane warm gold, secondary cyan/orange)
      if (isDualLane) {
        traceSmoothRoadPath(ctx, pts, 32);
        ctx.strokeStyle = l === 0 ? 'rgba(250, 204, 21, 0.62)' : (l === 1 ? 'rgba(56, 189, 248, 0.68)' : 'rgba(251, 146, 60, 0.68)');
        ctx.lineWidth = 4.5;
        ctx.setLineDash([10, 14]);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.restore();

    // Start gate(s), glowing destination ring & static obstacles
    var startGateImg = NS.Assets ? NS.Assets.getImage('props', 'road_start_gate') : null;
    var snackLineY = (Config.LAYOUT && Config.LAYOUT.SNACK_LINE_Y) || 1052;
    for (var sg = 0; sg < terrain.lanes.length; sg++) {
      var sPt = terrain.lanes[sg] && terrain.lanes[sg][0];
      if (sPt && startGateImg) drawImageContain(ctx, startGateImg, sPt.x, sPt.y - 10, 78, 72);
      var lPts = terrain.lanes[sg];
      var ePt = lPts && lPts[lPts.length - 1];
      if (ePt) {
        ctx.save();
        var eg = getCachedRadialGradient(ctx, 'end_ring_' + Math.round(ePt.x) + '_' + Math.round(snackLineY), ePt.x, snackLineY - 8, 8, ePt.x, snackLineY - 8, 56, [
          [0, 'rgba(254, 240, 138, 0.65)'],
          [0.55, 'rgba(251, 191, 36, 0.28)'],
          [1, 'rgba(251, 191, 36, 0)']
        ]);
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.ellipse(ePt.x, snackLineY - 8, 54, 24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(ePt.x, snackLineY - 8, 38, 16, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    for (var i = 0; i < terrain.obstacles.length; i++) {
      if (terrain.obstacles[i] && terrain.obstacles[i].breakable) continue;
      drawObstacleProp(ctx, terrain.obstacles[i], 0);
    }

    if (terrain.specialTiles && terrain.specialTiles.length > 0) {
      for (var stIdx = 0; stIdx < terrain.specialTiles.length; stIdx++) {
        var st = terrain.specialTiles[stIdx];
        var isTp = st.type === 'tile_teleport_a' || st.type === 'tile_teleport_b';
        var stImg = NS.Assets ? NS.Assets.getImage('props', st.type) : null;
        if (stImg) {
          ctx.save();
          ctx.globalAlpha = isTp ? 0.56 : 0.72;
          drawImageContain(ctx, stImg, st.x, st.y, st.w || 92, st.h || 74);
          ctx.restore();
        } else if (isTp) {
          ctx.save();
          ctx.fillStyle = st.type === 'tile_teleport_a' ? 'rgba(147, 51, 234, 0.24)' : 'rgba(14, 165, 233, 0.24)';
          ctx.beginPath(); ctx.ellipse(st.x, st.y, 38, 28, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else {
          var stCol = st.type === 'tile_frost_pad' ? 'rgba(56, 189, 248, 0.35)' :
            (st.type === 'tile_conveyor' ? 'rgba(34, 197, 94, 0.35)' : 'rgba(239, 68, 68, 0.35)');
          fillRoundRect(ctx, st.x - 42, st.y - 32, 84, 64, 14, stCol, '#FFFFFF', 2);
        }
      }
    }
  }

  function _sampleLanePoint(wps, prog) {
    var clamped = Math.max(0, Math.min(0.9999, prog));
    var segFloat = clamped * (wps.length - 1);
    var segIdx = Math.min(wps.length - 2, Math.floor(segFloat));
    var segT = segFloat - segIdx;
    return {
      x: wps[segIdx].x + (wps[segIdx + 1].x - wps[segIdx].x) * segT,
      y: wps[segIdx].y + (wps[segIdx + 1].y - wps[segIdx].y) * segT,
      ang: Math.atan2(wps[segIdx + 1].y - wps[segIdx].y, wps[segIdx + 1].x - wps[segIdx].x)
    };
  }

  function _strokeDoubleChevron(ctx, x, y, ang, outerColor, outerW, innerColor, innerW, sc) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    if (sc && sc !== 1) ctx.scale(sc, sc);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = outerW;
    ctx.beginPath();
    ctx.moveTo(-9, -7); ctx.lineTo(-1, 0); ctx.lineTo(-9, 7);
    ctx.moveTo(-1, -7); ctx.lineTo(7, 0); ctx.lineTo(-1, 7);
    ctx.stroke();
    ctx.strokeStyle = innerColor;
    ctx.lineWidth = innerW;
    ctx.beginPath();
    ctx.moveTo(-9, -7); ctx.lineTo(-1, 0); ctx.lineTo(-9, 7);
    ctx.moveTo(-1, -7); ctx.lineTo(7, 0); ctx.lineTo(-1, 7);
    ctx.stroke();
    ctx.restore();
  }

  function drawTerrainPathsAndObstacles(ctx, chapter, time, waveGuideTimer, quality, terrain) {
    terrain = terrain || (Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[chapter || 1]);
    if (!terrain) return;

    if (!_stageCache.canvas || !_stageCache.key) {
      drawTerrainStaticLayer(ctx, chapter, terrain);
    }

    var t = time || 0;
    var isLow = quality === 'low';
    var guideAlpha = (waveGuideTimer && waveGuideTimer > 0)
      ? Math.min(1, waveGuideTimer / 0.45) * Math.min(1, Math.max(0.25, (2.95 - waveGuideTimer) / 0.25))
      : 0;

    // 1. Always render lane arrows, gate alerts, and portals in ALL qualities (low/medium/high)
    ctx.save();
    var seenGates = {};
    var arrowCount = isLow ? 3 : 5;
    for (var l = 0; l < terrain.lanes.length; l++) {
      var wps = terrain.lanes[l];
      if (!wps || wps.length < 2) continue;

      // Spawn gate pulsing crimson alert ring & bouncing downward indicator
      var g0 = wps[0];
      var gk = Math.round(g0.x) + ',' + Math.round(g0.y);
      if (!seenGates[gk]) {
        seenGates[gk] = true;
        var gPulse = 0.5 + 0.5 * Math.sin(t * 4.5);
        ctx.save();
        ctx.fillStyle = 'rgba(220, 38, 38, ' + (0.22 + gPulse * 0.24).toFixed(2) + ')';
        ctx.strokeStyle = 'rgba(248, 113, 113, ' + (0.55 + gPulse * 0.40).toFixed(2) + ')';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(g0.x, g0.y + 8, 34 + gPulse * 5, 16 + gPulse * 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        var bobY = Math.sin(t * 5.5) * 3.5;
        drawStrokedText(ctx, '▼', g0.x, g0.y + 20 + bobY, 'bold 16px sans-serif', '#FEF08A', '#7F1D1D', 3);
        ctx.restore();
      }

      // High-contrast double-stroked '>>' directional chevrons
      var innerBaseAlpha = guideAlpha > 0 ? Math.min(0.98, 0.78 + guideAlpha * 0.20) : 0.78;
      var innerCol = l === 0
        ? ('rgba(254, 240, 138, ' + innerBaseAlpha.toFixed(3) + ')')
        : ('rgba(125, 211, 252, ' + innerBaseAlpha.toFixed(3) + ')');
      var outerCol = 'rgba(59, 26, 8, ' + Math.min(1, 0.85 + guideAlpha * 0.15).toFixed(3) + ')';
      for (var k = 0; k < arrowCount; k++) {
        var prog = (t * 0.44 + k / arrowCount) % 1;
        var sp = _sampleLanePoint(wps, prog);
        _strokeDoubleChevron(ctx, sp.x, sp.y, sp.ang, outerCol, guideAlpha > 0 ? 6.5 : 5.5, innerCol, guideAlpha > 0 ? 3.5 : 3.0, 1);
      }

      // Opening / Pre-wave bright orange-red comet sweep guide line
      if (waveGuideTimer && waveGuideTimer > 0) {
        var sweep = ((2.8 - waveGuideTimer) / 1.4) % 1;
        if (sweep < 0) sweep += 1;
        var trailDots = isLow ? 3 : 8;
        for (var td = trailDots; td >= 1; td--) {
          var tp = sweep - td * 0.032;
          if (tp < 0) continue;
          var tsp = _sampleLanePoint(wps, tp);
          var ratio = 1 - td / (trailDots + 1);
          ctx.save();
          ctx.globalAlpha = guideAlpha * ratio * 0.85;
          ctx.fillStyle = td <= 2 ? '#FEF08A' : (td <= 5 ? '#FB923C' : '#EF4444');
          ctx.beginPath(); ctx.arc(tsp.x, tsp.y, 4 + ratio * 6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        var headPt = _sampleLanePoint(wps, sweep);
        ctx.save();
        ctx.globalAlpha = Math.min(1, guideAlpha + 0.15);
        _strokeDoubleChevron(ctx, headPt.x, headPt.y, headPt.ang, '#7F1D1D', 7.5, '#FEF08A', 4.0, 1.35);
        ctx.restore();
      }
    }

    // 2. Teleport vortices + '入'/'出' rounded badges + dashed glowing energy arc (ALL qualities)
    if (terrain.specialTiles && terrain.specialTiles.length > 0) {
      var tpsA = [];
      var tpsB = [];
      for (var sti = 0; sti < terrain.specialTiles.length; sti++) {
        var st = terrain.specialTiles[sti];
        if (st.type === 'tile_teleport_a') tpsA.push(st);
        else if (st.type === 'tile_teleport_b') tpsB.push(st);
      }
      var drawVortex = function (px, py, isEntry) {
        ctx.save();
        ctx.translate(px, py);
        var vPulse = 0.92 + Math.sin(t * 5 + (isEntry ? 0 : 2.1)) * 0.08;
        ctx.scale(vPulse, vPulse * 0.78);
        ctx.fillStyle = isEntry ? 'rgba(147, 51, 234, 0.36)' : 'rgba(14, 165, 233, 0.36)';
        ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(t * (isEntry ? 2.4 : -2.4));
        ctx.strokeStyle = isEntry ? '#D8B4FE' : '#7DD3FC';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 10]);
        ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        // Crisp '入' / '出' top mini badge
        fillRoundRect(ctx, px - 14, py - 42, 28, 22, 7, isEntry ? '#7E22CE' : '#0284C7', isEntry ? '#FACC15' : '#E0F2FE', 2);
        drawStrokedText(ctx, isEntry ? '入' : '出', px, py - 31, 'bold 16px sans-serif', isEntry ? '#FEF08A' : '#FFFFFF', '#1E1B4B', 2.2);
      };
      var drawnB = {};
      for (var tai = 0; tai < tpsA.length; tai++) {
        var ta = tpsA[tai];
        var tb = null;
        for (var tbi = 0; tbi < tpsB.length; tbi++) {
          if (ta.pairId !== undefined && tpsB[tbi].pairId === ta.pairId) { tb = tpsB[tbi]; break; }
        }
        if (!tb && tpsB[tai]) tb = tpsB[tai];
        if (!tb && tpsB[0]) tb = tpsB[0];
        drawVortex(ta.x, ta.y, true);
        if (!tb) continue;
        drawnB[Math.round(tb.x) + ',' + Math.round(tb.y)] = true;
        drawVortex(tb.x, tb.y, false);
        var mxTp = (ta.x + tb.x) * 0.5 + (tb.y - ta.y) * 0.16;
        var myTp = (ta.y + tb.y) * 0.5 - (tb.x - ta.x) * 0.12 - 28;
        ctx.save();
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.42)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ta.x, ta.y);
        ctx.quadraticCurveTo(mxTp, myTp, tb.x, tb.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(233, 213, 255, 0.92)';
        ctx.lineWidth = 4.5;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -t * 44;
        ctx.beginPath();
        ctx.moveTo(ta.x, ta.y);
        ctx.quadraticCurveTo(mxTp, myTp, tb.x, tb.y);
        ctx.stroke();
        ctx.setLineDash([]);

        var orbCount = isLow ? 1 : 2;
        for (var oiTp = 0; oiTp < orbCount; oiTp++) {
          var pTp = (t * 0.7 + oiTp * 0.5) % 1;
          var invTp = 1 - pTp;
          var oxTp = invTp * invTp * ta.x + 2 * invTp * pTp * mxTp + pTp * pTp * tb.x;
          var oyTp = invTp * invTp * ta.y + 2 * invTp * pTp * myTp + pTp * pTp * tb.y;
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath(); ctx.arc(oxTp, oyTp, 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath(); ctx.arc(oxTp, oyTp, 3.2, 0, Math.PI * 2); ctx.fill();
        }

        var angTp = Math.atan2(tb.y - myTp, tb.x - mxTp);
        ctx.translate(tb.x, tb.y);
        ctx.rotate(angTp);
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-16, -9); ctx.lineTo(3, 0); ctx.lineTo(-16, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      for (var tbo = 0; tbo < tpsB.length; tbo++) {
        var bOnly = tpsB[tbo];
        var bk = Math.round(bOnly.x) + ',' + Math.round(bOnly.y);
        if (!drawnB[bk]) drawVortex(bOnly.x, bOnly.y, false);
      }
    }
    ctx.restore();
  }

  // v1.9.0: 《保卫萝卜》经典可拖动滑轨餐车金属轨道渲染
  function drawSliderRail(ctx, rail, time, hoverNodeIdx) {
    if (!rail || !rail.nodes || rail.nodes.length < 2) return;
    var g = Config.GRID;
    var pts = [];
    for (var i = 0; i < rail.nodes.length; i++) {
      pts.push({
        x: g.START_X + rail.nodes[i][1] * g.CELL_W + g.CELL_W * 0.5,
        y: g.START_Y + rail.nodes[i][0] * g.CELL_H + g.CELL_H * 0.58
      });
    }
    var p0 = pts[0];
    var pLast = pts[pts.length - 1];
    var t = time || 0;
    ctx.save();
    ctx.lineCap = 'round';
    // Metallic track shadow & outer steel casing
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y + 4); ctx.lineTo(pLast.x, pLast.y + 4); ctx.stroke();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pLast.x, pLast.y); ctx.stroke();

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pLast.x, pLast.y); ctx.stroke();

    // Glowing cyan energy slot down the middle
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pLast.x, pLast.y); ctx.stroke();

    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 10]);
    ctx.lineDashOffset = -t * 28;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pLast.x, pLast.y); ctx.stroke();
    ctx.setLineDash([]);

    // Circular stop sockets at every node
    for (var ni = 0; ni < pts.length; ni++) {
      var pt = pts[ni];
      var isAct = ni === rail.activeIndex;
      var isHov = ni === hoverNodeIdx;
      ctx.fillStyle = isAct ? '#38BDF8' : (isHov ? '#FACC15' : '#1E293B');
      ctx.strokeStyle = isAct ? '#FEF08A' : '#94A3B8';
      ctx.lineWidth = isAct ? 3.5 : 2.5;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, isAct ? 15 : 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (!isAct) {
        ctx.fillStyle = isHov ? '#FEF08A' : 'rgba(125, 211, 252, 0.72)';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTunnelArch(ctx, tunnel, time) {
    if (!tunnel) return;
    var w = tunnel.maxX - tunnel.minX;
    var h = tunnel.maxY - tunnel.minY;
    ctx.save();
    fillRoundRect(ctx, tunnel.minX, tunnel.minY, w, h, 18, '#312E81', OUTLINE, 4);
    fillRoundRect(ctx, tunnel.minX + 10, tunnel.minY + 8, w - 20, 22, 8, '#6366F1', null, 0);
    // Neon locker doors
    for (var d = 0; d < 3; d++) {
      fillRoundRect(ctx, tunnel.minX + 14 + d * ((w - 28) / 3), tunnel.minY + 34, (w - 36) / 3, h - 44, 8, '#4F46E5', '#A5B4FC', 2);
    }
    drawStrokedText(ctx, '⚡快递隧道', tunnel.cx, tunnel.cy + 10, 'bold 20px sans-serif', '#FEF08A', TEXT_STROKE, 3.5);
    ctx.restore();
  }

  function drawRangePreview(ctx, cx, cy, range, terrain, time, roleCfg) {
    if (!range) return;
    var t = time || 0;
    var rCol = (roleCfg && roleCfg.color) || '#38BDF8';
    ctx.save();
    if (terrain && terrain.pathCells) {
      var g = Config.GRID;
      for (var i = 0; i < terrain.pathCells.length; i++) {
        var r = terrain.pathCells[i][0], c = terrain.pathCells[i][1];
        var px = g.START_X + c * g.CELL_W + g.CELL_W * 0.5;
        var py = g.START_Y + r * g.CELL_H + g.CELL_H * 0.5;
        if (Math.hypot(px - cx, py - cy) <= range) {
          fillRoundRect(ctx, g.START_X + c * g.CELL_W + 4, g.START_Y + r * g.CELL_H + 4, g.CELL_W - 8, g.CELL_H - 8, 12, 'rgba(74, 222, 128, 0.24)', '#4ADE80', 2);
        }
      }
    }
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = rCol;
    ctx.beginPath(); ctx.arc(cx, cy, range, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.90;
    ctx.strokeStyle = roleCfg ? rCol : 'rgba(250, 204, 21, 0.88)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -t * 24;
    ctx.beginPath(); ctx.arc(cx, cy, range, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    if (roleCfg) {
      var pillText = roleCfg.name + ' · ' + roleCfg.passiveShort;
      ctx.font = 'bold 18px sans-serif';
      var pw = Math.min(440, Math.max(220, ctx.measureText(pillText).width + 30));
      var pxPill = Math.max(14, Math.min(736 - pw, cx - pw * 0.5));
      var pyPill = Math.min(930, cy + 46);
      fillRoundRect(ctx, pxPill, pyPill, pw, 34, 12, 'rgba(42, 22, 10, 0.92)', rCol, 2.5);
      drawStrokedText(ctx, pillText, pxPill + pw * 0.5, pyPill + 17, 'bold 18px sans-serif', '#FEF08A', null, 0);
    }
    ctx.restore();
  }

  function drawRampageBeams(ctx, flameBeams, laserBeams, time) {
    var fireTrailImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_fire_trail') : null;
    var arcImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_lightning_arc') : null;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var f = 0; f < flameBeams.length; f++) {
      var fb = flameBeams[f];
      var flicker = 0.85 + Math.sin(time * 28 + f) * 0.15;
      var hw = fb.width * 0.5 * flicker;
      var len = fb.length || 280;
      var ang = fb.angle !== undefined ? fb.angle : -Math.PI * 0.5;
      ctx.save();
      ctx.translate(fb.x, fb.y);
      ctx.rotate(ang);
      var fg = ctx.createLinearGradient(0, 0, len, 0);
      fg.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      fg.addColorStop(0.45, 'rgba(249, 115, 22, 0.80)');
      fg.addColorStop(1, 'rgba(239, 68, 68, 0.18)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(len, -hw);
      ctx.lineTo(len, hw);
      ctx.lineTo(0, 16);
      ctx.closePath();
      ctx.fill();
      if (fireTrailImg) {
        ctx.globalAlpha = 0.72;
        ctx.drawImage(fireTrailImg, 24, -hw * 0.95, len * 0.9, hw * 1.9);
      }
      ctx.restore();
    }
    for (var l = 0; l < laserBeams.length; l++) {
      var lb = laserBeams[l];
      var alpha = Math.max(0, lb.timer / lb.maxTimer);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(lb.x - lb.width * 0.5, 180, lb.width, lb.y - 180);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(lb.x - lb.width * 0.22, 180, lb.width * 0.44, lb.y - 180);
      if (arcImg) {
        ctx.drawImage(arcImg, lb.x - lb.width * 1.1, 180, lb.width * 2.2, Math.max(40, lb.y - 180));
      }
    }
    ctx.restore();
  }

  function drawAdditiveParticles(ctx, particles, isAdditivePass) {
    ctx.save();
    if (isAdditivePass) ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (Boolean(p.additive) !== Boolean(isAdditivePass)) continue;
      ctx.globalAlpha = Math.max(0, p.timer / Math.max(0.01, p.maxTimer));
      if (p.shape === 'star') {
        drawSparkleStar(ctx, p.x, p.y, p.size * 1.15, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBreakableProp(ctx, prop, time, isFocused) {
    if (!prop || prop.broken) return;
    var t = time || 0;
    var shakeX = prop.shakeTimer > 0 ? Math.sin(t * 60) * 4 : 0;
    var cx = prop.x + shakeX;
    var cy = prop.y;
    var pType = prop.type || 'breakable_egg';
    var badgeLabel = '+' + (prop.bountyGold || 80) + '金';
    var badgeBg = '#78350F';
    var badgeBorder = '#FACC15';
    var barColor = '#FACC15';
    ctx.save();
    ctx.fillStyle = 'rgba(74, 44, 29, 0.24)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 28, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
    if (pType === 'breakable_ice_cube') {
      badgeLabel = '解冻2级';
      badgeBg = '#0C4A6E';
      badgeBorder = '#7DD3FC';
      barColor = '#38BDF8';
      fillRoundRect(ctx, cx - 28, cy - 28, 56, 56, 14, 'rgba(186, 230, 253, 0.88)', '#0284C7', 3.5);
      fillRoundRect(ctx, cx - 20, cy - 20, 18, 18, 6, 'rgba(255, 255, 255, 0.72)', null, 0);
      drawStrokedText(ctx, '🧊', cx, cy + 2, 'bold 30px sans-serif', '#FFFFFF', '#0369A1', 2);
    } else if (pType === 'breakable_vault') {
      badgeLabel = '+' + (prop.bountyGold || 160) + '金';
      badgeBg = '#713F12';
      badgeBorder = '#FDE047';
      barColor = '#FACC15';
      var vaultPulse = 0.55 + 0.45 * Math.sin(t * 4.5);
      ctx.fillStyle = 'rgba(250, 204, 21, ' + (0.20 * vaultPulse + 0.08).toFixed(2) + ')';
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 38, 22, 0, 0, Math.PI * 2); ctx.fill();
      var chestImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_chest_gold') : null;
      if (chestImg) {
        drawImageContain(ctx, chestImg, cx, cy - 2, 74, 74);
      } else {
        fillRoundRect(ctx, cx - 28, cy - 20, 56, 44, 10, '#B45309', '#451A03', 3.5);
        fillRoundRect(ctx, cx - 30, cy - 26, 60, 18, 8, '#F59E0B', '#451A03', 3);
        fillRoundRect(ctx, cx - 8, cy - 10, 16, 16, 4, '#FEF08A', '#78350F', 2.2);
      }
    } else if (pType === 'breakable_spice_jar') {
      badgeLabel = '爆辣弹';
      badgeBg = '#7F1D1D';
      badgeBorder = '#FB923C';
      barColor = '#EF4444';
      fillRoundRect(ctx, cx - 24, cy - 22, 48, 48, 16, '#DC2626', '#450A0A', 3.5);
      fillRoundRect(ctx, cx - 16, cy - 30, 32, 12, 5, '#F59E0B', '#450A0A', 2.5);
      drawStrokedText(ctx, '🌶️', cx, cy + 4, 'bold 26px sans-serif', '#FEF08A', '#7F1D1D', 2);
    } else {
      var eggImg = NS.Assets ? NS.Assets.getImage('props', 'prop_breakable_egg') : null;
      if (eggImg) {
        drawImageContain(ctx, eggImg, cx, cy - 2, 74, 74);
      } else {
        drawGlossyCircle(ctx, cx, cy, 26, '#FEF3C7', '#D97706', 3.5);
      }
    }
    if (prop.hitFlash > 0) {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(cx, cy, 28, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (isFocused) {
      var fScale = 1 + Math.sin(t * 9) * 0.14;
      ctx.save();
      ctx.translate(cx, cy - 58);
      ctx.scale(fScale, fScale);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-24, 0); ctx.lineTo(-10, 0);
      ctx.moveTo(10, 0); ctx.lineTo(24, 0);
      ctx.moveTo(0, -24); ctx.lineTo(0, -10);
      ctx.moveTo(0, 10); ctx.lineTo(0, 24);
      ctx.stroke();
      drawStrokedText(ctx, '🎯', 0, 1, 'bold 22px sans-serif', '#FEF08A', '#7F1D1D', 2);
      ctx.restore();
    }
    var hpPct = Math.max(0, Math.min(1, prop.hp / Math.max(1, prop.maxHp)));
    fillRoundRect(ctx, cx - 28, cy - 42, 56, 8, 4, '#29150A', OUTLINE, 2);
    fillRoundRect(ctx, cx - 26, cy - 40, Math.max(4, 52 * hpPct), 4, 2, barColor, null, 0);
    // v1.10.0: 铭牌宽严格 88px (<= 90px < 102px 格宽)，去掉文字 pulse 缩放，相邻留空 >= 14px
    fillRoundRect(ctx, cx - 44, cy + 21, 88, 22, 8, badgeBg, badgeBorder, 2);
    drawStrokedText(ctx, badgeLabel, cx, cy + 32, 'bold 16px sans-serif', '#FEF08A', OUTLINE, 2.2);
    ctx.restore();
  }

  // ==================== CUSTOM PROJECTILES & PARTICLES ====================
  function drawProjectile(ctx, proj) {
    if (proj.trail.length > 0) {
      ctx.save();
      ctx.fillStyle = proj.skinTrailColor || (proj.projType === 'flame' ? '#EF4444' : (proj.projType === 'ice' ? '#38BDF8' : '#FDE047'));
      for (var i = 0; i < proj.trail.length; i++) {
        var pt = proj.trail[i];
        ctx.globalAlpha = ((i + 1) / proj.trail.length) * 0.35;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4 + i, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    var t = proj.projType;
    var lv = proj.unitLevel || 1;
    var ps = proj.projScale || 1;

    // Parabolic ground shadow for Durian shell
    if (t === 'durian' && proj.arcHeight > 0) {
      var ap = proj.arcProgress || 0;
      var elev = 4 * proj.arcHeight * ap * (1 - ap);
      ctx.save();
      ctx.fillStyle = 'rgba(45, 22, 11, 0.30)';
      ctx.beginPath();
      ctx.ellipse(proj.x, proj.y + 8, 16 * (1 - ap * 0.25), 6 * (1 - ap * 0.25), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(proj.x, proj.y - elev);
      ctx.rotate(proj.angle || 0);
      ctx.scale(ps, ps);
      var extDurianVfx = NS.Assets ? NS.Assets.getImage('vfx', 'proj_durian_bomb') : null;
      if (extDurianVfx) {
        drawImageContain(ctx, extDurianVfx, 0, 0, 44, 44);
      } else {
        drawGlossyCircle(ctx, 0, 0, 15, '#BEF264', '#65A30D', 3.5);
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
        for (var sp = 0; sp < 6; sp++) {
          var sa = (sp / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(Math.cos(sa) * 12, Math.sin(sa) * 12); ctx.lineTo(Math.cos(sa) * 20, Math.sin(sa) * 20); ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(proj.x, proj.y);
    var useFlight = (t === 'burger' || t === 'fries' || t === 'steam' || t === 'flame' || t === 'noodle' || t === 'sushi' || t === 'skewer' || t === 'ice_jelly' || t === 'oyster');
    ctx.rotate(useFlight ? (proj.flightAngle || 0) : (proj.angle || 0));
    if (useFlight) ctx.scale(ps * 1.22, ps * 0.82);
    else ctx.scale(ps, ps);
    ctx.lineJoin = 'round';

    var vfxMap = {
      burger: 'proj_punch_wave',
      fries: 'proj_fry_arrow',
      boba: 'proj_boba_pearl',
      flame: 'proj_flame_wave',
      ice: 'proj_ice_nova',
      pizza: 'proj_pizza_disc',
      sushi: 'proj_sushi_slash',
      dumpling: 'proj_dumpling_twin',
      noodle: 'proj_noodle_whip',
      durian: 'proj_durian_bomb',
      claw: 'proj_claw_snap',
      cold_noodle: 'proj_noodle_boom',
      skewer: 'proj_skewer_flame',
      tofu: 'proj_tofu_cloud',
      ice_jelly: 'proj_ice_shard',
      oyster: 'proj_oyster_beam'
    };
    var extVfx = (NS.Assets && vfxMap[t]) ? NS.Assets.getImage('vfx', vfxMap[t]) : null;
    if (extVfx) {
      drawImageContain(ctx, extVfx, 0, 0, t === 'pizza' ? 44 : 38, t === 'pizza' ? 32 : 38);
      ctx.restore();
      return;
    }

    if (t === 'burger') {
      // Half-moon comic punch shockwave arc
      ctx.strokeStyle = lv >= 5 ? '#FACC15' : '#EF4444';
      ctx.lineWidth = lv >= 3 ? 6 : 4.5;
      ctx.beginPath(); ctx.arc(0, 0, 14, -Math.PI * 0.42, Math.PI * 0.42); ctx.stroke();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(-4, 0, 10, -Math.PI * 0.35, Math.PI * 0.35); ctx.stroke();
    } else if (t === 'fries') {
      // Feathered golden fry arrow aligned to flightAngle
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-8, 0); ctx.stroke();
      fillRoundRect(ctx, -12, -3.5, 22, 7, 2.5, lv >= 5 ? '#FEF08A' : '#FACC15', OUTLINE, 2.2);
      ctx.fillStyle = '#EF4444';
      ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-18, -7); ctx.lineTo(-9, 0); ctx.lineTo(-18, 7); ctx.lineTo(-12, 3); ctx.closePath(); ctx.fill();
    } else if (t === 'boba') {
      drawGlossyCircle(ctx, 0, 0, 10, '#78350F', '#1C1917', 3);
    } else if (t === 'steam') {
      ctx.strokeStyle = '#FFFBEB'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 0, 14, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    } else if (t === 'flame') {
      ctx.fillStyle = '#EF4444'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-4, 0); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(2, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (t === 'ice') {
      ctx.strokeStyle = '#0284C7'; ctx.fillStyle = '#BAE6FD'; ctx.lineWidth = 2.5;
      for (var ic = 0; ic < 3; ic++) {
        ctx.save(); ctx.rotate((ic * Math.PI) / 3);
        fillRoundRect(ctx, -12, -2.5, 24, 5, 2, '#BAE6FD', '#0284C7', 2);
        ctx.restore();
      }
    } else if (t === 'pizza') {
      ctx.scale(1, 0.65);
      ctx.fillStyle = '#FDE047'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath(); ctx.arc(-5, -4, 3.2, 0, Math.PI * 2); ctx.arc(5, 3, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (t === 'sushi') {
      ctx.fillStyle = lv >= 3 ? '#38BDF8' : '#E2E8F0'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
      ctx.fillRect(-12, -3, 24, 6); ctx.fillRect(-3, -12, 6, 24);
      ctx.strokeRect(-12, -3, 24, 6);
    } else if (t === 'dumpling') {
      ctx.fillStyle = '#FEF3C7'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (t === 'noodle') {
      fillRoundRect(ctx, -14, -3, 28, 6, 3, '#FACC15', OUTLINE, 2.2);
    } else if (t === 'cake') {
      drawGlossyCircle(ctx, 0, 0, 9, '#FBCFE8', '#EC4899', 2.5);
    } else {
      drawGlossyCircle(ctx, 0, 0, 10, '#FEF08A', '#F59E0B', 2.8);
    }
    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.timer / p.maxTimer);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSunburst(ctx, cx, cy, radius, time, showParticles) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((time || 0) * 0.14);
    var rays = 16;
    for (var i = 0; i < rays; i++) {
      var a1 = (i / rays) * Math.PI * 2;
      var a2 = a1 + (Math.PI / rays);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.22)' : 'rgba(254, 240, 138, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    if (showParticles !== false) {
      for (var p = 0; p < 12; p++) {
        var px = (p * 67 + Math.sin((time || 0) + p) * 20) % 750;
        var py = 680 - (((time || 0) * (24 + (p % 4) * 8) + p * 55) % 620);
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = p % 2 === 0 ? '#FEF08A' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 3 + (p % 3) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawRedDot(ctx, x, y, time) {
    var pulse = 1 + Math.sin((time || 0) * 7) * 0.14;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawSpeechBubble(ctx, x, y, text, alpha, opts) {
    opts = opts || {};
    var maxWidth = opts.maxWidth || 230;
    var maxLines = opts.maxLines || 3;
    var font = opts.font || 'bold 20px sans-serif';
    var raw = String(text || '');

    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 1;
    ctx.font = font;

    var innerMaxW = Math.max(60, maxWidth - 28);
    var lines = wrapTextLines(ctx, raw, innerMaxW);
    if (lines.length === 0) lines.push('');
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var lastLine = lines[maxLines - 1];
      if (lastLine.length > 1) lines[maxLines - 1] = lastLine.slice(0, lastLine.length - 1) + '…';
    }

    var maxLineW = 0;
    for (var li = 0; li < lines.length; li++) {
      var lw = ctx.measureText(lines[li]).width;
      if (lw > maxLineW) maxLineW = lw;
    }

    var tw = Math.max(96, Math.min(maxWidth, maxLineW + 28));
    var lineH = 24;
    var bh = lines.length * lineH + 22;
    var bx = Math.max(16, Math.min(734 - tw, x - tw * 0.5));
    var minTop = (opts && opts.minTop !== undefined) ? opts.minTop : 16;
    var by = Math.max(minTop, y - bh);
    var tailX = Math.max(bx + 18, Math.min(bx + tw - 18, x));

    fillRoundRect(ctx, bx, by, tw, bh, 14, '#FFFFFF', OUTLINE, 3);
    // Tail triangle clamped safely inside bubble bottom edge
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tailX - 7, by + bh - 2);
    ctx.lineTo(tailX, by + bh + 9);
    ctx.lineTo(tailX + 7, by + bh - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    var textCenterX = bx + tw * 0.5;
    var firstLineY = by + 11 + lineH * 0.5;
    for (var j = 0; j < lines.length; j++) {
      drawStrokedText(ctx, lines[j], textCenterX, firstLineY + j * lineH, font, '#4A2C1D', null, 0);
    }
    ctx.restore();
    return { bx: bx, by: by, tw: tw, bh: bh, tailX: tailX, lines: lines };
  }

  function createOffscreenCanvas(w, h) {
    var api = NS.Platform ? NS.Platform.getMiniGameApi() : null;
    if (api && typeof api.createCanvas === 'function') {
      var mc = api.createCanvas();
      mc.width = w;
      mc.height = h;
      return mc;
    }
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      var dc = document.createElement('canvas');
      dc.width = w;
      dc.height = h;
      return dc;
    }
    return null;
  }

  function generateShareCard(summary, save) {
    var W = 540, H = 840;
    var canvas = createOffscreenCanvas(W, H);
    if (!canvas || typeof canvas.getContext !== 'function') {
      return { width: W, height: H, mock: true, summary: summary };
    }
    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#FFFBEB');
    grad.addColorStop(0.5, '#FEF3C7');
    grad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    drawSunburst(ctx, W * 0.5, 360, 420, 0.4, false);
    fillRoundRect(ctx, 18, 18, W - 36, H - 36, 26, null, OUTLINE, 6);

    fillRoundRect(ctx, 60, 42, W - 120, 96, 22, '#FEF08A', OUTLINE, 5);
    drawStrokedText(ctx, '别动我的夜宵', W * 0.5, 90, 'bold 44px sans-serif', '#F97316', TEXT_STROKE, 6);

    var modeTitle = summary.mode === 'rank_invite'
      ? ('主线第 ' + (summary.levelId || 1) + ' 关 · 无尽第 ' + (summary.waveReached || 0) + ' 波')
      : (summary.mode === 'endless'
        ? ('无尽守夜 · 第 ' + (summary.waveReached || 1) + ' 波')
        : ('守夜成功 · 第 ' + (summary.levelId || 1) + ' 关'));
    drawStrokedText(ctx, modeTitle, W * 0.5, 182, 'bold 28px sans-serif', '#16A34A', TEXT_STROKE, 4);

    var mvpId = summary.mvpFoodId || 'food_01';
    var mvpLv = summary.mvpFoodLevel || 1;
    var mvpCfg = Config.FOODS[mvpId] || Config.FOODS.food_01;
    drawFoodUnit(ctx, mvpId, W * 0.5, 345, 2.2, mvpLv, 0, false, true);
    drawStrokedText(ctx, '本局MVP：' + mvpCfg.name + ' (Lv.' + mvpLv + ')', W * 0.5, 465, 'bold 24px sans-serif', '#EA580C', null, 0);

    var titleList = ['深夜冰箱守护神', '老鼠克星', '锅气掌勺人', '夜宵保卫战神'];
    var equipped = (save && save.achievements && save.achievements.equippedTitle) || titleList[(summary.levelId || 1) % titleList.length];
    fillRoundRect(ctx, 120, 498, W - 240, 48, 18, '#7C3AED', OUTLINE, 3.5);
    drawStrokedText(ctx, '称号：' + equipped, W * 0.5, 522, 'bold 22px sans-serif', '#FEF08A', TEXT_STROKE, 3);

    fillRoundRect(ctx, 48, 574, W - 96, 152, 20, '#FFFFFF', OUTLINE, 4);
    drawStrokedText(ctx, '击退偷吃怪：' + (summary.kills || 0) + ' 只', W * 0.5, 616, 'bold 24px sans-serif', '#4A2C1D', null, 0);
    drawStrokedText(ctx, '累计合成：' + (summary.mergeCount || 0) + ' 次   |   最高连击：' + (summary.maxCombo || 0), W * 0.5, 662, 'bold 22px sans-serif', '#78350F', null, 0);
    drawStrokedText(ctx, '守住夜宵：' + (summary.intactSnacks || 5) + ' / 5 份', W * 0.5, 704, 'bold 22px sans-serif', '#16A34A', null, 0);

    drawStrokedText(ctx, summary.mode === 'rank_invite' ? '深夜守夜邀战书，敢来比守几波？' : '今晚夜宵我守住了，你能守几波？', W * 0.5, 774, 'bold 23px sans-serif', '#B45309', null, 0);
    return canvas;
  }

  function getBrothStats() {
    return { updates: _brothCache.updateCount, lastUpdateTime: _brothCache.lastUpdateTime };
  }

  function drawBoilingBrothOverlay(ctx, chapter, isFever, time, quality) {
    if (quality === 'low') return false;
    if (!(chapter === 2 || chapter === 5 || chapter === 8 || isFever)) return false;
    var t = time || 0;
    if (!_brothCache.canvas) {
      var off = createStageOffscreen(180, 180);
      if (!off) return false;
      _brothCache.canvas = off.canvas;
      _brothCache.ctx = off.ctx;
      _brothCache.lastUpdateTime = -1;
    }
    var bctx = _brothCache.ctx;
    if (_brothCache.lastUpdateTime < 0 || (t - _brothCache.lastUpdateTime) >= (1 / 15)) {
      _brothCache.lastUpdateTime = t;
      _brothCache.updateCount++;
      bctx.clearRect(0, 0, 180, 180);
      // Layer 1: Warm-red-gold color cycling base broth
      var bgG = bctx.createLinearGradient(0, 0, 180, 180);
      var shift = 0.5 + 0.5 * Math.sin(t * 2.2);
      bgG.addColorStop(0, isFever ? 'rgba(220, 38, 38, 0.42)' : 'rgba(234, 88, 12, 0.28)');
      bgG.addColorStop(0.5, 'rgba(249, 115, 22, ' + (0.24 + shift * 0.14).toFixed(2) + ')');
      bgG.addColorStop(1, 'rgba(250, 204, 21, 0.26)');
      bctx.fillStyle = bgG;
      bctx.fillRect(0, 0, 180, 180);
      // Layer 2: Flow drift bands
      bctx.fillStyle = 'rgba(253, 224, 71, 0.20)';
      for (var bd = 0; bd < 4; bd++) {
        var bx = (bd * 48 + Math.sin(t * 1.8 + bd) * 16) % 180;
        var by = (bd * 44 + t * 24) % 180;
        bctx.beginPath(); bctx.ellipse(bx, by, 34, 14, 0.35, 0, Math.PI * 2); bctx.fill();
      }
      // Layer 3: Edge heat glow rim
      bctx.strokeStyle = 'rgba(251, 146, 60, 0.42)';
      bctx.lineWidth = 6;
      bctx.strokeRect(3, 3, 174, 174);
      // Layer 4: Cooled spice crust flecks
      bctx.fillStyle = 'rgba(127, 29, 29, 0.24)';
      for (var cr = 0; cr < 5; cr++) {
        bctx.beginPath();
        bctx.arc((cr * 39 + 18) % 160, (cr * 53 + Math.cos(t + cr) * 12) % 160, 4 + (cr % 3), 0, Math.PI * 2);
        bctx.fill();
      }
      // Layer 5: Rising boiling broth bubbles
      for (var bb = 0; bb < 7; bb++) {
        var bbx = 16 + ((bb * 27 + Math.sin(t * 3 + bb) * 8) % 148);
        var bby = 170 - ((t * (28 + (bb % 3) * 10) + bb * 26) % 160);
        var bbr = 3.5 + ((bb * 2 + Math.sin(t * 5 + bb)) % 4);
        bctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
        bctx.lineWidth = 1.6;
        bctx.beginPath(); bctx.arc(bbx, bby, Math.max(2, bbr), 0, Math.PI * 2); bctx.stroke();
      }
      // Layer 6: Rising wok-hei sparks
      bctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
      for (var sp = 0; sp < 5; sp++) {
        var spx = 20 + ((sp * 37 + Math.sin(t * 4 + sp) * 14) % 140);
        var spy = 174 - ((t * 42 + sp * 34) % 170);
        bctx.beginPath(); bctx.arc(spx, spy, 1.8, 0, Math.PI * 2); bctx.fill();
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = isFever ? 0.42 : (chapter === 8 ? 0.28 : 0.20);
    // Tile along side & bottom broth edges without obscuring center lane units
    ctx.drawImage(_brothCache.canvas, 0, 168, 128, 760);
    ctx.drawImage(_brothCache.canvas, 622, 168, 128, 760);
    if (isFever) ctx.drawImage(_brothCache.canvas, 128, 932, 494, 84);
    ctx.restore();
    return true;
  }

  function drawRoadsideHerbs(ctx, terrain, enemies, time, quality, chapter) {
    if (quality === 'low' || !terrain || !terrain.lanes || terrain.lanes.length === 0) return;
    var t = time || 0;
    var pts = terrain.lanes[0];
    if (!pts || pts.length < 2) return;
    var ch = chapter || 0;
    var style = terrain.pathStyle || 'fridge';
    if (ch === 1) style = 'fridge';
    else if (ch === 2 || ch === 6) style = 'stove';
    else if (ch === 3) style = 'table';
    else if (ch === 4) style = 'locker';
    else if (ch >= 5) style = 'izakaya';

    ctx.save();
    var count = 0;
    for (var i = 0; i < pts.length - 1 && count < 12; i++) {
      var p0 = pts[i], p1 = pts[i + 1];
      for (var s = 0.25; s <= 0.75 && count < 12; s += 0.5) {
        var hx = p0.x + (p1.x - p0.x) * s + (count % 2 === 0 ? -52 : 52);
        var hy = p0.y + (p1.y - p0.y) * s;
        if (hx < 24 || hx > 726 || hy < 186 || hy > 1000) continue;
        var sway = Math.sin(t * 2.2 + count * 0.9) * 0.14;
        var pulse = 0.62 + 0.32 * Math.sin(t * 3.0 + count * 1.1);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(sway);
        ctx.globalAlpha = pulse;
        if (style === 'fridge') {
          // Pale-blue frost crystals & ice sparkles (NO green grass in the fridge!)
          ctx.fillStyle = count % 2 === 0 ? '#E0F2FE' : '#BAE6FD';
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -10); ctx.lineTo(3, -3); ctx.lineTo(10, 0); ctx.lineTo(3, 3);
          ctx.lineTo(0, 10); ctx.lineTo(-3, 3); ctx.lineTo(-10, 0); ctx.lineTo(-3, -3);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else if (style === 'stove') {
          // Warm tiny embers & chili flakes
          ctx.fillStyle = count % 2 === 0 ? '#FB923C' : '#EF4444';
          ctx.beginPath();
          ctx.ellipse(0, -Math.sin(t * 3.6 + count) * 3, 5, 3, 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath(); ctx.arc(0, -Math.sin(t * 3.6 + count) * 3, 1.8, 0, Math.PI * 2); ctx.fill();
        } else if (style === 'table') {
          // Crisp cream napkin corner accent
          ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
          ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(0, -7); ctx.lineTo(7, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (style === 'locker') {
          // Cool raindrop glints
          ctx.fillStyle = 'rgba(147, 197, 253, 0.78)';
          ctx.beginPath(); ctx.ellipse(0, 0, 4, 7, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath(); ctx.arc(-1, -2, 1.4, 0, Math.PI * 2); ctx.fill();
        } else {
          // Sakura petals / golden broth bubbles
          ctx.fillStyle = count % 2 === 0 ? 'rgba(251, 207, 232, 0.82)' : 'rgba(253, 230, 138, 0.76)';
          ctx.beginPath(); ctx.ellipse(0, 0, 6, 4, count * 0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        count++;
      }
    }
    ctx.restore();
  }

  function drawBattleForegroundDepth(ctx, chapter, time, quality) {
    if (quality === 'low') return;
    var t = time || 0;
    ctx.save();
    // Soft foreground corner warm lanterns / cool fridge mist for 2D near-plane occlusion depth
    var cornerCol = chapter === 1 ? 'rgba(224, 242, 254, 0.18)' : 'rgba(253, 224, 71, 0.14)';
    var fgKey = chapter === 1 ? 'ch1' : 'oth';
    var lg = getCachedRadialGradient(ctx, 'fg_lg_' + fgKey, 28, 176, 6, 28, 176, 120, [[0, cornerCol], [1, 'rgba(0, 0, 0, 0)']]);
    ctx.fillStyle = lg;
    ctx.fillRect(0, 146, 160, 160);
    var rg = getCachedRadialGradient(ctx, 'fg_rg_' + fgKey, 722, 176, 6, 722, 176, 120, [[0, cornerCol], [1, 'rgba(0, 0, 0, 0)']]);
    ctx.fillStyle = rg;
    ctx.fillRect(590, 146, 160, 160);
    // Subtle foreground rising steam wisps
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    for (var i = 0; i < 4; i++) {
      var sx = 90 + i * 190 + Math.sin(t * 0.9 + i) * 18;
      var sy = 960 - ((t * 22 + i * 95) % 240);
      ctx.beginPath(); ctx.ellipse(sx, sy, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawModelViewerStage(ctx, viewer, cx, cy, stageW, stageH, time, quality) {
    viewer = viewer || {};
    var yaw = viewer.yaw || 0;
    var zoom = viewer.zoom || 1.0;
    var t = time || 0;
    var safeStageW = Math.min(stageW, 424);
    var stageImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_wardrobe_stage') : null;
    if (stageImg) ctx.drawImage(stageImg, cx - safeStageW * 0.5, cy - stageH * 0.5, safeStageW, stageH);
    else fillRoundRect(ctx, cx - safeStageW * 0.5, cy - stageH * 0.5, safeStageW, stageH, 20, '#29150A', '#D97706', 4);

    // Top spotlight cone
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var cone = ctx.createRadialGradient(cx, cy - 30, 12, cx, cy + 20, 175);
    cone.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
    cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.arc(cx, cy + 10, 175, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 2.5D Rosewood Turntable Pedestal (strictly <= 380px inside scroll columns)
    var baseY = cy + stageH * 0.25;
    var ttImg = NS.Assets ? NS.Assets.getImage('ui', 'ui_3d_turntable') : null;
    var ttW = Math.min(350, safeStageW - 44);
    ctx.save();
    ctx.translate(cx, baseY);
    if (ttImg) {
      drawImageContain(ctx, ttImg, 0, 10, ttW, 86);
    } else {
      ctx.fillStyle = '#4A2812'; ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 12, 114, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Turntable angle tick ring
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 8, 92, 24, 0, yaw * 0.35 - 0.9, yaw * 0.35 + 0.9);
    ctx.stroke();
    // Dynamic offset contact shadow
    var shadowOffX = -yaw * 14;
    ctx.fillStyle = 'rgba(18, 8, 3, 0.45)';
    ctx.beginPath(); ctx.ellipse(shadowOffX, 4, 48 * zoom, 15 * zoom, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Pseudo-3D perspective model transform
    var scaleX = Math.max(0.88, Math.cos(yaw * 0.44));
    var modelCy = cy + 6;
    ctx.save();
    ctx.translate(cx, modelCy);
    if (typeof ctx.transform === 'function') {
      ctx.transform(1, yaw * 0.06, 0, 1, 0, 0);
    } else {
      ctx.rotate(yaw * 0.04);
    }
    ctx.scale(scaleX * zoom, zoom);
    ctx.translate(-cx, -modelCy);

    var isAtk = viewer.animMode === 'attack' || (viewer.previewAnim && viewer.previewAnim > 0);
    var atkVal = viewer.animMode === 'attack' ? ((t % 0.65) < 0.34 ? (0.34 - (t % 0.65)) : 0) : (viewer.previewAnim || 0);
    if (viewer.kind === 'enemy') {
      var info = (Config.ENEMIES && Config.ENEMIES[viewer.id]) || {};
      drawEnemy(ctx, {
        id: viewer.id, x: cx, y: modelCy - 6,
        radius: info.isBoss ? 44 : 34,
        walkPhase: isAtk ? t * 8 : t * 3.5,
        flying: info.flying, isBoss: info.isBoss,
        hideHpBar: true, hp: 100, maxHp: 100, shield: 0,
        carryingSnackIdx: -1, hitSquash: isAtk ? 0.10 : 0,
        skinId: viewer.skinId || 'default'
      }, t, viewer.skinId || 'default');
    } else {
      drawFoodUnit(ctx, viewer.id || 'food_01', cx, modelCy, 1.48, viewer.previewLv || 1, t, {
        idlePhase: 0, attackAnim: atkVal, attackDur: 0.34,
        aimAngle: -Math.PI * 0.5 + yaw * 0.35,
        skinId: viewer.skinId || 'default'
      }, false, quality || 'high', viewer.skinId || 'default');
    }
    ctx.restore();

    // Sweeping specular sheen reacting to yaw
    if (quality !== 'low') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.22;
      var sheenX = cx + yaw * 48;
      var sheenG = ctx.createLinearGradient(sheenX - 28, modelCy - 70, sheenX + 28, modelCy + 50);
      sheenG.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheenG.addColorStop(0.5, 'rgba(255, 251, 235, 0.85)');
      sheenG.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenG;
      ctx.beginPath(); ctx.ellipse(sheenX, modelCy - 10, 44 * zoom, 62 * zoom, 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // ==================== CONCEPT-ART COMMERCIAL COMPONENTS ====================
  function drawChefMascot(ctx, cx, cy, time) {
    var bob = Math.sin((time || 0) * 2.6) * 3;
    var extChef = NS.Assets ? NS.Assets.getImage('ui', 'chef_girl') : null;
    if (extChef) {
      ctx.save();
      ctx.translate(cx, cy + bob);
      var breath = 1 + Math.sin((time || 0) * 3.1) * 0.025;
      ctx.scale(breath, 2 - breath);
      drawImageContain(ctx, extChef, 0, -14, 110, 180);
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.lineJoin = 'round';
    // Mint twin buns hair
    drawGlossyCircle(ctx, -40, -28, 18, '#A7F3D0', '#34D399', 3.5);
    drawGlossyCircle(ctx, 40, -28, 18, '#A7F3D0', '#34D399', 3.5);
    drawGlossyCircle(ctx, 0, -24, 34, '#D1FAE5', '#6EE7B7', 3.5);
    // White chef hat
    fillRoundRect(ctx, -26, -68, 52, 24, 10, '#FFFFFF', OUTLINE, 3.2);
    fillRoundRect(ctx, -22, -48, 44, 10, 4, '#F8FAFC', OUTLINE, 2.8);
    // Cute face & big sparkling eyes
    drawGlossyCircle(ctx, 0, -16, 26, '#FFF1F2', '#FDE68A', 3.2);
    drawCuteEyes(ctx, 0, -16, 10, 'victory', time, 3);
    // Apron body & orange bow
    fillRoundRect(ctx, -26, 8, 52, 46, 12, '#FFFFFF', OUTLINE, 3.5);
    fillRoundRect(ctx, -18, 18, 36, 32, 8, '#FFFBEB', '#F59E0B', 2);
    drawGlossyCircle(ctx, 0, 12, 6, '#FDBA74', '#EA580C', 2.5);
    // Waving hand
    var wave = Math.sin((time || 0) * 6) * 0.25;
    ctx.save();
    ctx.translate(32, 18);
    ctx.rotate(wave);
    drawGlossyCircle(ctx, 8, -10, 8, '#FFE4E6', '#FDBA74', 2.8);
    ctx.restore();
    ctx.restore();
  }

  function drawChalkboard(ctx, x, y, w, h, title, valueText) {
    ctx.save();
    // Wooden easel legs
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 22, y + h - 4); ctx.lineTo(x + 10, y + h + 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - 22, y + h - 4); ctx.lineTo(x + w - 10, y + h + 24); ctx.stroke();
    // Frame & chalkboard face
    fillRoundRect(ctx, x, y, w, h, 14, '#92400E', OUTLINE, 4);
    fillRoundRect(ctx, x + 9, y + 9, w - 18, h - 18, 8, '#1E293B', '#475569', 2);
    drawStrokedText(ctx, title || '暴击伤害', x + w * 0.5, y + h * 0.36, 'bold 20px sans-serif', '#E2E8F0', null, 0);
    drawStrokedText(ctx, valueText || '+6%', x + w * 0.5, y + h * 0.68, 'bold 28px sans-serif', '#FACC15', null, 0);
    ctx.restore();
  }

  function drawWoodShelfTier(ctx, x, y, w, h) {
    ctx.save();
    fillRoundRect(ctx, x, y + h - 4, w, 14, 6, 'rgba(45, 22, 11, 0.32)', null, 0);
    var g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#B45309');
    g.addColorStop(0.65, '#92400E');
    g.addColorStop(1, '#78350F');
    fillRoundRect(ctx, x, y, w, h, 12, g, OUTLINE, 3.5);
    fillRoundRect(ctx, x + 10, y + 4, w - 20, 6, 3, 'rgba(254, 243, 199, 0.25)', null, 0);
    ctx.restore();
  }

  function drawCeramicBowl(ctx, cx, cy, scale) {
    var s = scale || 1;
    var extBowl = NS.Assets ? NS.Assets.getImage('ui', 'bowl_base') : null;
    if (extBowl) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      drawImageContain(ctx, extBowl, 0, 2, 108, 62);
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(45, 22, 11, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 18, 44, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#A8A29E'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 6, 42, 16, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E7E5E4';
    ctx.beginPath(); ctx.ellipse(0, 4, 42, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#78716C';
    ctx.beginPath(); ctx.ellipse(0, 5, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawGreedyCatMascot(ctx, cx, cy, scale, time) {
    var s = scale || 1;
    var bob = Math.sin((time || 0) * 3.8) * 3;
    var extCat = NS.Assets ? NS.Assets.getImage('ui', 'greedy_cat') : null;
    if (extCat) {
      ctx.save();
      ctx.translate(cx, cy + bob);
      var tilt = Math.sin((time || 0) * 2.4) * 0.04;
      ctx.rotate(tilt);
      ctx.scale(s, s);
      drawImageContain(ctx, extCat, 0, -10, 148, 148);
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Ears with pink inner triangles
    ctx.fillStyle = '#FDBA74'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-34, -18); ctx.lineTo(-42, -54); ctx.lineTo(-12, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -18); ctx.lineTo(42, -54); ctx.lineTo(12, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FDA4AF';
    ctx.beginPath(); ctx.moveTo(-32, -24); ctx.lineTo(-37, -45); ctx.lineTo(-18, -32); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(32, -24); ctx.lineTo(37, -45); ctx.lineTo(18, -32); ctx.closePath(); ctx.fill();
    // Chubby cream-amber head
    drawGlossyCircle(ctx, 0, 0, 44, '#FFFBEB', '#F59E0B', 4.2);
    // Forehead tabby stripes
    ctx.strokeStyle = '#D97706'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -28); ctx.moveTo(-10, -37); ctx.lineTo(-7, -28); ctx.moveTo(10, -37); ctx.lineTo(7, -28); ctx.stroke();
    // Big goofy eyes with crisp highlights
    drawGlossyCircle(ctx, -16, -12, 12, '#FFFFFF', '#E2E8F0', 3);
    drawGlossyCircle(ctx, 16, -12, 12, '#FFFFFF', '#E2E8F0', 3);
    ctx.fillStyle = OUTLINE;
    ctx.beginPath(); ctx.arc(-13, -12, 5, 0, Math.PI * 2); ctx.arc(13, -12, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-15, -14, 2.2, 0, Math.PI * 2); ctx.arc(11, -14, 2.2, 0, Math.PI * 2); ctx.fill();
    // Pink nose & wide grin
    drawGlossyCircle(ctx, 0, 0, 4.5, '#FDA4AF', '#E11D48', 2);
    ctx.fillStyle = '#991B1B'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 6, 20, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Big drooling pink tongue + gloss
    ctx.fillStyle = '#FB7185'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(4, 22, 14, 22, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(0, 18, 4, 10, -0.15, 0, Math.PI * 2); ctx.fill();
    // Saliva droplets
    ctx.fillStyle = '#BAE6FD'; ctx.strokeStyle = '#0284C7'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(-16, 20, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Orange gingham bandana scarf
    fillRoundRect(ctx, -30, 34, 60, 15, 7, '#FB923C', OUTLINE, 3.2);
    ctx.fillStyle = '#FFFBEB';
    [-18, -6, 6, 18].forEach(function (gx) { ctx.fillRect(gx, 36, 5, 11); });
    ctx.restore();
  }

  function drawLogoTitle(ctx, cx, cy, maxW, maxH, time) {
    var extLogo = NS.Assets ? NS.Assets.getImage('ui', 'logo_title') : null;
    if (extLogo) {
      var sc = 1 + Math.sin((time || 0) * 2.8) * 0.02;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      drawImageContain(ctx, extLogo, 0, 0, maxW || 560, maxH || 195);
      ctx.restore();
      return true;
    }
    return false;
  }

  function drawWoodShelfBackdrop(ctx, x, y, w, h) {
    var extShelf = NS.Assets ? NS.Assets.getImage('ui', 'wood_shelf') : null;
    if (extShelf) {
      ctx.drawImage(extShelf, x, y, w, h);
      return true;
    }
    return false;
  }

  function drawProgressBar25D(ctx, opts) {
    opts = opts || {};
    var x = opts.x || 0;
    var y = opts.y || 0;
    var w = Math.max(16, opts.w || 200);
    var h = Math.max(8, opts.h || 24);
    var ratio = Math.max(0, Math.min(1, opts.ratio || 0));
    var lagRatio = opts.lagRatio !== undefined && opts.lagRatio !== null ? Math.max(ratio, Math.min(1, opts.lagRatio)) : ratio;
    var shieldRatio = Math.max(0, Math.min(1, opts.shieldRatio || 0));
    var t = opts.time || 0;
    var theme = opts.theme || 'wok';

    var palettes = {
      wok: opts.frenzy ? ['#FDE047', '#EF4444', '#991B1B'] : ['#FEF08A', '#F97316', '#C2410C'],
      boss: ['#FCA5A5', '#EF4444', '#991B1B'],
      wave: ['#BAE6FD', '#38BDF8', '#0369A1'],
      enemy: ['#FCA5A5', '#EF4444', '#B91C1C'],
      star: ['#FEF08A', '#F59E0B', '#B45309'],
      exp: ['#86EFAC', '#22C55E', '#15803D']
    };
    var pal = palettes[theme] || palettes.wok;
    var r = Math.min(Math.round(h * 0.48), 16);
    var depth = Math.max(2, Math.round(h * 0.18));
    var pad = h >= 20 ? 3 : 1.5;
    var innerX = x + pad;
    var innerY = y + pad;
    var innerW = Math.max(4, w - pad * 2);
    var innerH = Math.max(4, h - pad * 2);
    var innerR = Math.max(2, r - pad);

    ctx.save();
    // Layer 1: 2.5D extrusion bevel + dark border + trough
    fillRoundRect(ctx, x, y + depth, w, h, r, '#2A1409', null, 0);
    fillRoundRect(ctx, x, y, w, h, r, '#1F1109', '#3B1F0E', h >= 20 ? 3.5 : 2);

    // Layer 2: Top recessed inner shadow
    fillRoundRect(ctx, innerX, innerY, innerW, Math.max(2, innerH * 0.25), innerR, 'rgba(0, 0, 0, 0.36)', null, 0);

    // Layer 3: Damage lag buffer bar
    if (lagRatio > ratio + 0.005) {
      var lagW = Math.max(4, innerW * lagRatio);
      fillRoundRect(ctx, innerX, innerY, lagW, innerH, innerR, '#FEF08A', null, 0);
    }

    // Layer 4: 3-stop vertical gradient liquid fill + geometric candy stripes + bright edge
    var fillW = Math.round(innerW * ratio);
    if (fillW > 2) {
      var fg = ctx.createLinearGradient(0, innerY, 0, innerY + innerH);
      fg.addColorStop(0, pal[0]);
      fg.addColorStop(0.5, pal[1]);
      fg.addColorStop(1, pal[2]);
      fillRoundRect(ctx, innerX, innerY, Math.max(innerR * 2, Math.min(innerW, fillW)), innerH, innerR, fg, null, 0);

      if (fillW > 18 && h >= 14) {
        var offset = (t * 36) % 22;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        for (var sx = innerX - 12 + offset; sx < innerX + fillW - 4; sx += 22) {
          var x1 = Math.max(innerX + 2, sx);
          var x2 = Math.min(innerX + fillW - 2, sx + 9);
          var x3 = Math.min(innerX + fillW - 2, sx + 3);
          var x4 = Math.max(innerX + 2, sx - 6);
          if (x2 > x1 && x3 > x4) {
            ctx.beginPath();
            ctx.moveTo(x1, innerY + 1);
            ctx.lineTo(x2, innerY + 1);
            ctx.lineTo(x3, innerY + innerH - 1);
            ctx.lineTo(x4, innerY + innerH - 1);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      if (fillW > 6) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.fillRect(innerX + fillW - 3, innerY + 2, 2.5, Math.max(2, innerH - 4));
      }
    }

    // Optional Shield bar overlay along top edge
    if (shieldRatio > 0.01) {
      var shW = Math.max(4, innerW * shieldRatio);
      fillRoundRect(ctx, innerX, innerY, shW, Math.max(3, innerH * 0.34), 2, '#7DD3FC', '#0284C7', 1);
    }

    // Optional frenzy alert notch
    if (opts.alertMarker && opts.alertMarker > 0 && opts.alertMarker < 1) {
      var mx = innerX + innerW * opts.alertMarker;
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(mx - 1.5, innerY - 1, 3, innerH + 2);
    }

    // Layer 5: Top acrylic glass highlight
    fillRoundRect(ctx, innerX + 2, innerY + 1, Math.max(4, innerW - 4), Math.max(2, innerH * 0.32), innerR, 'rgba(255, 255, 255, 0.36)', null, 0);

    // Optional wave node beads
    if (opts.nodes && opts.nodes > 1) {
      for (var n = 0; n < opts.nodes; n++) {
        var nx = innerX + ((n + 1) / opts.nodes) * innerW;
        var isCur = n === (opts.activeNode || 0);
        var isBossEnd = opts.bossEndNode && n === opts.nodes - 1;
        drawGlossyCircle(ctx, nx, y + h * 0.5, isCur ? 6.5 : 5, isBossEnd ? '#FCA5A5' : '#FEF08A', isBossEnd ? '#DC2626' : (n <= (opts.activeNode || 0) ? '#F59E0B' : '#475569'), 2);
        if (isBossEnd) drawStrokedText(ctx, '💀', nx, y + h * 0.5, 'bold 18px sans-serif', '#FFFFFF', null, 0);
      }
    }

    // Optional centered label
    if (opts.label) {
      drawStrokedText(ctx, opts.label, x + w * 0.5, y + h * 0.5, opts.font || ('bold ' + Math.max(18, Math.round(h * 0.56)) + 'px sans-serif'), opts.labelColor || '#FFFBEB', opts.labelStroke || '#2A1205', opts.labelStrokeW || 3.5);
    }

    // Optional left break-out 2.5D circular badge
    if (opts.badgeIcon || opts.badgeImg) {
      var br = Math.round(h * 0.72);
      var bx = x - 4;
      var by = y + h * 0.5;
      if (opts.frenzy || ratio >= 0.99) {
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, ' + (0.65 + 0.35 * Math.sin(t * 8)) + ')';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(bx, by, br + 4, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#2A1409';
      ctx.beginPath(); ctx.arc(bx, by + 3, br, 0, Math.PI * 2); ctx.fill();
      drawGlossyCircle(ctx, bx, by, br, pal[0], pal[2], 3);
      if (opts.badgeImg) {
        ctx.drawImage(opts.badgeImg, bx - br * 0.75, by - br * 0.75, br * 1.5, br * 1.5);
      } else {
        drawStrokedText(ctx, opts.badgeIcon, bx, by + 1, 'bold ' + Math.round(br * 1.05) + 'px sans-serif', '#FFFFFF', TEXT_STROKE, 2.5);
      }
    }
    ctx.restore();
  }

  function drawDebrisShards(ctx, debris) {
    if (!debris || debris.length === 0) return;
    var shardImg = NS.Assets ? NS.Assets.getImage('vfx', 'vfx_debris_shards') : null;
    ctx.save();
    for (var i = 0; i < debris.length; i++) {
      var d = debris[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, d.timer / 0.28));
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot || 0);
      if (shardImg) {
        drawImageContain(ctx, shardImg, 0, 0, d.size || 20, d.size || 20);
      } else {
        ctx.fillStyle = d.color || '#FACC15';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -4); ctx.lineTo(5, -6); ctx.lineTo(7, 4); ctx.lineTo(-4, 6);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // v1.9.0: 统一高清金币图标与金额标签绘制（彻底消除全平台金币 Emoji 乱码方框）
  function drawCoinIcon(ctx, cx, cy, size) {
    var sz = size || 26;
    var ic = NS.Assets ? NS.Assets.getImage('ui', 'icon_top_coin') : null;
    if (ic) {
      drawImageContain(ctx, ic, cx, cy, sz, sz);
      return;
    }
    var r = sz * 0.44;
    ctx.save();
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = Math.max(2, sz * 0.09);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#B45309';
    ctx.font = 'bold ' + Math.max(10, Math.round(sz * 0.46)) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cx, cy + 0.5);
    ctx.restore();
  }

  function drawCoinLabel(ctx, amountText, cx, cy, opts) {
    opts = opts || {};
    var textStr = String(amountText === undefined || amountText === null ? '' : amountText);
    var font = opts.font || 'bold 22px sans-serif';
    var fill = opts.fill || '#FEF08A';
    var stroke = opts.stroke !== undefined ? opts.stroke : TEXT_STROKE;
    var strokeW = opts.strokeWidth !== undefined ? opts.strokeWidth : 3.5;
    var iconSize = opts.iconSize || 24;
    var gap = opts.gap !== undefined ? opts.gap : 6;
    var align = opts.align || 'center';
    var prefix = opts.prefix || '';
    ctx.save();
    ctx.font = font;
    var prefixW = prefix ? ctx.measureText(prefix).width : 0;
    var textW = ctx.measureText(textStr).width;
    var totalW = prefixW + (prefix ? gap : 0) + iconSize + gap + textW;
    var startX = align === 'left' ? cx : (align === 'right' ? (cx - totalW) : (cx - totalW * 0.5));
    var curX = startX;
    if (prefix) {
      drawStrokedText(ctx, prefix, curX, cy, font, opts.prefixFill || fill, stroke, strokeW, 'left');
      curX += prefixW + gap;
    }
    drawCoinIcon(ctx, curX + iconSize * 0.5, cy, iconSize);
    curX += iconSize + gap;
    drawStrokedText(ctx, textStr, curX, cy, font, fill, stroke, strokeW, 'left');
    ctx.restore();
    return totalW;
  }

  return {
    OUTLINE: OUTLINE,
    TEXT_STROKE: TEXT_STROKE,
    roundRectPath: roundRectPath,
    fillRoundRect: fillRoundRect,
    drawStrokedText: drawStrokedText,
    wrapTextLines: wrapTextLines,
    drawWrappedText: drawWrappedText,
    setButtonFeedbackState: setButtonFeedbackState,
    drawCandyButton: drawCandyButton,
    drawIconMedallion: drawIconMedallion,
    drawUiVectorIcon: drawUiVectorIcon,
    drawGuochaoButton: drawGuochaoButton,
    drawCoinIcon: drawCoinIcon,
    drawCoinLabel: drawCoinLabel,
    drawSliderRail: drawSliderRail,
    drawRewardSlot: drawRewardSlot,
    drawNineSlice: drawNineSlice,
    formatCompactNum: formatCompactNum,
    drawProgressBar25D: drawProgressBar25D,
    createStageOffscreen: createStageOffscreen,
    drawImageContain: drawImageContain,
    drawImageCover: drawImageCover,
    getCachedLinearGradient: getCachedLinearGradient,
    getCachedRadialGradient: getCachedRadialGradient,
    invalidateStageCache: invalidateStageCache,
    getStageCacheStats: getStageCacheStats,
    getBrothStats: getBrothStats,
    drawBoilingBrothOverlay: drawBoilingBrothOverlay,
    drawRoadsideHerbs: drawRoadsideHerbs,
    drawBattleForegroundDepth: drawBattleForegroundDepth,
    drawModelViewerStage: drawModelViewerStage,
    drawDebrisShards: drawDebrisShards,
    drawChapterBackground: drawChapterBackground,
    drawChapterBackgroundStatic: drawChapterBackgroundStatic,
    drawTerrainStageLayer: drawTerrainStageLayer,
    traceSmoothRoadPath: traceSmoothRoadPath,
    drawSnackPlatter: drawSnackPlatter,
    drawMiniSnackIcon: drawMiniSnackIcon,
    drawFoodUnit: drawFoodUnit,
    drawEnemy: drawEnemy,
    drawFleeingEnemy: drawFleeingEnemy,
    drawMiniBun: drawMiniBun,
    drawTerrainPathsAndObstacles: drawTerrainPathsAndObstacles,
    drawBreakableProp: drawBreakableProp,
    drawTunnelArch: drawTunnelArch,
    drawRangePreview: drawRangePreview,
    drawRampageBeams: drawRampageBeams,
    drawGridCell3D: drawGridCell3D,
    drawMuzzleFlash: drawMuzzleFlash,
    drawProjectile: drawProjectile,
    drawProjectileGlow: drawProjectileGlow,
    drawAdditiveEffects: drawAdditiveEffects,
    drawWeatherParticles: drawWeatherParticles,
    drawSpriteEffects: drawSpriteEffects,
    drawAdditiveParticles: drawAdditiveParticles,
    drawParticles: drawParticles,
    drawSunburst: drawSunburst,
    drawRedDot: drawRedDot,
    drawSpeechBubble: drawSpeechBubble,
    generateShareCard: generateShareCard,
    drawChefMascot: drawChefMascot,
    drawChalkboard: drawChalkboard,
    drawWoodShelfTier: drawWoodShelfTier,
    drawCeramicBowl: drawCeramicBowl,
    drawGreedyCatMascot: drawGreedyCatMascot,
    drawLogoTitle: drawLogoTitle,
    drawWoodShelfBackdrop: drawWoodShelfBackdrop,
    getWhiteSilhouetteSprite: getWhiteSilhouetteSprite,
    getEnemyOutlineSprite: getEnemyOutlineSprite,
    drawHazardTelegraph: drawHazardTelegraph,
    isCleanVfxMode: isCleanVfxMode,
    computeUnitTransform: computeUnitTransform
  };
});
