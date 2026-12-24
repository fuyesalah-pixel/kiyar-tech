import { BrandMark } from './BrandMark'
import { useI18n } from '../lib/i18n'

export default function Hero() {
  const { t } = useI18n()
  return (
    <section className="hero" id="home">
      <div className="hero__bg" aria-hidden="true">
        <span className="hero__orb hero__orb--a" />
        <span className="hero__orb hero__orb--b" />
        <span className="hero__gridlines" />
      </div>

      <div className="container hero__inner">
        <div className="hero__copy">
          <p className="section-label reveal">
            <span>{t('hero.label')}</span>
          </p>

          <h1 className="hero__title reveal">
            {t('hero.title1')}
            <span className="hero__title-line">
              {t('hero.title2')} <span className="accent">{t('hero.title3')}</span>
            </span>
          </h1>

          <p className="hero__lead reveal">{t('hero.lead')}</p>

          <div className="hero__actions reveal">
            <a className="btn btn--primary" href="#work">
              <span>{t('hero.cta1')}</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8H13M13 8L9 4M13 8L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </a>
            <a className="btn btn--outline" href="#contact">
              <span>{t('hero.cta2')}</span>
            </a>
          </div>

          <div className="hero__trust reveal">
            <div className="hero__trust-avatars" aria-hidden="true">
              <span className="hero__avatar" style={{ background: '#E8EEF2' }}>W</span>
              <span className="hero__avatar" style={{ background: '#FBE9DF' }}>M</span>
              <span className="hero__avatar" style={{ background: '#EDF3E7' }}>A</span>
            </div>
            <p className="hero__trust-text">
              {t('hero.trust')} <strong>TOGT Travel, Meka Tanker &amp; Yene Verify</strong>.
            </p>
          </div>
        </div>

        <div className="hero__visual reveal" aria-hidden="true">
          <div className="hero__visual-frame">
            <div className="hero__visual-top">
              <div className="hero__visual-badge">
                <span className="hero__visual-badge-dot" />
                <span>Building what&apos;s next</span>
              </div>
              <span className="hero__visual-tag">KIYAR TECH</span>
            </div>

            <div className="hero__mark-wrap">
              <div className="hero__mark-glow" />
              <BrandMark size={180} className="hero__mark" />
            </div>

            <div className="hero__visual-cards">
              <div className="hero__mini-card">
                <p className="hero__mini-card-label">Web Platforms</p>
                <p className="hero__mini-card-value">Built to scale</p>
              </div>
              <div className="hero__mini-card hero__mini-card--accent">
                <p className="hero__mini-card-label">Mobile Apps</p>
                <p className="hero__mini-card-value">Made for people</p>
              </div>
            </div>

            <div className="hero__visual-footer">
              <div className="hero__visual-stat">
                <span className="hero__visual-stat-num">4<span className="accent">+</span></span>
                <span className="hero__visual-stat-label">Products launched</span>
              </div>
              <div className="hero__visual-divider" />
              <div className="hero__visual-stat">
                <span className="hero__visual-stat-num">100<span className="accent">%</span></span>
                <span className="hero__visual-stat-label">Commitment</span>
              </div>
            </div>
          </div>

          <div className="hero__float hero__float--a">
            <span className="hero__float-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17L4 12" stroke="#FF6A13" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </span>
            <span>Delivered &amp; live</span>
          </div>

          <div className="hero__float hero__float--b">
            <p className="hero__float-label">From idea to launch</p>
            <p className="hero__float-value">Design <span className="accent">→</span> Build <span className="accent">→</span> Ship</p>
          </div>
        </div>
      </div>
    </section>
  )
}
