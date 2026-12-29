import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useReveal } from '../hooks/useReveal'
import { BrandMark } from './BrandMark'

const CATS = ['All','AI','Software','Startups','Africa Tech','Product Launches','Open Source','Tech People']

function formatDate(d) {
  if (!d) return ''
  const dt = new Date(d)
  if (Number.isNaN(dt.getTime())) return String(d).slice(0,10)
  return dt.toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })
}

function mediaUrl(cover) {
  if (!cover) return ''
  return /^(https?:\/\/|\/)/i.test(cover) ? cover : ''
}

function CardMedia({ article, badge }) {
  const src = mediaUrl(article.cover_image)
  return (
    <div className="post-card__media">
      {src ? (
        <img src={src} alt={article.title} loading="lazy" decoding="async" />
      ) : (
        <div style={{ width:'100%', height:'100%', display:'grid', placeItems:'center', background:'radial-gradient(circle at 78% 22%, rgba(255,106,19,.32), transparent 46%), linear-gradient(135deg, #2F3A47, #202A35)' }}>
          <BrandMark size={72} />
        </div>
      )}
      {badge && <span className="post-card__badge">{badge}</span>}
    </div>
  )
}

export default function Blog({ limit = 0, showHeader = true, homeMode = false }) {
  const [articles, setArticles] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('All')
  const [loading, setLoading] = useState(true)

  useReveal([loading, articles, page, q, category])

  useEffect(() => {
    let dead = false
    async function load() {
      setLoading(true)
      try {
        if (homeMode) {
          const d = await api.getPublicArticles(limit || 3)
          if (!dead) { setArticles(d.articles || []); setTotal((d.articles||[]).length) }
        } else {
          const d = await api.getArticles({ page, limit: limit || 9, q, category: category === 'All' ? '' : category })
          if (!dead) { setArticles(d.articles || []); setTotal(d.total || 0) }
        }
      } catch {
        if (!dead) { setArticles([]); setTotal(0) }
      } finally { if (!dead) setLoading(false) }
    }
    load()
    return () => { dead = true }
  }, [page, q, category, limit, homeMode])

  const pageSize = limit || 9
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const featured = !homeMode && page === 1 && !q && category === 'All' ? articles[0] : null
  const list = featured ? articles.slice(1) : articles

  return (
    <section className={`section blog ${homeMode ? '' : 'insights-intro'}`} id="insights">
      <div className="container">
        {showHeader && (
          <div className="blog__head">
            <div>
              <p className="section-label reveal"><span>Insights</span></p>
              <h2 className="section-title reveal">
                Tech news and
                <span className="hero__title-line">practical <span className="accent">insights.</span></span>
              </h2>
            </div>
            <p className="section-lead reveal">
              AI, software, startups, Africa tech, product launches, and lessons from building real products.
            </p>
          </div>
        )}

        {!homeMode && (
          <div className="news-controls">
            <form className="news-search" onSubmit={e => e.preventDefault()} role="search">
              <input
                type="search"
                value={q}
                onChange={e => { setPage(1); setQ(e.target.value) }}
                placeholder="Search articles..."
                aria-label="Search articles"
              />
              {q && <button type="button" className="btn btn--outline" onClick={() => { setPage(1); setQ('') }}><span>Clear</span></button>}
            </form>
            <div className="news-filters" role="group" aria-label="Filter by category">
              {CATS.map(c => (
                <button
                  key={c}
                  type="button"
                  className={`news-chip ${category === c ? 'is-active' : ''}`}
                  aria-pressed={category === c}
                  onClick={() => { setPage(1); setCategory(c) }}
                >{c}</button>
              ))}
            </div>
          </div>
        )}

        {loading && <p className="reveal" style={{ color:'var(--ink-muted)' }}>Loading articles...</p>}

        {!loading && articles.length === 0 && (
          <div className="news-empty reveal">
            <h3>{q || category !== 'All' ? 'No matching articles' : 'No published articles yet'}</h3>
            <p>{q || category !== 'All' ? 'Try another search or category.' : 'New technology articles will appear here when they are published.'}</p>
          </div>
        )}

        {!loading && featured && (
          <a className="post-card post-card--featured reveal" href={`/insights/${featured.slug}`}>
            <CardMedia article={featured} badge={featured.category || 'Technology'} />
            <div className="post-card__body">
              <div className="post-card__meta">
                <span className="post-card__tag">{featured.category || 'Technology'}</span>
                <span className="post-card__time">{formatDate(featured.published_at || featured.created_at)}{featured.is_ai ? ' · AI-assisted' : ''}</span>
              </div>
              <h3 className="post-card__title">{featured.title}</h3>
              <p className="post-card__excerpt">{featured.excerpt}</p>
              <div className="post-card__foot">
                <span className="post-card__link">Read article <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/></svg></span>
              </div>
            </div>
          </a>
        )}

        {!loading && list.length > 0 && (
          <div className="news-grid">
            {list.map((a) => (
              <a key={a.slug || a.id} className="post-card reveal" href={`/insights/${a.slug}`}>
                <CardMedia article={a} />
                <div className="post-card__body">
                  <div className="post-card__meta">
                    <span className="post-card__tag">{a.category || 'Technology'}</span>
                    <span className="post-card__time">{formatDate(a.published_at || a.created_at)}</span>
                  </div>
                  <h3 className="post-card__title">{a.title}</h3>
                  <p className="post-card__excerpt">{a.excerpt}</p>
                  <div className="post-card__foot">
                    <span>{a.is_ai ? 'AI-assisted' : (a.author || 'Kiyar Tech')}</span>
                    <span className="post-card__link">Read <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/></svg></span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}

        {!homeMode && totalPages > 1 && (
          <div className="news-pagination">
            <button className="btn btn--outline" disabled={page<=1} onClick={()=>setPage(p=>p-1)}><span>Previous</span></button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn--outline" disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)}><span>Next</span></button>
          </div>
        )}

        {homeMode && articles.length > 0 && (
          <div style={{ marginTop: 26 }}>
            <a className="btn btn--outline" href="/insights"><span>All insights</span></a>
          </div>
        )}
      </div>
    </section>
  )
}
