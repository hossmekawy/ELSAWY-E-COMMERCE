'use client'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export default function LanguageToggle() {
  const { lang, setLang } = useLanguage()

  return (
    <button
      onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-primary hover:text-primary text-sm font-medium transition-colors"
      aria-label="تبديل اللغة"
      title={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
    >
      <span className="text-base">{lang === 'ar' ? '🌐' : '🌐'}</span>
      <span>{lang === 'ar' ? 'EN' : 'ع'}</span>
    </button>
  )
}
