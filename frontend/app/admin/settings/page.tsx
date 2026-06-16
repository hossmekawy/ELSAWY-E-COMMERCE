'use client'
import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LogoUpload from '@/components/admin/LogoUpload'
import FaviconUpload from '@/components/admin/FaviconUpload'
import CloudinaryUploadZone from '@/components/admin/CloudinaryUploadZone'
import Input from '@/components/shared/Input'
import toast from 'react-hot-toast'


interface SiteSettings {
  announcement_ar: string; announcement_en: string
  phone: string; whatsapp: string; email: string
  address_ar: string; address_en: string
  facebook_url: string; instagram_url: string; youtube_url: string; tiktok_url: string
  footer_desc_ar: string; footer_desc_en: string
  working_hours_ar: string; working_hours_en: string
  stat_years: number; stat_clients: number; stat_products: number; stat_branches: number
  site_name_ar: string; site_name_en: string
  seo_title_ar: string; seo_title_en: string
  seo_description_ar: string; seo_description_en: string
  seo_keywords_ar: string; seo_keywords_en: string
  og_image: string
  logo: string
  favicon: string
  meta_pixel_id: string
  meta_pixel_enabled: boolean
  meta_pixel_track_leads: boolean
  meta_pixel_track_purchases: boolean
  google_analytics_id: string
  google_analytics_enabled: boolean
  invoice_company_name_ar: string
  invoice_company_name_en: string
  invoice_commercial_reg: string
  invoice_tax_number: string
  invoice_phone1: string
  invoice_phone2: string
  invoice_email: string
  invoice_address_ar: string
  invoice_address_en: string
  invoice_facebook_name: string
  invoice_return_policy_ar: string
  invoice_return_policy_en: string
  invoice_footer_note_ar: string
  invoice_footer_note_en: string
}

const TABS = [
  { id: 'logo', ar: 'الشعار', en: 'Logo' },
  { id: 'seo', ar: 'السيو', en: 'SEO' },
  { id: 'announcement', ar: 'الشريط العلوي', en: 'Top Bar' },
  { id: 'marketing', ar: 'التسويق', en: 'Marketing' },
  { id: 'contact', ar: 'التواصل', en: 'Contact' },
  { id: 'locations', ar: 'الفروع', en: 'Locations' },
  { id: 'social', ar: 'السوشيال', en: 'Social' },
  { id: 'messages', ar: 'الرسائل', en: 'Messages' },
  { id: 'invoice', ar: 'الفاتورة', en: 'Invoice' },
  { id: 'stats', ar: 'الأرقام', en: 'Stats' },
  { id: 'account', ar: 'الحساب', en: 'Account' },
  { id: 'system', ar: 'النظام', en: 'System' },
]

