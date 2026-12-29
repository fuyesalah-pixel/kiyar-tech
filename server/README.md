# Backend starter (for scaling)

This folder is a starter for when you add a real backend/database.

## Contact form API
- Frontend posts to `VITE_CONTACT_API` (see `.env.example`)
- Example endpoint: `server/index.example.js` (`POST /api/contact`)

## Recommended next steps
- Add a database (PostgreSQL/MongoDB) for contacts, projects, testimonials, blog posts
- Add an admin dashboard (protected) to manage CMS content
- Add email notifications (Resend/Nodemailer) and Telegram bot notifications on new inquiries
- Add analytics dashboard (GA4/Plausible + custom events)

## Suggested data models
- Project: id, name, category, description, url, image, featured
- Testimonial: id, name/role, quote, project
- Post: id, slug, title, excerpt, content, tags, publishedAt
- Contact: id, name, contact, service, message, status, createdAt
