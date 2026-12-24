import { BrandMark } from './BrandMark'

const workLinks = [
  { label: 'TOGT Travel', href: 'https://travel.togttrading.com/en' },
  { label: 'Meka Tanker', href: 'https://mekatanker.shop/' },
  { label: 'TOGT Travel App', href: 'https://play.google.com/store/apps/details?id=com.togt.travel' },
  { label: 'Yene Verify', href: 'https://verify.togttrading.com/' },
]

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <div className="footer__logo">
            <BrandMark size={40} />
            <span className="footer__logo-name">KIYAR <span className="accent">TECH</span></span>
          </div>
          <p className="footer__tagline">Building digital products that matter.</p>
          <p className="footer__micro">Web • Mobile • E-Commerce • Custom Systems</p>
        </div>

        <div className="footer__cols">
          <div className="footer__col">
            <p className="footer__heading">Company</p>
            <ul className="footer__links">
              <li><a href="#about">About</a></li>
              <li><a href="#services">Services</a></li>
              <li><a href="#work">Our Work</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
          </div>
          <div className="footer__col">
            <p className="footer__heading">Our Work</p>
            <ul className="footer__links">
              {workLinks.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div className="footer__col">
            <p className="footer__heading">Get in touch</p>
            <ul className="footer__links">
              <li><a href="mailto:fuadnesredinhiyar@gmail.com">fuadnesredinhiyar@gmail.com</a></li>
              <li><a href="tel:+251920349528">+251 92 034 9528</a></li>
              <li><span style={{ color: 'var(--ink-muted)', fontSize: '0.88rem' }}>Addis Ababa, Ethiopia</span></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="container footer__bottom">
        <p className="footer__copy">&copy; {new Date().getFullYear()} Kiyar Tech. All rights reserved.</p>
        <p className="footer__note">Made in Ethiopia &bull; Crafted with care.</p>
      </div>
    </footer>
  )
}
