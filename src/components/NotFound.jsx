import Seo from './Seo'

export default function NotFound() {
  return (
    <section className="section" style={{ paddingTop: 160, minHeight: '60vh' }}>
      <Seo title="Page not found | Kiyar Tech" description="The page you requested could not be found." path="/404" noindex />
      <div className="container">
        <p className="section-label"><span>404</span></p>
        <h1 className="section-title">Page not found</h1>
        <p className="section-lead" style={{ marginTop: 16, marginBottom: 24 }}>
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <a className="btn btn--primary" href="/"><span>Go to homepage</span></a>
      </div>
    </section>
  )
}
