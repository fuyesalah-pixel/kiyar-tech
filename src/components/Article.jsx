import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useReveal } from '../hooks/useReveal'
import Seo from './Seo'
import NotFound from './NotFound'

function formatDate(d) {
  if (!d) return ''
  const dt = new Date(d)
  if (Number.isNaN(dt.getTime())) return String(d).slice(0,10)
  return dt.toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })
}

function absoluteImage(cover) {
  if (!cover) return 'https://kiyar.store/og-image.png'
  if (/^https?:\/\//i.test(cover)) return cover
  if (cover.startsWith('/')) return `https://kiyar.store${cover}`
  return 'https://kiyar.store/og-image.png'
}

function mediaUrl(cover) {
  if (!cover) return ''
  return /^(https?:\/\/|\/)/i.test(cover) ? cover : ''
}

function videoEmbed(raw) {
  const url = String(raw || '').trim()
  if (!url) return null
  if (/^\/uploads\/[a-zA-Z0-9._-]+\.(mp4|webm|ogg)$/i.test(url)) return { type: 'file', src: url }
  try {
    const u = new URL(url)
    const host = u.hostname.toLowerCase().replace(/^www\./, '')
    if (host === 'youtube-nocookie.com') {
      const id = u.pathname.match(/^\/embed\/([A-Za-z0-9_-]{6,20})/)?.[1]
      return id ? { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` } : null
    }
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).match(/^[A-Za-z0-9_-]{6,20}$/)?.[0]
      return id ? { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` } : null
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{6,20})/)?.[1]
      return id ? { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` } : null
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = u.pathname.match(/(\d{6,12})/)?.[1]
      return id ? { type: 'iframe', src: `https://player.vimeo.com/video/${id}` } : null
    }
  } catch {}
  return null
}

const ARROW = <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>

