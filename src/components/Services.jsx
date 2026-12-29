const services = [
  { id: 'web-development', num: '01', title: 'Web Development', desc: 'Fast, responsive, and beautiful websites and web platforms tailored to your business - built to impress and engineered to perform.', points: ['Custom design + development', 'Mobile-first & SEO-ready', 'Launch support & handover'],
    icon: (<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5"/><path d="M8 20H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="M7 9L9.5 11.5L7 14" stroke="#FF6A13" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M12 14H15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>) },
  { id: 'mobile-apps', num: '02', title: 'Mobile Apps', desc: "Intuitive mobile experiences that put your product in your customers' hands - designed for delight and built for everyday use.", points: ['Android app development', 'Clean UX & smooth performance', 'Store-ready delivery'],
    icon: (<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.5"/><path d="M10 17H14" stroke="#FF6A13" strokeWidth="1.5" strokeLinecap="round"/></svg>) },
  { id: 'ecommerce', num: '03', title: 'E-Commerce', desc: 'Powerful online stores that make shopping effortless. From product to checkout, we build commerce experiences that convert and scale.', points: ['Product & catalog setup', 'Trusted checkout flow', 'Easy management & growth'],
    icon: (<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 7H21L19 19H5L3 7Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M8 7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7" stroke="#FF6A13" strokeWidth="1.5" strokeLinecap="round"/></svg>) },
  { id: 'custom-systems', num: '04', title: 'Custom Systems', desc: 'Tailored digital systems built around your unique workflow - verification platforms, dashboards, and tools that solve real problems.', points: ['Built around your workflow', 'Secure & scalable architecture', 'Ongoing support options'],
    icon: (<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3L20 7V13C20 17.4 16.5 20 12 21C7.5 20 4 17.4 4 13V7L12 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M9 12L11 14L15 10" stroke="#FF6A13" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>) },
]

export default function Services() {
  return (
    <section className="section services" id="services">
      <div className="container">
        <div className="services__head">
          <div>
            <p className="section-label reveal">
              <span>What we do</span>
            </p>
            <h2 className="section-title reveal">
              Services built around
              <span className="hero__title-line">your <span className="accent">goals.</span></span>
            </h2>
          </div>
          <p className="section-lead reveal">
            We cover the full journey - from strategy and design to development and launch.
            Whatever you&apos;re building, we have the craft to bring it to life.
          </p>
        </div>

        <div className="services__grid">
          {services.map((s) => (
            <article className="service-card reveal" key={s.num}>
              <div className="service-card__top">
                <div className="service-card__icon">{s.icon}</div>
                <span className="service-card__num">{s.num}</span>
              </div>
              <h3 className="service-card__title">{s.title}</h3>
              <p className="service-card__desc">{s.desc}</p>
              <ul className="service-card__points">
                {s.points.map((p) => (
                  <li key={p}><span className="service-card__point-dot" aria-hidden="true" />{p}</li>
                ))}
              </ul>
              <a className="project-card__link" href={`/services/${s.id}`} style={{ marginTop: 16, display: 'inline-flex' }}>
                <span>Learn more</span>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5"/></svg>
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
