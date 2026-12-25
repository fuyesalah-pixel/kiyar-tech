import { useEffect, useMemo, useState } from 'react'
import { api, setToken, hasToken } from '../lib/api'

const emptyProject = {
  name: '', category: 'Web Platform', industry: '', description: '', url: '', cta: 'Visit website',
  image: '', logo: '', published: true, sort_order: 0,
  case_study: { headline: '', problem: '', solution: '', features: [''], results: [''] }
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

  useEffect(() => { if (authed) loadAll() }, [authed])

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
          {['dashboard','projects','requests'].map(t => (
            <button key={t} className={`btn ${tab===t ? 'btn--primary' : 'btn--outline'}`} onClick={() => { setTab(t); setEditing(null); setMsg(''); setErr('') }}>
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
              ['Published', stats?.published ?? '-'],
              ['Total Requests', stats?.requests ?? '-'],
              ['New Requests', stats?.newRequests ?? '-'],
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
