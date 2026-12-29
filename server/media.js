import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';

let _puppeteer = null;
async function getPuppeteer() {
  if (_puppeteer) return _puppeteer;
  try {
    _puppeteer = await import('puppeteer-core');
    _puppeteer = _puppeteer.default || _puppeteer;
    return _puppeteer;
  } catch {}
  try {
    _puppeteer = await import('puppeteer');
    _puppeteer = _puppeteer.default || _puppeteer;
    return _puppeteer;
  } catch {}
  throw new Error('puppeteer-core is not installed. Run npm install in server/.');
}

const W = 1200;
const H = 675;
const PREVIEW_W = 600;
const PREVIEW_H = 315;

const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || '';
const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN || '';
const CF_IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
const CF_IMAGE_URL = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/run/${CF_IMAGE_MODEL}`;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function log(...args) { console.log('[news-card]', ...args); }

function hashString(s = '') {
  return crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 24);
}

function sanitizeImageUrl(raw = '') {
  const v = String(raw || '').trim().slice(0, 1000);
  if (!v) return '';
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/i.test(v)) return v;
  try { const u = new URL(v); if (/^https?:$/.test(u.protocol)) return u.toString(); } catch {}
  return '';
}

function dataUrlToBuffer(dataUrl = '') {
  const m = String(dataUrl).match(/^data:image\/(png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
  if (!m) return null;
  const buf = Buffer.from(m[2], 'base64');
  return buf.byteLength > 8_000_000 ? null : buf;
}

function getChromePath() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    process.env.CHROME_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
  ].filter(Boolean);
  for (const p of candidates) { try { if (fs.existsSync(p)) return p; } catch {} }
  return null;
}

function findTemplatePath() {
  const candidates = [
    path.join(process.cwd(), 'KIYAR_news_card.html'),
    path.join(process.cwd(), '..', 'KIYAR_news_card.html'),
    path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'KIYAR_news_card.html'),
    path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), 'KIYAR_news_card.html'),
    '/app/KIYAR_news_card.html',
  ];
  for (const p of candidates) { try { if (fs.existsSync(p)) return p; } catch {} }
  return null;
}

function formatDate(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Addis_Ababa' });
}

function shortCategory(category = '') {
  const c = String(category || 'Technology').trim();
  return c.split(/[\s,/]+/).slice(0, 2).join(' ').toUpperCase() || 'TECHNOLOGY';
}

function normalizeBadge(badge, category, isBreaking = false) {
  const b = String(badge || '').trim().toUpperCase();
  const allowed = new Set(['LATEST', 'BREAKING', 'EXCLUSIVE', 'ANALYSIS', 'TRENDING']);
  if (isBreaking) return 'BREAKING';
  if (allowed.has(b)) return b;
  // default LATEST for most; routine stories may omit badge if desired
  if (String(category || '').toLowerCase() === 'opinion') return 'ANALYSIS';
  return 'LATEST';
}

async function saveOptimizedImage(buffer, uploadDir) {
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.jpg`;
  const out = path.join(uploadDir, name);
  await sharp(buffer)
    .rotate()
    .resize(W, H, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(out);
  return `/uploads/${name}`;
}

function extractSourceImageUrl(html = '', sourceUrl = '') {
  const patterns = [
    /<meta[^>]+property=["']og:image(?::url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::url)?["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
    /<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i,
  ];
  let candidates = [];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) candidates.push(m[1]);
  }
  const imgs = [...String(html).matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
  candidates.push(...imgs.filter(u => !/(avatar|icon|logo|pixel|tracking|1x1|spacer|emoji|sprite|badge)/i.test(u)));
  const seen = new Set();
  for (const raw of candidates) {
    let value = String(raw || '').replace(/&amp;/g, '&').trim();
    if (!value || /^data:/i.test(value)) continue;
    try {
      const u = new URL(value, sourceUrl);
      if (!/^https?:$/.test(u.protocol)) continue;
      const host = u.hostname.toLowerCase();
      if (host === 'localhost' || host.endsWith('.local') || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) continue;
      const key = u.toString();
      if (seen.has(key)) continue;
      seen.add(key);
      return key;
    } catch {}
  }
  return '';
}

