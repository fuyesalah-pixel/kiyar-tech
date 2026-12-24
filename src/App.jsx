import { useEffect, useState } from 'react'
import { useReveal } from './hooks/useReveal'
import { I18nProvider } from './lib/i18n'
import { trackPageView } from './lib/analytics'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Services from './components/Services'
import Projects from './components/Projects'
import Trust from './components/Trust'
import Process from './components/Process'
import Blog from './components/Blog'
import Contact from './components/Contact'
import Footer from './components/Footer'
import Admin from './components/Admin'
import CaseStudy from './components/CaseStudy'
import './App.css'

function getRoute(hash) {
  if (hash === '#admin') return { name: 'admin' }
  if (hash.startsWith('#work/')) {
    const id = hash.replace('#work/', '').trim()
    return { name: 'case-study', projectId: id }
  }
  return { name: 'home', hash }
}

export default function App() {
  const [route, setRoute] = useState(() => getRoute(window.location.hash))
  useReveal([route.name, route.projectId, route.hash])
  useEffect(() => { trackPageView() }, [])
  useEffect(() => {
    const onHash = () => setRoute(getRoute(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    // Scroll to top for page routes; allow anchor scroll on home
    if (route.name === 'case-study' || route.name === 'admin') {
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    if (!route.hash || route.hash === '#') {
      window.scrollTo({ top: 0 })
      return
    }
    // home anchor like #about
    const id = route.hash.replace('#', '')
    const el = document.getElementById(id)
    if (el) {
      // wait a tick for home to render
      requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    }
  }, [route.name, route.projectId, route.hash])

  const isAdmin = route.name === 'admin'
  const isCaseStudy = route.name === 'case-study'

  return (
    <I18nProvider>
      <div className="app">
        <Navbar />
        <main>
          {isAdmin ? (
            <Admin />
          ) : isCaseStudy ? (
            <CaseStudy projectId={route.projectId} />
          ) : (
            <>
              <Hero />
              <About />
              <Services />
              <Projects />
              <Trust />
              <Process />
              <Blog />
              <Contact />
            </>
          )}
        </main>
        <Footer />
      </div>
    </I18nProvider>
  )
}
