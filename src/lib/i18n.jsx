import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const dict = {
  en: {
    'nav.about': 'About', 'nav.services': 'Services', 'nav.work': 'Our Work', 'nav.insights': 'Insights', 'nav.cta': "Let's talk",
    'hero.label': 'A software studio built for impact',
    'hero.title1': 'We build digital', 'hero.title2': 'products that', 'hero.title3': 'matter.',
    'hero.lead': 'Kiyar Tech designs and develops beautiful web platforms, mobile apps, and custom systems that help businesses grow. From travel and e-commerce to payment verification, we turn real needs into products people trust and use every day.',
    'hero.cta1': 'See our work', 'hero.cta2': 'Start a project', 'hero.trust': 'Behind real products like',
  },
  am: {
    'nav.about': 'ስለ እኛ', 'nav.services': 'አገልግሎቶች', 'nav.work': 'ስራዎቻችን', 'nav.insights': 'ግንዛቤዎች', 'nav.cta': 'እናውራ',
    'hero.label': 'ተፅዕኖ ለመፍጠር የተገነባ ስቱዲዮ',
    'hero.title1': 'ዲጂታል ምርቶችን', 'hero.title2': 'እንገነባለን', 'hero.title3': 'ዋጋ ያላቸው።',
    'hero.lead': 'Kiyar Tech ዌብ መድረኮችን፣ ሞባይል መተግበሪያዎችን እና ብጁ ስርዓቶችን ይነድፋል እና ይገነባል።',
    'hero.cta1': 'ስራዎቻችንን ይመልከቱ', 'hero.cta2': 'ፕሮጀክት ይጀምሩ', 'hero.trust': 'እነዚህ ምርቶች በኋላችን',
  },
}

const I18nContext = createContext(null)
export function I18nProvider({ children }) {
  const [lang, setLang] = useState('en')
  useEffect(() => {
    try {
      const stored = localStorage.getItem('kt-lang')
      if (stored === 'en' || stored === 'am') setLang(stored)
    } catch {}
  }, [])
  useEffect(() => {
    try { localStorage.setItem('kt-lang', lang); document.documentElement.lang = lang === 'am' ? 'am' : 'en' } catch {}
  }, [lang])
  const value = useMemo(() => ({ lang, setLang, t: (key) => (dict[lang] && dict[lang][key]) || dict.en[key] || key }), [lang])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
export function useI18n() { return useContext(I18nContext) || { lang: 'en', setLang: () => {}, t: (k) => (dict.en[k] || k) } }