async function downloadImage(url) {
  const res = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept': 'image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8',
    },
  });
  if (!res.ok) throw new Error(`Image download failed (${res.status})`);
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct && !ct.startsWith('image/') && !ct.includes('octet-stream')) throw new Error(`Not an image (${ct})`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength < 8000 || buf.byteLength > 10_000_000) throw new Error(`Image size out of range (${buf.byteLength})`);
  const meta = await sharp(buf).metadata().catch(() => null);
  if (!meta || !meta.width || !meta.height) throw new Error('Unreadable image');
  if (meta.width < 400 || meta.height < 225) throw new Error(`Image too small (${meta.width}x${meta.height})`);
  return { buffer: buf, meta };
}
async function cleanSourceImage(buffer, meta) {
  // Remove common edge/corner watermarks by trimming margins, then normalize to 16:9.
  const w = meta?.width || 0;
  const h = meta?.height || 0;
  if (!w || !h) return { buffer: null, rejected: true, reason: 'unreadable' };

  // Reject tiny/blurry-looking sources (we can't measure blur reliably without extra deps; use size).
  if (w < 700 || h < 400) return { buffer: null, rejected: true, reason: `too small (${w}x${h})` };

  const left = Math.round(w * 0.03);
  const right = Math.round(w * 0.03);
  const top = Math.round(h * 0.02);
  const bottom = Math.round(h * 0.08); // common watermark/caption strip
  const cropW = w - left - right;
  const cropH = h - top - bottom;
  if (cropW < 640 || cropH < 360) return { buffer: null, rejected: true, reason: 'crop would be too small' };

  try {
    const cleaned = await sharp(buffer)
      .rotate()
      .extract({ left, top, width: cropW, height: cropH })
      .resize(W, H, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();
    return { buffer: cleaned, rejected: false, cleaned: true, reason: 'edge-cropped' };
  } catch (e) {
    return { buffer: null, rejected: true, reason: `clean failed: ${String(e?.message || e)}` };
  }
}

async function fetchSourcePhoto(sourceUrl, sourceHtml) {
  if (!sourceUrl) return { ok: false, reason: 'no source url' };
  try {
    const html = sourceHtml || await fetch(sourceUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KiyarTechNewsBot/1.0)', 'Accept': 'text/html' },
    }).then(r => r.ok ? r.text() : '').catch(() => '');
    const imageUrl = extractSourceImageUrl(html, sourceUrl);
    if (!imageUrl) return { ok: false, reason: 'no source image found' };
    const dl = await downloadImage(imageUrl);
    const cleaned = await cleanSourceImage(dl.buffer, dl.meta);
    if (cleaned.rejected || !cleaned.buffer) return { ok: false, reason: cleaned.reason || 'source image unusable' };
    return { ok: true, buffer: cleaned.buffer, imageUrl, cleaned: !!cleaned.cleaned, reason: cleaned.reason };
  } catch (e) {
    return { ok: false, reason: String(e?.message || e).slice(0, 200) };
  }
}

function buildImagePrompt({ title, concept }) {
  const scene = String(concept || title || '').replace(/\s+/g, ' ').trim().slice(0, 280);
  const safeTitle = String(title || '').replace(/\s+/g, ' ').trim().slice(0, 180);
  return [
    `Photorealistic editorial news photograph illustrating: ${safeTitle}.`,
    `Scene and concept: ${scene}.`,
    'Mood: credible, modern, informative. Setting: realistic environment matching the story.',
    'Photorealistic news photography, natural light, wide composition, sharp details, high quality.',
    'No text, no letters, no logos, no watermarks, no flags with writing, no faces of real public figures.',
    'Keep the lower 40 percent of the picture calm and uncluttered because a headline will be placed there.',
    'Horizontal 16:9 composition.',
  ].join(' ');
}

