/* ==========================================================================
   Micro Studio — 1호기 Laser Cut Box SVG Generator
   Data: Presets, Material/Kerf Profiles, Bed Fit Specs, 4-Language I18N
   ========================================================================== */
(function (root) {
  'use strict';

  const MB = (root.MB = root.MB || {});

  MB.CONSTANTS = {
    STORAGE_KEY: 'micro_box_v2_state',
    MM_PER_IN: 25.4,
    GUMROAD_URL: 'https://kdhorizon20.gumroad.com/l/pclfcu',
    PAYPAL_URL: 'https://paypal.me/kdh8055',
    FONT_URLS: {
      regular: [
        'https://cdn.jsdelivr.net/gh/rsms/inter@v4.0/docs/font-files/Inter-Regular.ttf',
        'https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-400-normal.ttf',
        'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notosans/NotoSans%5Bwdth%2Cwght%5D.ttf'
      ],
      bold: [
        'https://cdn.jsdelivr.net/gh/rsms/inter@v4.0/docs/font-files/Inter-Bold.ttf',
        'https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-700-normal.ttf',
        'https://cdn.jsdelivr.net/gh/rsms/inter@v4.0/docs/font-files/Inter-Regular.ttf'
      ]
    }
  };

  MB.DEFAULT_STATE = {
    unit: 'mm',          // 'mm' | 'in'
    dimRef: 'outside',   // 'outside' | 'inside'
    w: 120,              // mm
    d: 80,               // mm
    h: 60,               // mm
    t: 3.0,              // mm (material thickness)
    kerf: 0.10,          // mm (laser beam kerf width)
    fingerW: 12,         // mm (target finger width)
    lidStyle: 'closed',  // 'closed' | 'open' | 'scoop' | 'liftoff'
    divX: 0,             // 0..4 vertical dividers (columns = divX + 1)
    divY: 0,             // 0..4 horizontal dividers (rows = divY + 1)
    spacing: 6,          // mm gap between nested panels
    packMode: 'compact', // 'compact' | 'grouped'
    strokeMm: 0.10,      // 0.01 | 0.10 | 0.25
    showLabels: true,    // Blue #0055ff panel labels
    showCalib: true,     // 30mm / 1" scale verification square
    showSpecs: true,     // Blueprint spec footer annotation
    showKerfTest: false, // Optional 2-piece interlocking fit test swatch
    show3d: true         // Floating 3D isometric preview card (screen-only)
  };

  // Real-world quick presets (absorbing top demand from legacy 42 templates + maker favorites)
  MB.PRESETS = [
    { id: 'standard',  label: 'Standard',   sub: '120×80×60',  w: 120, d: 80,  h: 60,  t: 3.0,  fw: 12, lidStyle: 'closed',  divX: 0, divY: 0 },
    { id: 'cube100',   label: 'Cube 100',   sub: '100×100×100',w: 100, d: 100, h: 100, t: 3.0,  fw: 12, lidStyle: 'closed',  divX: 0, divY: 0 },
    { id: 'carddeck',  label: 'Card Deck',  sub: '75×62×100',  w: 75,  d: 62,  h: 100, t: 3.0,  fw: 10, lidStyle: 'scoop',   divX: 0, divY: 0 },
    { id: 'dicetray',  label: 'Dice Tray',  sub: '160×160×35', w: 160, d: 160, h: 35,  t: 3.0,  fw: 14, lidStyle: 'open',    divX: 0, divY: 0 },
    { id: 'jewelry',   label: 'Keepsake',   sub: '140×100×55', w: 140, d: 100, h: 55,  t: 3.0,  fw: 12, lidStyle: 'liftoff', divX: 1, divY: 1 },
    { id: 'organizer', label: 'Parts Bin',  sub: '180×120×50', w: 180, d: 120, h: 50,  t: 3.0,  fw: 12, lidStyle: 'open',    divX: 2, divY: 1 },
    { id: 'teabox',    label: 'Tea / Craft',sub: '210×140×75', w: 210, d: 140, h: 75,  t: 3.0,  fw: 14, lidStyle: 'liftoff', divX: 2, divY: 1 },
    { id: 'arduino',   label: 'Electronics',sub: '110×80×42',  w: 110, d: 80,  h: 42,  t: 3.0,  fw: 10, lidStyle: 'closed',  divX: 0, divY: 0 }
  ];

  // Common laser-cut sheet thicknesses (exact metric & US fractional inches)
  MB.THICKNESS_PRESETS = [
    { val: 2.0,  label: '2mm' },
    { val: 3.0,  label: '3mm' },
    { val: 3.17, label: '1/8"' },
    { val: 4.0,  label: '4mm' },
    { val: 5.0,  label: '5mm' },
    { val: 6.35, label: '1/4"' }
  ];

  // Real-world laser kerf presets (preventing LightBurn double-compensation confusion)
  MB.KERF_PRESETS = [
    { val: 0.00, key: 'kerfZero',   label: '0.00 (LB)' },
    { val: 0.08, key: 'kerfAcr',    label: '0.08 Acryl' },
    { val: 0.12, key: 'kerfPly',    label: '0.12 Ply' },
    { val: 0.15, key: 'kerfDiode',  label: '0.15 Diode' }
  ];

  // Common laser bed fit tiers
  MB.BED_SIZES = [
    { name: 'A4 (210×297mm)', w: 210, h: 297 },
    { name: '300×200mm (12×8")', w: 300, h: 200 },
    { name: 'xTool 400×400mm', w: 400, h: 400 },
    { name: 'Glowforge 495×279mm', w: 495, h: 279 },
    { name: '600×400mm (24×16")', w: 600, h: 400 }
  ];

  MB.I18N = {
    en: {
      toolTitle: 'Laser Cut Box Generator',
      brandSub: 'Finger-Joint SVG · Kerf · Dividers · PDF / JPG',
      promoHook: 'Need 80 Pro Laser Box Templates?',
      promoTag: '254 Files · SVG · DXF · PDF',
      btnGumroad: 'Master Pack · $4.99 →',
      btnPaypal: 'PayPal ♥',
      modeBasic: 'Basic Mode',
      modeDetail: 'Detail Mode',

      sec1: '1. Quick Presets & Unit',
      lblPreset: 'Box Preset',
      presetCustom: 'Custom Dimensions',
      lblUnit: 'Unit',
      lblDimRef: 'Dimensions',
      optOutside: 'Outside',
      optInside: 'Inside',

      sec2: '2. Box Dimensions',
      lblWidth: 'Width',
      lblDepth: 'Depth',
      lblHeight: 'Height',
      lblThickness: 'Material Thickness (Caliper)',
      lblThickShort: 'Thickness',
      thicknessHint: 'Measure actual sheet with calipers (e.g. 2.85mm for 3mm ply).',

      sec3: '3. Lid Style & Dividers',
      lblLidStyle: 'Lid Style',
      lidClosed: 'Closed 6-Panel',
      lidOpen: 'Open Top',
      lidScoop: 'Front Scoop',
      lidLiftoff: 'Lift-Off Lid',
      lblDivX: 'Dividers X (Cols)',
      lblDivY: 'Dividers Y (Rows)',
      divHint: 'Auto egg-crate slots + outer wall locking tabs.',

      sec4: '4. Kerf & Finger Joints',
      lblKerf: 'Laser Kerf Compensation',
      lblKerfShort: 'Kerf',
      kerfHint: 'Set 0.00 if applying Kerf Offset inside LightBurn.',
      lblFingerW: 'Finger W',
      chkKerfTest: 'Add 2-Piece Kerf Fit Test Strip',
      kerfTestTag: 'Scrap Test',

      sec5: '5. Sheet & Laser Export',
      lblPackMode: 'Panel Nesting',
      packCompact: 'Compact',
      packGrouped: 'Grouped',
      lblSpacing: 'Panel Gap',
      lblStroke: 'Cut Stroke Width',
      chkLabels: 'Panel Labels & Glue Guides (#0055ff)',
      chkCalib: '30mm / 1" Scale Verification Square',
      chkSpecs: 'Blueprint Specs Annotation',
      chk3d: '3D',
      legendCut: 'Cut (#FF0000)',
      legendEngrave: 'Engrave / Guide (#0055FF)',
      isoTitle: '3D Assembly Preview',
      isoParts: 'Parts',

      btnReset: 'Reset',
      btnSave: 'Save',
      btnLoad: 'Load',
      btnDownload: 'Download',
      btnPreview: 'Preview Blueprint',
      btnBackEdit: 'Back to Edit',
      isoTitle: '3D Preview',

      dlModalTitle: 'Download Laser Blueprint',
      dlPdfTitle: '1. Print-Ready PDF (1:1 Scale)',
      dlPdfDesc: 'True-scale vector cut & engrave lines. Print at "Actual Size (100%)" for paper mockups or import directly into Glowforge/Illustrator.',
      dlPdfBtn: 'Download PDF',
      dlJpgTitle: '2. JPG Reference Image (300dpi)',
      dlJpgDesc: 'High-resolution white-background blueprint image for quick sharing, client review, or workshop reference.',
      dlJpgBtn: 'Download JPG',
      svgEditTitle: '3. Editable Text SVG (Laser Ready)',
      svgEditDesc: 'True mm scale, transparent artboard, zero clip-masks. Red (#ff0000) = Cut · Blue (#0055ff) = Engrave/Guide.',
      svgEditBtn: 'Download Editable SVG',
      btnGetFont: 'Get Used Free Font (Inter) ↗',
      svgOutlineTitle: '4. Outline Path SVG (Zero Missing Fonts)',
      svgOutlineDesc: 'All labels & annotations converted to pure vector paths — opens identically in LightBurn, xTool, Glowforge & Illustrator.',
      svgOutlineBtn: 'Download Outline SVG',
      modalPromoTitle: 'Want 80 Ready-to-Cut Laser Box Designs?',
      modalPromoSub: '254 Files · 3mm / 1/8" / 4mm / 5mm · SVG · DXF · PDF + Kerf Kit',
      modalPromoBtn: 'Master Pack →',

      confirmResetTitle: 'Reset Blueprint',
      confirmResetMsg: 'Reset all box dimensions, kerf, and divider settings to defaults?',
      confirmOk: 'Reset',
      confirmCancel: 'Cancel',
      toastReset: 'Settings reset to defaults',
      toastSaved: 'Project JSON saved',
      toastLoaded: 'Project JSON loaded',
      toastLoadErr: 'Invalid JSON project file',
      toastDlOk: 'Download ready!',
      dlNotePdf: 'PDF downloaded — set printer scale to "Actual Size (100%)" (Do NOT Fit to Page).',
      dlNoteJpg: 'High-resolution 300dpi JPG blueprint image downloaded.',
      dlNoteSvgEdit: 'Editable true-scale mm SVG downloaded (Red #FF0000 = Cut · Blue #0055FF = Engrave).',
      dlNoteSvgOut: 'Outline Path SVG downloaded — all labels converted to vector paths (zero missing fonts).',
      warnThin: 'Material thickness too large for current box size (clamped safely).',
      warnDiv: 'Some dividers were clamped to maintain minimum cell clearance.'
    },
    ko: {
      toolTitle: '레이저 컷 박스 생성기',
      brandSub: '핑거조인트 SVG · 커프 보정 · 칸막이 · PDF / JPG',
      promoHook: '80종 프로 레이저 박스 마스터 팩',
      promoTag: '254파일 · SVG · DXF · PDF',
      btnGumroad: '마스터 팩 · $4.99 →',
      btnPaypal: 'PayPal ♥',
      modeBasic: '기본 모드',
      modeDetail: '상세 모드',

      sec1: '1. 퀵 프리셋 & 단위',
      lblPreset: '박스 프리셋',
      presetCustom: '사용자 지정 치수',
      lblUnit: '단위',
      lblDimRef: '치수 기준',
      optOutside: '외경',
      optInside: '내경',

      sec2: '2. 박스 치수',
      lblWidth: '가로',
      lblDepth: '세로',
      lblHeight: '높이',
      lblThickness: '소재 두께 (실측값 권장)',
      lblThickShort: '두께',
      thicknessHint: '캘리퍼스로 잰 실제 판재 두께를 입력하세요 (예: 3T 합판 → 2.85mm).',

      sec3: '3. 뚜껑 방식 & 내부 칸막이',
      lblLidStyle: '뚜껑 방식',
      lidClosed: '밀폐형 (6면)',
      lidOpen: '오픈 탑 (5면)',
      lidScoop: '전면 손잡이 홈',
      lidLiftoff: '덮개형 뚜껑',
      lblDivX: '세로 칸막이 (X)',
      lblDivY: '가로 칸막이 (Y)',
      divHint: '십자 맞물림 슬롯 + 외벽 고정 홈이 자동 생성됩니다.',

      sec4: '4. 커프(Kerf) & 핑거 조인트',
      lblKerf: '레이저 커프 보정',
      lblKerfShort: '커프',
      kerfHint: 'LightBurn에서 커프 오프셋을 별도 적용한다면 0.00으로 설정하세요.',
      lblFingerW: '핑거 폭',
      chkKerfTest: '2피스 커프 압입 테스트 조각 추가',
      kerfTestTag: '자투리 테스트',

      sec5: '5. 시트 배치 & 레이저 출력',
      lblPackMode: '패널 배치',
      packCompact: '절약 배치',
      packGrouped: '정렬 배치',
      lblSpacing: '패널 간격',
      lblStroke: '컷팅 선 굵기',
      chkLabels: '패널 라벨 & 조립 가이드 (#0055ff)',
      chkCalib: '30mm / 1인치 실측 검증 스퀘어',
      chkSpecs: '도면 치수 스펙 주석 표시',
      chk3d: '3D',
      legendCut: '컷팅 (#FF0000)',
      legendEngrave: '각인 / 가이드 (#0055FF)',
      isoTitle: '3D 조립 미리보기',
      isoParts: '파츠',

      btnReset: '초기화',
      btnSave: '저장',
      btnLoad: '불러오기',
      btnDownload: '다운로드',
      btnPreview: '도면 미리보기',
      btnBackEdit: '편집으로 돌아가기',
      isoTitle: '3D 미리보기',

      dlModalTitle: '레이저 도면 다운로드',
      dlPdfTitle: '1. 인쇄·컷팅용 PDF (1:1 실측)',
      dlPdfDesc: '1:1 실측 벡터 PDF입니다. 종이 가조립 시 "실제 크기(100%)"로 인쇄하거나 Glowforge·Illustrator에서 바로 여세요.',
      dlPdfBtn: 'PDF 다운로드',
      dlJpgTitle: '2. 고해상도 JPG (300dpi)',
      dlJpgDesc: '모바일 공유, 클라이언트 시안 확인, 작업실 참고용 300dpi 흰 배경 도면 이미지입니다.',
      dlJpgBtn: 'JPG 다운로드',
      svgEditTitle: '3. 편집용 텍스트 SVG (레이저 표준)',
      svgEditDesc: '투명 대지, 클립마스크 0, 실측 mm 단위. 빨강(#ff0000)=컷팅 · 파랑(#0055ff)=각인/가이드.',
      svgEditBtn: '편집용 SVG 다운로드',
      btnGetFont: '사용된 무료 폰트 받기 (Inter) ↗',
      svgOutlineTitle: '4. 아웃라인 패스 SVG (폰트 깨짐 0%)',
      svgOutlineDesc: '모든 라벨과 주석을 순수 벡터 패스로 변환 — LightBurn·xTool·Glowforge·일러스트에서 폰트 없이 완벽 열림.',
      svgOutlineBtn: '아웃라인 SVG 다운로드',
      modalPromoTitle: '바로 커팅하는 80종 레이저 박스 마스터 팩',
      modalPromoSub: '254파일 · 3mm / 1/8" / 4mm / 5mm · SVG · DXF · PDF + 커프 키트',
      modalPromoBtn: '마스터 팩 →',

      confirmResetTitle: '도면 초기화',
      confirmResetMsg: '모든 치수, 커프, 칸막이 설정을 기본값으로 되돌릴까요?',
      confirmOk: '초기화',
      confirmCancel: '취소',
      toastReset: '기본값으로 초기화되었습니다',
      toastSaved: '프로젝트 JSON이 저장되었습니다',
      toastLoaded: '프로젝트 JSON을 불러왔습니다',
      toastLoadErr: '올바른 JSON 파일이 아닙니다',
      toastDlOk: '다운로드가 완료되었습니다!',
      dlNotePdf: 'PDF 저장 완료 — 인쇄 시 "실제 크기(100%)"로 출력하세요 (용지 맞춤 해제).',
      dlNoteJpg: '고해상도 300dpi JPG 도면 이미지가 저장되었습니다.',
      dlNoteSvgEdit: '편집용 실측 mm SVG 저장 완료 (빨강 #FF0000=컷팅 · 파랑 #0055FF=각인).',
      dlNoteSvgOut: '아웃라인 패스 SVG 저장 완료 — 모든 텍스트가 벡터 패스로 변환되었습니다.',
      warnThin: '현재 박스 크기에 비해 두께가 너무 커 안전 범위로 보정했습니다.',
      warnDiv: '최소 칸 간격을 유지하기 위해 일부 칸막이 수가 조정되었습니다.'
    },
    ja: {
      toolTitle: 'レーザーカット箱メーカー',
      brandSub: 'フィンガージョイントSVG・カーフ補正・仕切り',
      promoHook: '80種のプロ用レーザー箱マスターパック',
      promoTag: '254ファイル · SVG · DXF · PDF',
      btnGumroad: 'マスターパック · $4.99 →',
      btnPaypal: 'PayPal ♥',
      modeBasic: '基本モード',
      modeDetail: '詳細モード',

      sec1: '1. プリセット & 単位',
      lblPreset: '箱プリセット',
      presetCustom: 'カスタム寸法',
      lblUnit: '単位',
      lblDimRef: '寸法基準',
      optOutside: '外寸',
      optInside: '内寸',

      sec2: '2. 箱の寸法',
      lblWidth: '幅',
      lblDepth: '奥行',
      lblHeight: '高さ',
      lblThickness: '板厚（実測値推奨）',
      lblThickShort: '板厚',
      thicknessHint: 'ノギスで測った実際の板厚を入力してください（例: 2.85mm）。',

      sec3: '3. フタ形状 & 仕切り',
      lblLidStyle: 'フタの形状',
      lidClosed: '密閉 6面',
      lidOpen: 'オープン 5面',
      lidScoop: '前面指かけ',
      lidLiftoff: '被せフタ',
      lblDivX: '縦仕切り (X)',
      lblDivY: '横仕切り (Y)',
      divHint: '十字噛み合わせ＋外壁スロットを自動生成します。',

      sec4: '4. カーフ補正 & ジョイント',
      lblKerf: 'カーフ（切り代）補正',
      lblKerfShort: 'カーフ',
      kerfHint: 'LightBurn側でカーフ補正する場合は 0.00 に設定してください。',
      lblFingerW: 'タブ幅',
      chkKerfTest: '2ピース嵌合テスト片を追加',
      kerfTestTag: '端材テスト',

      sec5: '5. レイアウト & レーザー出力',
      lblPackMode: 'パネル配置',
      packCompact: '省スペース',
      packGrouped: '整列配置',
      lblSpacing: 'パネル間隔',
      lblStroke: 'カット線幅',
      chkLabels: 'パネル名・接着ガイド (#0055ff)',
      chkCalib: '30mm / 1インチ実寸確認枠',
      chkSpecs: '図面スペック注記',
      chk3d: '3D',
      legendCut: 'カット (#FF0000)',
      legendEngrave: '彫刻 / ガイド (#0055FF)',
      isoTitle: '3D 組立プレビュー',
      isoParts: 'パーツ',

      btnReset: 'リセット',
      btnSave: '保存',
      btnLoad: '読込',
      btnDownload: 'ダウンロード',
      btnPreview: '図面プレビュー',
      btnBackEdit: '編集に戻る',
      isoTitle: '3Dプレビュー',

      dlModalTitle: 'レーザー図面ダウンロード',
      dlPdfTitle: '1. 印刷・カット用 PDF (1:1 実寸)',
      dlPdfDesc: '1:1実寸ベクターPDF。仮組み印刷は「実際のサイズ(100%)」で出力してください。',
      dlPdfBtn: 'PDFダウンロード',
      dlJpgTitle: '2. 高解像度 JPG (300dpi)',
      dlJpgDesc: '共有・確認・作業メモ用の300dpi白背景イメージ。',
      dlJpgBtn: 'JPGダウンロード',
      svgEditTitle: '3. 編集用テキスト SVG',
      svgEditDesc: '透過アートボード・実寸mm。赤(#ff0000)=カット・青(#0055ff)=彫刻/ガイド。',
      svgEditBtn: '編集用SVG保存',
      btnGetFont: '使用中の無料フォント (Inter) ↗',
      svgOutlineTitle: '4. アウトラインパス SVG（フォント不要）',
      svgOutlineDesc: '全テキストを純粋なパスに変換。LightBurn・xTool・Glowforgeで文字化けゼロ。',
      svgOutlineBtn: 'アウトラインSVG保存',
      modalPromoTitle: '即カット可能な80種レーザー箱マスターパック',
      modalPromoSub: '254ファイル · 3mm / 1/8" / 4mm / 5mm · SVG · DXF · PDF + カーフキット',
      modalPromoBtn: 'マスターパック →',

      confirmResetTitle: '図面をリセット',
      confirmResetMsg: 'すべての寸法・カーフ・仕切り設定を初期値に戻しますか？',
      confirmOk: 'リセット',
      confirmCancel: 'キャンセル',
      toastReset: '初期設定にリセットしました',
      toastSaved: 'プロジェクトJSONを保存しました',
      toastLoaded: 'プロジェクトJSONを読み込みました',
      toastLoadErr: '無効なJSONファイルです',
      toastDlOk: 'ダウンロード完了！',
      dlNotePdf: 'PDF保存完了 — 印刷時は「実際のサイズ(100%)」を指定してください。',
      dlNoteJpg: '高解像度 300dpi JPG 図面イメージを保存しました。',
      dlNoteSvgEdit: '編集用 実寸mm SVG保存完了（赤 #FF0000=カット・青 #0055FF=彫刻）。',
      dlNoteSvgOut: 'アウトラインSVG保存完了 — 全テキストをパス化しました（文字化けゼロ）。',
      warnThin: '箱サイズに対し板厚が大きすぎるため安全範囲に補正しました。',
      warnDiv: '最小マス幅を保つため一部の仕切り数を調整しました。'
    },
    zh: {
      toolTitle: '激光切割木盒生成器',
      brandSub: '榫卯 SVG · 切缝补偿 · 隔板 · PDF / JPG',
      promoHook: '需要 80 套专业激光木盒大师合集？',
      promoTag: '254文件 · SVG · DXF · PDF',
      btnGumroad: '大师合集 · $4.99 →',
      btnPaypal: 'PayPal ♥',
      modeBasic: '基础模式',
      modeDetail: '高级模式',

      sec1: '1. 快速预设与单位',
      lblPreset: '盒体预设',
      presetCustom: '自定义尺寸',
      lblUnit: '单位',
      lblDimRef: '尺寸基准',
      optOutside: '外径',
      optInside: '内径',

      sec2: '2. 盒体尺寸',
      lblWidth: '宽',
      lblDepth: '深',
      lblHeight: '高',
      lblThickness: '板材厚度（建议游标卡尺实测）',
      lblThickShort: '板厚',
      thicknessHint: '请输入实测板材厚度（如标称3mm胶合板常为2.85mm）。',

      sec3: '3. 盒盖样式与内隔板',
      lblLidStyle: '盒盖样式',
      lidClosed: '全封闭 6面',
      lidOpen: '敞口 5面',
      lidScoop: '前侧指槽',
      lidLiftoff: '平盖提拉',
      lblDivX: '纵向隔板 (X)',
      lblDivY: '横向隔板 (Y)',
      divHint: '自动生成十字插槽与外壁卡槽。',

      sec4: '4. 切缝补偿 (Kerf) 与榫齿',
      lblKerf: '激光切缝补偿',
      lblKerfShort: '切缝',
      kerfHint: '若在 LightBurn 中开启切缝补偿，此处请设为 0.00。',
      lblFingerW: '榫齿宽',
      chkKerfTest: '附加 2件式松紧试切条',
      kerfTestTag: '废料试切',

      sec5: '5. 排版与激光导出',
      lblPackMode: '面板排版',
      packCompact: '紧凑省料',
      packGrouped: '整齐分组',
      lblSpacing: '面板间距',
      lblStroke: '切割线宽',
      chkLabels: '面板标签与粘接引导 (#0055ff)',
      chkCalib: '30mm / 1英寸实寸校准框',
      chkSpecs: '图纸参数标注',
      chk3d: '3D',
      legendCut: '切割 (#FF0000)',
      legendEngrave: '雕刻 / 引导 (#0055FF)',
      isoTitle: '3D 立体预览',
      isoParts: '部件',

      btnReset: '重置',
      btnSave: '保存',
      btnLoad: '导入',
      btnDownload: '下载',
      btnPreview: '预览图纸',
      btnBackEdit: '返回编辑',
      isoTitle: '3D 预览',

      dlModalTitle: '下载激光图纸',
      dlPdfTitle: '1. 打印/切割 PDF (1:1 实寸)',
      dlPdfDesc: '1:1 实寸矢量 PDF，纸模打印请选择“实际大小 (100%)”，也可直接导入 Glowforge/AI。',
      dlPdfBtn: '下载 PDF',
      dlJpgTitle: '2. 高清 JPG 参考图 (300dpi)',
      dlJpgDesc: '300dpi 白底高清图纸，便于手机分享、客户确认与工坊核对。',
      dlJpgBtn: '下载 JPG',
      svgEditTitle: '3. 可编辑文字 SVG (激光标准)',
      svgEditDesc: '透明画板、零剪切蒙版、毫米实寸。红(#ff0000)=切割 · 蓝(#0055ff)=雕刻/引导。',
      svgEditBtn: '下载可编辑 SVG',
      btnGetFont: '获取所用免费字体 (Inter) ↗',
      svgOutlineTitle: '4. 路径转曲 SVG (零缺字)',
      svgOutlineDesc: '所有标注文字已转为纯矢量路径，LightBurn、xTool、Glowforge、AI 无损打开。',
      svgOutlineBtn: '下载转曲 SVG',
      modalPromoTitle: '获取 80 套即切激光木盒大师合集',
      modalPromoSub: '254文件 · 3mm / 1/8" / 4mm / 5mm · SVG · DXF · PDF + 切缝校准套件',
      modalPromoBtn: '大师合集 →',

      confirmResetTitle: '重置图纸',
      confirmResetMsg: '确定将所有尺寸、切缝和隔板设置恢复为默认值吗？',
      confirmOk: '重置',
      confirmCancel: '取消',
      toastReset: '已重置为默认设置',
      toastSaved: '已保存项目 JSON',
      toastLoaded: '已导入项目 JSON',
      toastLoadErr: '无效的 JSON 项目文件',
      toastDlOk: '下载已准备就绪！',
      dlNotePdf: 'PDF 已下载 — 纸模打印请选择“实际大小 (100%)”（切勿自适应缩放）。',
      dlNoteJpg: '高清 300dpi JPG 参考图纸已保存。',
      dlNoteSvgEdit: '可编辑实寸 mm SVG 已保存（红 #FF0000=切割 · 蓝 #0055FF=雕刻）。',
      dlNoteSvgOut: '路径转曲 SVG 已保存 — 所有文字已转为矢量路径（零缺字）。',
      warnThin: '板厚相对盒体过大，已自动限制至安全范围。',
      warnDiv: '为保证最小格距，已自动调整隔板数量。'
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MB;
  }
})(typeof window !== 'undefined' ? window : globalThis);
