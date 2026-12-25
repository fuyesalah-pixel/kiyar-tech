import { useState } from 'react'
import { trackEvent } from '../lib/analytics'

const SERVICES = [
  'Web Development',
  'Mobile App',
  'E-Commerce',
  'Custom System',
  'Other',
]

const WHATSAPP_NUMBER = '251920349528' // international format, no +
const TELEGRAM_URL = 'https://t.me/kiyartech' // update if different
const EMAIL = 'fuadnesredinhiyar@gmail.com'
const CONTACT_API = import.meta.env.VITE_CONTACT_API ?? '/api/contact'

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    contact: '',
    service: 'Web Development',
    message: '',
  })
  const [status, setStatus] = useState(null)

  function onChange(e) {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  async function onSubmit(e) {
    e.preventDefault()
    setStatus('Sending...')
    trackEvent('contact_submit', { service: form.service })

    // Preferred: send to your backend API (set VITE_CONTACT_API)
    if (CONTACT_API) {
      try {
        const res = await fetch(CONTACT_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, source: 'kiyartech-website', ts: new Date().toISOString() }),
        })
        if (!res.ok) throw new Error('Request failed')
        setStatus('Thank you! Your inquiry was sent. We will get back to you soon.')
        setForm({ name: '', contact: '', service: 'Web Development', message: '' })
        return
      } catch (err) {
        // fall back to mailto below
      }
    }

    const subject = encodeURIComponent(`New project inquiry - ${form.service}`)
    const body = encodeURIComponent(
      `Name: ${form.name}\nContact: ${form.contact}\nService needed: ${form.service}\n\nMessage:\n${form.message}`
    )
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`
    setStatus('Your email app should open with the message ready to send. (Tip: set VITE_CONTACT_API to send directly from the site.)')
  }

  const whatsappText = encodeURIComponent(
    `Hi Kiyar Tech, my name is ${form.name || '[your name]'}. I need help with ${form.service}. ${form.message || ''}`.trim()
  )
  const whatsappLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappText}`

  return (
    <section className="section contact" id="contact">
      <div className="container">
        <div className="contact__wrap reveal">
          <div className="contact__intro">
            <p className="section-label"><span>Let&apos;s build together</span></p>
            <h2 className="section-title">
              Got an idea?
              <span className="hero__title-line">Let&apos;s make it <span className="accent">real.</span></span>
            </h2>
            <p className="section-lead contact__lead">
              Tell us what you need and we&apos;ll get back to you. Whether it&apos;s a website, mobile app, or a custom system — we&apos;re ready to help.
            </p>

            <div className="contact__quick">
              <a className="quick-btn quick-btn--whatsapp" href={whatsappLink} target="_blank" rel="noopener noreferrer">
                <span className="quick-btn__icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3a8.5 8.5 0 0 0-7.37 12.74L3.5 20.5l4.9-1.1A8.5 8.5 0 1 0 12 3Z" stroke="currentColor" strokeWidth="1.5"/><path d="M9.2 8.7c.2-.5.4-.5.6-.5h.5c.2 0 .4 0 .6.5l.7 1.7c.1.2.1.4 0 .6l-.3.5c-.1.2-.3.4-.1.7.2.3.8 1.3 1.8 2.1 1.2 1 2.1 1.3 2.4 1.1l.6-.7c.2-.2.4-.2.6-.1l1.7.8c.4.2.5.4.5.6v.5c0 .3-.1.7-.5 1-.4.4-1.1.7-2.2.6-1.1-.1-2.6-.6-4.3-2.2-1.7-1.6-2.7-3.5-3-4.6-.2-1.1 0-1.8.4-2.2Z" fill="currentColor" opacity=".9"/></svg>
                </span>
                <span>
                  <strong>WhatsApp</strong>
                  <small>Chat with us</small>
                </span>
              </a>

              <a className="quick-btn" href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer">
                <span className="quick-btn__icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M21 5 3.8 11.7c-.7.3-.7 1.3.1 1.5l4.4 1.4 1.7 5.2c.2.6 1 .8 1.5.4l2.6-2.1 4.4 3.2c.6.4 1.4.1 1.6-.6L22 6.2c.2-.8-.6-1.5-1.3-1.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="m8.4 14.5 9.2-7.1-7.6 8.2v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </span>
                <span>
                  <strong>Telegram</strong>
                  <small>Message us</small>
                </span>
              </a>

              <a className="quick-btn" href="tel:+251920349528">
                <span className="quick-btn__icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M7 4h3l2 5-2 1c1 2 2 3 4 4l1.2-2 5 2v3c0 1.7-1.3 3-3 3C10.5 20 4 13.5 4 5c0-1.1.9-2 2-2h1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/></svg>
                </span>
                <span>
                  <strong>Call us</strong>
                  <small>+251 92 034 9528</small>
                </span>
              </a>
            </div>

            <p className="contact__note">Based in Addis Ababa, Ethiopia. We usually reply quickly on WhatsApp.</p>
          </div>

          <div className="contact__form-card">
            <div className="contact__form-top">
              <h3 className="contact__form-title">Get a quote</h3>
              <p className="contact__form-sub">Tell us about your project and we’ll recommend the next step.</p>
            </div>

            <form className="contact__form" onSubmit={onSubmit}>
              <label className="field">
                <span className="field__label">Your name</span>
                <input className="field__input" name="name" value={form.name} onChange={onChange} placeholder="Full name" required />
              </label>

              <label className="field">
                <span className="field__label">Email or phone</span>
                <input className="field__input" name="contact" value={form.contact} onChange={onChange} placeholder="you@example.com or +251..." required />
              </label>

              <label className="field">
                <span className="field__label">Service needed</span>
                <select className="field__input field__input--select" name="service" value={form.service} onChange={onChange}>
                  {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>

              <label className="field">
                <span className="field__label">Project details</span>
                <textarea className="field__input field__input--area" name="message" value={form.message} onChange={onChange} placeholder="Tell us what you want to build..." rows="5" required />
              </label>

              <div className="contact__form-actions">
                <button type="submit" className="btn btn--primary contact__submit">
                  <span>Send inquiry</span>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8H13M13 8L9 4M13 8L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                </button>
                <a className="btn btn--outline" href={whatsappLink} target="_blank" rel="noopener noreferrer">
                  <span>Book a call on WhatsApp</span>
                </a>
              </div>

              {status && <p className="form-status" role="status">{status}</p>}
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
