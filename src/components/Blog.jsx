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

const ARROW = <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
const SEARCH = <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.8"/><path d="M13.5 13.5L18 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>

function CardMedia({ article, badge }) {
  const src = mediaUrl(article.cover_image)
  return (
    <div className="post-card__media">
      {src ? (
        <img src={src} alt={article.title} loading="lazy" decoding="async" />
      ) : (
        <div style={{ width:'100%', height:'100%', display:'grid', placeItems:'center' }}>
          <BrandMark size={72} />
        </div>
      )}
      {badge && <span className="post-card__badge">{badge}</span>}
    </div>
  )
}

function ArticleCard({ article, featured = false }) {
  const href = `/insights/${article.slug}`
  return (
    <a className={`post-card reveal ${featured ? 'post-card--featured' : ''}`} href={href}>
      <CardMedia article={article} badge={featured ? 'Featured story' : ''} />
      <div className="post-card__body">
        <div className="post-card__meta">
          <span className="post-card__tag">{article.category || 'Technology'}</span>
          <span className="post-card__time">{formatDate(article.published_at || article.created_at)}{article.is_ai ? ' · AI-assisted' : ''}</span>
        </div>
        <h3 className="post-card__title">{article.title}</h3>
        {article.excerpt && <p className="post-card__excerpt">{article.excerpt}</p>}
        <div className="post-card__foot">
          <span>{featured ? (article.author || 'Fuad Nesredin') : (article.is_ai ? 'AI-assisted' : (article.author || 'Kiyar Tech'))}</span>
          <span className="post-card__link">{featured ? 'Read story' : 'Read'} {ARROW}</span>
        </div>
      </div>
    </a>
  )
}

function Skeleton({ featured = false }) {
  return (
    <div className={`news-skeleton ${featured ? 'post-card--featured' : ''}`} aria-hidden="true">
      <div className="news-skeleton__media" />
      <div className="news-skeleton__body">
        <div className="news-skeleton__line news-skeleton__line--short" />
        <div className="news-skeleton__line news-skeleton__line--title" />
        <div className="news-skeleton__line news-skeleton__line--text" />
        <div className="news-skeleton__line news-skeleton__line--short" />
      </div>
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
    <>
      {!homeMode && (
        <section className="news-hero">
          <div className="container">
            <p className="section-label"><span>Insights</span></p>
            <h1>Technology news &amp; insights</h1>
            <p className="section-lead">AI, software, startups, Africa tech, product launches, and practical lessons from Kiyar Tech.</p>
            <div className="news-hero__strip">
              <span><i className="dot" /> <strong>Original reporting &amp; explainers</strong></span>
              <span>·</span>
              <span>Addis Ababa, Ethiopia</span>
            </div>
          </div>
        </section>
      )}
      <section className={`section blog ${homeMode ? '' : 'news-list-section'}`} id="insights">
        <div className="container">
          {showHeader && homeMode && (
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
                <div className="news-search__wrap">
                  {SEARCH}
                  <input
                    type="search"
                    value={q}
                    onChange={e => { setPage(1); setQ(e.target.value) }}
                    placeholder="Search articles..."
                    aria-label="Search articles"
                  />
                </div>
                {q && <button type="button" className="btn btn--outline" onClick={() => { setPage(1); setQ('') }}><span>Clear</span></button>}
                {!q && <button type="submit" className="btn btn--primary" aria-label="Search"><span>Search</span></button>}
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

          {loading && (
            <div className="news-grid" aria-busy="true" aria-label="Loading articles">
              {!homeMode && <Skeleton featured />}
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </div>
          )}

          {!loading && articles.length === 0 && (
            <div className="news-empty reveal">
              <div className="news-empty__icon">{SEARCH}</div>
              <h3>{q || category !== 'All' ? 'No matching articles' : 'No published articles yet'}</h3>
              <p>{q || category !== 'All' ? 'Try another search or category.' : 'New technology articles will appear here when they are published.'}</p>
              {(q || category !== 'All') && (
                <button className="btn btn--outline" type="button" onClick={() => { setPage(1); setQ(''); setCategory('All') }}><span>Reset filters</span></button>
              )}
            </div>
          )}

          {!loading && featured && <ArticleCard article={featured} featured />}

          {!loading && list.length > 0 && (
            <div className="news-grid">
              {list.map((a) => <ArticleCard key={a.slug || a.id} article={a} />)}
            </div>
          )}

          {!loading && !homeMode && totalPages > 1 && (
            <nav className="news-pagination" aria-label="Article pages">
              <button className="btn btn--outline" disabled={page<=1} onClick={()=>{ setPage(p=>p-1); window.scrollTo({top:0,behavior:'smooth'}) }}><span>Previous</span></button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn--outline" disabled={page>=totalPages} onClick={()=>{ setPage(p=>p+1); window.scrollTo({top:0,behavior:'smooth'}) }}><span>Next</span></button>
            </nav>
          )}

          {homeMode && articles.length > 0 && (
            <div style={{ marginTop: 28 }}>
              <a className="btn btn--outline" href="/insights"><span>All insights</span></a>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
