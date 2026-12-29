import { useEffect } from 'react'

const SITE = 'https://kiyar.store'
const DEFAULT_IMAGE = SITE + '/og-image.png'

function upsertMeta(attr, key, value) {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.setAttribute('content', value)
}
function upsertLink(rel, href) {
  if (typeof document === 'undefined') return
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) { el = document.createElement('link'); el.setAttribute('rel', rel); document.head.appendChild(el) }
  el.setAttribute('href', href)
}

export default function Seo({ title, description, path = '/', image = DEFAULT_IMAGE, noindex = false, type = 'website', jsonLd = null }) {
  useEffect(() => {
    if (typeof document === 'undefined') return
    const url = SITE + (path.startsWith('/') ? path : '/' + path)
    const fullTitle = title || 'Kiyar Tech'
    document.title = fullTitle
    upsertMeta('name', 'description', description || '')
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index,follow,max-image-preview:large')
    upsertLink('canonical', url)
    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:site_name', 'Kiyar Tech')
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', description || '')
    upsertMeta('property', 'og:url', url)
    upsertMeta('property', 'og:image', image)
    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', description || '')
    upsertMeta('name', 'twitter:image', image)

    // JSON-LD
    const id = 'seo-jsonld'
    let script = document.getElementById(id)
    if (jsonLd) {
      if (!script) { script = document.createElement('script'); script.id = id; script.type = 'application/ld+json'; document.head.appendChild(script) }
      script.textContent = JSON.stringify(jsonLd)
    } else if (script) {
      script.remove()
    }
  }, [title, description, path, image, noindex, type, jsonLd])

  return null
}
