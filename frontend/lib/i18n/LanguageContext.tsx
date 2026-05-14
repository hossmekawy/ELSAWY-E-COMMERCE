'use client'
import { createContext, useContext, useEffect, useState } from 'react'

type Lang = 'ar' | 'en'

interface LanguageContextType {
  lang: Lang
  setLang: (lang: Lang) => void
  isAr: boolean
  t: (ar: string, en: string) => string
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'ar',
  setLang: () => {},
  isAr: true,
  t: (ar) => ar,
})

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ar')

  useEffect(() => {
    const stored = localStorage.getItem('lang') as Lang | null
    if (stored === 'en') {
      applyLang('en')
    }
  }, [])

  const applyLang = (newLang: Lang) => {
    setLangState(newLang)
    localStorage.setItem('lang', newLang)
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.lang = newLang
    document.documentElement.style.fontFamily =
      newLang === 'ar' ? "'Cairo', sans-serif" : "'Inter', sans-serif"
  }

  const setLang = (newLang: Lang) => applyLang(newLang)
  const isAr = lang === 'ar'
  const t = (ar: string, en: string) => (isAr ? ar : en)

  return (
    <LanguageContext.Provider value={{ lang, setLang, isAr, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = () => useContext(LanguageContext)