async function generateCloudflareImage({ title, concept }) {
  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN) {
    return { ok: false, reason: 'Cloudflare credentials missing (CLOUDFLARE_ACCOUNT_ID/CLOUDFLARE_API_TOKEN)' };
  }

  const prompt = buildImagePrompt({ title, concept });
  let lastErr = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(CF_IMAGE_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CLOUDFLARE_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt, steps: 4 }),
        signal: AbortSignal.timeout(60000),
      });

      const raw = await res.text();
      let data = null;
      try { data = JSON.parse(raw); } catch {}

      if (!res.ok) {
        const msg = data?.errors?.[0]?.message || data?.messages?.[0]?.message || raw.slice(0, 200) || `HTTP ${res.status}`;
        lastErr = new Error(`Cloudflare image failed (${res.status}): ${msg}`);
        // Retry on rate/limit/transient; stop on obvious auth errors.
        const retryable = res.status === 429 || res.status >= 500 || /limit|quota|timeout/i.test(msg);
        if (attempt < 2 && retryable) { await sleep(1500); continue; }
        // If non-retryable but first attempt and not auth, still follow "retry once"
        if (attempt < 2) { await sleep(1000); continue; }
        break;
      }

      const b64 = data?.result?.image;
      if (!b64 || typeof b64 !== 'string') {
        lastErr = new Error('Cloudflare response missing result.image');
        if (attempt < 2) { await sleep(1000); continue; }
        break;
      }

      const buffer = Buffer.from(b64, 'base64');
      const meta = await sharp(buffer).metadata().catch(() => null);
      if (!meta?.width || !meta?.height) {
        lastErr = new Error('Cloudflare returned unreadable image');
        if (attempt < 2) { await sleep(1000); continue; }
        break;
      }

      // Ensure 16:9 1200x675
      const normalized = await sharp(buffer)
        .resize(W, H, { fit: 'cover', position: 'attention' })
        .png()
        .toBuffer();
      return { ok: true, buffer: normalized, prompt, attempts: attempt };
    } catch (e) {
      lastErr = e;
      if (attempt < 2) { await sleep(1500); continue; }
    }
  }

  return { ok: false, reason: String(lastErr?.message || lastErr || 'Unknown Cloudflare error').slice(0, 400) };
}
function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildCardHtml({ templateHtml, imageDataUrl, category, title, date, badge }) {
  let html = String(templateHtml);
  html = html.replace(/IMAGE_URL/g, imageDataUrl);
  html = html.replace('CATEGORY_PLACEHOLDER', escapeHtml(shortCategory(category)));
  html = html.replace('TITLE_PLACEHOLDER', escapeHtml(String(title || '').trim().slice(0, 140)));
  html = html.replace('DATE_PLACEHOLDER', escapeHtml(formatDate(date)));

  const badgeLabel = badge ? String(badge).trim().toUpperCase() : '';
  if (!badgeLabel) {
    // Remove the badge div
    html = html.replace(/\s*<!-- AGENT: this badge is changeable[\s\S]*?-->\s*<div class="badge">[^<]*<\/div>/m, '\n');
  } else {
    html = html.replace(/<div class="badge">[^<]*<\/div>/, `<div class="badge">${escapeHtml(badgeLabel)}</div>`);
  }

  // Ensure image is loaded before screenshot (hidden img trigger)
  const preload = `<img id="__preload" src="${imageDataUrl}" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0" />`;
  html = html.replace('<div class="photo"></div>', `<div class="photo"></div>\n${preload}`);

  return html;
}

