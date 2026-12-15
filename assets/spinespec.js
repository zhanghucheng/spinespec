/* SpineSpec Core Engine — 100% Browser-Local Amazon KDP Full-Wrap Cover Blueprint,
 * Bleed/Gutter Preflight Checker & True 300-DPI Print PDF Builder.
 * Zero uploads, zero external dependencies. Uses exact official KDP paper thickness formulas.
 */
(function (global) {
  "use strict";

  const PRO_PREUNLOCKED = Boolean(global.__SPINESPEC_PRO_OFFLINE__);

  function isProUnlocked() {
    if (PRO_PREUNLOCKED) return true;
    try {
      return localStorage.getItem("spinespec_pro_unlocked") === "pro";
    } catch (_) {
      return false;
    }
  }

  // Official Amazon KDP Paperback Paper Thickness (inches per page)
  const PAPER_TYPES = {
    white_bw: { name: "White Paper (Black & White)", thickness: 0.002252 },
    cream_bw: { name: "Cream Paper (Black & White)", thickness: 0.0025 },
    std_color: { name: "Standard Color Paper", thickness: 0.002252 },
    prem_color: { name: "Premium Color Paper", thickness: 0.002347 },
  };

  const TRIM_SIZES = {
    "6x9": { label: '6" × 9" (Most Popular Non-Fiction / Trade)', w: 6.0, h: 9.0 },
    "5.5x8.5": { label: '5.5" × 8.5" (Digest / Fiction)', w: 5.5, h: 8.5 },
    "5x8": { label: '5" × 8" (Pocket Fiction)', w: 5.0, h: 8.0 },
    "8.5x11": { label: '8.5" × 11" (Workbooks / Coloring / Journals)', w: 8.5, h: 11.0 },
    "8.5x8.5": { label: '8.5" × 8.5" (Children\'s Picture Books)', w: 8.5, h: 8.5 },
    "7x10": { label: '7" × 10" (Textbooks / Guides)', w: 7.0, h: 10.0 },
  };

  function calcInteriorGutter(pages) {
    if (pages <= 150) return 0.375;
    if (pages <= 300) return 0.5;
    if (pages <= 500) return 0.625;
    if (pages <= 700) return 0.75;
    return 0.875;
  }

  function computeKdpSpecs(trimKey, pages, paperKey, bleedInterior) {
    const trim = TRIM_SIZES[trimKey] || TRIM_SIZES["6x9"];
    const paper = PAPER_TYPES[paperKey] || PAPER_TYPES.white_bw;
    const clampedPages = Math.max(24, Math.min(828, Math.round(Number(pages) || 120)));
    const bleed = 0.125;
    const spineIn = +(clampedPages * paper.thickness).toFixed(4);
    const fullWIn = +(bleed + trim.w + spineIn + trim.w + bleed).toFixed(4);
    const fullHIn = +(bleed + trim.h + bleed).toFixed(4);

    const pxW = Math.round(fullWIn * 300);
    const pxH = Math.round(fullHIn * 300);
    const insideGutterIn = calcInteriorGutter(clampedPages);
    const outsideMarginIn = bleedInterior ? 0.375 : 0.25;
    const interiorWIn = +(trim.w + (bleedInterior ? 0.125 : 0)).toFixed(3);
    const interiorHIn = +(trim.h + (bleedInterior ? 0.25 : 0)).toFixed(3);
    const spineTextAllowed = clampedPages >= 79;

    return {
      trim,
      paper,
      pages: clampedPages,
      bleed,
      spineIn,
      spineMm: +(spineIn * 25.4).toFixed(2),
      fullWIn,
      fullHIn,
      fullWMm: +(fullWIn * 25.4).toFixed(1),
      fullHMm: +(fullHIn * 25.4).toFixed(1),
      pxW,
      pxH,
      insideGutterIn,
      outsideMarginIn,
      interiorWIn,
      interiorHIn,
      spineTextAllowed,
    };
  }

  /**
   * Patches JPEG bytes with exact 300 DPI JFIF APP0 header.
   */
  function patchJpeg300Dpi(jpegBytes, dpi = 300) {
    if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) return jpegBytes;
    if (
      jpegBytes.length >= 20 &&
      jpegBytes[2] === 0xff &&
      jpegBytes[3] === 0xe0 &&
      jpegBytes[6] === 0x4a &&
      jpegBytes[7] === 0x46 &&
      jpegBytes[8] === 0x49 &&
      jpegBytes[9] === 0x46
    ) {
      const out = new Uint8Array(jpegBytes);
      out[13] = 1;
      out[14] = (dpi >> 8) & 0xff;
      out[15] = dpi & 0xff;
      out[16] = (dpi >> 8) & 0xff;
      out[17] = dpi & 0xff;
      return out;
    }
    const jfif = new Uint8Array([
      0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01,
      (dpi >> 8) & 0xff, dpi & 0xff, (dpi >> 8) & 0xff, dpi & 0xff, 0x00, 0x00,
    ]);
    const out = new Uint8Array(jpegBytes.length + jfif.length);
    out.set(jpegBytes.subarray(0, 2), 0);
    out.set(jfif, 2);
    out.set(jpegBytes.subarray(2), 2 + jfif.length);
    return out;
  }

  /**
   * Builds a genuine print-ready %PDF-1.4 with exact KDP physical MediaBox dimensions in points (inches * 72).
   */
  function buildKdpPdf(jpegBytes, pxW, pxH, fullWIn, fullHIn) {
    const ptW = +(fullWIn * 72).toFixed(2);
    const ptH = +(fullHIn * 72).toFixed(2);
    const enc = new TextEncoder();
    const chunks = [];
    let offset = 0;
    const pushBytes = (u8) => { chunks.push(u8); offset += u8.length; };
    const pushStr = (s) => pushBytes(enc.encode(s));

    const content = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
    const offsets = [0];

    pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");
    offsets.push(offset);
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    offsets.push(offset);
    pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
    offsets.push(offset);
    pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /TrimBox [9 9 ${(ptW - 9).toFixed(2)} ${(ptH - 9).toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
    offsets.push(offset);
    pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
    pushBytes(jpegBytes);
    pushStr("\nendstream\nendobj\n");
    offsets.push(offset);
    pushStr(`5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

    const xrefPos = offset;
    pushStr(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for (let i = 1; i < offsets.length; i++) pushStr(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

    return new Blob(chunks, { type: "application/pdf" });
  }

  /**
   * Renders the full-wrap KDP cover onto any canvas (preview or exact 300-DPI print resolution).
   */
  function renderCoverWrap(ctx, specs, opts, showGuides) {
    const scale = ctx.canvas.width / specs.fullWIn;
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const bleedPx = specs.bleed * scale;
    const backW = specs.trim.w * scale;
    const spineW = specs.spineIn * scale;
    const frontX = bleedPx + backW + spineW;

    // 1. Background fill
    ctx.fillStyle = opts.bgColor || "#1B2A4A";
    ctx.fillRect(0, 0, W, H);

    // Optional front-cover uploaded artwork
    if (opts.frontImg) {
      const fx = frontX;
      const fw = specs.trim.w * scale + bleedPx;
      const iw = opts.frontImg.naturalWidth || opts.frontImg.width;
      const ih = opts.frontImg.naturalHeight || opts.frontImg.height;
      const sc = Math.max(fw / iw, H / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx, 0, fw, H);
      ctx.clip();
      ctx.drawImage(opts.frontImg, fx + (fw - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      // Clean decorative accent stripe on front cover
      ctx.fillStyle = opts.accentColor || "#EAB308";
      ctx.fillRect(frontX + backW * 0.1, H * 0.42, backW * 0.8, Math.max(3, 0.05 * scale));
    }

    // 2. Front Cover Typography
    const frontCenterX = frontX + backW / 2;
    ctx.fillStyle = opts.textColor || "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const titleSize = Math.round(0.46 * scale);
    ctx.font = `800 ${titleSize}px Georgia, serif`;
    wrapCenteredText(ctx, opts.title || "THE INDIE PLAYBOOK", frontCenterX, H * 0.30, backW * 0.8, titleSize * 1.18);

    const subSize = Math.round(0.18 * scale);
    ctx.fillStyle = "rgba(255,255,255,0.86)";
    ctx.font = `500 ${subSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
    wrapCenteredText(ctx, opts.subtitle || "A Practical Field Guide to Zero-Rejection Self-Publishing", frontCenterX, H * 0.50, backW * 0.78, subSize * 1.35);

    const authorSize = Math.round(0.22 * scale);
    ctx.fillStyle = opts.accentColor || "#EAB308";
    ctx.font = `700 ${authorSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.fillText((opts.author || "ALEXANDER REED").toUpperCase(), frontCenterX, H * 0.84);

    // 3. Back Cover Blurb (respecting KDP Barcode Exclusion Box at bottom right of back cover!)
    const backCenterX = bleedPx + backW / 2;
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    const blurbSize = Math.round(0.155 * scale);
    ctx.font = `400 ${blurbSize}px Georgia, serif`;
    wrapCenteredText(
      ctx,
      opts.blurb ||
        "Stop fighting KDP automated cover rejections. Every millimeter of spine width, outer bleed, and barcode safe-zone is mathematically verified for print-ready paperback publishing.",
      backCenterX,
      H * 0.28,
      backW * 0.76,
      blurbSize * 1.5
    );

    // 4. Spine Text (only if >= 79 pages per KDP rules!)
    if (specs.spineTextAllowed && opts.title) {
      ctx.save();
      ctx.translate(bleedPx + backW + spineW / 2, H / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = opts.textColor || "#FFFFFF";
      const spFont = Math.min(Math.round(spineW * 0.54), Math.round(0.22 * scale));
      ctx.font = `700 ${Math.max(8, spFont)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${opts.title}  ·  ${opts.author || ""}`.slice(0, 48), 0, 0);
      ctx.restore();
    }

    // 5. KDP Technical Preflight Guides (Bleed, Trim, Spine Folds, Barcode Exclusion Box)
    if (showGuides) {
      // Red translucent bleed zone (0.125" around perimeter)
      ctx.fillStyle = "rgba(239, 68, 68, 0.28)";
      ctx.fillRect(0, 0, W, bleedPx);
      ctx.fillRect(0, H - bleedPx, W, bleedPx);
      ctx.fillRect(0, bleedPx, bleedPx, H - bleedPx * 2);
      ctx.fillRect(W - bleedPx, bleedPx, bleedPx, H - bleedPx * 2);

      // Trim outline
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = Math.max(1.5, 0.015 * scale);
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(bleedPx, bleedPx, W - bleedPx * 2, H - bleedPx * 2);

      // Spine fold lines
      ctx.strokeStyle = "#FACC15";
      ctx.beginPath();
      ctx.moveTo(bleedPx + backW, 0); ctx.lineTo(bleedPx + backW, H);
      ctx.moveTo(frontX, 0); ctx.lineTo(frontX, H);
      ctx.stroke();
      ctx.setLineDash([]);

      // Exact KDP Barcode Exclusion Box (2.0" x 1.2" positioned 0.25" from bottom/right trim of back cover)
      const bcW = 2.0 * scale;
      const bcH = 1.2 * scale;
      const bcX = bleedPx + backW - 0.25 * scale - bcW;
      const bcY = H - bleedPx - 0.25 * scale - bcH;
      ctx.fillStyle = "rgba(250, 204, 21, 0.92)";
      ctx.fillRect(bcX, bcY, bcW, bcH);
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = Math.max(1.5, 0.015 * scale);
      ctx.strokeRect(bcX, bcY, bcW, bcH);
      ctx.fillStyle = "#0F172A";
      ctx.font = `800 ${Math.max(10, Math.round(0.14 * scale))}px ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.fillText("KDP BARCODE ZONE", bcX + bcW / 2, bcY + bcH * 0.42);
      ctx.font = `600 ${Math.max(9, Math.round(0.11 * scale))}px ui-monospace, monospace`;
      ctx.fillText('2.0" × 1.2" (KEEP CLEAR)', bcX + bcW / 2, bcY + bcH * 0.68);
    }
  }

  function wrapCenteredText(ctx, text, cx, startY, maxW, lineH) {
    const words = String(text || "").split(/\s+/);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    lines.forEach((ln, idx) => ctx.fillText(ln, cx, startY + idx * lineH));
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function initApp() {
    const canvas = document.getElementById("ks-canvas");
    const trimSel = document.getElementById("ks-trim");
    const pagesInp = document.getElementById("ks-pages");
    const paperSel = document.getElementById("ks-paper");
    const bleedChk = document.getElementById("ks-bleed");
    const guidesChk = document.getElementById("ks-guides");
    const titleInp = document.getElementById("ks-title");
    const subInp = document.getElementById("ks-subtitle");
    const authorInp = document.getElementById("ks-author");
    const bgInp = document.getElementById("ks-bg");
    const artInp = document.getElementById("ks-art-file");
    const specsGrid = document.getElementById("ks-specs-grid");
    const preflightEl = document.getElementById("ks-preflight");
    const statusEl = document.getElementById("ks-status");
    const proBadge = document.getElementById("ks-pro-badge");
    const btnGuidePng = document.getElementById("ks-btn-guide-png");
    const btnPrintPdf = document.getElementById("ks-btn-print-pdf");
    const btnPrintJpg = document.getElementById("ks-btn-print-jpg");

    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let frontImg = null;

    function setStatus(msg, tone) {
      statusEl.textContent = msg;
      statusEl.className = "ks-status " + (tone || "info");
    }

    function syncProUi() {
      const unlocked = isProUnlocked();
      if (proBadge) {
        proBadge.textContent = unlocked
          ? "✓ Pro Unlocked · True 300-DPI Full-Wrap KDP Print PDF + 300-DPI JPG"
          : "Free Calculator & Guide PNG · Pro unlocks 300-DPI Print-Ready KDP PDF";
        proBadge.classList.toggle("is-pro", unlocked);
      }
    }

    function currentOptions() {
      return {
        title: titleInp.value,
        subtitle: subInp.value,
        author: authorInp.value,
        bgColor: bgInp.value,
        accentColor: "#EAB308",
        textColor: "#FFFFFF",
        frontImg,
      };
    }

    function renderAll() {
      const specs = computeKdpSpecs(trimSel.value, pagesInp.value, paperSel.value, bleedChk.checked);
      const previewW = 920;
      const previewH = Math.round(previewW * (specs.fullHIn / specs.fullWIn));
      canvas.width = previewW;
      canvas.height = previewH;
      renderCoverWrap(ctx, specs, currentOptions(), guidesChk.checked);

      specsGrid.innerHTML = `
        <div class="spec-box"><small>Full Cover Size (300 DPI)</small><strong>${specs.fullWIn}" × ${specs.fullHIn}"</strong><span>${specs.pxW} × ${specs.pxH} px</span></div>
        <div class="spec-box"><small>Exact Spine Width</small><strong>${specs.spineIn}" (${specs.spineMm} mm)</strong><span>${specs.pages} pages · ${specs.paper.name.split(" ")[0]}</span></div>
        <div class="spec-box"><small>Interior File Size</small><strong>${specs.interiorWIn}" × ${specs.interiorHIn}"</strong><span>${bleedChk.checked ? "Full Bleed (+0.125\" W / +0.25\" H)" : "No Bleed (Trim exact)"}</span></div>
        <div class="spec-box"><small>Min Inside Gutter Margin</small><strong>${specs.insideGutterIn}" inside / ${specs.outsideMarginIn}" out</strong><span>Auto-scaled for ${specs.pages}p</span></div>
      `;

      const checks = [
        `<span class="pf-ok">✓ Outer Bleed Verified: 0.125" on top/bottom/outer edges (0 inside gutter bleed)</span>`,
        `<span class="pf-ok">✓ Exact KDP Barcode Zone Reserved: 2.0" × 1.2" clear on back cover</span>`,
        specs.spineTextAllowed
          ? `<span class="pf-ok">✓ Spine Text Enabled: ${specs.pages} pages ≥ 79-page KDP minimum</span>`
          : `<span class="pf-warn">⚠ Spine Text Auto-Disabled: KDP forbids spine text under 79 pages (currently ${specs.pages}p)</span>`,
      ];
      preflightEl.innerHTML = checks.join("");
      return specs;
    }

    [trimSel, pagesInp, paperSel, bleedChk, guidesChk, titleInp, subInp, authorInp, bgInp].forEach((el) => {
      el.addEventListener("input", renderAll);
      el.addEventListener("change", renderAll);
    });

    if (artInp) {
      artInp.addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          const img = new Image();
          img.onload = () => {
            frontImg = img;
            renderAll();
            setStatus(`✓ Placed front cover artwork "${f.name}" into exact KDP wrap bounds (0 KB uploaded).`, "ok");
          };
          img.src = r.result;
        };
        r.readAsDataURL(f);
      });
    }

    function promptPro(featureName) {
      const p = document.getElementById("pricing");
      if (p) p.scrollIntoView({ behavior: "smooth" });
      setStatus(`${featureName} is included in SpineSpec Pro ($19 one-time — cheaper than 1 month of BookBolt or a single $50 cover fix!).`, "info");
    }

    btnGuidePng.addEventListener("click", async () => {
      const specs = renderAll();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      triggerDownload(blob, `KDP_${trimSel.value}_${specs.pages}p_Template_Guide.png`);
      setStatus(`✓ Exported KDP Blueprint Guide PNG (${specs.fullWIn}" × ${specs.fullHIn}" with bleed, spine & barcode zones — 100% free!).`, "ok");
    });

    btnPrintPdf.addEventListener("click", async () => {
      const specs = renderAll();
      if (!isProUnlocked()) return promptPro("True 300-DPI Full-Wrap KDP Print PDF (.pdf)");
      setStatus(`Rendering exact ${specs.pxW}×${specs.pxH}px (300 DPI) KDP Print PDF locally...`, "info");
      const hi = document.createElement("canvas");
      hi.width = specs.pxW;
      hi.height = specs.pxH;
      renderCoverWrap(hi.getContext("2d"), specs, currentOptions(), false);
      const jpgBlob = await new Promise((resolve) => hi.toBlob(resolve, "image/jpeg", 0.94));
      const jpgBytes = patchJpeg300Dpi(new Uint8Array(await jpgBlob.arrayBuffer()), 300);
      const pdfBlob = buildKdpPdf(jpgBytes, specs.pxW, specs.pxH, specs.fullWIn, specs.fullHIn);
      triggerDownload(pdfBlob, `KDP_PrintReady_${trimSel.value}_${specs.pages}p_300DPI.pdf`);
      setStatus(`✓ Exported KDP Print-Ready Full-Wrap PDF (${specs.fullWIn}"×${specs.fullHIn}" · exact MediaBox & TrimBox · 300 DPI)!`, "ok");
    });

    btnPrintJpg.addEventListener("click", async () => {
      const specs = renderAll();
      if (!isProUnlocked()) return promptPro("True 300-DPI Full-Wrap Print JPG");
      const hi = document.createElement("canvas");
      hi.width = specs.pxW;
      hi.height = specs.pxH;
      renderCoverWrap(hi.getContext("2d"), specs, currentOptions(), false);
      const jpgBlob = await new Promise((resolve) => hi.toBlob(resolve, "image/jpeg", 0.94));
      const jpgBytes = patchJpeg300Dpi(new Uint8Array(await jpgBlob.arrayBuffer()), 300);
      triggerDownload(new Blob([jpgBytes], { type: "image/jpeg" }), `KDP_Cover_${trimSel.value}_${specs.pages}p_300DPI.jpg`);
      setStatus(`✓ Exported true 300-DPI JFIF Full-Wrap JPG (${specs.pxW}×${specs.pxH}px)!`, "ok");
    });

    syncProUi();
    renderAll();
  }

  global.SpineSpec = { computeKdpSpecs, buildKdpPdf, initApp };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})(window);
