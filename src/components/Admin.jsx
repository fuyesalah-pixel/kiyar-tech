import { useEffect, useState } from 'react'
import { projects as defaultProjects } from '../data/projects'
import { posts as defaultPosts } from '../data/posts'

const KEY = 'kt_cms'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { projects: defaultProjects, posts: defaultPosts }
    return JSON.parse(raw)
  } catch {
    return { projects: defaultProjects, posts: defaultPosts }
  }
}

export default function Admin() {
  const [data, setData] = useState(load)
  const [msg, setMsg] = useState('')

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(data)) }, [data])

  function exportJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'kiyartech-cms.json'
    a.click()
    URL.revokeObjectURL(a.href)
    setMsg('Exported JSON.')
  }

  function reset() {
    const fresh = { projects: defaultProjects, posts: defaultPosts }
    setData(fresh)
    localStorage.setItem(KEY, JSON.stringify(fresh))
    setMsg('Reset to defaults.')
  }

  return (
    <section className="section" style={{ paddingTop: 120 }}>
      <div className="container">
        <p className="section-label"><span>Admin / CMS (local foundation)</span></p>
        <h2 className="section-title">Content Manager</h2>
        <p className="section-lead" style={{ marginBottom: 24 }}>
          Simple local CMS foundation. Edit JSON, save to browser storage, and export for your backend/CMS integration.
        </p>
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <button className="btn btn--primary" onClick={exportJson}><span>Export JSON</span></button>
          <button className="btn btn--outline" onClick={reset}><span>Reset defaults</span></button>
        </div>
        {msg && <p style={{ marginBottom: 12, color: 'var(--ink-muted)' }}>{msg}</p>}
        <textarea
          className="field__input field__input--area"
          style={{ minHeight: 420, fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontSize: 12 }}
          value={JSON.stringify(data, null, 2)}
          onChange={(e) => {
            try { setData(JSON.parse(e.target.value)); setMsg('Saved.'); } catch { setMsg('Invalid JSON (not saved).'); }
          }}
        />
      </div>
    </section>
  )
}
