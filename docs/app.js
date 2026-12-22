(() => {
  "use strict";

  const FALLBACK_MANIFEST = {
    versionCode: 2,
    versionName: "1.0.1",
    releasedAt: "2026-12-23T07:20:00+08:00",
    apkUrl: "https://github.com/sanplawir/ReadRichards-site/releases/download/v1.0.1/ReadRichards-v1.0.1.apk",
    apkSizeBytes: 7794476,
    sha256: "b199aa478126acb2f3a31e2af9a212f1ab8b12e8ba2818d5367f5a3960b7e775",
    minAndroidSdk: 26,
    releaseNotes: "v1.0.1 patch: Added MangaFire (EN) as primary Manga & Manhwa source with live VRF signing via headless WebView JS evaluator (keeping MangaDex as secondary official API), exact on-screen word highlighting for Save a Line in books, instant 0ms category switching with strict category filtering, progressive streaming, limitless infinite scroll, Genre/Release Year/Sort filter sheet, instant Book Overview with lazy chapter TOC loading, fixed Community Catalog cover images with shared headers, Internet Archive IIIF v3/v2 comics streaming with 40-page issue splitting, and clear page loading/error retry cards.",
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
    const dateText = String(activeManifest.releasedAt || "").slice(0, 10) || "2026-12-23";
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
   * 1. Reader Mode Switcher Proof Plate
   * ------------------------------------------------------------------ */
  const READER_MODES = {
    manga: {
      dirLabel: "← RTL",
      total: 3,
      render(page) {
        const titles = [
          "CHAPTER 01 · OPEN HARBOR",
          "CHAPTER 01 · BREAKWATER",
          "CHAPTER 01 · SIGNAL TOWER"
        ];
        const tone = page === 1 ? "#0F4FC2" : page === 2 ? "#0F1218" : "#D63B1A";
        const rightTag = page === 1 ? "READ FIRST →" : `PANEL ${page * 2}`;
        return `
          <svg class="stage-anim" viewBox="0 0 480 390" role="img" aria-label="Manga right-to-left page ${page}">
            <defs>
              <pattern id="mTone" width="6" height="6" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="1.35" fill="#0F1218" opacity="0.28"/>
              </pattern>
            </defs>
            <rect width="480" height="390" fill="#FFFFFF" stroke="#0F1218" stroke-width="2"/>
            <!-- Right-to-left top right panel -->
            <rect x="260" y="18" width="202" height="162" fill="#F4F6F3" stroke="#0F1218" stroke-width="3"/>
            <rect x="260" y="18" width="202" height="90" fill="url(#mTone)"/>
            <polygon points="361,158 310,60 412,60" fill="${tone}" opacity="0.88"/>
            <circle cx="361" cy="112" r="22" fill="#FFFFFF" stroke="#0F1218" stroke-width="2.5"/>
            <rect x="276" y="138" width="102" height="24" fill="#FFFFFF" stroke="#0F1218" stroke-width="2"/>
            <text x="285" y="154" font-family="Azeret Mono, monospace" font-size="9.5" font-weight="600" fill="#0F1218">${rightTag}</text>

            <!-- Top left follow-up panel -->
            <rect x="18" y="18" width="226" height="162" fill="#0F1218" stroke="#0F1218" stroke-width="3"/>
            <g stroke="#FFFFFF" stroke-width="2" opacity="0.85">
              <line x1="131" y1="99" x2="26" y2="28"/><line x1="131" y1="99" x2="26" y2="99"/>
              <line x1="131" y1="99" x2="26" y2="170"/><line x1="131" y1="99" x2="236" y2="28"/>
              <line x1="131" y1="99" x2="236" y2="100"/><line x1="131" y1="99" x2="236" y2="170"/>
            </g>
            <rect x="92" y="72" width="78" height="54" fill="#FFFFFF" stroke="#0F1218" stroke-width="2"/>
            <text x="103" y="103" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="14" fill="#0F1218">SNAP!</text>

            <!-- Bottom wide climax panel -->
            <rect x="18" y="196" width="444" height="176" fill="#EBF2FC" stroke="#0F1218" stroke-width="3"/>
            <rect x="18" y="196" width="444" height="176" fill="url(#mTone)" opacity="0.45"/>
            <line x1="18" y1="308" x2="462" y2="308" stroke="#0F1218" stroke-width="3"/>
            <rect x="${42 + page * 36}" y="232" width="58" height="76" fill="#0F1218"/>
            <rect x="${114 + page * 36}" y="216" width="44" height="92" fill="${tone}"/>
            <rect x="292" y="218" width="148" height="30" fill="#FFFFFF" stroke="#0F1218" stroke-width="2"/>
            <text x="304" y="237" font-family="Azeret Mono, monospace" font-size="9.5" font-weight="600" fill="#0F1218">${titles[page - 1]}</text>
            <text x="32" y="346" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="22" fill="#0F1218">← SWIPE LEFT FOR NEXT</text>
          </svg>
        `;
      }
    },
    manhwa: {
      dirLabel: "↓ STRIP",
      total: 1,
      render() {
        return `
          <div class="strip-viewport stage-anim" aria-label="Scrollable manhwa long-strip preview">
            <svg viewBox="0 0 420 200" role="img" aria-label="Manhwa vertical strip beat 1">
              <rect width="420" height="200" fill="#0F4FC2"/>
              <circle cx="320" cy="70" r="38" fill="#FFFFFF" opacity="0.92"/>
              <path d="M0 140 L120 82 L220 124 L340 60 L420 112 L420 200 L0 200Z" fill="#0F1218"/>
              <rect x="22" y="22" width="166" height="30" fill="#FFFFFF"/>
              <text x="34" y="41" font-family="Azeret Mono, monospace" font-size="11" font-weight="600" fill="#0F1218">EPISODE 09 · SCROLL ↓</text>
            </svg>
            <svg viewBox="0 0 420 220" role="img" aria-label="Manhwa vertical strip beat 2">
              <rect width="420" height="220" fill="#F4F6F3"/>
              <rect x="30" y="20" width="360" height="178" fill="#FFFFFF" stroke="#0F1218" stroke-width="2.5"/>
              <rect x="30" y="20" width="120" height="178" fill="#D63B1A"/>
              <circle cx="270" cy="109" r="52" fill="#0F4FC2"/>
              <circle cx="270" cy="109" r="26" fill="#F4F6F3"/>
              <text x="50" y="114" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="18" fill="#FFFFFF">ZERO</text>
              <text x="50" y="136" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="18" fill="#FFFFFF">GAPS.</text>
            </svg>
            <svg viewBox="0 0 420 180" role="img" aria-label="Manhwa vertical strip beat 3">
              <rect width="420" height="180" fill="#0F1218"/>
              <line x1="0" y1="90" x2="420" y2="90" stroke="#7EB5E6" stroke-width="2" stroke-dasharray="8 6"/>
              <rect x="28" y="64" width="232" height="52" fill="#FFFFFF"/>
              <text x="42" y="95" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="16" fill="#0F1218">CONTINUOUS LONG-STRIP</text>
            </svg>
          </div>
        `;
      }
    },
    comic: {
      dirLabel: "LTR →",
      total: 3,
      render(page) {
        const captions = [
          "ISSUE #01 · ARCHIVAL EDITION",
          "ISSUE #01 · THE DOCKING RING",
          "ISSUE #01 · HORIZON SIGNAL"
        ];
        const accent = page === 2 ? "#0F4FC2" : "#D63B1A";
        return `
          <svg class="stage-anim" viewBox="0 0 480 390" role="img" aria-label="Western comic left-to-right page ${page}">
            <rect width="480" height="390" fill="#FFFFFF" stroke="#0F1218" stroke-width="2"/>
            <!-- 2x2 Classic Grid -->
            <rect x="18" y="18" width="214" height="114" fill="#FDECE8" stroke="#0F1218" stroke-width="3"/>
            <rect x="30" y="30" width="166" height="24" fill="#FFFFFF" stroke="#0F1218" stroke-width="1.8"/>
            <text x="38" y="46" font-family="Azeret Mono, monospace" font-size="9" font-weight="600" fill="#0F1218">${captions[page - 1]}</text>
            <polygon points="36,118 118,68 202,118" fill="#0F4FC2"/>
            <circle cx="176" cy="64" r="16" fill="${accent}"/>

            <rect x="248" y="18" width="214" height="114" fill="#0F4FC2" stroke="#0F1218" stroke-width="3"/>
            <circle cx="355" cy="75" r="36" fill="none" stroke="#FFFFFF" stroke-width="5"/>
            <circle cx="355" cy="75" r="14" fill="#D63B1A"/>

            <rect x="18" y="148" width="444" height="112" fill="#EBF2FC" stroke="#0F1218" stroke-width="3"/>
            <rect x="38" y="172" width="194" height="36" rx="18" fill="#FFFFFF" stroke="#0F1218" stroke-width="2"/>
            <text x="58" y="195" font-family="Bricolage Grotesque, sans-serif" font-weight="700" font-size="13" fill="#0F1218">LEFT TO RIGHT →</text>
            <rect x="${280 + page * 12}" y="172" width="110" height="88" fill="#0F1218"/>

            <rect x="18" y="276" width="140" height="96" fill="#0F1218" stroke="#0F1218" stroke-width="3"/>
            <text x="38" y="330" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="22" fill="#FFFFFF">0${page}</text>
            <rect x="174" y="276" width="288" height="96" fill="${accent}" stroke="#0F1218" stroke-width="3"/>
            <text x="196" y="332" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="22" fill="#FFFFFF">CRISP GUTTERS.</text>
          </svg>
        `;
      }
    },
    book: {
      dirLabel: "REFLOW",
      total: 3,
      render(page) {
        const chapters = [
          {
            head: "Chapter I · A Shifting Reef",
            body: "The year 1866 was signalised by a remarkable incident, a mysterious and puzzling phenomenon, which doubtless no one has yet forgotten. Not to mention rumours which agitated the maritime population and excited the public mind."
          },
          {
            head: "Chapter II · Pro and Con",
            body: "At the period when these events took place, I had just returned from a scientific research in the disagreeable territory of Nebraska, in the United States. Every great port along the coast discussed the sightings in the open sea."
          },
          {
            head: "Chapter III · I Form My Resolution",
            body: "The frigate had every sail set and was making twelve knots under a steady breeze. For readers carrying EPUB or HTML classics, ReadRichards reflows typography cleanly to your preferred font, margin, and line height."
          }
        ];
        const ch = chapters[page - 1];
        return `
          <div class="book-stage-card stage-anim">
            <div>
              <h3>${ch.head}</h3>
              <p style="margin-top: 14px;">${ch.body}</p>
            </div>
            <div class="book-stage-meta">
              <span>Standard Ebooks / Gutenberg sample</span>
              <span>${page} of 3</span>
            </div>
          </div>
        `;
      }
    }
  };

  let currentMode = "manga";
  let currentPage = 1;
  const stageEl = document.getElementById("readerStage");
  const dirBadgeEl = document.getElementById("readerDirectionBadge");
  const pageLabelEl = document.getElementById("readerPageLabel");
  const prevBtn = document.getElementById("readerPrevBtn");
  const nextBtn = document.getElementById("readerNextBtn");

  function renderReaderStage() {
    const mode = READER_MODES[currentMode];
    if (!stageEl || !mode) return;
    stageEl.innerHTML = mode.render(currentPage);
    stageEl.setAttribute("aria-labelledby", `tab-${currentMode}`);
    if (dirBadgeEl) dirBadgeEl.textContent = mode.dirLabel;
    if (mode.total === 1) {
      if (pageLabelEl) pageLabelEl.textContent = "Scroll strip";
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
    } else {
      if (pageLabelEl) pageLabelEl.textContent = `Page ${currentPage} / ${mode.total}`;
      if (prevBtn) prevBtn.disabled = currentPage <= 1;
      if (nextBtn) nextBtn.disabled = currentPage >= mode.total;
    }
  }

  document.querySelectorAll(".mode-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      currentMode = tab.dataset.mode;
      currentPage = 1;
      document.querySelectorAll(".mode-tab").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      renderReaderStage();
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      if (currentPage > 1) { currentPage--; renderReaderStage(); }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      const max = READER_MODES[currentMode].total;
      if (currentPage < max) { currentPage++; renderReaderStage(); }
    });
  }
  renderReaderStage();

  /* ------------------------------------------------------------------
   * 2. Theme, Brightness & Extra-Dim Studio
   * ------------------------------------------------------------------ */
  const studioViewport = document.getElementById("studioViewport");
  const studioThemeLabel = document.getElementById("studioThemeLabel");
  const studioLumaLabel = document.getElementById("studioLumaLabel");
  const brightnessRange = document.getElementById("brightnessRange");
  const brightnessValue = document.getElementById("brightnessValue");
  const extraDimRange = document.getElementById("extraDimRange");
  const extraDimValue = document.getElementById("extraDimValue");
  const dimOverlay = document.getElementById("dimOverlay");
  const tintOverlay = document.getElementById("tintOverlay");
  const studioExcerpt = document.getElementById("studioExcerpt");

  function syncLighting() {
    const b = Number(brightnessRange.value);
    const d = Number(extraDimRange.value);
    brightnessValue.textContent = `${b}%`;
    extraDimValue.textContent = `${d}%`;
    dimOverlay.style.opacity = String((100 - b) / 100 * 0.78);
    tintOverlay.style.opacity = String(d / 100 * 0.75);
    studioLumaLabel.textContent = `${b}% / ${d}% tint`;
  }

  document.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.theme;
      studioViewport.className = `studio-viewport theme-${t}`;
      studioThemeLabel.textContent = t === "amoled" ? "AMOLED BLACK" : t.toUpperCase();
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
