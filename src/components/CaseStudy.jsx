import { useEffect, useState } from 'react'
import { projects as defaultProjects } from '../data/projects'
import { api } from '../lib/api'
import Seo from './Seo'

function normalize(p) { return { ...p, caseStudy: p.caseStudy || p.case_study || {} } }

export default function CaseStudy({ projectId }) {
  const fallback = defaultProjects.map(normalize).find((p) => p.id === projectId) || null
  const [project, setProject] = useState(fallback)

  useEffect(() => {
    let alive = true
    api.getProject(projectId).then((d) => {
      if (alive && d.project) setProject(normalize(d.project))
    }).catch(() => {})
    return () => { alive = false }
  }, [projectId])

  if (!project) {
    return (
      <section className="section case" style={{ paddingTop: 140 }}>
        <div className="container">
          <p className="section-label"><span>Case study</span></p>
          <h1 className="section-title">Project not found</h1>
          <p className="section-lead" style={{ marginTop: 16, marginBottom: 24 }}>
            The case study you&apos;re looking for doesn&apos;t exist.
          </p>
          <a className="btn btn--primary" href="/work"><span>Back to our work</span></a>
        </div>
      </section>
    )
  }

  const cs = project.caseStudy || {}
  const pageUrl = `https://kiyar.store/work/${project.id}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        name: project.name,
        description: project.description,
        url: pageUrl,
        image: project.image ? `https://kiyar.store${project.image}` : undefined,
        creator: { '@type': 'Organization', name: 'Kiyar Tech', url: 'https://kiyar.store' },
        about: project.category,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://kiyar.store/' },
          { '@type': 'ListItem', position: 2, name: 'Work', item: 'https://kiyar.store/work' },
          { '@type': 'ListItem', position: 3, name: project.name, item: pageUrl },
        ],
      },
    ],
  }

  return (
    <article className="case">
      <Seo title={`${project.name} Case Study | Kiyar Tech`} description={project.description} path={`/work/${project.id}`} image={project.image ? `https://kiyar.store${project.image}` : undefined} type="article" jsonLd={jsonLd} />
      <section className="case__hero">
        <div className="container case__hero-inner">
          <div className="case__hero-copy">
            <a className="case__back" href="/work">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M13 7H1M1 7L5 3M1 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>Back to our work</span>
            </a>
            <p className="section-label reveal"><span>Case study</span></p>
            <div className="case__title-row">
              {project.logo && <img className="case__logo" src={project.logo} alt={`${project.name} logo`} />}
              <div>
                <p className="case__kicker">{project.category} • {project.industry}</p>
                <h1 className="case__title">{project.name}</h1>
              </div>
            </div>
            <p className="case__headline">{cs.headline}</p>
            <p className="case__lead">{project.description}</p>
            <div className="case__actions">
              <a className="btn btn--primary" href={project.url} target="_blank" rel="noopener noreferrer">
                <span>{project.cta}</span>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/></svg>
              </a>
              <a className="btn btn--outline" href="/contact"><span>Build something like this</span></a>
            </div>
          </div>
          <div className="case__hero-media">
            <div className={`case__shot ${project.id === 'togt-travel-app' ? 'case__shot--app' : ''}`}>
              <img src={project.image} alt={`${project.name} screenshot`} />
            </div>
          </div>
        </div>
      </section>

      <section className="section case__body">
        <div className="container">
          <div className="case__grid">
            <div className="case__block">
              <p className="case__block-label">The problem</p>
              <h2 className="case__block-title">What needed to be solved</h2>
              <p className="case__block-text">{cs.problem}</p>
            </div>
            <div className="case__block">
              <p className="case__block-label">Our solution</p>
              <h2 className="case__block-title">What we built</h2>
              <p className="case__block-text">{cs.solution}</p>
            </div>
          </div>

          <div className="case__grid case__grid--bottom">
            <div className="case__panel">
              <p className="case__block-label">Key features</p>
              <h3 className="case__panel-title">What&apos;s inside</h3>
              <ul className="case__list">
                {(cs.features || []).map((f) => (
                  <li key={f}>
                    <span className="case__list-dot" aria-hidden="true" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="case__panel case__panel--accent">
              <p className="case__block-label">Results &amp; impact</p>
              <h3 className="case__panel-title">What it delivered</h3>
              <ul className="case__list">
                {(cs.results || []).map((r) => (
                  <li key={r}>
                    <span className="case__list-dot" aria-hidden="true" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
              <div className="case__panel-cta">
                <a className="project-card__link" href={project.url} target="_blank" rel="noopener noreferrer">
                  <span>Visit live project</span>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/></svg>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </article>
  )
}
