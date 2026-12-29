import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './news.css'
import App from './App.jsx'

// Apply saved/system theme early to reduce flash.
const storedTheme = localStorage.getItem('kt-theme')
const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
const initialTheme = storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : (prefersDark ? 'dark' : 'light')
document.documentElement.setAttribute('data-theme', initialTheme)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