async function renderCardToPng(html, outPath) {
  const executablePath = getChromePath();
  if (!executablePath) {
    throw new Error('No Chrome/Edge/Chromium executable found for card rendering. Set PUPPETEER_EXECUTABLE_PATH or install Chrome.');
  }

  const puppeteer = await getPuppeteer();
  let browser = null;
  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load', timeout: 30000 });

    // Wait for fonts and the preload image
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const img = document.getElementById('__preload');
      if (img && !img.complete) {
        await new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; });
      }
      // also wait a tick for background paint
      await new Promise(r => setTimeout(r, 150));
    });

    await page.screenshot({ path: outPath, type: 'png', clip: { x: 0, y: 0, width: W, height: H } });
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

async function verifyRenderedCard(pngPath) {
  // Basic sanity check: file exists, big enough, correct dimensions.
  const stat = fs.statSync(pngPath);
  if (!stat.size || stat.size < 10000) return { ok: false, reason: 'rendered file too small' };
  const meta = await sharp(pngPath).metadata().catch(() => null);
  if (!meta) return { ok: false, reason: 'rendered file unreadable' };
  if (meta.width !== W || meta.height !== H) return { ok: false, reason: `wrong dimensions ${meta.width}x${meta.height}` };
  return { ok: true };
}

function cardKey({ articleId, title }) {
  if (articleId !== undefined && articleId !== null && String(articleId).trim() !== '') {
    return `id-${String(articleId).trim()}`;
  }
  return `t-${hashString(String(title || '').trim().toLowerCase())}`;
}

