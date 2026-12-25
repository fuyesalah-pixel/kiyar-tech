import { useEffect, useState } from 'react'
import { projects as defaultProjects } from '../data/projects'
import { api } from '../lib/api'

function normalize(p) {
  return { ...p, caseStudy: p.caseStudy || p.case_study || {} }
}

export default function Projects() {
  const [items, setItems] = useState(defaultProjects.map(normalize))

  useEffect(() => {
    let alive = true
    api.getProjects().then((d) => {
      if (alive && d.projects && d.projects.length) setItems(d.projects.map(normalize))
    }).catch(() => {})
    return () => { alive = false }
  }, [])

  return (
    <section className="section projects" id="work">
      <div className="container">
        <div className="projects__head">
          <div>
            <p className="section-label reveal">
              <span>Our work</span>
            </p>
            <h2 className="section-title reveal">
              Products we&apos;ve
              <span className="hero__title-line">brought to <span className="accent">life.</span></span>
            </h2>
          </div>
          <p className="section-lead reveal">
            We don&apos;t just talk about quality - we ship it. Here are some of the digital
            products we&apos;ve designed and developed for our clients and partners.
          </p>
        </div>

        <div className="projects__grid">
          {items.map((p) => (
            <article className="project-card reveal" key={p.id}>
              <a className={`project-card__media ${p.id === 'togt-travel-app' ? 'project-card__media--app' : ''}`} href={`#work/${p.id}`} aria-label={`Open ${p.name} case study`}>
                <img
                  className={`project-card__img ${p.id === 'togt-travel-app' ? 'project-card__img--app' : ''}`}
                  src={p.image}
                  alt={`${p.name} screenshot`}
                  loading="lazy"
                />
                <div className="project-card__overlay">
                  <span className="project-card__overlay-btn">
                    View case study
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/>
                    </svg>
                  </span>
                </div>
              </a>
              <div className="project-card__body">
                <div className="project-card__meta">
                  <span className="project-card__category">{p.category}</span>
                  <span className="project-card__industry">{p.industry}</span>
                </div>
                <h3 className="project-card__title">{p.name}</h3>
                <p className="project-card__desc">{p.description}</p>
                <div className="project-card__actions">
                  <a className="project-card__link" href={`#work/${p.id}`}>
                    <span>View case study</span>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/></svg>
                  </a>
                  <a className="project-card__link project-card__link--muted" href={p.url} target="_blank" rel="noopener noreferrer">
                    <span>{p.cta}</span>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/></svg>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>

        <p className="projects__more reveal">
          <span className="projects__more-dot" aria-hidden="true" />
          And more projects in the works. We&apos;re always building something new.
        </p>
      </div>
    </section>
  )
}