const PLATFORM_CHOICES = [
  { value: 'facebook',  label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube',   label: 'YouTube' },
  { value: 'tiktok',    label: 'TikTok' },
  { value: 'twitter',   label: 'X / Twitter' },
  { value: 'linkedin',  label: 'LinkedIn' },
  { value: 'whatsapp',  label: 'WhatsApp' },
  { value: 'telegram',  label: 'Telegram' },
  { value: 'snapchat',  label: 'Snapchat' },
  { value: 'threads',   label: 'Threads' },
  { value: 'pinterest', label: 'Pinterest' },
]

export default function AdminSettingsPage() {
  const { user, accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const [tab, setTab] = useState('logo')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [logoSaved, setLogoSaved] = useState(false)
  const [faviconSaved, setFaviconSaved] = useState(false)
  const [systemLogs, setSystemLogs] = useState<{ time: string; msg: string; type: 'info' | 'success' | 'error' }[]>([])
  const [runningAction, setRunningAction] = useState<string | null>(null)
  const logsEndRef = useRef<HTMLDivElement>(null)
  const [form, setForm] = useState<SiteSettings>({
    announcement_ar: 'محمد الصاوي — متخصصون في ماكينات الخياطة والتطريز والقص الصناعية',
    announcement_en: 'Elsawy Group — Industrial Sewing, Embroidery & Cutting Machines',
    phone: '', whatsapp: '', email: '', address_ar: '', address_en: '',
    facebook_url: '', instagram_url: '', youtube_url: '', tiktok_url: '',
    footer_desc_ar: '', footer_desc_en: '',
    working_hours_ar: 'السبت – الخميس: 9ص – 6م | الجمعة: مغلق',
    working_hours_en: 'Sat – Thu: 9AM – 6PM | Friday: Closed',
    stat_years: 30, stat_clients: 1000, stat_products: 5000, stat_branches: 4,
    site_name_ar: 'محمد الصاوي', site_name_en: 'Elsawy Group',
    seo_title_ar: 'محمد الصاوي - ماكينات الخياطة والتطريز والقص',
    seo_title_en: 'Elsawy Group - Industrial Sewing, Embroidery & Cutting Machines',
    seo_description_ar: 'متخصصون في بيع وصيانة ماكينات الخياطة الصناعية والتطريز والقص وقطع الغيار',
    seo_description_en: 'Specialists in industrial sewing, embroidery, and cutting machines and spare parts',
    seo_keywords_ar: 'ماكينات خياطة، ماكينات تطريز، ماكينات قص، قطع غيار، محمد الصاوي',
    seo_keywords_en: 'sewing machines, embroidery machines, cutting machines, spare parts, Elsawy Group',
    og_image: '',
    logo: '',
    favicon: '',
    meta_pixel_id: '',
    meta_pixel_enabled: false,
    meta_pixel_track_leads: true,
    meta_pixel_track_purchases: true,
    google_analytics_id: '',
    google_analytics_enabled: false,
    invoice_company_name_ar: 'محمد الصاوي لماكينات الخياطة',
    invoice_company_name_en: 'Mohamed Elsawy Sewing Machines',
    invoice_commercial_reg: '0.1.961175',
    invoice_tax_number: '63-.234-686',
    invoice_phone1: '',
    invoice_phone2: '',
    invoice_email: '',
    invoice_address_ar: '',
    invoice_address_en: '',
    invoice_facebook_name: '',
    invoice_return_policy_ar: '١٤ يوم للمنتج على حالته الأصلية.\n٣٠ يوم في حالة وجود عيب صناعة.\nللتواصل بحماية المستهلك 19588',
    invoice_return_policy_en: '14 days if product is in original condition.\n30 days in case of manufacturing defect.\nContact Consumer Protection: 19588',
    invoice_footer_note_ar: 'شكراً لتعاملكم مع مجموعة الصاوي',
    invoice_footer_note_en: 'Thank you for shopping with Elsawy Group!',
  })

  const formRef = useRef(form)
  useEffect(() => { formRef.current = form }, [form])

  // Locations state
  const emptyLocation = { name_ar: '', name_en: '', address_ar: '', address_en: '', phone: '', working_hours_ar: '', working_hours_en: '', map_url: '', is_active: true, order: 0 }
  const [locationForm, setLocationForm] = useState({ ...emptyLocation })
  const [editingLocationId, setEditingLocationId] = useState<number | null>(null)
  const [showAddLocation, setShowAddLocation] = useState(false)

  const { data: locationsList = [], refetch: refetchLocations } = useQuery({
    queryKey: ['admin-locations'],
    queryFn: () => api.get('/admin/locations/', { headers: { Authorization: `Bearer ${accessToken}` } }).then(r => r.data?.results || r.data || []),
    enabled: !!accessToken && tab === 'locations',
  })

  const locationMutation = useMutation({
    mutationFn: (payload: { id?: number; data: typeof emptyLocation }) =>
      payload.id
        ? api.patch(`/admin/locations/${payload.id}/`, payload.data, { headers: { Authorization: `Bearer ${accessToken}` } })
        : api.post('/admin/locations/', payload.data, { headers: { Authorization: `Bearer ${accessToken}` } }),
    onSuccess: () => { toast.success(t('تم الحفظ', 'Saved')); refetchLocations(); setEditingLocationId(null); setShowAddLocation(false); setLocationForm({ ...emptyLocation }) },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { detail?: string; non_field_errors?: string[] } } })?.response?.data?.detail
        || (e as { response?: { data?: { non_field_errors?: string[] } } })?.response?.data?.non_field_errors?.[0]
        || t('حدث خطأ', 'Error')
      toast.error(String(msg))
    },
  })

  const deleteLocationMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/locations/${id}/`, { headers: { Authorization: `Bearer ${accessToken}` } }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); refetchLocations() },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // Social media state
  const emptySocial = { platform: '', url: '', is_active: true, order: 0 }
  const [socialForm, setSocialForm] = useState({ ...emptySocial })
  const [editingSocialId, setEditingSocialId] = useState<number | null>(null)
  const [showAddSocial, setShowAddSocial] = useState(false)

  const { data: socialsList = [], refetch: refetchSocials } = useQuery({
    queryKey: ['admin-socials'],
    queryFn: () => api.get('/admin/socials/', { headers: { Authorization: `Bearer ${accessToken}` } }).then(r => r.data?.results || r.data || []),
    enabled: !!accessToken && tab === 'social',
  })

  const socialMutation = useMutation({
    mutationFn: (payload: { id?: number; data: typeof emptySocial }) =>
      payload.id
        ? api.patch(`/admin/socials/${payload.id}/`, payload.data, { headers: { Authorization: `Bearer ${accessToken}` } })
        : api.post('/admin/socials/', payload.data, { headers: { Authorization: `Bearer ${accessToken}` } }),
    onSuccess: () => { toast.success(t('تم الحفظ', 'Saved')); refetchSocials(); qc.invalidateQueries({ queryKey: ['social-media'] }); setEditingSocialId(null); setShowAddSocial(false); setSocialForm({ ...emptySocial }) },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail || t('حدث خطأ', 'Error')
      toast.error(String(msg))
    },
  })

  const deleteSocialMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/socials/${id}/`, { headers: { Authorization: `Bearer ${accessToken}` } }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); refetchSocials(); qc.invalidateQueries({ queryKey: ['social-media'] }) },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  // Contact messages state
  const [messagesFilter, setMessagesFilter] = useState<'all' | 'new' | 'read' | 'replied'>('all')

  const { data: messagesList = [], refetch: refetchMessages } = useQuery({
    queryKey: ['admin-contacts', messagesFilter],
    queryFn: () => api.get('/admin/contacts/', {
      params: messagesFilter !== 'all' ? { status: messagesFilter } : {},
      headers: { Authorization: `Bearer ${accessToken}` },
    }).then(r => r.data?.results || r.data || []),
    enabled: !!accessToken && tab === 'messages',
  })

  const updateMessageStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch(`/admin/contacts/${id}/`, { status }, { headers: { Authorization: `Bearer ${accessToken}` } }),
    onSuccess: () => { refetchMessages() },
  })

  // Contact page content state
  const [contactPage, setContactPage] = useState({ title_ar: '', title_en: '', content_ar: '', content_en: '' })

  const { refetch: refetchContactPage } = useQuery({
    queryKey: ['admin-contact-page'],
    queryFn: () => api.get('/admin/pages/contact/', { headers: { Authorization: `Bearer ${accessToken}` } }).then(r => {
      setContactPage(r.data)
      return r.data
    }),
    enabled: !!accessToken && tab === 'contact',
  })

  const saveContactPage = useMutation({
    mutationFn: () => api.patch('/admin/pages/contact/', contactPage, { headers: { Authorization: `Bearer ${accessToken}` } }),
    onSuccess: () => { toast.success(t('تم حفظ محتوى الصفحة', 'Page content saved')); refetchContactPage() },
    onError: () => toast.error(t('حدث خطأ', 'Error saving')),
  })

  const { isLoading, data: settingsData } = useQuery({
    queryKey: ['site-settings'],
    queryFn: (): Promise<SiteSettings> => api.get('/cms/settings/').then(r => r.data),
    enabled: !!accessToken,
  })

  useEffect(() => {
    if (settingsData) {
      setForm(settingsData as SiteSettings)
      const dbLogo = (settingsData as SiteSettings).logo || null
      if (dbLogo) setLogoUrl(dbLogo)
    }
  }, [settingsData])

  const saveMutation = useMutation({
    mutationFn: () => api.patch('/cms/settings/', formRef.current, { headers: { Authorization: `Bearer ${accessToken}` } }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Settings saved'))
      qc.invalidateQueries({ queryKey: ['site-settings'] })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error saving')),
  })

  const handleLogoChange = (url: string | null) => {
    setLogoUrl(url)
    setLogoSaved(false)
    setForm(prev => ({ ...prev, logo: url || '' }))
  }

  const addLog = (msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    const time = new Date().toLocaleTimeString()
    setSystemLogs(prev => [...prev, { time, msg, type }])
    setTimeout(() => logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const systemMutation = useMutation({
    mutationFn: (action: string) => api.post('/cms/system/refresh/', { action }, { headers: { Authorization: `Bearer ${accessToken}` } }),
    onMutate: (action) => {
      setRunningAction(action)
      const labels: Record<string, string> = {
        build_frontend: t('جاري بناء الفرونتيند...', 'Building frontend...'),
        restart_frontend: t('جاري إعادة تشغيل الفرونتيند...', 'Restarting frontend...'),
        restart_backend: t('جاري إعادة تشغيل الباكيند...', 'Restarting backend...'),
      }
      addLog(labels[action] || action, 'info')
    },
    onSuccess: (data) => {
      setRunningAction(null)
      addLog(data.data?.message || t('تم إرسال الأمر بنجاح', 'Command dispatched successfully'), 'success')
      toast.success(t('تم إرسال الأمر', 'Command sent'))
    },
    onError: () => {
      setRunningAction(null)
      addLog(t('حدث خطأ أثناء تنفيذ الأمر', 'Error executing command'), 'error')
      toast.error(t('حدث خطأ', 'An error occurred'))
    },
  })

  const f = (field: keyof SiteSettings) => ({
    value: String(form[field] ?? ''),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [field]: field.startsWith('stat_') ? (parseInt(e.target.value) || 0) : e.target.value }),
  })

  const inputCls = 'border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full focus:outline-none text-on-surface'
  const saveBtnCls = 'w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-semibold py-2.5 rounded text-sm transition-colors'

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('الإعدادات', 'Settings')}</h1>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 bg-surface-low border border-outline-variant p-1 rounded-lg overflow-x-auto">
        {TABS.map((tb) => (
          <button key={tb.id} onClick={() => setTab(tb.id)}
            className={`flex-shrink-0 px-4 py-2 rounded text-sm font-medium transition-all ${
              tab === tb.id ? 'bg-white text-on-surface shadow-sm border border-outline-variant' : 'text-on-surface-variant hover:text-on-surface'
            }`}>
            {t(tb.ar, tb.en)}
          </button>
        ))}
      </div>

      {/* LOGO TAB */}
      {tab === 'logo' && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-5">
          <h2 className="text-lg font-bold text-on-surface">{t('شعار الموقع', 'Site Logo')}</h2>
          <LogoUpload value={logoUrl} onChange={handleLogoChange} />
          {logoUrl && (
            <button
              onClick={async () => {
                await saveMutation.mutateAsync()
                setLogoSaved(true)
                setTimeout(() => setLogoSaved(false), 3000)
              }}
              disabled={saveMutation.isPending}
              className={`w-full py-2.5 rounded text-sm font-semibold transition-all disabled:opacity-50 ${logoSaved ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-primary hover:bg-primary/90 text-white'}`}>
              {logoSaved ? t('✓ تم الحفظ', '✓ Saved') : saveMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ الشعار', 'Save Logo')}
            </button>
          )}

          <div className="border-t border-outline-variant pt-5">
            <h2 className="text-lg font-bold text-on-surface mb-3">{t('أيقونة الموقع (Favicon)', 'Site Favicon')}</h2>
            <FaviconUpload
              value={form.favicon || null}
              onChange={(dataUrl) => { setForm(prev => ({ ...prev, favicon: dataUrl || '' })); setFaviconSaved(false) }}
            />
            {form.favicon && (
              <button
                onClick={async () => {
                  await saveMutation.mutateAsync()
                  setFaviconSaved(true)
                  setTimeout(() => setFaviconSaved(false), 3000)
                }}
                disabled={saveMutation.isPending}
                className={`mt-3 w-full py-2.5 rounded text-sm font-semibold transition-all disabled:opacity-50 ${faviconSaved ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-primary hover:bg-primary/90 text-white'}`}>
                {faviconSaved ? t('✓ تم الحفظ', '✓ Saved') : saveMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ الأيقونة', 'Save Favicon')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* SEO TAB */}
      {tab === 'seo' && (
        <div className="space-y-5">
          {/* Social share preview */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-3">
            <h2 className="text-lg font-bold text-on-surface">{t('معاينة المشاركة الاجتماعية', 'Social Share Preview')}</h2>
            <p className="text-xs text-on-surface-variant">{t('هكذا يظهر الموقع عند مشاركته في واتساب وفيسبوك وغيرها', 'How your site appears when shared on WhatsApp, Facebook, etc.')}</p>
            <div className="border border-outline-variant rounded-lg overflow-hidden max-w-sm">
              <div className="bg-surface-low h-36 flex items-center justify-center relative overflow-hidden">
                {form.og_image ? (
                  <Image src={form.og_image} alt="OG" fill className="object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-on-surface-variant">
                    <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-xs">{t('لا توجد صورة — أضف صورة OG أدناه', 'No image — add OG image below')}</p>
                  </div>
                )}
              </div>
              <div className="p-3 bg-white border-t border-outline-variant">
                <p className="text-[10px] text-on-surface-variant uppercase tracking-wide mb-0.5">mohamedelsawy.com</p>
                <p className="text-sm font-bold text-on-surface leading-tight line-clamp-2">{form.seo_title_ar || t('عنوان الموقع', 'Site Title')}</p>
                <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">{form.seo_description_ar || t('وصف الموقع', 'Site Description')}</p>
              </div>
            </div>
          </div>

          {/* SEO fields */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-5">
            <h2 className="text-lg font-bold text-on-surface">{t('إعدادات السيو', 'SEO Settings')}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('اسم الموقع (عربي)', 'Site Name (AR)')}</label>
                <input value={form.site_name_ar} onChange={e => setForm({ ...form, site_name_ar: e.target.value })}
                  className={inputCls} placeholder="محمد الصاوي" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">Site Name (EN)</label>
                <input value={form.site_name_en} onChange={e => setForm({ ...form, site_name_en: e.target.value })}
                  className={inputCls} placeholder="Elsawy Group" dir="ltr" />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('عنوان الصفحة للسيو (عربي)', 'SEO Title (AR)')}</label>
              <input value={form.seo_title_ar} onChange={e => setForm({ ...form, seo_title_ar: e.target.value })}
                maxLength={200} className={inputCls} />
              <div className="flex justify-between mt-1">
                <p className="text-xs text-on-surface-variant">{t('يظهر في نتائج جوجل وعلامة تبويب المتصفح', 'Shown in Google results & browser tab')}</p>
                <span className={`text-xs font-mono ${form.seo_title_ar.length > 60 ? 'text-amber-600' : 'text-on-surface-variant'}`}>{form.seo_title_ar.length}/60</span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">SEO Title (EN)</label>
              <input value={form.seo_title_en} onChange={e => setForm({ ...form, seo_title_en: e.target.value })}
                maxLength={200} dir="ltr" className={inputCls} />
            </div>

            <div>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('وصف الموقع للسيو (عربي)', 'SEO Description (AR)')}</label>
              <textarea value={form.seo_description_ar} onChange={e => setForm({ ...form, seo_description_ar: e.target.value })}
                maxLength={500} rows={3}
                className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none text-on-surface" />
              <div className="flex justify-between mt-1">
                <p className="text-xs text-on-surface-variant">{t('يظهر في نتائج جوجل وعند المشاركة في واتساب', 'Shown in Google & when shared on WhatsApp')}</p>
                <span className={`text-xs font-mono ${form.seo_description_ar.length > 160 ? 'text-amber-600' : 'text-on-surface-variant'}`}>{form.seo_description_ar.length}/160</span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">SEO Description (EN)</label>
              <textarea value={form.seo_description_en} onChange={e => setForm({ ...form, seo_description_en: e.target.value })}
                maxLength={500} rows={2} dir="ltr"
                className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none text-on-surface" />
            </div>

            <div>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('الكلمات المفتاحية (عربي)', 'Keywords (AR)')}</label>
              <input value={form.seo_keywords_ar} onChange={e => setForm({ ...form, seo_keywords_ar: e.target.value })}
                maxLength={500} className={inputCls} placeholder="ماكينات خياطة، ماكينات تطريز، ..." />
              <p className="text-xs text-on-surface-variant mt-1">{t('افصل بين الكلمات بفاصلة', 'Separate with commas')}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">Keywords (EN)</label>
              <input value={form.seo_keywords_en} onChange={e => setForm({ ...form, seo_keywords_en: e.target.value })}
                maxLength={500} dir="ltr" className={inputCls} placeholder="sewing machines, embroidery, ..." />
            </div>

            {/* OG Image */}
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-0.5">
                  {t('صورة المشاركة الاجتماعية (OG Image)', 'Social Share Image (OG Image)')}
                </label>
                <p className="text-xs text-on-surface-variant">{t('تظهر عند المشاركة في واتساب وفيسبوك وتويتر — المقاس المثالي 1200×630', 'Shown when sharing on WhatsApp, Facebook, Twitter — ideal 1200×630')}</p>
              </div>

              {form.logo && (
                <div className="flex items-center gap-3 bg-surface-low border border-outline-variant rounded-lg p-3">
                  <div className="w-16 h-10 rounded border border-outline-variant flex items-center justify-center flex-shrink-0 overflow-hidden bg-white">
                    <Image src={form.logo} alt="Logo" width={64} height={40} className="max-w-full max-h-full object-contain" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-on-surface">{t('ورِّث من اللوجو', 'Inherit from Logo')}</p>
                    <p className="text-[11px] text-on-surface-variant truncate">{form.logo}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, og_image: prev.logo }))}
                    className={`flex-shrink-0 text-xs font-bold px-3 py-1.5 rounded transition-colors ${
                      form.og_image === form.logo
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-primary text-white hover:bg-primary/90'
                    }`}
                  >
                    {form.og_image === form.logo ? t('✓ مطبق', '✓ Applied') : t('استخدم', 'Use')}
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs text-on-surface-variant font-medium">{t('أو ارفع صورة مخصصة', 'Or upload a custom image')}</p>
                <CloudinaryUploadZone
                  value={form.og_image || null}
                  onChange={(url) => setForm(prev => ({ ...prev, og_image: url || '' }))}
                  folder="elsawy/og"
                />
              </div>

              {form.og_image && (
                <div className="border border-outline-variant rounded-lg overflow-hidden">
                  <div className="bg-surface-low relative" style={{ aspectRatio: '1200/630' }}>
                    <Image src={form.og_image} alt="OG preview" fill className="object-cover" />
                  </div>
                  <div className="bg-white p-2.5 border-t border-outline-variant">
                    <p className="text-[10px] text-on-surface-variant uppercase tracking-wide mb-0.5">elsawy.com</p>
                    <p className="text-xs font-bold text-on-surface leading-tight">{form.seo_title_ar || t('عنوان الموقع', 'Site Title')}</p>
                    <p className="text-[11px] text-on-surface-variant mt-0.5 line-clamp-1">{form.seo_description_ar}</p>
                  </div>
                </div>
              )}
            </div>

            <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className={saveBtnCls}>
              {saveMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ إعدادات السيو', 'Save SEO Settings')}
            </button>
          </div>
        </div>
      )}

      {/* ANNOUNCEMENT TAB */}
      {tab === 'announcement' && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-on-surface">{t('الشريط العلوي في الموقع', 'Top Announcement Bar')}</h2>
            <p className="text-xs text-on-surface-variant mt-1">{t('النص الذي يظهر في الشريط الأحمر أعلى الصفحة', 'Text shown in the red bar at the top of every page')}</p>
          </div>

          <div className="bg-primary text-white text-xs py-2 text-center rounded font-medium truncate px-3">
            {form.announcement_ar || '...'}
          </div>

          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">النص بالعربية</label>
            <input type="text" value={form.announcement_ar}
              onChange={e => setForm({ ...form, announcement_ar: e.target.value })}
              className={inputCls} placeholder="محمد الصاوي — متخصصون في ماكينات الخياطة..." maxLength={300} />
            <p className="text-xs text-on-surface-variant mt-1">{form.announcement_ar.length}/300</p>
          </div>
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">Text (English)</label>
            <input type="text" value={form.announcement_en}
              onChange={e => setForm({ ...form, announcement_en: e.target.value })}
              className={inputCls} placeholder="Elsawy Group — Industrial Sewing, Embroidery..." maxLength={300} />
          </div>
          <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className={saveBtnCls}>
            {saveMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ', 'Save')}
          </button>
        </div>
      )}

      {/* MARKETING TAB */}
      {tab === 'marketing' && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-on-surface">{t('بكسل فيسبوك (Meta Pixel)', 'Meta (Facebook) Pixel')}</h2>
            <p className="text-xs text-on-surface-variant mt-1">
              {t('يُستخدم لتتبع زوار الموقع وربط الحملات الإعلانية على فيسبوك وانستجرام', 'Used to track site visitors and connect Facebook/Instagram ad campaigns')}
            </p>
          </div>

          <div className="flex items-center justify-between bg-surface-low border border-outline-variant rounded-lg px-4 py-3">
            <div>
              <p className="text-sm font-medium text-on-surface">{t('تفعيل التتبع', 'Enable Tracking')}</p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {t('عند التفعيل، سيتم تحميل كود البكسل في جميع صفحات الموقع', 'When enabled, the pixel script loads on every page of the site')}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={form.meta_pixel_enabled}
                onChange={e => setForm({ ...form, meta_pixel_enabled: e.target.checked })}
              />
              <div className="w-11 h-6 bg-gray-300 peer-checked:bg-primary rounded-full transition-colors after:content-[''] after:absolute after:top-0.5 after:start-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5" />
            </label>
          </div>

          <Input
            label={t('معرّف البكسل (Pixel ID)', 'Pixel ID')}
            value={form.meta_pixel_id}
            onChange={e => setForm({ ...form, meta_pixel_id: e.target.value })}
            placeholder="2038039300153087"
            dir="ltr"
          />

          <div className="pt-2 border-t border-outline-variant space-y-3">
            <h3 className="text-sm font-bold text-on-surface">{t('الأحداث المتتبعة', 'Tracked Events')}</h3>
            <p className="text-xs text-on-surface-variant -mt-2">
              {t('تحكم في الأحداث التي تُرسل لفيسبوك لقياس أداء الحملات', 'Control which conversion events are sent to Facebook for campaign measurement')}
            </p>

            <div className="flex items-center justify-between bg-surface-low border border-outline-variant rounded-lg px-4 py-3">
              <div>
                <p className="text-sm font-medium text-on-surface">{t('عملاء محتملون (Lead)', 'Leads')}</p>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {t('عند إرسال نموذج التواصل أو طلب عرض سعر', 'When the contact form or quote request is submitted')}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={form.meta_pixel_track_leads}
                  onChange={e => setForm({ ...form, meta_pixel_track_leads: e.target.checked })}
                />
                <div className="w-11 h-6 bg-gray-300 peer-checked:bg-primary rounded-full transition-colors after:content-[''] after:absolute after:top-0.5 after:start-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5" />
              </label>
            </div>

            <div className="flex items-center justify-between bg-surface-low border border-outline-variant rounded-lg px-4 py-3">
              <div>
                <p className="text-sm font-medium text-on-surface">{t('المبيعات (Purchase)', 'Purchases')}</p>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {t('عند إتمام عملية الشراء بنجاح من سلة التسوق', 'When a checkout order is placed successfully')}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={form.meta_pixel_track_purchases}
                  onChange={e => setForm({ ...form, meta_pixel_track_purchases: e.target.checked })}
                />
                <div className="w-11 h-6 bg-gray-300 peer-checked:bg-primary rounded-full transition-colors after:content-[''] after:absolute after:top-0.5 after:start-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5" />
              </label>
            </div>
          </div>

          {/* ── Google Analytics ── */}
          <div className="border-t border-outline-variant pt-5 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-on-surface">{t('جوجل أناليتيكس (GA4)', 'Google Analytics 4')}</h2>
              <p className="text-xs text-on-surface-variant mt-1">
                {t('تتبع الزوار وقياس الأداء عبر لوحة تحكم جوجل', 'Track visitors and measure performance via Google Analytics dashboard')}
              </p>
            </div>

            <div className="flex items-center justify-between bg-surface-low border border-outline-variant rounded-lg px-4 py-3">
              <div>
                <p className="text-sm font-medium text-on-surface">{t('تفعيل Google Analytics', 'Enable Google Analytics')}</p>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {t('عند التفعيل، يتم تحميل كود GA4 في جميع صفحات الموقع', 'When enabled, the GA4 script loads on every page of the site')}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={form.google_analytics_enabled}
                  onChange={e => setForm({ ...form, google_analytics_enabled: e.target.checked })}
                />
                <div className="w-11 h-6 bg-gray-300 peer-checked:bg-primary rounded-full transition-colors after:content-[''] after:absolute after:top-0.5 after:start-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5" />
              </label>
            </div>

            <Input
              label="Measurement ID"
              value={form.google_analytics_id}
              onChange={e => setForm({ ...form, google_analytics_id: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              dir="ltr"
            />

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-xs text-blue-800 space-y-1.5">
              <p className="font-semibold">{t('كيف تحصل على Measurement ID؟', 'How to get your Measurement ID?')}</p>
              <ol className="list-decimal list-inside space-y-1 text-blue-700">
                <li>{t('افتح analytics.google.com وسجّل دخولك', 'Go to analytics.google.com and sign in')}</li>
                <li>{t('اختر الـ Property بتاعك', 'Select your Property')}</li>
                <li>{t('من القائمة الجانبية: Admin ← Data Streams ← اختر الموقع', 'From sidebar: Admin → Data Streams → Select your web stream')}</li>
                <li>{t('انسخ الـ Measurement ID (يبدأ بـ G-)', 'Copy the Measurement ID (starts with G-)')}</li>
              </ol>
              <p className="text-blue-600 pt-1">
                ✅ {t('الأحداث المُتتبعة تلقائياً: مشاهدة الصفحات · مشاهدة المنتجات · إضافة للسلة · بدء الدفع · إتمام الطلب', 'Auto-tracked: Page Views · Product Views · Add to Cart · Begin Checkout · Purchase')}
              </p>
            </div>
          </div>

          <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className={saveBtnCls}>
            {saveMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ', 'Save')}
          </button>
        </div>
      )}

      {/* CONTACT TAB */}
      {tab === 'contact' && (
        <div className="space-y-4">
        <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-on-surface">{t('بيانات التواصل', 'Contact Info')}</h2>
          {isLoading ? <div className="text-center py-8 text-on-surface-variant">...</div> : (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Input label={t('رقم الهاتف', 'Phone')} {...f('phone')} placeholder="01234567890" />
                <Input label={t('واتساب', 'WhatsApp')} {...f('whatsapp')} placeholder="201234567890" />
              </div>
              <Input label={t('البريد الإلكتروني', 'Email')} {...f('email')} placeholder="info@elsawy.com" />
              <Input label={t('العنوان بالعربية', 'Address (AR)')} {...f('address_ar')} placeholder="القاهرة، مصر" />
              <Input label={t('العنوان بالإنجليزية', 'Address (EN)')} {...f('address_en')} placeholder="Cairo, Egypt" />
              <div className="grid grid-cols-2 gap-4">
                <Input label={t('ساعات العمل (عربي)', 'Working Hours (AR)')} {...f('working_hours_ar')} placeholder="السبت – الخميس: 9ص – 6م" />
                <Input label={t('ساعات العمل (إنجليزي)', 'Working Hours (EN)')} {...f('working_hours_en')} placeholder="Sat – Thu: 9AM – 6PM" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('وصف الفوتر (عربي)', 'Footer Desc (AR)')}</label>
                <textarea className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none text-on-surface" rows={3}
                  value={form.footer_desc_ar} onChange={(e) => setForm({ ...form, footer_desc_ar: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('وصف الفوتر (إنجليزي)', 'Footer Desc (EN)')}</label>
                <textarea className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none text-on-surface" rows={3}
                  value={form.footer_desc_en} onChange={(e) => setForm({ ...form, footer_desc_en: e.target.value })} />
              </div>
              <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className={saveBtnCls}>
                {saveMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ', 'Save')}
              </button>
            </>
          )}
        </div>

        {/* Contact page content editor */}
        <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-on-surface">{t('محتوى صفحة التواصل', 'Contact Page Content')}</h2>
            <p className="text-xs text-on-surface-variant mt-1">{t('العنوان والمحتوى الذي يظهر في صفحة تواصل معنا', 'Title and content shown on the contact page')}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('عنوان الصفحة (عربي)', 'Page Title (AR)')}</label>
              <input value={contactPage.title_ar} onChange={e => setContactPage(p => ({ ...p, title_ar: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="text-sm font-medium text-on-surface-variant block mb-1">Page Title (EN)</label>
              <input value={contactPage.title_en} onChange={e => setContactPage(p => ({ ...p, title_en: e.target.value }))} className={inputCls} dir="ltr" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('محتوى الصفحة (عربي)', 'Page Content (AR)')}</label>
            <textarea rows={4} value={contactPage.content_ar} onChange={e => setContactPage(p => ({ ...p, content_ar: e.target.value }))}
              className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none text-on-surface" />
          </div>
          <div>
            <label className="text-sm font-medium text-on-surface-variant block mb-1">Page Content (EN)</label>
            <textarea rows={4} value={contactPage.content_en} onChange={e => setContactPage(p => ({ ...p, content_en: e.target.value }))}
              className="border border-outline-variant rounded px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary bg-white w-full resize-none focus:outline-none text-on-surface" dir="ltr" />
          </div>
          <button onClick={() => saveContactPage.mutate()} disabled={saveContactPage.isPending} className={saveBtnCls}>
            {saveContactPage.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ محتوى الصفحة', 'Save Page Content')}
          </button>
        </div>
        </div>
      )}

      {/* LOCATIONS TAB */}
      {tab === 'locations' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-on-surface">{t('الفروع والمواقع', 'Branches & Locations')}</h2>
              <p className="text-xs text-on-surface-variant mt-0.5">{t('أضف حتى 4 فروع — تظهر في الفوتر وصفحة التواصل', 'Up to 4 branches — shown in footer and contact page')}</p>
            </div>
            <button
              onClick={() => { setLocationForm({ ...emptyLocation }); setEditingLocationId(null); setShowAddLocation(true) }}
              disabled={locationsList.length >= 4}
              title={locationsList.length >= 4 ? t('الحد الأقصى 4 فروع', 'Maximum 4 locations') : ''}
              className="flex items-center gap-2 bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-4 py-2 rounded transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
              {t('إضافة فرع', 'Add Location')}
            </button>
          </div>

          {/* Add / Edit form */}
          {(showAddLocation || editingLocationId !== null) && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 space-y-4">
              <h3 className="font-semibold text-on-surface text-sm">
                {editingLocationId ? t('تعديل الفرع', 'Edit Location') : t('فرع جديد', 'New Location')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('الاسم (عربي) *', 'Name (AR) *')}</label>
                  <input value={locationForm.name_ar} onChange={e => setLocationForm(p => ({ ...p, name_ar: e.target.value }))} className={inputCls} />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">Name (EN)</label>
                  <input value={locationForm.name_en} onChange={e => setLocationForm(p => ({ ...p, name_en: e.target.value }))} className={inputCls} dir="ltr" />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('العنوان (عربي) *', 'Address (AR) *')}</label>
                  <input value={locationForm.address_ar} onChange={e => setLocationForm(p => ({ ...p, address_ar: e.target.value }))} className={inputCls} />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">Address (EN)</label>
                  <input value={locationForm.address_en} onChange={e => setLocationForm(p => ({ ...p, address_en: e.target.value }))} className={inputCls} dir="ltr" />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('رقم الهاتف', 'Phone')}</label>
                  <input value={locationForm.phone} onChange={e => setLocationForm(p => ({ ...p, phone: e.target.value }))} className={inputCls} />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('الترتيب', 'Order')}</label>
                  <input type="number" value={locationForm.order} onChange={e => setLocationForm(p => ({ ...p, order: parseInt(e.target.value) || 0 }))} className={inputCls} />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('ساعات العمل (عربي)', 'Working Hours (AR)')}</label>
                  <input value={locationForm.working_hours_ar} onChange={e => setLocationForm(p => ({ ...p, working_hours_ar: e.target.value }))} className={inputCls} />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">Working Hours (EN)</label>
                  <input value={locationForm.working_hours_en} onChange={e => setLocationForm(p => ({ ...p, working_hours_en: e.target.value }))} className={inputCls} dir="ltr" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('رابط الخريطة (Google Maps)', 'Map URL (Google Maps)')}</label>
                  <input type="url" value={locationForm.map_url} onChange={e => setLocationForm(p => ({ ...p, map_url: e.target.value }))} className={inputCls} dir="ltr" placeholder="https://maps.google.com/..." />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="loc-active" checked={locationForm.is_active} onChange={e => setLocationForm(p => ({ ...p, is_active: e.target.checked }))} className="w-4 h-4 accent-primary" />
                  <label htmlFor="loc-active" className="text-sm text-on-surface">{t('مفعّل', 'Active')}</label>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => locationMutation.mutate({ id: editingLocationId ?? undefined, data: locationForm })}
                  disabled={locationMutation.isPending || !locationForm.name_ar || !locationForm.address_ar}
                  className="flex-1 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold py-2 rounded transition-colors">
                  {locationMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ', 'Save')}
                </button>
                <button
                  onClick={() => { setShowAddLocation(false); setEditingLocationId(null); setLocationForm({ ...emptyLocation }) }}
                  className="px-4 border border-outline-variant text-on-surface-variant text-sm rounded hover:bg-surface transition-colors">
                  {t('إلغاء', 'Cancel')}
                </button>
              </div>
            </div>
          )}

          {/* Locations list */}
          {locationsList.length === 0 && !showAddLocation ? (
            <div className="bg-white border border-outline-variant rounded-lg p-8 text-center text-on-surface-variant">
              <svg className="w-10 h-10 mx-auto mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              <p className="text-sm">{t('لا توجد فروع بعد', 'No locations yet')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {locationsList.map((loc: { id: number; name_ar: string; name_en: string; address_ar: string; phone: string; working_hours_ar: string; is_active: boolean; order: number }) => (
                <div key={loc.id} className={`bg-white border rounded-lg p-4 flex items-start gap-4 ${loc.is_active ? 'border-outline-variant' : 'border-outline-variant/50 opacity-60'}`}>
                  <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary font-bold text-sm">{loc.order || '#'}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-on-surface text-sm">{loc.name_ar}</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">{loc.address_ar}</p>
                    {loc.phone && <p className="text-xs text-on-surface-variant">{loc.phone}</p>}
                    {loc.working_hours_ar && <p className="text-[11px] text-on-surface-variant/70">{loc.working_hours_ar}</p>}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${loc.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {loc.is_active ? t('مفعّل', 'Active') : t('مخفي', 'Hidden')}
                    </span>
                    <button
                      onClick={() => { setLocationForm({ name_ar: loc.name_ar, name_en: (loc as unknown as { name_en: string }).name_en || '', address_ar: loc.address_ar, address_en: (loc as unknown as { address_en: string }).address_en || '', phone: loc.phone || '', working_hours_ar: loc.working_hours_ar || '', working_hours_en: (loc as unknown as { working_hours_en: string }).working_hours_en || '', map_url: (loc as unknown as { map_url: string }).map_url || '', is_active: loc.is_active, order: loc.order }); setEditingLocationId(loc.id); setShowAddLocation(false) }}
                      className="text-xs text-primary hover:underline px-2 py-1 rounded hover:bg-primary/5 transition-colors">
                      {t('تعديل', 'Edit')}
                    </button>
                    <button
                      onClick={() => confirm(t('حذف هذا الفرع؟', 'Delete this location?')) && deleteLocationMutation.mutate(loc.id)}
                      className="text-xs text-red-500 hover:underline px-2 py-1 rounded hover:bg-red-50 transition-colors">
                      {t('حذف', 'Delete')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SOCIAL TAB */}
      {tab === 'social' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-on-surface">{t('التواصل الاجتماعي', 'Social Media')}</h2>
              <p className="text-xs text-on-surface-variant mt-0.5">{t('أضف وعدّل روابط منصات التواصل الاجتماعي', 'Add and manage social media links')}</p>
            </div>
            <button
              onClick={() => { setSocialForm({ ...emptySocial }); setEditingSocialId(null); setShowAddSocial(true) }}
              className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white text-sm font-semibold px-4 py-2 rounded transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
              {t('إضافة منصة', 'Add Platform')}
            </button>
          </div>

          {/* Add/Edit form */}
          {(showAddSocial || editingSocialId !== null) && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 space-y-4">
              <h3 className="font-semibold text-on-surface text-sm">
                {editingSocialId ? t('تعديل المنصة', 'Edit Platform') : t('منصة جديدة', 'New Platform')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('المنصة *', 'Platform *')}</label>
                  <select value={socialForm.platform} onChange={e => setSocialForm(p => ({ ...p, platform: e.target.value }))} className={inputCls}>
                    <option value="">{t('اختر منصة', 'Select platform')}</option>
                    {PLATFORM_CHOICES.filter(p => p.value === socialForm.platform || !socialsList.some((s: { platform: string }) => s.platform === p.value)).map(p => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('الرابط *', 'URL *')}</label>
                  <input type="url" value={socialForm.url} onChange={e => setSocialForm(p => ({ ...p, url: e.target.value }))} className={inputCls} dir="ltr" placeholder="https://..." />
                </div>
                <div>
                  <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('الترتيب', 'Order')}</label>
                  <input type="number" value={socialForm.order} onChange={e => setSocialForm(p => ({ ...p, order: parseInt(e.target.value) || 0 }))} className={inputCls} />
                </div>
                <div className="flex items-center gap-2 self-end pb-1">
                  <input type="checkbox" id="social-active" checked={socialForm.is_active} onChange={e => setSocialForm(p => ({ ...p, is_active: e.target.checked }))} className="w-4 h-4 accent-primary" />
                  <label htmlFor="social-active" className="text-sm text-on-surface">{t('مفعّل', 'Active')}</label>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => socialMutation.mutate({ id: editingSocialId ?? undefined, data: socialForm })}
                  disabled={socialMutation.isPending || !socialForm.platform || !socialForm.url}
                  className="flex-1 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold py-2 rounded transition-colors">
                  {socialMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ', 'Save')}
                </button>
                <button
                  onClick={() => { setShowAddSocial(false); setEditingSocialId(null); setSocialForm({ ...emptySocial }) }}
                  className="px-4 border border-outline-variant text-on-surface-variant text-sm rounded hover:bg-surface transition-colors">
                  {t('إلغاء', 'Cancel')}
                </button>
              </div>
            </div>
          )}

          {/* Socials list */}
          {socialsList.length === 0 && !showAddSocial ? (
            <div className="bg-white border border-outline-variant rounded-lg p-8 text-center text-on-surface-variant">
              <p className="text-sm">{t('لا توجد منصات بعد', 'No platforms yet')}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {socialsList.map((s: { id: number; platform: string; platform_label: string; url: string; is_active: boolean; order: number }) => (
                <div key={s.id} className={`bg-white border rounded-lg p-4 flex items-center gap-4 ${s.is_active ? 'border-outline-variant' : 'border-outline-variant/50 opacity-60'}`}>
                  <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary font-bold text-xs">{s.order}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-on-surface text-sm">{s.platform_label}</p>
                    <p className="text-xs text-on-surface-variant truncate">{s.url}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${s.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {s.is_active ? t('مفعّل', 'Active') : t('مخفي', 'Hidden')}
                    </span>
                    <button
                      onClick={() => { setSocialForm({ platform: s.platform, url: s.url, is_active: s.is_active, order: s.order }); setEditingSocialId(s.id); setShowAddSocial(false) }}
                      className="text-xs text-primary hover:underline px-2 py-1 rounded hover:bg-primary/5 transition-colors">
                      {t('تعديل', 'Edit')}
                    </button>
                    <button
                      onClick={() => confirm(t('حذف هذه المنصة؟', 'Delete this platform?')) && deleteSocialMutation.mutate(s.id)}
                      className="text-xs text-red-500 hover:underline px-2 py-1 rounded hover:bg-red-50 transition-colors">
                      {t('حذف', 'Delete')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MESSAGES TAB */}
      {tab === 'messages' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-on-surface">{t('رسائل التواصل', 'Contact Messages')}</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">{t('الرسائل الواردة من صفحة تواصل معنا', 'Messages received from the contact page')}</p>
          </div>

          {/* Filter */}
          <div className="flex gap-2 flex-wrap">
            {(['all', 'new', 'read', 'replied'] as const).map(f => (
              <button key={f} onClick={() => setMessagesFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${messagesFilter === f ? 'bg-primary text-white' : 'border border-outline-variant text-on-surface-variant hover:bg-surface'}`}>
                {f === 'all' ? t('الكل', 'All') : f === 'new' ? t('جديد', 'New') : f === 'read' ? t('مقروء', 'Read') : t('تم الرد', 'Replied')}
              </button>
            ))}
          </div>

          {messagesList.length === 0 ? (
            <div className="bg-white border border-outline-variant rounded-lg p-8 text-center text-on-surface-variant">
              <svg className="w-10 h-10 mx-auto mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
              <p className="text-sm">{t('لا توجد رسائل', 'No messages')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {messagesList.map((msg: { id: number; name: string; email: string; phone: string; message: string; status: string; created_at: string }) => (
                <div key={msg.id} className={`bg-white border rounded-lg p-4 space-y-2 ${msg.status === 'new' ? 'border-primary/40 bg-primary/2' : 'border-outline-variant'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-on-surface text-sm">{msg.name}</p>
                      <div className="flex items-center gap-3 text-xs text-on-surface-variant mt-0.5">
                        <a href={`mailto:${msg.email}`} className="hover:text-primary">{msg.email}</a>
                        {msg.phone && <span>{msg.phone}</span>}
                        <span>{new Date(msg.created_at).toLocaleDateString('ar-EG')}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${msg.status === 'new' ? 'bg-primary/10 text-primary' : msg.status === 'replied' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {msg.status === 'new' ? t('جديد', 'New') : msg.status === 'read' ? t('مقروء', 'Read') : t('تم الرد', 'Replied')}
                      </span>
                      {msg.status === 'new' && (
                        <button onClick={() => updateMessageStatus.mutate({ id: msg.id, status: 'read' })}
                          className="text-xs text-on-surface-variant hover:text-primary border border-outline-variant px-2 py-0.5 rounded hover:border-primary transition-colors">
                          {t('تحديد كمقروء', 'Mark Read')}
                        </button>
                      )}
                      {msg.status !== 'replied' && (
                        <button onClick={() => updateMessageStatus.mutate({ id: msg.id, status: 'replied' })}
                          className="text-xs text-green-700 border border-green-200 px-2 py-0.5 rounded hover:bg-green-50 transition-colors">
                          {t('تم الرد', 'Mark Replied')}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-on-surface-variant bg-surface rounded p-2 leading-relaxed">{msg.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* INVOICE TAB */}
      {tab === 'invoice' && (
        <div className="space-y-5">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3">
            <span className="text-blue-500 text-xl flex-shrink-0">🧾</span>
            <p className="text-blue-800 text-sm">
              {t(
                'هذه البيانات تظهر في الفاتورة المُولَّدة تلقائياً عند تأكيد الطلبات وإرسالها للعميل عبر واتساب.',
                'This data appears on the auto-generated invoice sent to customers on order confirmation via WhatsApp.'
              )}
            </p>
          </div>

          {/* Company identity */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-4">
            <h2 className="text-base font-bold text-on-surface">{t('بيانات الشركة', 'Company Identity')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('اسم الشركة (عربي)', 'Company Name (AR)')}</label>
                <input value={form.invoice_company_name_ar} onChange={e => setForm({ ...form, invoice_company_name_ar: e.target.value })}
                  className={inputCls} placeholder="محمد الصاوي لماكينات الخياطة" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">Company Name (EN)</label>
                <input value={form.invoice_company_name_en} onChange={e => setForm({ ...form, invoice_company_name_en: e.target.value })}
                  className={inputCls} placeholder="Mohamed Elsawy Sewing Machines" dir="ltr" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('السجل التجاري (س.ت)', 'Commercial Reg (CR)')}</label>
                <input value={form.invoice_commercial_reg} onChange={e => setForm({ ...form, invoice_commercial_reg: e.target.value })}
                  className={inputCls} placeholder="0.1.961175" dir="ltr" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('الرقم الضريبي (ب.ض)', 'Tax Number (TN)')}</label>
                <input value={form.invoice_tax_number} onChange={e => setForm({ ...form, invoice_tax_number: e.target.value })}
                  className={inputCls} placeholder="63-.234-686" dir="ltr" />
              </div>
            </div>
          </div>

          {/* Contact on invoice */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-4">
            <h2 className="text-base font-bold text-on-surface">{t('بيانات التواصل في الفاتورة', 'Invoice Contact Details')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('رقم الهاتف الأول', 'Phone 1')}</label>
                <input value={form.invoice_phone1} onChange={e => setForm({ ...form, invoice_phone1: e.target.value })}
                  className={inputCls} placeholder="01019177121" dir="ltr" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('رقم الهاتف الثاني', 'Phone 2')}</label>
                <input value={form.invoice_phone2} onChange={e => setForm({ ...form, invoice_phone2: e.target.value })}
                  className={inputCls} placeholder="01040725730" dir="ltr" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('البريد الإلكتروني', 'Email')}</label>
                <input value={form.invoice_email} onChange={e => setForm({ ...form, invoice_email: e.target.value })}
                  className={inputCls} placeholder="mohamedelsawyco@gmail.com" dir="ltr" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('العنوان (عربي)', 'Address (AR)')}</label>
                <input value={form.invoice_address_ar} onChange={e => setForm({ ...form, invoice_address_ar: e.target.value })}
                  className={inputCls} placeholder="المنصورة: شارع العباسي امام عوض سراج" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">Address (EN)</label>
                <input value={form.invoice_address_en} onChange={e => setForm({ ...form, invoice_address_en: e.target.value })}
                  className={inputCls} placeholder="Mansoura: Al-Abbasi St., opp. Awad Serag" dir="ltr" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('اسم صفحة الفيسبوك', 'Facebook Page Name')}</label>
                <input value={form.invoice_facebook_name} onChange={e => setForm({ ...form, invoice_facebook_name: e.target.value })}
                  className={inputCls} placeholder="محمد الصاوي لماكينات الخياطة" />
              </div>
            </div>
          </div>

          {/* Policy & footer note */}
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-4">
            <h2 className="text-base font-bold text-on-surface">{t('سياسة الاسترجاع والملاحظات', 'Return Policy & Notes')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('سياسة الاسترجاع (عربي)', 'Return Policy (AR)')}</label>
                <textarea value={form.invoice_return_policy_ar} onChange={e => setForm({ ...form, invoice_return_policy_ar: e.target.value })}
                  rows={4} className={inputCls + ' resize-none'} placeholder="١٤ يوم للمنتج على حالته الأصلية." />
                <p className="text-[11px] text-on-surface-variant mt-1">{t('كل سطر = نقطة منفصلة في الفاتورة', 'Each line = separate bullet in invoice')}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">Return Policy (EN)</label>
                <textarea value={form.invoice_return_policy_en} onChange={e => setForm({ ...form, invoice_return_policy_en: e.target.value })}
                  rows={4} className={inputCls + ' resize-none'} placeholder="14 days if product is in original condition." dir="ltr" />
                <p className="text-[11px] text-on-surface-variant mt-1">Each line = separate bullet in invoice</p>
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">{t('ملاحظة أسفل الفاتورة (عربي)', 'Footer Note (AR)')}</label>
                <input value={form.invoice_footer_note_ar} onChange={e => setForm({ ...form, invoice_footer_note_ar: e.target.value })}
                  className={inputCls} placeholder="شكراً لتعاملكم مع مجموعة الصاوي" />
              </div>
              <div>
                <label className="text-sm font-medium text-on-surface-variant block mb-1">Footer Note (EN)</label>
                <input value={form.invoice_footer_note_en} onChange={e => setForm({ ...form, invoice_footer_note_en: e.target.value })}
                  className={inputCls} placeholder="Thank you for shopping with Elsawy Group!" dir="ltr" />
              </div>
            </div>
          </div>

          {/* Save */}
          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="w-full py-3 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold rounded text-sm transition-all">
            {saveMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ إعدادات الفاتورة', 'Save Invoice Settings')}
          </button>
        </div>
      )}

      {/* STATS TAB */}
      {tab === 'stats' && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-on-surface">{t('الأرقام والإحصائيات', 'Stats & Numbers')}</h2>
          <p className="text-xs text-on-surface-variant">{t('تظهر في الشريط الداكن أسفل الهيرو', 'Shown in the dark stats bar below the hero')}</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { field: 'stat_years' as const, ar: 'سنوات الخبرة', en: 'Years Experience' },
              { field: 'stat_clients' as const, ar: 'عدد العملاء', en: 'Clients Count' },
              { field: 'stat_products' as const, ar: 'قطع الغيار', en: 'Spare Parts' },
              { field: 'stat_branches' as const, ar: 'عدد الفروع', en: 'Branches' },
            ].map(({ field, ar, en }) => (
              <Input key={field} label={t(ar, en)} type="number" {...f(field)} />
            ))}
          </div>
          <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className={saveBtnCls}>
            {saveMutation.isPending ? t('جاري الحفظ...', 'Saving...') : t('حفظ', 'Save')}
          </button>
        </div>
      )}

      {/* ACCOUNT TAB */}
      {tab === 'account' && (
        <div className="space-y-4">
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
            <h2 className="text-lg font-bold text-on-surface mb-4">{t('معلومات الحساب', 'Account Info')}</h2>
            <div className="space-y-2 text-sm divide-y divide-outline-variant/50">
              {[
                { label: t('اسم المستخدم', 'Username'), value: user?.username },
                { label: t('البريد', 'Email'), value: user?.email },
                { label: t('الصلاحية', 'Role'), value: user?.is_staff ? t('مشرف', 'Admin') : t('مستخدم', 'User') },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between py-2">
                  <span className="text-on-surface-variant">{label}</span>
                  <span className="font-medium text-on-surface">{value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
            <h2 className="text-lg font-bold text-on-surface mb-3">{t('روابط مفيدة', 'Useful Links')}</h2>
            <div className="space-y-2">
              <a href="/cp-mg-secure/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                Django Admin Panel
              </a>
              <a href="/api/docs/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                API Documentation (Swagger)
              </a>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM TAB */}
      {tab === 'system' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3">
            <span className="text-amber-500 text-xl flex-shrink-0">⚠️</span>
            <div>
              <p className="font-semibold text-amber-800 text-sm">{t('تحذير', 'Warning')}</p>
              <p className="text-amber-700 text-xs mt-0.5">
                {t(
                  'هذه العمليات تؤثر على السيرفر. البناء يستغرق 1-2 دقيقة ويجعل الموقع غير متاح مؤقتاً.',
                  'These operations affect the server. Build takes 1-2 minutes and causes brief downtime.'
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {/* Build + Restart Frontend */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-on-surface">{t('بناء + إعادة تشغيل الفرونتيند', 'Build + Restart Frontend')}</h3>
                  <p className="text-xs text-on-surface-variant mt-1">{t('npm run build ثم إعادة تشغيل elsawy-frontend.service', 'Runs npm run build then restarts elsawy-frontend.service')}</p>
                </div>
                <button onClick={() => systemMutation.mutate('build_frontend')} disabled={runningAction !== null}
                  className="flex-shrink-0 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-4 py-2 rounded text-sm transition-all">
                  {runningAction === 'build_frontend' ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  )}
                  {runningAction === 'build_frontend' ? t('جاري...', 'Running...') : t('تشغيل', 'Run')}
                </button>
              </div>
            </div>

            {/* Restart Frontend only */}
            <div className="bg-white border border-outline-variant rounded-lg shadow-card p-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-on-surface">{t('إعادة تشغيل الفرونتيند فقط', 'Restart Frontend Only')}</h3>
                  <p className="text-xs text-on-surface-variant mt-1">{t('إعادة تشغيل elsawy-frontend.service بدون بناء', 'Restarts elsawy-frontend.service without rebuilding')}</p>
                </div>
                <button onClick={() => systemMutation.mutate('restart_frontend')} disabled={runningAction !== null}
                  className="flex-shrink-0 flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-4 py-2 rounded text-sm transition-all">
                  {runningAction === 'restart_frontend' ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  )}
                  {runningAction === 'restart_frontend' ? t('جاري...', 'Running...') : t('إعادة تشغيل', 'Restart')}
                </button>
              </div>
            </div>

            {/* Restart Backend */}
            <div className="bg-white border border-red-200 rounded-lg shadow-card p-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" /></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-on-surface">{t('إعادة تشغيل الباكيند (Django)', 'Restart Backend (Django)')}</h3>
                  <p className="text-xs text-on-surface-variant mt-1">{t('إعادة تشغيل elsawy-backend.service — ستنقطع الاتصال لثوانٍ قليلة', 'Restarts elsawy-backend.service — brief API downtime expected')}</p>
                </div>
                <button
                  onClick={() => { if (confirm(t('هل أنت متأكد من إعادة تشغيل الباكيند؟', 'Are you sure you want to restart the backend?'))) systemMutation.mutate('restart_backend') }}
                  disabled={runningAction !== null}
                  className="flex-shrink-0 flex items-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-4 py-2 rounded text-sm transition-all">
                  {runningAction === 'restart_backend' ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  )}
                  {runningAction === 'restart_backend' ? t('جاري...', 'Running...') : t('إعادة تشغيل', 'Restart')}
                </button>
              </div>
            </div>
          </div>

          {/* Activity log */}
          {systemLogs.length > 0 && (
            <div className="bg-on-surface rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-semibold text-white/60 uppercase tracking-widest">{t('سجل النشاط', 'Activity Log')}</span>
                <button onClick={() => setSystemLogs([])} className="text-xs text-white/40 hover:text-white/60 transition-colors">{t('مسح', 'Clear')}</button>
              </div>
              <div className="space-y-1 max-h-48 overflow-y-auto font-mono text-xs">
                {systemLogs.map((log, i) => (
                  <div key={i} className={`flex gap-2 ${
                    log.type === 'success' ? 'text-green-400' : log.type === 'error' ? 'text-red-400' : 'text-white/60'
                  }`}>
                    <span className="text-white/30 flex-shrink-0">{log.time}</span>
                    <span>{log.type === 'success' ? '✓' : log.type === 'error' ? '✗' : '▶'} {log.msg}</span>
                  </div>
                ))}
                <div ref={logsEndRef} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
