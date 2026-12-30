/* ==========================================================================
   Micro Studio — 1호기 Laser Cut Box SVG Generator
   Core Precision Geometry Engine (Browser + Node.js Reusable)
   - Mathematically watertight 3D-coordinate finger joints across all 12 edges
   - Exact physical laser kerf compensation (zero gap, zero overlap)
   - 4 Lid styles: Closed 6-Panel, Open Top, Front Scoop, Lift-Off Lid (+Collar)
   - Egg-crate interlocking dividers (X × Y) with outer-wall locking slots
   - 2-Piece instant Kerf Fit Test Strip + 30mm / 1" Scale Check + 3D Isometric SVG
   ========================================================================== */
(function (root) {
  'use strict';

  const MB = (root.MB = root.MB || {});

  function r2(n) { return Math.round(n * 100) / 100; }
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function fmt(n) { return Number(n.toFixed(3)).toString(); }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function oddCount(span, targetW) {
    let n = Math.max(3, Math.round(span / Math.max(2, targetW)));
    if (n % 2 === 0) n += 1;
    // Keep finger width at least 1.6x safety minimum (3mm) unless tiny span
    while (n > 3 && span / n < 3.2) n -= 2;
    return Math.max(3, n);
  }

  /* ------------------------------------------------------------------------
     1. Spec Normalization & Safety Clamping
     ------------------------------------------------------------------------ */
  function computeSpec(raw) {
    const s = Object.assign({
      unit: 'mm',
      dimRef: 'outside',
      w: 120, d: 80, h: 60,
      t: 3.0, kerf: 0.10, fingerW: 12,
      lidStyle: 'closed',
      divX: 0, divY: 0,
      spacing: 6, packMode: 'compact',
      strokeMm: 0.10,
      showLabels: true, showCalib: true, showSpecs: true,
      showKerfTest: false, show3d: true
    }, raw || {});

    const lidStyle = ['closed', 'open', 'scoop', 'liftoff'].includes(s.lidStyle) ? s.lidStyle : 'closed';
    const dimRef = s.dimRef === 'inside' ? 'inside' : 'outside';
    let t = Math.max(0.8, Math.min(15, Number(s.t) || 3.0));
    const reqW = Math.max(20, Math.min(600, Number(s.w) || 120));
    const reqD = Math.max(20, Math.min(600, Number(s.d) || 80));
    const reqH = Math.max(18, Math.min(600, Number(s.h) || 60));

    let outerW = dimRef === 'inside' ? reqW + 2 * t : reqW;
    let outerD = dimRef === 'inside' ? reqD + 2 * t : reqD;
    let outerH = dimRef === 'inside'
      ? reqH + (lidStyle === 'closed' || lidStyle === 'liftoff' ? 2 * t : t)
      : reqH;

    outerW = Math.min(650, outerW);
    outerD = Math.min(650, outerD);
    outerH = Math.min(650, outerH);

    let clampedThin = false;
    const minSpan = Math.min(outerW, outerD);
    const maxTByW = (minSpan - 12) / 4;
    const maxTByH = lidStyle === 'liftoff' ? (outerH - 12) / 4 : (outerH - 10) / 3.5;
    const safeMaxT = Math.max(0.8, Math.min(maxTByW, maxTByH));
    if (t > safeMaxT) {
      t = r2(safeMaxT);
      clampedThin = true;
    }

    const baseH = lidStyle === 'liftoff' ? outerH - t : outerH;
    const innerW = outerW - 2 * t;
    const innerD = outerD - 2 * t;
    const innerH = lidStyle === 'closed'
      ? outerH - 2 * t
      : (lidStyle === 'liftoff' ? outerH - 2 * t : outerH - t);
    const spanZ = lidStyle === 'closed' ? baseH - 2 * t : baseH - t;

    const fingerW = Math.max(3, Math.min(80, Number(s.fingerW) || 12));
    const nx = oddCount(innerW, fingerW);
    const ny = oddCount(innerD, fingerW);
    const nz = oddCount(spanZ, fingerW);

    const minStep = Math.min(innerW / nx, innerD / ny, spanZ / nz);
    const reqKerf = Math.max(0, Math.min(0.45, Number(s.kerf) || 0));
    const kerf = r3(Math.min(reqKerf, t * 0.42, minStep * 0.35));

    // Scoop cutout dimensions (for 'scoop' lidStyle)
    const scoopW = lidStyle === 'scoop' ? r2(Math.min(innerW * 0.44, Math.max(18, innerW * 0.32), 64)) : 0;
    const scoopD = lidStyle === 'scoop' ? r2(Math.min(spanZ * 0.36, scoopW * 0.42, 22)) : 0;

    // Dividers clamping
    let divX = Math.max(0, Math.min(4, Math.round(Number(s.divX) || 0)));
    let divY = Math.max(0, Math.min(4, Math.round(Number(s.divY) || 0)));
    let clampedDiv = false;
    const minCell = Math.max(10, 3 * t);
    while (divX > 0 && innerW / (divX + 1) < minCell) { divX--; clampedDiv = true; }
    while (divY > 0 && innerD / (divY + 1) < minCell) { divY--; clampedDiv = true; }

    // Divider height (leaves clearance under lift-off lid collar!)
    const divH = lidStyle === 'liftoff'
      ? Math.max(6, r2(outerH - 3 * t - 0.6))
      : Math.max(6, r2(innerH));
    if (divH < Math.max(8, 2 * t)) {
      if (divX > 0 || divY > 0) clampedDiv = true;
      divX = 0;
      divY = 0;
    }

    // Divider wall locking tab height & Y-position (measured from top of base wall z=0)
    const wallTabH = r2(Math.max(4.5, Math.min(divH * 0.42, 18)));
    const divTopZ = lidStyle === 'closed'
      ? t
      : (lidStyle === 'liftoff' ? (baseH - t - divH) : 0);
    // Center wall tab vertically on divider, pushed slightly down if scoop overlaps
    let wallTabTopFromDivTop = r2((divH - wallTabH) / 2);
    if (lidStyle === 'scoop' && divTopZ + wallTabTopFromDivTop < scoopD + 2.5) {
      wallTabTopFromDivTop = r2(Math.min(divH - wallTabH - 1.5, scoopD + 2.5 - divTopZ));
    }
    wallTabTopFromDivTop = Math.max(1.5, wallTabTopFromDivTop);

    return {
      unit: s.unit === 'in' ? 'in' : 'mm',
      dimRef,
      outerW: r2(outerW),
      outerD: r2(outerD),
      outerH: r2(outerH),
      baseH: r2(baseH),
      innerW: r2(innerW),
      innerD: r2(innerD),
      innerH: r2(innerH),
      spanZ: r2(spanZ),
      t: r2(t),
      kerf,
      fingerW: r2(fingerW),
      nx, ny, nz,
      lidStyle,
      scoopW, scoopD,
      divX, divY,
      divH,
      divTopZ: r2(divTopZ),
      wallTabH,
      wallTabTopFromDivTop,
      spacing: Math.max(2, Math.min(20, Number(s.spacing) || 6)),
      packMode: s.packMode === 'grouped' ? 'grouped' : 'compact',
      strokeMm: Math.max(0.01, Math.min(0.5, Number(s.strokeMm) || 0.10)),
      showLabels: Boolean(s.showLabels),
      showCalib: Boolean(s.showCalib),
      showSpecs: Boolean(s.showSpecs),
      showKerfTest: Boolean(s.showKerfTest),
      show3d: Boolean(s.show3d),
      clampedThin,
      clampedDiv
    };
  }

  /* ------------------------------------------------------------------------
     2. Kerf-Compensated Finger Edge Builder (CW Polygon in SVG +Y-Down)
        Baseline runs from (x1,y1) -> (x2,y2).
        Outward normal (left of CW travel in +Y-down) = (uy, -ux).
        type 'A': tabs on ODD segments (1,3,...,n-2), starts & ends on baseline (0)
        type 'B': tabs on EVEN segments (0,2,...,n-1), starts & ends on outer (+depth)
     ------------------------------------------------------------------------ */
  function pushPt(pts, x, y) {
    const rx = r3(x), ry = r3(y);
    const last = pts[pts.length - 1];
    if (last && Math.abs(last[0] - rx) < 0.0005 && Math.abs(last[1] - ry) < 0.0005) return;
    pts.push([rx, ry]);
  }

  function appendFingerEdge(pts, x1, y1, x2, y2, depth, n, type, kerf) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return;
    const ux = dx / len;
    const uy = dy / len;
    const nx = uy;   // Outward normal X (CW in +Y down)
    const ny = -ux;  // Outward normal Y
    const step = len / n;
    const hk = kerf / 2;

    const ptAt = (u, out) => [x1 + ux * u + nx * out, y1 + uy * u + ny * out];

    if (type === 'A') {
      pushPt(pts, ...ptAt(0, 0));
      for (let i = 1; i < n; i += 2) {
        const u0 = i * step - hk;
        const u1 = (i + 1) * step + hk;
        pushPt(pts, ...ptAt(u0, 0));
        pushPt(pts, ...ptAt(u0, depth));
        pushPt(pts, ...ptAt(u1, depth));
        pushPt(pts, ...ptAt(u1, 0));
      }
      pushPt(pts, ...ptAt(len, 0));
    } else {
      // type 'B': tabs on even (0, 2, ...), notches on odd (1, 3, ...)
      pushPt(pts, ...ptAt(0, depth));
      for (let i = 1; i < n; i += 2) {
        const u0 = i * step + hk;
        const u1 = (i + 1) * step - hk;
        pushPt(pts, ...ptAt(u0, depth));
        pushPt(pts, ...ptAt(u0, 0));
        pushPt(pts, ...ptAt(u1, 0));
        pushPt(pts, ...ptAt(u1, depth));
      }
      pushPt(pts, ...ptAt(len, depth));
    }
  }

  function ptsToPath(pts) {
    if (!pts.length) return '';
    // Drop redundant closing point identical to start point (prevents zero-length laser dwell)
    while (pts.length > 1) {
      const a = pts[0], b = pts[pts.length - 1];
      if (Math.abs(a[0] - b[0]) < 0.0005 && Math.abs(a[1] - b[1]) < 0.0005) {
        pts.pop();
      } else {
        break;
      }
    }
    let d = `M ${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${fmt(pts[i][0])} ${fmt(pts[i][1])}`;
    }
    return d + ' Z';
  }

  function rectPath(x, y, w, h) {
    return `M ${fmt(x)} ${fmt(y)} L ${fmt(x + w)} ${fmt(y)} L ${fmt(x + w)} ${fmt(y + h)} L ${fmt(x)} ${fmt(y + h)} Z`;
  }

  function polyLength(pts, closed = true) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    if (closed && pts.length > 2) {
      total += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
    }
    return total;
  }

  /* ------------------------------------------------------------------------
     3. Individual Panel Builders (Local coords starting at (0, 0))
     ------------------------------------------------------------------------ */
  function buildHorizontalPanel(name, spec) {
    // BOTTOM or TOP: outer bbox [0, outerW] × [0, outerD], inner rect [t, outerW-t] × [t, outerD-t]
    const { outerW: W, outerD: D, t, nx, ny, kerf } = spec;
    const pts = [];
    appendFingerEdge(pts, t, t, W - t, t, t, nx, 'A', kerf);
    appendFingerEdge(pts, W - t, t, W - t, D - t, t, ny, 'A', kerf);
    appendFingerEdge(pts, W - t, D - t, t, D - t, t, nx, 'A', kerf);
    appendFingerEdge(pts, t, D - t, t, t, t, ny, 'A', kerf);
    return {
      name,
      role: 'horizontal',
      w: W,
      h: D,
      paths: [ptsToPath(pts)],
      ptsList: [pts],
      cutLen: polyLength(pts, true),
      guides: []
    };
  }

  function buildFrontBackPanel(name, spec, hasScoop) {
    // FRONT or BACK: outer bbox [0, outerW] × [0, baseH]
    const { outerW: W, baseH: H, t, nx, nz, kerf, lidStyle, scoopW, scoopD, divX, innerW, wallTabH, divTopZ, wallTabTopFromDivTop } = spec;
    const closed = lidStyle === 'closed';
    const topInset = closed ? t : 0;

    let outlinePath = '';
    let cutLen = 0;
    let mainPts = null;

    if (!hasScoop) {
      const pts = [];
      pushPt(pts, 0, 0);
      if (closed) {
        pushPt(pts, t, 0);
        appendFingerEdge(pts, t, t, W - t, t, t, nx, 'B', kerf);
        pushPt(pts, W, 0);
      } else {
        pushPt(pts, W, 0);
      }
      pushPt(pts, W, topInset);
      appendFingerEdge(pts, W - t, topInset, W - t, H - t, t, nz, 'B', kerf);
      pushPt(pts, W, H);
      pushPt(pts, W - t, H);
      appendFingerEdge(pts, W - t, H - t, t, H - t, t, nx, 'B', kerf);
      pushPt(pts, 0, H);
      pushPt(pts, 0, H - t);
      appendFingerEdge(pts, t, H - t, t, topInset, t, nz, 'B', kerf);
      pushPt(pts, 0, 0);
      outlinePath = ptsToPath(pts);
      cutLen = polyLength(pts, true);
      mainPts = pts;
    } else {
      // Smooth front thumb scoop cutout on top rim
      const cx = W / 2;
      const half = scoopW / 2;
      const fillet = Math.min(5, scoopD * 0.35, half * 0.3);
      const xL = r3(cx - half);
      const xR = r3(cx + half);
      const restPts = [];
      pushPt(restPts, W, 0);
      appendFingerEdge(restPts, W - t, 0, W - t, H - t, t, nz, 'B', kerf);
      pushPt(restPts, W, H);
      pushPt(restPts, W - t, H);
      appendFingerEdge(restPts, W - t, H - t, t, H - t, t, nx, 'B', kerf);
      pushPt(restPts, 0, H);
      pushPt(restPts, 0, H - t);
      appendFingerEdge(restPts, t, H - t, t, 0, t, nz, 'B', kerf);
      pushPt(restPts, 0, 0);

      // Build SVG path with smooth cubic curves for ergonomic thumb scoop
      let d = `M 0 0 L ${fmt(xL - fillet)} 0`;
      d += ` Q ${fmt(xL)} 0 ${fmt(xL)} ${fmt(fillet)}`;
      d += ` C ${fmt(xL)} ${fmt(scoopD * 1.12)} ${fmt(xR)} ${fmt(scoopD * 1.12)} ${fmt(xR)} ${fmt(fillet)}`;
      d += ` Q ${fmt(xR)} 0 ${fmt(xR + fillet)} 0`;
      for (let i = 0; i < restPts.length; i++) {
        d += ` L ${fmt(restPts[i][0])} ${fmt(restPts[i][1])}`;
      }
      d += ' Z';
      outlinePath = d;
      cutLen = polyLength(restPts, false) + W + scoopD * 1.8;
      mainPts = restPts;
    }

    const paths = [outlinePath];
    // Through-slots for X-dividers
    if (divX > 0) {
      const slotW = Math.max(0.2, r3(t - kerf));
      const slotH = Math.max(0.2, r3(wallTabH - kerf));
      const slotY = r3(divTopZ + wallTabTopFromDivTop + kerf / 2);
      for (let i = 1; i <= divX; i++) {
        const cx = t + (innerW * i) / (divX + 1);
        const sx = r3(cx - slotW / 2);
        paths.push(rectPath(sx, slotY, slotW, slotH));
        cutLen += 2 * (slotW + slotH);
      }
    }

    return {
      name,
      role: 'frontback',
      w: W,
      h: H,
      paths,
      ptsList: mainPts ? [mainPts] : [],
      cutLen,
      guides: []
    };
  }

  function buildLeftRightPanel(name, spec) {
    // LEFT or RIGHT: outer bbox [0, outerD] × [0, baseH]
    const { outerD: D, baseH: H, t, ny, nz, kerf, lidStyle, divY, innerD, wallTabH, divTopZ, wallTabTopFromDivTop } = spec;
    const closed = lidStyle === 'closed';
    const topInset = closed ? t : 0;

    const pts = [];
    if (closed) {
      appendFingerEdge(pts, t, t, D - t, t, t, ny, 'B', kerf);
    } else {
      pushPt(pts, t, 0);
      pushPt(pts, D - t, 0);
    }
    pushPt(pts, D - t, topInset);
    appendFingerEdge(pts, D - t, topInset, D - t, H - t, t, nz, 'A', kerf);
    pushPt(pts, D - t, H);
    appendFingerEdge(pts, D - t, H - t, t, H - t, t, ny, 'B', kerf);
    pushPt(pts, t, H - t);
    appendFingerEdge(pts, t, H - t, t, topInset, t, nz, 'A', kerf);
    pushPt(pts, t, 0);

    const paths = [ptsToPath(pts)];
    let cutLen = polyLength(pts, true);

    // Through-slots for Y-dividers
    if (divY > 0) {
      const slotW = Math.max(0.2, r3(t - kerf));
      const slotH = Math.max(0.2, r3(wallTabH - kerf));
      const slotY = r3(divTopZ + wallTabTopFromDivTop + kerf / 2);
      for (let j = 1; j <= divY; j++) {
        const cy = t + (innerD * j) / (divY + 1);
        const sx = r3(cy - slotW / 2);
        paths.push(rectPath(sx, slotY, slotW, slotH));
        cutLen += 2 * (slotW + slotH);
      }
    }

    return {
      name,
      role: 'leftright',
      w: D,
      h: H,
      paths,
      ptsList: [pts],
      cutLen,
      guides: []
    };
  }

  function buildLiftOffLidParts(spec) {
    const { outerW: W, outerD: D, innerW, innerD } = spec;
    const clearance = 0.5; // 0.25mm smooth slip clearance per side
    const collarW = r2(Math.max(10, innerW - clearance));
    const collarD = r2(Math.max(10, innerD - clearance));
    const rimW = r2(Math.min(10, Math.max(4.5, Math.min(collarW, collarD) * 0.16)));
    const gx = r2((W - collarW) / 2);
    const gy = r2((D - collarD) / 2);

    const lidTop = {
      name: 'LID TOP',
      role: 'lid',
      w: W,
      h: D,
      paths: [rectPath(0, 0, W, D)],
      ptsList: [[[0, 0], [W, 0], [W, D], [0, D]]],
      cutLen: 2 * (W + D),
      // Blue dashed glue alignment guide for inner collar
      guides: [{ type: 'rect', x: gx, y: gy, w: collarW, h: collarD, dash: [3, 2] }]
    };

    const collarPaths = [rectPath(0, 0, collarW, collarD)];
    let collarCutLen = 2 * (collarW + collarD);
    const hasCutout = collarW - 2 * rimW >= 6 && collarD - 2 * rimW >= 6;
    if (hasCutout) {
      collarPaths.push(rectPath(rimW, rimW, r2(collarW - 2 * rimW), r2(collarD - 2 * rimW)));
      collarCutLen += 2 * ((collarW - 2 * rimW) + (collarD - 2 * rimW));
    }

    const lidCollar = {
      name: 'LID COLLAR',
      role: 'lid',
      w: collarW,
      h: collarD,
      rimW: hasCutout ? rimW : 0,
      paths: collarPaths,
      ptsList: [[[0, 0], [collarW, 0], [collarW, collarD], [0, collarD]]],
      cutLen: collarCutLen,
      guides: []
    };

    return [lidTop, lidCollar];
  }

  function buildDividerPanel(name, axis, spec) {
    // axis 'X': spans innerD (front-to-back), crosses divY horizontal dividers (slots from TOP down)
    // axis 'Y': spans innerW (left-to-right), crosses divX vertical dividers (slots from BOTTOM up)
    const { innerW, innerD, divH: H, t, kerf, divX, divY, wallTabH, wallTabTopFromDivTop } = spec;
    const span = axis === 'X' ? innerD : innerW;
    const crossCount = axis === 'X' ? divY : divX;
    const totalW = r2(span + 2 * t);

    const tabTop = r3(wallTabTopFromDivTop - kerf / 2);
    const tabBot = r3(wallTabTopFromDivTop + wallTabH + kerf / 2);
    const slotW = Math.max(0.2, r3(t - kerf));
    const slotDepth = r3(H / 2 + 0.12); // Tiny 0.12mm root relief for flush seating

    const pts = [];
    // Start top-left of inner body: (t, 0)
    pushPt(pts, t, 0);

    // Top edge: left -> right (with TOP slots if axis === 'X' and crossCount > 0)
    if (axis === 'X' && crossCount > 0) {
      for (let j = 1; j <= crossCount; j++) {
        const cx = t + (span * j) / (crossCount + 1);
        pushPt(pts, cx - slotW / 2, 0);
        pushPt(pts, cx - slotW / 2, slotDepth);
        pushPt(pts, cx + slotW / 2, slotDepth);
        pushPt(pts, cx + slotW / 2, 0);
      }
    }
    pushPt(pts, t + span, 0);

    // Right edge with locking tab protruding to x = totalW
    pushPt(pts, t + span, tabTop);
    pushPt(pts, totalW, tabTop);
    pushPt(pts, totalW, tabBot);
    pushPt(pts, t + span, tabBot);
    pushPt(pts, t + span, H);

    // Bottom edge: right -> left (with BOTTOM slots if axis === 'Y' and crossCount > 0)
    if (axis === 'Y' && crossCount > 0) {
      for (let i = crossCount; i >= 1; i--) {
        const cx = t + (span * i) / (crossCount + 1);
        pushPt(pts, cx + slotW / 2, H);
        pushPt(pts, cx + slotW / 2, H - slotDepth);
        pushPt(pts, cx - slotW / 2, H - slotDepth);
        pushPt(pts, cx - slotW / 2, H);
      }
    }
    pushPt(pts, t, H);

    // Left edge with locking tab protruding to x = 0
    pushPt(pts, t, tabBot);
    pushPt(pts, 0, tabBot);
    pushPt(pts, 0, tabTop);
    pushPt(pts, t, tabTop);
    pushPt(pts, t, 0);

    return {
      name,
      role: 'divider',
      divAxis: axis,
      hasCrossSlots: crossCount > 0,
      w: totalW,
      h: H,
      paths: [ptsToPath(pts)],
      ptsList: [pts],
      cutLen: polyLength(pts, true),
      guides: []
    };
  }

  function buildKerfTestParts(spec) {
    const { t, kerf, fingerW } = spec;
    const span = r2(Math.max(30, Math.min(48, fingerW * 3)));
    const h = r2(Math.max(14, t * 4));
    const n = 3;

    // Coupon A (Type A fingers on bottom edge)
    const ptsA = [];
    pushPt(ptsA, 0, 0);
    pushPt(ptsA, span, 0);
    pushPt(ptsA, span, h - t);
    appendFingerEdge(ptsA, span, h - t, 0, h - t, t, n, 'A', kerf);
    pushPt(ptsA, 0, 0);

    // Coupon B (Type B fingers on top edge)
    const ptsB = [];
    appendFingerEdge(ptsB, 0, t, span, t, t, n, 'B', kerf);
    pushPt(ptsB, span, h);
    pushPt(ptsB, 0, h);
    pushPt(ptsB, 0, 0);

    return [
      {
        name: `FIT TEST A (K${spec.kerf.toFixed(2)})`,
        role: 'test',
        w: span,
        h,
        paths: [ptsToPath(ptsA)],
        ptsList: [ptsA],
        cutLen: polyLength(ptsA, true),
        guides: []
      },
      {
        name: `FIT TEST B (T${spec.t.toFixed(2)})`,
        role: 'test',
        w: span,
        h,
        paths: [ptsToPath(ptsB)],
        ptsList: [ptsB],
        cutLen: polyLength(ptsB, true),
        guides: []
      }
    ];
  }

  /* ------------------------------------------------------------------------
     4. Full Box Assembly & Shelf Auto-Nester
     ------------------------------------------------------------------------ */
  function buildPanels(spec) {
    const panels = [];
    panels.push(buildHorizontalPanel('BOTTOM', spec));
    if (spec.lidStyle === 'closed') {
      panels.push(buildHorizontalPanel('TOP', spec));
    }
    panels.push(buildFrontBackPanel('FRONT', spec, spec.lidStyle === 'scoop'));
    panels.push(buildFrontBackPanel('BACK', spec, false));
    panels.push(buildLeftRightPanel('LEFT', spec));
    panels.push(buildLeftRightPanel('RIGHT', spec));

    if (spec.lidStyle === 'liftoff') {
      panels.push(...buildLiftOffLidParts(spec));
    }
    for (let i = 1; i <= spec.divX; i++) {
      panels.push(buildDividerPanel(`DIV-X ${i}`, 'X', spec));
    }
    for (let j = 1; j <= spec.divY; j++) {
      panels.push(buildDividerPanel(`DIV-Y ${j}`, 'Y', spec));
    }
    if (spec.showKerfTest) {
      panels.push(...buildKerfTestParts(spec));
    }
    return panels;
  }

  function packWithWidth(ordered, targetRowW, packMode, margin, headerReserve, gap) {
    const shelves = [];
    ordered.forEach(p => {
      let placed = false;
      if (packMode === 'compact') {
        for (const sh of shelves) {
          if (sh.curX + p.w <= targetRowW + 0.01 && p.h <= sh.h + 0.01) {
            sh.items.push({ panel: p, x: sh.curX, y: sh.y });
            sh.curX += p.w + gap;
            placed = true;
            break;
          }
        }
      } else {
        const last = shelves[shelves.length - 1];
        if (last && last.curX + p.w <= targetRowW + 0.01) {
          last.items.push({ panel: p, x: last.curX, y: last.y });
          last.curX += p.w + gap;
          last.h = Math.max(last.h, p.h);
          placed = true;
        }
      }
      if (!placed) {
        const nextY = shelves.length
          ? shelves[shelves.length - 1].y + shelves[shelves.length - 1].h + gap
          : margin + headerReserve;
        shelves.push({
          y: nextY,
          h: p.h,
          curX: margin + p.w + gap,
          items: [{ panel: p, x: margin, y: nextY }]
        });
      }
    });
    let maxX = margin;
    let maxY = margin + headerReserve;
    shelves.forEach(sh => {
      sh.items.forEach(it => {
        maxX = Math.max(maxX, it.x + it.panel.w);
        maxY = Math.max(maxY, it.y + it.panel.h);
      });
    });
    return { shelves, maxX, maxY };
  }

  function layoutPanels(panels, spec) {
    const gap = spec.spacing;
    const margin = 10;
    const headerReserve = spec.showSpecs ? 12 : 0;
    const calibSize = spec.showCalib ? 34 : 0;

    const totalArea = panels.reduce((sum, p) => sum + (p.w + gap) * (p.h + gap), 0);
    const maxW = Math.max(...panels.map(p => p.w));

    const ordered = spec.packMode === 'compact'
      ? panels.slice().sort((a, b) => (b.h - a.h) || (b.w - a.w))
      : panels.slice();

    // Evaluate several natural laser-bed widths and pick minimum wasted sheet area (preferring balanced landscape)
    const candidates = [
      Math.max(maxW, Math.sqrt(totalArea * 1.45)),
      maxW * 2 + gap,
      maxW * 2.6 + gap * 2,
      Math.max(maxW, Math.sqrt(totalArea * 1.9))
    ];
    let best = null;
    let bestScore = Infinity;
    candidates.forEach(candW => {
      const res = packWithWidth(ordered, margin + candW, spec.packMode, margin, headerReserve, gap);
      const w = res.maxX + margin;
      const h = res.maxY + margin;
      const aspect = Math.max(w / h, h / w);
      const aspectPenalty = aspect > 2.2 ? 1.18 : (w < h ? 1.04 : 1.0);
      const score = w * h * aspectPenalty;
      if (score < bestScore) {
        bestScore = score;
        best = res;
      }
    });

    const shelves = best.shelves;
    const placements = [];
    let contentMaxX = best.maxX;
    let contentMaxY = best.maxY;
    shelves.forEach(sh => {
      sh.items.forEach(it => {
        placements.push({
          panel: it.panel,
          x: r2(it.x),
          y: r2(it.y)
        });
      });
    });

    // Place 30mm / 1" Scale Verification Square cleanly without overlapping any panel
    let calibPos = null;
    if (spec.showCalib) {
      const lastShelf = shelves[shelves.length - 1];
      if (lastShelf && lastShelf.curX + 76 <= contentMaxX + 2 && lastShelf.h >= 32) {
        calibPos = { x: r2(lastShelf.curX), y: r2(lastShelf.y) };
        contentMaxX = Math.max(contentMaxX, calibPos.x + 76);
      } else {
        calibPos = { x: margin, y: r2(contentMaxY + gap) };
        contentMaxY = calibPos.y + calibSize + 2;
        contentMaxX = Math.max(contentMaxX, calibPos.x + 76);
      }
    }

    const sheetW = r2(Math.max(110, contentMaxX + margin));
    const sheetH = r2(Math.max(80, contentMaxY + margin));
    const totalCutMm = panels.reduce((sum, p) => sum + p.cutLen, 0);

    // Determine smallest common laser bed that fits this sheet (in either orientation)
    let bedFit = 'Large Bed (>600×400)';
    const beds = (MB.BED_SIZES || []);
    for (const b of beds) {
      if ((sheetW <= b.w && sheetH <= b.h) || (sheetW <= b.h && sheetH <= b.w)) {
        bedFit = b.name;
        break;
      }
    }

    return {
      spec,
      placements,
      calibPos,
      sheetW,
      sheetH,
      partCount: panels.length,
      totalCutMm: r2(totalCutMm),
      bedFit
    };
  }

  /* ------------------------------------------------------------------------
     5. Structured Blueprint Model (Shared by Preview, SVG, Outline SVG, PDF, JPG)
     ------------------------------------------------------------------------ */
  function buildBlueprint(rawState) {
    const spec = computeSpec(rawState);
    const panels = buildPanels(spec);
    const layout = layoutPanels(panels, spec);

    const cutPaths = [];
    const guidePaths = [];
    const guideLines = [];
    const guideRects = [];
    const texts = [];

    // Spec Header Annotation (Blue Engrave/Guide layer, auto-scaled so it never clips narrow sheets)
    if (spec.showSpecs) {
      const lidNames = { closed: 'Closed 6-Panel', open: 'Open Top', scoop: 'Front Scoop', liftoff: 'Lift-Off Lid' };
      const dimLabel = spec.unit === 'in'
        ? `${(spec.outerW / 25.4).toFixed(2)}×${(spec.outerD / 25.4).toFixed(2)}×${(spec.outerH / 25.4).toFixed(2)} in`
        : `${spec.outerW}×${spec.outerD}×${spec.outerH} mm`;
      const thkLabel = spec.unit === 'in'
        ? `${(spec.t / 25.4).toFixed(2)}"`
        : `${spec.t}mm`;
      const divStr = (spec.divX || spec.divY) ? ` · Div ${spec.divX}×${spec.divY}` : '';
      const txt = `MICRO STUDIO BOX · ${dimLabel} · T=${thkLabel} · K=${spec.kerf.toFixed(2)}mm · ${lidNames[spec.lidStyle]}${divStr}`;
      const availW = Math.max(80, layout.sheetW - 20);
      const fitSize = r2(Math.max(2.3, Math.min(3.6, availW / (txt.length * 0.58))));
      texts.push({
        x: 10,
        y: 14.2,
        size: fitSize,
        weight: '700',
        align: 'start',
        color: '#0055ff',
        text: txt
      });
      guideLines.push({
        x1: 10, y1: 16.8, x2: r2(layout.sheetW - 10), y2: 16.8,
        stroke: '#0055ff', width: 0.15, dash: [2, 2]
      });
    }

    // Panel Cut Paths + Glue Guides + Labels
    layout.placements.forEach(({ panel, x, y }) => {
      panel.paths.forEach(d => {
        cutPaths.push({ d, tx: x, ty: y, name: panel.name });
      });

      if (spec.showLabels) {
        panel.guides.forEach(g => {
          if (g.type === 'rect') {
            guideRects.push({
              x: r2(x + g.x), y: r2(y + g.y), w: g.w, h: g.h,
              stroke: '#0055ff', width: 0.18, dash: g.dash || null
            });
          }
        });

        const labelX = r2(x + panel.w / 2);
        const groupId = panel.name.replace(/[^A-Za-z0-9_-]+/g, '_');

        // 1. Hollow LID COLLAR: optically center compact label inside top rim strip [0 .. rimW]
        if (panel.name === 'LID COLLAR' && panel.rimW > 0) {
          const rimSafeW = Math.max(12, panel.w - 4);
          let rimFont = r2(Math.max(1.7, Math.min(3.0, panel.rimW * 0.36)));
          const estW = panel.name.length * rimFont * 0.64;
          if (estW > rimSafeW * 0.85) rimFont = r2(Math.max(1.5, rimFont * (rimSafeW * 0.85) / estW));
          const rimBaselineY = r2(y + panel.rimW / 2 + rimFont * 0.35);
          texts.push({
            x: labelX, y: rimBaselineY, size: rimFont, weight: '700',
            align: 'middle', color: '#0055ff', text: panel.name, group: groupId
          });
        } else {
          // 2. Compute guaranteed slot-free safe vertical band [safeTop, safeBot] (local panel coords)
          const tEdge = (panel.role === 'lid' || panel.role === 'test') ? 1.2 : (spec.t + 1.4);
          let safeTop = tEdge;
          let safeBot = panel.h - tEdge;

          const hasWallSlots =
            (panel.role === 'frontback' && spec.divX > 0) ||
            (panel.role === 'leftright' && spec.divY > 0);
          const hasScoopTop = panel.name === 'FRONT' && spec.lidStyle === 'scoop';
          const topClear = hasScoopTop
            ? (spec.scoopD + 1.6)
            : (panel.role === 'frontback' || panel.role === 'leftright'
                ? (spec.lidStyle === 'closed' ? spec.t + 1.4 : 1.6)
                : tEdge);

          if (hasWallSlots) {
            // Avoid wall divider slots regardless of even or odd divider count!
            const slotTop = spec.divTopZ + spec.wallTabTopFromDivTop + spec.kerf / 2;
            const slotBot = slotTop + Math.max(0.2, spec.wallTabH - spec.kerf);
            const bandAboveTop = topClear;
            const bandAboveBot = slotTop - 1.5;
            const bandBelowTop = slotBot + 1.5;
            const bandBelowBot = panel.h - spec.t - 1.4;
            if ((bandAboveBot - bandAboveTop) >= (bandBelowBot - bandBelowTop)) {
              safeTop = bandAboveTop;
              safeBot = bandAboveBot;
            } else {
              safeTop = bandBelowTop;
              safeBot = bandBelowBot;
            }
          } else if (panel.role === 'divider' && panel.hasCrossSlots) {
            // DIV-X has slots in top half -> place in solid bottom half; DIV-Y -> solid top half
            const halfH = panel.h / 2;
            if (panel.divAxis === 'X') {
              safeTop = halfH + 1.8;
              safeBot = panel.h - 1.6;
            } else {
              safeTop = 1.6;
              safeBot = halfH - 1.8;
            }
          } else if (hasScoopTop) {
            safeTop = topClear;
            safeBot = panel.h - spec.t - 1.4;
          }

          if (safeBot - safeTop < 4) {
            safeTop = 1.5;
            safeBot = panel.h - 1.5;
          }

          const safeH = safeBot - safeTop;
          const safeW = Math.max(12, panel.w - (panel.role === 'lid' || panel.role === 'test' ? 4 : (2 * spec.t + 4)));
          const centerY = y + (safeTop + safeBot) / 2;

          // 3. Compact unified 2-line label group (Title + Dimensions) auto-fitted together
          const showSub = panel.role !== 'test' && safeH >= 7.5 && safeW >= 18;
          const subDim = showSub
            ? (spec.unit === 'in'
                ? `${(panel.w / 25.4).toFixed(2)}×${(panel.h / 25.4).toFixed(2)}"`
                : `${panel.w}×${panel.h}mm`)
            : '';

          let titleSize = r2(Math.max(1.9, Math.min(4.8, Math.min(safeW, safeH) * 0.145)));
          let subSize = showSub ? r2(Math.max(1.5, titleSize * 0.60)) : 0;
          let lineGap = showSub ? r2(titleSize * 0.42) : 0;

          const estTitleW = panel.name.length * titleSize * 0.65;
          const estSubW = showSub ? (subDim.length * subSize * 0.56) : 0;
          const maxTextW = Math.max(estTitleW, estSubW);
          const groupH = showSub
            ? (titleSize * 0.72 + lineGap + subSize * 0.72)
            : (titleSize * 0.72);

          const fitScale = Math.min(
            1,
            (safeW * 0.84) / Math.max(1, maxTextW),
            (safeH * 0.74) / Math.max(1, groupH)
          );

          titleSize = r2(Math.max(1.5, titleSize * fitScale));
          if (showSub) {
            subSize = r2(Math.max(1.25, subSize * fitScale));
            lineGap = r2(Math.max(0.8, lineGap * fitScale));
            const finalH = titleSize * 0.72 + lineGap + subSize * 0.72;
            const titleY = r2(centerY - finalH / 2 + titleSize * 0.72);
            const subY = r2(titleY + lineGap + subSize * 0.72);
            texts.push({
              x: labelX, y: titleY, size: titleSize, weight: '700',
              align: 'middle', color: '#0055ff', text: panel.name, group: groupId
            });
            texts.push({
              x: labelX, y: subY, size: subSize, weight: '400',
              align: 'middle', color: '#0055ff', text: subDim, group: groupId
            });
          } else {
            const titleY = r2(centerY + titleSize * 0.35);
            texts.push({
              x: labelX, y: titleY, size: titleSize, weight: '700',
              align: 'middle', color: '#0055ff', text: panel.name, group: groupId
            });
          }
        }
      }
    });

    // 30mm / 1 inch Scale Verification Square (Blue Engrave/Guide layer — never wastes a laser cut)
    if (spec.showCalib && layout.calibPos) {
      const cx = layout.calibPos.x;
      const cy = layout.calibPos.y;
      guideRects.push({ x: cx, y: cy, w: 30, h: 30, stroke: '#0055ff', width: 0.25, dash: null });
      guideRects.push({ x: cx, y: cy, w: 25.4, h: 25.4, stroke: '#0055ff', width: 0.16, dash: [1.5, 1.5] });
      // Crosshairs
      guideLines.push({ x1: cx + 15, y1: cy + 12, x2: cx + 15, y2: cy + 18, stroke: '#0055ff', width: 0.15, dash: null });
      guideLines.push({ x1: cx + 12, y1: cy + 15, x2: cx + 18, y2: cy + 15, stroke: '#0055ff', width: 0.15, dash: null });
      texts.push({ x: r2(cx + 33), y: r2(cy + 7), size: 3.4, weight: '700', align: 'start', color: '#0055ff', text: 'SCALE CHECK (100%)' });
      texts.push({ x: r2(cx + 33), y: r2(cy + 12.2), size: 2.8, weight: '400', align: 'start', color: '#0055ff', text: 'Outer = 30.0 × 30.0 mm' });
      texts.push({ x: r2(cx + 33), y: r2(cy + 16.8), size: 2.8, weight: '400', align: 'start', color: '#0055ff', text: 'Dashed = 1.00 × 1.00 in' });
      texts.push({ x: r2(cx + 33), y: r2(cy + 22.5), size: 2.5, weight: '400', align: 'start', color: '#0055ff', text: 'RED #FF0000 = CUT' });
      texts.push({ x: r2(cx + 33), y: r2(cy + 26.8), size: 2.5, weight: '400', align: 'start', color: '#0055ff', text: 'BLUE #0055FF = ENGRAVE / GUIDE' });
    }

    return {
      spec,
      layout,
      w: layout.sheetW,
      h: layout.sheetH,
      cutPaths,
      guidePaths,
      guideLines,
      guideRects,
      texts
    };
  }

  /* ------------------------------------------------------------------------
     6. SVG Serializer (Preview & Editable SVG)
     ------------------------------------------------------------------------ */
  function translatePathD(d, tx, ty) {
    // Translate M/L/Q/C path tokens cleanly into absolute sheet coordinates
    // so LightBurn / Glowforge / Illustrator never suffer nested transform quirks!
    const tokens = d.match(/[MLQCZ]|-?\d*\.?\d+/g) || [];
    let out = '';
    let i = 0;
    while (i < tokens.length) {
      const cmd = tokens[i++];
      if (cmd === 'Z') {
        out += ' Z';
      } else if (cmd === 'M' || cmd === 'L') {
        const x = Number(tokens[i++]) + tx;
        const y = Number(tokens[i++]) + ty;
        out += (out ? ' ' : '') + `${cmd} ${fmt(r3(x))} ${fmt(r3(y))}`;
      } else if (cmd === 'Q') {
        const cx = Number(tokens[i++]) + tx;
        const cy = Number(tokens[i++]) + ty;
        const x = Number(tokens[i++]) + tx;
        const y = Number(tokens[i++]) + ty;
        out += ` Q ${fmt(r3(cx))} ${fmt(r3(cy))} ${fmt(r3(x))} ${fmt(r3(y))}`;
      } else if (cmd === 'C') {
        const c1x = Number(tokens[i++]) + tx;
        const c1y = Number(tokens[i++]) + ty;
        const c2x = Number(tokens[i++]) + tx;
        const c2y = Number(tokens[i++]) + ty;
        const x = Number(tokens[i++]) + tx;
        const y = Number(tokens[i++]) + ty;
        out += ` C ${fmt(r3(c1x))} ${fmt(r3(c1y))} ${fmt(r3(c2x))} ${fmt(r3(c2y))} ${fmt(r3(x))} ${fmt(r3(y))}`;
      }
    }
    return out;
  }

  function serializeBlueprintSvg(bp, opts = {}) {
    const forPreview = Boolean(opts.forPreview);
    const xmlDecl = opts.xmlDecl ? '<?xml version="1.0" encoding="UTF-8"?>\n' : '';
    const previewStroke = bp.spec.strokeMm <= 0.03 ? 0.22
      : (bp.spec.strokeMm <= 0.15 ? 0.38 : 0.62);
    const strokeW = forPreview ? previewStroke : bp.spec.strokeMm;
    const fontFamily = opts.forEditable ? 'Inter, sans-serif' : "'Inter', sans-serif";

    let cutBody = '';
    bp.cutPaths.forEach(p => {
      const absD = translatePathD(p.d, p.tx, p.ty);
      cutBody += `    <path d="${absD}"/>\n`;
    });

    let engraveBody = '';
    // On screen preview, show crisp dashed blue material-sheet boundary frame (non-cut guide)
    if (forPreview) {
      const bw = fmt(bp.w - 4);
      const bh = fmt(bp.h - 4);
      engraveBody += `    <rect x="2" y="2" width="${bw}" height="${bh}" fill="none" stroke="#2563eb" stroke-width="0.35" stroke-dasharray="3.5 2.5" opacity="0.45"/>\n`;
    }
    bp.guideRects.forEach(r => {
      const dash = r.dash ? ` stroke-dasharray="${r.dash.join(' ')}"` : '';
      engraveBody += `    <rect x="${fmt(r.x)}" y="${fmt(r.y)}" width="${fmt(r.w)}" height="${fmt(r.h)}" fill="none" stroke="${r.stroke}" stroke-width="${r.width}"${dash}/>\n`;
    });
    bp.guideLines.forEach(l => {
      const dash = l.dash ? ` stroke-dasharray="${l.dash.join(' ')}"` : '';
      engraveBody += `    <line x1="${fmt(l.x1)}" y1="${fmt(l.y1)}" x2="${fmt(l.x2)}" y2="${fmt(l.y2)}" stroke="${l.stroke}" stroke-width="${l.width}"${dash}/>\n`;
    });
    // Group paired panel title + dimension labels cleanly into semantic <g> blocks for CAD/Illustrator
    let iTx = 0;
    while (iTx < bp.texts.length) {
      const tx = bp.texts[iTx];
      if (tx.group) {
        const grp = tx.group;
        let grpBody = '';
        while (iTx < bp.texts.length && bp.texts[iTx].group === grp) {
          const item = bp.texts[iTx++];
          const anchor = item.align && item.align !== 'start' ? ` text-anchor="${item.align}"` : '';
          const weight = item.weight && item.weight !== '400' ? ` font-weight="${item.weight}"` : '';
          grpBody += `      <text x="${fmt(item.x)}" y="${fmt(item.y)}" font-family="${fontFamily}" font-size="${fmt(item.size)}"${weight}${anchor} fill="${item.color}">${escapeXml(item.text)}</text>\n`;
        }
        engraveBody += `    <g id="Label_${escapeXml(grp)}">\n${grpBody}    </g>\n`;
      } else {
        const anchor = tx.align && tx.align !== 'start' ? ` text-anchor="${tx.align}"` : '';
        const weight = tx.weight && tx.weight !== '400' ? ` font-weight="${tx.weight}"` : '';
        engraveBody += `    <text x="${fmt(tx.x)}" y="${fmt(tx.y)}" font-family="${fontFamily}" font-size="${fmt(tx.size)}"${weight}${anchor} fill="${tx.color}">${escapeXml(tx.text)}</text>\n`;
        iTx++;
      }
    }

    // Preview SVG locks 100% to its container sheet (never overflows on Fit/100%/Zoom);
    // Exported SVG carries exact physical mm or in dimensions for LightBurn/Glowforge/Illustrator.
    const isIn = bp.spec.unit === 'in';
    const physW = isIn ? `${Number((bp.w / 25.4).toFixed(4))}in` : `${fmt(bp.w)}mm`;
    const physH = isIn ? `${Number((bp.h / 25.4).toFixed(4))}in` : `${fmt(bp.h)}mm`;
    const sizeAttrs = forPreview
      ? `width="100%" height="100%" preserveAspectRatio="xMidYMid meet"`
      : `width="${physW}" height="${physH}"`;

    let svg = `${xmlDecl}<svg xmlns="http://www.w3.org/2000/svg" version="1.1" ${sizeAttrs} viewBox="0 0 ${fmt(bp.w)} ${fmt(bp.h)}">\n`;
    svg += `  <g id="Cut_Lines" fill="none" stroke="#ff0000" stroke-width="${fmt(strokeW)}" stroke-linecap="round" stroke-linejoin="round">\n${cutBody}  </g>\n`;
    if (engraveBody) {
      svg += `  <g id="Engrave_Guides">\n${engraveBody}  </g>\n`;
    }
    svg += `</svg>`;
    return svg;
  }

  /* ------------------------------------------------------------------------
     7. Live 3D Isometric Assembly Preview SVG (Adaptive Light/Dark, Borderless)
     ------------------------------------------------------------------------ */
  function buildIsometricSvg(spec, isDark = false) {
    const W = spec.outerW;
    const D = spec.outerD;
    const H = spec.baseH;
    const isLift = spec.lidStyle === 'liftoff';
    const isClosed = spec.lidStyle === 'closed';
    const isScoop = spec.lidStyle === 'scoop';
    const liftGap = isLift ? Math.max(14, H * 0.28) : 0;

    // Theme-adaptive studio blueprint palette (borderless over Light #F3F4F6 or Dark #1C1C1F)
    const pal = isDark ? {
      stroke: '#e4e4e7',
      innerStroke: '#71717a',
      frontFill: '#2f323b',
      rightFill: '#252830',
      topFill: '#3b3f4a',
      innerBack: '#1c1e24',
      innerSide: '#22252d',
      innerFloor: '#181a20',
      lidFront: '#2563eb',
      lidRight: '#1d4ed8',
      lidTop: '#60a5fa',
      lidStroke: '#93c5fd',
      divFill1: 'rgba(96,165,250,0.22)',
      divFill2: 'rgba(96,165,250,0.32)',
      accent: '#60a5fa',
      dimTxt: '#a1a1aa'
    } : {
      stroke: '#1e293b',
      innerStroke: '#64748b',
      frontFill: '#ffffff',
      rightFill: '#dce3ee',
      topFill: '#f8fafc',
      innerBack: '#bcc7d6',
      innerSide: '#cfd8e4',
      innerFloor: '#d9e1ec',
      lidFront: '#bfdbfe',
      lidRight: '#93c5fd',
      lidTop: '#eff6ff',
      lidStroke: '#1d4ed8',
      divFill1: 'rgba(37,99,235,0.16)',
      divFill2: 'rgba(37,99,235,0.24)',
      accent: '#2563eb',
      dimTxt: '#475569'
    };

    const cos30 = 0.8660254;
    const sin30 = 0.5;
    const proj = (x, y, z) => [(x - y) * cos30, (x + y) * sin30 - z];

    const corners = [
      proj(0, 0, 0), proj(W, 0, 0), proj(0, D, 0), proj(W, D, 0),
      proj(0, 0, H + liftGap + (isLift ? spec.t : 0)),
      proj(W, 0, H + liftGap + (isLift ? spec.t : 0)),
      proj(0, D, H + liftGap + (isLift ? spec.t : 0)),
      proj(W, D, H + liftGap + (isLift ? spec.t : 0))
    ];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    corners.forEach(([px, py]) => {
      minX = Math.min(minX, px); maxX = Math.max(maxX, px);
      minY = Math.min(minY, py); maxY = Math.max(maxY, py);
    });

    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const vw = 216, vh = 148;
    const scale = Math.min((vw - 44) / spanX, (vh - 30) / spanY);
    const ox = vw / 2 - ((minX + maxX) / 2) * scale - 4;
    const oy = vh / 2 - ((minY + maxY) / 2) * scale + 2;

    const P = (x, y, z) => {
      const [px, py] = proj(x, y, z);
      return `${(ox + px * scale).toFixed(1)},${(oy + py * scale).toFixed(1)}`;
    };
    const Pxy = (x, y, z) => {
      const [px, py] = proj(x, y, z);
      return [ox + px * scale, oy + py * scale];
    };

    let els = '';

    // Interior cavity + dividers when open/scoop/liftoff
    if (!isClosed) {
      els += `<polygon points="${P(0,0,0)} ${P(W,0,0)} ${P(W,0,H)} ${P(0,0,H)}" fill="${pal.innerBack}" stroke="${pal.innerStroke}" stroke-width="0.9"/>`;
      els += `<polygon points="${P(0,0,0)} ${P(0,D,0)} ${P(0,D,H)} ${P(0,0,H)}" fill="${pal.innerSide}" stroke="${pal.innerStroke}" stroke-width="0.9"/>`;
      els += `<polygon points="${P(0,0,0)} ${P(W,0,0)} ${P(W,D,0)} ${P(0,D,0)}" fill="${pal.innerFloor}" stroke="${pal.innerStroke}" stroke-width="0.7"/>`;

      const dh = Math.min(H, spec.divH + spec.t);
      for (let i = 1; i <= spec.divX; i++) {
        const x = (W * i) / (spec.divX + 1);
        els += `<polygon points="${P(x,0,0)} ${P(x,D,0)} ${P(x,D,dh)} ${P(x,0,dh)}" fill="${pal.divFill1}" stroke="${pal.accent}" stroke-width="1"/>`;
      }
      for (let j = 1; j <= spec.divY; j++) {
        const y = (D * j) / (spec.divY + 1);
        els += `<polygon points="${P(0,y,0)} ${P(W,y,0)} ${P(W,y,dh)} ${P(0,y,dh)}" fill="${pal.divFill2}" stroke="${pal.accent}" stroke-width="1"/>`;
      }
    }

    // Front face (y = D, x = 0..W)
    if (isScoop) {
      const sL = (W - spec.scoopW) / 2;
      const sR = (W + spec.scoopW) / 2;
      const [p0x, p0y] = Pxy(0, D, H);
      const [pLx, pLy] = Pxy(sL, D, H);
      const [pCx, pCy] = Pxy(W / 2, D, H - spec.scoopD * 1.15);
      const [pRx, pRy] = Pxy(sR, D, H);
      const [p1x, p1y] = Pxy(W, D, H);
      const [b1x, b1y] = Pxy(W, D, 0);
      const [b0x, b0y] = Pxy(0, D, 0);
      els += `<path d="M ${p0x.toFixed(1)} ${p0y.toFixed(1)} L ${pLx.toFixed(1)} ${pLy.toFixed(1)} Q ${pCx.toFixed(1)} ${pCy.toFixed(1)} ${pRx.toFixed(1)} ${pRy.toFixed(1)} L ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${b1x.toFixed(1)} ${b1y.toFixed(1)} L ${b0x.toFixed(1)} ${b0y.toFixed(1)} Z" fill="${pal.frontFill}" stroke="${pal.stroke}" stroke-width="1.35" stroke-linejoin="round"/>`;
    } else {
      els += `<polygon points="${P(0,D,0)} ${P(W,D,0)} ${P(W,D,H)} ${P(0,D,H)}" fill="${pal.frontFill}" stroke="${pal.stroke}" stroke-width="1.35" stroke-linejoin="round"/>`;
    }

    // Right face (x = W, y = 0..D)
    els += `<polygon points="${P(W,0,0)} ${P(W,D,0)} ${P(W,D,H)} ${P(W,0,H)}" fill="${pal.rightFill}" stroke="${pal.stroke}" stroke-width="1.35" stroke-linejoin="round"/>`;

    // Closed top face
    if (isClosed) {
      els += `<polygon points="${P(0,0,H)} ${P(W,0,H)} ${P(W,D,H)} ${P(0,D,H)}" fill="${pal.topFill}" stroke="${pal.stroke}" stroke-width="1.35" stroke-linejoin="round"/>`;
      for (let i = 1; i <= spec.divX; i++) {
        const x = (W * i) / (spec.divX + 1);
        const [a, b] = Pxy(x, 0, H);
        const [c, d] = Pxy(x, D, H);
        els += `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}" stroke="${pal.accent}" stroke-width="0.95" stroke-dasharray="2.5 2"/>`;
      }
      for (let j = 1; j <= spec.divY; j++) {
        const y = (D * j) / (spec.divY + 1);
        const [a, b] = Pxy(0, y, H);
        const [c, d] = Pxy(W, y, H);
        els += `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}" stroke="${pal.accent}" stroke-width="0.95" stroke-dasharray="2.5 2"/>`;
      }
    }

    // Floating exploded Lift-Off Lid
    if (isLift) {
      const lz = H + liftGap;
      const lt = Math.max(spec.t, 2.6);
      [[0, D], [W, D], [W, 0]].forEach(([cx, cy]) => {
        const [x1, y1] = Pxy(cx, cy, H + 2);
        const [x2, y2] = Pxy(cx, cy, lz - 2);
        els += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${pal.accent}" stroke-width="0.9" stroke-dasharray="2.2 2" opacity="0.75"/>`;
      });
      els += `<polygon points="${P(0,D,lz)} ${P(W,D,lz)} ${P(W,D,lz+lt)} ${P(0,D,lz+lt)}" fill="${pal.lidFront}" stroke="${pal.lidStroke}" stroke-width="1.05"/>`;
      els += `<polygon points="${P(W,0,lz)} ${P(W,D,lz)} ${P(W,D,lz+lt)} ${P(W,0,lz+lt)}" fill="${pal.lidRight}" stroke="${pal.lidStroke}" stroke-width="1.05"/>`;
      els += `<polygon points="${P(0,0,lz+lt)} ${P(W,0,lz+lt)} ${P(W,D,lz+lt)} ${P(0,D,lz+lt)}" fill="${pal.lidTop}" stroke="${pal.lidStroke}" stroke-width="1.2"/>`;
    }

    // Dimension labels (W, D, H)
    const [wx, wy] = Pxy(W / 2, D, 0);
    const [dx, dy] = Pxy(W, D / 2, 0);
    const [hx, hy] = Pxy(W, 0, H / 2);
    const u = spec.unit === 'in' ? '"' : '';
    const vW = spec.unit === 'in' ? (spec.outerW / 25.4).toFixed(1) : spec.outerW;
    const vD = spec.unit === 'in' ? (spec.outerD / 25.4).toFixed(1) : spec.outerD;
    const vH = spec.unit === 'in' ? (spec.outerH / 25.4).toFixed(1) : spec.outerH;

    els += `<text x="${(wx - 4).toFixed(1)}" y="${(wy + 13).toFixed(1)}" font-family="Inter,sans-serif" font-size="9.5" font-weight="700" fill="${pal.accent}" text-anchor="middle">W ${vW}${u}</text>`;
    els += `<text x="${(dx + 10).toFixed(1)}" y="${(dy + 11).toFixed(1)}" font-family="Inter,sans-serif" font-size="9.5" font-weight="700" fill="${pal.dimTxt}" text-anchor="start">D ${vD}${u}</text>`;
    els += `<text x="${(hx + 8).toFixed(1)}" y="${(hy + 3).toFixed(1)}" font-family="Inter,sans-serif" font-size="9.5" font-weight="700" fill="${pal.dimTxt}" text-anchor="start">H ${vH}${u}</text>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${els}</svg>`;
  }

  MB.engine = {
    r2, r3, fmt, escapeXml,
    computeSpec,
    buildPanels,
    layoutPanels,
    buildBlueprint,
    translatePathD,
    serializeBlueprintSvg,
    buildIsometricSvg
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MB.engine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
