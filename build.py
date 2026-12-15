#!/usr/bin/env python3
"""
Builds SpineSpec (kdp.meloza.app) static site + standalone offline Pro ZIP deliverable.
"""
import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / "docs"
ASSETS = ROOT / "assets"
DELIV_DIR = Path("/Users/zhanghucheng/Documents/盈利/deliverables/dist-first")
CONFIG_PATH = ROOT / "config.json"

DEFAULT_CFG = {
    "domain": "kdp.meloza.app",
    "creem_url": "https://www.creem.io/product/REPLACE_ME",
    "price_usd": 19,
    "has_demo_video": False,
}


def load_config():
    if CONFIG_PATH.exists():
        cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        return {**DEFAULT_CFG, **cfg}
    CONFIG_PATH.write_text(json.dumps(DEFAULT_CFG, indent=2), encoding="utf-8")
    return DEFAULT_CFG


def header_html(is_offline=False):
    nav = (
        '<span class="brand-tag">OFFLINE PRO EDITION · UNLOCKED</span>'
        if is_offline
        else '<nav class="nav-links">'
        '<a href="#tool">Cover Blueprint</a>'
        '<a href="#why">Why $19 Once?</a>'
        '<a href="#pricing" class="cta-sm">Get Lifetime Pro ($19)</a>'
        "</nav>"
    )
    return f"""
    <header class="site-hdr">
      <a class="brand" href="./index.html">Spine<span>Spec</span> <span class="brand-tag">KDP 300-DPI Preflight</span></a>
      {nav}
    </header>"""


def footer_html(is_offline=False):
    if is_offline:
        return """
        <footer class="site-ftr">
          <div>SpineSpec Pro Offline Edition · Exact Amazon KDP spine, bleed &amp; 300-DPI print PDF builder.</div>
          <div>Support: support@meloza.app</div>
        </footer>"""
    return """
    <footer class="site-ftr">
      <div>© 2026 SpineSpec by Meloza · Built for self-published KDP authors tired of bleed rejections &amp; $20/mo BookBolt subscriptions.</div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;">
        <a href="./terms.html">Terms</a>
        <a href="./privacy.html">Privacy</a>
        <a href="./refund.html">Refunds</a>
        <a href="mailto:support@meloza.app">support@meloza.app</a>
      </div>
    </footer>"""