export default function Article({ slug }) {
  const [article, setArticle] = useState(null)
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [copied, setCopied] = useState(false)

  useReveal([loading, article])

  useEffect(() => {
    let dead = false
    setLoading(true); setMissing(false); setCopied(false)
    api.getArticle(slug).then(d => {
      if (dead) return
      setArticle(d.article); setRelated(d.related || [])
    }).catch(() => { if (!dead) setMissing(true) }).finally(() => { if (!dead) setLoading(false) })
    return () => { dead = true }
  }, [slug])

  if (loading) return <section className="news-hero"><div className="container"><p style={{ color:'var(--ink-muted)' }}>Loading article...</p></div></section>
  if (missing || !article) return <NotFound />

  const canonical = `https://kiyar.store/insights/${article.slug}`
  const image = absoluteImage(article.cover_image)
  const embed = videoEmbed(article.video_url)
  const category = article.category || 'Technology'
  const author = article.author || 'Fuad Nesredin'
  const jsonLd = {
    '@context':'https://schema.org',
    '@graph':[
      { '@type':'NewsArticle', headline: article.title, description: article.seo_description || article.excerpt, datePublished: article.published_at || article.created_at, dateModified: article.updated_at || article.published_at || article.created_at, author: /fuad\s+nesredin/i.test(article.author || '') ? { '@type':'Person', name:'Fuad Nesredin' } : { '@type':'Organization', name: article.author || 'Kiyar Tech', url:'https://kiyar.store' }, publisher: { '@type':'Organization', name:'Kiyar Tech', url:'https://kiyar.store', logo:{ '@type':'ImageObject', url:'https://kiyar.store/favicon.svg' } }, mainEntityOfPage: canonical, image:[image], articleSection: category },
      { '@type':'BreadcrumbList', itemListElement:[ { '@type':'ListItem', position:1, name:'Home', item:'https://kiyar.store/' }, { '@type':'ListItem', position:2, name:'Insights', item:'https://kiyar.store/insights' }, { '@type':'ListItem', position:3, name:article.title, item:canonical } ] }
    ]
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(canonical); setCopied(true); setTimeout(() => setCopied(false), 2200) } catch {}
  }

  return (
    <article className="case">
      <Seo title={`${article.seo_title || article.title} | Kiyar Tech`} description={article.seo_description || article.excerpt || ''} path={`/insights/${article.slug}`} image={image} type="article" jsonLd={jsonLd} />
      <section className="news-hero">
        <div className="container">
          <nav className="news-crumbs" aria-label="Breadcrumb">
            <a href="/">Home</a><span className="sep">/</span>
            <a href="/insights">Insights</a><span className="sep">/</span>
            <span>{category}</span>
          </nav>
          <p className="section-label"><span>{category}</span></p>
          <h1>{article.title}</h1>
          {article.excerpt && <p className="section-lead">{article.excerpt}</p>}
          <div className="news-byline">
            <div className="news-byline__avatar" aria-hidden="true">KT</div>
            <div className="news-byline__text">
              <span className="news-byline__author">{author}</span>
              <span className="news-byline__meta">{formatDate(article.published_at || article.created_at)} · Kiyar Tech, Addis Ababa</span>
            </div>
            {article.is_ai && <span className="news-ai-pill">AI-assisted</span>}
          </div>
        </div>
      </section>
      <section className="section news-article-shell">
        <div className="container news-article-inner">
          {article.cover_image && mediaUrl(article.cover_image) && (
            <figure className="news-cover reveal">
              <img src={mediaUrl(article.cover_image)} alt={article.title} loading="eager" decoding="async" />
              {article.image_credit && <figcaption>Image: {article.image_credit}</figcaption>}
            </figure>
          )}
          {embed && (
            <div className="news-video reveal">
              {embed.type === 'iframe'
                ? <iframe src={embed.src} title={`${article.title} video`} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                : <video src={embed.src} controls preload="metadata" playsInline />}
            </div>
          )}
          <div className="news-body" dangerouslySetInnerHTML={{ __html: article.content }} />

          {(article.tags || []).length > 0 && <div className="news-tags">{article.tags.map(t => <span key={t} className="news-tag">{t}</span>)}</div>}

          {(article.source_url || article.is_ai) && (
            <div className="news-callouts">
              {article.source_url && (
                <div className="news-source">
                  <strong>Source</strong>
                  <p style={{ margin:0 }}>
                    Based on reporting from {article.source_name || 'source'}: <a href={article.source_url} target="_blank" rel="noopener noreferrer nofollow">{article.source_url}</a>
                  </p>
                </div>
              )}
              {article.is_ai && (
                <div className="news-note">
                  <strong>Editorial disclosure</strong>
                  Written with AI assistance. {article.source_name ? `Source: ${article.source_name}.` : ''} Reviewed before publishing when required by Kiyar Tech's editorial settings.
                </div>
              )}
            </div>
          )}

          <div className="news-share">
            <span className="news-share__label">Share</span>
            <a className="btn btn--primary" href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(canonical)}&text=${encodeURIComponent(article.title)}`} target="_blank" rel="noopener noreferrer"><span>Share on X</span></a>
            <a className="btn btn--outline" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`} target="_blank" rel="noopener noreferrer"><span>LinkedIn</span></a>
            <a className="btn btn--outline" href={`https://t.me/share/url?url=${encodeURIComponent(canonical)}&text=${encodeURIComponent(article.title)}`} target="_blank" rel="noopener noreferrer"><span>Telegram</span></a>
            <button type="button" className="btn btn--outline" onClick={copyLink}><span>{copied ? 'Link copied' : 'Copy link'}</span></button>
          </div>

          {related.length > 0 && (
            <div className="news-related">
              <div className="news-related__head">
                <div>
                  <p className="section-label"><span>More insights</span></p>
                  <h2>Related articles</h2>
                </div>
                <a className="news-back" href="/insights"><span>All insights</span> {ARROW}</a>
              </div>
              <div className="news-grid">
                {related.map(r => (
                  <a key={r.slug} className="post-card" href={`/insights/${r.slug}`}>
                    <div className="post-card__body">
                      <div className="post-card__meta"><span className="post-card__tag">{r.category || 'Technology'}</span></div>
                      <h3 className="post-card__title">{r.title}</h3>
                      {r.excerpt && <p className="post-card__excerpt">{r.excerpt}</p>}
                      <div className="post-card__foot"><span className="post-card__link">Read {ARROW}</span></div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </article>
  )
}
