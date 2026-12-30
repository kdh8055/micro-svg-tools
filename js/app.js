/* ==========================================================================
   Micro Studio — 1호기 Laser Cut Box SVG Generator (v2.3)
   App State, Control Wiring, Borderless 3D Strip, Preset Dropdown & Status Notes
   ========================================================================== */
(function () {
  'use strict';

  const { CONSTANTS, DEFAULT_STATE, PRESETS, THICKNESS_PRESETS, KERF_PRESETS, I18N } = window.MB;
  const { buildBlueprint, serializeBlueprintSvg, buildIsometricSvg } = window.MB.engine;
  const exporter = window.MB.exporter;

  const MM_PER_IN = CONSTANTS.MM_PER_IN;
  const PX_PER_MM = 2.6;
  const LID_KEYS = { closed: 'lidClosed', open: 'lidOpen', scoop: 'lidScoop', liftoff: 'lidLiftoff' };

  let state = loadState();
  let currentBp = null;
  let activePresetId = 'standard';
  let presetPicker = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(CONSTANTS.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({}, DEFAULT_STATE, parsed);
      }
    } catch (_) {}
    return Object.assign({}, DEFAULT_STATE);
  }

  function saveState() {
    try {
      localStorage.setItem(CONSTANTS.STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function toDisplayVal(mmVal, decimals) {
    if (state.unit === 'in') {
      const v = mmVal / MM_PER_IN;
      return Number(v.toFixed(decimals !== undefined ? decimals : 2)).toString();
    }
    return Number(mmVal.toFixed(decimals !== undefined ? decimals : 1)).toString();
  }

  function fromDisplayVal(dispVal) {
    const n = parseFloat(dispVal);
    if (!Number.isFinite(n)) return 0;
    return state.unit === 'in' ? n * MM_PER_IN : n;
  }

  /* ---------- Build Hybrid Preset Picker (PC Dropdown / Mobile Bottom Sheet) ---------- */
  function fmtDimTriple(wMm, dMm, hMm) {
    if (state.unit === 'in') {
      return `${(wMm / MM_PER_IN).toFixed(1)}×${(dMm / MM_PER_IN).toFixed(1)}×${(hMm / MM_PER_IN).toFixed(1)}"`;
    }
    return `${Math.round(wMm)}×${Math.round(dMm)}×${Math.round(hMm)}mm`;
  }

  function getPresetItems() {
    const items = PRESETS.map(p => {
      const lidName = window.MicroShell ? window.MicroShell.t(LID_KEYS[p.lidStyle]) : p.lidStyle;
      const divTxt = (p.divX || p.divY) ? ` · ${p.divX + 1}×${p.divY + 1}` : '';
      return {
        value: p.id,
        label: p.label,
        meta: `${lidName}${divTxt}`,
        dim: fmtDimTriple(p.w, p.d, p.h)
      };
    });
    items.push({
      value: 'custom',
      label: window.MicroShell ? window.MicroShell.t('presetCustom') : 'Custom Dimensions',
      meta: '',
      dim: fmtDimTriple(state.w, state.d, state.h)
    });
    return items;
  }

  function refreshPresetPicker() {
    const title = window.MicroShell ? window.MicroShell.t('lblPreset', 'Box Preset') : 'Box Preset';
    const items = getPresetItems();
    const val = activePresetId && PRESETS.some(p => p.id === activePresetId) ? activePresetId : 'custom';
    if (!presetPicker && window.MicroShell && window.MicroShell.createPicker) {
      presetPicker = window.MicroShell.createPicker({
        triggerId: 'btnPresetPicker',
        title,
        items,
        selectedValue: val,
        onSelect: (picked) => {
          const p = PRESETS.find(item => item.id === picked);
          if (!p) return;
          activePresetId = p.id;
          state.w = p.w;
          state.d = p.d;
          state.h = p.h;
          state.t = p.t;
          state.fingerW = p.fw;
          state.lidStyle = p.lidStyle;
          state.divX = p.divX;
          state.divY = p.divY;
          syncAllControlsFromState();
          updateAll();
        }
      });
    } else if (presetPicker) {
      presetPicker.setOptions(items, title);
      presetPicker.setValue(val);
    }
  }

  function buildThicknessChips() {
    const wrap = document.getElementById('thicknessChips');
    if (!wrap) return;
    wrap.innerHTML = '';
    THICKNESS_PRESETS.forEach(tp => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.t = String(tp.val);
      btn.textContent = tp.label;
      btn.addEventListener('click', () => {
        state.t = tp.val;
        syncNumericInputs();
        syncChipHighlights();
        updateAll();
      });
      wrap.appendChild(btn);
    });
  }

  function buildKerfChips() {
    const wrap = document.getElementById('kerfChips');
    if (!wrap) return;
    wrap.innerHTML = '';
    KERF_PRESETS.forEach(kp => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.kerf = String(kp.val);
      btn.textContent = kp.label;
      btn.addEventListener('click', () => {
        state.kerf = kp.val;
        syncNumericInputs();
        syncChipHighlights();
        updateAll();
      });
      wrap.appendChild(btn);
    });
  }

  /* ---------- Sync UI Controls <-> State ---------- */
  function syncNumericInputs() {
    const isIn = state.unit === 'in';
    const unitTxt = isIn ? 'in' : 'mm';
    document.querySelectorAll('.unit-dyn').forEach(el => { el.textContent = unitTxt; });

    const setDimInput = (id, mmVal, stepMm, stepIn, minMm, maxMm) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.step = isIn ? String(stepIn) : String(stepMm);
      el.min = isIn ? (minMm / MM_PER_IN).toFixed(2) : String(minMm);
      el.max = isIn ? (maxMm / MM_PER_IN).toFixed(2) : String(maxMm);
      el.value = toDisplayVal(mmVal, isIn ? 2 : (stepMm < 1 ? 2 : 1));
    };

    setDimInput('numW', state.w, 1, 0.1, 20, 600);
    setDimInput('numD', state.d, 1, 0.1, 20, 600);
    setDimInput('numH', state.h, 1, 0.1, 18, 600);
    setDimInput('numT', state.t, 0.1, 0.01, 0.8, 15);
    setDimInput('numFingerW', state.fingerW, 1, 0.05, 3, 80);
    setDimInput('numSpacing', state.spacing, 1, 0.05, 2, 20);

    const elKerf = document.getElementById('numKerf');
    if (elKerf) elKerf.value = Number(state.kerf).toFixed(2);
  }

  function syncSegActive(segId, val) {
    const seg = document.getElementById(segId);
    if (!seg) return;
    seg.querySelectorAll('button[data-val]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === String(val));
    });
  }

  function syncLidUI() {
    const activeBadge = document.getElementById('activeLidName');
    if (activeBadge && window.MicroShell) {
      activeBadge.textContent = window.MicroShell.t(LID_KEYS[state.lidStyle] || 'lidClosed');
    }
    document.querySelectorAll('#lidGrid .lid-pic-card').forEach(btn => {
      const val = btn.dataset.val;
      const isAct = val === state.lidStyle;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      if (window.MicroShell && LID_KEYS[val]) {
        const lbl = window.MicroShell.t(LID_KEYS[val]);
        btn.setAttribute('title', lbl);
        btn.setAttribute('aria-label', lbl);
      }
    });
  }

  function syncChipHighlights() {
    refreshPresetPicker();
    document.querySelectorAll('#thicknessChips .chip').forEach(btn => {
      btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.t) - state.t) < 0.015);
    });
    document.querySelectorAll('#kerfChips .chip').forEach(btn => {
      btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.kerf) - state.kerf) < 0.004);
    });
    syncLidUI();
  }

  function syncAllControlsFromState() {
    syncSegActive('segUnit', state.unit);
    syncSegActive('segDimRef', state.dimRef);
    syncSegActive('segDivX', state.divX);
    syncSegActive('segDivY', state.divY);
    syncSegActive('segPackMode', state.packMode);
    syncSegActive('segStroke', state.strokeMm);

    syncNumericInputs();
    syncChipHighlights();

    const setChk = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(v);
    };
    setChk('chkLabels', state.showLabels);
    setChk('chkCalib', state.showCalib);
    setChk('chkSpecs', state.showSpecs);
    setChk('chkKerfTest', state.showKerfTest);
    setChk('chk3d', state.show3d);

    if (window.MicroShell) window.MicroShell.syncSegments();
  }

  /* ---------- Render Preview & Borderless 3D Dock ---------- */
  function applyZoomToSheet() {
    const sheet = document.querySelector('#canvasScroll .sheet-page');
    if (!sheet || !currentBp) return;
    const z = window.MicroShell ? window.MicroShell.state.zoom : 1;
    const wPx = Math.max(120, Math.round(currentBp.w * PX_PER_MM * z));
    const hPx = Math.max(90, Math.round(currentBp.h * PX_PER_MM * z));
    sheet.style.width = `${wPx}px`;
    sheet.style.height = `${hPx}px`;
  }

  function updateToolbarMeta(bp) {
    const info = document.getElementById('pageInfo');
    const bedBadge = document.getElementById('bedBadge');
    const s = bp.spec;
    const l = bp.layout;
    const sheetDim = s.unit === 'in'
      ? `${(bp.w / MM_PER_IN).toFixed(1)}×${(bp.h / MM_PER_IN).toFixed(1)}"`
      : `${Math.round(bp.w)}×${Math.round(bp.h)}mm`;
    const cutLenStr = s.unit === 'in'
      ? `${(l.totalCutMm / 304.8).toFixed(1)}ft`
      : `${(l.totalCutMm / 1000).toFixed(1)}m`;

    if (info) info.textContent = `${sheetDim} · ${l.partCount} parts · ${cutLenStr}`;
    if (bedBadge) bedBadge.textContent = l.bedFit;

    const warnBar = document.getElementById('warnBar');
    const warnMsg = document.getElementById('warnMsg');
    if (warnBar && warnMsg) {
      if (s.clampedThin) {
        warnMsg.textContent = window.MicroShell.t('warnThin');
        warnBar.hidden = false;
        warnBar.classList.add('show');
      } else if (s.clampedDiv) {
        warnMsg.textContent = window.MicroShell.t('warnDiv');
        warnBar.hidden = false;
        warnBar.classList.add('show');
      } else {
        warnMsg.textContent = '';
        warnBar.hidden = true;
        warnBar.classList.remove('show');
      }
    }
  }

  function update3dDock(bp) {
    const body = document.getElementById('isoDockBody');
    const stage = document.getElementById('isoDockStage');
    const dimsEl = document.getElementById('isoDockDims');
    const specsEl = document.getElementById('isoDockSpecs');
    const pillLid = document.getElementById('isoPillLid');
    const pillParts = document.getElementById('isoPillParts');
    if (!body || !stage) return;

    const visible = Boolean(state.show3d);
    body.hidden = !visible;
    body.classList.toggle('is-collapsed', !visible);
    if (!visible) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    stage.innerHTML = buildIsometricSvg(bp.spec, isDark);

    const s = bp.spec;
    if (dimsEl) {
      dimsEl.textContent = s.unit === 'in'
        ? `${(s.outerW / MM_PER_IN).toFixed(2)} × ${(s.outerD / MM_PER_IN).toFixed(2)} × ${(s.outerH / MM_PER_IN).toFixed(2)} in`
        : `${s.outerW} × ${s.outerD} × ${s.outerH} mm`;
    }
    if (specsEl) {
      const refLbl = window.MicroShell.t(s.dimRef === 'inside' ? 'optInside' : 'optOutside');
      const thkTxt = s.unit === 'in' ? `${(s.t / MM_PER_IN).toFixed(2)}"` : `${s.t}mm`;
      specsEl.textContent = `${refLbl} · T ${thkTxt} · K ${s.kerf.toFixed(2)}mm`;
    }
    if (pillLid) {
      pillLid.textContent = window.MicroShell.t(LID_KEYS[s.lidStyle] || 'lidClosed');
    }
    if (pillParts) {
      const partsWord = window.MicroShell.t('isoParts', 'Parts');
      pillParts.textContent = `${bp.layout.partCount} ${partsWord}`;
    }
  }

  function updateDownloadUnitTexts() {
    const u = state.unit === 'in' ? 'in' : 'mm';
    const badge = document.getElementById('badgeSvgEdit');
    if (badge) badge.textContent = `${u} True Scale`;
    const desc = document.getElementById('svgEditDescEl');
    if (desc && window.MicroShell) {
      desc.textContent = window.MicroShell.t('svgEditDesc').replace('{unit}', u);
    }
  }

  function updateDownloadBanner(bp) {
    const banner = document.getElementById('dlScopeBanner');
    if (!banner || !bp) return;
    const s = bp.spec;
    const l = bp.layout;
    if (s.unit === 'in') {
      const dims = `${(s.outerW / MM_PER_IN).toFixed(2)}×${(s.outerD / MM_PER_IN).toFixed(2)}×${(s.outerH / MM_PER_IN).toFixed(2)} in`;
      const thk = `${(s.t / MM_PER_IN).toFixed(2)}"`;
      const sheet = `${(bp.w / MM_PER_IN).toFixed(1)}×${(bp.h / MM_PER_IN).toFixed(1)} in`;
      banner.textContent = `Outer ${dims} · T=${thk} · Kerf=${s.kerf.toFixed(2)}mm · Sheet ${sheet} (${l.partCount} parts)`;
    } else {
      banner.textContent = `Outer ${s.outerW}×${s.outerD}×${s.outerH} mm · T=${s.t}mm · Kerf=${s.kerf.toFixed(2)}mm · Sheet ${Math.round(bp.w)}×${Math.round(bp.h)}mm (${l.partCount} parts)`;
    }
    updateDownloadUnitTexts();
  }

  function resetDownloadStatuses() {
    ['pdfStatus', 'jpgStatus', 'svgEditStatus', 'svgOutlineStatus'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.display = 'none';
      el.className = 'status-note';
      el.textContent = '';
    });
  }

  function setStatus(id, msg, isErr = false) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.className = isErr ? 'status-note error' : 'status-note';
    el.style.display = msg ? 'block' : 'none';
  }

  function updateAll() {
    saveState();
    currentBp = buildBlueprint(state);

    const scroller = document.getElementById('canvasScroll');
    if (scroller) {
      let sheet = scroller.querySelector('.sheet-page');
      if (!sheet) {
        sheet = document.createElement('div');
        sheet.className = 'sheet-page blueprint-sheet';
        scroller.innerHTML = '';
        scroller.appendChild(sheet);
      }
      sheet.innerHTML = serializeBlueprintSvg(currentBp, { forPreview: true, xmlDecl: false });
    }

    updateToolbarMeta(currentBp);
    update3dDock(currentBp);
    updateDownloadBanner(currentBp);

    if (window.MicroShell) {
      window.MicroShell.refreshPages();
    }
    applyZoomToSheet();
  }

  /* ---------- Event Wiring ---------- */
  function bindSeg(segId, onPick) {
    const seg = document.getElementById(segId);
    if (!seg) return;
    seg.addEventListener('click', e => {
      const btn = e.target.closest('button[data-val]');
      if (!btn) return;
      seg.querySelectorAll('button[data-val]').forEach(b => b.classList.toggle('active', b === btn));
      onPick(btn.dataset.val);
    });
  }

  function wireControls() {
    bindSeg('segUnit', val => {
      if (state.unit === val) return;
      state.unit = val;
      syncNumericInputs();
      refreshPresetPicker();
      updateAll();
    });
    bindSeg('segDimRef', val => {
      state.dimRef = val;
      updateAll();
    });
    bindSeg('segDivX', val => {
      activePresetId = '';
      state.divX = Number(val);
      syncChipHighlights();
      updateAll();
    });
    bindSeg('segDivY', val => {
      activePresetId = '';
      state.divY = Number(val);
      syncChipHighlights();
      updateAll();
    });
    bindSeg('segPackMode', val => {
      state.packMode = val;
      updateAll();
    });
    bindSeg('segStroke', val => {
      state.strokeMm = Number(val);
      updateAll();
    });

    const lidGrid = document.getElementById('lidGrid');
    if (lidGrid) {
      lidGrid.addEventListener('click', e => {
        const btn = e.target.closest('.lid-pic-card[data-val]');
        if (!btn) return;
        activePresetId = '';
        state.lidStyle = btn.dataset.val;
        syncChipHighlights();
        updateAll();
      });
    }

    const bindDim = (id, key, minMm, maxMm) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const mm = fromDisplayVal(el.value);
        if (mm > 0) {
          activePresetId = '';
          state[key] = Math.max(minMm, Math.min(maxMm, mm));
          syncChipHighlights();
          updateAll();
        }
      });
    };
    bindDim('numW', 'w', 20, 600);
    bindDim('numD', 'd', 20, 600);
    bindDim('numH', 'h', 18, 600);
    bindDim('numT', 't', 0.8, 15);
    bindDim('numFingerW', 'fingerW', 3, 80);
    bindDim('numSpacing', 'spacing', 2, 20);

    const elKerf = document.getElementById('numKerf');
    if (elKerf) {
      elKerf.addEventListener('input', () => {
        const v = parseFloat(elKerf.value);
        if (Number.isFinite(v)) {
          state.kerf = Math.max(0, Math.min(0.45, v));
          syncChipHighlights();
          updateAll();
        }
      });
    }

    const bindChk = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        state[key] = el.checked;
        updateAll();
      });
    };
    bindChk('chkLabels', 'showLabels');
    bindChk('chkCalib', 'showCalib');
    bindChk('chkSpecs', 'showSpecs');
    bindChk('chkKerfTest', 'showKerfTest');
    bindChk('chk3d', 'show3d');

    const btnReset = document.getElementById('btnReset');
    if (btnReset) {
      btnReset.addEventListener('click', async () => {
        const ok = await window.MicroShell.confirm({
          title: window.MicroShell.t('confirmResetTitle'),
          message: window.MicroShell.t('confirmResetMsg'),
          okLabel: window.MicroShell.t('confirmOk'),
          cancelLabel: window.MicroShell.t('confirmCancel')
        });
        if (!ok) return;
        state = Object.assign({}, DEFAULT_STATE);
        activePresetId = 'standard';
        syncAllControlsFromState();
        updateAll();
        window.MicroShell.toast(window.MicroShell.t('toastReset'));
      });
    }

    const btnSave = document.getElementById('btnSaveJson');
    if (btnSave) {
      btnSave.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        exporter.downloadBlob(blob, `MicroStudio_LaserBox_${Math.round(state.w)}x${Math.round(state.d)}x${Math.round(state.h)}.json`);
        window.MicroShell.toast(window.MicroShell.t('toastSaved'));
      });
    }

    const btnLoad = document.getElementById('btnLoadJson');
    const fileInput = document.getElementById('fileLoadJson');
    if (btnLoad && fileInput) {
      btnLoad.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            if (typeof parsed !== 'object' || !parsed) throw new Error('bad');
            state = Object.assign({}, DEFAULT_STATE, parsed);
            activePresetId = '';
            syncAllControlsFromState();
            updateAll();
            window.MicroShell.toast(window.MicroShell.t('toastLoaded'));
          } catch (_) {
            window.MicroShell.toast(window.MicroShell.t('toastLoadErr'), true);
          }
          fileInput.value = '';
        };
        reader.readAsText(file);
      });
    }

    const btnDlOpen = document.getElementById('btnOpenDownload');
    if (btnDlOpen) {
      btnDlOpen.addEventListener('click', () => {
        resetDownloadStatuses();
        updateDownloadBanner(currentBp);
        window.MicroShell.openModal('downloadModal');
      });
    }

    const btnPdf = document.getElementById('btnDlPdf');
    if (btnPdf) {
      btnPdf.addEventListener('click', async () => {
        try {
          btnPdf.disabled = true;
          await exporter.exportPdf(currentBp, m => setStatus('pdfStatus', m));
          const note = window.MicroShell.t('dlNotePdf');
          setStatus('pdfStatus', `✓ ${note}`);
          window.MicroShell.toast(note);
        } catch (err) {
          setStatus('pdfStatus', err.message || 'PDF export failed', true);
        } finally {
          btnPdf.disabled = false;
        }
      });
    }

    const btnJpg = document.getElementById('btnDlJpg');
    if (btnJpg) {
      btnJpg.addEventListener('click', async () => {
        try {
          btnJpg.disabled = true;
          await exporter.exportJpg(currentBp, m => setStatus('jpgStatus', m));
          const note = window.MicroShell.t('dlNoteJpg');
          setStatus('jpgStatus', `✓ ${note}`);
          window.MicroShell.toast(note);
        } catch (err) {
          setStatus('jpgStatus', err.message || 'JPG export failed', true);
        } finally {
          btnJpg.disabled = false;
        }
      });
    }

    const btnSvgEdit = document.getElementById('btnSvgEditable');
    if (btnSvgEdit) {
      btnSvgEdit.addEventListener('click', () => {
        try {
          exporter.exportEditableSvg(currentBp);
          const u = state.unit === 'in' ? 'in' : 'mm';
          const note = window.MicroShell.t('dlNoteSvgEdit').replace('{unit}', u);
          setStatus('svgEditStatus', `✓ ${note}`);
          window.MicroShell.toast(note);
        } catch (err) {
          setStatus('svgEditStatus', err.message || 'SVG export failed', true);
        }
      });
    }

    const btnSvgOut = document.getElementById('btnSvgOutline');
    if (btnSvgOut) {
      btnSvgOut.addEventListener('click', async () => {
        try {
          btnSvgOut.disabled = true;
          await exporter.exportOutlineSvg(currentBp, m => setStatus('svgOutlineStatus', m));
          const note = window.MicroShell.t('dlNoteSvgOut');
          setStatus('svgOutlineStatus', `✓ ${note}`);
          window.MicroShell.toast(note);
        } catch (err) {
          setStatus('svgOutlineStatus', err.message || 'Outline SVG export failed', true);
        } finally {
          btnSvgOut.disabled = false;
        }
      });
    }
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    buildThicknessChips();
    buildKerfChips();
    wireControls();

    window.MicroShell.init({
      i18n: I18N,
      showPcBannerOnMobile: false,
      getContentSize: () => {
        if (!currentBp) return { width: 700, height: 500 };
        return { width: currentBp.w * PX_PER_MM, height: currentBp.h * PX_PER_MM };
      },
      onZoomChange: () => applyZoomToSheet(),
      onThemeChange: () => {
        if (currentBp) update3dDock(currentBp);
      },
      onLangChange: () => {
        refreshPresetPicker();
        syncLidUI();
        updateDownloadUnitTexts();
        if (currentBp) {
          updateToolbarMeta(currentBp);
          update3dDock(currentBp);
        }
      },
      onPreviewOpen: () => {
        if (window.MicroShell) window.MicroShell.recalcZoom(true);
        applyZoomToSheet();
      }
    });

    refreshPresetPicker();
    syncAllControlsFromState();
    updateAll();
  });
})();
