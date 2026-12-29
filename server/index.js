import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import Database from 'better-sqlite3';
import sharp from 'sharp';
import { resolveArticleImage, dataUrlToBuffer, saveOptimizedImage } from './media.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'change-me';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'app.db');
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || '';
const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN || '';
const SITE = 'https://kiyar.store';
const UPLOAD_DIR = path.join(path.dirname(DB_PATH), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', fallthrough: false }));

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  cta TEXT NOT NULL DEFAULT 'Visit website',
  image TEXT NOT NULL DEFAULT '',
  logo TEXT NOT NULL DEFAULT '',
  case_study TEXT NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  service TEXT NOT NULL,
  message TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  cover_image TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'AI',
  tags TEXT NOT NULL DEFAULT '[]',
  author TEXT NOT NULL DEFAULT 'Kiyar Tech',
  source_name TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  is_ai INTEGER NOT NULL DEFAULT 0,
  ai_model TEXT NOT NULL DEFAULT '',
  ai_topic TEXT NOT NULL DEFAULT '',
  published_at TEXT,
  scheduled_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS article_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT,
  trigger_type TEXT NOT NULL DEFAULT 'schedule',
  status TEXT NOT NULL DEFAULT 'running',
  searched TEXT NOT NULL DEFAULT '[]',
  selected TEXT NOT NULL DEFAULT '[]',
  skipped TEXT NOT NULL DEFAULT '[]',
  created_count INTEGER NOT NULL DEFAULT 0,
  errors TEXT NOT NULL DEFAULT '[]',
  tokens_estimate INTEGER NOT NULL DEFAULT 0,
  cost_estimate REAL NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_articles_status_pub ON articles(status, published_at DESC);`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);`);

// Media columns (added without rebuilding existing databases)
for (const [col, decl] of [
  ['video_url', "TEXT NOT NULL DEFAULT ''"],
  ['image_credit', "TEXT NOT NULL DEFAULT ''"],
  ['image_source', "TEXT NOT NULL DEFAULT ''"],
  ['image_note', "TEXT NOT NULL DEFAULT ''"],
]) {
  const cols = db.prepare('PRAGMA table_info(articles)').all().map(c => c.name);
  if (!cols.includes(col)) db.exec(`ALTER TABLE articles ADD COLUMN ${col} ${decl}`);
}

const defaultProjects = [
  { id: 'togt-travel', name: 'TOGT Travel', category: 'Web Platform', industry: 'Travel & Tourism', description: 'A full-service travel platform for an IATA-accredited agency in Addis Ababa. It brings flight booking, Umrah packages, domestic and international tours, visa processing, and customer support into one seamless digital experience.', url: 'https://travel.togttrading.com/en', cta: 'Visit website', image: '/images/togt-travel-web.png', logo: '/images/togt-logo.jpeg', case_study: { headline: 'A complete digital home for a modern travel agency', problem: 'TOGT Tour & Travel needed one trusted place where customers could discover services, book flights, explore Umrah and tour packages, and request visa support without confusion or back-and-forth.', solution: 'We designed and built a full travel platform that brings ticketing, Umrah, tours, visa processing, and customer inquiries into one clear, easy-to-use experience. The website presents services professionally and guides users to action.', features: ['Flight booking flow and ticket office section','Umrah, domestic, foreign, and custom travel packages','Visa processing and smart request form','Mobile app promotion and support contact points','Responsive, multilingual-ready user experience'], results: ['A professional online presence for an IATA-accredited agency','Customers can understand services and submit requests faster','One platform connecting web, mobile, and travel services'] }, sort_order: 1 },
  { id: 'meka-tanker', name: 'Meka Tanker', category: 'E-Commerce', industry: 'Water Storage', description: 'A modern e-commerce website for Meka Water Tanker - built to showcase products with clarity and trust, and to give customers a smooth, confident shopping experience.', url: 'https://mekatanker.shop/', cta: 'Visit website', image: '/images/meka-tanker-web.png', logo: '/images/meka-tanker-logo.png', case_study: { headline: 'A clean digital storefront for a trusted product brand', problem: 'Meka Tanker needed a modern online presence that shows product quality clearly and makes it easy for customers to learn about the brand and take action.', solution: 'We built a clean e-commerce website focused on clarity, trust, and product presentation. The design highlights the brand and gives customers a smooth path from discovery to contact/purchase.', features: ['Brand-focused product presentation','Clear calls to action for customers','Mobile-friendly shopping experience','Trust-building visual layout','Fast, simple navigation'], results: ['Stronger online brand presence','A professional storefront customers can trust','Easier product discovery and customer engagement'] }, sort_order: 2 },
  { id: 'togt-travel-app', name: 'TOGT Travel App', category: 'Mobile App', industry: 'Android', description: 'The mobile companion for TOGT Tour & Travel. Travelers can book flights, manage Umrah packages, track requests, chat with support, and access travel essentials like prayer times and Qibla direction - all from their phone.', url: 'https://play.google.com/store/apps/details?id=com.togt.travel', cta: 'View on Google Play', image: '/images/togt-app.jpg', logo: '/images/togt-logo.jpeg', case_study: { headline: 'Travel services in your pocket', problem: 'Travel customers needed a simple way to access TOGT services on mobile - from booking and requests to travel essentials - without relying only on calls or office visits.', solution: 'We built the TOGT Travel mobile app to bring key travel services into one convenient experience. Users can manage travel needs, track requests, and access helpful tools on the go.', features: ['Flight and travel service access','Umrah package management and requests','Visa and support workflows','Travel essentials (prayer times, Qibla, reminders)','Real-time tracking and in-app communication'], results: ['Easier access to travel services for customers','Better mobile experience for bookings and requests','A stronger digital ecosystem alongside the web platform'] }, sort_order: 3 },
  { id: 'yene-verify', name: 'Yene Verify', category: 'Web & Verification System', industry: 'Fintech / Business Tools', description: 'A payment verification platform for Ethiopian businesses. Yene Verify checks receipts against official bank records (CBE, Telebirr, Awash, Dashen, Abyssinia, M-Pesa, Zemen) and returns a clear verdict with a permanent audit trail.', url: 'https://verify.togttrading.com/', cta: 'Visit website', image: '/images/yene-verify-web.png', logo: '/images/yene-verify-logo.svg', case_study: { headline: 'Fast payment verification for real businesses', problem: 'Businesses were losing time and money to fake or reused payment screenshots. Manual checking was slow, stressful, and hard to prove later.', solution: 'We built Yene Verify to make payment confirmation simple and reliable. The system reads receipt details, checks them against official bank records, and returns a clear verdict with an audit trail.', features: ['Receipt capture and automatic detail extraction','Verification against Ethiopian bank/wallet records','Clear verdicts: Verified, Fake, Duplicate, Needs Review','Duplicate detection and audit trail','Business-ready workflow for staff and branches'], results: ['Faster payment decisions at the counter','Reduced risk from fake or reused receipts','A practical tool built for Ethiopian business workflows'] }, sort_order: 4 }
];

const count = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
if (count === 0) {
  const insert = db.prepare(`INSERT INTO projects (id,name,category,industry,description,url,cta,image,logo,case_study,sort_order,published) VALUES (@id,@name,@category,@industry,@description,@url,@cta,@image,@logo,@case_study,@sort_order,1)`);
  const tx = db.transaction((items) => { for (const p of items) insert.run({ ...p, case_study: JSON.stringify(p.case_study) }); });
  tx(defaultProjects);
  console.log('Seeded default projects');
}

function safeJson(v, fallback) { try { return JSON.parse(v); } catch { return fallback; } }
function rowToProject(r) { return { ...r, published: !!r.published, case_study: safeJson(r.case_study, {}), caseStudy: safeJson(r.case_study, {}) }; }

