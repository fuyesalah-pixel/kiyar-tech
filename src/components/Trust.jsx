const testimonials = [
  {
    quote: "Kiyar Tech turned our travel service into a complete digital platform. The booking flow, packages, and support experience feel smooth and professional.",
    name: 'Travel Services Client',
    role: 'TOGT Travel Platform',
  },
  {
    quote: "The team delivered a clean, trustworthy online store that represents our products well and makes it easy for customers to reach us.",
    name: 'E-Commerce Client',
    role: 'Meka Tanker Website',
  },
  {
    quote: "Yene Verify solved a real business problem. The product is fast, practical, and built exactly around how payments are handled on the ground.",
    name: 'Business Tools Client',
    role: 'Yene Verify',
  },
]

const reasons = [
  { title: 'Real products, already live', desc: 'We don’t just design concepts — we ship working products used by real businesses and customers.' },
  { title: 'Design + engineering together', desc: 'One team handles the experience, the build, and the details that make a product feel premium.' },
  { title: 'Clear communication & support', desc: 'We keep the process transparent and stay available to help your product grow after launch.' },
]

export default function Trust() {
  return (
    <section className="section trust" id="why-us">
      <div className="container">
        <div className="trust__head">
          <div>
            <p className="section-label reveal"><span>Why Kiyar Tech</span></p>
            <h2 className="section-title reveal">
              Built on trust.
              <span className="hero__title-line">Proven by <span className="accent">real work.</span></span>
            </h2>
          </div>
          <p className="section-lead reveal">
            We focus on quality, reliability, and results. The products we’ve built are live, useful, and solving real problems.
          </p>
        </div>

        <div className="trust__metrics reveal">
          <div className="metric">
            <p className="metric__num">4<span className="accent">+</span></p>
            <p className="metric__label">Products launched</p>
          </div>
          <div className="metric">
            <p className="metric__num">3<span className="accent">+</span></p>
            <p className="metric__label">Industries served</p>
          </div>
          <div className="metric">
            <p className="metric__num">End<span className="accent">-</span>to<span className="accent">-</span>End</p>
            <p className="metric__label">Design to deployment</p>
          </div>
          <div className="metric">
            <p className="metric__num">100<span className="accent">%</span></p>
            <p className="metric__label">Commitment to quality</p>
          </div>
        </div>

        <div className="trust__grid">
          <div className="trust__reasons">
            {reasons.map((r) => (
              <div className="reason reveal" key={r.title}>
                <div className="reason__icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17L4 12" stroke="#FF6A13" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <div>
                  <h3 className="reason__title">{r.title}</h3>
                  <p className="reason__desc">{r.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="trust__testimonials">
            {testimonials.map((t) => (
              <figure className="testimonial reveal" key={t.role}>
                <div className="testimonial__stars" aria-label="5 star rating">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill="#FF6A13" aria-hidden="true"><path d="M12 2.8l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 17.86 6.1 20.98l1.13-6.58L2.45 9.74l6.6-.96L12 2.8z"/></svg>
                  ))}
                </div>
                <blockquote className="testimonial__quote">“{t.quote}”</blockquote>
                <figcaption className="testimonial__meta">
                  <span className="testimonial__name">{t.name}</span>
                  <span className="testimonial__role">{t.role}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
