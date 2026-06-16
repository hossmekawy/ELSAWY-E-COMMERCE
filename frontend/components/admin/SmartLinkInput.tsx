'use client'
import { useState } from 'react'

const PRESET_LINKS = [
  { label: 'الصفحة الرئيسية', labelEn: 'Home', value: '/', icon: '🏠' },
  { label: 'المنتجات', labelEn: 'Products', value: '/products', icon: '📦' },
  { label: 'الفئات', labelEn: 'Categories', value: '/categories', icon: '🗂️' },
  { label: 'قطع الغيار', labelEn: 'Spare Parts', value: '/spare-parts', icon: '🔧' },
  { label: 'الصيانة', labelEn: 'Services', value: '/services', icon: '🛠️' },
  { label: 'طلب عرض سعر', labelEn: 'Request Quote', value: '/quote', icon: '📋' },
  { label: 'تواصل معنا', labelEn: 'Contact', value: '/contact', icon: '📞' },
  { label: 'من نحن', labelEn: 'About', value: '/about', icon: 'ℹ️' },
  { label: 'بدون رابط', labelEn: 'No link', value: '', icon: '🚫' },
  { label: 'رابط مخصص', labelEn: 'Custom URL', value: '__custom__', icon: '✏️' },
]

interface Props {
  value: string
  onChange: (v: string) => void
}

export default function SmartLinkInput({ value, onChange }: Props) {
  const isCustom = value !== '' && !PRESET_LINKS.some(l => l.value === value && l.value !== '__custom__')
  const [mode, setMode] = useState<'preset' | 'custom'>(isCustom ? 'custom' : 'preset')
  const selected = PRESET_LINKS.find(l => l.value === value) || null

  const handleSelect = (v: string) => {
    if (v === '__custom__') {
      setMode('custom')
      onChange('')
      return
    }
    setMode('preset')
    onChange(v)
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-700">رابط الضغط على البانر</p>

      {mode === 'preset' ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            {PRESET_LINKS.map((link) => (
              <button
                key={link.value}
                type="button"
                onClick={() => handleSelect(link.value)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all text-right ${
                  value === link.value && link.value !== '__custom__'
                    ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                    : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-gray-700'
                }`}
              >
                <span className="text-base">{link.icon}</span>
                <span className="truncate">{link.label}</span>
                {value === link.value && link.value !== '__custom__' && (
                  <svg className="w-4 h-4 mr-auto flex-shrink-0 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            ))}
          </div>

          {selected && selected.value !== '' && selected.value !== '__custom__' && (
            <div className="flex items-center gap-2 text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-500">
              <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              <span className="font-mono">{selected.value}</span>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="مثال: /products/machine-slug"
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              dir="ltr"
            />
            <button
              type="button"
              onClick={() => { setMode('preset'); onChange('') }}
              className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              اختيار
            </button>
          </div>
          <p className="text-xs text-gray-400">أدخل مسار نسبي مثل <span className="font-mono">/products</span> أو رابط كامل</p>
        </div>
      )}
    </div>
  )
}
