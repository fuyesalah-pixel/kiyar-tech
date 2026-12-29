import { useEffect, useRef, useState } from 'react'
import { api, setToken, hasToken } from '../lib/api'
import '../admin.css'

const emptyProject = {
  name: '', category: 'Web Platform', industry: '', description: '', url: '', cta: 'Visit website',
  image: '', logo: '', published: true, sort_order: 0,
  case_study: { headline: '', problem: '', solution: '', features: [''], results: [''] }
}
const emptyArticle = {
  title:'', slug:'', excerpt:'', content:'', cover_image:'', video_url:'', image_credit:'', image_source:'',
  category:'AI', tags:'', author:'Fuad Nesredin', source_name:'', source_url:'', seo_title:'', seo_description:'',
  status:'draft', is_ai:false, scheduled_at:''
}

const ICONS = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  news: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h6M7 12h10M7 16h10"/></>,
  spark: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z"/></>,
  sliders: <><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="var(--surface)"/><circle cx="15" cy="12" r="2" fill="var(--surface)"/><circle cx="10" cy="17" r="2" fill="var(--surface)"/></>,
  log: <><path d="M8 4h9a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2h1z"/><path d="M9 9h6M9 13h6M9 17h4"/></>,
  folder: <><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></>,
  inbox: <><path d="M4 5h16v12H4z"/><path d="M4 12h4l2 2h4l2-2h4"/></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
  close: <><path d="M5 5l14 14M19 5L5 19"/></>,
  logout: <><path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4"/><path d="M15 8l4 4-4 4M19 12H9"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
  moon: <><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/></>,
  check: <><path d="M4 12l5 5L20 6"/></>,
  alert: <><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></>,
  external: <><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
}
function I({ name, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
}

function normalizeProject(p) {
  const cs = p.caseStudy || p.case_study || {}
  return {
    ...emptyProject, ...p,
    case_study: {
      headline: cs.headline || '', problem: cs.problem || '', solution: cs.solution || '',
      features: (cs.features && cs.features.length ? cs.features : ['']),
      results: (cs.results && cs.results.length ? cs.results : ['']),
    }
  }
}

function statusBadge(status) {
  const map = { published: 'Published', draft: 'Draft', needs_review: 'Needs review', scheduled: 'Scheduled' }
  return <span className={`adm-badge adm-badge--${status || 'draft'}`}>{map[status] || status || 'Draft'}</span>
}
function fmtDate(d) {
  if (!d) return ''
  const dt = new Date(d)
  return Number.isNaN(dt.getTime()) ? String(d).slice(0,16) : dt.toLocaleString('en-US', { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' })
}
function replyLink(r) {
  const c = (r.contact || '').trim()
  const subject = encodeURIComponent(`Re: Your inquiry to Kiyar Tech (${r.service})`)
  const body = encodeURIComponent(`Hi ${r.name},\n\nThank you for reaching out to Kiyar Tech.\n\n`)
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)) return `mailto:${c}?subject=${subject}&body=${body}`
  const digits = c.replace(/[^\d]/g, '')
  if (digits.length >= 9) return `https://wa.me/${digits.startsWith('251') ? digits : '251' + digits.replace(/^0/, '')}?text=${encodeURIComponent('Hi ' + r.name + ', thank you for reaching out to Kiyar Tech.')}`
  return `mailto:fuadnesredinhiyar@gmail.com?subject=${subject}&body=${body}`
}

const NAV = [
  { id: 'overview', label: 'Overview', icon: 'grid', sub: 'A quick look at everything' },
  { id: 'news', label: 'Insights & AI', icon: 'news', sub: 'Articles, generator, settings, log' },
  { id: 'projects', label: 'Projects', icon: 'folder', sub: 'Portfolio & case studies' },
  { id: 'requests', label: 'Requests', icon: 'inbox', sub: 'Contact form leads' },
]
const NEWS_TABS = [
  { id: 'articles', label: 'Articles' },
  { id: 'studio', label: 'AI Studio' },
  { id: 'settings', label: 'Settings' },
  { id: 'runs', label: 'Run log' },
]

export default function Admin() {
  const [authed, setAuthed] = useState(false)
  const [checking, setChecking] = useState(true)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [tab, setTab] = useState('overview')
  const [newsTab, setNewsTab] = useState('articles')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [theme, setTheme] = useState('light')

  const [stats, setStats] = useState(null)
  const [projects, setProjects] = useState([])
  const [requests, setRequests] = useState([])
  const [articles, setArticles] = useState([])
  const [newsSettings, setNewsSettings] = useState(null)
  const [runs, setRuns] = useState([])

  const [articleFilter, setArticleFilter] = useState({ status:'', type:'', q:'' })
  const [topic, setTopic] = useState('')
  const [includeImage, setIncludeImage] = useState(true)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [busy, setBusy] = useState('')

  const [editor, setEditor] = useState(null) // { kind:'article'|'project', mode:'new'|'edit', id? }
  const [form, setForm] = useState(emptyProject)
  const [aForm, setAForm] = useState(emptyArticle)
  const [confirmState, setConfirmState] = useState(null)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  function notify(text, type = 'success') {
    clearTimeout(toastTimer.current)
    setToast({ text, type })
    toastTimer.current = setTimeout(() => setToast(null), 4500)
  }
  const fail = (e) => notify(e?.message || 'Something went wrong', 'error')

  useEffect(() => {
    setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light')
    if (!hasToken()) { setChecking(false); return }
    api.me().then(() => setAuthed(true)).catch(() => setToken('')).finally(() => setChecking(false))
  }, [])

  useEffect(() => {
    const onKey = e => {
      if (e.key !== 'Escape') return
      if (confirmState) setConfirmState(null)
      else if (editor) setEditor(null)
      else setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirmState, editor])

  useEffect(() => {
    const lock = !!(editor || confirmState || drawerOpen)
    document.body.classList.toggle('nav-open', lock)
    return () => document.body.classList.remove('nav-open')
  }, [editor, confirmState, drawerOpen])

  async function loadNews(filters = articleFilter) {
    const a = await api.adminArticles(filters)
    const ns = await api.getNewsSettings()
    const ru = await api.getArticleRuns()
    setArticles(a.articles || [])
    setNewsSettings(ns.settings ? {
      ...ns.settings,
      runTimesText: (ns.settings.runTimes || []).join(', '),
      bannedTopicsText: (ns.settings.bannedTopics || []).join('\n')
    } : null)
    setRuns(ru.runs || [])
    if (ns.settings) setIncludeImage(ns.settings.generateImages !== false)
  }
  async function loadAll(filters = articleFilter) {
    try {
      const [s, p, r] = await Promise.all([api.stats(), api.adminProjects(), api.getRequests()])
      setStats(s.stats); setProjects(p.projects || []); setRequests(r.requests || [])
      await loadNews(filters)
    } catch (e) { fail(e) }
  }
  useEffect(() => { if (authed) loadAll() }, [authed])
  useEffect(() => { if (authed) loadNews(articleFilter).catch(fail) }, [articleFilter])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.setAttribute('data-theme', next)
    try { localStorage.setItem('kt-theme', next) } catch {}
  }
  function go(t) {
    setTab(t); setDrawerOpen(false)
    if (t === 'news') setNewsTab('articles')
  }

  async function login(e) {
    e.preventDefault(); setBusy('login')
    try { const d = await api.login(password); setToken(d.token); setAuthed(true); setPassword('') }
    catch (e) { fail(e) }
    finally { setBusy('') }
  }
  function logout() { setToken(''); setAuthed(false); setStats(null); setProjects([]); setRequests([]); setArticles([]); setRuns([]) }

  /* ---------- Projects ---------- */
  function openNewProject() { setForm(normalizeProject(emptyProject)); setEditor({ kind:'project', mode:'new' }) }
  function openEditProject(p) { setForm(normalizeProject(p)); setEditor({ kind:'project', mode:'edit', id:p.id }) }
  function setField(k, v) { setForm(f => ({ ...f, [k]: v })) }
  function setCS(k, v) { setForm(f => ({ ...f, case_study: { ...f.case_study, [k]: v } })) }
  function setListField(which, idx, val) {
    setForm(f => { const arr = [...(f.case_study[which] || [])]; arr[idx] = val; return { ...f, case_study: { ...f.case_study, [which]: arr } } })
  }
  function addListItem(which) { setForm(f => ({ ...f, case_study: { ...f.case_study, [which]: [...(f.case_study[which]||[]), ''] } })) }
  function removeListItem(which, idx) { setForm(f => ({ ...f, case_study: { ...f.case_study, [which]: (f.case_study[which]||[]).filter((_,i)=>i!==idx) } })) }
  async function saveProject(e) {
    e.preventDefault(); setBusy('project')
    try {
      const payload = { ...form, case_study: { ...form.case_study, features: form.case_study.features.filter(Boolean), results: form.case_study.results.filter(Boolean) } }
      if (editor.mode === 'new') await api.createProject(payload)
      else await api.updateProject(editor.id, payload)
      setEditor(null); notify('Project saved.'); await loadAll()
    } catch (e) { fail(e) } finally { setBusy('') }
  }
  function deleteProject(id) {
    setConfirmState({ title:'Delete project?', message:'This project and its case study will be removed from the website.', confirm:'Delete', action: async () => { await api.deleteProject(id); notify('Project deleted.'); await loadAll() } })
  }

  /* ---------- Requests ---------- */
  async function setRequestStatus(id, status) { try { await api.updateRequest(id, { status }); await loadAll() } catch (e) { fail(e) } }
  async function saveNotes(id, notes) { try { await api.updateRequest(id, { notes }); notify('Notes saved.'); await loadAll() } catch (e) { fail(e) } }
  function deleteRequest(id) {
    setConfirmState({ title:'Delete request?', message:'This contact submission will be permanently removed.', confirm:'Delete', action: async () => { await api.deleteRequest(id); notify('Request deleted.'); await loadAll() } })
  }

  /* ---------- Articles ---------- */
  function openNewArticle() { setAForm({ ...emptyArticle }); setEditor({ kind:'article', mode:'new' }) }
  function openEditArticle(a) { setAForm({ ...emptyArticle, ...a, tags: Array.isArray(a.tags) ? a.tags.join(', ') : (a.tags || '') }); setEditor({ kind:'article', mode:'edit', id:a.id }) }
  function setAF(k,v){ setAForm(f=>({...f,[k]:v})) }
  async function saveArticle(e) {
    e.preventDefault(); setBusy('article')
    try {
      const payload = { ...aForm, tags: String(aForm.tags||'').split(',').map(s=>s.trim()).filter(Boolean) }
      if (editor.mode === 'new') await api.createArticle(payload)
      else await api.updateArticle(editor.id, payload)
      setEditor(null); notify('Article saved.'); await loadAll()
    } catch(e){ fail(e) } finally { setBusy('') }
  }
  function deleteArticle(id) {
    setConfirmState({ title:'Delete article?', message:'This article and its cover will be removed. This cannot be undone.', confirm:'Delete', action: async () => { await api.deleteArticle(id); notify('Article deleted.'); await loadAll() } })
  }
  async function publishArticle(id, status) { try { await api.updateArticle(id, { status }); notify(status === 'published' ? 'Article published.' : 'Article moved to draft.'); await loadAll() } catch(e){ fail(e) } }
  async function uploadCoverFile(file) {
    if (!file) return
    if (file.size > 8 * 1024 * 1024) { notify('Image must be under 8 MB.', 'error'); return }
    setUploadingCover(true)
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Could not read file'))
        reader.readAsDataURL(file)
      })
      const r = await api.uploadImage(dataUrl)
      setAF('cover_image', r.url); setAF('image_source', 'manual')
      notify('Cover image uploaded.')
    } catch (e) { fail(e) } finally { setUploadingCover(false) }
  }

  /* ---------- AI news ---------- */
  async function runNow() {
    setBusy('run')
    try { const r = await api.runNewsNow(includeImage); notify(`AI run finished: ${r.run?.status || 'done'} (${r.run?.created_count || 0} created${includeImage ? ', with images' : ''}).`); await loadAll() }
    catch(e){ fail(e) } finally { setBusy('') }
  }
  async function researchTopic(e) {
    e.preventDefault(); if (!topic.trim()) return
    setBusy('research')
    try { const r = await api.researchArticle(topic.trim(), includeImage); notify(`Research finished: ${r.run?.status || 'done'} (${r.run?.created_count || 0} created${includeImage ? ', with image' : ''}).`); setTopic(''); await loadAll() }
    catch(e){ fail(e) } finally { setBusy('') }
  }
  async function regenerate(id) {
    setBusy('regen-'+id)
    try { await api.regenerateArticle(id, includeImage); notify('Regenerated as a new draft/article.'); await loadAll() }
    catch(e){ fail(e) } finally { setBusy('') }
  }
  async function saveSettings(e) {
    e.preventDefault(); setBusy('settings')
    try {
      const payload = { ...newsSettings, runsPerDay:Number(newsSettings.runsPerDay), articlesPerRun:Number(newsSettings.articlesPerRun), dailyCap:Number(newsSettings.dailyCap), runTimes: String(newsSettings.runTimesText||'').split(',').map(s=>s.trim()).filter(Boolean), bannedTopics: String(newsSettings.bannedTopicsText||'').split('\n').map(s=>s.trim()).filter(Boolean) }
      const r = await api.saveNewsSettings(payload)
      setNewsSettings({ ...r.settings, runTimesText:(r.settings.runTimes||[]).join(', '), bannedTopicsText:(r.settings.bannedTopics||[]).join('\n') })
      notify('Settings saved.')
    } catch(e){ fail(e) } finally { setBusy('') }
  }
  function clearRuns() {
    setConfirmState({ title:'Clear AI run log?', message:'All run history will be deleted. Your articles will not be affected.', confirm:'Clear log', action: async () => { await api.clearArticleRuns(); notify('Run log cleared.'); await loadNews() } })
  }
  async function bulk(action) {
    const ids = articles.filter(a=>a._sel).map(a=>a.id)
    if (!ids.length) { notify('Select articles first.', 'error'); return }
    if (action === 'delete') {
      setConfirmState({ title:'Delete selected articles?', message:`${ids.length} article(s) will be permanently removed.`, confirm:'Delete', action: async () => { await api.bulkArticles({ ids, action }); notify('Articles deleted.'); await loadAll() } })
      return
    }
    try { await api.bulkArticles({ ids, action }); notify('Articles updated.'); await loadAll() } catch(e){ fail(e) }
  }
  function toggleSel(id){ setArticles(list=>list.map(a=>a.id===id?{...a,_sel:!a._sel}:a)) }
  function toggleAll(checked){ setArticles(list=>list.map(a=>({...a,_sel:checked}))) }
  async function runConfirm(action) {
    try { await action(); setConfirmState(null) } catch(e){ fail(e) }
  }

  const newCount = requests.filter(r => r.status === 'new').length
  const publishedCount = (stats?.publishedArticles ?? articles.filter(a => a.status === 'published').length)
  const selectedCount = articles.filter(a => a._sel).length
  const activeNav = NAV.find(n => n.id === tab) || NAV[0]

  if (checking) return <div className="adm-login"><p style={{ color:'var(--ink-muted)' }}>Loading dashboard...</p></div>

  /* ---------- Login ---------- */
  if (!authed) return (
    <div className="adm-login">
      <div className="adm-login__card">
        <div className="adm-login__brand">
          <svg width="42" height="42" viewBox="0 0 120 120" fill="none" aria-hidden="true"><rect width="120" height="120" rx="28" fill="#2F3A47"/><rect x="30" y="26" width="14" height="68" rx="7" fill="#FFFFFF"/><path d="M50 62L78 34" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round"/><path d="M50 58L84 92" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round"/><circle cx="90" cy="28" r="10" fill="#FF6A13"/></svg>
          <span>KIYAR <span className="accent">TECH</span></span>
        </div>
        <div>
          <h1 className="adm-login__title">Admin dashboard</h1>
          <p className="adm-login__sub">Sign in to manage insights, AI news, projects, and customer requests.</p>
        </div>
        <form className="adm-login__form" onSubmit={login}>
          <label className="field">
            <span className="field__label">Admin password</span>
            <div className="adm-password">
              <input className="field__input" type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" autoComplete="current-password" required />
              <button type="button" className="adm-password__toggle" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <I name="close" size={16}/> : <I name="eye" size={16}/>}</button>
            </div>
          </label>
          <button className="btn btn--primary" type="submit" disabled={busy==='login'}>{busy==='login' ? 'Signing in...' : 'Sign in'}</button>
        </form>
        <div className="adm-login__foot">Private area · Kiyar Tech, Addis Ababa, Ethiopia</div>
      </div>
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  )

  const sidebar = (drawer = false) => (
    <aside className={`adm-sidebar ${drawer ? 'is-drawer is-open' : ''}`} aria-label="Admin navigation">
      {drawer && <button className="adm-sidebar__close" type="button" onClick={() => setDrawerOpen(false)} aria-label="Close menu"><I name="close" /></button>}
      <div className="adm-sidebar__brand">
        <svg width="36" height="36" viewBox="0 0 120 120" fill="none" aria-hidden="true"><rect width="120" height="120" rx="28" fill="#2F3A47"/><rect x="30" y="26" width="14" height="68" rx="7" fill="#FFFFFF"/><path d="M50 62L78 34" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round"/><path d="M50 58L84 92" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round"/><circle cx="90" cy="28" r="10" fill="#FF6A13"/></svg>
        <div><strong>KIYAR TECH</strong><small>CONTROL CENTER</small></div>
      </div>
      <nav className="adm-nav">
        {NAV.map(n => (
          <button key={n.id} type="button" className={`adm-nav__item ${tab===n.id ? 'is-active' : ''}`} onClick={() => go(n.id)} aria-current={tab===n.id ? 'page' : undefined}>
            <I name={n.icon} /> <span>{n.label}</span>
            {n.id === 'requests' && newCount > 0 && <span className="adm-nav__count">{newCount}</span>}
          </button>
        ))}
      </nav>
      <div className="adm-sidebar__foot">
        <div className="adm-status">
          <div className="adm-status__row"><span>AI writer</span><span className="adm-status__val"><i className={`adm-dot ${newsSettings?.enabled ? 'adm-dot--on' : 'adm-dot--off'}`} />{newsSettings?.enabled ? 'Enabled' : 'Paused'}</span></div>
          <div className="adm-status__row"><span>Publishing</span><span className="adm-status__val">{newsSettings?.mode === 'auto_publish' ? 'Auto' : 'Draft'}</span></div>
          <div className="adm-status__row"><span>Run times</span><span className="adm-status__val">{newsSettings?.runTimes?.length ? `${newsSettings.runTimes.length}x/day` : '-'}</span></div>
        </div>
        <button type="button" className="adm-nav__item" onClick={logout}><I name="logout" /> <span>Log out</span></button>
      </div>
    </aside>
  )

  return (
    <div className="adm">
      {drawerOpen && <div className="adm-drawer-backdrop" onClick={() => setDrawerOpen(false)} />}
      {drawerOpen && sidebar(true)}

      <div className="adm-shell">
        {sidebar(false)}
        <div className="adm-main">
          <div className="adm-mobilebar">
            <button type="button" className="adm-icon-btn" onClick={() => setDrawerOpen(true)} aria-label="Open menu"><I name="menu" /></button>
            <div className="adm-mobilebar__brand"><svg width="26" height="26" viewBox="0 0 120 120" fill="none" aria-hidden="true"><rect width="120" height="120" rx="28" fill="#2F3A47"/><rect x="30" y="26" width="14" height="68" rx="7" fill="#FFFFFF"/><path d="M50 62L78 34" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round"/><path d="M50 58L84 92" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round"/><circle cx="90" cy="28" r="10" fill="#FF6A13"/></svg><span>KIYAR <span className="accent">TECH</span></span></div>
            <div className="adm-mobilebar__spacer" />
            <span style={{ fontSize:'0.8rem', fontWeight:800 }}>{activeNav.label}</span>
            <button type="button" className="adm-icon-btn" onClick={toggleTheme} aria-label="Toggle theme">{theme === 'dark' ? <I name="sun" size={17}/> : <I name="moon" size={17}/>}</button>
          </div>

          <header className="adm-topbar">
            <div>
              <div className="adm-topbar__title">{activeNav.label}</div>
              <div className="adm-topbar__sub">{activeNav.sub}</div>
            </div>
            <div className="adm-topbar__actions">
              <button type="button" className="adm-icon-btn" onClick={toggleTheme} aria-label="Toggle color theme" title="Toggle color theme">{theme === 'dark' ? <I name="sun" size={18}/> : <I name="moon" size={18}/>}</button>
              <button type="button" className="btn btn--outline" onClick={() => { go('news'); setNewsTab('studio') }} title="Run AI now"><I name="spark" size={16}/><span>Run AI</span></button>
              <button type="button" className="btn btn--primary" onClick={openNewArticle} title="New article"><I name="plus" size={16}/><span>New article</span></button>
              <button type="button" className="adm-icon-btn" onClick={logout} aria-label="Log out" title="Log out"><I name="logout" size={17}/></button>
            </div>
          </header>

          <main className="adm-content">
            {/* ---------- OVERVIEW ---------- */}
            {tab === 'overview' && (
              <>
                <div className="adm-kpis">
                  <Kpi icon="news" label="Published articles" value={publishedCount} hint={`${stats?.draftArticles ?? 0} drafts · ${stats?.needsReview ?? 0} review`} onClick={() => { go('news'); setNewsTab('articles'); setArticleFilter(f => ({ ...f, status:'published' })) }} />
                  <Kpi icon="inbox" label="New requests" value={stats?.newRequests ?? newCount} hint={`${stats?.requests ?? requests.length} total leads`} onClick={() => go('requests')} />
                  <Kpi icon="folder" label="Published projects" value={stats?.published ?? projects.filter(p => p.published).length} hint={`${stats?.projects ?? projects.length} total projects`} onClick={() => go('projects')} />
                  <Kpi icon="spark" label="AI runs logged" value={runs.length} hint={newsSettings?.enabled ? `${newsSettings.mode === 'auto_publish' ? 'Auto-publish' : 'Draft mode'} · ${newsSettings.runsPerDay}x/day` : 'AI writer paused'} onClick={() => { go('news'); setNewsTab('runs') }} />
                </div>
                <div className="adm-grid adm-grid--2">
                  <section className="adm-card">
                    <div className="adm-card__head">
                      <div><h3 className="adm-card__title">Quick actions</h3><p className="adm-card__sub">Common tasks without extra clicks</p></div>
                    </div>
                    <div className="adm-list">
                      <button type="button" className="adm-row adm-row--simple" style={{ textAlign:'left', background:'var(--surface)' }} onClick={() => { go('news'); setNewsTab('studio') }}>
                        <span className="adm-kpi__icon"><I name="spark" /></span>
                        <div className="adm-row__body"><strong style={{ fontSize:'0.88rem' }}>Research a topic with AI</strong><span className="adm-hint">Create an original, sourced draft on any tech topic</span></div>
                        <span className="adm-row__actions"><span className="adm-badge adm-badge--accent">Open</span></span>
                      </button>
                      <button type="button" className="adm-row adm-row--simple" style={{ textAlign:'left', background:'var(--surface)' }} onClick={openNewArticle}>
                        <span className="adm-kpi__icon"><I name="plus" /></span>
                        <div className="adm-row__body"><strong style={{ fontSize:'0.88rem' }}>Write a manual article</strong><span className="adm-hint">Add cover image, video, SEO fields and publish</span></div>
                        <span className="adm-row__actions"><span className="adm-badge adm-badge--accent">Create</span></span>
                      </button>
                      <button type="button" className="adm-row adm-row--simple" style={{ textAlign:'left', background:'var(--surface)' }} onClick={() => { go('news'); setNewsTab('settings') }}>
                        <span className="adm-kpi__icon"><I name="sliders" /></span>
                        <div className="adm-row__body"><strong style={{ fontSize:'0.88rem' }}>AI schedule &amp; settings</strong><span className="adm-hint">Run times, daily cap, mode, and banned topics</span></div>
                        <span className="adm-row__actions"><span className="adm-badge adm-badge--accent">Configure</span></span>
                      </button>
                    </div>
                  </section>
                  <section className="adm-card">
                    <div className="adm-card__head">
                      <div><h3 className="adm-card__title">Latest AI runs</h3><p className="adm-card__sub">Recent generator activity</p></div>
                      <button type="button" className="btn btn--outline btn--sm" onClick={() => { go('news'); setNewsTab('runs') }}>View log</button>
                    </div>
                    <div className="adm-list">
                      {runs.slice(0, 4).map(r => (
                        <div key={r.id} className="adm-row adm-row--simple">
                          <span className={`adm-badge ${r.status === 'completed' ? 'adm-badge--published' : r.status === 'failed' ? 'adm-badge--error' : ''}`}>{r.status}</span>
                          <div className="adm-row__body">
                            <strong style={{ fontSize:'0.82rem' }}>#{r.id} · {r.trigger_type.replace('_',' ')} · {r.created_count} created</strong>
                            <span className="adm-row__meta">{fmtDate(r.started_at)}</span>
                          </div>
                        </div>
                      ))}
                      {!runs.length && <div className="adm-empty">No AI runs yet. Start one from AI Studio.</div>}
                    </div>
                  </section>
                </div>
              </>
            )}

            {/* ---------- INSIGHTS & AI ---------- */}
            {tab === 'news' && (
              <>
                <div className="adm-tabs" role="tablist" aria-label="Insights sections">
                  {NEWS_TABS.map(t => (
                    <button key={t.id} type="button" role="tab" aria-selected={newsTab === t.id} className={`adm-tab ${newsTab === t.id ? 'is-active' : ''}`} onClick={() => setNewsTab(t.id)}>{t.label}</button>
                  ))}
                </div>

                {newsTab === 'articles' && (
                  <section className="adm-card">
                    <div className="adm-card__head">
                      <div><h3 className="adm-card__title">Articles <span className="kt-muted" style={{ fontWeight:600 }}>({articles.length})</span></h3><p className="adm-card__sub">Publish, edit and manage every insight</p></div>
                      <div className="adm-card__actions">
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => loadNews().then(() => notify('Articles refreshed.')).catch(fail)}>Refresh</button>
                        <button type="button" className="btn btn--primary btn--sm" onClick={openNewArticle}><I name="plus" size={15}/> New article</button>
                      </div>
                    </div>
                    <div className="adm-filters" style={{ marginBottom:14 }}>
                      <div className="news-search__wrap" style={{ flex:'1 1 200px', maxWidth:340 }}>
                        <I name="search" size={16}/>
                        <input className="field__input" style={{ paddingLeft:40 }} type="search" placeholder="Filter articles..." value={articleFilter.q} onChange={e => setArticleFilter(f => ({ ...f, q:e.target.value }))} aria-label="Filter articles" />
                      </div>
                      <select className="field__input" value={articleFilter.status} onChange={e => setArticleFilter(f => ({ ...f, status:e.target.value }))} aria-label="Filter by status">
                        <option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="needs_review">Needs review</option><option value="scheduled">Scheduled</option>
                      </select>
                      <select className="field__input" value={articleFilter.type} onChange={e => setArticleFilter(f => ({ ...f, type:e.target.value }))} aria-label="Filter by author type">
                        <option value="">AI + Manual</option><option value="ai">AI</option><option value="manual">Manual</option>
                      </select>
                    </div>

                    {selectedCount > 0 && (
                      <div className="adm-bulk">
                        <strong>{selectedCount} selected</strong>
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => bulk('publish')}>Publish</button>
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => bulk('unpublish')}>Unpublish</button>
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => bulk('needs_review')}>Needs review</button>
                        <button type="button" className="btn btn--danger btn--sm" onClick={() => bulk('delete')}>Delete</button>
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => toggleAll(false)}>Clear</button>
                      </div>
                    )}

                    <div className="adm-list">
                      {articles.length === 0 && <div className="adm-empty">No articles match the current filters.</div>}
                      {articles.map(a => (
                        <div key={a.id} className="adm-row">
                          <input type="checkbox" className="adm-row__check" checked={!!a._sel} onChange={() => toggleSel(a.id)} aria-label={`Select ${a.title}`} />
                          {a.cover_image
                            ? <img className="adm-row__thumb" src={a.cover_image} alt="" loading="lazy" />
                            : <div className="adm-row__thumb adm-row__thumb--empty" aria-hidden="true">KIYAR</div>}
                          <div className="adm-row__body">
                            <div className="adm-row__title"><span>{a.title}</span>{statusBadge(a.status)}</div>
                            <div className="adm-row__meta">
                              <span>{a.is_ai ? 'AI' : 'Manual'}</span><span>·</span><span>{a.category}</span><span>·</span>
                              <span>{a.source_name ? `Source: ${a.source_name}` : 'No source'}</span><span>·</span><span>{fmtDate(a.published_at || a.created_at)}</span>
                              {a.image_source && <span className="adm-badge adm-badge--accent">{a.image_source.replace('-',' ')}</span>}
                              {a.video_url && <span className="adm-badge">video</span>}
                            </div>
                            {a.excerpt && <div className="adm-row__excerpt">{a.excerpt}</div>}
                          </div>
                          <div className="adm-row__actions">
                            {a.status !== 'published' && <button type="button" className="btn btn--primary btn--sm" onClick={() => publishArticle(a.id,'published')}>Publish</button>}
                            {a.status === 'published' && <button type="button" className="btn btn--outline btn--sm" onClick={() => publishArticle(a.id,'draft')}>Unpublish</button>}
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => openEditArticle(a)}>Edit</button>
                            {a.is_ai && <button type="button" className="btn btn--outline btn--sm" disabled={busy==='regen-'+a.id} onClick={() => regenerate(a.id)}>{busy==='regen-'+a.id ? '...' : 'Regenerate'}</button>}
                            {a.status === 'published' && <a className="btn btn--outline btn--sm" href={`/insights/${a.slug}`} target="_blank" rel="noreferrer">View</a>}
                            <button type="button" className="btn btn--danger btn--sm" onClick={() => deleteArticle(a.id)}>Delete</button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {articles.length > 0 && <div style={{ marginTop:12, display:'flex', justifyContent:'flex-end' }}><label className="adm-check"><input type="checkbox" checked={articles.length > 0 && articles.every(a => a._sel)} onChange={e => toggleAll(e.target.checked)} /> Select all</label></div>}
                  </section>
                )}

                {newsTab === 'studio' && (
                  <div className="adm-grid adm-grid--2">
                    <section className="adm-card">
                      <div className="adm-card__head"><div><h3 className="adm-card__title">Research a topic</h3><p className="adm-card__sub">Write an original, sourced tech draft on the exact topic you enter</p></div></div>
                      <form className="adm-form" onSubmit={researchTopic}>
                        <label className="field"><span className="field__label">Topic, question, or article link</span><input className="field__input" value={topic} onChange={e=>setTopic(e.target.value)} placeholder="e.g. What changed in Wi-Fi 7?" required /></label>
                        <div className="adm-switch-row">
                          <button type="button" className={`kt-switch ${includeImage ? 'is-on' : ''}`} role="switch" aria-checked={includeImage} onClick={()=>setIncludeImage(v=>!v)} aria-label="Include image in AI news"><span className="kt-switch__thumb" /></button>
                          <div><strong>Include cover image</strong><small>Reuses a cleaned source photo when available, otherwise creates a branded Kiyar Tech news card with AI-generated artwork.</small></div>
                        </div>
                        <div className="adm-card__actions">
                          <button className="btn btn--primary" type="submit" disabled={busy==='research'}>{busy==='research' ? 'Researching...' : 'Create draft'}</button>
                          <button className="btn btn--outline" type="button" disabled={busy==='run'} onClick={runNow}>{busy==='run' ? 'Running...' : 'Run AI now'}</button>
                          <button className="btn btn--outline" type="button" onClick={openNewArticle}>Manual article</button>
                        </div>
                        <p className="adm-hint">Sensitive stories are always held for review. Google Search grounding is used when available; otherwise verified live news feeds are used.</p>
                      </form>
                    </section>
                    <section className="adm-card">
                      <div className="adm-card__head"><div><h3 className="adm-card__title">How publishing works</h3><p className="adm-card__sub">Your live editorial workflow</p></div></div>
                      <div className="adm-list">
                        {[
                          ['1', 'Research or write', 'Ask AI for a specific topic or create an article yourself. Every AI draft carries a source and an AI-assistance label.'],
                          ['2', 'Review & edit', 'Check wording, cover, video and SEO. Sensitive topics can never auto-publish.'],
                          ['3', 'Publish instantly', 'Publishing updates /insights, article pages, sitemaps and RSS immediately — no site rebuild needed.'],
                        ].map(([n,t,d]) => (
                          <div key={n} className="adm-row adm-row--simple">
                            <span className="adm-kpi__icon" style={{ width:34, height:34, fontSize:'0.82rem', fontWeight:800 }}>{n}</span>
                            <div className="adm-row__body"><strong style={{ fontSize:'0.86rem' }}>{t}</strong><span className="adm-hint">{d}</span></div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                )}

                {newsTab === 'settings' && (
                  <section className="adm-card">
                    <div className="adm-card__head"><div><h3 className="adm-card__title">AI news settings</h3><p className="adm-card__sub">Schedule, publishing mode, and editorial guardrails · Times in Africa/Addis_Ababa</p></div></div>
                    {!newsSettings ? <p className="adm-hint">Loading settings...</p> : (
                      <form className="adm-form" onSubmit={saveSettings}>
                        <div className="adm-form__row">
                          <label className="field"><span className="field__label">Runs / day</span><input className="field__input" type="number" min="1" max="24" value={newsSettings.runsPerDay} onChange={e=>setNewsSettings({...newsSettings,runsPerDay:e.target.value})} /></label>
                          <label className="field"><span className="field__label">Articles / run</span><input className="field__input" type="number" min="1" max="10" value={newsSettings.articlesPerRun} onChange={e=>setNewsSettings({...newsSettings,articlesPerRun:e.target.value})} /></label>
                          <label className="field"><span className="field__label">Daily cap</span><input className="field__input" type="number" min="1" max="50" value={newsSettings.dailyCap} onChange={e=>setNewsSettings({...newsSettings,dailyCap:e.target.value})} /></label>
                          <label className="field"><span className="field__label">Publishing mode</span>
                            <select className="field__input" value={newsSettings.mode||'draft'} onChange={e=>setNewsSettings({...newsSettings,mode:e.target.value})}>
                              <option value="draft">Save as draft</option><option value="auto_publish">Auto-publish</option>
                            </select>
                          </label>
                        </div>
                        <label className="field"><span className="field__label">Run times (comma separated)</span><input className="field__input" value={newsSettings.runTimesText||''} onChange={e=>setNewsSettings({...newsSettings,runTimesText:e.target.value})} placeholder="06:00, 12:00, 18:00" /></label>
                        <label className="field"><span className="field__label">Banned topics (one per line)</span><textarea className="field__input field__input--area" rows={3} value={newsSettings.bannedTopicsText||''} onChange={e=>setNewsSettings({...newsSettings,bannedTopicsText:e.target.value})} /></label>
                        <div className="adm-checks">
                          <label className="adm-check"><input type="checkbox" checked={!!newsSettings.enabled} onChange={e=>setNewsSettings({...newsSettings,enabled:e.target.checked})} /> AI writer enabled</label>
                          <label className="adm-check"><input type="checkbox" checked={newsSettings.generateImages !== false} onChange={e=>setNewsSettings({...newsSettings,generateImages:e.target.checked})} /> Generate images for scheduled runs</label>
                        </div>
                        <div className="adm-card__actions">
                          <button className="btn btn--primary" type="submit" disabled={busy==='settings'}>{busy==='settings' ? 'Saving...' : 'Save settings'}</button>
                          <span className="adm-hint">Gemini API key is configured securely on the server.</span>
                        </div>
                      </form>
                    )}
                  </section>
                )}

                {newsTab === 'runs' && (
                  <section className="adm-card">
                    <div className="adm-card__head">
                      <div><h3 className="adm-card__title">AI run log <span className="kt-muted" style={{ fontWeight:600 }}>({runs.length})</span></h3><p className="adm-card__sub">Searches, selected stories, image sources, and errors</p></div>
                      {runs.length > 0 && <button type="button" className="btn btn--outline btn--sm" onClick={clearRuns} disabled={!!busy}>Clear log</button>}
                    </div>
                    <div className="adm-list">
                      {runs.length === 0 && <div className="adm-empty">No runs yet.</div>}
                      {runs.slice(0, 30).map(run => (
                        <details key={run.id} className="adm-log">
                          <summary>
                            <span className={`adm-badge ${run.status === 'completed' ? 'adm-badge--published' : run.status === 'failed' ? 'adm-badge--error' : ''}`}>{run.status}</span>
                            <span>#{run.id} · {run.trigger_type.replace('_',' ')} · {run.created_count} created</span>
                            <span className="adm-log__date">{fmtDate(run.started_at)}</span>
                          </summary>
                          <div className="adm-log__body">
                            {run.note && <div><strong>Note:</strong> {run.note}</div>}
                            <div><strong>Searched:</strong> {(run.searched||[]).join(' | ') || '-'}</div>
                            <div><strong>Selected:</strong> {(run.selected||[]).map(x=>`${x.title}${x.image_source ? ` [image: ${x.image_source}]` : ''}`).join(' | ') || '-'}</div>
                            <div><strong>Skipped:</strong> {(run.skipped||[]).map(x=>`${x.title || x.title_or_topic}: ${x.reason}`).join(' | ') || '-'}</div>
                            <div><strong>Errors:</strong> {(run.errors||[]).join(' | ') || '-'}</div>
                            <div><strong>Usage:</strong> ~{run.tokens_estimate} tokens · ~${run.cost_estimate}</div>
                          </div>
                        </details>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            {/* ---------- PROJECTS ---------- */}
            {tab === 'projects' && !editor && (
              <section className="adm-card">
                <div className="adm-card__head">
                  <div><h3 className="adm-card__title">Projects <span className="kt-muted" style={{ fontWeight:600 }}>({projects.length})</span></h3><p className="adm-card__sub">Portfolio items and case studies</p></div>
                  <button type="button" className="btn btn--primary btn--sm" onClick={openNewProject}><I name="plus" size={15}/> Add project</button>
                </div>
                <div className="adm-list">
                  {projects.map(p => (
                    <div key={p.id} className="adm-row adm-row--simple">
                      {p.image ? <img className="adm-row__thumb" src={p.image} alt="" loading="lazy" /> : <div className="adm-row__thumb adm-row__thumb--empty">KT</div>}
                      <div className="adm-row__body">
                        <div className="adm-row__title"><span>{p.name}</span>{!p.published && <span className="adm-badge">Hidden</span>}</div>
                        <div className="adm-row__meta">{p.category} · {p.industry}</div>
                      </div>
                      <div className="adm-row__actions">
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => openEditProject(p)}>Edit</button>
                        <button type="button" className="btn btn--danger btn--sm" onClick={() => deleteProject(p.id)}>Delete</button>
                      </div>
                    </div>
                  ))}
                  {!projects.length && <div className="adm-empty">No projects yet.</div>}
                </div>
              </section>
            )}

            {/* ---------- REQUESTS ---------- */}
            {tab === 'requests' && (
              <section className="adm-card">
                <div className="adm-card__head"><div><h3 className="adm-card__title">Customer requests <span className="kt-muted" style={{ fontWeight:600 }}>({requests.length})</span></h3><p className="adm-card__sub">Messages submitted through the contact form</p></div></div>
                <div className="adm-list">
                  {!requests.length && <div className="adm-empty">No requests yet. Contact form submissions will appear here.</div>}
                  {requests.map(r => <RequestCard key={r.id} r={r} onStatus={setRequestStatus} onDelete={deleteRequest} onSaveNotes={saveNotes} reply={replyLink(r)} />)}
                </div>
              </section>
            )}
          </main>
        </div>
      </div>

      {/* ---------- Editor modal (article / project) ---------- */}
      {editor && (
        <div className="adm-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setEditor(null) }}>
          {editor.kind === 'article'
            ? <ArticleEditor form={aForm} setAF={setAF} uploadingCover={uploadingCover} uploadCoverFile={uploadCoverFile} busy={busy} onSubmit={saveArticle} onClose={() => setEditor(null)} isNew={editor.mode === 'new'} />
            : <ProjectEditor form={form} setField={setField} setCS={setCS} setListField={setListField} addListItem={addListItem} removeListItem={removeListItem} busy={busy} onSubmit={saveProject} onClose={() => setEditor(null)} isNew={editor.mode === 'new'} />}
        </div>
      )}

      {/* ---------- Confirmation modal ---------- */}
      {confirmState && (
        <div className="adm-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setConfirmState(null) }}>
          <div className="adm-modal adm-modal--confirm" role="dialog" aria-modal="true" aria-labelledby="adm-confirm-title">
            <div className="adm-modal__head"><h3 id="adm-confirm-title">{confirmState.title}</h3><button type="button" className="adm-icon-btn" onClick={() => setConfirmState(null)} aria-label="Close"><I name="close" size={16}/></button></div>
            <div className="adm-modal__body">{confirmState.message}</div>
            <div className="adm-modal__foot">
              <button type="button" className="btn btn--outline" onClick={() => setConfirmState(null)}>Cancel</button>
              <button type="button" className="btn btn--danger" onClick={() => runConfirm(confirmState.action)}>{confirmState.confirm || 'Confirm'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  )
}

function Kpi({ icon, label, value, hint, onClick }) {
  return (
    <button type="button" className="adm-kpi adm-kpi--click" onClick={onClick}>
      <div className="adm-kpi__top"><span className="adm-kpi__icon"><I name={icon} size={19}/></span><I name="arrow" size={16} /></div>
      <div className="adm-kpi__value">{value ?? '-'}</div>
      <div><div className="adm-kpi__label">{label}</div>{hint && <div className="adm-kpi__hint" style={{ marginTop:3 }}>{hint}</div>}</div>
    </button>
  )
}

function Toast({ toast, onClose }) {
  return (
    <div className={`adm-toast adm-toast--${toast.type}`} role="status" aria-live="polite">
      <I name={toast.type === 'error' ? 'alert' : 'check'} size={18} />
      <span>{toast.text}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss message"><I name="close" size={14}/></button>
    </div>
  )
}

function ModalShell({ title, onClose, onSubmit, submitLabel, busy, children }) {
  return (
    <form className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="adm-editor-title" onSubmit={onSubmit}>
      <div className="adm-modal__head">
        <h3 id="adm-editor-title">{title}</h3>
        <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close editor"><I name="close" size={17}/></button>
      </div>
      <div className="adm-modal__body">{children}</div>
      <div className="adm-modal__foot">
        <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Saving...' : submitLabel}</button>
      </div>
    </form>
  )
}

function ArticleEditor({ form: aForm, setAF, uploadingCover, uploadCoverFile, busy, onSubmit, onClose, isNew }) {
  return (
    <ModalShell title={isNew ? 'New article' : 'Edit article'} onClose={onClose} onSubmit={onSubmit} submitLabel="Save article" busy={busy === 'article'}>
      <div className="adm-form__row">
        <label className="field" style={{ gridColumn:'1 / -1' }}><span className="field__label">Title *</span><input className="field__input" value={aForm.title} onChange={e=>setAF('title',e.target.value)} required /></label>
        <label className="field"><span className="field__label">Slug</span><input className="field__input" value={aForm.slug} onChange={e=>setAF('slug',e.target.value)} placeholder="auto-from-title" /></label>
        <label className="field"><span className="field__label">Category</span><input className="field__input" value={aForm.category} onChange={e=>setAF('category',e.target.value)} placeholder="AI / Software / Startups..." /></label>
        <label className="field"><span className="field__label">Author</span><input className="field__input" value={aForm.author} onChange={e=>setAF('author',e.target.value)} /></label>
        <label className="field"><span className="field__label">Status</span>
          <select className="field__input" value={aForm.status} onChange={e=>setAF('status',e.target.value)}>
            <option value="draft">Draft</option><option value="published">Published</option><option value="needs_review">Needs review</option><option value="scheduled">Scheduled</option>
          </select>
        </label>
        {aForm.status === 'scheduled' && <label className="field"><span className="field__label">Publish at (Africa/Addis Ababa)</span><input className="field__input" type="datetime-local" value={aForm.scheduled_at ? aForm.scheduled_at.slice(0,16) : ''} onChange={e=>setAF('scheduled_at',e.target.value)} required /></label>}
        <label className="field"><span className="field__label">Tags (comma separated)</span><input className="field__input" value={aForm.tags} onChange={e=>setAF('tags',e.target.value)} /></label>
      </div>

      <div className="adm-card" style={{ padding:16 }}>
        <div className="adm-card__head" style={{ marginBottom:12 }}>
          <div><h4 className="adm-card__title">Cover image &amp; video</h4><p className="adm-card__sub">Image normalized to 1200×630 · Video: YouTube, Vimeo, or uploaded MP4/WebM</p></div>
        </div>
        <div className="adm-media-grid">
          <div className="kt-media-preview">
            {aForm.cover_image ? <img src={aForm.cover_image} alt="Cover preview" /> : <div className="kt-media-placeholder">Cover preview</div>}
          </div>
          <div className="adm-form">
            <div className="adm-card__actions">
              <label className="btn btn--primary" style={{ cursor:'pointer', margin:0 }}>{uploadingCover ? 'Uploading...' : 'Upload image'}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden disabled={uploadingCover} onChange={e=>{ uploadCoverFile(e.target.files?.[0]); e.target.value='' }} /></label>
              {aForm.cover_image && <button type="button" className="btn btn--outline" onClick={()=>{ setAF('cover_image',''); setAF('image_credit',''); setAF('image_source','') }}>Remove</button>}
              {aForm.cover_image && <span className="adm-badge adm-badge--accent">{aForm.image_source || 'custom'}</span>}
            </div>
            <label className="field"><span className="field__label">Cover image URL</span><input className="field__input" value={aForm.cover_image} onChange={e=>setAF('cover_image',e.target.value)} placeholder="/uploads/... or https://..." /></label>
            <label className="field"><span className="field__label">Image credit (optional)</span><input className="field__input" value={aForm.image_credit} onChange={e=>setAF('image_credit',e.target.value)} placeholder="e.g. Photo: Reuters" /></label>
            <label className="field"><span className="field__label">Video URL (optional)</span><input className="field__input" value={aForm.video_url} onChange={e=>setAF('video_url',e.target.value)} placeholder="https://www.youtube.com/watch?v=... or /uploads/clip.mp4" /></label>
          </div>
        </div>
      </div>

      <label className="field"><span className="field__label">Excerpt</span><textarea className="field__input field__input--area" rows={3} value={aForm.excerpt} onChange={e=>setAF('excerpt',e.target.value)} /></label>
      <label className="field"><span className="field__label">Body (HTML or plain text; paragraphs supported)</span><textarea className="field__input field__input--area" rows={12} value={aForm.content} onChange={e=>setAF('content',e.target.value)} placeholder="Write the article..." /></label>
      <div className="adm-form__row">
        <label className="field"><span className="field__label">Source name</span><input className="field__input" value={aForm.source_name} onChange={e=>setAF('source_name',e.target.value)} /></label>
        <label className="field"><span className="field__label">Source URL</span><input className="field__input" value={aForm.source_url} onChange={e=>setAF('source_url',e.target.value)} placeholder="https://..." /></label>
        <label className="field"><span className="field__label">SEO title</span><input className="field__input" value={aForm.seo_title} onChange={e=>setAF('seo_title',e.target.value)} /></label>
        <label className="field"><span className="field__label">SEO description</span><input className="field__input" value={aForm.seo_description} onChange={e=>setAF('seo_description',e.target.value)} /></label>
      </div>
      <div className="adm-card__actions">
        <button type="button" className="btn btn--outline btn--sm" onClick={() => setAF('status','published')}>Mark published</button>
        <button type="button" className="btn btn--outline btn--sm" onClick={() => setAF('status','needs_review')}>Needs review</button>
      </div>
    </ModalShell>
  )
}

function ProjectEditor({ form, setField, setCS, setListField, addListItem, removeListItem, busy, onSubmit, onClose, isNew }) {
  return (
    <ModalShell title={isNew ? 'Add project' : 'Edit project'} onClose={onClose} onSubmit={onSubmit} submitLabel="Save project" busy={busy === 'project'}>
      <div className="adm-form__row">
        <label className="field"><span className="field__label">Project name *</span><input className="field__input" value={form.name} onChange={e=>setField('name', e.target.value)} required /></label>
        <label className="field"><span className="field__label">Category</span><input className="field__input" value={form.category} onChange={e=>setField('category', e.target.value)} placeholder="Web Platform" /></label>
        <label className="field"><span className="field__label">Industry</span><input className="field__input" value={form.industry} onChange={e=>setField('industry', e.target.value)} placeholder="Travel & Tourism" /></label>
        <label className="field"><span className="field__label">Live URL</span><input className="field__input" value={form.url} onChange={e=>setField('url', e.target.value)} placeholder="https://..." /></label>
        <label className="field"><span className="field__label">Button label</span><input className="field__input" value={form.cta} onChange={e=>setField('cta', e.target.value)} /></label>
        <label className="field"><span className="field__label">Sort order</span><input className="field__input" type="number" value={form.sort_order} onChange={e=>setField('sort_order', Number(e.target.value))} /></label>
        <label className="field"><span className="field__label">Image URL/path</span><input className="field__input" value={form.image} onChange={e=>setField('image', e.target.value)} placeholder="/images/..." /></label>
        <label className="field"><span className="field__label">Logo URL/path</span><input className="field__input" value={form.logo} onChange={e=>setField('logo', e.target.value)} placeholder="/images/..." /></label>
      </div>
      <label className="field"><span className="field__label">Short description</span><textarea className="field__input field__input--area" rows={3} value={form.description} onChange={e=>setField('description', e.target.value)} /></label>
      <label className="adm-check"><input type="checkbox" checked={!!form.published} onChange={e=>setField('published', e.target.checked)} /> Published (visible on website)</label>

      <div className="adm-card" style={{ padding:16 }}>
        <h4 className="adm-card__title" style={{ marginBottom:12 }}>Case study</h4>
        <div className="adm-form">
          <label className="field"><span className="field__label">Headline</span><input className="field__input" value={form.case_study.headline} onChange={e=>setCS('headline', e.target.value)} /></label>
          <label className="field"><span className="field__label">Problem</span><textarea className="field__input field__input--area" rows={3} value={form.case_study.problem} onChange={e=>setCS('problem', e.target.value)} /></label>
          <label className="field"><span className="field__label">Solution</span><textarea className="field__input field__input--area" rows={3} value={form.case_study.solution} onChange={e=>setCS('solution', e.target.value)} /></label>
          {['features','results'].map(which => (
            <div className="field" key={which}>
              <span className="field__label">{which === 'features' ? 'Key features' : 'Results'}</span>
              <div className="adm-form">
                {form.case_study[which].map((v,i) => (
                  <div key={i} className="adm-list-field">
                    <input className="field__input" value={v} onChange={e=>setListField(which, i, e.target.value)} placeholder={`${which === 'features' ? 'Feature' : 'Result'} ${i+1}`} />
                    <button type="button" className="btn btn--outline btn--sm" onClick={()=>removeListItem(which, i)} aria-label="Remove item">×</button>
                  </div>
                ))}
                <button type="button" className="btn btn--outline btn--sm" onClick={()=>addListItem(which)} style={{ justifySelf:'start' }}>+ Add {which === 'features' ? 'feature' : 'result'}</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  )
}

function RequestCard({ r, onStatus, onDelete, onSaveNotes, reply }) {
  const [notes, setNotes] = useState(r.notes || '')
  const [open, setOpen] = useState(false)
  useEffect(() => { setNotes(r.notes || '') }, [r.notes])
  return (
    <div className="adm-request">
      <div className="adm-request__head">
        <div>
          <div className="adm-row__title"><strong>{r.name}</strong><span className={`adm-badge ${r.status === 'new' ? 'adm-badge--needs_review' : r.status === 'done' ? 'adm-badge--published' : ''}`}>{r.status}</span><span className="adm-hint">{r.service}</span></div>
          <div className="adm-row__meta" style={{ marginTop:5 }}>{r.contact} · {fmtDate(r.created_at)}</div>
        </div>
        <div className="adm-card__actions">
          <a className="btn btn--primary btn--sm" href={reply} target="_blank" rel="noopener noreferrer">Reply</a>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => setOpen(o=>!o)} aria-expanded={open}>{open ? 'Hide' : 'View'}</button>
        </div>
      </div>
      {open && (
        <div className="adm-form">
          <div className="adm-request__msg">{r.message}</div>
          <div className="adm-filters">
            <span className="adm-hint">Status:</span>
            {['new','contacted','done'].map(s => (
              <button key={s} type="button" className={`btn btn--sm ${r.status===s ? 'btn--primary' : 'btn--outline'}`} onClick={() => onStatus(r.id, s)}>{s}</button>
            ))}
            <button type="button" className="btn btn--danger btn--sm" onClick={() => onDelete(r.id)}>Delete</button>
          </div>
          <label className="field"><span className="field__label">Internal notes</span><textarea className="field__input field__input--area" rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Notes about this lead..." /></label>
          <div><button type="button" className="btn btn--outline btn--sm" onClick={() => onSaveNotes(r.id, notes)}>Save notes</button></div>
        </div>
      )}
    </div>
  )
}
