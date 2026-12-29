const steps = [
  { num: '01', title: 'Discover', desc: 'We listen, learn your goals, and shape a clear plan for what to build.' },
  { num: '02', title: 'Design', desc: 'We craft interfaces that feel natural, beautiful, and built for your users.' },
  { num: '03', title: 'Build', desc: 'We engineer with care, turning designs into fast, reliable products.' },
  { num: '04', title: 'Launch', desc: 'We ship, support, and help your product grow with confidence.' },
]

const models = [
  {
    title: 'Fixed Project',
    desc: 'Best for a clear scope like a website, app MVP, or a specific system.',
    points: ['Defined scope & timeline', 'Milestone-based delivery', 'Clear handover'],
  },
  {
    title: 'Monthly Support',
    desc: 'For ongoing improvements, new features, and maintenance after launch.',
    points: ['Flexible priorities', 'Continuous updates', 'Reliable support'],
  },
  {
    title: 'Custom Partnership',
    desc: 'For larger products that need long-term collaboration and scaling.',
    points: ['Tailored plan', 'Scalable roadmap', 'Team-level collaboration'],
  },
]

export default function Process() {
  return (
    <section className="section process">
      <div className="container">
        <div className="process__head">
          <p className="section-label section-label--center reveal">
            <span>How we work</span>
          </p>
          <h2 className="section-title reveal" style={{ textAlign: 'center' }}>
            Simple process. <span className="accent">Serious results.</span>
          </h2>
          <p className="section-lead reveal" style={{ textAlign: 'center', margin: '0 auto' }}>
            We keep things clear and collaborative, so you always know where your product stands.
          </p>
        </div>

        <div className="process__grid">
          {steps.map((s) => (
            <div className="process-step reveal" key={s.num}>
              <span className="process-step__num">{s.num}</span>
              <h3 className="process-step__title">{s.title}</h3>
              <p className="process-step__desc">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="engage reveal">
          <div className="engage__head">
            <div>
              <p className="section-label"><span>Ways to work with us</span></p>
              <h3 className="engage__title">Flexible engagement, <span className="accent">clear delivery.</span></h3>
            </div>
            <p className="engage__lead">Choose the model that fits your project. We’ll recommend the best approach after a quick call.</p>
          </div>
          <div className="engage__grid">
            {models.map((m) => (
              <div className="engage-card" key={m.title}>
                <h4 className="engage-card__title">{m.title}</h4>
                <p className="engage-card__desc">{m.desc}</p>
                <ul className="engage-card__points">
                  {m.points.map((p) => <li key={p}><span className="service-card__point-dot" aria-hidden="true" />{p}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
