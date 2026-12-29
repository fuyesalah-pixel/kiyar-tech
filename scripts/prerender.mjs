import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
fs.writeFileSync(path.join(dist, 'spa.html'), template); // clean shell for admin/SPA fallback
const { render } = await import(pathToFileURL(path.join(root, 'dist-server/entry-server.js')).href);
const { routeMeta, SITE } = await import(pathToFileURL(path.join(root, 'src/lib/seo.js')).href);

const services = [
  { id: 'web-development', name: 'Web Development', description: 'Kiyar Tech builds fast, responsive websites and web platforms for businesses in Addis Ababa, Ethiopia. Custom design, development, and launch support.', faqs: [
    { q: 'What types of websites does Kiyar Tech build?', a: 'We build business websites, web platforms, landing pages, and custom web systems tailored to your goals and workflow.' },
    { q: 'Do you build websites for businesses in Ethiopia?', a: 'Yes. Kiyar Tech is based in Addis Ababa, Ethiopia and works with businesses locally and internationally.' },
    { q: 'Will my website work well on mobile?', a: 'Yes. We design mobile-first so your site works smoothly on phones, tablets, and desktops.' },
  ]},
  { id: 'mobile-apps', name: 'Mobile Apps', description: 'Kiyar Tech designs and develops mobile apps for businesses in Addis Ababa, Ethiopia. Android apps built for real users with clean UX and reliable performance.', faqs: [
    { q: 'Does Kiyar Tech build Android apps?', a: 'Yes. We build Android applications and can help you prepare for Google Play launch.' },
    { q: 'Can you build an app for my existing business?', a: 'Yes. We can turn your service or workflow into a mobile app that customers can use every day.' },
  ]},
  { id: 'ecommerce', name: 'E-Commerce', description: 'Kiyar Tech builds e-commerce websites for businesses in Ethiopia. Product catalogs, trusted checkout flows, and online stores designed to convert.', faqs: [
    { q: 'Can you build an online store for my business in Ethiopia?', a: 'Yes. We build e-commerce websites that help Ethiopian businesses showcase products and sell online.' },
    { q: 'Will customers be able to use the store on their phones?', a: 'Yes. Every store we build is mobile-friendly and designed for a smooth shopping experience.' },
  ]},
  { id: 'custom-systems', name: 'Custom Systems', description: 'Kiyar Tech builds custom software systems for businesses in Addis Ababa, Ethiopia. Dashboards, verification platforms, and tools built around your workflow.', faqs: [
    { q: 'What is a custom system?', a: 'A custom system is software built for your specific business process, such as a verification platform, dashboard, booking system, or internal tool.' },
    { q: 'Can Kiyar Tech build a system like Yene Verify?', a: 'Yes. We build custom systems tailored to real business needs, including verification and workflow tools.' },
  ]},
];
const projects = [
  { id:'togt-travel', name:'TOGT Travel', category:'Web Platform', description:'A modern travel platform that makes exploring, planning, and booking trips feel effortless. Built for a real IATA-accredited agency serving travelers with Umrah, international tours, and visa services.', image:'/images/projects/togt-cover.png' },
  { id:'meka-tanker', name:'Meka Tanker', category:'E-Commerce', description:'A bold e-commerce experience for a tanker water supply brand - designed to make ordering simple and build trust with every customer interaction.', image:'/images/projects/meka-cover.png' },
  { id:'togt-travel-app', name:'TOGT Travel App', category:'Mobile App', description:'The TOGT travel experience in your pocket. A mobile app that lets customers explore packages, manage bookings, and stay connected on the go.', image:'/images/projects/togt-app-cover.jpg' },
  { id:'yene-verify', name:'Yene Verify', category:'Web & Verification System', description:'A real-time payment verification platform that helps Ethiopian businesses confirm bank and Telebirr transfers instantly - with a clear, auditable verdict every time.', image:'/images/projects/yene-verify-cover.png' },
];

