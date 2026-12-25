import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import Database from 'better-sqlite3';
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
`);

const defaultProjects = [
  {
    id: 'togt-travel',
    name: 'TOGT Travel',
    category: 'Web Platform',
    industry: 'Travel & Tourism',
    description: 'A full-service travel platform for an IATA-accredited agency in Addis Ababa. It brings flight booking, Umrah packages, domestic and international tours, visa processing, and customer support into one seamless digital experience.',
    url: 'https://travel.togttrading.com/en',
    cta: 'Visit website',
    image: '/images/togt-travel-web.png',
    logo: '/images/togt-logo.jpeg',
    case_study: {
      headline: 'A complete digital home for a modern travel agency',
      problem: 'TOGT Tour & Travel needed one trusted place where customers could discover services, book flights, explore Umrah and tour packages, and request visa support without confusion or back-and-forth.',
      solution: 'We designed and built a full travel platform that brings ticketing, Umrah, tours, visa processing, and customer inquiries into one clear, easy-to-use experience. The website presents services professionally and guides users to action.',
      features: ['Flight booking flow and ticket office section','Umrah, domestic, foreign, and custom travel packages','Visa processing and smart request form','Mobile app promotion and support contact points','Responsive, multilingual-ready user experience'],
      results: ['A professional online presence for an IATA-accredited agency','Customers can understand services and submit requests faster','One platform connecting web, mobile, and travel services']
    },
    sort_order: 1
  },
  {
    id: 'meka-tanker',
    name: 'Meka Tanker',
    category: 'E-Commerce',
    industry: 'Water Storage',
    description: 'A modern e-commerce website for Meka Water Tanker - built to showcase products with clarity and trust, and to give customers a smooth, confident shopping experience.',
    url: 'https://mekatanker.shop/',
    cta: 'Visit website',
    image: '/images/meka-tanker-web.png',
    logo: '/images/meka-tanker-logo.png',
    case_study: {
      headline: 'A clean digital storefront for a trusted product brand',
      problem: 'Meka Tanker needed a modern online presence that shows product quality clearly and makes it easy for customers to learn about the brand and take action.',
      solution: 'We built a clean e-commerce website focused on clarity, trust, and product presentation. The design highlights the brand and gives customers a smooth path from discovery to contact/purchase.',
      features: ['Brand-focused product presentation','Clear calls to action for customers','Mobile-friendly shopping experience','Trust-building visual layout','Fast, simple navigation'],
      results: ['Stronger online brand presence','A professional storefront customers can trust','Easier product discovery and customer engagement']
    },
    sort_order: 2
  },
  {
    id: 'togt-travel-app',
    name: 'TOGT Travel App',
    category: 'Mobile App',
    industry: 'Android',
    description: 'The mobile companion for TOGT Tour & Travel. Travelers can book flights, manage Umrah packages, track requests, chat with support, and access travel essentials like prayer times and Qibla direction - all from their phone.',
    url: 'https://play.google.com/store/apps/details?id=com.togt.travel',
    cta: 'View on Google Play',
    image: '/images/togt-app.jpg',
    logo: '/images/togt-logo.jpeg',
    case_study: {
      headline: 'Travel services in your pocket',
      problem: 'Travel customers needed a simple way to access TOGT services on mobile - from booking and requests to travel essentials - without relying only on calls or office visits.',
      solution: 'We built the TOGT Travel mobile app to bring key travel services into one convenient experience. Users can manage travel needs, track requests, and access helpful tools on the go.',
      features: ['Flight and travel service access','Umrah package management and requests','Visa and support workflows','Travel essentials (prayer times, Qibla, reminders)','Real-time tracking and in-app communication'],
      results: ['Easier access to travel services for customers','Better mobile experience for bookings and requests','A stronger digital ecosystem alongside the web platform']
    },
    sort_order: 3
  },
  {
    id: 'yene-verify',
    name: 'Yene Verify',
    category: 'Web & Verification System',
    industry: 'Fintech / Business Tools',
    description: 'A payment verification platform for Ethiopian businesses. Yene Verify checks receipts against official bank records (CBE, Telebirr, Awash, Dashen, Abyssinia, M-Pesa, Zemen) and returns a clear verdict with a permanent audit trail.',
    url: 'https://verify.togttrading.com/',
    cta: 'Visit website',
    image: '/images/yene-verify-web.png',
    logo: '/images/yene-verify-logo.svg',
    case_study: {
      headline: 'Fast payment verification for real businesses',
      problem: 'Businesses were losing time and money to fake or reused payment screenshots. Manual checking was slow, stressful, and hard to prove later.',
      solution: 'We built Yene Verify to make payment confirmation simple and reliable. The system reads receipt details, checks them against official bank records, and returns a clear verdict with an audit trail.',
      features: ['Receipt capture and automatic detail extraction','Verification against Ethiopian bank/wallet records','Clear verdicts: Verified, Fake, Duplicate, Needs Review','Duplicate detection and audit trail','Business-ready workflow for staff and branches'],
      results: ['Faster payment decisions at the counter','Reduced risk from fake or reused receipts','A practical tool built for Ethiopian business workflows']
    },
    sort_order: 4
  }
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

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: 'Invalid token' }); }
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/auth/login', (req, res) => {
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
app.get('/api/admin/projects', auth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM projects ORDER BY sort_order ASC, created_at ASC').all();
  res.json({ projects: rows.map(rowToProject) });
});

function slugify(s) {
  return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'project';
}

app.post('/api/projects', auth, (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Name is required' });
  let id = slugify(b.id || b.name);
  const exists = db.prepare('SELECT 1 FROM projects WHERE id = ?').get(id);
  if (exists) id = id + '-' + crypto.randomBytes(2).toString('hex');
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order),0) as m FROM projects').get().m;
  const project = {
    id,
    name: b.name || '',
    category: b.category || '',
    industry: b.industry || '',
    description: b.description || '',
    url: b.url || '',
    cta: b.cta || 'Visit website',
    image: b.image || '',
    logo: b.logo || '',
    case_study: JSON.stringify(b.case_study || b.caseStudy || { headline:'', problem:'', solution:'', features:[], results:[] }),
    sort_order: Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : maxOrder + 1,
    published: b.published === false ? 0 : 1,
  };
  db.prepare(`INSERT INTO projects (id,name,category,industry,description,url,cta,image,logo,case_study,sort_order,published) VALUES (@id,@name,@category,@industry,@description,@url,@cta,@image,@logo,@case_study,@sort_order,@published)`).run(project);
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  res.json({ ok: true, project: rowToProject(row) });
});

app.put('/api/projects/:id', auth, (req, res) => {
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

app.delete('/api/projects/:id', auth, (req, res) => {
  const info = db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// Contact requests
app.post('/api/contact', (req, res) => {
  const { name, contact, service, message, source } = req.body || {};
  if (!name || !contact || !service || !message) {
    return res.status(400).json({ ok: false, error: 'Missing required fields' });
  }
  const info = db.prepare(`INSERT INTO requests (name, contact, service, message, source) VALUES (?,?,?,?,?)`).run(String(name).slice(0,200), String(contact).slice(0,300), String(service).slice(0,100), String(message).slice(0,5000), String(source || '').slice(0,100));
  res.json({ ok: true, id: info.lastInsertRowid });
});

app.get('/api/requests', auth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM requests ORDER BY created_at DESC').all();
  res.json({ requests: rows });
});

app.patch('/api/requests/:id', auth, (req, res) => {
  const existing = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const b = req.body || {};
  const status = b.status ?? existing.status;
  const notes = b.notes ?? existing.notes;
  db.prepare(`UPDATE requests SET status=?, notes=?, updated_at=datetime('now') WHERE id=?`).run(String(status), String(notes), req.params.id);
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  res.json({ ok: true, request: row });
});

app.delete('/api/requests/:id', auth, (req, res) => {
  const info = db.prepare('DELETE FROM requests WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

app.get('/api/stats', auth, (_req, res) => {
  const projects = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
  const published = db.prepare('SELECT COUNT(*) as c FROM projects WHERE published=1').get().c;
  const requests = db.prepare('SELECT COUNT(*) as c FROM requests').get().c;
  const newRequests = db.prepare("SELECT COUNT(*) as c FROM requests WHERE status='new'").get().c;
  res.json({ stats: { projects, published, requests, newRequests } });
});

app.listen(PORT, '0.0.0.0', () => console.log(`API listening on ${PORT}`));