function slugify(s) {
  return String(s || '').toLowerCase().trim().replace(/['"]/g,'').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'post';
}
function esc(s='') { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function stripHtml(s='') { return String(s).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(); }
function normalizeTitle(s='') { return String(s).toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim(); }
function titleSimilarity(a,b){
  const A = new Set(normalizeTitle(a).split(' ').filter(w=>w.length>2));
  const B = new Set(normalizeTitle(b).split(' ').filter(w=>w.length>2));
  if (!A.size || !B.size) return 0;
  let inter = 0; for (const w of A) if (B.has(w)) inter++;
  return inter / Math.max(A.size, B.size);
}

function sanitizeArticleHtml(input='') {
  let html = String(input || '');
  // remove dangerous blocks
  html = html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');
  html = html.replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '');
  html = html.replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '');
  html = html.replace(/<form[\s\S]*?>[\s\S]*?<\/form>/gi, '');
  html = html.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/\s(href|src)\s*=\s*("javascript:[^"]*"|'javascript:[^']*')/gi, ' $1="#"');
  // allow only a small set of tags
  const allowed = new Set(['p','br','h2','h3','ul','ol','li','strong','em','a','blockquote','code','pre']);
  html = html.replace(/<\/?([a-z0-9-]+)([^>]*)>/gi, (m, tag, attrs) => {
    const t = tag.toLowerCase();
    if (!allowed.has(t)) return '';
    if (t === 'br') return '<br>';
    if (t === 'a') {
      const hrefM = attrs.match(/\shref\s*=\s*("([^"]*)"|'([^']*)')/i);
      const href = hrefM ? (hrefM[2] || hrefM[3] || '') : '';
      const safeHref = /^https?:\/\//i.test(href) ? href : '#';
      return m.startsWith('</') ? '</a>' : `<a href="${esc(safeHref)}" target="_blank" rel="noopener noreferrer nofollow">`;
    }
    return m.startsWith('</') ? `</${t}>` : `<${t}>`;
  });
  // basic cleanup
  html = html.replace(/<p>\s*<\/p>/g,'').trim();
  return html;
}

function toParagraphHtml(text='') {
  const parts = String(text || '').split(/\n{2,}/).map(s=>s.trim()).filter(Boolean);
  if (!parts.length) return '';
  return parts.map(p => `<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('\n');
}

// --- settings ---
const defaultSettings = {
  runsPerDay: 3,
  articlesPerRun: 2,
  runTimes: ['06:00','12:00','18:00'], // Africa/Addis_Ababa
  dailyCap: 6,
  enabled: true,
  mode: 'draft', // draft | auto_publish
  generateImages: true, // cover images for AI articles
  bannedTopics: ['gossip', 'rumors', 'private life', 'celebrity scandal', 'medical accusations', 'legal accusations', 'unverified claims']
};
function getSettings() {
  const row = db.prepare('SELECT value FROM settings WHERE key=?').get('news');
  const saved = row ? safeJson(row.value, {}) : {};
  const merged = { ...defaultSettings, ...saved };
  merged.runTimes = Array.isArray(merged.runTimes) && merged.runTimes.length ? merged.runTimes.slice(0,24) : defaultSettings.runTimes;
  merged.runsPerDay = Math.max(1, Math.min(24, Number(merged.runsPerDay) || 3));
  merged.articlesPerRun = Math.max(1, Math.min(10, Number(merged.articlesPerRun) || 2));
  merged.dailyCap = Math.max(1, Math.min(50, Number(merged.dailyCap) || 6));
  merged.mode = merged.mode === 'auto_publish' ? 'auto_publish' : 'draft';
  merged.enabled = !!merged.enabled;
  merged.generateImages = merged.generateImages !== false;
  merged.bannedTopics = Array.isArray(merged.bannedTopics) ? merged.bannedTopics.map(x=>String(x).trim()).filter(Boolean).slice(0,100) : defaultSettings.bannedTopics;
  return merged;
}
function saveSettings(next) {
  const merged = { ...getSettings(), ...(next || {}) };
  // normalize
  merged.runsPerDay = Math.max(1, Math.min(24, Number(merged.runsPerDay) || 3));
  merged.articlesPerRun = Math.max(1, Math.min(10, Number(merged.articlesPerRun) || 2));
  merged.dailyCap = Math.max(1, Math.min(50, Number(merged.dailyCap) || 6));
  const hadRunTimes = next && Object.prototype.hasOwnProperty.call(next, 'runTimes');
  merged.runTimes = Array.isArray(merged.runTimes) ? merged.runTimes.map(String).map(s=>s.trim()).filter(s=>/^\d{1,2}:\d{2}$/.test(s)).slice(0,24) : defaultSettings.runTimes;
  if (hadRunTimes) {
    // Explicit times win: keep runs/day consistent with the configured slots.
    merged.runsPerDay = Math.max(1, Math.min(24, merged.runTimes.length));
  } else if (next && Object.prototype.hasOwnProperty.call(next, 'runsPerDay')) {
    // Spawn evenly spaced slots across the day when changing runs/day alone.
    const n = merged.runsPerDay;
    merged.runTimes = Array.from({ length: n }, (_, i) => {
      const mins = Math.round(i * 1440 / n);
      return `${String(Math.floor(mins / 60)).padStart(2,'0')}:${String(mins % 60).padStart(2,'0')}`;
    });
  }
  merged.mode = merged.mode === 'auto_publish' ? 'auto_publish' : 'draft';
  merged.enabled = !!merged.enabled;
  merged.generateImages = merged.generateImages !== false;
  merged.bannedTopics = Array.isArray(merged.bannedTopics) ? merged.bannedTopics.map(x=>String(x).trim()).filter(Boolean).slice(0,100) : defaultSettings.bannedTopics;
  db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run('news', JSON.stringify(merged));
  return merged;
}

// --- auth / rate limit ---
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: 'Invalid token' }); }
}

const rateBuckets = new Map();
function rateLimit({ windowMs, max, keyPrefix }) {
  return (req, res, next) => {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'ip').toString().split(',')[0].trim();
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const b = rateBuckets.get(key);
    if (!b || b.reset <= now) { rateBuckets.set(key, { count: 1, reset: now + windowMs }); return next(); }
    b.count += 1;
    if (b.count > max) return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    next();
  };
}
const adminLimiter = rateLimit({ windowMs: 60_000, max: 120, keyPrefix: 'admin' });
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, max: 20, keyPrefix: 'login' });
const generateLimiter = rateLimit({ windowMs: 60_000, max: 10, keyPrefix: 'generate' });

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/auth/login', loginLimiter, (req, res) => {
  const { password } = req.body || {};
  if (!password || String(password) !== String(ADMIN_PASSWORD)) {
    return res.status(401).json({ error: 'Wrong password' });
  }
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ ok: true, token });
});

app.get('/api/auth/me', auth, (_req, res) => res.json({ ok: true, role: 'admin' }));

// Public: list published projects
app.get('/api/projects', (_req, res) => {
  const rows = db.prepare('SELECT * FROM projects WHERE published = 1 ORDER BY sort_order ASC, created_at ASC').all();
  res.json({ projects: rows.map(rowToProject) });
});

app.get('/api/projects/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json({ project: rowToProject(row) });
});

// Admin: all projects
app.get('/api/admin/projects', auth, adminLimiter, (_req, res) => {
  const rows = db.prepare('SELECT * FROM projects ORDER BY sort_order ASC, created_at ASC').all();
  res.json({ projects: rows.map(rowToProject) });
});

app.post('/api/projects', auth, adminLimiter, (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Name is required' });
  let id = slugify(b.id || b.name);
  const exists = db.prepare('SELECT 1 FROM projects WHERE id = ?').get(id);
  if (exists) id = id + '-' + crypto.randomBytes(2).toString('hex');
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order),0) as m FROM projects').get().m;
  const project = {
    id,
    name: String(b.name || '').slice(0,200),
    category: String(b.category || '').slice(0,100),
    industry: String(b.industry || '').slice(0,100),
    description: String(b.description || '').slice(0,5000),
    url: String(b.url || '').slice(0,500),
    cta: String(b.cta || 'Visit website').slice(0,100),
    image: String(b.image || '').slice(0,500),
    logo: String(b.logo || '').slice(0,500),
    case_study: JSON.stringify(b.case_study || b.caseStudy || { headline:'', problem:'', solution:'', features:[], results:[] }),
    sort_order: Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : maxOrder + 1,
    published: b.published === false ? 0 : 1,
  };
  db.prepare(`INSERT INTO projects (id,name,category,industry,description,url,cta,image,logo,case_study,sort_order,published) VALUES (@id,@name,@category,@industry,@description,@url,@cta,@image,@logo,@case_study,@sort_order,@published)`).run(project);
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  res.json({ ok: true, project: rowToProject(row) });
});

app.put('/api/projects/:id', auth, adminLimiter, (req, res) => {
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const b = req.body || {};
  const merged = {
    name: b.name ?? existing.name,
    category: b.category ?? existing.category,
    industry: b.industry ?? existing.industry,
    description: b.description ?? existing.description,
    url: b.url ?? existing.url,
    cta: b.cta ?? existing.cta,
    image: b.image ?? existing.image,
    logo: b.logo ?? existing.logo,
    case_study: JSON.stringify(b.case_study ?? b.caseStudy ?? safeJson(existing.case_study, {})),
    sort_order: b.sort_order ?? existing.sort_order,
    published: (b.published === false || b.published === 0) ? 0 : 1,
    id: existing.id,
  };
  db.prepare(`UPDATE projects SET name=@name,category=@category,industry=@industry,description=@description,url=@url,cta=@cta,image=@image,logo=@logo,case_study=@case_study,sort_order=@sort_order,published=@published,updated_at=datetime('now') WHERE id=@id`).run(merged);
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(existing.id);
  res.json({ ok: true, project: rowToProject(row) });
});

app.delete('/api/projects/:id', auth, adminLimiter, (req, res) => {
  const info = db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// Contact requests
app.post('/api/contact', rateLimit({ windowMs: 60_000, max: 10, keyPrefix: 'contact' }), (req, res) => {
  const { name, contact, service, message, source } = req.body || {};
  if (!name || !contact || !service || !message) {
    return res.status(400).json({ ok: false, error: 'Missing required fields' });
  }
  const info = db.prepare(`INSERT INTO requests (name, contact, service, message, source) VALUES (?,?,?,?,?)`).run(String(name).slice(0,200), String(contact).slice(0,300), String(service).slice(0,100), String(message).slice(0,5000), String(source || '').slice(0,100));
  res.json({ ok: true, id: info.lastInsertRowid });
});

app.get('/api/requests', auth, adminLimiter, (_req, res) => {
  const rows = db.prepare('SELECT * FROM requests ORDER BY created_at DESC').all();
  res.json({ requests: rows });
});

app.patch('/api/requests/:id', auth, adminLimiter, (req, res) => {
  const existing = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const b = req.body || {};
  const status = b.status ?? existing.status;
  const notes = b.notes ?? existing.notes;
  db.prepare(`UPDATE requests SET status=?, notes=?, updated_at=datetime('now') WHERE id=?`).run(String(status).slice(0,50), String(notes).slice(0,5000), req.params.id);
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  res.json({ ok: true, request: row });
});

app.delete('/api/requests/:id', auth, adminLimiter, (req, res) => {
  const info = db.prepare('DELETE FROM requests WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

app.get('/api/stats', auth, adminLimiter, (_req, res) => {
  const projects = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
  const published = db.prepare('SELECT COUNT(*) as c FROM projects WHERE published=1').get().c;
  const requests = db.prepare('SELECT COUNT(*) as c FROM requests').get().c;
  const newRequests = db.prepare("SELECT COUNT(*) as c FROM requests WHERE status='new'").get().c;
  const articles = db.prepare('SELECT COUNT(*) as c FROM articles').get().c;
  const publishedArticles = db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='published'").get().c;
  const draftArticles = db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='draft'").get().c;
  const needsReview = db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='needs_review'").get().c;
  res.json({ stats: { projects, published, requests, newRequests, articles, publishedArticles, draftArticles, needsReview } });
});


// ===================== ARTICLES =====================
function rowToArticle(r) {
  if (!r) return null;
  return {
    ...r,
    tags: safeJson(r.tags, []),
    is_ai: !!r.is_ai,
    published: r.status === 'published',
  };
}

function getArticleBySlug(slug) {
  return rowToArticle(db.prepare('SELECT * FROM articles WHERE slug=?').get(slug));
}
function getArticleById(id) {
  return rowToArticle(db.prepare('SELECT * FROM articles WHERE id=?').get(id));
}

function uniqueSlug(base, excludeId=null) {
  let s = slugify(base);
  let candidate = s;
  let i = 2;
  while (true) {
    const row = db.prepare('SELECT id FROM articles WHERE slug=?').get(candidate);
    if (!row || (excludeId && Number(row.id) === Number(excludeId))) return candidate;
    candidate = `${s}-${i++}`;
  }
}

function sanitizeImageUrl(raw='') {
  const v = String(raw || '').trim().slice(0,1000);
  if (!v) return '';
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/i.test(v)) return v;
  try { const u = new URL(v); if (/^https?:$/.test(u.protocol)) return u.toString(); } catch {}
  return '';
}

function sanitizeVideoUrl(raw='') {
  const v = String(raw || '').trim().slice(0,1000);
  if (!v) return '';
  if (/^\/uploads\/[a-zA-Z0-9._-]+\.(mp4|webm|ogg)$/i.test(v)) return v;
  try {
    const u = new URL(v);
    if (!/^https?:$/.test(u.protocol)) return '';
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtube-nocookie.com') {
      const id = (u.pathname.match(/^\/embed\/([A-Za-z0-9_-]{6,20})/) || [])[1];
      if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
    }
    if (host === 'youtu.be' && /^\/[A-Za-z0-9_-]{6,20}$/.test(u.pathname)) return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{6,20})/) || [])[1];
      if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = (u.pathname.match(/(\d{6,12})/) || [])[1];
      if (id) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {}
  return '';
}

function articlePayload(b, existing=null) {
  const status = ['draft','published','needs_review','scheduled'].includes(b.status) ? b.status : (existing?.status || 'draft');
  const nowIso = new Date().toISOString();
  let published_at = b.published_at ?? existing?.published_at ?? null;
  if (status === 'published' && !published_at) published_at = nowIso;
  if (status !== 'published' && b.status && b.status !== 'published') {
    // keep published_at if it existed? no, only when published
    if (status === 'draft' || status === 'needs_review') published_at = null;
  }
  const title = String(b.title ?? existing?.title ?? '').trim().slice(0,200);
  const contentRaw = b.content ?? existing?.content ?? '';
  const content = sanitizeArticleHtml(contentRaw);
  const excerpt = String(b.excerpt ?? existing?.excerpt ?? '').trim().slice(0,400);
  const tags = Array.isArray(b.tags) ? b.tags.map(t=>String(t).trim()).filter(Boolean).slice(0,12)
    : (typeof b.tags === 'string' ? b.tags.split(',').map(t=>t.trim()).filter(Boolean).slice(0,12) : (existing?.tags || []));
  return {
    slug: b.slug ? uniqueSlug(b.slug, existing?.id) : (existing?.slug || uniqueSlug(title || 'article')),
    title,
    excerpt: excerpt || stripHtml(content).slice(0, 220),
    content,
    cover_image: sanitizeImageUrl(b.cover_image ?? existing?.cover_image ?? ''),
    video_url: sanitizeVideoUrl(b.video_url ?? existing?.video_url ?? ''),
    image_credit: String(b.image_credit ?? existing?.image_credit ?? '').trim().slice(0,200),
    image_source: ['source','generated','generated-ai','generated-cloudflare','reused','manual'].includes(b.image_source) ? b.image_source : (existing?.image_source || ''),
    image_note: String(b.image_note ?? existing?.image_note ?? '').trim().slice(0,1000),
    category: String(b.category ?? existing?.category ?? 'Technology').slice(0,80),
    tags: JSON.stringify(tags),
    author: String(b.author ?? existing?.author ?? 'Fuad Nesredin').slice(0,120),
    source_name: String(b.source_name ?? existing?.source_name ?? '').slice(0,200),
    source_url: String(b.source_url ?? existing?.source_url ?? '').slice(0,1000),
    seo_title: String(b.seo_title ?? existing?.seo_title ?? '').slice(0,160),
    seo_description: String(b.seo_description ?? existing?.seo_description ?? '').slice(0,300),
    status,
    is_ai: b.is_ai ?? existing?.is_ai ? 1 : 0,
    ai_model: String(b.ai_model ?? existing?.ai_model ?? '').slice(0,120),
    ai_topic: String(b.ai_topic ?? existing?.ai_topic ?? '').slice(0,300),
    published_at,
    scheduled_at: normalizeScheduledAt(b.scheduled_at ?? existing?.scheduled_at ?? null),
  };
}

function normalizeScheduledAt(v) {
  if (!v) return null;
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function validateArticle(p) {
  if (!p.title) return 'Title is required';
  if (!p.slug) return 'Slug is required';
  if (!p.content) return 'Content is required';
  if (p.status === 'published' && !stripHtml(p.content)) return 'Content is required';
  if (p.source_url && !/^https?:\/\//i.test(p.source_url)) return 'Source URL must be http/https';
  if (p.cover_image && !sanitizeImageUrl(p.cover_image)) return 'Cover image must be a valid http(s) URL or uploaded image';
  return null;
}

// Public list
app.get('/api/articles', (req, res) => {
  const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 12));
  const page = Math.max(1, Number(req.query.page) || 1);
  const offset = (page - 1) * limit;
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const where = ["status='published'"];
  const params = [];
  if (category) { where.push('LOWER(category)=LOWER(?)'); params.push(category); }
  if (q) { where.push('(LOWER(title) LIKE ? OR LOWER(excerpt) LIKE ? OR LOWER(tags) LIKE ?)'); params.push(`%${q}%`,`%${q}%`,`%${q}%`); }
  const whereSql = 'WHERE ' + where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) as c FROM articles ${whereSql}`).get(...params).c;
  const rows = db.prepare(`SELECT * FROM articles ${whereSql} ORDER BY datetime(published_at) DESC, id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  res.json({ articles: rows.map(rowToArticle), total, page, limit });
});

app.get('/api/articles/:slug', (req, res) => {
  const row = db.prepare("SELECT * FROM articles WHERE slug=? AND status='published'").get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Not found' });
  const article = rowToArticle(row);
  const related = db.prepare("SELECT * FROM articles WHERE status='published' AND id != ? ORDER BY (CASE WHEN category=? THEN 0 ELSE 1 END), datetime(published_at) DESC LIMIT 3").all(article.id, article.category).map(rowToArticle);
  res.json({ article, related });
});

// Admin articles
app.get('/api/admin/articles', auth, adminLimiter, (req, res) => {
  const status = String(req.query.status || '').trim();
  const type = String(req.query.type || '').trim(); // ai/manual
  const q = String(req.query.q || '').trim().toLowerCase();
  const where = [];
  const params = [];
  if (status) { where.push('status=?'); params.push(status); }
  if (type === 'ai') where.push('is_ai=1');
  if (type === 'manual') where.push('is_ai=0');
  if (q) { where.push('(LOWER(title) LIKE ? OR LOWER(excerpt) LIKE ?)'); params.push(`%${q}%`,`%${q}%`); }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const rows = db.prepare(`SELECT * FROM articles ${whereSql} ORDER BY datetime(created_at) DESC, id DESC LIMIT 500`).all(...params);
  res.json({ articles: rows.map(rowToArticle) });
});

app.post('/api/admin/articles', auth, adminLimiter, (req, res) => {
  const b = req.body || {};
  if (!b.title) return res.status(400).json({ error: 'Title is required' });
  const p = articlePayload({ ...b, is_ai: b.is_ai ? 1 : 0 });
  if (!p.content && b.content) p.content = toParagraphHtml(b.content);
  const err = validateArticle(p);
  if (err) return res.status(400).json({ error: err });
  const stmt = db.prepare(`INSERT INTO articles (slug,title,excerpt,content,cover_image,video_url,image_credit,image_source,image_note,category,tags,author,source_name,source_url,seo_title,seo_description,status,is_ai,ai_model,ai_topic,published_at,scheduled_at)
    VALUES (@slug,@title,@excerpt,@content,@cover_image,@video_url,@image_credit,@image_source,@image_note,@category,@tags,@author,@source_name,@source_url,@seo_title,@seo_description,@status,@is_ai,@ai_model,@ai_topic,@published_at,@scheduled_at)`);
  const info = stmt.run(p);
  res.json({ ok: true, article: getArticleById(info.lastInsertRowid) });
});

app.put('/api/admin/articles/:id', auth, adminLimiter, (req, res) => {
  const existing = getArticleById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const b = req.body || {};
  const p = articlePayload(b, existing);
  if (!p.content && b.content) p.content = toParagraphHtml(b.content);
  const err = validateArticle(p);
  if (err) return res.status(400).json({ error: err });
  db.prepare(`UPDATE articles SET slug=@slug,title=@title,excerpt=@excerpt,content=@content,cover_image=@cover_image,video_url=@video_url,image_credit=@image_credit,image_source=@image_source,image_note=@image_note,category=@category,tags=@tags,author=@author,source_name=@source_name,source_url=@source_url,seo_title=@seo_title,seo_description=@seo_description,status=@status,is_ai=@is_ai,ai_model=@ai_model,ai_topic=@ai_topic,published_at=@published_at,scheduled_at=@scheduled_at,updated_at=datetime('now') WHERE id=@id`).run({ ...p, id: existing.id });
  res.json({ ok: true, article: getArticleById(existing.id) });
});

app.delete('/api/admin/articles/:id', auth, adminLimiter, (req, res) => {
  const info = db.prepare('DELETE FROM articles WHERE id=?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

app.post('/api/admin/articles/bulk', auth, adminLimiter, (req, res) => {
  const { ids, action } = req.body || {};
  const list = Array.isArray(ids) ? ids.map(Number).filter(Boolean) : [];
  if (!list.length) return res.status(400).json({ error: 'No articles selected' });
  const nowIso = new Date().toISOString();
  const tx = db.transaction(() => {
    for (const id of list) {
      if (action === 'publish') db.prepare("UPDATE articles SET status='published', published_at=COALESCE(published_at,?), updated_at=datetime('now') WHERE id=?").run(nowIso, id);
      else if (action === 'unpublish') db.prepare("UPDATE articles SET status='draft', published_at=NULL, updated_at=datetime('now') WHERE id=?").run(id);
      else if (action === 'needs_review') db.prepare("UPDATE articles SET status='needs_review', updated_at=datetime('now') WHERE id=?").run(id);
      else if (action === 'delete') db.prepare('DELETE FROM articles WHERE id=?').run(id);
    }
  });
  tx();
  res.json({ ok: true });
});

// Admin media uploads (images for manual articles)
app.post('/api/admin/uploads', auth, adminLimiter, async (req, res) => {
  const buf = dataUrlToBuffer(req.body?.dataUrl);
  if (!buf) return res.status(400).json({ error: 'Provide a valid PNG/JPEG/WebP/GIF image (max 8 MB)' });
  try {
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height || meta.width < 200 || meta.height < 120) {
      return res.status(400).json({ error: 'Image is too small (min 200x120)' });
    }
    const url = await saveOptimizedImage(buf, UPLOAD_DIR);
    res.json({ ok: true, url });
  } catch {
    res.status(400).json({ error: 'Invalid image file' });
  }
});

// Settings
app.get('/api/admin/news-settings', auth, adminLimiter, (_req, res) => {
  res.json({
    settings: getSettings(),
    hasGeminiKey: !!GEMINI_API_KEY,
    model: GEMINI_MODEL,
    hasCloudflareKey: !!(CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_API_TOKEN),
    imageProvider: 'cloudflare-workers-ai',
    imageModel: '@cf/black-forest-labs/flux-1-schnell',
  });
});
app.put('/api/admin/news-settings', auth, adminLimiter, (req, res) => {
  const s = saveSettings(req.body || {});
  res.json({ ok: true, settings: s });
});


// ===================== AI NEWS =====================
function nowInAddis() {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Addis_Ababa', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false });
  const parts = Object.fromEntries(fmt.formatToParts(new Date()).map(p=>[p.type,p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function todayAddisDate() { return nowInAddis().date; }

function countArticlesCreatedToday() {
  return db.prepare("SELECT COUNT(*) as c FROM articles WHERE is_ai=1 AND date(created_at)=date('now')").get().c;
}

function isSensitiveTopic(text='') {
  const t = String(text).toLowerCase();
  const patterns = [
    /\brumou?r\b/, /\bgossip\b/, /\baffair\b/, /\bdivorce\b/, /\bsex\b/, /\bnude\b/, /\bprivate life\b/,
    /\barrested\b/, /\bcharged\b/, /\blawsuit\b/, /\bsued\b/, /\bfraud allegation\b/, /\bsexual\b/, /\bcrime\b/,
    /\bmedical\b/, /\billness\b/, /\bcancer\b/, /\bdied\b/, /\bdeath\b/, /\bkilled\b/, /\bmurder\b/,
    /\bunverified\b/, /\bleak(ed)?\b/
  ];
  return patterns.some(p => p.test(t));
}

function topicTokens(text='') {
  const stop = new Set(['the','a','an','and','or','to','of','for','in','on','with','by','vs','versus','difference','different','between','what','is','are','how','why','about','from','new','latest','model','models','compare','comparison']);
  return [...new Set(String(text).toLowerCase().replace(/[^a-z0-9.\s-]/g,' ').split(/\s+/).filter(w => w.length >= 2 && !stop.has(w)))];
}
function isRelevantToTopic(topic, candidateText) {
  const toks = topicTokens(topic);
  if (toks.length === 0) return true;
  const hay = String(candidateText || '').toLowerCase();
  let hits = 0;
  for (const t of toks) if (hay.includes(t)) hits++;
  const need = toks.length <= 2 ? 1 : Math.min(2, Math.ceil(toks.length * 0.34));
  return hits >= need;
}
function isBannedTopic(text='', banned=[]) {
  const t = String(text).toLowerCase();
  return (banned || []).some(b => b && t.includes(String(b).toLowerCase()));
}

async function geminiGenerate(prompt, { wantSearch=true, jsonMode=false } = {}) {
  if (!GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured on the server');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.4,
      topP: 0.9,
      maxOutputTokens: 4096,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {})
    },
    ...(wantSearch ? { tools: [{ google_search: {} }] } : {})
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini API error (${res.status})`;
    const e = new Error(msg);
    e.status = res.status;
    throw e;
  }
  const cand = data?.candidates?.[0];
  const text = (cand?.content?.parts || []).map(p => p.text || '').join('\n').trim();
  const grounding = cand?.groundingMetadata || data?.groundingMetadata || null;
  const usage = data?.usageMetadata || {};
  const tokens = Number(usage.totalTokenCount || 0);
  return { text, grounding, usage, tokens };
}

function extractGroundingSources(grounding) {
  const chunks = grounding?.groundingChunks || [];
  const sources = [];
  for (const c of chunks) {
    const web = c.web || c.webSearch || null;
    if (web?.uri) sources.push({ title: web.title || '', url: web.uri });
  }
  // dedupe by url
  const seen = new Set();
  return sources.filter(s => { const k=s.url; if(seen.has(k)) return false; seen.add(k); return true; });
}

function pickCategory(text='') {
  const t = text.toLowerCase();
  if (/(startup|funding|venture|acquisition|ipo)/.test(t)) return 'Startups';
  if (/(africa|ethiopia|kenya|nigeria|egypt|south africa)/.test(t)) return 'Africa Tech';
  if (/(open source|github|linux|apache|mozilla)/.test(t)) return 'Open Source';
  if (/(product|launch|release|announc|iphone|android|app|device)/.test(t)) return 'Product Launches';
  if (/(ai|model|llm|machine learning|openai|gemini|anthropic)/.test(t)) return 'AI';
  return 'Software';
}

function estimateCostUSD(tokens=0) {
  // rough estimate only; logged as estimate
  return Number(((tokens / 1_000_000) * 0.35).toFixed(6));
}

function isSearchQuotaError(err) {
  const msg = String(err?.message || '').toLowerCase();
  return err?.status === 429 || err?.status === 403 ||
    msg.includes('quota') || msg.includes('billing') || msg.includes('rate-limit') || msg.includes('resource_exhausted');
}

function decodeXmlEntities(s='') {
  return String(s)
    .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
    .replace(/&amp;/g,'&');
}

function htmlToReadableText(html='') {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi,' ')
    .replace(/<style[\s\S]*?<\/style>/gi,' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi,' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi,' ')
    .replace(/<header[\s\S]*?<\/header>/gi,' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi,' ')
    .replace(/<[^>]*>/g,' ')
    .replace(/&nbsp;|&#160;/g,' ')
    .replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>')
    .replace(/\s+/g,' ').trim();
}

async function fetchSourceText(url) {
  try {
    const res = await fetch(url, { method:'GET', redirect:'follow', signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KiyarTechNewsBot/1.0)', 'Accept': 'text/html,application/xhtml+xml' } });
    if (!res.ok) return '';
    const ct = res.headers.get('content-type') || '';
    if (!/html|text\/plain|xml/i.test(ct)) return '';
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 600_000) return '';
    return htmlToReadableText(Buffer.from(buf).toString('utf8')).slice(0, 4000);
  } catch { return ''; }
}

async function fetchNewsCandidates({ topic=null, banned=[], limit=12 }) {
  const queries = topic
    ? [String(topic).slice(0,160)]
    : ['AI technology announcement', 'software startup funding technology', 'Africa tech startup news', 'open source software release'];
  const found = [];
  for (const q of queries) {
    try {
      const url = `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'KiyarTechNewsBot/1.0' } });
      if (!res.ok) continue;
      const xml = await res.text();
      const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
      for (const item of items.slice(0, 8)) {
        const pick = (tag) => { const m = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i')); return m ? decodeXmlEntities(m[1].replace(/^<!\[CDATA\[|\]\]>$/g,'').trim()) : ''; };
        const title = pick('title');
        const description = pick('description');
        const sourceName = pick('News:Source') || pick('source');
        const pubDate = pick('pubDate');
        let link = pick('link');
        try {
          if (/bing\.com\/news\/apiclick\.aspx/i.test(link)) {
            const u = new URL(link.replace(/&amp;/g,'&'));
            link = u.searchParams.get('url') || link;
          }
        } catch {}
        if (!title || !/^https?:\/\//i.test(link)) continue;
        if (isBannedTopic(`${title} ${description}`, banned) || isSensitiveTopic(`${title} ${description}`)) continue;
        found.push({ title, description, source_name: sourceName || new URL(link).hostname, source_url: link, pubDate, query: q });
      }
    } catch (e) {
      // search feed failure should not break the run; log in note via caller
    }
  }
  const seenUrl = new Set(); const seenTitle = new Set();
  const unique = found.filter(x => {
    const k = x.source_url.replace(/\/$/,'').toLowerCase();
    const t = normalizeTitle(x.title);
    if (seenUrl.has(k) || seenTitle.has(t)) return false;
    seenUrl.add(k); seenTitle.add(t); return true;
  }).slice(0, limit);
  // Fetch article text of top candidates so Gemini can write grounded original articles.
  const top = unique.slice(0, 8);
  for (let i = 0; i < top.length; i += 4) {
    await Promise.all(top.slice(i, i + 4).map(async item => { item.source_text = await fetchSourceText(item.source_url); }));
  }
  return top.filter(x => x.source_text.length >= 250 || x.description.length >= 80);
}

async function verifySourceUrl(rawUrl, { requireArticlePath=false } = {}) {
  let u;
  try { u = new URL(rawUrl); } catch { return { ok: false, reason: 'Invalid source URL' }; }
  if (!/^https?:$/.test(u.protocol)) return { ok: false, reason: 'Source URL must be http/https' };
  if (requireArticlePath && (!u.pathname || u.pathname === '/')) return { ok: false, reason: 'Source URL is a generic homepage, not an article' };
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') ||
      /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host === '::1' || host === '[::1]') {
    return { ok: false, reason: 'Source URL points to a private address' };
  }
  try {
    let res = await fetch(u.toString(), { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'KiyarTechNewsBot/1.0' } });
    if (res.status === 405 || res.status === 403 || res.status === 501) {
      res = await fetch(u.toString(), { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'KiyarTechNewsBot/1.0' } });
    }
    if (!res.ok) return { ok: false, reason: `Source URL returned HTTP ${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: `Source URL unreachable (${String(e?.name || 'error')})` };
  }
}

async function generateArticles({ trigger='manual', topic=null, count=2, includeImage=undefined }) {
  const settings = getSettings();
  const wantImage = includeImage === undefined ? !!settings.generateImages : !!includeImage;
  const run = {
    started_at: new Date().toISOString(),
    trigger_type: trigger,
    status: 'running',
    searched: [],
    selected: [],
    skipped: [],
    errors: [],
    tokens_estimate: 0,
    cost_estimate: 0,
    created_count: 0,
    note: `${topic ? `Topic request: ${topic} | ` : ''}Images: ${wantImage ? 'on' : 'off'}`
  };
  const info = db.prepare(`INSERT INTO article_runs (started_at,trigger_type,status,searched,selected,skipped,created_count,errors,tokens_estimate,cost_estimate,note) VALUES (@started_at,@trigger_type,@status,@searched,@selected,@skipped,@created_count,@errors,@tokens_estimate,@cost_estimate,@note)`).run({
    ...run,
    searched: '[]', selected: '[]', skipped: '[]', errors: '[]'
  });
  const runId = info.lastInsertRowid;

  const finish = (status) => {
    db.prepare(`UPDATE article_runs SET finished_at=?, status=?, searched=?, selected=?, skipped=?, created_count=?, errors=?, tokens_estimate=?, cost_estimate=?, note=? WHERE id=?`).run(
      new Date().toISOString(), status, JSON.stringify(run.searched), JSON.stringify(run.selected), JSON.stringify(run.skipped), run.created_count, JSON.stringify(run.errors), run.tokens_estimate, run.cost_estimate, run.note, runId
    );
    const row = db.prepare('SELECT * FROM article_runs WHERE id=?').get(runId);
    return { ...row, searched: safeJson(row.searched, []), selected: safeJson(row.selected, []), skipped: safeJson(row.skipped, []), errors: safeJson(row.errors, []) };
  };

  let sourceTextByUrl = new Map();
  try {
    if (!GEMINI_API_KEY) { run.errors.push('GEMINI_API_KEY is missing'); return finish('failed'); }

    const todayCount = countArticlesCreatedToday();
    const remaining = Math.max(0, settings.dailyCap - todayCount);
    const target = Math.min(Number(count) || settings.articlesPerRun, remaining);
    if (target <= 0) { run.note += (run.note ? ' | ' : '') + 'Daily cap reached; skipped.'; return finish('skipped'); }

    const banned = settings.bannedTopics || [];
    const bannedText = banned.length ? banned.join(', ') : 'gossip, rumors, private life, medical/legal accusations, unverified claims';
    const prompt = topic
      ? `You are a careful technology news editor for Kiyar Tech (Addis Ababa, Ethiopia).
Research this topic using reliable recent sources: "${topic}"

Rules:
- Technology focus only (AI, software, startups, Africa tech, product launches, open source, notable tech people/companies).
- Business/personal stories about people only when widely reported by major outlets and relevant to tech; write factually.
- No gossip, rumors, private-life stories, medical or legal accusations, or unverified claims.
- Banned/sensitive topics to avoid: ${bannedText}.
- If the story cannot be verified by at least one reliable source, do not include it.
- Never copy text. Write original short article (150-300 words).

Return ONLY valid JSON object:
{"articles":[{"title":"...","excerpt":"...","body":"2-4 short paragraphs separated by blank lines","category":"AI|Software|Startups|Africa Tech|Product Launches|Open Source|Tech People","tags":["..."],"source_name":"...","source_url":"https://...","source_date":"YYYY-MM-DD or empty","sensitive":false,"sensitivity_reason":""}]}
Create ${target} article(s) if verifiable; otherwise return fewer or empty array.`
      : `You are a careful technology news editor for Kiyar Tech (Addis Ababa, Ethiopia).
Find the best recent technology stories (last 72 hours preferred) from reliable news sites, official blogs, GitHub releases, and public announcements.

Rules:
- Focus: AI, software, startups, Africa tech, product launches, open source, notable tech people/companies.
- Business/personal stories about people only when widely reported by major outlets and relevant to tech; write factually.
- No gossip, rumors, private-life stories, medical or legal accusations, or unverified claims.
- Banned/sensitive topics to avoid: ${bannedText}.
- Verify each story from at least one reliable source. If not verifiable, skip it.
- Never copy text. Write original short articles (150-300 words each).
- Pick distinct stories (not duplicates).

Return ONLY valid JSON object:
{"searched":["short description of what you looked for"],"articles":[{"title":"...","excerpt":"...","body":"2-4 short paragraphs separated by blank lines","category":"AI|Software|Startups|Africa Tech|Product Launches|Open Source|Tech People","tags":["..."],"source_name":"...","source_url":"https://...","source_date":"YYYY-MM-DD or empty","sensitive":false,"sensitivity_reason":""}],"skipped":[{"title_or_topic":"...","reason":"..."}]}
Create ${target} articles.`;

    let grounded = true;
    let g;
    try {
      g = await geminiGenerate(prompt, { wantSearch: true, jsonMode: true });
    } catch (e) {
      if (!isSearchQuotaError(e)) throw e;
      // Google Search grounding requires paid/quota on some keys. Fall back to real
      // news headlines fetched from a live news feed, then have Gemini write original
      // articles grounded ONLY in those sources; hold for review (never auto-publish).
      grounded = false;
      run.note += (run.note ? ' | ' : '') + 'Google Search grounding unavailable (quota/billing); using live news-feed sources with strict verification.';
      const feedItems = await fetchNewsCandidates({ topic, banned, limit: 12 });
      const relevantItems = topic ? feedItems.filter(it => isRelevantToTopic(topic, `${it.title} ${it.description} ${it.source_url} ${it.source_text || ''}`)) : feedItems;
      if (topic && relevantItems.length < feedItems.length) {
        run.skipped.push(...feedItems.filter(it => !relevantItems.includes(it)).slice(0, 12).map(it => ({ title: it.title, reason: 'Off-topic for requested topic' })));
      }
      sourceTextByUrl = new Map(relevantItems.map(i => [i.source_url, i.source_text || i.description]));
      run.searched.push(...(topic ? [topic] : ['AI technology announcement','software startup funding technology','Africa tech startup news','open source software release']));

      let fallbackPrompt;
      if (topic) {
        // Explicit user topic/link: never substitute unrelated news. If a link was given,
        // use its text as the source; otherwise use only topic-relevant sources, and if
        // none exist, write an original explainer credited to Fuad Nesredin.
        let sources = relevantItems.slice(0, 6);
        const cleanTopic = String(topic).trim();
        if (/^https?:\/\//i.test(cleanTopic)) {
          const txt = await fetchSourceText(cleanTopic);
          sources = [{ title: cleanTopic, source_name: new URL(cleanTopic).hostname, source_url: cleanTopic, description: '', pubDate: '', source_text: txt }];
          sourceTextByUrl.set(cleanTopic, txt);
        }
        const sourcesBrief = sources.length
          ? sources.map((it, i) => `${i+1}. ${it.title}\n   Source: ${it.source_name}\n   URL: ${it.source_url}\n   Summary: ${it.description}\n   Article text excerpt: ${(it.source_text || '').slice(0, 2200)}`).join('\n\n')
          : 'No relevant live article source found. Write from established general knowledge about the topic; do NOT invent specific unverified numbers, dates, quotes, or claims.';
        fallbackPrompt = `You are a careful technology writer for Kiyar Tech (Addis Ababa, Ethiopia).
Write ONE ORIGINAL, factual, 180-260 word article (3-4 short paragraphs separated by blank lines) that DIRECTLY answers this exact user request: "${cleanTopic}".
This is a MANDATORY topic: every sentence must stay on this subject. If it is a comparison (e.g. "X vs Y difference"), clearly explain the actual differences between the named versions/models in a structured, helpful way. NEVER write about unrelated news stories, even if sources below cover other topics.
Do not copy sentences from sources; paraphrase in your own words. Avoid banned/sensitive topics: ${bannedText}.
Source rules:
- If you used a relevant source from the list below, copy its EXACT source_name and source_url.
- If no relevant source was used, set source_name to "Fuad Nesredin" and source_url to "" (empty string).
- Set author to "Fuad Nesredin".

TOPIC-RELEVANT SOURCES:
${sourcesBrief}

Return ONLY valid JSON object:
{"articles":[{"title":"...","excerpt":"...","body":"...","category":"AI|Software|Startups|Africa Tech|Product Launches|Open Source|Tech People","tags":["..."],"source_name":"...","source_url":"...","sensitive":false}],"skipped":[{"title_or_topic":"...","reason":"..."}]}`;
        run.note += (run.note ? ' | ' : '') + `Topic-focused draft (${sources.length} relevant source(s))`;
      } else {
        if (feedItems.length === 0) throw new Error('No verifiable news feed sources available');
        const sourcesBrief = feedItems.map((it, i) => `${i+1}. ${it.title}\n   Source: ${it.source_name}\n   URL: ${it.source_url}\n   Date: ${it.pubDate}\n   Summary: ${it.description}\n   Article text excerpt: ${(it.source_text || '').slice(0, 2200)}`).join('\n\n');
        fallbackPrompt = `You are a careful technology news editor for Kiyar Tech (Addis Ababa, Ethiopia).
Write ${target} ORIGINAL short technology article(s) (180-260 words each, 3-4 short paragraphs separated by blank lines) using ONLY the verified sources below. Do NOT invent facts, numbers, quotes, URLs, or events. Paraphrase in your own words; do not copy sentences. Include context from the source article text so each story is substantive, not a thin headline summary. If a source lacks enough detail, skip it and return fewer articles.

Banned/sensitive topics to avoid: ${bannedText}.
Focus: AI, software, startups, Africa tech, product launches, open source, notable tech people/companies.
For each article, use the EXACT source_name and source_url provided below, and set author to "Fuad Nesredin".

VERIFIED SOURCES:
${sourcesBrief}

Return ONLY valid JSON object:
{"articles":[{"title":"...","excerpt":"...","body":"2-4 short paragraphs separated by blank lines (150-300 words total)","category":"AI|Software|Startups|Africa Tech|Product Launches|Open Source|Tech People","tags":["..."],"source_name":"...","source_url":"https://...","sensitive":false}],"skipped":[{"title_or_topic":"...","reason":"..."}]}`;
      }
      g = await geminiGenerate(fallbackPrompt, { wantSearch: false, jsonMode: true });
    }
    run.tokens_estimate += g.tokens || 0;
    run.cost_estimate = estimateCostUSD(run.tokens_estimate);

    const parseLooseJson = (raw) => {
      const cleaned = String(raw || '')
        .replace(/```json\s*/gi, '').replace(/```\s*/g, '')
        .replace(/\\(?!["\\/bfnrtu])/g, '')
        .replace(/,\s*([}\]])/g, '$1')
        .trim();
      try { return JSON.parse(cleaned); } catch {}
      const m = cleaned.match(/[\[{][\s\S]*[\]}]/);
      if (!m) throw new Error('AI returned invalid JSON');
      return JSON.parse(m[0].replace(/\\(?!["\\/bfnrtu])/g, '').replace(/,\s*([}\]])/g, '$1'));
    };
    let parsed = parseLooseJson(g.text);
    if (Array.isArray(parsed)) parsed = { articles: parsed };

    const searched = Array.isArray(parsed.searched) ? parsed.searched : (topic ? [topic] : []);
    run.searched.push(...searched.slice(0,20));
    const skippedIn = Array.isArray(parsed.skipped) ? parsed.skipped : [];
    for (const s of skippedIn.slice(0,30)) run.skipped.push({ title: String(s.title_or_topic || s.title || '').slice(0,200), reason: String(s.reason || 'Skipped').slice(0,300) });

    const candidates = Array.isArray(parsed.articles) ? parsed.articles : [];
    if (candidates.length === 0) run.note += (run.note ? ' | ' : '') + `AI returned 0 candidates (${g.text.slice(0,180).replace(/\s+/g,' ')})`;
    const groundingSources = extractGroundingSources(g.grounding);
    const existing = db.prepare('SELECT id, slug, title, source_url FROM articles ORDER BY id DESC LIMIT 500').all();

    for (const c of candidates) {
      if (run.created_count >= target) break;
      const title = String(c.title || '').trim().slice(0,200);
      const source_url = String(c.source_url || '').trim();
      const source_name = String(c.source_name || '').trim().slice(0,200);
      const body = String(c.body || '').trim();
      const excerpt = String(c.excerpt || '').trim().slice(0,400);
      const category = String(c.category || pickCategory(title + ' ' + body)).slice(0,80);
      const tags = Array.isArray(c.tags) ? c.tags.map(t=>String(t).trim()).filter(Boolean).slice(0,12) : [];
      let sensitive = !!c.sensitive || isSensitiveTopic(`${title} ${body} ${excerpt}`) || isBannedTopic(`${title} ${body} ${excerpt} ${tags.join(' ')}`, banned);

      if (!title || !body) { run.skipped.push({ title: title || '(missing title)', reason: 'Missing title/body' }); continue; }
      const authoredByFuad = !source_url && /^fuad\s+nesredin$/i.test(source_name);
      if (!authoredByFuad) {
        if (!source_url || !/^https?:\/\//i.test(source_url)) { run.skipped.push({ title, reason: 'Missing or invalid source URL' }); continue; }
        if (!source_name) { run.skipped.push({ title, reason: 'Missing source name' }); continue; }
      }
      if (topic && !isRelevantToTopic(topic, `${title} ${body} ${excerpt}`)) { run.skipped.push({ title, reason: 'Off-topic for requested topic' }); continue; }
      if (isBannedTopic(`${title} ${body} ${excerpt} ${tags.join(' ')}`, banned)) { run.skipped.push({ title, reason: 'Matched banned topic' }); continue; }

      // Verify the cited source is reachable and not a private/internal address.
      if (source_url) {
        const verification = await verifySourceUrl(source_url, { requireArticlePath: !grounded });
        if (!verification.ok) { run.skipped.push({ title, reason: `Unverifiable source: ${verification.reason}` }); continue; }
      }

      const norm = normalizeTitle(title);
      const dup = existing.find(e => (e.source_url && source_url && e.source_url === source_url) || titleSimilarity(e.title, title) >= 0.78 || normalizeTitle(e.title) === norm);
      if (dup) { run.skipped.push({ title, reason: `Duplicate of existing article (${dup.slug})` }); continue; }

      const plain = body.replace(/\n{2,}/g,' ').replace(/\s+/g,' ').trim();
      const wordCount = plain.split(' ').filter(Boolean).length;
      let finalBody = body;
      let finalTitle = title;
      let finalExcerpt = excerpt;
      if (wordCount < 150) {
        // Retry once to expand thin drafts without inventing facts.
        try {
          const expandPrompt = `You are a careful technology news editor for Kiyar Tech (Addis Ababa, Ethiopia).
Rewrite the draft below into ONE original, factual technology news article of 180-260 words (3-4 short paragraphs separated by blank lines).
Use ONLY the facts present in the draft and source information. Do not invent names, numbers, quotes, dates, or claims. Do not copy sentences from any source. If there is not enough factual detail to reach 180 words, return {"expandable":false}.
Return ONLY valid JSON: {"expandable":true,"title":"...","excerpt":"...","body":"..."}
Title: ${title}
Source name: ${source_name}
Source URL: ${source_url}
Draft: ${body}
Verified source text: ${(sourceTextByUrl.get(source_url) || '').slice(0, 2200)}`;
          const eg = await geminiGenerate(expandPrompt, { wantSearch: false, jsonMode: true });
          run.tokens_estimate += eg.tokens || 0;
          run.cost_estimate = estimateCostUSD(run.tokens_estimate);
          let ep;
          try { ep = JSON.parse(eg.text); } catch { ep = null; }
          if (ep && ep.expandable !== false && ep.body) {
            finalTitle = String(ep.title || title).trim().slice(0,200);
            finalExcerpt = String(ep.excerpt || excerpt).trim().slice(0,400);
            finalBody = String(ep.body).trim();
          } else {
            run.note += (run.note ? ' | ' : '') + `Expansion declined/invalid (${eg.text.slice(0,120).replace(/\s+/g,' ')})`;
          }
        } catch (e) {
          run.note += (run.note ? ' | ' : '') + `Expansion retry failed: ${String(e?.message || e).slice(0,120)}`;
        }
      }
      const finalPlain = finalBody.replace(/\n{2,}/g,' ').replace(/\s+/g,' ').trim();
      const finalWords = finalPlain.split(' ').filter(Boolean).length;
      if (finalWords < 150 || finalWords > 320) {
        run.skipped.push({ title: finalTitle, reason: `Word count ${finalWords} outside 150-320 after check; skipped thin/oversized article` });
        continue;
      }
      if (isSensitiveTopic(`${finalTitle} ${finalBody} ${finalExcerpt}`) || isBannedTopic(`${finalTitle} ${finalBody} ${finalExcerpt} ${tags.join(' ')}`, banned)) sensitive = true;

      const forceDraft = trigger === 'manual_topic' || trigger === 'regenerate' || !grounded;
      let status = sensitive ? 'needs_review' : (forceDraft ? 'draft' : (settings.mode === 'auto_publish' ? 'published' : 'draft'));
      let published_at = status === 'published' ? new Date().toISOString() : null;
      const slug = uniqueSlug(finalTitle);
      const media = await resolveArticleImage({
        articleId: null,
        title: finalTitle,
        category: category || 'Technology',
        excerpt: finalExcerpt || finalPlain.slice(0, 220),
        concept: finalExcerpt || finalPlain.slice(0, 220),
        sourceUrl: source_url,
        sourceHtml: sourceTextByUrl.get(source_url),
        wantImage,
        uploadDir: UPLOAD_DIR,
        publishedAt: published_at || new Date().toISOString(),
        badge: 'LATEST',
        isBreaking: false,
      });
      // If image was requested but generation failed/skipped, save as draft with a note.
      if (wantImage && !media.cover_image && media.image_note) {
        status = 'draft';
        published_at = null;
        run.note += (run.note ? ' | ' : '') + `Image skipped for "${finalTitle.slice(0,60)}": ${media.image_note}`;
      }
      const article = {
        slug,
        title: finalTitle,
        excerpt: finalExcerpt || finalPlain.slice(0, 220),
        content: toParagraphHtml(finalBody),
        cover_image: media.cover_image,
        image_credit: media.image_credit,
        image_source: media.image_source,
        image_note: media.image_note || '',
        category: category || 'Technology',
        tags: JSON.stringify(tags),
        author: 'Fuad Nesredin',
        source_name: source_name || 'Fuad Nesredin',
        source_url,
        seo_title: finalTitle.slice(0, 70),
        seo_description: (finalExcerpt || finalPlain.slice(0, 155)).slice(0, 160),
        status,
        is_ai: 1,
        ai_model: GEMINI_MODEL,
        ai_topic: topic ? String(topic).slice(0,300) : '',
        published_at,
        scheduled_at: null,
      };
      const err = validateArticle(article);
      if (err) { run.skipped.push({ title: finalTitle, reason: `Validation: ${err}` }); continue; }

      db.prepare(`INSERT INTO articles (slug,title,excerpt,content,cover_image,image_credit,image_source,image_note,category,tags,author,source_name,source_url,seo_title,seo_description,status,is_ai,ai_model,ai_topic,published_at,scheduled_at)
        VALUES (@slug,@title,@excerpt,@content,@cover_image,@image_credit,@image_source,@image_note,@category,@tags,@author,@source_name,@source_url,@seo_title,@seo_description,@status,@is_ai,@ai_model,@ai_topic,@published_at,@scheduled_at)`).run(article);
      existing.push({ id: 0, slug, title: finalTitle, source_url });
      run.created_count += 1;
      run.selected.push({ title: finalTitle, status, source_name, source_url, image_source: media.image_source || 'none', image_note: media.image_note || '' });
    }

    return finish(run.created_count > 0 ? 'completed' : 'completed_empty');
  } catch (e) {
    run.errors.push(String(e?.message || e).slice(0,1000));
    return finish('failed');
  }
}



// Manual topic research
app.post('/api/admin/articles/research', auth, adminLimiter, generateLimiter, async (req, res) => {
  const { topic, includeImage } = req.body || {};
  if (!topic || String(topic).trim().length < 3) return res.status(400).json({ error: 'Topic is required' });
  try {
    const result = await generateArticles({ trigger: 'manual_topic', topic: String(topic).trim().slice(0,300), count: 1, includeImage });
    res.json({ ok: true, run: result });
  } catch (e) {
    res.status(500).json({ error: 'Research failed' });
  }
});

app.post('/api/admin/articles/run-now', auth, adminLimiter, generateLimiter, async (req, res) => {
  try {
    const settings = getSettings();
    const result = await generateArticles({ trigger: 'manual_run', topic: null, count: settings.articlesPerRun, includeImage: req.body?.includeImage });
    res.json({ ok: true, run: result });
  } catch (e) {
    res.status(500).json({ error: 'Run failed' });
  }
});

app.post('/api/admin/articles/:id/regenerate', auth, adminLimiter, generateLimiter, async (req, res) => {
  const existing = getArticleById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const topic = existing.ai_topic || existing.title;
  try {
    const result = await generateArticles({ trigger: 'regenerate', topic: String(topic).slice(0,300), count: 1, includeImage: req.body?.includeImage });
    res.json({ ok: true, run: result, note: 'Regenerated as a new draft/article (original kept).' });
  } catch (e) {
    res.status(500).json({ error: 'Regenerate failed' });
  }
});

app.get('/api/admin/article-runs', auth, adminLimiter, (req, res) => {
  const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 50));
  const rows = db.prepare('SELECT * FROM article_runs ORDER BY id DESC LIMIT ?').all(limit).map(r => ({
    ...r,
    searched: safeJson(r.searched, []),
    selected: safeJson(r.selected, []),
    skipped: safeJson(r.skipped, []),
    errors: safeJson(r.errors, []),
  }));
  res.json({ runs: rows });
});
app.delete('/api/admin/article-runs', auth, adminLimiter, (req, res) => {
  const info = db.prepare('DELETE FROM article_runs').run();
  res.json({ ok: true, deleted: info.changes });
});

// ===================== PUBLIC HTML / SEO =====================
function siteHead({ title, description, canonical, image=`${SITE}/og-image.png`, type='website', noindex=false, jsonLd=null, extra='' }) {
  const robots = noindex ? 'noindex, nofollow' : 'index,follow,max-image-preview:large';
  const ld = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="${robots}" />
<link rel="canonical" href="${esc(canonical)}" />
<meta property="og:type" content="${esc(type)}" />
<meta property="og:site_name" content="Kiyar Tech" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${esc(canonical)}" />
<meta property="og:image" content="${esc(image)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${esc(image)}" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="/brand.css?v=kt2" />
<script>try{var t=localStorage.getItem('kt-theme');document.documentElement.setAttribute('data-theme',t==='light'||t==='dark'?t:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))}catch(e){document.documentElement.setAttribute('data-theme','light')}</script>
${ld}
${extra}
</head>`;
}

const BRAND_SVG = `<svg width="42" height="42" viewBox="0 0 120 120" fill="none" aria-hidden="true"><rect width="120" height="120" rx="28" fill="#2F3A47"/><rect x="30" y="26" width="14" height="68" rx="7" fill="#FFFFFF"/><path d="M50 62L78 34" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round"/><path d="M50 58L84 92" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round"/><circle cx="90" cy="28" r="10" fill="#FF6A13"/></svg>`;

function siteNav() {
  return `<header class="nav nav--scrolled">
  <div class="container nav__inner">
    <a class="nav__brand" href="/" aria-label="Kiyar Tech home">${BRAND_SVG}<span class="nav__brand-name">KIYAR <span class="accent">TECH</span></span></a>
    <nav class="nav__menu" id="navMenu" aria-label="Primary">
      <a class="nav__link" href="/about">About</a>
      <a class="nav__link" href="/services">Services</a>
      <a class="nav__link" href="/work">Work</a>
      <a class="nav__link" href="/insights">Insights</a>
      <a class="nav__cta" href="/contact"><span>Start a project</span><svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" stroke-width="1.5"/></svg></a>
    </nav>
    <div class="nav__actions">
      <button class="theme-toggle" id="themeBtn" type="button" aria-label="Toggle color theme" title="Toggle color theme"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.6"/><path d="M12 2.5V5M12 19V21.5M4.2 4.2L6 6M18 18L19.8 19.8M2.5 12H5M19 12H21.5M4.2 19.8L6 18M18 6L19.8 4.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
      <button class="nav__toggle" id="navToggle" type="button" aria-label="Open menu"><span></span><span></span></button>
    </div>
  </div>
</header>
<script>(function(){var t=document.getElementById('themeBtn');if(t)t.addEventListener('click',function(){var n=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',n);try{localStorage.setItem('kt-theme',n)}catch(e){}});var m=document.getElementById('navToggle'),x=document.getElementById('navMenu');if(m&&x)m.addEventListener('click',function(){x.classList.toggle('is-open');m.classList.toggle('is-open')});})();</script>`;
}
function siteFooter() {
  return `<footer class="footer"><div class="container footer__bottom"><p class="footer__copy">&copy; ${new Date().getFullYear()} Kiyar Tech. All rights reserved.</p><p class="footer__note">Addis Ababa, Ethiopia &bull; Made in Ethiopia</p></div></footer>`;
}

function absoluteImage(cover) {
  if (cover && /^https?:\/\//i.test(cover)) return cover;
  if (cover && cover.startsWith('/')) return `${SITE}${cover}`;
  return `${SITE}/og-image.png`;
}

function videoEmbedHtml(raw='') {
  const url = sanitizeVideoUrl(raw);
  if (!url) return '';
  if (url.startsWith('/uploads/')) {
    return `<div class="news-video"><video src="${esc(url)}" controls preload="metadata" playsinline></video></div>`;
  }
  return `<div class="news-video"><iframe src="${esc(url)}" title="Article video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
}

function renderInsightsListPage({ articles, total, page, limit, category, q }) {
  const categories = ['All','AI','Software','Startups','Africa Tech','Product Launches','Open Source','Tech People'];
  const hasArticles = articles.length > 0;
  const noindex = !hasArticles && page === 1 && !q && !category;
  const title = category ? `${category} Tech News | Kiyar Tech Insights` : 'Tech Insights & News | Kiyar Tech';
  const description = 'Technology news and practical insights from Kiyar Tech. Covering AI, software, startups, Africa tech, product launches, and open source.';
  const canonical = `${SITE}/insights${category ? `?category=${encodeURIComponent(category)}` : (q ? `?q=${encodeURIComponent(q)}` : '')}`;
  const featured = page === 1 && !q && !category ? articles[0] : null;
  const rest = featured ? articles.slice(1) : articles;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const jsonLd = {
    '@context':'https://schema.org',
    '@graph':[
      {'@type':'CollectionPage', name:title, description, url:`${SITE}/insights`, isPartOf:{'@type':'WebSite',name:'Kiyar Tech',url:SITE}},
      {'@type':'BreadcrumbList', itemListElement:[
        {'@type':'ListItem',position:1,name:'Home',item:`${SITE}/`},
        {'@type':'ListItem',position:2,name:'Insights',item:`${SITE}/insights`}
      ]}
    ]
  };
  const catLinks = categories.map(c => {
    const slug = c === 'All' ? '' : c;
    const active = (slug === '' && !category) || (slug.toLowerCase() === String(category||'').toLowerCase());
    const href = slug ? `/insights?category=${encodeURIComponent(slug)}` : '/insights';
    return `<a class="news-chip ${active ? 'is-active' : ''}" href="${href}" ${active ? 'aria-current="page"' : ''}>${esc(c)}</a>`;
  }).join('');
  const searchIcon = `<svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
  const arrowIcon = `<svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const cards = rest.map(a => articleCard(a, false, arrowIcon)).join('');
  const featuredHtml = featured ? articleCard(featured, true, arrowIcon) : '';

  return `${siteHead({ title: `${title} | Kiyar Tech`, description, canonical, noindex, jsonLd })}
<body>
${siteNav()}
<section class="news-hero"><div class="container">
  <p class="section-label"><span>Insights</span></p>
  <h1>Technology news &amp; insights</h1>
  <p class="section-lead">AI, software, startups, Africa tech, product launches, and practical lessons from Kiyar Tech.</p>
  <div class="news-hero__strip"><span><i class="dot"></i><strong>Original reporting &amp; explainers</strong></span><span>·</span><span>Addis Ababa, Ethiopia</span></div>
</div></section>
<main class="section news-list-section"><div class="container">
  <div class="news-controls">
    <form class="news-search" method="GET" action="/insights" role="search">
      <div class="news-search__wrap">${searchIcon}<input type="search" name="q" value="${esc(q||'')}" placeholder="Search articles..." aria-label="Search articles" /></div>
      ${category?`<input type="hidden" name="category" value="${esc(category)}" />`:''}
      ${q?`<a class="btn btn--outline" href="/insights${category?`?category=${encodeURIComponent(category)}`:''}"><span>Clear</span></a>`:''}
      <button class="btn btn--primary" type="submit"><span>Search</span></button>
    </form>
    <div class="news-filters" role="group" aria-label="Filter by category">${catLinks}</div>
  </div>
  ${!hasArticles ? `<div class="news-empty"><div class="news-empty__icon">${searchIcon}</div><h3>${q || category ? 'No matching articles' : 'No published articles yet'}</h3><p>${q || category ? 'Try another search or category.' : 'New technology articles will appear here when they are published.'}</p>${q || category ? `<a class="btn btn--outline" href="/insights"><span>Reset filters</span></a>` : ''}</div>` : `${featuredHtml}${rest.length?`<div class="news-grid">${cards}</div>`:''}`}
  ${totalPages>1?`<nav class="news-pagination" aria-label="Article pages">${page>1?`<a class="btn btn--outline" href="/insights?page=${page-1}${category?`&category=${encodeURIComponent(category)}`:''}${q?`&q=${encodeURIComponent(q)}`:''}"><span>Previous</span></a>`:''}<span>Page ${page} of ${totalPages}</span>${page<totalPages?`<a class="btn btn--outline" href="/insights?page=${page+1}${category?`&category=${encodeURIComponent(category)}`:''}${q?`&q=${encodeURIComponent(q)}`:''}"><span>Next</span></a>`:''}</nav>`:''}
</div></main>
${siteFooter()}
</body></html>`;
}

function articleCard(a, featured=false, arrowIcon='') {
  const cover = sanitizeImageUrl(a.cover_image);
  const badge = featured ? `<span class="post-card__badge">Featured story</span>` : '';
  const media = cover
    ? `<div class="post-card__media"><img src="${esc(cover)}" alt="${esc(a.title)}" loading="lazy" />${badge}</div>`
    : `<div class="post-card__media">${badge}<div style="width:100%;height:100%;display:grid;place-items:center">${BRAND_SVG.replace('width="42" height="42"','width="72" height="72"')}</div></div>`;
  return `<a class="post-card ${featured ? 'post-card--featured' : ''}" href="/insights/${esc(a.slug)}">
    ${media}
    <div class="post-card__body">
      <div class="post-card__meta"><span class="post-card__tag">${esc(a.category||'Technology')}</span><span class="post-card__time">${esc(formatDate(a.published_at||a.created_at))}${a.is_ai?' · AI-assisted':''}</span></div>
      <h3 class="post-card__title">${esc(a.title)}</h3>
      ${a.excerpt?`<p class="post-card__excerpt">${esc(a.excerpt)}</p>`:''}
      <div class="post-card__foot"><span>${esc(featured ? (a.author || 'Fuad Nesredin') : (a.is_ai ? 'AI-assisted' : (a.author || 'Kiyar Tech')))}</span><span class="post-card__link">${featured ? 'Read story' : 'Read article'} ${arrowIcon}</span></div>
    </div>
  </a>`;
}

function formatDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d).slice(0,10);
  return dt.toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric', timeZone:'Africa/Addis_Ababa' });
}

function renderArticlePage(article, related=[]) {
  const title = `${article.seo_title || article.title} | Kiyar Tech`;
  const description = article.seo_description || article.excerpt || stripHtml(article.content).slice(0,160);
  const canonical = `${SITE}/insights/${article.slug}`;
  const image = absoluteImage(article.cover_image);
  const jsonLd = {
    '@context':'https://schema.org',
    '@graph':[
      {
        '@type':'NewsArticle',
        headline: article.title,
        description,
        datePublished: article.published_at || article.created_at,
        dateModified: article.updated_at || article.published_at || article.created_at,
        author: /fuad\s+nesredin/i.test(article.author || '') ? { '@type': 'Person', name: 'Fuad Nesredin' } : { '@type': 'Organization', name: article.author || 'Kiyar Tech', url: SITE },
        publisher: { '@type': 'Organization', name: 'Kiyar Tech', url: SITE, logo: { '@type':'ImageObject', url: `${SITE}/favicon.svg` } },
        mainEntityOfPage: canonical,
        image: [image],
        articleSection: article.category || 'Technology',
        keywords: (article.tags || []).join(', ')
      },
      {
        '@type':'BreadcrumbList',
        itemListElement:[
          {'@type':'ListItem',position:1,name:'Home',item:`${SITE}/`},
          {'@type':'ListItem',position:2,name:'Insights',item:`${SITE}/insights`},
          {'@type':'ListItem',position:3,name:article.title,item:canonical}
        ]
      }
    ]
  };
  const tags = (article.tags||[]).map(t=>`<span class="news-tag">${esc(t)}</span>`).join('');
  const share = encodeURIComponent(canonical);
  const shareText = encodeURIComponent(article.title);
  const cover = sanitizeImageUrl(article.cover_image);
  const coverHtml = cover ? `<figure class="news-cover"><img src="${esc(cover)}" alt="${esc(article.title)}" loading="eager" decoding="async" />${article.image_credit ? `<figcaption>Image: ${esc(article.image_credit)}</figcaption>` : ''}</figure>` : '';
  const arrowIcon = `<svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const category = article.category || 'Technology';
  const author = article.author || 'Fuad Nesredin';
  const callouts = (article.source_url || article.is_ai) ? `<div class="news-callouts">
    ${article.source_url ? `<div class="news-source"><strong>Source</strong><p style="margin:0">Based on reporting from ${esc(article.source_name || 'source')}: <a href="${esc(article.source_url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(article.source_url)}</a></p></div>` : ''}
    ${article.is_ai ? `<div class="news-note"><strong>Editorial disclosure</strong>Written with AI assistance. ${article.source_name ? `Source: ${esc(article.source_name)}.` : ''} Reviewed before publishing when required by Kiyar Tech's editorial settings.</div>` : ''}
  </div>` : '';
  const relatedHtml = related.length ? `<div class="news-related"><div class="news-related__head"><div><p class="section-label"><span>More insights</span></p><h2>Related articles</h2></div><a class="news-back" href="/insights"><span>All insights</span> ${arrowIcon}</a></div><div class="news-grid">${related.map(a => articleCard(a, false, arrowIcon)).join('')}</div></div>` : '';
  return `${siteHead({ title, description, canonical, image, type:'article', jsonLd })}
<body>
${siteNav()}
<section class="news-hero"><div class="container">
  <nav class="news-crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span class="sep">/</span><a href="/insights">Insights</a><span class="sep">/</span><span>${esc(category)}</span></nav>
  <p class="section-label"><span>${esc(category)}</span></p>
  <h1>${esc(article.title)}</h1>
  ${article.excerpt ? `<p class="section-lead">${esc(article.excerpt)}</p>` : ''}
  <div class="news-byline">
    <div class="news-byline__avatar" aria-hidden="true">KT</div>
    <div class="news-byline__text"><span class="news-byline__author">${esc(author)}</span><span class="news-byline__meta">${esc(formatDate(article.published_at || article.created_at))} · Kiyar Tech, Addis Ababa</span></div>
    ${article.is_ai ? '<span class="news-ai-pill">AI-assisted</span>' : ''}
  </div>
</div></section>
<main class="section news-article-shell"><div class="container news-article-inner">
  ${coverHtml}
  ${videoEmbedHtml(article.video_url)}
  <div class="news-body">${article.content}</div>
  ${tags ? `<div class="news-tags">${tags}</div>` : ''}
  ${callouts}
  <div class="news-share">
    <span class="news-share__label">Share</span>
    <a class="btn btn--primary" href="https://twitter.com/intent/tweet?url=${share}&text=${shareText}" target="_blank" rel="noopener noreferrer"><span>Share on X</span></a>
    <a class="btn btn--outline" href="https://www.linkedin.com/sharing/share-offsite/?url=${share}" target="_blank" rel="noopener noreferrer"><span>LinkedIn</span></a>
    <a class="btn btn--outline" href="https://t.me/share/url?url=${share}&text=${shareText}" target="_blank" rel="noopener noreferrer"><span>Telegram</span></a>
    <button type="button" class="btn btn--outline" id="kt-copy-link" data-url="${esc(canonical)}"><span>Copy link</span></button>
  </div>
  ${relatedHtml}
</div></main>
${siteFooter()}
<script>(function(){var b=document.getElementById('kt-copy-link');if(!b)return;b.addEventListener('click',function(){try{navigator.clipboard.writeText(b.getAttribute('data-url'));var s=b.querySelector('span');s.textContent='Link copied';setTimeout(function(){s.textContent='Copy link'},2200)}catch(e){}})})();</script>
</body></html>`;
}


// Public JSON for home/latest
app.get('/api/public/articles', (req, res) => {
  const limit = Math.max(1, Math.min(12, Number(req.query.limit) || 3));
  const rows = db.prepare("SELECT slug,title,excerpt,category,tags,author,source_name,source_url,published_at,created_at,is_ai,cover_image,video_url,image_credit,image_source FROM articles WHERE status='published' ORDER BY datetime(published_at) DESC, id DESC LIMIT ?").all(limit);
  res.json({ articles: rows.map(r => ({...r, tags:safeJson(r.tags,[]), is_ai:!!r.is_ai})) });
});

// Dynamic HTML pages (served via nginx proxy for no-rebuild publishing)
app.get('/insights', (req, res) => {
  const limit = 12;
  const page = Math.max(1, Number(req.query.page) || 1);
  const offset = (page - 1) * limit;
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const where = ["status='published'"];
  const params = [];
  if (category) { where.push('LOWER(category)=LOWER(?)'); params.push(category); }
  if (q) { where.push('(LOWER(title) LIKE ? OR LOWER(excerpt) LIKE ? OR LOWER(tags) LIKE ?)'); params.push(`%${q}%`,`%${q}%`,`%${q}%`); }
  const whereSql = 'WHERE ' + where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) as c FROM articles ${whereSql}`).get(...params).c;
  const rows = db.prepare(`SELECT * FROM articles ${whereSql} ORDER BY datetime(published_at) DESC, id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset).map(rowToArticle);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(renderInsightsListPage({ articles: rows, total, page, limit, category, q }));
});

app.get('/insights/:slug', (req, res) => {
  const row = db.prepare("SELECT * FROM articles WHERE slug=? AND status='published'").get(req.params.slug);
  if (!row) {
    res.status(404).setHeader('Content-Type','text/html; charset=utf-8');
    return res.send(`<!doctype html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><title>Article not found | Kiyar Tech</title><meta name="robots" content="noindex, nofollow"/><link rel="canonical" href="${SITE}/insights"/><link rel="stylesheet" href="/brand.css?v=kt2"/></head><body><main class="section news-article-shell"><div class="container news-article-inner"><p class="section-label"><span>404</span></p><h1>Article not found</h1><p class="section-lead">This article may have been moved or is not published.</p><a class="btn btn--outline" href="/insights" style="margin-top:20px"><span>Back to insights</span></a></div></main></body></html>`);
  }
  const article = rowToArticle(row);
  const related = db.prepare("SELECT * FROM articles WHERE status='published' AND id != ? ORDER BY (CASE WHEN category=? THEN 0 ELSE 1 END), datetime(published_at) DESC LIMIT 3").all(article.id, article.category).map(rowToArticle);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(renderArticlePage(article, related));
});

// Sitemaps / RSS
function getPublishedArticles() {
  return db.prepare("SELECT slug, title, excerpt, published_at, updated_at, created_at, category FROM articles WHERE status='published' ORDER BY datetime(published_at) DESC, id DESC").all();
}

app.get('/sitemap.xml', (_req, res) => {
  const staticUrls = [
    { loc:`${SITE}/`, changefreq:'weekly', priority:'1.0' },
    { loc:`${SITE}/about`, changefreq:'monthly', priority:'0.8' },
    { loc:`${SITE}/services`, changefreq:'monthly', priority:'0.9' },
    { loc:`${SITE}/services/web-development`, changefreq:'monthly', priority:'0.8' },
    { loc:`${SITE}/services/mobile-apps`, changefreq:'monthly', priority:'0.8' },
    { loc:`${SITE}/services/ecommerce`, changefreq:'monthly', priority:'0.8' },
    { loc:`${SITE}/services/custom-systems`, changefreq:'monthly', priority:'0.8' },
    { loc:`${SITE}/work`, changefreq:'weekly', priority:'0.9' },
    { loc:`${SITE}/work/togt-travel`, changefreq:'monthly', priority:'0.7' },
    { loc:`${SITE}/work/meka-tanker`, changefreq:'monthly', priority:'0.7' },
    { loc:`${SITE}/work/togt-travel-app`, changefreq:'monthly', priority:'0.7' },
    { loc:`${SITE}/work/yene-verify`, changefreq:'monthly', priority:'0.7' },
    { loc:`${SITE}/contact`, changefreq:'monthly', priority:'0.8' },
  ];
  const articles = getPublishedArticles();
  if (articles.length > 0) staticUrls.push({ loc:`${SITE}/insights`, changefreq:'daily', priority:'0.8' });
  for (const a of articles) staticUrls.push({ loc:`${SITE}/insights/${a.slug}`, changefreq:'weekly', priority:'0.7', lastmod: (a.updated_at || a.published_at || a.created_at || '').slice(0,10) });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${staticUrls.map(u=>`  <url><loc>${esc(u.loc)}</loc>${u.lastmod?`<lastmod>${esc(u.lastmod)}</lastmod>`:''}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join('\n')}\n</urlset>\n`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(xml);
});

app.get('/news-sitemap.xml', (_req, res) => {
  const articles = getPublishedArticles().slice(0, 1000);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${articles.map(a=>`  <url><loc>${esc(`${SITE}/insights/${a.slug}`)}</loc><news:news><news:publication><news:name>Kiyar Tech</news:name><news:language>en</news:language></news:publication><news:publication_date>${esc((a.published_at || a.created_at || '').replace(' ','T'))}</news:publication_date><news:title>${esc(a.title)}</news:title></news:news></url>`).join('\n')}\n</urlset>\n`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(xml);
});

app.get('/rss.xml', (_req, res) => {
  const articles = getPublishedArticles().slice(0, 50);
  const items = articles.map(a => `    <item>\n      <title>${esc(a.title)}</title>\n      <link>${esc(`${SITE}/insights/${a.slug}`)}</link>\n      <guid>${esc(`${SITE}/insights/${a.slug}`)}</guid>\n      <pubDate>${new Date(a.published_at || a.created_at).toUTCString()}</pubDate>\n      <description>${esc(a.excerpt || '')}</description>\n      <category>${esc(a.category || 'Technology')}</category>\n    </item>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>Kiyar Tech Insights</title>\n    <link>${SITE}/insights</link>\n    <description>Technology news and insights from Kiyar Tech.</description>\n    <language>en</language>\n${items}\n  </channel>\n</rss>\n`;
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.send(xml);
});

// ===================== SCHEDULER =====================
const lastRunMinute = new Set();
function processScheduledArticles() {
  try {
    const due = db.prepare("SELECT id,title,scheduled_at FROM articles WHERE status='scheduled' AND scheduled_at IS NOT NULL").all();
    const now = Date.now();
    for (const a of due) {
      if (Date.parse(a.scheduled_at) > now) continue;
      db.prepare("UPDATE articles SET status='published', published_at=?, updated_at=datetime('now') WHERE id=? AND status='scheduled'").run(new Date().toISOString(), a.id);
      console.log(`[news-scheduler] Published scheduled article ${a.id}`);
    }
  } catch (e) {
    console.error('[news-scheduler] scheduled publish error', e.message);
  }
}
async function schedulerTick() {
  try {
    const settings = getSettings();
    if (!settings.enabled) return;
    const { date, time } = nowInAddis();
    if (!settings.runTimes.includes(time)) return;
    const key = `${date} ${time}`;
    if (lastRunMinute.has(key)) return;
    // also check DB to avoid duplicate after restart
    const existing = db.prepare("SELECT id FROM article_runs WHERE trigger_type='schedule' AND started_at >= datetime('now','-2 minutes') AND note LIKE ?").get(`%slot:${key}%`);
    if (existing) { lastRunMinute.add(key); return; }
    lastRunMinute.add(key);
    console.log(`[news-scheduler] Running scheduled slot ${key} Addis Ababa`);
    // mark note with slot
    const before = db.prepare("SELECT COUNT(*) as c FROM article_runs").get().c;
    await generateArticles({ trigger: 'schedule', topic: null, count: settings.articlesPerRun });
    db.prepare("UPDATE article_runs SET note = CASE WHEN note='' THEN ? ELSE note || ' | ' || ? END WHERE id = (SELECT MAX(id) FROM article_runs)").run(`slot:${key}`, `slot:${key}`);
    // cap lastRunMinute size
    if (lastRunMinute.size > 200) { const first = lastRunMinute.values().next().value; lastRunMinute.delete(first); }
  } catch (e) {
    console.error('[news-scheduler] error', e.message);
  }
}
processScheduledArticles();
setInterval(() => { processScheduledArticles(); schedulerTick(); }, 30 * 1000);

app.listen(PORT, '0.0.0.0', () => console.log(`API listening on ${PORT}`));
