export default function About() {
  return (
    <section className="section about" id="about">
      <div className="container">
        <div className="about__head">
          <div className="about__head-left">
            <p className="section-label reveal">
              <span>About us</span>
            </p>
            <h2 className="section-title reveal">
              A small team with
              <span className="hero__title-line">big <span className="accent">ambition.</span></span>
            </h2>
          </div>
          <p className="section-lead reveal">
            Kiyar Tech is a software company focused on turning ideas into reliable,
            beautiful digital products. We build for real people &mdash; combining thoughtful
            design with solid engineering to deliver platforms that perform, scale,
            and leave a lasting impression. From travel platforms to business tools,
            our work is live, trusted, and built to make a difference.
          </p>
        </div>

        <div className="about__grid">
          <div className="about__statement reveal">
            <div className="about__statement-inner">
              <p className="about__statement-kicker">The Kiyar way</p>
              <p className="about__statement-text">
                Design.
                <br />
                Build.
                <br />
                <span className="accent">Launch.</span>
              </p>
              <div className="about__statement-foot">
                <div className="about__pill">
                  <span className="about__pill-dot" aria-hidden="true" />
                  <span>Quality-first craft</span>
                </div>
                <div className="about__pill">
                  <span className="about__pill-dot" aria-hidden="true" />
                  <span>Built to last</span>
                </div>
              </div>
            </div>
          </div>

          <div className="about__values">
            <div className="about__value reveal">
              <div className="about__value-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 2L14.8 8.2L21.5 9.3L16.5 14.1L17.8 21L12 17.3L6.2 21L7.5 14.1L2.5 9.3L9.2 8.2L12 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <h3 className="about__value-title">Crafted with care</h3>
                <p className="about__value-desc">Every detail matters. We design and build with intention so the final product feels polished and purposeful.</p>
              </div>
            </div>

            <div className="about__value reveal">
              <div className="about__value-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M13 3L4 14H12L11 21L20 10H12L13 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
                </svg>
              </div>
              <div>
                <h3 className="about__value-title">Fast &amp; reliable</h3>
                <p className="about__value-desc">We move with focus and deliver products that are dependable, performant, and ready for real-world use.</p>
              </div>
            </div>

            <div className="about__value reveal">
              <div className="about__value-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M17 8H19C20.7 8 22 9.3 22 11C22 12.7 20.7 14 19 14H17" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M3 8H17V15C17 17.8 14.8 20 12 20H8C5.2 20 3 17.8 3 15V8Z" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M7 4V6M12 3V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <div>
                <h3 className="about__value-title">Built around you</h3>
                <p className="about__value-desc">We listen closely, communicate clearly, and shape every solution around your goals and your users.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
