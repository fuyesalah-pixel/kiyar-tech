import { useEffect, useState } from 'react'
import { useReveal } from './hooks/useReveal'
import { I18nProvider } from './lib/i18n'
import { trackPageView } from './lib/analytics'
import { getRoute, legacyHashToPath, normalizePath } from './lib/routes'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Services from './components/Services'
import Projects from './components/Projects'
import Trust from './components/Trust'
import Process from './components/Process'
import Blog from './components/Blog'
import Article from './components/Article'
import Contact from './components/Contact'
import Footer from './components/Footer'
import Admin from './components/Admin'
import CaseStudy from './components/CaseStudy'
import ServicePage from './components/ServicePage'
import NotFound from './components/NotFound'
import Seo from './components/Seo'
import './App.css'

function getInitialPath(initialPath) {
  if (initialPath) return initialPath
  if (typeof window === 'undefined') return '/'
  const hash = window.location.hash || ''
  const mapped = legacyHashToPath(hash)
  if (mapped) return mapped
  return window.location.pathname || '/'
}

export default function App({ initialPath = '/' }) {
  const [path, setPath] = useState(() => getInitialPath(initialPath))
  const route = getRoute(path)

  useReveal([route.name, route.projectId, route.serviceId, route.slug, path])

  useEffect(() => { trackPageView() }, [path])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const hash = window.location.hash || ''
    const mapped = legacyHashToPath(hash)
    if (mapped) {
      window.history.replaceState({}, '', mapped)
      setPath(mapped)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onPop = () => setPath(window.location.pathname || '/')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onClick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return
      const a = e.target.closest && e.target.closest('a')
      if (!a) return
      if (a.target && a.target !== '_self') return
      if (a.hasAttribute('download')) return
      const href = a.getAttribute('href') || ''
      if (!href || href.startsWith('mailto:') || href.startsWith('tel:')) return
      // hash links to sections on home
      if (href.startsWith('#')) {
        const mapped = legacyHashToPath(href)
        if (mapped) { e.preventDefault(); navigate(mapped) }
        return
      }
      const url = new URL(href, window.location.origin)
      if (url.origin !== window.location.origin) return
      const next = normalizePath(url.pathname)
      e.preventDefault()
      navigate(next)
    }
    window.addEventListener('click', onClick)
    return () => window.removeEventListener('click', onClick)
  }, [])

  function navigate(nextPath) {
    const next = normalizePath(nextPath)
    if (next === normalizePath(window.location.pathname)) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    window.history.pushState({}, '', next)
    setPath(next)
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [route.name, route.projectId, route.serviceId, route.slug])

  const isHome = route.name === 'home'
  const isAdmin = route.name === 'admin'

  return (
    <I18nProvider>
      <div className={isAdmin ? 'app app--admin' : 'app'}>
        {!isAdmin && <Navbar />}
        <main>
          {route.name === 'admin' && <><Seo title="Admin | Kiyar Tech" noindex /><Admin /></>}
          {route.name === 'case-study' && <CaseStudy projectId={route.projectId} />}
          {route.name === 'service' && <ServicePage serviceId={route.serviceId} />}
          {route.name === 'services' && <><Seo title="Software Services in Addis Ababa, Ethiopia | Kiyar Tech" description="Kiyar Tech offers web development, mobile app development, e-commerce, and custom software systems for businesses in Addis Ababa, Ethiopia." path="/services" /><Services /></>}
          {route.name === 'work' && <><Seo title="Our Work | Kiyar Tech" description="See digital products built by Kiyar Tech, including web platforms, mobile apps, e-commerce, and custom systems." path="/work" /><Projects /></>}
          {route.name === 'insights' && <><Seo title="Tech Insights & News | Kiyar Tech" description="Technology news and practical insights from Kiyar Tech covering AI, software, startups, Africa tech, product launches, and open source." path="/insights" /><Blog /></>}
          {route.name === 'article' && <Article slug={route.slug} />}
          {route.name === 'about' && <><Seo title="About Kiyar Tech | Software Company in Addis Ababa" description="Learn about Kiyar Tech, a software company in Addis Ababa, Ethiopia building web platforms, mobile apps, and custom digital systems." path="/about" /><About /><Trust /><Process /></>}
          {route.name === 'contact' && <><Seo title="Contact Kiyar Tech | Start a Project" description="Contact Kiyar Tech in Addis Ababa, Ethiopia to discuss web development, mobile apps, e-commerce, or custom systems." path="/contact" /><Contact /></>}
          {route.name === 'not-found' && <NotFound />}
          {isHome && (
            <>
              <Seo title="Kiyar Tech | Software Company in Addis Ababa, Ethiopia" description="Kiyar Tech is a software company in Addis Ababa, Ethiopia. We build web platforms, mobile apps, e-commerce experiences, and custom digital systems." path="/" />
              <Hero />
              <About />
              <Services />
              <Projects />
              <Trust />
              <Process />
              <Blog homeMode limit={3} showHeader />
              <Contact />
            </>
          )}
        </main>
        {!isAdmin && <Footer />}
      </div>
    </I18nProvider>
  )
}
