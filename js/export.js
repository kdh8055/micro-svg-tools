/* ==========================================================================
   Micro Studio — 1호기 Laser Cut Box SVG Generator
   Unified 4-Format Exporter:
   1. Print-Ready 1:1 Vector PDF (jsPDF true-scale M/L/Q/C vector paths)
   2. 300dpi JPG Reference Image
   3. Editable Text SVG (Transparent, zero clip-masks, #ff0000 Cut / #0055ff Engrave)
   4. Outline Path SVG (opentype.js glyph outlines + built-in offline vector fallback)
   ========================================================================== */
(function (root) {
  'use strict';

  const MB = (root.MB = root.MB || {});
  const otCache = new Map();

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function fileBase(bp) {
    const s = bp.spec;
    const lid = s.lidStyle;
    const div = (s.divX || s.divY) ? `_div${s.divX}x${s.divY}` : '';
    if (s.unit === 'in') {
      const w = (s.outerW / 25.4).toFixed(2);
      const d = (s.outerD / 25.4).toFixed(2);
      const h = (s.outerH / 25.4).toFixed(2);
      const t = (s.t / 25.4).toFixed(2);
      return `MicroStudio_LaserBox_${w}x${d}x${h}in_T${t}in_${lid}${div}`;
    }
    return `MicroStudio_LaserBox_${Math.round(s.outerW)}x${Math.round(s.outerD)}x${Math.round(s.outerH)}mm_T${s.t}_${lid}${div}`;
  }

  /* ---------- 1. Editable Text SVG ---------- */
  function exportEditableSvg(bp) {
    const svgStr = MB.engine.serializeBlueprintSvg(bp, { forPreview: false, xmlDecl: true, forEditable: true });
    downloadBlob(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }), `${fileBase(bp)}.svg`);
  }

  /* ---------- 2. Outline Path SVG (opentype.js + offline vector stroke fallback) ---------- */
  async function loadOpentype(weight) {
    const key = weight === '700' ? 'bold' : 'regular';
    if (otCache.has(key)) return otCache.get(key);
    if (!root.opentype) return null;
    const urls = (MB.CONSTANTS && MB.CONSTANTS.FONT_URLS && MB.CONSTANTS.FONT_URLS[key]) || [];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const buf = await res.arrayBuffer();
        const font = root.opentype.parse(buf);
        otCache.set(key, font);
        return font;
      } catch (_) {
        // try next CDN fallback
      }
    }
    return null;
  }

  // Minimal clean vector stroke glyph map (0..1 x 0..1 normalized) for 100% offline resilience
  const STROKE_GLYPHS = {
    'A': 'M 0 1 L 0.5 0 L 1 1 M 0.18 0.65 L 0.82 0.65',
    'B': 'M 0 0 L 0 1 L 0.7 1 L 0.9 0.82 L 0.9 0.62 L 0.7 0.5 L 0 0.5 M 0.7 0.5 L 0.85 0.36 L 0.85 0.16 L 0.65 0 L 0 0',
    'C': 'M 0.95 0.2 L 0.75 0 L 0.25 0 L 0 0.25 L 0 0.75 L 0.25 1 L 0.75 1 L 0.95 0.8',
    'D': 'M 0 0 L 0 1 L 0.65 1 L 0.95 0.72 L 0.95 0.28 L 0.65 0 Z',
    'E': 'M 0.9 0 L 0 0 L 0 1 L 0.9 1 M 0 0.5 L 0.72 0.5',
    'F': 'M 0.9 0 L 0 0 L 0 1 M 0 0.5 L 0.72 0.5',
    'G': 'M 0.95 0.2 L 0.75 0 L 0.25 0 L 0 0.25 L 0 0.75 L 0.25 1 L 0.8 1 L 0.95 0.8 L 0.95 0.52 L 0.55 0.52',
    'H': 'M 0 0 L 0 1 M 0.9 0 L 0.9 1 M 0 0.5 L 0.9 0.5',
    'I': 'M 0.2 0 L 0.8 0 M 0.5 0 L 0.5 1 M 0.2 1 L 0.8 1',
    'J': 'M 0.85 0 L 0.85 0.75 L 0.6 1 L 0.25 1 L 0.05 0.8',
    'K': 'M 0 0 L 0 1 M 0.9 0 L 0 0.55 L 0.92 1',
    'L': 'M 0 0 L 0 1 L 0.85 1',
    'M': 'M 0 1 L 0 0 L 0.5 0.6 L 1 0 L 1 1',
    'N': 'M 0 1 L 0 0 L 0.9 1 L 0.9 0',
    'O': 'M 0.25 0 L 0.75 0 L 1 0.25 L 1 0.75 L 0.75 1 L 0.25 1 L 0 0.75 L 0 0.25 Z',
    'P': 'M 0 1 L 0 0 L 0.7 0 L 0.95 0.2 L 0.95 0.38 L 0.7 0.55 L 0 0.55',
    'Q': 'M 0.25 0 L 0.75 0 L 1 0.25 L 1 0.75 L 0.75 1 L 0.25 1 L 0 0.75 L 0 0.25 Z M 0.6 0.68 L 1.05 1.05',
    'R': 'M 0 1 L 0 0 L 0.7 0 L 0.92 0.2 L 0.92 0.36 L 0.7 0.52 L 0 0.52 M 0.55 0.52 L 0.95 1',
    'S': 'M 0.9 0.16 L 0.7 0 L 0.25 0 L 0.05 0.18 L 0.05 0.34 L 0.25 0.48 L 0.72 0.54 L 0.95 0.7 L 0.95 0.85 L 0.72 1 L 0.22 1 L 0.02 0.82',
    'T': 'M 0 0 L 1 0 M 0.5 0 L 0.5 1',
    'U': 'M 0 0 L 0 0.75 L 0.25 1 L 0.75 1 L 0.95 0.75 L 0.95 0',
    'V': 'M 0 0 L 0.5 1 L 1 0',
    'W': 'M 0 0 L 0.22 1 L 0.5 0.42 L 0.78 1 L 1 0',
    'X': 'M 0 0 L 0.95 1 M 0.95 0 L 0 1',
    'Y': 'M 0 0 L 0.48 0.52 L 0.96 0 M 0.48 0.52 L 0.48 1',
    'Z': 'M 0 0 L 0.95 0 L 0 1 L 0.95 1',
    '0': 'M 0.2 0 L 0.75 0 L 0.95 0.2 L 0.95 0.8 L 0.75 1 L 0.2 1 L 0 0.8 L 0 0.2 Z M 0.15 0.85 L 0.8 0.15',
    '1': 'M 0.22 0.22 L 0.52 0 L 0.52 1 M 0.2 1 L 0.85 1',
    '2': 'M 0.05 0.22 L 0.28 0 L 0.72 0 L 0.95 0.22 L 0.95 0.4 L 0.05 1 L 0.95 1',
    '3': 'M 0.08 0.15 L 0.28 0 L 0.72 0 L 0.92 0.2 L 0.92 0.36 L 0.65 0.48 L 0.38 0.48 M 0.65 0.48 L 0.95 0.65 L 0.95 0.82 L 0.72 1 L 0.25 1 L 0.05 0.85',
    '4': 'M 0.72 1 L 0.72 0 L 0.05 0.68 L 0.98 0.68',
    '5': 'M 0.9 0 L 0.12 0 L 0.08 0.45 L 0.7 0.45 L 0.95 0.65 L 0.95 0.82 L 0.72 1 L 0.22 1 L 0.05 0.84',
    '6': 'M 0.85 0.14 L 0.65 0 L 0.25 0 L 0.05 0.25 L 0.05 0.8 L 0.25 1 L 0.72 1 L 0.95 0.78 L 0.95 0.6 L 0.72 0.45 L 0.05 0.45',
    '7': 'M 0.05 0 L 0.95 0 L 0.35 1',
    '8': 'M 0.25 0.48 L 0.08 0.35 L 0.08 0.18 L 0.28 0 L 0.72 0 L 0.92 0.18 L 0.92 0.35 L 0.75 0.48 L 0.25 0.48 L 0.05 0.65 L 0.05 0.82 L 0.28 1 L 0.72 1 L 0.95 0.82 L 0.95 0.65 L 0.75 0.48',
    '9': 'M 0.1 0.86 L 0.3 1 L 0.72 1 L 0.95 0.75 L 0.95 0.2 L 0.72 0 L 0.25 0 L 0.05 0.22 L 0.05 0.38 L 0.28 0.52 L 0.95 0.52',
    '-': 'M 0.12 0.55 L 0.85 0.55',
    '.': 'M 0.42 0.92 L 0.56 0.92 L 0.56 1 L 0.42 1 Z',
    '·': 'M 0.42 0.45 L 0.56 0.45 L 0.56 0.58 L 0.42 0.58 Z',
    '=': 'M 0.1 0.38 L 0.9 0.38 M 0.1 0.66 L 0.9 0.66',
    '/': 'M 0.85 0 L 0.15 1',
    '×': 'M 0.15 0.25 L 0.85 0.85 M 0.85 0.25 L 0.15 0.85',
    '(': 'M 0.72 0 L 0.35 0.25 L 0.35 0.75 L 0.72 1',
    ')': 'M 0.28 0 L 0.65 0.25 L 0.65 0.75 L 0.28 1',
    '"': 'M 0.3 0 L 0.3 0.32 M 0.65 0 L 0.65 0.32',
    '%': 'M 0.88 0 L 0.12 1 M 0.15 0.15 L 0.32 0.15 L 0.32 0.32 L 0.15 0.32 Z M 0.68 0.68 L 0.85 0.68 L 0.85 0.85 L 0.68 0.85 Z',
    '#': 'M 0.32 0 L 0.2 1 M 0.76 0 L 0.64 1 M 0.05 0.35 L 0.95 0.35 M 0.02 0.68 L 0.92 0.68',
    ':': 'M 0.42 0.32 L 0.56 0.32 L 0.56 0.44 L 0.42 0.44 Z M 0.42 0.78 L 0.56 0.78 L 0.56 0.9 L 0.42 0.9 Z'
  };

  function buildFallbackStrokeTextPath(tx) {
    const str = String(tx.text || '').toUpperCase();
    const h = tx.size * 0.72;
    const cw = h * 0.58;
    const gap = h * 0.22;
    const totalW = Math.max(0, str.length * (cw + gap) - gap);
    let x0 = tx.x;
    if (tx.align === 'middle') x0 = tx.x - totalW / 2;
    else if (tx.align === 'end') x0 = tx.x - totalW;
    const y0 = tx.y - h;
    let d = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const g = STROKE_GLYPHS[ch];
      if (g) {
        const cx = x0 + i * (cw + gap);
        const tokens = g.match(/[MLZ]|-?\d*\.?\d+/g) || [];
        let k = 0;
        while (k < tokens.length) {
          const cmd = tokens[k++];
          if (cmd === 'Z') {
            d += ' Z';
          } else {
            const gx = cx + Number(tokens[k++]) * cw;
            const gy = y0 + Number(tokens[k++]) * h;
            d += (d ? ' ' : '') + `${cmd} ${gx.toFixed(2)} ${gy.toFixed(2)}`;
          }
        }
      }
    }
    return d;
  }

  async function exportOutlineSvg(bp, onStatus) {
    const { fmt, translatePathD } = MB.engine;
    if (onStatus) onStatus('Loading vector font for path outlines...');

    const [fontReg, fontBold] = await Promise.all([
      loadOpentype('400'),
      loadOpentype('700')
    ]);

    if (onStatus) onStatus('Converting all labels to pure vector paths...');

    let cutBody = '';
    bp.cutPaths.forEach(p => {
      cutBody += `    <path d="${translatePathD(p.d, p.tx, p.ty)}"/>\n`;
    });

    let engraveBody = '';
    bp.guideRects.forEach(r => {
      const dash = r.dash ? ` stroke-dasharray="${r.dash.join(' ')}"` : '';
      engraveBody += `    <rect x="${fmt(r.x)}" y="${fmt(r.y)}" width="${fmt(r.w)}" height="${fmt(r.h)}" fill="none" stroke="${r.stroke}" stroke-width="${r.width}"${dash}/>\n`;
    });
    bp.guideLines.forEach(l => {
      const dash = l.dash ? ` stroke-dasharray="${l.dash.join(' ')}"` : '';
      engraveBody += `    <line x1="${fmt(l.x1)}" y1="${fmt(l.y1)}" x2="${fmt(l.x2)}" y2="${fmt(l.y2)}" stroke="${l.stroke}" stroke-width="${l.width}"${dash}/>\n`;
    });

    const renderTextOutline = (tx, indent) => {
      const font = (tx.weight === '700' ? fontBold : fontReg) || fontReg || fontBold;
      if (font) {
        const adv = font.getAdvanceWidth(tx.text, tx.size);
        let drawX = tx.x;
        if (tx.align === 'middle') drawX = tx.x - adv / 2;
        else if (tx.align === 'end') drawX = tx.x - adv;
        const pathData = font.getPath(tx.text, drawX, tx.y, tx.size).toPathData(2);
        return pathData ? `${indent}<path d="${pathData}" fill="${tx.color}" stroke="none"/>\n` : '';
      }
      const fbD = buildFallbackStrokeTextPath(tx);
      return fbD ? `${indent}<path d="${fbD}" fill="none" stroke="${tx.color}" stroke-width="${(tx.size * 0.1).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>\n` : '';
    };

    let iTx = 0;
    while (iTx < bp.texts.length) {
      const tx = bp.texts[iTx];
      if (tx.group) {
        const grp = tx.group;
        let grpBody = '';
        while (iTx < bp.texts.length && bp.texts[iTx].group === grp) {
          grpBody += renderTextOutline(bp.texts[iTx++], '      ');
        }
        if (grpBody) engraveBody += `    <g id="Label_${grp}">\n${grpBody}    </g>\n`;
      } else {
        engraveBody += renderTextOutline(tx, '    ');
        iTx++;
      }
    }

    const isIn = bp.spec.unit === 'in';
    const physW = isIn ? `${Number((bp.w / 25.4).toFixed(4))}in` : `${fmt(bp.w)}mm`;
    const physH = isIn ? `${Number((bp.h / 25.4).toFixed(4))}in` : `${fmt(bp.h)}mm`;
    let svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${physW}" height="${physH}" viewBox="0 0 ${fmt(bp.w)} ${fmt(bp.h)}">\n`;
    svg += `  <g id="Cut_Lines" fill="none" stroke="#ff0000" stroke-width="${fmt(bp.spec.strokeMm)}" stroke-linecap="round" stroke-linejoin="round">\n${cutBody}  </g>\n`;
    if (engraveBody) {
      svg += `  <g id="Engrave_Guides">\n${engraveBody}  </g>\n`;
    }
    svg += `</svg>`;

    downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${fileBase(bp)}_Outline.svg`);
  }

  /* ---------- 3. 300dpi JPG Reference Image ---------- */
  function drawPathOnCtx(ctx, absD) {
    const tokens = absD.match(/[MLQCZ]|-?\d*\.?\d+/g) || [];
    ctx.beginPath();
    let i = 0;
    while (i < tokens.length) {
      const cmd = tokens[i++];
      if (cmd === 'M') {
        ctx.moveTo(Number(tokens[i++]), Number(tokens[i++]));
      } else if (cmd === 'L') {
        ctx.lineTo(Number(tokens[i++]), Number(tokens[i++]));
      } else if (cmd === 'Q') {
        ctx.quadraticCurveTo(Number(tokens[i++]), Number(tokens[i++]), Number(tokens[i++]), Number(tokens[i++]));
      } else if (cmd === 'C') {
        ctx.bezierCurveTo(Number(tokens[i++]), Number(tokens[i++]), Number(tokens[i++]), Number(tokens[i++]), Number(tokens[i++]), Number(tokens[i++]));
      } else if (cmd === 'Z') {
        ctx.closePath();
      }
    }
    ctx.stroke();
  }

  async function exportJpg(bp, onStatus) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const isMobile = root.innerWidth <= 960;
    let dpi = isMobile ? 220 : 300;
    const maxPx = isMobile ? 3200 : 4800;
    let pxPerMm = dpi / 25.4;
    if (Math.max(bp.w, bp.h) * pxPerMm > maxPx) {
      pxPerMm = maxPx / Math.max(bp.w, bp.h);
      dpi = Math.round(pxPerMm * 25.4);
    }
    if (onStatus) onStatus(`Rendering ${dpi} DPI JPG...`);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bp.w * pxPerMm);
    canvas.height = Math.round(bp.h * pxPerMm);
    const ctx = canvas.getContext('2d');
    ctx.scale(pxPerMm, pxPerMm);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, bp.w, bp.h);

    // Cut lines (ensure readable minimum visual stroke on raster)
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = Math.max(0.28, bp.spec.strokeMm);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash([]);
    bp.cutPaths.forEach(p => {
      drawPathOnCtx(ctx, MB.engine.translatePathD(p.d, p.tx, p.ty));
    });

    // Guide rects & lines
    bp.guideRects.forEach(r => {
      ctx.save();
      ctx.strokeStyle = r.stroke;
      ctx.lineWidth = Math.max(0.22, r.width);
      ctx.setLineDash(r.dash || []);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.restore();
    });
    bp.guideLines.forEach(l => {
      ctx.save();
      ctx.strokeStyle = l.stroke;
      ctx.lineWidth = Math.max(0.2, l.width);
      ctx.setLineDash(l.dash || []);
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.restore();
    });

    // Texts (100% SIL OFL Google Font Inter)
    ctx.textBaseline = 'alphabetic';
    bp.texts.forEach(tx => {
      ctx.save();
      ctx.fillStyle = tx.color;
      ctx.font = `${tx.weight || '400'} ${tx.size}px 'Inter', sans-serif`;
      ctx.textAlign = tx.align === 'middle' ? 'center' : (tx.align === 'end' ? 'right' : 'left');
      ctx.fillText(tx.text, tx.x, tx.y);
      ctx.restore();
    });

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('JPG encode failed'))), 'image/jpeg', 0.94);
    });
    canvas.width = 0;
    canvas.height = 0;
    downloadBlob(blob, `${fileBase(bp)}_${dpi}dpi.jpg`);
  }

  /* ---------- 4. Print-Ready 1:1 Vector PDF (jsPDF) ---------- */
  function drawSvgPathToPdf(doc, absD) {
    const tokens = absD.match(/[MLQCZ]|-?\d*\.?\d+/g) || [];
    let i = 0;
    let cx = 0, cy = 0, sx = 0, sy = 0;
    while (i < tokens.length) {
      const cmd = tokens[i++];
      if (cmd === 'M') {
        cx = Number(tokens[i++]); cy = Number(tokens[i++]);
        sx = cx; sy = cy;
      } else if (cmd === 'L') {
        const nx = Number(tokens[i++]), ny = Number(tokens[i++]);
        doc.line(cx, cy, nx, ny);
        cx = nx; cy = ny;
      } else if (cmd === 'Q') {
        const qx = Number(tokens[i++]), qy = Number(tokens[i++]);
        const nx = Number(tokens[i++]), ny = Number(tokens[i++]);
        const steps = 12;
        let px = cx, py = cy;
        for (let s = 1; s <= steps; s++) {
          const u = s / steps, mu = 1 - u;
          const x = mu * mu * cx + 2 * mu * u * qx + u * u * nx;
          const y = mu * mu * cy + 2 * mu * u * qy + u * u * ny;
          doc.line(px, py, x, y);
          px = x; py = y;
        }
        cx = nx; cy = ny;
      } else if (cmd === 'C') {
        const c1x = Number(tokens[i++]), c1y = Number(tokens[i++]);
        const c2x = Number(tokens[i++]), c2y = Number(tokens[i++]);
        const nx = Number(tokens[i++]), ny = Number(tokens[i++]);
        const steps = 18;
        let px = cx, py = cy;
        for (let s = 1; s <= steps; s++) {
          const u = s / steps, mu = 1 - u;
          const x = mu * mu * mu * cx + 3 * mu * mu * u * c1x + 3 * mu * u * u * c2x + u * u * u * nx;
          const y = mu * mu * mu * cy + 3 * mu * mu * u * c1y + 3 * mu * u * u * c2y + u * u * u * ny;
          doc.line(px, py, x, y);
          px = x; py = y;
        }
        cx = nx; cy = ny;
      } else if (cmd === 'Z') {
        if (Math.hypot(cx - sx, cy - sy) > 0.001) {
          doc.line(cx, cy, sx, sy);
        }
        cx = sx; cy = sy;
      }
    }
  }

  async function exportPdf(bp, onStatus) {
    if (!root.jspdf || !root.jspdf.jsPDF) throw new Error('jsPDF library failed to load.');
    if (onStatus) onStatus('Generating 1:1 true-scale vector PDF...');
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({
      orientation: bp.w >= bp.h ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [bp.w, bp.h],
      compress: true
    });

    // White background
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, bp.w, bp.h, 'F');

    // Red Vector Cut Lines
    doc.setDrawColor(255, 0, 0);
    doc.setLineWidth(bp.spec.strokeMm);
    doc.setLineDashPattern([], 0);
    bp.cutPaths.forEach(p => {
      drawSvgPathToPdf(doc, MB.engine.translatePathD(p.d, p.tx, p.ty));
    });

    // Blue Vector Guides & Labels
    doc.setDrawColor(0, 85, 255);
    bp.guideRects.forEach(r => {
      doc.setLineWidth(r.width);
      doc.setLineDashPattern(r.dash || [], 0);
      doc.rect(r.x, r.y, r.w, r.h, 'S');
    });
    bp.guideLines.forEach(l => {
      doc.setLineWidth(l.width);
      doc.setLineDashPattern(l.dash || [], 0);
      doc.line(l.x1, l.y1, l.x2, l.y2);
    });
    doc.setLineDashPattern([], 0);

    // Vector-outlined Inter text paths (100% SIL OFL, zero Helvetica/OS fonts!)
    const [fontReg, fontBold] = await Promise.all([
      loadOpentype('400'),
      loadOpentype('700')
    ]);
    doc.setFillColor(0, 85, 255);
    doc.setDrawColor(0, 85, 255);
    bp.texts.forEach(tx => {
      const font = (tx.weight === '700' ? fontBold : fontReg) || fontReg || fontBold;
      if (font && typeof doc.path === 'function') {
        const adv = font.getAdvanceWidth(tx.text, tx.size);
        let drawX = tx.x;
        if (tx.align === 'middle') drawX = tx.x - adv / 2;
        else if (tx.align === 'end') drawX = tx.x - adv;
        const otPath = font.getPath(tx.text, drawX, tx.y, tx.size);
        const ops = [];
        let cx = 0, cy = 0;
        for (const cmd of otPath.commands) {
          if (cmd.type === 'M') {
            cx = cmd.x; cy = cmd.y;
            ops.push({ op: 'm', c: [cx, cy] });
          } else if (cmd.type === 'L') {
            cx = cmd.x; cy = cmd.y;
            ops.push({ op: 'l', c: [cx, cy] });
          } else if (cmd.type === 'Q') {
            const c1x = cx + (2 / 3) * (cmd.x1 - cx), c1y = cy + (2 / 3) * (cmd.y1 - cy);
            const c2x = cmd.x + (2 / 3) * (cmd.x1 - cmd.x), c2y = cmd.y + (2 / 3) * (cmd.y1 - cmd.y);
            ops.push({ op: 'c', c: [c1x, c1y, c2x, c2y, cmd.x, cmd.y] });
            cx = cmd.x; cy = cmd.y;
          } else if (cmd.type === 'C') {
            ops.push({ op: 'c', c: [cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y] });
            cx = cmd.x; cy = cmd.y;
          } else if (cmd.type === 'Z') {
            ops.push({ op: 'h', c: [] });
          }
        }
        if (ops.length) {
          doc.path(ops);
          doc.fill();
        }
      } else {
        const fbD = buildFallbackStrokeTextPath(tx);
        if (fbD) {
          doc.setLineWidth(Math.max(0.12, tx.size * 0.1));
          drawSvgPathToPdf(doc, fbD);
        }
      }
    });

    doc.save(`${fileBase(bp)}.pdf`);
  }

  MB.exporter = {
    downloadBlob,
    fileBase,
    exportEditableSvg,
    exportOutlineSvg,
    exportJpg,
    exportPdf
  };
})(typeof window !== 'undefined' ? window : globalThis);
