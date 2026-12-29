import { useEffect, useMemo, useState } from 'react'
import { api, setToken, hasToken } from '../lib/api'

const emptyProject = {
  name: '', category: 'Web Platform', industry: '', description: '', url: '', cta: 'Visit website',
  image: '', logo: '', published: true, sort_order: 0,
  case_study: { headline: '', problem: '', solution: '', features: [''], results: [''] }
}
const emptyArticle = { title:'', slug:'', excerpt:'', content:'', cover_image:'', video_url:'', image_credit:'', image_source:'', category:'AI', tags:'', author:'Fuad Nesredin', source_name:'', source_url:'', seo_title:'', seo_description:'', status:'draft', is_ai:false, scheduled_at:'' }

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

export default function Admin() {
  const [authed, setAuthed] = useState(false)
  const [checking, setChecking] = useState(true)
  const [password, setPassword] = useState('')
  const [tab, setTab] = useState('dashboard')
  const [stats, setStats] = useState(null)
  const [projects, setProjects] = useState([])
  const [requests, setRequests] = useState([])
  const [editing, setEditing] = useState(null) // project object or 'new'
  const [form, setForm] = useState(emptyProject)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const [articles, setArticles] = useState([])
  const [articleFilter, setArticleFilter] = useState({ status:'', type:'', q:'' })
  const [editingArticle, setEditingArticle] = useState(null)
  const [aForm, setAForm] = useState(emptyArticle)
  const [newsSettings, setNewsSettings] = useState(null)
  const [runs, setRuns] = useState([])
  const [topic, setTopic] = useState('')
  const [includeImage, setIncludeImage] = useState(true)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [busy, setBusy] = useState('')

  useEffect(() => {
    if (!hasToken()) { setChecking(false); return }
    api.me().then(() => { setAuthed(true); }).catch(() => { setToken(''); }).finally(() => setChecking(false))
  }, [])

  async function loadAll() {
    try {
      const [s, p, r] = await Promise.all([api.stats(), api.adminProjects(), api.getRequests()])
      setStats(s.stats); setProjects(p.projects || []); setRequests(r.requests || [])
    } catch (e) { setErr(e.message) }
  }
  async function loadNews() {
    try {
      const [a, ns, ru] = await Promise.all([api.adminArticles(articleFilter), api.getNewsSettings(), api.getArticleRuns()])
      setArticles(a.articles || []);
      setNewsSettings(ns.settings ? { ...ns.settings, runTimesText: (ns.settings.runTimes||[]).join(', '), bannedTopicsText: (ns.settings.bannedTopics||[]).join('\n') } : null);
      setRuns(ru.runs || [])
    } catch (e) { setErr(e.message) }
  }

  useEffect(() => { if (authed) loadAll() }, [authed])
  useEffect(() => { if (authed && tab === 'news') loadNews() }, [authed, tab, articleFilter.status, articleFilter.type])

  async function login(e) {
    e.preventDefault(); setErr(''); setLoading(true)
    try { const d = await api.login(password); setToken(d.token); setAuthed(true); setPassword('') }
    catch (e) { setErr(e.message || 'Login failed') }
    finally { setLoading(false) }
  }

  function logout() { setToken(''); setAuthed(false); setStats(null); setProjects([]); setRequests([]) }

  function openNew() { setForm(normalizeProject(emptyProject)); setEditing('new'); setMsg(''); setErr('') }
  function openEdit(p) { setForm(normalizeProject(p)); setEditing(p.id); setMsg(''); setErr('') }

  function setField(k, v) { setForm(f => ({ ...f, [k]: v })) }
  function setCS(k, v) { setForm(f => ({ ...f, case_study: { ...f.case_study, [k]: v } })) }
  function setListField(which, idx, val) {
    setForm(f => { const arr = [...(f.case_study[which] || [])]; arr[idx] = val; return { ...f, case_study: { ...f.case_study, [which]: arr } } })
  }
  function addListItem(which) { setForm(f => ({ ...f, case_study: { ...f.case_study, [which]: [...(f.case_study[which]||[]), ''] } })) }
  function removeListItem(which, idx) { setForm(f => ({ ...f, case_study: { ...f.case_study, [which]: (f.case_study[which]||[]).filter((_,i)=>i!==idx) } })) }

  async function saveProject(e) {
    e.preventDefault(); setErr(''); setMsg(''); setLoading(true)
    try {
      const payload = { ...form, case_study: { ...form.case_study, features: form.case_study.features.filter(Boolean), results: form.case_study.results.filter(Boolean) } }
      if (editing === 'new') await api.createProject(payload)
      else await api.updateProject(editing, payload)
      setMsg('Project saved.'); setEditing(null); await loadAll()
    } catch (e) { setErr(e.message) }
    finally { setLoading(false) }
  }

  async function deleteProject(id) {
    if (!confirm('Delete this project?')) return
    try { await api.deleteProject(id); await loadAll() } catch (e) { setErr(e.message) }
  }

  async function setRequestStatus(id, status) {
    try { await api.updateRequest(id, { status }); await loadAll() } catch (e) { setErr(e.message) }
  }
  async function saveNotes(id, notes) {
    try { await api.updateRequest(id, { notes }); setMsg('Notes saved.'); await loadAll() } catch (e) { setErr(e.message) }
  }
  async function deleteRequest(id) {
    if (!confirm('Delete this request?')) return
    try { await api.deleteRequest(id); await loadAll() } catch (e) { setErr(e.message) }
  }

  function openNewArticle() { setAForm({ ...emptyArticle }); setEditingArticle('new'); setMsg(''); setErr('') }
  function openEditArticle(a) { setAForm({ ...emptyArticle, ...a, tags: Array.isArray(a.tags) ? a.tags.join(', ') : (a.tags || '') }); setEditingArticle(a.id); setMsg(''); setErr('') }
  function setAF(k,v){ setAForm(f=>({...f,[k]:v})) }
  async function saveArticle(e) {
    e.preventDefault(); setErr(''); setMsg(''); setLoading(true)
    try {
      const payload = { ...aForm, tags: String(aForm.tags||'').split(',').map(s=>s.trim()).filter(Boolean) }
      if (editingArticle === 'new') await api.createArticle(payload); else await api.updateArticle(editingArticle, payload)
      setMsg('Article saved.'); setEditingArticle(null); await loadNews(); await loadAll()
    } catch(e){ setErr(e.message) } finally { setLoading(false) }
  }
  async function deleteArticle(id){ if(!confirm('Delete this article?')) return; try{ await api.deleteArticle(id); await loadNews(); await loadAll() } catch(e){ setErr(e.message) } }
  async function publishArticle(id, status){ try{ await api.updateArticle(id, { status }); await loadNews(); await loadAll() } catch(e){ setErr(e.message) } }
  async function uploadCoverFile(file) {
    if (!file) return
    if (file.size > 8 * 1024 * 1024) { setErr('Image must be under 8 MB.'); return }
    setUploadingCover(true); setErr('')
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Could not read file'))
        reader.readAsDataURL(file)
      })
      const r = await api.uploadImage(dataUrl)
      setAF('cover_image', r.url)
      setAF('image_source', 'manual')
      setMsg('Cover image uploaded.')
    } catch (e) { setErr(e.message) } finally { setUploadingCover(false) }
  }
  async function runNow(){ setBusy('run'); setErr(''); setMsg(''); try{ const r=await api.runNewsNow(includeImage); setMsg(`AI run finished: ${r.run?.status || 'done'} (${r.run?.created_count||0} created${includeImage ? ', with images' : ''}).`); await loadNews(); await loadAll() } catch(e){ setErr(e.message) } finally { setBusy('') } }
  async function researchTopic(e){ e.preventDefault(); if(!topic.trim()) return; setBusy('research'); setErr(''); setMsg(''); try{ const r=await api.researchArticle(topic.trim(), includeImage); setMsg(`Research finished: ${r.run?.status || 'done'} (${r.run?.created_count||0} created${includeImage ? ', with image' : ''}).`); setTopic(''); await loadNews(); await loadAll() } catch(e){ setErr(e.message) } finally { setBusy('') } }
  async function regenerate(id){ setBusy('regen-'+id); setErr(''); setMsg(''); try{ await api.regenerateArticle(id, includeImage); setMsg('Regenerated as a new draft/article.'); await loadNews() } catch(e){ setErr(e.message) } finally { setBusy('') } }
  async function saveSettings(e){ e.preventDefault(); setErr(''); setMsg(''); setBusy('settings'); try{ const payload = { ...newsSettings, runsPerDay:Number(newsSettings.runsPerDay), articlesPerRun:Number(newsSettings.articlesPerRun), dailyCap:Number(newsSettings.dailyCap), runTimes: String(newsSettings.runTimesText||'').split(',').map(s=>s.trim()).filter(Boolean), bannedTopics: String(newsSettings.bannedTopicsText||'').split('\n').map(s=>s.trim()).filter(Boolean) }; const r=await api.saveNewsSettings(payload); setNewsSettings({ ...r.settings, runTimesText:(r.settings.runTimes||[]).join(', '), bannedTopicsText:(r.settings.bannedTopics||[]).join('\n') }); setMsg('Settings saved.') } catch(e){ setErr(e.message) } finally { setBusy('') } }
  async function clearRuns(){ if(!confirm('Clear all AI run logs? This cannot be undone.')) return; try{ await api.clearArticleRuns(); setRuns([]); setMsg('Run log cleared.') } catch(e){ setErr(e.message) } }
  async function bulk(action){ const ids = articles.filter(a=>a._sel).map(a=>a.id); if(!ids.length) return alert('Select articles first'); if(action==='delete' && !confirm('Delete selected articles?')) return; try{ await api.bulkArticles({ ids, action }); await loadNews(); await loadAll() } catch(e){ setErr(e.message) } }
  function toggleSel(id){ setArticles(list=>list.map(a=>a.id===id?{...a,_sel:!a._sel}:a)) }
  function toggleAll(checked){ setArticles(list=>list.map(a=>({...a,_sel:checked}))) }

  function replyLink(r) {
    const c = (r.contact || '').trim()
    const subject = encodeURIComponent(`Re: Your inquiry to Kiyar Tech (${r.service})`)
    const body = encodeURIComponent(`Hi ${r.name},\n\nThank you for reaching out to Kiyar Tech.\n\n`)
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)) return `mailto:${c}?subject=${subject}&body=${body}`
    const digits = c.replace(/[^\d]/g, '')
    if (digits.length >= 9) return `https://wa.me/${digits.startsWith('251') ? digits : '251' + digits.replace(/^0/, '')}?text=${encodeURIComponent('Hi ' + r.name + ', thank you for reaching out to Kiyar Tech.')}`
    return `mailto:fuadnesredinhiyar@gmail.com?subject=${subject}&body=${body}`
  }

  const newCount = requests.filter(r => r.status === 'new').length

  if (checking) return <section className="section" style={{ paddingTop: 140 }}><div className="container"><p>Loading...</p></div></section>

  if (!authed) {
    return (
      <section className="section" style={{ paddingTop: 140 }}>
        <div className="container" style={{ maxWidth: 520 }}>
          <p className="section-label"><span>Admin</span></p>
          <h2 className="section-title">Dashboard Login</h2>
          <p className="section-lead" style={{ marginBottom: 24 }}>Sign in to manage projects and customer requests.</p>
          <form onSubmit={login} style={{ display: 'grid', gap: 14 }}>
            <label className="field">
              <span className="field__label">Password</span>
              <input className="field__input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Admin password" required />
            </label>
            {err && <p style={{ color: '#f87171' }}>{err}</p>}
            <button className="btn btn--primary" type="submit" disabled={loading}><span>{loading ? 'Signing in...' : 'Sign in'}</span></button>
          </form>
        </div>
      </section>
    )
  }

  return (
    <section className="section" style={{ paddingTop: 120 }}>
      <div className="container">
        <div style={{ display:'flex', justifyContent:'space-between', gap:16, alignItems:'flex-start', flexWrap:'wrap', marginBottom: 24 }}>
          <div>
            <p className="section-label"><span>Kiyar Tech Admin</span></p>
            <h2 className="section-title" style={{ marginBottom: 6 }}>Dashboard</h2>
            <p className="section-lead">Manage projects and customer requests.</p>
          </div>
          <button className="btn btn--outline" onClick={logout}><span>Log out</span></button>
        </div>

        <div style={{ display:'flex', gap:10, marginBottom: 24, flexWrap:'wrap' }}>
          {['dashboard','projects','requests','news'].map(t => (
            <button key={t} className={`btn ${tab===t ? 'btn--primary' : 'btn--outline'}`} onClick={() => { setTab(t); setEditing(null); setEditingArticle(null); setMsg(''); setErr('') }}>
              <span style={{ textTransform:'capitalize' }}>{t}{t==='requests' && newCount ? ` (${newCount})` : ''}</span>
            </button>
          ))}
        </div>

        {err && <p style={{ color: '#f87171', marginBottom: 12 }}>{err}</p>}
        {msg && <p style={{ color: '#86efac', marginBottom: 12 }}>{msg}</p>}

        {tab === 'dashboard' && (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:16 }}>
            {[
              ['Projects', stats?.projects ?? '-'],
              ['Published Projects', stats?.published ?? '-'],
              ['Requests', stats?.requests ?? '-'],
              ['New Requests', stats?.newRequests ?? '-'],
              ['Articles', stats?.articles ?? '-'],
              ['Published Articles', stats?.publishedArticles ?? '-'],
              ['Drafts', stats?.draftArticles ?? '-'],
              ['Needs Review', stats?.needsReview ?? '-'],
            ].map(([label, val]) => (
              <div key={label} style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:16, padding:20 }}>
                <div style={{ fontSize:13, opacity:.75, marginBottom:8 }}>{label}</div>
                <div style={{ fontSize:32, fontWeight:800 }}>{val}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'projects' && !editing && (
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, marginBottom:16, flexWrap:'wrap' }}>
              <p style={{ opacity:.8 }}>{projects.length} project(s)</p>
              <button className="btn btn--primary" onClick={openNew}><span>+ Add project</span></button>
            </div>
            <div style={{ display:'grid', gap:12 }}>
              {projects.map(p => (
                <div key={p.id} style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:14, padding:16, display:'flex', justifyContent:'space-between', gap:16, alignItems:'center', flexWrap:'wrap' }}>
                  <div style={{ display:'flex', gap:14, alignItems:'center' }}>
                    {p.image && <img src={p.image} alt="" style={{ width:72, height:48, objectFit:'cover', borderRadius:8, background:'#111' }} />}
                    <div>
                      <div style={{ fontWeight:700 }}>{p.name} {!p.published && <span style={{ fontSize:12, opacity:.6 }}>(hidden)</span>}</div>
                      <div style={{ fontSize:13, opacity:.7 }}>{p.category} • {p.industry}</div>
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                    <button className="btn btn--outline" onClick={() => openEdit(p)}><span>Edit</span></button>
                    <button className="btn btn--outline" onClick={() => deleteProject(p.id)}><span>Delete</span></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'projects' && editing && (
          <form onSubmit={saveProject} style={{ display:'grid', gap:16, maxWidth: 900 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, flexWrap:'wrap' }}>
              <h3 style={{ margin:0 }}>{editing === 'new' ? 'Add new project' : 'Edit project'}</h3>
              <button type="button" className="btn btn--outline" onClick={() => setEditing(null)}><span>Back</span></button>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(240px, 1fr))', gap:14 }}>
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
            <label style={{ display:'flex', gap:10, alignItems:'center' }}><input type="checkbox" checked={!!form.published} onChange={e=>setField('published', e.target.checked)} /> <span>Published (visible on website)</span></label>

            <div style={{ borderTop:'1px solid rgba(255,255,255,0.08)', paddingTop:16 }}>
              <h4 style={{ margin:'0 0 12px' }}>Case study</h4>
              <div style={{ display:'grid', gap:14 }}>
                <label className="field"><span className="field__label">Headline</span><input className="field__input" value={form.case_study.headline} onChange={e=>setCS('headline', e.target.value)} /></label>
                <label className="field"><span className="field__label">Problem</span><textarea className="field__input field__input--area" rows={3} value={form.case_study.problem} onChange={e=>setCS('problem', e.target.value)} /></label>
                <label className="field"><span className="field__label">Solution</span><textarea className="field__input field__input--area" rows={3} value={form.case_study.solution} onChange={e=>setCS('solution', e.target.value)} /></label>

                <div className="field">
                  <span className="field__label">Key features</span>
                  <div style={{ display:'grid', gap:8 }}>
                    {form.case_study.features.map((f,i) => (
                      <div key={i} style={{ display:'flex', gap:8 }}>
                        <input className="field__input" value={f} onChange={e=>setListField('features', i, e.target.value)} placeholder={`Feature ${i+1}`} />
                        <button type="button" className="btn btn--outline" onClick={()=>removeListItem('features', i)}><span>×</span></button>
                      </div>
                    ))}
                    <button type="button" className="btn btn--outline" onClick={()=>addListItem('features')} style={{ justifySelf:'start' }}><span>+ Add feature</span></button>
                  </div>
                </div>

                <div className="field">
                  <span className="field__label">Results</span>
                  <div style={{ display:'grid', gap:8 }}>
                    {form.case_study.results.map((r,i) => (
                      <div key={i} style={{ display:'flex', gap:8 }}>
                        <input className="field__input" value={r} onChange={e=>setListField('results', i, e.target.value)} placeholder={`Result ${i+1}`} />
                        <button type="button" className="btn btn--outline" onClick={()=>removeListItem('results', i)}><span>×</span></button>
                      </div>
                    ))}
                    <button type="button" className="btn btn--outline" onClick={()=>addListItem('results')} style={{ justifySelf:'start' }}><span>+ Add result</span></button>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
              <button className="btn btn--primary" type="submit" disabled={loading}><span>{loading ? 'Saving...' : 'Save project'}</span></button>
              <button type="button" className="btn btn--outline" onClick={() => setEditing(null)}><span>Cancel</span></button>
            </div>
          </form>
        )}


        {tab === 'news' && !editingArticle && (
          <div style={{ display:'grid', gap:18 }}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))', gap:16 }}>
              <form onSubmit={researchTopic} className="kt-panel" style={{ display:'grid', gap:12 }}>
                <div>
                  <strong style={{ fontSize:16 }}>AI news generator</strong>
                  <p className="kt-muted" style={{ margin:'4px 0 0', fontSize:13 }}>Research a topic or run the scheduled generator. Articles include a verified source and AI-assistance label.</p>
                </div>
                <input className="field__input" value={topic} onChange={e=>setTopic(e.target.value)} placeholder="Enter a topic, question, or article link..." aria-label="Article topic" />
                <div className="kt-toggle-row">
                  <button type="button" className={`kt-switch ${includeImage ? 'is-on' : ''}`} role="switch" aria-checked={includeImage} onClick={()=>setIncludeImage(v=>!v)} aria-label="Include image in AI news">
                    <span className="kt-switch__thumb" />
                  </button>
                  <div>
                    <strong style={{ fontSize:14, display:'block' }}>Include image</strong>
                    <span className="kt-muted" style={{ fontSize:12 }}>Uses the source's photo when available; otherwise designs a branded Kiyar Tech cover with our logo.</span>
                  </div>
                </div>
                <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                  <button className="btn btn--primary" type="submit" disabled={busy==='research'}><span>{busy==='research'?'Researching...':'Create draft'}</span></button>
                  <button className="btn btn--outline" type="button" disabled={busy==='run'} onClick={runNow}><span>{busy==='run'?'Running...':'Run AI now'}</span></button>
                  <button className="btn btn--outline" type="button" onClick={openNewArticle}><span>+ Manual article</span></button>
                </div>
              </form>

              <form onSubmit={saveSettings} className="kt-panel" style={{ display:'grid', gap:12 }}>
                <strong style={{ fontSize:16 }}>AI news settings</strong>
                {!newsSettings ? <p className="kt-muted">Loading settings...</p> : <>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))', gap:10 }}>
                    <label className="field"><span className="field__label">Runs / day</span><input className="field__input" type="number" min="1" max="24" value={newsSettings.runsPerDay} onChange={e=>setNewsSettings({...newsSettings,runsPerDay:e.target.value})} /></label>
                    <label className="field"><span className="field__label">Articles / run</span><input className="field__input" type="number" min="1" max="10" value={newsSettings.articlesPerRun} onChange={e=>setNewsSettings({...newsSettings,articlesPerRun:e.target.value})} /></label>
                    <label className="field"><span className="field__label">Daily cap</span><input className="field__input" type="number" min="1" max="50" value={newsSettings.dailyCap} onChange={e=>setNewsSettings({...newsSettings,dailyCap:e.target.value})} /></label>
                  </div>
                  <label className="field"><span className="field__label">Run times (Addis Ababa, comma separated)</span><input className="field__input" value={newsSettings.runTimesText||''} onChange={e=>setNewsSettings({...newsSettings,runTimesText:e.target.value})} placeholder="06:00, 12:00, 18:00" /></label>
                  <div style={{ display:'flex', gap:14, flexWrap:'wrap', alignItems:'center' }}>
                    <label style={{ display:'flex', gap:8, alignItems:'center' }}><input type="checkbox" checked={!!newsSettings.enabled} onChange={e=>setNewsSettings({...newsSettings,enabled:e.target.checked})} /> <span>AI writer enabled</span></label>
                    <label style={{ display:'flex', gap:8, alignItems:'center' }}><input type="checkbox" checked={newsSettings.generateImages !== false} onChange={e=>setNewsSettings({...newsSettings,generateImages:e.target.checked})} /> <span>Generate images for scheduled runs</span></label>
                    <label className="field" style={{ minWidth:170 }}><span className="field__label">Mode</span>
                      <select className="field__input" value={newsSettings.mode||'draft'} onChange={e=>setNewsSettings({...newsSettings,mode:e.target.value})}>
                        <option value="draft">Save as draft</option>
                        <option value="auto_publish">Auto-publish</option>
                      </select>
                    </label>
                  </div>
                  <label className="field"><span className="field__label">Banned topics (one per line)</span><textarea className="field__input field__input--area" rows={2} value={newsSettings.bannedTopicsText||''} onChange={e=>setNewsSettings({...newsSettings,bannedTopicsText:e.target.value})} /></label>
                  <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
                    <button className="btn btn--primary" type="submit" disabled={busy==='settings'}><span>{busy==='settings'?'Saving...':'Save settings'}</span></button>
                    <span className="kt-muted" style={{ fontSize:12 }}>Gemini key: {newsSettings ? 'configured on server' : '...'}</span>
                  </div>
                </>}
              </form>
            </div>

            <div className="kt-panel">
              <div style={{ display:'flex', justifyContent:'space-between', gap:12, alignItems:'center', flexWrap:'wrap', marginBottom:12 }}>
                <strong>Articles ({articles.length})</strong>
                <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                  <select className="field__input" style={{ width:'auto' }} value={articleFilter.status} onChange={e=>setArticleFilter(f=>({...f,status:e.target.value}))}>
                    <option value="">All statuses</option><option value="draft">Draft</option><option value="published">Published</option><option value="needs_review">Needs review</option><option value="scheduled">Scheduled</option>
                  </select>
                  <select className="field__input" style={{ width:'auto' }} value={articleFilter.type} onChange={e=>setArticleFilter(f=>({...f,type:e.target.value}))}>
                    <option value="">AI + Manual</option><option value="ai">AI</option><option value="manual">Manual</option>
                  </select>
                  <button className="btn btn--outline" onClick={()=>loadNews()}><span>Refresh</span></button>
                </div>
              </div>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:12 }}>
                <label style={{ display:'flex', gap:8, alignItems:'center', fontSize:13 }}><input type="checkbox" onChange={e=>toggleAll(e.target.checked)} /> Select all</label>
                <button className="btn btn--outline" onClick={()=>bulk('publish')}><span>Publish</span></button>
                <button className="btn btn--outline" onClick={()=>bulk('unpublish')}><span>Unpublish</span></button>
                <button className="btn btn--outline" onClick={()=>bulk('needs_review')}><span>Needs review</span></button>
                <button className="btn btn--outline" onClick={()=>bulk('delete')}><span>Delete</span></button>
              </div>
              <div style={{ display:'grid', gap:10 }}>
                {articles.length === 0 && <p style={{ opacity:.7 }}>No articles yet.</p>}
                {articles.map(a => (
                  <div key={a.id} className="kt-article-row">
                    <input type="checkbox" checked={!!a._sel} onChange={()=>toggleSel(a.id)} aria-label={`Select ${a.title}`} />
                    {a.cover_image
                      ? <img className="kt-thumb" src={a.cover_image} alt="" loading="lazy" />
                      : <div className="kt-thumb kt-thumb--empty" aria-hidden="true">KIYAR</div>}
                    <div style={{ flex:1, minWidth:200 }}>
                      <div style={{ fontWeight:700, display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' }}>
                        <span>{a.title}</span>
                        <span className="kt-badge">{a.status}</span>
                        {a.image_source && <span className="kt-badge kt-badge--accent">{a.image_source.replace('-',' ')}</span>}
                        {a.video_url && <span className="kt-badge">video</span>}
                      </div>
                      <div className="kt-muted" style={{ fontSize:12, marginTop:4 }}>
                        {a.is_ai ? 'AI' : 'Manual'} · {a.category} · {a.source_name ? `Source: ${a.source_name}` : 'No source'} · {a.published_at ? new Date(a.published_at).toLocaleString() : new Date(a.created_at).toLocaleString()}
                      </div>
                      {a.excerpt && <div className="kt-muted" style={{ fontSize:13, marginTop:6, lineHeight:1.5 }}>{a.excerpt}</div>}
                    </div>
                    <div style={{ display:'flex', gap:6, flexWrap:'wrap', alignItems:'flex-start' }}>
                      {a.status !== 'published' && <button className="btn btn--primary" onClick={()=>publishArticle(a.id,'published')}><span>Publish</span></button>}
                      {a.status === 'published' && <button className="btn btn--outline" onClick={()=>publishArticle(a.id,'draft')}><span>Unpublish</span></button>}
                      <button className="btn btn--outline" onClick={()=>openEditArticle(a)}><span>Edit</span></button>
                      {a.is_ai && <button className="btn btn--outline" disabled={busy==='regen-'+a.id} onClick={()=>regenerate(a.id)}><span>{busy==='regen-'+a.id?'...':'Regenerate'}</span></button>}
                      <button className="btn btn--outline" onClick={()=>deleteArticle(a.id)}><span>Delete</span></button>
                      {a.status === 'published' && <a className="btn btn--outline" href={`/insights/${a.slug}`} target="_blank" rel="noreferrer"><span>View</span></a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="kt-panel">
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap' }}>
                <strong>AI run log{runs.length ? ` (${runs.length})` : ''}</strong>
                {runs.length > 0 && <button type="button" className="btn btn--outline" onClick={clearRuns} disabled={!!busy}><span>Clear log</span></button>}
              </div>
              <div style={{ display:'grid', gap:10, marginTop:12 }}>
                {runs.length === 0 && <p className="kt-muted">No runs yet.</p>}
                {runs.slice(0,20).map(run => (
                  <details key={run.id} className="kt-log-row">
                    <summary style={{ cursor:'pointer' }}>
                      #{run.id} · {run.trigger_type} · {run.status} · created {run.created_count} · {new Date(run.started_at).toLocaleString()} · tokens ~{run.tokens_estimate} · cost ~${run.cost_estimate}
                    </summary>
                    <div style={{ marginTop:10, fontSize:13, display:'grid', gap:8 }}>
                      {run.note && <div><strong>Note:</strong> {run.note}</div>}
                      <div><strong>Searched:</strong> {(run.searched||[]).join(' | ') || '-'}</div>
                      <div><strong>Selected:</strong> {(run.selected||[]).map(x=>`${x.title}${x.image_source ? ` [image: ${x.image_source}]` : ''}`).join(' | ') || '-'}</div>
                      <div><strong>Skipped:</strong> {(run.skipped||[]).map(x=>`${x.title || x.title_or_topic}: ${x.reason}`).join(' | ') || '-'}</div>
                      <div><strong>Errors:</strong> {(run.errors||[]).join(' | ') || '-'}</div>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'news' && editingArticle && (
          <form onSubmit={saveArticle} style={{ display:'grid', gap:14, maxWidth: 980 }}>
            <div style={{ display:'flex', justifyContent:'space-between', gap:12, flexWrap:'wrap' }}>
              <h3 style={{ margin:0 }}>{editingArticle === 'new' ? 'New article' : 'Edit article'}</h3>
              <button type="button" className="btn btn--outline" onClick={()=>setEditingArticle(null)}><span>Back</span></button>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:14 }}>
              <label className="field"><span className="field__label">Title *</span><input className="field__input" value={aForm.title} onChange={e=>setAF('title',e.target.value)} required /></label>
              <label className="field"><span className="field__label">Slug</span><input className="field__input" value={aForm.slug} onChange={e=>setAF('slug',e.target.value)} placeholder="auto-from-title" /></label>
              <label className="field"><span className="field__label">Category</span><input className="field__input" value={aForm.category} onChange={e=>setAF('category',e.target.value)} placeholder="AI / Software / Startups..." /></label>
              <label className="field"><span className="field__label">Author</span><input className="field__input" value={aForm.author} onChange={e=>setAF('author',e.target.value)} /></label>
              <label className="field"><span className="field__label">Source name</span><input className="field__input" value={aForm.source_name} onChange={e=>setAF('source_name',e.target.value)} /></label>
              <label className="field"><span className="field__label">Source URL</span><input className="field__input" value={aForm.source_url} onChange={e=>setAF('source_url',e.target.value)} placeholder="https://..." /></label>
              <label className="field"><span className="field__label">Status</span>
                <select className="field__input" value={aForm.status} onChange={e=>setAF('status',e.target.value)}>
                  <option value="draft">Draft</option><option value="published">Published</option><option value="needs_review">Needs review</option><option value="scheduled">Scheduled</option>
                </select>
              </label>
              {aForm.status === 'scheduled' && (
                <label className="field"><span className="field__label">Publish at (Africa/Addis Ababa)</span>
                  <input className="field__input" type="datetime-local" value={aForm.scheduled_at ? aForm.scheduled_at.slice(0,16) : ''} onChange={e=>setAF('scheduled_at',e.target.value)} required />
                </label>
              )}
            </div>
            <div className="kt-panel">
              <div style={{ display:'flex', justifyContent:'space-between', gap:10, alignItems:'center', flexWrap:'wrap', marginBottom:12 }}>
                <strong>Cover image &amp; video</strong>
                <span className="kt-muted" style={{ fontSize:12 }}>Image auto-normalized to 1200×630 · Video: YouTube, Vimeo, or uploaded MP4/WebM</span>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'minmax(220px, 320px) 1fr', gap:16, alignItems:'start' }}>
                <div className="kt-media-preview">
                  {aForm.cover_image ? <img src={aForm.cover_image} alt="Cover preview" /> : <div className="kt-media-placeholder">Cover preview</div>}
                </div>
                <div style={{ display:'grid', gap:10 }}>
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                    <label className="btn btn--primary" style={{ cursor:'pointer', margin:0 }}>
                      <span>{uploadingCover ? 'Uploading...' : 'Upload image'}</span>
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden disabled={uploadingCover} onChange={e=>{ uploadCoverFile(e.target.files?.[0]); e.target.value='' }} />
                    </label>
                    {aForm.cover_image && <button type="button" className="btn btn--outline" onClick={()=>{ setAF('cover_image',''); setAF('image_credit',''); setAF('image_source','') }}><span>Remove image</span></button>}
                    {aForm.cover_image && <span className="kt-badge kt-badge--accent">{aForm.image_source || 'custom'}</span>}
                  </div>
                  <label className="field"><span className="field__label">Cover image URL</span><input className="field__input" value={aForm.cover_image} onChange={e=>setAF('cover_image',e.target.value)} placeholder="/uploads/... or https://..." /></label>
                  <label className="field"><span className="field__label">Image credit (optional)</span><input className="field__input" value={aForm.image_credit} onChange={e=>setAF('image_credit',e.target.value)} placeholder="e.g. Photo: Reuters" /></label>
                  <label className="field"><span className="field__label">Video URL (optional)</span><input className="field__input" value={aForm.video_url} onChange={e=>setAF('video_url',e.target.value)} placeholder="https://www.youtube.com/watch?v=... or /uploads/clip.mp4" /></label>
                </div>
              </div>
            </div>
            <label className="field"><span className="field__label">Tags (comma separated)</span><input className="field__input" value={aForm.tags} onChange={e=>setAF('tags',e.target.value)} /></label>
            <label className="field"><span className="field__label">Excerpt</span><textarea className="field__input field__input--area" rows={3} value={aForm.excerpt} onChange={e=>setAF('excerpt',e.target.value)} /></label>
            <label className="field"><span className="field__label">Body (HTML or plain text; paragraphs supported)</span><textarea className="field__input field__input--area" rows={14} value={aForm.content} onChange={e=>setAF('content',e.target.value)} placeholder="Write the article..." /></label>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:14 }}>
              <label className="field"><span className="field__label">SEO title</span><input className="field__input" value={aForm.seo_title} onChange={e=>setAF('seo_title',e.target.value)} /></label>
              <label className="field"><span className="field__label">SEO description</span><input className="field__input" value={aForm.seo_description} onChange={e=>setAF('seo_description',e.target.value)} /></label>
            </div>
            <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
              <button className="btn btn--primary" type="submit" disabled={loading}><span>{loading?'Saving...':'Save article'}</span></button>
              <button type="button" className="btn btn--outline" onClick={()=>setAF('status','published')}><span>Mark as published</span></button>
              <button type="button" className="btn btn--outline" onClick={()=>setAF('status','needs_review')}><span>Needs review</span></button>
            </div>
          </form>
        )}
        {tab === 'requests' && (
          <div style={{ display:'grid', gap:12 }}>
            <p style={{ opacity:.8 }}>{requests.length} request(s)</p>
            {requests.length === 0 && <p style={{ opacity:.7 }}>No requests yet. Contact form submissions will appear here.</p>}
            {requests.map(r => (
              <RequestCard key={r.id} r={r} onStatus={setRequestStatus} onDelete={deleteRequest} onSaveNotes={saveNotes} replyLink={replyLink(r)} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function RequestCard({ r, onStatus, onDelete, onSaveNotes, replyLink }) {
  const [notes, setNotes] = useState(r.notes || '')
  const [open, setOpen] = useState(false)
  useEffect(() => { setNotes(r.notes || '') }, [r.notes])
  const badge = r.status === 'new' ? '#f59e0b' : r.status === 'contacted' ? '#60a5fa' : '#34d399'
  return (
    <div style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:14, padding:16 }}>
      <div style={{ display:'flex', justifyContent:'space-between', gap:12, flexWrap:'wrap', alignItems:'flex-start' }}>
        <div>
          <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
            <strong>{r.name}</strong>
            <span style={{ fontSize:12, padding:'3px 8px', borderRadius:999, background:'rgba(255,255,255,0.06)', border:`1px solid ${badge}`, color:badge }}>{r.status}</span>
            <span style={{ fontSize:12, opacity:.65 }}>{r.service}</span>
          </div>
          <div style={{ fontSize:13, opacity:.75, marginTop:4 }}>{r.contact} • {new Date(r.created_at).toLocaleString()}</div>
        </div>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          <a className="btn btn--primary" href={replyLink} target="_blank" rel="noopener noreferrer"><span>Reply</span></a>
          <button className="btn btn--outline" onClick={() => setOpen(o=>!o)}><span>{open ? 'Hide' : 'View'}</span></button>
        </div>
      </div>
      {open && (
        <div style={{ marginTop:14, display:'grid', gap:12 }}>
          <div style={{ whiteSpace:'pre-wrap', background:'rgba(0,0,0,0.2)', padding:12, borderRadius:10, fontSize:14 }}>{r.message}</div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
            <span style={{ fontSize:13, opacity:.75 }}>Status:</span>
            {['new','contacted','done'].map(s => (
              <button key={s} className={`btn ${r.status===s?'btn--primary':'btn--outline'}`} onClick={() => onStatus(r.id, s)}><span>{s}</span></button>
            ))}
            <button className="btn btn--outline" onClick={() => onDelete(r.id)}><span>Delete</span></button>
          </div>
          <label className="field">
            <span className="field__label">Internal notes</span>
            <textarea className="field__input field__input--area" rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Notes about this lead..." />
          </label>
          <div><button className="btn btn--outline" onClick={() => onSaveNotes(r.id, notes)}><span>Save notes</span></button></div>
        </div>
      )}
    </div>
  )
}
