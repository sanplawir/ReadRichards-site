(() => {
  "use strict";

  const FALLBACK_MANIFEST = {
    versionCode: 11,
    versionName: "1.0.10",
    releasedAt: "2026-12-30T06:28:00+08:00",
    apkUrl: "https://github.com/sanplawir/ReadRichards-site/releases/download/v1.0.10/ReadRichards-v1.0.10.apk",
    apkSizeBytes: 7959144,
    sha256: "60b058cbffaedda8b3de0513655b7604b8aa223e1188df5ae6ad898807846d0b",
    minAndroidSdk: 26,
    releaseNotes: "v1.0.10 Discover browsing & multi-source search fix: Preserved exact Discover scroll position when pressing Back or exiting any title across all categories; added auto-minimizing top header on scroll (tap anywhere on the minimized top bar to expand categories/filters); fixed All-category search blending so slower sources (Internet Archive, Kotatsu, MangaDex, WeebCentral, Gutendex) are never cut off by fast cached sources; sanitized Internet Archive Solr search queries.",
    mandatory: false
  };

  let activeManifest = { ...FALLBACK_MANIFEST };
  let activeOs = "windows";

  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  async function copyText(text, btn, labelEl, doneLabel) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      if (btn && labelEl) {
        const prev = labelEl.textContent;
        btn.classList.add("is-copied");
        labelEl.textContent = doneLabel;
        setTimeout(() => {
          btn.classList.remove("is-copied");
          labelEl.textContent = prev;
        }, 1800);
      }
      showToast(doneLabel);
    } catch {
      showToast("Copy unavailable — select text manually");
    }
  }

  function sdkToAndroidLabel(sdk) {
    const map = { 26: "8.0", 27: "8.1", 28: "9", 29: "10", 30: "11", 31: "12", 33: "13", 34: "14", 35: "15" };
    return map[sdk] ? `Android ${map[sdk]}+` : `API ${sdk}+`;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "Unavailable";
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  }

  function getApkFilename(url, versionName) {
    try {
      const part = new URL(url).pathname.split("/").pop();
      if (part && part.endsWith(".apk")) return part;
    } catch {}
    return `ReadRichards-v${versionName}.apk`;
  }

  function updateVerifyCommand() {
    const file = getApkFilename(activeManifest.apkUrl, activeManifest.versionName);
    const cmdEl = document.getElementById("verifyCommand");
    if (!cmdEl) return;
    cmdEl.textContent = activeOs === "windows"
      ? `Get-FileHash .\\${file} -Algorithm SHA256`
      : `sha256sum ${file}`;
  }

  function applyManifest(data, isLive) {
    activeManifest = { ...FALLBACK_MANIFEST, ...data };
    const vText = `v${activeManifest.versionName}`;
    const dateText = String(activeManifest.releasedAt || "").slice(0, 10) || "2026-12-27";
    const hasHash = Boolean(activeManifest.sha256 && /^[a-fA-F0-9]{64}$/.test(activeManifest.sha256));

    const links = [
      document.getElementById("headerDownloadCta"),
      document.getElementById("heroDownloadCta"),
      document.getElementById("footerDownloadCta")
    ];
    links.forEach((a) => { if (a) a.href = activeManifest.apkUrl; });

    const heroLbl = document.getElementById("heroDownloadLabel");
    if (heroLbl) heroLbl.textContent = `Download APK · ${vText}`;
    const footLbl = document.getElementById("footerDownloadLabel");
    if (footLbl) footLbl.textContent = `Download APK · ${vText}`;

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt("metaVersion", vText);
    setTxt("metaSdk", sdkToAndroidLabel(Number(activeManifest.minAndroidSdk || 26)));
    setTxt("metaSize", formatBytes(Number(activeManifest.apkSizeBytes || 0)));
    setTxt("metaDate", dateText);

    const hashEl = document.getElementById("checksumDisplay");
    if (hashEl) {
      hashEl.textContent = hasHash
        ? `${activeManifest.sha256.slice(0, 16)}…${activeManifest.sha256.slice(-12)}`
        : "Unavailable";
      hashEl.title = activeManifest.sha256;
    }

    const statusEl = document.getElementById("manifestStatus");
    if (statusEl) {
      if (isLive && hasHash) {
        statusEl.textContent = "Verified against live version.json";
      } else if (isLive) {
        statusEl.textContent = "Live version.json loaded";
      } else {
        statusEl.textContent = "Showing embedded manifest fallback";
      }
    }

    const pillEl = document.getElementById("manifestPill");
    if (pillEl) pillEl.textContent = isLive ? "LIVE JSON" : "FALLBACK";

    const previewEl = document.getElementById("manifestPreview");
    if (previewEl) {
      previewEl.textContent = JSON.stringify({
        versionCode: activeManifest.versionCode,
        versionName: activeManifest.versionName,
        releasedAt: activeManifest.releasedAt,
        minAndroidSdk: activeManifest.minAndroidSdk,
        apkSizeBytes: activeManifest.apkSizeBytes,
        sha256: activeManifest.sha256,
        mandatory: Boolean(activeManifest.mandatory)
      }, null, 2);
    }

    updateVerifyCommand();
  }

  async function loadManifest() {
    try {
      const res = await fetch("version.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      applyManifest(json, true);
    } catch {
      applyManifest(FALLBACK_MANIFEST, false);
    }
  }

  /* Mobile Nav */
  const navToggle = document.getElementById("navToggle");
  const siteNav = document.getElementById("siteNav");
  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      const open = siteNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    siteNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        siteNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Checksum & Command copy */
  const copyShaBtn = document.getElementById("copyShaBtn");
  if (copyShaBtn) {
    copyShaBtn.addEventListener("click", () => {
      copyText(activeManifest.sha256, copyShaBtn, document.getElementById("copyShaLabel"), "SHA-256 copied");
    });
  }

  const copyCmdBtn = document.getElementById("copyCmdBtn");
  if (copyCmdBtn) {
    copyCmdBtn.addEventListener("click", () => {
      const txt = document.getElementById("verifyCommand").textContent;
      copyText(txt, copyCmdBtn, document.getElementById("copyCmdLabel"), "Command copied");
    });
  }

  document.querySelectorAll("[data-os]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeOs = btn.dataset.os;
      document.querySelectorAll("[data-os]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      updateVerifyCommand();
    });
  });

  /* ------------------------------------------------------------------
   * 1. Interactive Format & Feature Spec Sheet
   * ------------------------------------------------------------------ */
  const READER_MODES = {
    manga: {
      dirLabel: "← RTL Paged",
      title: "Right-to-left paged manga with 5× HD zoom.",
      summary: "Native Compose pager tuned for Japanese tankobon spreads with automatic chapter mirror fallback when a source drops chapters.",
      rows: [
        { key: "Engine", value: "<strong>RTL Paged + Telephoto sub-sampling</strong> — zoom up to 5× without blurry downscaling." },
        { key: "Sources", value: "<strong>MangaFire EN, WeebCentral, MangaDex v5</strong> &amp; Curated Community Catalog." },
        { key: "Discovery", value: "Category-specific manga genres, infinite pagination, and instant multi-source search." },
        { key: "Capture", value: "<strong>Grab Panel</strong> crops native-res lossless PNGs straight to <code>Pictures/ReadRichards/</code>." }
      ]
    },
    manhwa: {
      dirLabel: "↓ Long-Strip",
      title: "Gapless vertical long-strip built for webtoons.",
      summary: "Seamless edge-to-edge scrolling rendered at original source resolution with multi-touch pinch zoom and effortless pan.",
      rows: [
        { key: "Engine", value: "<strong>Continuous Long-Strip</strong> — zero seam gaps, exact original-size image decoding." },
        { key: "Sources", value: "<strong>WeebCentral, MangaFire EN, Community Catalog</strong> &amp; MangaDex Korean feeds." },
        { key: "Discovery", value: "Manhwa-tailored genres (Martial Arts, Regression, System, Villainess) &amp; Latest Updates." },
        { key: "Capture", value: "<strong>Grab Panel</strong> lets you frame and export crisp vertical scenes in one tap." }
      ]
    },
    comic: {
      dirLabel: "LTR Paged →",
      title: "Modern, classic &amp; self-hosted Western comics.",
      summary: "Read modern weekly issues, 38,500+ multi-era Internet Archive comics, or connect your own Komga and OPDS-PSE libraries.",
      rows: [
        { key: "Engine", value: "<strong>LTR Paged + 5× HD sub-sampling zoom</strong> plus local <code>.cbz</code> / <code>.pdf</code> (2160px) import." },
        { key: "Sources", value: "<strong>ReadComicsOnline, Internet Archive BookReader</strong>, Komga REST v1 &amp; OPDS-PSE." },
        { key: "Discovery", value: "Direct Comic Source pills and <strong>Comic Era presets</strong> (Golden, Silver, 80s–90s, 2000s, Modern)." },
        { key: "Capture", value: "<strong>Grab Panel</strong> saves clean splash pages and dialogue beats via MediaStore." }
      ]
    },
    book: {
      dirLabel: "Reflow EPUB",
      title: "Reflowed books with word-level quote cards.",
      summary: "Fast UTF-8 text and lazy on-demand EPUB chapters with customizable Serif, Sans, and Mono typography and zero wait timeouts.",
      rows: [
        { key: "Engine", value: "<strong>Native Reflow Reader</strong> — Serif, Sans &amp; Mono stacks, adjustable sizing, 4 paper surfaces." },
        { key: "Sources", value: "<strong>Gutendex (Project Gutenberg), Standard Ebooks</strong> &amp; local <code>.epub</code> / <code>.pdf</code> files." },
        { key: "Selection", value: "<strong>Exact text highlighting</strong> — drag to pick the exact words you want, never forced paragraphs." },
        { key: "Capture", value: "<strong>Save a Line</strong> exports clean 9:16 Story cards with subtle title &amp; author watermark." }
      ]
    }
  };

  let currentMode = "manga";
  const stageEl = document.getElementById("readerStage");
  const dirBadgeEl = document.getElementById("readerDirectionBadge");

  function renderReaderStage() {
    const mode = READER_MODES[currentMode];
    if (!stageEl || !mode) return;
    const rowsHtml = mode.rows.map((row) => `
      <li class="feature-spec-row">
        <span class="feature-spec-key">${row.key}</span>
        <span class="feature-spec-val">${row.value}</span>
      </li>
    `).join("");
    stageEl.innerHTML = `
      <div class="feature-sheet stage-anim">
        <div class="feature-sheet-head">
          <h2>${mode.title}</h2>
          <p>${mode.summary}</p>
        </div>
        <ul class="feature-spec-rows">
          ${rowsHtml}
        </ul>
      </div>
    `;
    stageEl.setAttribute("aria-labelledby", `tab-${currentMode}`);
    if (dirBadgeEl) dirBadgeEl.textContent = mode.dirLabel;
  }

  document.querySelectorAll(".mode-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      currentMode = tab.dataset.mode;
      document.querySelectorAll(".mode-tab").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      renderReaderStage();
    });
  });
  renderReaderStage();

  /* ------------------------------------------------------------------
   * 2. Theme, Brightness & Extra-Dim Studio
   * ------------------------------------------------------------------ */
  const studioViewport = document.getElementById("studioViewport");
  const studioThemeLabel = document.getElementById("studioThemeLabel");
  const studioLumaLabel = document.getElementById("studioLumaLabel");
  const studioSurfaceSpec = document.getElementById("studioSurfaceSpec");
  const studioBrightnessSpec = document.getElementById("studioBrightnessSpec");
  const studioTintSpec = document.getElementById("studioTintSpec");
  const brightnessRange = document.getElementById("brightnessRange");
  const brightnessValue = document.getElementById("brightnessValue");
  const extraDimRange = document.getElementById("extraDimRange");
  const extraDimValue = document.getElementById("extraDimValue");
  const dimOverlay = document.getElementById("dimOverlay");
  const tintOverlay = document.getElementById("tintOverlay");
  const studioExcerpt = document.getElementById("studioExcerpt");

  const STUDIO_SURFACE_LABELS = {
    light: "Light Paper · #FFFFFF",
    sepia: "Warm Sepia · #F4EAD3",
    dark: "Dark Slate · #1A2029",
    amoled: "AMOLED Black · #000000"
  };

  function syncLighting() {
    const b = Number(brightnessRange.value);
    const d = Number(extraDimRange.value);
    brightnessValue.textContent = `${b}%`;
    extraDimValue.textContent = `${d}%`;
    dimOverlay.style.opacity = String((100 - b) / 100 * 0.78);
    tintOverlay.style.opacity = String(d / 100 * 0.75);
    studioLumaLabel.textContent = `${b}% / ${d}% tint`;
    if (studioBrightnessSpec) {
      studioBrightnessSpec.textContent = b === 100 ? "100% hardware window level" : `${b}% dimmed window luminance`;
    }
    if (studioTintSpec) {
      studioTintSpec.textContent = d === 0 ? "Off · neutral white balance" : `${d}% warm amber night filter`;
    }
  }

  document.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.theme;
      studioViewport.className = `studio-viewport theme-${t}`;
      studioThemeLabel.textContent = t === "amoled" ? "AMOLED BLACK" : t.toUpperCase();
      if (studioSurfaceSpec && STUDIO_SURFACE_LABELS[t]) {
        studioSurfaceSpec.textContent = STUDIO_SURFACE_LABELS[t];
      }
      document.querySelectorAll("[data-theme]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
    });
  });

  document.querySelectorAll("[data-book-font]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const f = btn.dataset.bookFont;
      studioExcerpt.className = `studio-excerpt font-${f}`;
      document.querySelectorAll("[data-book-font]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
    });
  });

  if (brightnessRange) brightnessRange.addEventListener("input", syncLighting);
  if (extraDimRange) extraDimRange.addEventListener("input", syncLighting);
  const resetStudioBtn = document.getElementById("resetStudioBtn");
  if (resetStudioBtn) {
    resetStudioBtn.addEventListener("click", () => {
      brightnessRange.value = "100";
      extraDimRange.value = "0";
      studioViewport.className = "studio-viewport theme-light";
      studioThemeLabel.textContent = "LIGHT";
      if (studioSurfaceSpec) studioSurfaceSpec.textContent = STUDIO_SURFACE_LABELS.light;
      document.querySelectorAll("[data-theme]").forEach((b) => {
        const active = b.dataset.theme === "light";
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      syncLighting();
    });
  }
  syncLighting();

  /* ------------------------------------------------------------------
   * 3. Interactive Grab Panel Cropper (Logical coords: 480 x 560)
   * ------------------------------------------------------------------ */
  const LOGICAL_W = 480;
  const LOGICAL_H = 560;
  const MIN_SIZE = 72;
  const PRESETS = {
    splash:   { x: 20,  y: 20,  w: 440, h: 196 },
    diamond:  { x: 20,  y: 232, w: 212, h: 156 },
    dialogue: { x: 248, y: 232, w: 212, h: 156 },
    strip:    { x: 20,  y: 404, w: 440, h: 136 }
  };

  let crop = { ...PRESETS.splash };
  const grabBoard = document.getElementById("grabBoard");
  const cropFrame = document.getElementById("cropFrame");
  const cropDimsTag = document.getElementById("cropDimsTag");
  const shadeTop = document.getElementById("shadeTop");
  const shadeBottom = document.getElementById("shadeBottom");
  const shadeLeft = document.getElementById("shadeLeft");
  const shadeRight = document.getElementById("shadeRight");
  const grabPreviewCanvas = document.getElementById("grabPreviewCanvas");
  const downloadCropBtn = document.getElementById("downloadCropBtn");
  const shutterFlash = document.getElementById("shutterFlash");
  let lastDataUrl = null;

  function clampCrop(c) {
    let w = Math.max(MIN_SIZE, Math.min(LOGICAL_W, Math.round(c.w)));
    let h = Math.max(MIN_SIZE, Math.min(LOGICAL_H, Math.round(c.h)));
    let x = Math.max(0, Math.min(LOGICAL_W - w, Math.round(c.x)));
    let y = Math.max(0, Math.min(LOGICAL_H - h, Math.round(c.y)));
    return { x, y, w, h };
  }

  function renderCropUI() {
    crop = clampCrop(crop);
    const leftPct = (crop.x / LOGICAL_W) * 100;
    const topPct = (crop.y / LOGICAL_H) * 100;
    const wPct = (crop.w / LOGICAL_W) * 100;
    const hPct = (crop.h / LOGICAL_H) * 100;

    cropFrame.style.left = `${leftPct}%`;
    cropFrame.style.top = `${topPct}%`;
    cropFrame.style.width = `${wPct}%`;
    cropFrame.style.height = `${hPct}%`;

    shadeTop.style.cssText = `top:0; left:0; right:0; height:${topPct}%;`;
    shadeBottom.style.cssText = `top:${topPct + hPct}%; left:0; right:0; bottom:0;`;
    shadeLeft.style.cssText = `top:${topPct}%; left:0; width:${leftPct}%; height:${hPct}%;`;
    shadeRight.style.cssText = `top:${topPct}%; left:${leftPct + wPct}%; right:0; height:${hPct}%;`;

    cropDimsTag.textContent = `${crop.w} × ${crop.h} px`;
    document.getElementById("cropX").textContent = String(crop.x);
    document.getElementById("cropY").textContent = String(crop.y);
    document.getElementById("cropW").textContent = String(crop.w);
    document.getElementById("cropH").textContent = String(crop.h);
    document.getElementById("cropRatio").textContent = `${(crop.w / crop.h).toFixed(2)}:1`;
  }

  function captureCropToCanvas(showFeedback) {
    const svgEl = document.getElementById("grabSourceSvg");
    if (!svgEl || !grabPreviewCanvas) return;
    const clone = svgEl.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(LOGICAL_W));
    clone.setAttribute("height", String(LOGICAL_H));
    clone.setAttribute("viewBox", `0 0 ${LOGICAL_W} ${LOGICAL_H}`);
    const serialized = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.width = LOGICAL_W;
    img.height = LOGICAL_H;
    img.onload = () => {
      const scale = 2;
      grabPreviewCanvas.width = crop.w * scale;
      grabPreviewCanvas.height = crop.h * scale;
      const ctx = grabPreviewCanvas.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, grabPreviewCanvas.width, grabPreviewCanvas.height);
      ctx.drawImage(
        img,
        crop.x, crop.y, crop.w, crop.h,
        0, 0, crop.w * scale, crop.h * scale
      );
      URL.revokeObjectURL(url);
      if (showFeedback) {
        try {
          lastDataUrl = grabPreviewCanvas.toDataURL("image/png");
          downloadCropBtn.hidden = false;
        } catch {}
        shutterFlash.classList.remove("is-flashing");
        void shutterFlash.offsetWidth;
        shutterFlash.classList.add("is-flashing");
        document.getElementById("grabResultTitle").textContent = `Captured ${crop.w * 2} × ${crop.h * 2} px preview PNG`;
        document.getElementById("grabResultPath").textContent = `Pictures/ReadRichards/panel_${crop.x}_${crop.y}.png`;
        showToast("Panel preview captured");
      } else {
        document.getElementById("grabResultPath").textContent = `Pictures/ReadRichards/panel_${crop.x}_${crop.y}.png`;
      }
    };
    img.src = url;
  }

  let dragState = null;
  cropFrame.addEventListener("pointerdown", (e) => {
    const rect = grabBoard.getBoundingClientRect();
    const handle = e.target.dataset ? e.target.dataset.handle : null;
    dragState = {
      type: handle || "move",
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
      scaleX: LOGICAL_W / rect.width,
      scaleY: LOGICAL_H / rect.height
    };
    cropFrame.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  cropFrame.addEventListener("pointermove", (e) => {
    if (!dragState) return;
    const dx = (e.clientX - dragState.startX) * dragState.scaleX;
    const dy = (e.clientY - dragState.startY) * dragState.scaleY;
    const s = dragState.startCrop;
    if (dragState.type === "move") {
      crop = { x: s.x + dx, y: s.y + dy, w: s.w, h: s.h };
    } else {
      let { x, y, w, h } = s;
      if (dragState.type.includes("e")) w = s.w + dx;
      if (dragState.type.includes("s")) h = s.h + dy;
      if (dragState.type.includes("w")) {
        const nw = Math.max(MIN_SIZE, s.w - dx);
        x = s.x + (s.w - nw);
        w = nw;
      }
      if (dragState.type.includes("n")) {
        const nh = Math.max(MIN_SIZE, s.h - dy);
        y = s.y + (s.h - nh);
        h = nh;
      }
      crop = { x, y, w, h };
    }
    renderCropUI();
  });

  cropFrame.addEventListener("pointerup", () => {
    if (!dragState) return;
    dragState = null;
    captureCropToCanvas(false);
  });

  cropFrame.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 20 : 8;
    if (e.key === "ArrowLeft") { crop.x -= step; }
    else if (e.key === "ArrowRight") { crop.x += step; }
    else if (e.key === "ArrowUp") { crop.y -= step; }
    else if (e.key === "ArrowDown") { crop.y += step; }
    else return;
    e.preventDefault();
    renderCropUI();
    captureCropToCanvas(false);
  });

  document.querySelectorAll("[data-crop-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.dataset.cropPreset];
      if (!p) return;
      crop = { ...p };
      document.querySelectorAll("[data-crop-preset]").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
      });
      renderCropUI();
      captureCropToCanvas(false);
    });
  });

  document.getElementById("grabActionBtn").addEventListener("click", () => captureCropToCanvas(true));
  downloadCropBtn.addEventListener("click", () => {
    if (!lastDataUrl) return;
    const a = document.createElement("a");
    a.href = lastDataUrl;
    a.download = `readrichards-panel-preview-${crop.x}-${crop.y}.png`;
    a.click();
  });

  renderCropUI();
  captureCropToCanvas(false);

  /* ------------------------------------------------------------------
   * 3b. Capture Mode Toggle & Save a Line (Books -> 9:16 Story Card)
   * ------------------------------------------------------------------ */
  const QUOTES = [
    {
      text: "“The sea is everything. It covers seven tenths of the terrestrial globe. Its breath is pure and healthy.”",
      title: "Twenty Thousand Leagues Under the Seas",
      author: "Jules Verne"
    },
    {
      text: "“Beware; for I am fearless, and therefore powerful.”",
      title: "Frankenstein",
      author: "Mary Shelley"
    },
    {
      text: "“Whenever I find myself growing grim about the mouth; whenever it is a damp, drizzly November in my soul — I account it high time to get to sea.”",
      title: "Moby-Dick",
      author: "Herman Melville"
    }
  ];

  const CARD_THEMES = {
    bristol: { bg: "#F4F6F3", ink: "#0F1218", muted: "#424B5A", rule: "#C6D1DC" },
    sepia:   { bg: "#F3E8D0", ink: "#36271A", muted: "#6C5843", rule: "#D6C5A2" },
    cobalt:  { bg: "#0F4FC2", ink: "#FFFFFF", muted: "#DCE8FF", rule: "rgba(255,255,255,0.32)" },
    amoled:  { bg: "#07090C", ink: "#F2F4F8", muted: "#A1ACB9", rule: "#2A313D" }
  };

  let activeQuoteIdx = 0;
  let activeCardTheme = "bristol";
  const capPanelPane = document.getElementById("capturePanelPane");
  const capLinePane = document.getElementById("captureLinePane");
  const storyCardPreview = document.getElementById("storyCardPreview");
  const storyQuoteText = document.getElementById("storyQuoteText");
  const storyBookTitle = document.getElementById("storyBookTitle");
  const storyBookAuthor = document.getElementById("storyBookAuthor");

  document.querySelectorAll("[data-capture-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.captureMode;
      document.querySelectorAll("[data-capture-mode]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      if (capPanelPane) capPanelPane.hidden = mode !== "panel";
      if (capLinePane) capLinePane.hidden = mode !== "line";
    });
  });

  document.querySelectorAll("[data-quote-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeQuoteIdx = Number(btn.dataset.quoteIdx);
      const q = QUOTES[activeQuoteIdx];
      if (!q) return;
      storyQuoteText.textContent = q.text;
      storyBookTitle.textContent = q.title;
      storyBookAuthor.textContent = q.author;
      document.querySelectorAll("[data-quote-idx]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-checked", String(active));
      });
    });
  });

  document.querySelectorAll("[data-card-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCardTheme = btn.dataset.cardTheme;
      storyCardPreview.className = `story-card card-theme-${activeCardTheme}`;
      document.querySelectorAll("[data-card-theme]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
    });
  });

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  const saveLineBtn = document.getElementById("saveLineBtn");
  if (saveLineBtn) {
    saveLineBtn.addEventListener("click", () => {
      const q = QUOTES[activeQuoteIdx];
      const th = CARD_THEMES[activeCardTheme];
      const W = 1080;
      const H = 1920;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = th.bg;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = th.muted;
      ctx.font = "600 28px monospace";
      ctx.fillText("SAVE A LINE", 96, 130);
      const rw = ctx.measureText("READRICHARDS").width;
      ctx.fillText("READRICHARDS", W - 96 - rw, 130);

      ctx.fillStyle = th.ink;
      ctx.font = "400 58px Georgia, serif";
      const lines = wrapCanvasText(ctx, q.text, W - 192);
      const lh = 86;
      const startY = Math.round((H - lines.length * lh) / 2);
      lines.forEach((ln, i) => ctx.fillText(ln, 96, startY + i * lh));

      ctx.strokeStyle = th.rule;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(96, H - 230);
      ctx.lineTo(W - 96, H - 230);
      ctx.stroke();

      ctx.fillStyle = th.ink;
      ctx.font = "700 38px sans-serif";
      ctx.fillText(q.title, 96, H - 165);
      ctx.fillStyle = th.muted;
      ctx.font = "400 32px sans-serif";
      ctx.fillText(q.author, 96, H - 118);

      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `readrichards-quote-${activeCardTheme}.png`;
      a.click();
      showToast("9:16 quote card PNG exported");
    });
  }

  /* ------------------------------------------------------------------
   * 4. Scoped Ambient Soundscapes (Web Audio preview)
   * ------------------------------------------------------------------ */
  const TRACK_INFO = {
    rain:      { label: "Soft Rain", cutoff: 1450, q: 0.7, baseGain: 0.24 },
    fireplace: { label: "Fireplace Crackle", cutoff: 620, q: 1.1, baseGain: 0.26, crackle: true },
    library:   { label: "Quiet Library", cutoff: 420, q: 0.5, baseGain: 0.18 },
    wind:      { label: "Night Breeze", cutoff: 540, q: 1.8, baseGain: 0.24, lfo: 0.14 },
    ocean:     { label: "Coastal Surf", cutoff: 760, q: 0.8, baseGain: 0.26, lfo: 0.10 },
    brown:     { label: "Deep Brown Noise", cutoff: 340, q: 0.6, baseGain: 0.30 }
  };

  let currentScope = "overview";
  let currentTrack = "rain";
  let ambientActive = false;
  let audioCtx = null;
  let masterGain = null;
  let filterNode = null;
  let lfoNode = null;
  let lfoGain = null;
  let noiseSource = null;

  const ambientDot = document.getElementById("ambientDot");
  const scopeStatusText = document.getElementById("scopeStatusText");
  const scopeStatusDetail = document.getElementById("scopeStatusDetail");
  const ambientPlayBtn = document.getElementById("ambientPlayBtn");
  const ambientPlayLabel = document.getElementById("ambientPlayLabel");
  const ambientVolume = document.getElementById("ambientVolume");
  const ambientVolumeVal = document.getElementById("ambientVolumeVal");
  const eqBars = document.getElementById("eqBars");

  function ensureAudio() {
    if (audioCtx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    audioCtx = new AC();
    const bufferSize = audioCtx.sampleRate * 3;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.03 * white) / 1.03;
      last = data[i];
      data[i] *= 2.8;
    }
    noiseSource = audioCtx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    filterNode = audioCtx.createBiquadFilter();
    filterNode.type = "lowpass";

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;

    lfoNode = audioCtx.createOscillator();
    lfoNode.type = "sine";
    lfoNode.frequency.value = 0.12;
    lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 0;
    lfoNode.connect(lfoGain);
    lfoGain.connect(filterNode.frequency);

    noiseSource.connect(filterNode);
    filterNode.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    noiseSource.start();
    lfoNode.start();
    return true;
  }

  function applyTrackParams() {
    if (!audioCtx || !filterNode || !masterGain) return;
    const t = TRACK_INFO[currentTrack];
    const now = audioCtx.currentTime;
    filterNode.frequency.setTargetAtTime(t.cutoff, now, 0.2);
    filterNode.Q.setTargetAtTime(t.q, now, 0.2);
    if (t.lfo) {
      lfoNode.frequency.setTargetAtTime(t.lfo, now, 0.2);
      lfoGain.gain.setTargetAtTime(t.cutoff * 0.48, now, 0.25);
    } else {
      lfoGain.gain.setTargetAtTime(0, now, 0.25);
    }
    const targetGain = ambientActive ? (Number(ambientVolume.value) / 100) * t.baseGain : 0.0001;
    masterGain.gain.setTargetAtTime(Math.max(0.0001, targetGain), now, 0.16);
    if (t.crackle && ambientActive) startCrackle(); else stopCrackle();
  }

  let crackleTimer = null;
  function startCrackle() {
    if (crackleTimer) return;
    crackleTimer = setInterval(() => {
      if (!audioCtx || !ambientActive || currentTrack !== "fireplace") return;
      const osc = audioCtx.createBufferSource();
      const len = Math.floor(audioCtx.sampleRate * 0.015);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.2));
      }
      osc.buffer = buf;
      const g = audioCtx.createGain();
      g.gain.value = (Number(ambientVolume.value) / 100) * 0.14;
      const hp = audioCtx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1800;
      osc.connect(hp);
      hp.connect(g);
      g.connect(audioCtx.destination);
      osc.start();
    }, 340);
  }
  function stopCrackle() {
    if (crackleTimer) { clearInterval(crackleTimer); crackleTimer = null; }
  }

  function syncAmbientUI() {
    const inScope = currentScope === "overview" || currentScope === "reader";
    ambientDot.classList.toggle("is-playing", ambientActive && inScope);
    ambientDot.classList.toggle("is-stopped", !inScope || !ambientActive);
    eqBars.classList.toggle("is-playing", ambientActive && inScope);
    ambientPlayLabel.textContent = ambientActive ? "Stop preview" : "Preview audio";

    if (!inScope) {
      scopeStatusText.textContent = "Stopped — outside reading scope (Home / Library)";
      scopeStatusDetail.textContent = "Leaving Title Overview automatically fades out and stops ambient audio so your library stays quiet.";
    } else if (ambientActive) {
      const scopeName = currentScope === "overview" ? "Title Overview" : "Chapter Reader";
      scopeStatusText.textContent = `Playing ${TRACK_INFO[currentTrack].label} — ${scopeName}`;
      scopeStatusDetail.textContent = currentScope === "overview"
        ? "Switch to Chapter Reader to hear playback continue with zero interruption."
        : "Playback stays continuous across chapters until you exit back to Home / Library.";
    } else {
      const scopeName = currentScope === "overview" ? "Title Overview" : "Chapter Reader";
      scopeStatusText.textContent = `Scope armed — ready inside ${scopeName}`;
      scopeStatusDetail.textContent = "Press Preview audio to test the browser Web Audio synthesis. On Android, six offline .ogg loops play instead.";
    }
  }

  ambientPlayBtn.addEventListener("click", async () => {
    if (currentScope === "home") {
      currentScope = "overview";
      document.querySelectorAll("[data-scope]").forEach((b) => {
        const active = b.dataset.scope === "overview";
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
    }
    if (!ensureAudio()) {
      showToast("Web Audio unavailable in this browser");
      return;
    }
    if (audioCtx.state === "suspended") await audioCtx.resume();
    ambientActive = !ambientActive;
    applyTrackParams();
    syncAmbientUI();
  });

  ambientVolume.addEventListener("input", () => {
    ambientVolumeVal.textContent = `${ambientVolume.value}%`;
    applyTrackParams();
  });

  document.querySelectorAll("[data-scope]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentScope = btn.dataset.scope;
      document.querySelectorAll("[data-scope]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      if (currentScope === "home" && ambientActive) {
        ambientActive = false;
        showToast("Exited reading scope — audio faded out");
      }
      applyTrackParams();
      syncAmbientUI();
    });
  });

  document.querySelectorAll("[data-track]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentTrack = btn.dataset.track;
      document.querySelectorAll("[data-track]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-checked", String(active));
      });
      applyTrackParams();
      syncAmbientUI();
    });
  });

  syncAmbientUI();
  loadManifest();
})();