function jsonLdFor(route) {
  if (route.startsWith('/services/')) {
    const id = route.split('/').pop();
    const s = services.find(x => x.id === id);
    if (!s) return null;
    return {
      '@context':'https://schema.org',
      '@graph':[
        { '@type':'Service', name:s.name, serviceType:s.name, provider:{'@type':'Organization',name:'Kiyar Tech',url:SITE}, areaServed:{'@type':'Country',name:'Ethiopia'}, url:`${SITE}/services/${s.id}`, description:s.description },
        { '@type':'BreadcrumbList', itemListElement:[
          { '@type':'ListItem', position:1, name:'Home', item:`${SITE}/` },
          { '@type':'ListItem', position:2, name:'Services', item:`${SITE}/services` },
          { '@type':'ListItem', position:3, name:s.name, item:`${SITE}/services/${s.id}` },
        ]},
        { '@type':'FAQPage', mainEntity: s.faqs.map(f => ({ '@type':'Question', name:f.q, acceptedAnswer:{ '@type':'Answer', text:f.a } })) }
      ]
    };
  }
  if (route.startsWith('/work/')) {
    const id = route.split('/').pop();
    const p = projects.find(x => x.id === id);
    if (!p) return null;
    const url = `${SITE}/work/${p.id}`;
    return {
      '@context':'https://schema.org',
      '@graph':[
        { '@type':'CreativeWork', name:p.name, description:p.description, url, image: p.image ? `${SITE}${p.image}` : undefined, creator:{'@type':'Organization',name:'Kiyar Tech',url:SITE}, about:p.category },
        { '@type':'BreadcrumbList', itemListElement:[
          { '@type':'ListItem', position:1, name:'Home', item:`${SITE}/` },
          { '@type':'ListItem', position:2, name:'Work', item:`${SITE}/work` },
          { '@type':'ListItem', position:3, name:p.name, item:url },
        ]}
      ]
    };
  }
  if (route === '/about') {
    return { '@context':'https://schema.org', '@type':'AboutPage', name:'About Kiyar Tech', url:`${SITE}/about`, about:{'@type':'Organization',name:'Kiyar Tech',url:SITE} };
  }
  if (route === '/contact') {
    return { '@context':'https://schema.org', '@type':'ContactPage', name:'Contact Kiyar Tech', url:`${SITE}/contact`, about:{'@type':'Organization',name:'Kiyar Tech',url:SITE} };
  }
  return null;
}

const routes = Object.keys(routeMeta);

function escapeHtml(s='') { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function inject(html, route, appHtml) {
  const meta = routeMeta[route] || routeMeta['/'];
  const url = SITE + (route === '/' ? '/' : route);
  const title = meta.title;
  const desc = meta.description;
  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  out = out.replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(desc)}" />`);
  out = out.replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`);
  out = out.replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(title)}" />`);
  out = out.replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(desc)}" />`);
  out = out.replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`);
  out = out.replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  out = out.replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${escapeHtml(desc)}" />`);
  if (meta.noindex) {
    out = out.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, nofollow" />');
  }
  const extra = jsonLdFor(route);
  if (extra) {
    out = out.replace('</head>', `<script type="application/ld+json" id="route-jsonld">${JSON.stringify(extra)}</script>\n</head>`);
  }
  out = out.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
  return out;
}

for (const route of routes) {
  const appHtml = render(route);
  const html = inject(template, route, appHtml);
  const outDir = route === '/' ? dist : path.join(dist, route);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  console.log('prerendered', route);
}

const notFoundHtml = inject(template, '/404', render('/this-page-does-not-exist')).replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, nofollow" />');
fs.writeFileSync(path.join(dist, '404.html'), notFoundHtml);
console.log('prerendered 404');

// Shared CSS bundle for server-rendered /insights pages so their colors,
// typography and navigation match the React app exactly on reload.
const brandCss = ['src/index.css', 'src/App.css', 'src/news.css']
  .map(f => fs.readFileSync(path.join(root, f), 'utf8'))
  .join('\n/* --- next stylesheet --- */\n');
fs.writeFileSync(path.join(dist, 'brand.css'), brandCss);
console.log('built brand.css');
