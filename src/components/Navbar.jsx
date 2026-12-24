import { useEffect, useState } from 'react'
import { BrandMark } from './BrandMark'
import { useI18n } from '../lib/i18n'

const linkKeys = [
  { key: 'nav.about', href: '#about' },
  { key: 'nav.services', href: '#services' },
  { key: 'nav.work', href: '#work' },
  { key: 'nav.insights', href: '#insights' },
]

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light'
  const stored = window.localStorage.getItem('kt-theme')
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function Navbar() {
  const { lang, setLang, t } = useI18n()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState(getInitialTheme)
  const [wipe, setWipe] = useState(null) // 'to-dark' | 'to-light' | null

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    window.localStorage.setItem('kt-theme', theme)
  }, [theme])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.classList.toggle('nav-open', open)
    return () => document.body.classList.remove('nav-open')
  }, [open])

  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 860) setOpen(false) }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const close = () => setOpen(false)

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    // Trigger sweep animation (dimming down for dark, lighting down for light)
    setWipe(next === 'dark' ? 'to-dark' : 'to-light')
    setTheme(next)
    window.setTimeout(() => setWipe(null), 900)
  }

  return (
    <>
      <div className={`theme-wipe ${wipe ? `theme-wipe--active theme-wipe--${wipe}` : ''}`} aria-hidden="true">
        <div className="theme-wipe__beam" />
      </div>

      <header className={`nav ${scrolled ? 'nav--scrolled' : ''}`}>
        <div className="container nav__inner">
          <a className="nav__brand" href="#home" aria-label="Kiyar Tech home" onClick={close}>
            <BrandMark size={42} />
            <span className="nav__brand-name">
              KIYAR <span className="accent">TECH</span>
            </span>
          </a>

          <nav id="navMenu" className={`nav__menu ${open ? 'is-open' : ''}`} aria-label="Primary">
            {linkKeys.map((l) => (
              <a key={l.href} className="nav__link" href={l.href} onClick={close}>
                {t(l.key)}
              </a>
            ))}
            <a className="nav__cta" href="#contact" onClick={close}>
              <span>{t('nav.cta')}</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M1 13L13 1M13 1H3M13 1V11" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </a>
          </nav>

          <div className="nav__actions">
            <button
              className="lang-toggle"
              aria-label={lang === 'en' ? 'Switch to Amharic' : 'Switch to English'}
              onClick={() => setLang(lang === 'en' ? 'am' : 'en')}
              title={lang === 'en' ? 'አማርኛ' : 'English'}
            >
              {lang === 'en' ? 'አማ' : 'EN'}
            </button>
            <button
              className={`theme-toggle ${wipe ? 'is-animating' : ''}`}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={theme === 'dark'}
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              <span className="theme-toggle__icon">
                {theme === 'dark' ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.6"/>
                    <path d="M12 2.5V5M12 19V21.5M4.2 4.2L6 6M18 18L19.8 19.8M2.5 12H5M19 12H21.5M4.2 19.8L6 18M18 6L19.8 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M14.5 2.5C13.8 2.36 13.08 2.3 12.35 2.3C7.55 2.3 3.65 6.2 3.65 11C3.65 15.8 7.55 19.7 12.35 19.7C15.15 19.7 17.64 18.37 19.2 16.32C18.66 16.44 18.1 16.5 17.52 16.5C13.16 16.5 9.62 12.96 9.62 8.6C9.62 6.1 10.78 3.88 12.6 2.36C13.2 2.36 13.86 2.4 14.5 2.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/>
                  </svg>
                )}
              </span>
            </button>

            <button
              className={`nav__toggle ${open ? 'is-open' : ''}`}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="navMenu"
              onClick={() => setOpen((v) => !v)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