function getCardPaths(uploadDir, key) {
  const pngName = `news-card-${key}.png`;
  const previewName = `news-card-${key}-sm.jpg`;
  return {
    pngName,
    previewName,
    pngPath: path.join(uploadDir, pngName),
    previewPath: path.join(uploadDir, previewName),
    pngUrl: `/uploads/${pngName}`,
    previewUrl: `/uploads/${previewName}`,
  };
}
async function resolveArticleImage({
  articleId = null,
  title,
  category = 'Technology',
  excerpt = '',
  concept = '',
  sourceUrl = '',
  sourceHtml = '',
  wantImage = true,
  uploadDir,
  publishedAt = null,
  badge = '',
  isBreaking = false,
}) {
  const result = {
    cover_image: '',
    image_credit: '',
    image_source: '',
    image_note: '',
    card_path: '',
    preview_image: '',
  };

  if (!wantImage) {
    result.image_note = 'Image generation disabled';
    return result;
  }

  fs.mkdirSync(uploadDir, { recursive: true });
  const key = cardKey({ articleId, title });
  const paths = getCardPaths(uploadDir, key);

  // 1. REUSE RULE
  if (fs.existsSync(paths.pngPath)) {
    const ok = await verifyRenderedCard(paths.pngPath).catch(() => ({ ok: false }));
    if (ok.ok) {
      result.cover_image = paths.pngUrl;
      result.preview_image = fs.existsSync(paths.previewPath) ? paths.previewUrl : '';
      result.image_source = 'reused';
      result.image_credit = 'Kiyar Tech';
      result.image_note = `Reused existing card (${paths.pngName})`;
      log('reuse', key, title);
      return result;
    }
  }

  const templatePath = findTemplatePath();
  if (!templatePath) {
    result.image_note = 'KIYAR_news_card.html template not found';
    return result;
  }
  const templateHtml = fs.readFileSync(templatePath, 'utf8');

  // 2. CHOOSE PHOTO
  let photoBuffer = null;
  let imageSource = '';
  let imageCredit = '';
  let noteParts = [];

  // Case A: source image
  if (sourceUrl) {
    const src = await fetchSourcePhoto(sourceUrl, sourceHtml);
    if (src.ok && src.buffer) {
      photoBuffer = src.buffer;
      imageSource = 'source';
      imageCredit = 'Image via source (cleaned)';
      noteParts.push(`Case A: source image used (${src.reason})`);
      log('case-a', key, src.imageUrl);
    } else {
      noteParts.push(`Case A rejected: ${src.reason}`);
      log('case-a-reject', key, src.reason);
    }
  } else {
    noteParts.push('Case A skipped: no source URL');
  }

  // Case B: Cloudflare generation
  if (!photoBuffer) {
    const gen = await generateCloudflareImage({ title, concept: concept || excerpt || title });
    if (gen.ok && gen.buffer) {
      photoBuffer = gen.buffer;
      imageSource = 'generated-cloudflare';
      imageCredit = 'Kiyar Tech (AI generated)';
      noteParts.push(`Case B: Cloudflare flux-1-schnell generated (attempt ${gen.attempts})`);
      log('case-b', key, 'generated');
    } else {
      // Retry once is already inside generateCloudflareImage; if still fail, skip image and save draft with note.
      result.image_note = `Image skipped: ${gen.reason}. ${noteParts.join(' | ')}`;
      result.image_source = '';
      result.image_credit = '';
      log('case-b-fail', key, gen.reason);
      return result;
    }
  }

  // 3. BUILD CARD
  const finalBadge = normalizeBadge(badge, category, isBreaking);
  // For "routine stories if it feels forced" we keep LATEST by default; caller can pass badge '' to remove.
  const dateStr = formatDate(publishedAt || new Date());
  const safeTitle = String(title || '').trim().slice(0, 140);
  const imageDataUrl = `data:image/jpeg;base64,${photoBuffer.toString('base64')}`;

  const makeHtml = (ttl) => buildCardHtml({
    templateHtml,
    imageDataUrl,
    category,
    title: ttl,
    date: dateStr,
    badge: finalBadge,
  });

  // 4. RENDER + QUALITY CHECK
  let lastErr = null;
  let rendered = false;
  const attempts = [safeTitle];
  // If title is very long, prepare a shortened fallback
  if (safeTitle.length > 95) {
    const shortened = safeTitle.slice(0, 92).replace(/\s+\S*$/, '').trim() + '�';
    attempts.push(shortened);
  }

  for (let i = 0; i < attempts.length; i++) {
    const ttl = attempts[i];
    try {
      const html = makeHtml(ttl);
      await renderCardToPng(html, paths.pngPath);
      const check = await verifyRenderedCard(paths.pngPath);
      if (!check.ok) {
        lastErr = new Error(check.reason);
        noteParts.push(`Render check failed (attempt ${i + 1}): ${check.reason}`);
        continue;
      }
      rendered = true;
      if (i > 0) noteParts.push(`Title shortened to fit on retry`);
      break;
    } catch (e) {
      lastErr = e;
      noteParts.push(`Render error (attempt ${i + 1}): ${String(e?.message || e).slice(0, 200)}`);
    }
  }

  if (!rendered) {
    // cleanup partial
    try { if (fs.existsSync(paths.pngPath)) fs.unlinkSync(paths.pngPath); } catch {}
    result.image_note = `Image render failed: ${String(lastErr?.message || lastErr).slice(0, 300)}. ${noteParts.join(' | ')}`;
    log('render-fail', key, result.image_note);
    return result;
  }

  // 5. SAVE preview (600x315) and store
  try {
    await sharp(paths.pngPath).resize(PREVIEW_W, PREVIEW_H, { fit: 'cover' }).jpeg({ quality: 82, mozjpeg: true }).toFile(paths.previewPath);
    result.preview_image = paths.previewUrl;
  } catch (e) {
    noteParts.push(`Preview save failed: ${String(e?.message || e).slice(0, 120)}`);
  }

  result.cover_image = paths.pngUrl;
  result.image_credit = imageCredit || 'Kiyar Tech';
  result.image_source = imageSource;
  result.card_path = paths.pngPath;
  result.image_note = noteParts.join(' | ');
  log('done', key, result.image_source, result.cover_image);
  return result;
}

export {
  resolveArticleImage,
  dataUrlToBuffer,
  saveOptimizedImage,
  buildImagePrompt,
  generateCloudflareImage,
};