def build_index_html(cfg, is_offline=False):
    creem_url = cfg["creem_url"]
    price = cfg["price_usd"]
    video_block = ""
    if not is_offline and cfg.get("has_demo_video"):
        video_block = """
        <div class="video-showcase">
          <video autoplay muted loop playsinline controls poster="./assets/demo-poster.jpg">
            <source src="./assets/spinespec-demo-16x9.mp4" type="video/mp4" />
          </video>
        </div>"""

    hero_html = (
        """
        <section class="hero" style="padding:24px 0 16px;">
          <div class="eyebrow">✓ Lifetime Offline Pro Edition Activated · 300 DPI Print PDF</div>
          <h1 style="font-size:2rem;">Amazon KDP Full-Wrap Cover Builder, Spine Preflight &amp; Print PDF</h1>
        </section>"""
        if is_offline
        else f"""
        <section class="hero">
          <div class="eyebrow">Built from r/KDP &amp; r/selfpublish bleed/spine rejection complaints · Zero subscription</div>
          <h1>Stop Getting Rejected by Amazon KDP Over Spine Width, Bleed &amp; Barcode Margins.</h1>
          <p class="lead">
            Pick your trim size, exact page count, and paper stock → get an instant <strong>to-the-millimeter KDP full-wrap blueprint</strong>,
            automatic <strong>79-page spine &amp; gutter preflight</strong>, and export a <strong>true 300-DPI print-ready KDP PDF</strong>
            100% locally in your browser.
          </p>
          <div class="trust-strip">
            <span>✓ Official KDP paper multipliers (White 0.002252" · Cream 0.0025" · Color)</span>
            <span>✓ Exact 0.125" bleed + 2.0"×1.2" Barcode Safe Zone</span>
            <span>✓ Auto-calculates interior gutter margins by page count</span>
            <span>✓ ${price} once — ditch $20/mo BookBolt &amp; $50 cover fixes</span>
          </div>
          {video_block}
        </section>"""
    )

    marketing_sections = (
        ""
        if is_offline
        else f"""
        <section class="section" id="why">
          <h2>Why KDP Authors Pay $50 Per Cover Fix — Or Waste $240/Year on Subscriptions</h2>
          <p class="sub">One wrong 0.03-inch spine calculation or misplaced text near the 0.125" bleed line triggers days of KDP review rejection loops.</p>
          <div class="compare-grid">
            <div class="card">
              <h3>😫 Guessing in Canva / Photoshop</h3>
              <ul>
                <li>Easy to miscalculate spine width when page count changes by 6 pages</li>
                <li>Forgetting KDP forbids spine text under 79 pages or inside gutter bleed</li>
                <li>Canva exports at 96/72 DPI or wrong TrimBox, triggering blurry-print flags</li>
              </ul>
            </div>
            <div class="card">
              <h3>💸 BookBolt ($19.99/mo) &amp; Fiverr Fixes ($30–$80/book)</h3>
              <ul>
                <li>Paying $240/year forever just to wrap paperback covers cleanly</li>
                <li>Waiting 48 hours and paying $50 every time you edit your manuscript length</li>
                <li>Uploading unpublished manuscripts &amp; cover art to cloud servers</li>
              </ul>
            </div>
            <div class="card" style="border-color:#b45309;background:#fffbf5;">
              <h3>📐 SpineSpec Local Studio (${price} Once)</h3>
              <ul>
                <li><strong>Instant live wrap blueprint</strong> for 6×9, 5.5×8.5, 5×8, 8.5×11, 8.5×8.5 &amp; 7×10</li>
                <li><strong>Exact KDP TrimBox + MediaBox PDF</strong> rendered at true 300 DPI locally</li>
                <li><strong>Auto Barcode &amp; Spine Guard</strong> prevents the #1 KDP rejection reasons</li>
                <li><strong>Keep the offline HTML5 studio forever</strong> — unlimited books for ${price} once</li>
              </ul>
            </div>
          </div>
        </section>

        <section class="section" id="pricing">
          <div class="pricing-box">
            <div class="pricing-top">
              <div>
                <div style="color:#fbbf24;font-weight:800;font-size:0.82rem;text-transform:uppercase;letter-spacing:0.06em;">Founding Author Lifetime Pass</div>
                <h2 style="text-align:left;margin:4px 0 0;color:#fff;">SpineSpec Pro + Offline KDP Studio</h2>
              </div>
              <div class="price-tag">${price} <small>USD once · unlimited books</small></div>
            </div>
            <ul>
              <li>✓ True 300-DPI Full-Wrap Print-Ready KDP PDF (.pdf)</li>
              <li>✓ Exact PDF MediaBox + TrimBox (zero KDP dimension errors)</li>
              <li>✓ True 300-DPI JFIF Full-Wrap JPG export</li>
              <li>✓ Upload custom front cover art + auto-centered spine text</li>
              <li>✓ Exact interior bleed &amp; inside gutter margin preflight</li>
              <li>✓ Instant download: Standalone Offline HTML5 Studio (.zip)</li>
            </ul>
            <a class="btn btn-primary" href="{creem_url}" target="_blank" rel="noopener">
              Get SpineSpec Pro Lifetime (${price} One-Time) →
            </a>
            <div class="guarantee">Instant automated download after Creem checkout · 14-day no-questions-asked refund guarantee · support@meloza.app</div>
          </div>
        </section>"""
    )

    css_tag = (
        f"<style>{(ASSETS / 'style.css').read_text(encoding='utf-8')}</style>"
        if is_offline
        else '<link rel="stylesheet" href="./assets/style.css" />'
    )
    js_tag = (
        f"<script>window.__SPINESPEC_PRO_OFFLINE__ = true;</script>\n<script>{(ASSETS / 'spinespec.js').read_text(encoding='utf-8')}</script>"
        if is_offline
        else '<script src="./assets/spinespec.js"></script>'
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SpineSpec — Amazon KDP Full-Wrap Cover Calculator, Bleed Preflight &amp; 300-DPI PDF ($19 Once)</title>
  <meta name="description" content="Calculate exact Amazon KDP spine width, interior gutter margins, and barcode safe zones — and export true 300-DPI print-ready full-wrap paperback PDFs 100% locally in your browser." />
  <link rel="canonical" href="https://{cfg['domain']}/" />
  <meta property="og:title" content="SpineSpec — Amazon KDP Full-Wrap Cover &amp; 300-DPI Print PDF Builder ($19 Once)" />
  <meta property="og:description" content="Stop KDP bleed, spine, and barcode rejections. Export true 300-DPI full-wrap print PDFs locally for $19 once." />
  <meta property="og:type" content="website" />
  {css_tag}
</head>
<body>
  <div class="wrap">
    {header_html(is_offline)}
    {hero_html}

    <section class="tool-shell" id="tool">
      <div class="tool-topbar">
        <span class="pro-badge" id="ks-pro-badge">Loading...</span>
        <span class="privacy-pill">🔒 0 KB Uploaded · Official KDP Paper Formulas</span>
      </div>

      <div class="controls-grid">
        <div class="ctrl">
          <label for="ks-trim">Trim Size</label>
          <select id="ks-trim">
            <option value="6x9">6" × 9" (Trade / Non-Fiction)</option>
            <option value="5.5x8.5">5.5" × 8.5" (Digest / Fiction)</option>
            <option value="5x8">5" × 8" (Pocket Fiction)</option>
            <option value="8.5x11">8.5" × 11" (Workbook / Journal)</option>
            <option value="8.5x8.5">8.5" × 8.5" (Children's Book)</option>
            <option value="7x10">7" × 10" (Textbook / Guide)</option>
          </select>
        </div>
        <div class="ctrl">
          <label for="ks-pages">Interior Page Count (24–828)</label>
          <input id="ks-pages" type="number" min="24" max="828" value="210" />
        </div>
        <div class="ctrl">
          <label for="ks-paper">KDP Paper Stock</label>
          <select id="ks-paper">
            <option value="white_bw">White B&amp;W (0.002252"/pg)</option>
            <option value="cream_bw">Cream B&amp;W (0.0025"/pg)</option>
            <option value="std_color">Standard Color (0.002252"/pg)</option>
            <option value="prem_color">Premium Color (0.002347"/pg)</option>
          </select>
        </div>
        <div class="ctrl">
          <label for="ks-bg">Wrap Background Color</label>
          <input id="ks-bg" type="color" value="#1B2A4A" />
        </div>
        <div class="ctrl">
          <label for="ks-title">Book Title (Front &amp; Spine)</label>
          <input id="ks-title" type="text" value="THE INDIE PLAYBOOK" />
        </div>
        <div class="ctrl">
          <label for="ks-subtitle">Subtitle</label>
          <input id="ks-subtitle" type="text" value="Zero-Rejection Self-Publishing &amp; Print Formatting" />
        </div>
        <div class="ctrl">
          <label for="ks-author">Author Name</label>
          <input id="ks-author" type="text" value="ALEXANDER REED" />
        </div>
        <div class="ctrl">
          <label>Optional Front Cover Art</label>
          <input id="ks-art-file" type="file" accept="image/png,image/jpeg,image/webp" hidden />
          <button type="button" class="btn btn-ghost" style="width:100%;padding:8px 10px;" onclick="document.getElementById('ks-art-file').click();">🖼️ Place Front Art</button>
        </div>
      </div>

      <div class="chk-row">
        <label><input type="checkbox" id="ks-bleed" checked /> Interior uses Full Bleed (+0.125" outer width, +0.25" height)</label>
        <label><input type="checkbox" id="ks-guides" checked /> Show Red Bleed, Blue Trim, Yellow Spine &amp; Barcode Guides</label>
      </div>

      <div class="specs-grid" id="ks-specs-grid"></div>
      <div class="preflight-bar" id="ks-preflight"></div>
      <div class="ks-status" id="ks-status">Live KDP wrap preview active — adjust page count or paper stock to see exact spine &amp; gutter updates instantly.</div>

      <div class="stage-wrap">
        <div class="stage-legend">
          <span>RED = 0.125" BLEED · BLUE = TRIM · YELLOW = SPINE FOLD &amp; BARCODE ZONE</span>
          <span>BACK COVER  |  SPINE  |  FRONT COVER</span>
        </div>
        <canvas id="ks-canvas" width="920" height="670"></canvas>
      </div>

      <div class="export-bar">
        <button type="button" class="btn btn-dark" id="ks-btn-guide-png">⬇ Export KDP Guide Overlay PNG (Free)</button>
        <button type="button" class="btn btn-primary" id="ks-btn-print-pdf">📘 Export 300-DPI Print-Ready KDP PDF · Pro</button>
        <button type="button" class="btn btn-ghost" id="ks-btn-print-jpg">🖼️ Export 300-DPI Full-Wrap JPG · Pro</button>
      </div>
    </section>

    {marketing_sections}
    {footer_html(is_offline)}
  </div>
  {js_tag}
</body>
</html>"""


def build_claim_html(cfg):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Download SpineSpec Pro — Instant Access</title>
  <meta name="robots" content="noindex, nofollow" />
  <link rel="stylesheet" href="./assets/style.css" />
</head>
<body>
  <div class="wrap">
    {header_html(False)}
    <div class="prose">
      <h1>Your SpineSpec Pro License &amp; Offline Studio Are Ready!</h1>
      <p>Thank you! Pro mode is now unlocked in this browser AND your standalone offline SpineSpec Pro ZIP is decrypting locally right now.</p>
      <div id="claim-status" class="ks-status ok">Decrypting your offline Pro package...</div>
      <div id="claim-actions" style="display:none;margin-top:16px;gap:10px;flex-wrap:wrap;">
        <button id="btn-redownload" class="btn btn-primary">Download SpineSpec Pro ZIP Again</button>
        <a class="btn btn-dark" href="./index.html">Open Unlocked KDP Studio →</a>
      </div>
      <p style="margin-top:20px;font-size:0.88rem;color:#52525b;">Need help? Email <a href="mailto:support@meloza.app">support@meloza.app</a> with your Creem order ID.</p>
    </div>
    {footer_html(False)}
  </div>
  <script>
  (async () => {{
    const statusEl = document.getElementById("claim-status");
    const actionsEl = document.getElementById("claim-actions");
    const btnEl = document.getElementById("btn-redownload");
    try {{
      const params = new URLSearchParams(window.location.search);
      const f = params.get("f");
      const k = params.get("k");
      const outName = params.get("n") || "SpineSpec-Pro-Offline-v1.0.zip";
      if (!f || !k) {{
        statusEl.className = "ks-status";
        statusEl.textContent = "Missing download token. Please open the redirect URL from your completed Creem checkout.";
        return;
      }}
      window.history.replaceState(null, "", window.location.pathname);
      try {{ localStorage.setItem("spinespec_pro_unlocked", "pro"); }} catch (_) {{}}

      const pad = "=".repeat((4 - (k.length % 4)) % 4);
      const b64 = (k + pad).replace(/-/g, "+").replace(/_/g, "/");
      const rawKey = Uint8Array.from(atob(b64), c => c.charCodeAt(0));

      const resp = await fetch("./downloads/" + encodeURIComponent(f));
      if (!resp.ok) throw new Error("Encrypted package fetch failed (" + resp.status + ")");
      const buf = new Uint8Array(await resp.arrayBuffer());
      const iv = buf.slice(0, 12);
      const data = buf.slice(12);
      const cryptoKey = await crypto.subtle.importKey("raw", rawKey, {{ name: "AES-GCM" }}, false, ["decrypt"]);
      const decrypted = await crypto.subtle.decrypt({{ name: "AES-GCM", iv }}, cryptoKey, data);
      const blobUrl = URL.createObjectURL(new Blob([decrypted], {{ type: "application/zip" }}));

      const trigger = () => {{
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = outName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }};
      trigger();
      statusEl.textContent = "✓ Pro unlocked & download started: " + outName;
      actionsEl.style.display = "flex";
      btnEl.onclick = trigger;
    }} catch (err) {{
      statusEl.textContent = "Decryption error: " + (err && err.message ? err.message : String(err));
    }}
  }})();
  </script>
</body>
</html>"""


def build_legal_page(cfg, title, body_html):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>{title} — SpineSpec</title><link rel="stylesheet" href="./assets/style.css" /></head>
<body><div class="wrap">{header_html(False)}<div class="prose"><h1>{title}</h1>{body_html}</div>{footer_html(False)}</div></body></html>"""


def main():
    cfg = load_config()
    DOCS.mkdir(parents=True, exist_ok=True)
    (DOCS / "assets").mkdir(parents=True, exist_ok=True)
    (DOCS / "downloads").mkdir(parents=True, exist_ok=True)
    DELIV_DIR.mkdir(parents=True, exist_ok=True)

    shutil.copy2(ASSETS / "style.css", DOCS / "assets" / "style.css")
    shutil.copy2(ASSETS / "spinespec.js", DOCS / "assets" / "spinespec.js")

    (DOCS / "index.html").write_text(build_index_html(cfg, is_offline=False), encoding="utf-8")
    (DOCS / "claim.html").write_text(build_claim_html(cfg), encoding="utf-8")
    (DOCS / "terms.html").write_text(
        build_legal_page(cfg, "Terms of Service", "<p>SpineSpec Pro is sold as a one-time lifetime license for unlimited self-published books. Always verify your final proof in Amazon KDP Print Previewer before publishing. No subscriptions.</p>"),
        encoding="utf-8",
    )
    (DOCS / "privacy.html").write_text(
        build_legal_page(cfg, "Privacy Policy", "<p>SpineSpec renders all covers and PDFs 100% locally inside your browser. Zero artwork or titles are ever uploaded to external servers. Checkout is processed securely by Creem.io.</p>"),
        encoding="utf-8",
    )
    (DOCS / "refund.html").write_text(
        build_legal_page(cfg, "14-Day Refund Policy", "<p>If SpineSpec does not cleanly calculate and export your KDP paperback full-wrap PDF, email <a href='mailto:support@meloza.app'>support@meloza.app</a> within 14 days for a full 100% refund.</p>"),
        encoding="utf-8",
    )
    (DOCS / "CNAME").write_text(cfg["domain"] + "\n", encoding="utf-8")
    (DOCS / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: https://{cfg['domain']}/sitemap.xml\n", encoding="utf-8")
    (DOCS / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"  <url><loc>https://{cfg['domain']}/</loc></url>\n</urlset>\n",
        encoding="utf-8",
    )

    offline_html = build_index_html(cfg, is_offline=True)
    readme = (
        "SpineSpec Pro — Offline Amazon KDP Full-Wrap Cover & 300-DPI PDF Studio (v1.0)\n"
        "==============================================================================\n\n"
        "1. Double-click `SpineSpec-Pro-Offline.html` to launch in Chrome, Edge, Safari, or Firefox.\n"
        "2. Works 100% offline forever. Select your trim size, exact page count, and KDP paper stock.\n"
        "3. Upload front cover art (optional), customize title/author, verify green KDP Preflight checks, and export True 300-DPI Full-Wrap Print PDF (.pdf) with exact MediaBox + TrimBox.\n\n"
        "Support: support@meloza.app\n"
    )
    zip_path = DELIV_DIR / "SpineSpec-Pro-Offline-v1.0.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("SpineSpec-Pro-Offline.html", offline_html)
        zf.writestr("README-START-HERE.txt", readme)

    print(f"Built SpineSpec site at {DOCS} and offline deliverable at {zip_path} ({zip_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
