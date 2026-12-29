import { services } from '../data/services'
import Seo from './Seo'
import NotFound from './NotFound'

export default function ServicePage({ serviceId }) {
  const service = services.find((s) => s.id === serviceId)
  if (!service) return <NotFound />

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: service.name,
        serviceType: service.name,
        provider: { '@type': 'Organization', name: 'Kiyar Tech', url: 'https://kiyar.store' },
        areaServed: { '@type': 'Country', name: 'Ethiopia' },
        url: `https://kiyar.store/services/${service.id}`,
        description: service.metaDescription,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://kiyar.store/' },
          { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://kiyar.store/#services' },
          { '@type': 'ListItem', position: 3, name: service.name, item: `https://kiyar.store/services/${service.id}` },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: service.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  }

  return (
    <article className="case">
      <Seo title={`${service.title} | Kiyar Tech`} description={service.metaDescription} path={`/services/${service.id}`} jsonLd={jsonLd} />
      <section className="case__hero">
        <div className="container case__hero-inner">
          <div className="case__hero-copy">
            <a className="case__back" href="/">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M13 7H1M1 7L5 3M1 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>Back to home</span>
            </a>
            <p className="section-label reveal"><span>Service</span></p>
            <h1 className="case__title reveal" style={{ marginTop: 8 }}>{service.name}</h1>
            <p className="case__headline reveal">{service.headline}</p>
            <p className="case__lead reveal">{service.intro}</p>
            <div className="case__actions reveal">
              <a className="btn btn--primary" href="/contact"><span>Start a project</span></a>
              <a className="btn btn--outline" href="/work"><span>See our work</span></a>
            </div>
          </div>
        </div>
      </section>

      <section className="section case__body">
        <div className="container">
          <div className="case__grid case__grid--bottom">
            <div className="case__panel">
              <p className="case__block-label">What you get</p>
              <h2 className="case__panel-title">What’s included</h2>
              <ul className="case__list">
                {service.points.map((p) => (
                  <li key={p}><span className="case__list-dot" aria-hidden="true" /><span>{p}</span></li>
                ))}
              </ul>
            </div>
            <div className="case__panel case__panel--accent">
              <p className="case__block-label">Kiyar Tech</p>
              <h2 className="case__panel-title">Built in Addis Ababa, for real businesses</h2>
              <p className="case__block-text">
                Kiyar Tech is a software company in Addis Ababa, Ethiopia. We build reliable digital products with clear communication and practical engineering.
              </p>
              <div className="case__panel-cta">
                <a className="project-card__link" href="/contact"><span>Talk to us</span><svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/></svg></a>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 48 }}>
            <p className="case__block-label">FAQ</p>
            <h2 className="case__block-title">Common questions</h2>
            <div style={{ display: 'grid', gap: 16, marginTop: 20, maxWidth: 900 }}>
              {service.faqs.map((f) => (
                <div key={f.q} style={{ padding: 20, border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, background: 'rgba(255,255,255,0.03)' }}>
                  <h3 style={{ margin: 0, fontSize: 18, color: '#F4F7FA' }}>{f.q}</h3>
                  <p style={{ margin: '10px 0 0', color: 'rgba(244,247,250,0.74)', lineHeight: 1.75 }}>{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </article>
  )
}
