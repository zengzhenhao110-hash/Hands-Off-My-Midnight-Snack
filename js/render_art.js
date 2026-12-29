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

  function drawWrappedText(ctx, text, x, y, maxW, lineH, font, color) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var chars = String(text).split('');
    var line = '';
    var lines = [];
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        lines.push(line);
        line = chars[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    var startY = y - ((lines.length - 1) * lineH) * 0.5;
    for (var j = 0; j < lines.length; j++) {
      ctx.fillText(lines[j], x, startY + j * lineH);
    }
    ctx.restore();
  }

  function drawCandyButton(ctx, x, y, w, h, opts) {
    opts = opts || {};
    var pressed = Boolean(opts.pressed);
    var dy = pressed ? 4 : 0;
    var r = opts.radius || 22;
    var topColor = opts.topColor || '#4ADE80';
    var botColor = opts.botColor || '#16A34A';
    var bevelColor = opts.bevelColor || '#14532D';
    var strokeColor = opts.strokeColor || OUTLINE;

    // Bottom 3D depth lip
    if (!pressed) {
      fillRoundRect(ctx, x, y + 6, w, h, r, bevelColor, strokeColor, 4.5);
    }
    // Main candy body
    var grad = ctx.createLinearGradient(x, y + dy, x, y + dy + h);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, botColor);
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
      drawStrokedText(ctx, '★', cx - spread, cy, 'bold 14px sans-serif', '#FACC15', OUTLINE, 2.5);
      drawStrokedText(ctx, '★', cx + spread, cy, 'bold 14px sans-serif', '#FACC15', OUTLINE, 2.5);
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

  function computeUnitTransform(anim, time, foodId) {
    var phase = (anim && anim.idlePhase) || 0;
    var breathe = Math.sin((time || 0) * 4.2 + phase) * 0.06;
    var scaleX = 1 + breathe;
    var scaleY = 1 - breathe;
    var offsetX = 0;
    var offsetY = 0;
    var rotation = 0;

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
      var aim = (anim.aimAngle !== undefined) ? anim.aimAngle : -Math.PI * 0.5;
      var cx = Math.cos(aim), sy = Math.sin(aim);
      var fid = foodId || anim.id || '';

      if (prog < 0.30) {
        var wp = prog / 0.30;
        if (fid === 'food_03' || fid === 'food_12') {
          scaleX = 1 + wp * 0.14; scaleY = 1 - wp * 0.10;
        } else if (fid === 'food_04') {
          offsetY = -wp * 8; scaleX = 0.92; scaleY = 1.12;
        } else if (fid === 'food_07' || fid === 'food_08') {
          rotation = -0.25 * wp;
          offsetX = -cx * 6 * wp; offsetY = -sy * 6 * wp;
        } else {
          offsetX = -cx * 7 * wp; offsetY = -sy * 7 * wp;
          scaleX = 1.16; scaleY = 0.86;
        }
      } else if (prog < 0.55) {
        var rp = (prog - 0.30) / 0.25;
        var snap = Math.sin(rp * Math.PI * 0.5);
        if (fid === 'food_03' || fid === 'food_12') {
          offsetX = -cx * 11 * snap; offsetY = -sy * 11 * snap;
          scaleX = 1.18; scaleY = 0.84;
        } else if (fid === 'food_04') {
          offsetY = 4 * snap; scaleX = 1.14; scaleY = 0.88;
        } else if (fid === 'food_07' || fid === 'food_08') {
          rotation = 0.32 * snap;
          offsetX = cx * 12 * snap; offsetY = sy * 12 * snap;
        } else {
          offsetX = cx * 13 * snap; offsetY = sy * 13 * snap;
          scaleX = 0.86; scaleY = 1.22;
        }
      } else {
        var ep = (prog - 0.55) / 0.45;
        var damp = (1 - ep) * Math.cos(ep * Math.PI * 1.4);
        offsetX = cx * 4 * damp; offsetY = sy * 4 * damp;
        scaleX = 1 - damp * 0.08; scaleY = 1 + damp * 0.08;
      }
    }

    return { scaleX: scaleX, scaleY: scaleY, offsetX: offsetX, offsetY: offsetY, rotation: rotation };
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

  function drawGridCell3D(ctx, rect, cell, isHover, canMergeHover, time, chapter) {
    var ch = chapter || 1;
    var cx = rect.x + rect.w * 0.5;
    var cy = rect.y + rect.h * 0.58;
    var rx = 48;
    var ry = 29;
    var lv = cell.unit ? cell.unit.level : 0;
    var t = time || 0;

    if (cell.unlocked) {
      ctx.save();
      ctx.fillStyle = 'rgba(74, 44, 29, 0.18)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 5, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      var matFill = ch === 1 ? 'rgba(255, 255, 255, 0.68)' : (ch === 4 ? 'rgba(199, 210, 254, 0.28)' : 'rgba(254, 243, 199, 0.88)');
      var matStroke = ch === 1 ? 'rgba(56, 189, 248, 0.85)' : (ch === 4 ? 'rgba(129, 140, 248, 0.85)' : 'rgba(180, 83, 9, 0.55)');
      var innerStroke = ch === 1 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(217, 119, 6, 0.45)';

      if (lv === 2) {
        matFill = 'rgba(209, 250, 229, 0.88)';
        matStroke = '#10B981';
      } else if (lv === 3) {
        matFill = 'rgba(224, 231, 255, 0.90)';
        matStroke = '#6366F1';
      } else if (lv === 4) {
        matFill = 'rgba(59, 7, 100, 0.78)';
        matStroke = '#F59E0B';
      } else if (lv >= 5) {
        matFill = 'rgba(120, 53, 15, 0.86)';
        matStroke = '#FACC15';
      } else if (cell.buffType === 'aspd') {
        matStroke = '#F59E0B';
      } else if (cell.buffType === 'atk') {
        matStroke = '#EF4444';
      }

      if (isHover) {
        matFill = canMergeHover ? 'rgba(254, 240, 138, 0.86)' : 'rgba(186, 230, 253, 0.78)';
        matStroke = canMergeHover ? '#F59E0B' : '#0284C7';
      }

      if (lv >= 5) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 3;
        for (var sr = 0; sr < 8; sr++) {
          var sa = t * 1.4 + (sr * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(sa) * 38, Math.sin(sa) * 22);
          ctx.lineTo(Math.cos(sa) * 56, Math.sin(sa) * 34);
          ctx.stroke();
        }
        ctx.restore();
      } else if (lv >= 4) {
        var g4 = ctx.createRadialGradient(cx, cy, 8, cx, cy, rx + 8);
        g4.addColorStop(0, 'rgba(168, 85, 247, 0.45)');
        g4.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = g4;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx + 8, ry + 6, 0, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = matFill;
      ctx.strokeStyle = matStroke;
      ctx.lineWidth = isHover ? 4.5 : (lv >= 3 ? 4 : 3);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = lv >= 5 ? '#FEF08A' : (lv >= 3 ? '#A855F7' : (lv === 2 ? '#38BDF8' : innerStroke));
      ctx.lineWidth = lv >= 3 ? 2.4 : 1.8;
      ctx.setLineDash(lv >= 3 ? [6, 5] : (ch === 1 || ch === 4 ? [] : [5, 4]));
      ctx.lineDashOffset = lv >= 3 ? -t * 18 : 0;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx - 9, ry - 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (lv === 2) {
        for (var ms = 0; ms < 2; ms++) {
          var ma = t * 2.2 + ms * Math.PI;
          drawGlossyCircle(ctx, cx + Math.cos(ma) * 42, cy + Math.sin(ma) * 24, 4, '#FEF08A', '#10B981', 1.5);
        }
      }

      if (cell.buffType) {
        var bPropImg = NS.Assets ? NS.Assets.getImage('props', cell.buffType === 'aspd' ? 'slot_buff_aspd' : 'slot_buff_atk') : null;
        if (bPropImg) {
          drawImageContain(ctx, bPropImg, cx, cy, 98, 66);
        }
        var bLabel = cell.buffType === 'aspd' ? '⚡攻速+25%' : '🔥伤害+30%';
        var bBg = cell.buffType === 'aspd' ? '#D97706' : '#DC2626';
        fillRoundRect(ctx, cx - 42, rect.y + rect.h - 24, 84, 20, 8, bBg, OUTLINE, 2);
        drawStrokedText(ctx, bLabel, cx, rect.y + rect.h - 14, 'bold 12px sans-serif', '#FEF08A', null, 0);
      }
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.fillStyle = isHover ? 'rgba(239, 68, 68, 0.28)' : 'rgba(74, 44, 29, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, rx - 6, ry - 6, 0, 0, Math.PI * 2);
    ctx.fill();

    var lockImg = (ch === 1 && NS.Assets) ? NS.Assets.getImage('props', 'slot_ice_lock') : null;
    if (lockImg) {
      drawImageContain(ctx, lockImg, cx, cy - 2, 86, 74);
    } else if (ch === 1) {
      var ix = cx - 36, iy = cy - 26, iw = 72, ih = 48;
      fillRoundRect(ctx, ix, iy + 6, iw, ih - 6, 14, 'rgba(125, 211, 252, 0.62)', isHover ? '#EF4444' : '#38BDF8', 2.8);
      fillRoundRect(ctx, ix + 4, iy, iw - 8, ih - 12, 12, 'rgba(224, 242, 254, 0.78)', 'rgba(255, 255, 255, 0.9)', 2);
      drawSmallPadlock(ctx, cx, cy, 0.82);
    } else {
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = isHover ? '#EF4444' : OUTLINE;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(cx, cy + 6, 44, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      var domeG = ctx.createRadialGradient(cx - 10, cy - 18, 4, cx, cy - 4, 42);
      domeG.addColorStop(0, '#FFFFFF'); domeG.addColorStop(0.55, '#CBD5E1'); domeG.addColorStop(1, '#64748B');
      ctx.fillStyle = domeG;
      ctx.beginPath(); ctx.arc(cx, cy + 4, 34, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      drawGlossyCircle(ctx, cx, cy - 32, 6, '#FFFFFF', '#94A3B8', 2);
      drawSmallPadlock(ctx, cx, cy - 4, 0.8);
    }
    ctx.restore();
  }

  // ==================== 5 CHAPTER LAYERED BACKGROUNDS ====================
  function drawChapterBackground(ctx, chapter, time, quality, decor) {
    var W = Config.CANVAS.WIDTH;
    var H = Config.CANVAS.HEIGHT;
    decor = decor || {};
    var chCfg = Config.CHAPTERS[(chapter || 1) - 1] || Config.CHAPTERS[0];
    var extBg = NS.Assets ? NS.Assets.getImage('bg', chCfg.bgKey) : null;
    if (extBg) {
      ctx.fillStyle = '#4A2C1D';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(extBg, 0, 146, W, 980);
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

      // 3 swaying warm paper lanterns & floor light pools
      var sway = Math.sin(time * 2.2) * 4;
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
          var mx = ((m * 165 + time * 24) % (W - 60)) + 30;
          var my = 212 + Math.sin(time + m) * 10;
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

    // Subtle Tyndall light beam + kitchen dust motes
    if (quality !== 'low') {
      ctx.save();
      var beam = ctx.createLinearGradient(220, 146, 460, 680);
      beam.addColorStop(0, 'rgba(255, 251, 235, 0.22)');
      beam.addColorStop(1, 'rgba(255, 251, 235, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(140, 146); ctx.lineTo(420, 146); ctx.lineTo(590, 700); ctx.lineTo(240, 700);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      for (var dm = 0; dm < 8; dm++) {
        var dx = (dm * 97 + Math.sin(time * 0.8 + dm) * 28) % W;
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

  function drawSnackPlatter(ctx, snacks, time, chapter) {
    ctx.save();
    ctx.fillStyle = 'rgba(74, 44, 29, 0.22)';
    roundRectPath(ctx, 102, 1022, 546, 82, 24);
    ctx.fill();
    var pGrad = ctx.createLinearGradient(0, 1014, 0, 1098);
    pGrad.addColorStop(0, chapter === 4 ? '#C7D2FE' : '#FDE68A');
    pGrad.addColorStop(1, chapter === 4 ? '#818CF8' : '#D97706');
    fillRoundRect(ctx, 104, 1014, 542, 78, 22, pGrad, 'rgba(120, 53, 15, 0.55)', 3);
    fillRoundRect(ctx, 114, 1021, 522, 62, 16, chapter === 4 ? 'rgba(238, 242, 255, 0.88)' : '#FFFBEB', 'rgba(180, 83, 9, 0.28)', 2);
    ctx.restore();

    for (var i = 0; i < snacks.length; i++) {
      var sn = snacks[i];
      if (sn.state === 'intact') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(sn.x, sn.y + 2, 31, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawMiniSnackIcon(ctx, i, sn.x, sn.y - 2 + Math.sin(time * 3 + i) * 1.5, 0.94);
      } else if (sn.state === 'returning') {
        var rx = sn.returnFromX + (sn.x - sn.returnFromX) * sn.returnT;
        var ry = sn.returnFromY + (sn.y - sn.returnFromY) * sn.returnT - Math.sin(sn.returnT * Math.PI) * 100;
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.beginPath(); ctx.arc(rx, ry, 34, 0, Math.PI * 2); ctx.fill();
        drawMiniSnackIcon(ctx, i, rx, ry, 1.20);
        ctx.restore();
      } else {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = sn.state === 'carried' ? '#EF4444' : '#94A3B8';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(sn.x, sn.y + 2, 30, 20, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        drawStrokedText(ctx, sn.state === 'carried' ? '被叼走' : '空盘', sn.x, sn.y + 2, 'bold 13px sans-serif', '#78350F', null, 0);
      }
    }
  }

  function drawImageContain(ctx, img, cx, cy, maxW, maxH) {
    var iw = img.naturalWidth || img.width || maxW;
    var ih = img.naturalHeight || img.height || maxH;
    var ratio = Math.min(maxW / Math.max(1, iw), maxH / Math.max(1, ih));
    var dw = iw * ratio;
    var dh = ih * ratio;
    ctx.drawImage(img, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
  }

  function drawAttackWeaponOverlay(ctx, id, anim, time) {
    if (!anim || !anim.attackAnim || anim.attackAnim <= 0) return;
    var dur = anim.attackDur || 0.34;
    var prog = Math.max(0, Math.min(1, (dur - anim.attackAnim) / dur));
    var aim = (anim.aimAngle !== undefined) ? anim.aimAngle : -Math.PI * 0.5;
    ctx.save();
    ctx.rotate(aim);
    if (id === 'food_01') {
      var punchExt = prog < 0.30 ? (10 - (prog / 0.30) * 8) : (prog < 0.55 ? 36 : 24);
      var sideY = (anim.attackSide || 1) * 12;
      drawGlossyCircle(ctx, punchExt, sideY, 12, '#FCA5A5', '#DC2626', 3.2);
      if (prog >= 0.28 && prog <= 0.58) {
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(punchExt + 10, sideY, 16, -0.8, 0.8); ctx.stroke();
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

  function drawTierEvolutionBack(ctx, id, lv, time) {
    if (lv < 2) return;
    var t = time || 0;
    ctx.save();
    if (lv === 2) {
      var g2 = ctx.createRadialGradient(0, -4, 6, 0, -4, 42);
      g2.addColorStop(0, 'rgba(74, 222, 128, 0.28)');
      g2.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.arc(0, -4, 42, 0, Math.PI * 2); ctx.fill();
    } else if (lv === 3) {
      var g3 = ctx.createRadialGradient(0, -4, 8, 0, -4, 46);
      g3.addColorStop(0, 'rgba(99, 102, 241, 0.34)');
      g3.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = g3;
      ctx.beginPath(); ctx.arc(0, -4, 46, 0, Math.PI * 2); ctx.fill();
    } else if (lv === 4) {
      var g4 = ctx.createRadialGradient(0, -4, 8, 0, -4, 48);
      g4.addColorStop(0, 'rgba(168, 85, 247, 0.42)');
      g4.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = g4;
      ctx.beginPath(); ctx.arc(0, -4, 48, 0, Math.PI * 2); ctx.fill();
    } else {
      var g5 = ctx.createRadialGradient(0, -4, 10, 0, -4, 54);
      g5.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      g5.addColorStop(0.6, 'rgba(249, 115, 22, 0.22)');
      g5.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = g5;
      ctx.beginPath(); ctx.arc(0, -4, 54, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
      ctx.lineWidth = 2.5;
      for (var r = 0; r < 8; r++) {
        var ra = t * 1.4 + (r * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * 26, -4 + Math.sin(ra) * 26);
        ctx.lineTo(Math.cos(ra) * 46, -4 + Math.sin(ra) * 46);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawTierEvolutionFront(ctx, id, lv, time) {
    if (lv < 2) return;
    var t = time || 0;
    var sparkCount = lv === 2 ? 2 : (lv === 3 ? 3 : (lv === 4 ? 4 : 5));
    for (var i = 0; i < sparkCount; i++) {
      var ang = t * (lv >= 5 ? 2.8 : 2.1) + (i * Math.PI * 2) / sparkCount;
      var rx = 38 + (lv >= 4 ? 3 : 0);
      var ry = 22 + Math.sin(t * 4 + i) * 4;
      var sx = Math.cos(ang) * rx;
      var sy = -6 + Math.sin(ang) * ry - (lv >= 5 ? ((t * 14 + i * 9) % 12) : 0);
      var col = lv >= 5 ? '#FACC15' : (lv === 4 ? (i % 2 === 0 ? '#E879F9' : '#FEF08A') : (lv === 3 ? '#38BDF8' : '#86EFAC'));
      drawSparkleStar(ctx, sx, sy, lv >= 5 ? 6.5 : 5, col);
    }
    if (lv >= 3 && id === 'food_04') {
      [-29, 29].forEach(function (bx, bi) {
        drawGlossyCircle(ctx, bx, -14 + Math.sin(t * 5 + bi) * 4, 7.5, '#FFFFFF', '#FDE68A', 2.2);
      });
    }
  }

  // ==================== 12 Q-VERSION FOOD CHARACTERS ====================
  function drawFoodUnit(ctx, id, x, y, scale, level, time, animOrRecoil, showBadge) {
    var lv = level || 1;
    var extImg = NS.Assets && NS.Assets.getFoodImage ? NS.Assets.getFoodImage(id, lv) : (NS.Assets ? NS.Assets.getImage('foods', id) : null);
    var tierScales = [1.00, 1.08, 1.16, 1.22, 1.30];
    var tierScale = tierScales[Math.max(0, Math.min(4, lv - 1))];
    var s = (scale || 1) * tierScale;
    var anim = (animOrRecoil && typeof animOrRecoil === 'object')
      ? animOrRecoil
      : { idlePhase: x * 0.02, attackAnim: animOrRecoil ? 0.20 : 0 };
    var tf = computeUnitTransform(anim, time, id);
    var sx = s * tf.scaleX;
    var sy = s * tf.scaleY;
    var shadowScale = Math.max(0.55, 1 + tf.offsetY * 0.008);
    var t = time || 0;

    ctx.save();
    ctx.fillStyle = 'rgba(45, 22, 11, 0.26)';
    ctx.beginPath();
    ctx.ellipse(x, y + 28 * s, 30 * s * shadowScale, 9 * s * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(x + (tf.offsetX || 0), y + tf.offsetY);
    ctx.rotate(tf.rotation);
    ctx.scale(sx, sy);

    if (lv >= 3) {
      ctx.save();
      ctx.strokeStyle = lv >= 5 ? '#FACC15' : (lv === 4 ? '#C084FC' : '#38BDF8');
      ctx.lineWidth = lv >= 5 ? 4.8 : 3.2;
      ctx.globalAlpha = lv >= 5 ? (0.72 + 0.28 * Math.sin(t * 6)) : 0.55;
      ctx.beginPath(); ctx.arc(0, -2, lv >= 5 ? 40 : 37, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    drawTierEvolutionBack(ctx, id, lv, t);

    if (extImg) {
      drawImageContain(ctx, extImg, 0, -6, 86, 86);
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
    drawTierEvolutionFront(ctx, id, lv, t);
    drawAttackWeaponOverlay(ctx, id, anim, t);
    ctx.restore();

    if (showBadge !== false) {
      var bs = Math.min(1.16, scale || 1);
      var badgeColor = lv >= 5 ? '#F59E0B' : (lv === 4 ? '#C026D3' : (lv === 3 ? '#7C3AED' : (lv === 2 ? '#10B981' : '#3B82F6')));
      var badgeText = lv >= 5 ? '👑Lv5' : (lv === 4 ? '✦Lv4' : (lv === 3 ? '⚡Lv3' : 'Lv' + lv));
      var badgeW = lv >= 3 ? 48 : 36;
      fillRoundRect(ctx, x + 12 * bs, y + 10 * bs, badgeW, 22, 7, badgeColor, OUTLINE, 2.8);
      drawStrokedText(ctx, badgeText, x + 12 * bs + badgeW * 0.5, y + 10 * bs + 11, 'bold 14px sans-serif', '#FFFFFF', TEXT_STROKE, 2.5);
    }
  }

  // ==================== 12 ENEMIES + 5 BOSSES ====================
  function drawEnemy(ctx, e, time) {
    var extImg = NS.Assets ? NS.Assets.getImage('enemies', e.id) : null;
    var wp = e.walkPhase || 0;
    var hop = e.flying ? Math.sin(wp * 1.4) * 6 : -Math.abs(Math.sin(wp)) * 8;
    var tilt = e.flying ? Math.sin(wp) * 0.08 : Math.sin(wp) * 0.14;
    var sq = e.hitSquash > 0 ? Math.sin((e.hitSquash / 0.14) * Math.PI) : 0;
    var flat = (e.flatTimer && e.flatTimer > 0) ? Math.min(1, e.flatTimer / 0.25) : 0;
    var sx = flat > 0 ? (1 + 0.45 * flat) : (1 + sq * 0.25);
    var sy = flat > 0 ? (1 - 0.68 * flat) : (1 - sq * 0.25);
    var r = e.radius;
    var flash = e.hitFlash > 0;
    var shScale = Math.max(0.6, 1 + hop * 0.015);

    // Dynamic ground contact shadow
    ctx.fillStyle = 'rgba(74, 44, 29, 0.24)';
    ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.85, r * 0.92 * shScale, r * 0.34 * shScale, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(e.x, e.y + hop);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);

    if (extImg) {
      drawImageContain(ctx, extImg, 0, -r * 0.1, r * 2.4, r * 2.4);
      if (flash) {
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 1.0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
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

    if (e.carryingSnackIdx >= 0) drawMiniSnackIcon(ctx, e.carryingSnackIdx, 0, -r - 20, 0.85);
    if (e.freezeTimer > 0) fillRoundRect(ctx, -r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2, 14, 'rgba(56, 189, 248, 0.42)', '#BAE6FD', 3);
    if (e.burnTimer > 0) drawStrokedText(ctx, '🔥', r * 0.65, -r * 0.7, 'bold 20px sans-serif', '#F97316', null, 0);
    if (e.slowTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, r * 0.85, r * 1.05, r * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (e.stunTimer > 0) drawStrokedText(ctx, '★ 晕 ★', 0, -r - 12, 'bold 18px sans-serif', '#FACC15', TEXT_STROKE, 3);

    ctx.restore();

    if (!e.isBoss) {
      var barW = r * 2, barX = e.x - barW * 0.5, barY = e.y - r - 16;
      fillRoundRect(ctx, barX, barY, barW, 9, 4, '#3B1F0E', null, 0);
      var hpRatio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
      var lagRatio = Math.max(hpRatio, Math.min(1, (e.lagHp !== undefined ? e.lagHp : e.hp) / Math.max(1, e.maxHp)));
      var shRatio = (e.shield > 0 && e.maxShield > 0) ? Math.min(1, e.shield / e.maxShield) : 0;
      drawProgressBar25D(ctx, {
        x: barX, y: barY, w: barW, h: e.isElite ? 12 : 10,
        ratio: hpRatio, lagRatio: lagRatio, shieldRatio: shRatio,
        theme: 'enemy', time: time || 0
      });
    }
  }

  function drawFleeingEnemy(ctx, fl, time) {
    var alpha = Math.max(0, fl.timer / fl.maxTimer);
    var r = (fl.radius || 26) * 0.85;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(fl.x, fl.y);
    ctx.save();
    ctx.rotate(fl.angle || 0);
    drawGlossyCircle(ctx, 0, 0, r, '#D1D5DB', '#6B7280', 3.5);
    ctx.restore();

    // 3 orbiting gold stars
    for (var s = 0; s < 3; s++) {
      var ang = time * 8 + (s * Math.PI * 2) / 3;
      drawStrokedText(ctx, '★', Math.cos(ang) * (r + 12), -r - 10 + Math.sin(ang) * 7, 'bold 18px sans-serif', '#FACC15', TEXT_STROKE, 3);
    }
    if (fl.line) drawStrokedText(ctx, fl.line, 0, -r - 36, 'bold 24px sans-serif', '#FCA5A5', TEXT_STROKE, 4);
    ctx.restore();
  }

  // ==================== ADDITIVE GLOWING VFX ====================
  function drawMuzzleFlash(ctx, x, y, progress) {
    var r = 18 * (1 - progress * 0.4);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var ang = (i / 8) * Math.PI * 2;
      var rad = i % 2 === 0 ? r : r * 0.42;
      if (i === 0) ctx.moveTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
      else ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawProjectileGlow(ctx, proj) {
    var glowCol = proj.projType === 'flame' ? '#EF4444' : (proj.projType === 'ice' ? '#38BDF8' : (proj.projType === 'boba' ? '#F59E0B' : '#FDE047'));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < proj.trail.length; i++) {
      var pt = proj.trail[i];
      ctx.globalAlpha = ((i + 1) / proj.trail.length) * 0.55;
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4 + i * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = glowCol;
    ctx.beginPath(); ctx.arc(proj.x, proj.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawAdditiveEffects(ctx, effects) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < effects.length; i++) {
      var ef = effects[i];
      var prog = 1 - ef.timer / ef.maxTimer;
      ctx.globalAlpha = Math.max(0, 1 - prog);
      if (ef.type === 'impact_ring' || ef.type === 'merge_burst') {
        ctx.strokeStyle = ef.color || '#FACC15';
        ctx.lineWidth = ef.type === 'merge_burst' ? 7 : 4.5;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, 12 + prog * (ef.radius || 68), 0, Math.PI * 2); ctx.stroke();
      } else if (ef.type === 'durian_boom' || ef.type === 'splash') {
        ctx.fillStyle = ef.type === 'durian_boom' ? '#84CC16' : '#FB923C';
        ctx.globalAlpha *= 0.45;
        ctx.beginPath(); ctx.arc(ef.x, ef.y, (ef.radius || 100) * (0.4 + prog * 0.6), 0, Math.PI * 2); ctx.fill();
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
      }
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
    var propMap = { milk: 'prop_milk', egg_tray: 'prop_egg', pot: 'prop_pot', bowl: 'prop_bowl', locker_post: 'prop_locker', barrel: 'prop_barrel' };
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

  function drawTerrainPathsAndObstacles(ctx, chapter, time, waveGuideTimer) {
    var terrain = Config.CHAPTER_TERRAIN && Config.CHAPTER_TERRAIN[chapter || 1];
    if (!terrain) return;

    var g = Config.GRID;
    var pathCells = terrain.pathCells || [];
    var roadColors = {
      fridge: { base: 'rgba(186, 230, 253, 0.72)', rim: '#0284C7', stripe: 'rgba(255,255,255,0.55)' },
      stove: { base: 'rgba(254, 215, 170, 0.78)', rim: '#C2410C', stripe: 'rgba(255,237,213,0.6)' },
      table: { base: 'rgba(254, 205, 211, 0.72)', rim: '#BE123C', stripe: 'rgba(255,241,242,0.55)' },
      locker: { base: 'rgba(199, 210, 254, 0.38)', rim: '#6366F1', stripe: 'rgba(165,180,252,0.35)' },
      izakaya: { base: 'rgba(217, 119, 6, 0.45)', rim: '#78350F', stripe: 'rgba(253,230,138,0.35)' }
    };
    var rc = roadColors[terrain.pathStyle] || roadColors.fridge;

    // 1. Paved 6x7 themed road tiles
    ctx.save();
    for (var pc = 0; pc < pathCells.length; pc++) {
      var pr = pathCells[pc][0], pcol = pathCells[pc][1];
      var rx = g.START_X + pcol * g.CELL_W;
      var ry = g.START_Y + pr * g.CELL_H;
      fillRoundRect(ctx, rx + 3, ry + 3, g.CELL_W - 6, g.CELL_H - 6, 16, rc.base, rc.rim, 2.5);
      fillRoundRect(ctx, rx + 14, ry + 14, g.CELL_W - 28, g.CELL_H - 28, 10, rc.stripe, null, 0);
    }

    // 2. Subtle permanent direction chevrons along lanes (+ vivid waveGuideTimer pulse)
    var baseAlpha = 0.28;
    var guideAlpha = (waveGuideTimer && waveGuideTimer > 0)
      ? Math.min(1, waveGuideTimer / 0.5) * Math.min(1, (2.05 - waveGuideTimer) / 0.25) * 0.72
      : 0;
    var arrowAlpha = Math.max(baseAlpha, guideAlpha);
    ctx.strokeStyle = 'rgba(254, 240, 138, ' + arrowAlpha.toFixed(3) + ')';
    ctx.lineWidth = guideAlpha > 0 ? 5 : 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var l = 0; l < terrain.lanes.length; l++) {
      var wps = terrain.lanes[l];
      if (!wps || wps.length < 2) continue;
      for (var k = 0; k < 4; k++) {
        var prog = ((time || 0) * 0.48 + k / 4) % 1;
        var segFloat = prog * (wps.length - 1);
        var segIdx = Math.min(wps.length - 2, Math.floor(segFloat));
        var segT = segFloat - segIdx;
        var ax = wps[segIdx].x + (wps[segIdx + 1].x - wps[segIdx].x) * segT;
        var ay = wps[segIdx].y + (wps[segIdx + 1].y - wps[segIdx].y) * segT;
        var ang = Math.atan2(wps[segIdx + 1].y - wps[segIdx].y, wps[segIdx + 1].x - wps[segIdx].x);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-7, -7); ctx.lineTo(4, 0); ctx.lineTo(-7, 7);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();

    // 3. Pure 2.5D cartoon kitchen props (zero text/boxes)
    for (var i = 0; i < terrain.obstacles.length; i++) {
      drawObstacleProp(ctx, terrain.obstacles[i], time || 0);
    }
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
    drawStrokedText(ctx, '⚡快递隧道', tunnel.cx, tunnel.cy + 10, 'bold 17px sans-serif', '#FEF08A', TEXT_STROKE, 3);
    ctx.restore();
  }

  function drawRangePreview(ctx, cx, cy, range, terrain, time) {
    if (!range) return;
    var t = time || 0;
    ctx.save();
    if (terrain && terrain.pathCells) {
      var g = Config.GRID;
      ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
      for (var i = 0; i < terrain.pathCells.length; i++) {
        var r = terrain.pathCells[i][0], c = terrain.pathCells[i][1];
        var px = g.START_X + c * g.CELL_W + g.CELL_W * 0.5;
        var py = g.START_Y + r * g.CELL_H + g.CELL_H * 0.5;
        if (Math.hypot(px - cx, py - cy) <= range) {
          fillRoundRect(ctx, g.START_X + c * g.CELL_W + 5, g.START_Y + r * g.CELL_H + 5, g.CELL_W - 10, g.CELL_H - 10, 14, 'rgba(74, 222, 128, 0.26)', '#4ADE80', 2);
        }
      }
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.beginPath(); ctx.arc(cx, cy, range, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -t * 24;
    ctx.beginPath(); ctx.arc(cx, cy, range, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawRampageBeams(ctx, flameBeams, laserBeams, time) {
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
    }
    ctx.restore();
  }

  function drawAdditiveParticles(ctx, particles, isAdditivePass) {
    ctx.save();
    if (isAdditivePass) ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (Boolean(p.additive) !== Boolean(isAdditivePass)) continue;
      ctx.globalAlpha = Math.max(0, p.timer / p.maxTimer);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ==================== CUSTOM PROJECTILES & PARTICLES ====================
  function drawProjectile(ctx, proj) {
    for (var i = 0; i < proj.trail.length; i++) {
      var pt = proj.trail[i];
      ctx.save();
      ctx.globalAlpha = ((i + 1) / proj.trail.length) * 0.35;
      ctx.fillStyle = proj.projType === 'flame' ? '#EF4444' : (proj.projType === 'ice' ? '#38BDF8' : '#FDE047');
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4 + i, 0, Math.PI * 2);
      ctx.fill();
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
    var useFlight = (t === 'burger' || t === 'fries' || t === 'steam' || t === 'flame' || t === 'noodle' || t === 'sushi');
    ctx.rotate(useFlight ? (proj.flightAngle || 0) : (proj.angle || 0));
    ctx.scale(ps, ps);
    ctx.lineJoin = 'round';

    var vfxMap = {
      burger: 'proj_punch_wave',
      fries: 'proj_fry_arrow',
      boba: 'proj_boba_pearl',
      pizza: 'proj_pizza_disc',
      sushi: 'proj_sushi_slash',
      durian: 'proj_durian_bomb'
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

  function drawSpeechBubble(ctx, x, y, text, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha !== undefined ? alpha : 1;
    ctx.font = 'bold 20px sans-serif';
    var tw = Math.min(260, Math.max(96, ctx.measureText(text).width + 28));
    var bh = 42;
    var bx = x - tw * 0.5;
    var by = y - bh;
    fillRoundRect(ctx, bx, by, tw, bh, 14, '#FFFFFF', OUTLINE, 3);
    // Tail triangle
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 7, by + bh - 2);
    ctx.lineTo(x, by + bh + 9);
    ctx.lineTo(x + 7, by + bh - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawStrokedText(ctx, text, x, by + bh * 0.5, 'bold 19px sans-serif', '#4A2C1D', null, 0);
    ctx.restore();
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

    var modeTitle = summary.mode === 'endless'
      ? ('无尽守夜 · 第 ' + (summary.waveReached || 1) + ' 波')
      : ('守夜成功 · 第 ' + (summary.levelId || 1) + ' 关');
    drawStrokedText(ctx, modeTitle, W * 0.5, 182, 'bold 30px sans-serif', '#16A34A', TEXT_STROKE, 4);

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

    drawStrokedText(ctx, '今晚夜宵我守住了，你能守几波？', W * 0.5, 774, 'bold 24px sans-serif', '#B45309', null, 0);
    return canvas;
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
      drawImageContain(ctx, extChef, 0, -10, 175, 175);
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
        if (isBossEnd) drawStrokedText(ctx, '💀', nx, y + h * 0.5, 'bold 10px sans-serif', '#FFFFFF', null, 0);
      }
    }

    // Optional centered label
    if (opts.label) {
      drawStrokedText(ctx, opts.label, x + w * 0.5, y + h * 0.5, opts.font || ('bold ' + Math.max(12, Math.round(h * 0.56)) + 'px sans-serif'), '#FFFFFF', TEXT_STROKE, 3);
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

  return {
    OUTLINE: OUTLINE,
    TEXT_STROKE: TEXT_STROKE,
    roundRectPath: roundRectPath,
    fillRoundRect: fillRoundRect,
    drawStrokedText: drawStrokedText,
    drawWrappedText: drawWrappedText,
    drawCandyButton: drawCandyButton,
    drawProgressBar25D: drawProgressBar25D,
    drawChapterBackground: drawChapterBackground,
    drawSnackPlatter: drawSnackPlatter,
    drawMiniSnackIcon: drawMiniSnackIcon,
    drawFoodUnit: drawFoodUnit,
    drawEnemy: drawEnemy,
    drawFleeingEnemy: drawFleeingEnemy,
    drawMiniBun: drawMiniBun,
    drawTerrainPathsAndObstacles: drawTerrainPathsAndObstacles,
    drawTunnelArch: drawTunnelArch,
    drawRangePreview: drawRangePreview,
    drawRampageBeams: drawRampageBeams,
    drawGridCell3D: drawGridCell3D,
    drawMuzzleFlash: drawMuzzleFlash,
    drawProjectile: drawProjectile,
    drawProjectileGlow: drawProjectileGlow,
    drawAdditiveEffects: drawAdditiveEffects,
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
    drawWoodShelfBackdrop: drawWoodShelfBackdrop
  };
});
