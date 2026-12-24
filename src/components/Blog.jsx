import { posts } from '../data/posts'

export default function Blog() {
  return (
    <section className="section blog" id="insights">
      <div className="container">
        <div className="blog__head">
          <div>
            <p className="section-label reveal"><span>Insights</span></p>
            <h2 className="section-title reveal">
              Ideas, lessons,
              <span className="hero__title-line">and <span className="accent">case studies.</span></span>
            </h2>
          </div>
          <p className="section-lead reveal">
            We share what we learn while building real products — from product decisions to engineering and growth.
          </p>
        </div>

        <div className="blog__grid">
          {posts.map((p) => (
            <article className="post-card reveal" key={p.id}>
              <div className="post-card__meta">
                <span className="post-card__tag">{p.tag}</span>
                <span className="post-card__time">{p.readTime}</span>
              </div>
              <h3 className="post-card__title">{p.title}</h3>
              <p className="post-card__excerpt">{p.excerpt}</p>
              <div className="post-card__foot">
                <span className="post-card__date">{p.date}</span>
                <span className="post-card__cta">Coming soon</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
