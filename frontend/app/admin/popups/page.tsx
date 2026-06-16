'use client'
import { useState } from 'react'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Modal from '@/components/shared/Modal'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'
import {
  PlusIcon, PencilIcon, TrashIcon, EyeIcon, EyeSlashIcon,
  ClockIcon, PhotoIcon, Squares2X2Icon,
  ArrowUpIcon, ArrowDownIcon,
} from '@heroicons/react/24/outline'

// ─── Types ────────────────────────────────────────────────────────────────────
interface PopupButton {
  text_ar: string
  text_en: string
  url: string
  style: 'primary' | 'secondary' | 'outline'
}

interface Popup {
  id: number
  name: string
  is_active: boolean
  priority: number
  starts_at: string | null
  ends_at: string | null
  created_at: string
  title_ar: string; title_en: string
  subtitle_ar: string; subtitle_en: string
  image: string
  background_type: 'color' | 'gradient' | 'image'
  bg_color: string; bg_gradient: string; bg_image: string; text_color: string
  show_timer: boolean; timer_ends_at: string | null
  timer_label_ar: string; timer_label_en: string
  buttons: PopupButton[]
  trigger_type: 'immediate' | 'delay'
  trigger_delay: number
  show_on_pages: string[]
  show_once_per_session: boolean
  coupon_code: string
}

// Shared type alias for the form state and tab props
type PopupFormData = Omit<Popup, 'id' | 'created_at'>
type SetForm = React.Dispatch<React.SetStateAction<PopupFormData>>
type FieldSetter = (key: keyof PopupFormData, val: PopupFormData[keyof PopupFormData]) => void

const EMPTY_BUTTON: PopupButton = { text_ar: '', text_en: '', url: '', style: 'primary' }

const EMPTY_FORM: Omit<Popup, 'id' | 'created_at'> = {
  name: '',
  is_active: true,
  priority: 0,
  starts_at: null,
  ends_at: null,
  title_ar: '', title_en: '',
  subtitle_ar: '', subtitle_en: '',
  image: '',
  background_type: 'color',
  bg_color: '#0A2240',
  bg_gradient: 'linear-gradient(135deg, #0A2240 0%, #1a5276 100%)',
  bg_image: '',
  text_color: '#ffffff',
  show_timer: false,
  timer_ends_at: null,
  timer_label_ar: 'ينتهي العرض في',
  timer_label_en: 'Offer ends in',
  buttons: [{ text_ar: 'اشترِ الآن', text_en: 'Buy Now', url: '', style: 'primary' }],
  trigger_type: 'delay',
  trigger_delay: 3,
  show_on_pages: [],
  show_once_per_session: true,
  coupon_code: '',
}

const PAGE_OPTIONS = [
  { path: '/', label_ar: 'الصفحة الرئيسية', label_en: 'Home' },
  { path: '/products/', label_ar: 'المنتجات', label_en: 'Products' },
  { path: '/categories/', label_ar: 'الفئات', label_en: 'Categories' },
  { path: '/spare-parts/', label_ar: 'قطع الغيار', label_en: 'Spare Parts' },
  { path: '/services/', label_ar: 'الخدمات', label_en: 'Services' },
  { path: '/about/', label_ar: 'من نحن', label_en: 'About' },
  { path: '/contact/', label_ar: 'تواصل معنا', label_en: 'Contact' },
  { path: '/cart/', label_ar: 'سلة التسوق', label_en: 'Cart' },
]

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminPopupsPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Popup | null>(null)
  const [form, setForm] = useState<Omit<Popup, 'id' | 'created_at'>>({ ...EMPTY_FORM })
  const [activeTab, setActiveTab] = useState<'content' | 'background' | 'timer' | 'buttons' | 'trigger' | 'schedule'>('content')
  const [previewLang, setPreviewLang] = useState<'ar' | 'en'>('ar')
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-popups'],
    queryFn: () => api.get('/admin/popups/', { headers }).then(r => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const save = useMutation({
    mutationFn: () => editing
      ? api.patch(`/admin/popups/${editing.id}/`, form, { headers })
      : api.post('/admin/popups/', form, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ بنجاح ✓', 'Saved successfully ✓'))
      qc.invalidateQueries({ queryKey: ['admin-popups'] })
      qc.invalidateQueries({ queryKey: ['popups'] })
      setOpen(false); setEditing(null)
    },
    onError: () => toast.error(t('حدث خطأ أثناء الحفظ', 'Failed to save')),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/popups/${id}/`, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحذف', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['admin-popups'] })
      qc.invalidateQueries({ queryKey: ['popups'] })
      setDeleteConfirm(null)
    },
  })

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      api.patch(`/admin/popups/${id}/`, { is_active }, { headers }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-popups'] }),
  })

  const openNew = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, buttons: [{ ...EMPTY_BUTTON, text_ar: 'اشترِ الآن', text_en: 'Buy Now' }] })
    setActiveTab('content')
    setOpen(true)
  }

  const openEdit = (p: Popup) => {
    setEditing(p)
    setForm({
      name: p.name, is_active: p.is_active, priority: p.priority,
      starts_at: p.starts_at, ends_at: p.ends_at,
      title_ar: p.title_ar, title_en: p.title_en,
      subtitle_ar: p.subtitle_ar, subtitle_en: p.subtitle_en,
      image: p.image,
      background_type: p.background_type,
      bg_color: p.bg_color, bg_gradient: p.bg_gradient,
      bg_image: p.bg_image, text_color: p.text_color,
      show_timer: p.show_timer, timer_ends_at: p.timer_ends_at,
      timer_label_ar: p.timer_label_ar, timer_label_en: p.timer_label_en,
      buttons: p.buttons?.length ? p.buttons : [{ ...EMPTY_BUTTON }],
      trigger_type: p.trigger_type, trigger_delay: p.trigger_delay,
      show_on_pages: p.show_on_pages || [],
      show_once_per_session: p.show_once_per_session,
      coupon_code: p.coupon_code || '',
    })
    setActiveTab('content')
    setOpen(true)
  }

  const popups: Popup[] = data || []

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-on-surface">{t('النوافذ المنبثقة', 'Smart Popups')}</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">{t('نافذة إعلانية ذكية تظهر للزوار', 'Smart promo modals shown to visitors')}</p>
        </div>
        <button onClick={openNew}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm">
          <PlusIcon className="w-4 h-4" />
          {t('نافذة جديدة', 'New Popup')}
        </button>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
      ) : popups.length === 0 ? (
        <div className="text-center py-24 bg-white border-2 border-dashed border-outline-variant rounded-xl">
          <Squares2X2Icon className="w-14 h-14 mx-auto mb-3 text-outline-variant" />
          <p className="text-on-surface-variant font-medium">{t('لا توجد نوافذ منبثقة بعد', 'No popups yet')}</p>
          <button onClick={openNew} className="mt-4 text-sm text-primary hover:underline font-semibold">
            + {t('أضف أول نافذة', 'Add your first popup')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {popups.map((p: Popup) => (
            <PopupCard
              key={p.id}
              popup={p}
              onEdit={() => openEdit(p)}
              onToggle={() => toggleActive.mutate({ id: p.id, is_active: !p.is_active })}
              onDeleteRequest={() => setDeleteConfirm(p.id)}
            />
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      {deleteConfirm !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full text-center">
            <TrashIcon className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-on-surface mb-1">{t('تأكيد الحذف', 'Confirm Delete')}</h3>
            <p className="text-sm text-on-surface-variant mb-5">{t('لا يمكن التراجع عن هذا الإجراء', 'This action cannot be undone')}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 border border-outline-variant rounded-lg py-2.5 text-sm font-medium text-on-surface hover:bg-surface-low transition-colors">
                {t('إلغاء', 'Cancel')}
              </button>
              <button onClick={() => del.mutate(deleteConfirm!)}
                disabled={del.isPending}
                className="flex-1 bg-red-500 text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-red-600 transition-colors disabled:opacity-60">
                {del.isPending ? '...' : t('حذف', 'Delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit/Create Modal */}
      <Modal isOpen={open} onClose={() => setOpen(false)} size="2xl"
        title={editing ? t('تعديل النافذة المنبثقة', 'Edit Popup') : t('نافذة منبثقة جديدة', 'New Popup')}>
        <PopupForm
          form={form}
          setForm={setForm}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          previewLang={previewLang}
          setPreviewLang={setPreviewLang}
          onSave={() => save.mutate()}
          saving={save.isPending}
          isEditing={!!editing}
        />
      </Modal>
    </div>
  )
}

// ─── Popup Card ───────────────────────────────────────────────────────────────
function PopupCard({ popup, onEdit, onToggle, onDeleteRequest }: {
  popup: Popup
  onEdit: () => void
  onToggle: () => void
  onDeleteRequest: () => void
}) {
  const { t } = useLanguage()

  const bgStyle = popup.background_type === 'color'
    ? { background: popup.bg_color }
    : popup.background_type === 'gradient'
      ? { background: popup.bg_gradient }
      : { backgroundImage: popup.bg_image ? `url(${popup.bg_image})` : undefined, backgroundColor: '#0A2240' }

  return (
    <div className="bg-white border border-outline-variant rounded-xl overflow-hidden shadow-card hover:shadow-md transition-shadow">
      {/* Preview strip */}
      <div className="relative h-24 flex items-center justify-center px-4 overflow-hidden" style={bgStyle}>
        {popup.background_type === 'image' && popup.bg_image && (
          <Image src={popup.bg_image} alt="" fill className="object-cover" unoptimized />
        )}
        <div className="absolute inset-0 bg-black/20" />
        <div className="relative text-center z-10 w-full">
          {popup.title_ar && (
            <p className="text-white font-bold text-sm truncate drop-shadow" style={{ color: popup.text_color }}>
              {popup.title_ar}
            </p>
          )}
          {popup.subtitle_ar && (
            <p className="text-white/80 text-xs truncate mt-0.5" style={{ color: popup.text_color + 'cc' }}>
              {popup.subtitle_ar}
            </p>
          )}
          {popup.show_timer && (
            <div className="flex justify-center gap-2 mt-1">
              {['00', '00', '00'].map((v, i) => (
                <span key={i} className="text-[10px] font-mono bg-white/20 text-white px-1.5 py-0.5 rounded">
                  {v}
                </span>
              ))}
            </div>
          )}
        </div>
        {/* Status badge */}
        <div className="absolute top-2 start-2 flex gap-1">
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${popup.is_active ? 'bg-green-500 text-white' : 'bg-gray-400 text-white'}`}>
            {popup.is_active ? t('مفعّل', 'Active') : t('معطّل', 'Inactive')}
          </span>
        </div>
        {/* Priority */}
        <div className="absolute top-2 end-2">
          <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-black/40 text-white">
            P{popup.priority}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-on-surface truncate">{popup.name}</p>
            <div className="flex flex-wrap gap-1.5 mt-1">
              <span className="text-[10px] bg-surface-low border border-outline-variant text-on-surface-variant px-1.5 py-0.5 rounded-full">
                {popup.background_type === 'color' ? '🎨 ' + t('لون', 'Color') :
                  popup.background_type === 'gradient' ? '🌈 ' + t('تدرج', 'Gradient') : '🖼️ ' + t('صورة', 'Image')}
              </span>
              {popup.show_timer && (
                <span className="text-[10px] bg-amber-50 border border-amber-200 text-amber-700 px-1.5 py-0.5 rounded-full">
                  ⏱ {t('عداد', 'Timer')}
                </span>
              )}
              {popup.buttons?.length > 0 && (
                <span className="text-[10px] bg-blue-50 border border-blue-200 text-blue-700 px-1.5 py-0.5 rounded-full">
                  {popup.buttons.length} {t('أزرار', 'Btns')}
                </span>
              )}
              {popup.trigger_type === 'delay' && (
                <span className="text-[10px] bg-purple-50 border border-purple-200 text-purple-700 px-1.5 py-0.5 rounded-full">
                  ⚡ {popup.trigger_delay}s
                </span>
              )}
              {popup.show_on_pages?.length > 0 && (
                <span className="text-[10px] bg-green-50 border border-green-200 text-green-700 px-1.5 py-0.5 rounded-full">
                  📍 {popup.show_on_pages.length} {t('صفحة', 'pages')}
                </span>
              )}
              {popup.coupon_code && (
                <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded-full font-mono tracking-wide">
                  🏷️ {popup.coupon_code}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={onEdit}
            className="flex-1 bg-primary text-white py-2 rounded-lg text-xs font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-1">
            <PencilIcon className="w-3.5 h-3.5" />
            {t('تعديل', 'Edit')}
          </button>
          <button onClick={onToggle}
            className="px-3 py-2 rounded-lg border border-outline-variant text-xs font-medium text-on-surface-variant hover:bg-surface-low transition-colors">
            {popup.is_active ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
          </button>
          <button onClick={onDeleteRequest}
            className="px-3 py-2 rounded-lg border border-red-200 text-red-500 text-xs hover:bg-red-50 transition-colors">
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Popup Form ───────────────────────────────────────────────────────────────
function PopupForm({ form, setForm, activeTab, setActiveTab, previewLang, setPreviewLang, onSave, saving, isEditing }: {
  form: PopupFormData
  setForm: SetForm
  activeTab: string
  setActiveTab: (t: 'content' | 'background' | 'timer' | 'buttons' | 'trigger' | 'schedule') => void
  previewLang: 'ar' | 'en'
  setPreviewLang: (l: 'ar' | 'en') => void
  onSave: () => void
  saving: boolean
  isEditing: boolean
}) {
  const { t } = useLanguage()

  const set: FieldSetter = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const tabs = [
    { key: 'content', icon: '📝', label: t('المحتوى', 'Content') },
    { key: 'background', icon: '🎨', label: t('الخلفية', 'Background') },
    { key: 'timer', icon: '⏱', label: t('العداد', 'Timer') },
    { key: 'buttons', icon: '🔘', label: t('الأزرار', 'Buttons') },
    { key: 'trigger', icon: '⚡', label: t('الإطلاق', 'Trigger') },
    { key: 'schedule', icon: '📅', label: t('الجدولة', 'Schedule') },
  ]

  return (
    <div className="space-y-5">
      {/* Internal name */}
      <div>
        <label className="text-xs font-semibold text-on-surface-variant block mb-1">
          {t('الاسم الداخلي', 'Internal Name')} <span className="text-red-500">*</span>
        </label>
        <input
          className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none text-on-surface bg-white"
          value={form.name}
          onChange={e => set('name', e.target.value)}
          placeholder={t('مثال: عرض رمضان 2025', 'e.g. Ramadan Offer 2025')}
          dir="auto"
        />
      </div>

      {/* Live Preview */}
      <PopupPreview form={form} lang={previewLang} onLangChange={setPreviewLang} />

      {/* Tabs */}
      <div className="border-b border-outline-variant">
        <div className="flex overflow-x-auto gap-1 pb-0 -mb-px">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as 'content' | 'background' | 'timer' | 'buttons' | 'trigger' | 'schedule')}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'content' && <ContentTab form={form} set={set} />}
        {activeTab === 'background' && <BackgroundTab form={form} set={set} />}
        {activeTab === 'timer' && <TimerTab form={form} set={set} />}
        {activeTab === 'buttons' && <ButtonsTab form={form} set={set} />}
        {activeTab === 'trigger' && <TriggerTab form={form} set={set} />}
        {activeTab === 'schedule' && <ScheduleTab form={form} set={set} />}
      </div>

      {/* Save */}
      <div className="flex gap-3 pt-2 border-t border-outline-variant">
        <button
          onClick={onSave}
          disabled={saving || !form.name.trim()}
          className="flex-1 bg-primary text-white py-3 rounded-lg font-semibold text-sm hover:bg-primary/90 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {saving && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
          {isEditing ? t('حفظ التعديلات', 'Save Changes') : t('إنشاء النافذة', 'Create Popup')}
        </button>
      </div>
    </div>
  )
}

// ─── Live Preview ─────────────────────────────────────────────────────────────
function PopupPreview({ form, lang, onLangChange }: {
  form: Omit<Popup, 'id' | 'created_at'>
  lang: 'ar' | 'en'
  onLangChange: (l: 'ar' | 'en') => void
}) {
  const title = lang === 'ar' ? form.title_ar : (form.title_en || form.title_ar)
  const subtitle = lang === 'ar' ? form.subtitle_ar : (form.subtitle_en || form.subtitle_ar)
  const timerLabel = lang === 'ar' ? form.timer_label_ar : form.timer_label_en

  const bgStyle: React.CSSProperties =
    form.background_type === 'color'
      ? { background: form.bg_color }
      : form.background_type === 'gradient'
        ? { background: form.bg_gradient }
        : { backgroundColor: form.bg_color }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-widest">معاينة مباشرة</p>
        <div className="flex gap-1">
          {(['ar', 'en'] as const).map(l => (
            <button key={l} onClick={() => onLangChange(l)}
              className={`text-xs px-2.5 py-1 rounded-full font-medium transition-colors ${lang === l ? 'bg-primary text-white' : 'bg-surface-low text-on-surface-variant border border-outline-variant'}`}>
              {l === 'ar' ? 'عربي' : 'EN'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative rounded-xl overflow-hidden shadow-lg max-w-sm mx-auto border border-outline-variant" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <div className="relative min-h-[260px] flex flex-col" style={bgStyle}>
          {/* BG Image */}
          {form.background_type === 'image' && form.bg_image && (
            <Image src={form.bg_image} alt="" fill className="object-cover" unoptimized />
          )}
          {form.background_type === 'image' && (
            <div className="absolute inset-0 bg-black/40" />
          )}

          {/* Overlay image */}
          {form.image && (
            <div className="relative w-full" style={{ aspectRatio: '16/7' }}>
              <Image src={form.image} alt="" fill className="object-cover" unoptimized />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/30" />
            </div>
          )}

          {/* Content */}
          <div className="relative z-10 p-5 flex-1 flex flex-col">
            {/* Timer */}
            {form.show_timer && (
              <div className="mb-4">
                <p className="text-xs mb-2 opacity-80" style={{ color: form.text_color }}>{timerLabel}</p>
                <div className="flex gap-2">
                  {[
                    { val: '02', label: lang === 'ar' ? 'يوم' : 'Days' },
                    { val: '14', label: lang === 'ar' ? 'ساعة' : 'Hrs' },
                    { val: '37', label: lang === 'ar' ? 'دقيقة' : 'Min' },
                    { val: '22', label: lang === 'ar' ? 'ثانية' : 'Sec' },
                  ].map(({ val, label }) => (
                    <div key={label} className="text-center">
                      <div className="text-xl font-bold font-mono bg-white/20 backdrop-blur-sm rounded-lg px-2.5 py-1.5 min-w-[44px]"
                        style={{ color: form.text_color }}>
                        {val}
                      </div>
                      <div className="text-[10px] mt-1 opacity-70" style={{ color: form.text_color }}>{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Text */}
            <div className="flex-1">
              {title && (
                <h3 className="font-bold text-xl leading-tight mb-2" style={{ color: form.text_color }}>{title}</h3>
              )}
              {subtitle && (
                <p className="text-sm opacity-80 leading-relaxed" style={{ color: form.text_color }}>{subtitle}</p>
              )}
            </div>

            {/* Coupon Code Preview */}
            {form.coupon_code && (
              <div className="my-3 rounded-xl border border-white/25 bg-white/10 p-3">
                <p className="text-[10px] mb-2 opacity-70" style={{ color: form.text_color }}>
                  🏷️ {lang === 'ar' ? 'كود الخصم' : 'Discount Code'}
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-white/20 rounded-lg px-2 py-1.5 font-mono font-bold text-center tracking-widest text-sm"
                    style={{ color: form.text_color }}>
                    {form.coupon_code}
                  </div>
                  <div className="px-3 py-1.5 bg-white text-gray-900 rounded-lg text-xs font-bold">
                    {lang === 'ar' ? 'نسخ' : 'Copy'}
                  </div>
                </div>
              </div>
            )}

            {/* Buttons */}
            {form.buttons?.length > 0 && (
              <div className="flex flex-col gap-2 mt-4">
                {form.buttons.slice(0, 3).map((btn, i) => {
                  const btnText = lang === 'ar' ? btn.text_ar : (btn.text_en || btn.text_ar)
                  if (!btnText) return null
                  return (
                    <div key={i} className={`py-2.5 px-4 rounded-lg text-sm font-semibold text-center transition-colors ${
                      btn.style === 'primary' ? 'bg-white text-gray-900' :
                      btn.style === 'secondary' ? 'bg-primary/80 text-white border border-white/30' :
                      'border-2 border-white/60 text-white'
                    }`}>
                      {btnText}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Close button mock */}
          <div className="absolute top-3 end-3 w-7 h-7 bg-black/30 rounded-full flex items-center justify-center">
            <span className="text-white text-xs">✕</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Coupon Picker (inline dropdown) ─────────────────────────────────────────
function CouponPicker({ onSelect }: { onSelect: (code: string) => void }) {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const headers = { Authorization: `Bearer ${accessToken}` }

  const { data } = useQuery({
    queryKey: ['coupons-picker', search],
    queryFn: () =>
      api.get('/admin/coupons/', { params: { search, page_size: 12 }, headers })
        .then(r => r.data?.results ?? r.data ?? []),
    enabled: open && !!accessToken,
  })

  const coupons: { id: number; code: string; name_ar: string; discount_type: string; discount_value: string }[] = data || []

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="mt-2 text-xs text-primary hover:underline font-medium flex items-center gap-1">
        🔍 {t('اختر من الكوبونات الموجودة', 'Pick from existing coupons')}
      </button>
    )
  }

  return (
    <div className="mt-2 border border-outline-variant rounded-xl overflow-hidden bg-white shadow-md">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-outline-variant">
        <input
          autoFocus
          className="flex-1 text-sm outline-none text-on-surface placeholder:text-on-surface-variant"
          placeholder={t('ابحث عن كوبون...', 'Search coupon...')}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button type="button" onClick={() => { setOpen(false); setSearch('') }}
          className="text-xs text-on-surface-variant hover:text-on-surface">✕</button>
      </div>
      {coupons.length === 0 ? (
        <p className="text-xs text-on-surface-variant text-center py-4">
          {t('لا توجد نتائج', 'No results')}
        </p>
      ) : (
        <div className="max-h-44 overflow-y-auto divide-y divide-outline-variant">
          {coupons.map(c => (
            <button key={c.id} type="button"
              onClick={() => { onSelect(c.code); setOpen(false); setSearch('') }}
              className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-surface-low transition-colors text-start">
              <span className="font-mono font-bold text-sm text-on-surface tracking-wider">{c.code}</span>
              <span className="text-xs text-on-surface-variant">{c.name_ar}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Tab: Content ─────────────────────────────────────────────────────────────
function ContentTab({ form, set }: { form: PopupFormData; set: FieldSetter }) {
  const { t } = useLanguage()
  const [imgUploading, setImgUploading] = useState(false)

  const uploadImage = async (file: File) => {
    setImgUploading(true)
    try {
      const base64 = await fileToBase64(file)
      set('image', base64)
    } catch { toast.error(t('فشل رفع الصورة', 'Image upload failed')) }
    finally { setImgUploading(false) }
  }

  return (
    <div className="space-y-5">
      {/* Arabic */}
      <div className="bg-surface-low border border-outline-variant rounded-xl p-4 space-y-3">
        <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">🇸🇦 عربي</p>
        <div>
          <label className="text-xs font-medium text-on-surface-variant block mb-1">العنوان الرئيسي</label>
          <input className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
            value={form.title_ar} onChange={e => set('title_ar', e.target.value)}
            placeholder="🔥 عرض محدود — خصم 30%" dir="rtl" />
        </div>
        <div>
          <label className="text-xs font-medium text-on-surface-variant block mb-1">النص التفصيلي</label>
          <textarea className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface resize-none"
            value={form.subtitle_ar} onChange={e => set('subtitle_ar', e.target.value)}
            placeholder="سارع بالطلب قبل نفاد الكمية!" dir="rtl" rows={3} />
        </div>
      </div>

      {/* English */}
      <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-4 space-y-3">
        <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">🇬🇧 English</p>
        <div>
          <label className="text-xs font-medium text-on-surface-variant block mb-1">Main Title</label>
          <input className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
            value={form.title_en} onChange={e => set('title_en', e.target.value)}
            placeholder="🔥 Limited Offer — 30% OFF" dir="ltr" />
        </div>
        <div>
          <label className="text-xs font-medium text-on-surface-variant block mb-1">Body Text</label>
          <textarea className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface resize-none"
            value={form.subtitle_en} onChange={e => set('subtitle_en', e.target.value)}
            placeholder="Order now before it's gone!" dir="ltr" rows={3} />
        </div>
      </div>

      {/* Overlay image */}
      <div>
        <label className="text-xs font-semibold text-on-surface-variant block mb-2">
          🖼️ {t('صورة اختيارية (تظهر فوق المحتوى)', 'Optional Image (shown above content)')}
        </label>
        {form.image ? (
          <div className="flex items-start gap-4">
            <div className="relative rounded-lg overflow-hidden border border-outline-variant bg-surface-low flex-shrink-0 w-32" style={{ aspectRatio: '16/7' }}>
              <Image src={form.image} alt="preview" fill className="object-cover" unoptimized />
            </div>
            <div className="pt-2 space-y-2">
              <p className="text-xs text-green-600 font-semibold">✓ {t('تم تحديد الصورة', 'Image selected')}</p>
              <button type="button" onClick={() => set('image', '')}
                className="text-xs text-red-500 underline">{t('حذف', 'Remove')}</button>
            </div>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-outline-variant rounded-xl hover:border-primary cursor-pointer transition-colors py-8">
            <input type="file" accept="image/*" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) uploadImage(f) }} />
            {imgUploading
              ? <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              : <>
                  <PhotoIcon className="w-8 h-8 text-outline-variant" />
                  <p className="text-xs text-on-surface-variant">{t('اضغط لرفع صورة', 'Click to upload image')}</p>
                  <p className="text-[10px] text-on-surface-variant/50">{t('النسبة المثالية 16:7', 'Best ratio: 16:7')}</p>
                </>
            }
          </label>
        )}
      </div>

      {/* Coupon Code Link */}
      <div className="border-t border-outline-variant pt-4">
        <label className="text-xs font-semibold text-on-surface-variant block mb-2">
          🏷️ {t('كوبون خصم مرتبط (اختياري)', 'Linked Discount Coupon (optional)')}
        </label>
        <div className="flex items-center gap-2">
          <input
            className="flex-1 border border-outline-variant rounded-lg px-3 py-2.5 text-sm font-mono uppercase focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface tracking-widest"
            value={form.coupon_code || ''}
            onChange={e => set('coupon_code', e.target.value.toUpperCase())}
            placeholder="SAVE20"
            dir="ltr"
            maxLength={50}
          />
          {form.coupon_code && (
            <button type="button" onClick={() => set('coupon_code', '')}
              className="text-xs text-red-500 border border-red-200 px-3 py-2.5 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap">
              {t('مسح', 'Clear')}
            </button>
          )}
        </div>
        <p className="text-[11px] text-on-surface-variant mt-1.5 leading-relaxed">
          {t(
            'سيظهر للزائر داخل النافذة مع زر نسخ الكود تلقائياً — اتركه فارغاً إذا لم يكن هناك كوبون',
            'Will appear inside the popup with a copy button — leave empty if no coupon',
          )}
        </p>
        <CouponPicker onSelect={code => set('coupon_code', code)} />
      </div>
    </div>
  )
}

// ─── Tab: Background ──────────────────────────────────────────────────────────
function BackgroundTab({ form, set }: { form: PopupFormData; set: FieldSetter }) {
  const { t } = useLanguage()
  const [bgImgUploading, setBgImgUploading] = useState(false)

  const uploadBg = async (file: File) => {
    setBgImgUploading(true)
    try { set('bg_image', await fileToBase64(file, 1200)) }
    catch { toast.error(t('فشل رفع الصورة', 'Upload failed')) }
    finally { setBgImgUploading(false) }
  }

  const PRESETS_COLOR = ['#0A2240', '#1a1a2e', '#16213e', '#c0392b', '#1e8449', '#7d3c98', '#d68910', '#1a5276']
  const PRESETS_GRADIENT = [
    'linear-gradient(135deg, #0A2240 0%, #1a5276 100%)',
    'linear-gradient(135deg, #1a1a2e 0%, #e94560 100%)',
    'linear-gradient(135deg, #c0392b 0%, #e74c3c 100%)',
    'linear-gradient(135deg, #1e8449 0%, #27ae60 100%)',
    'linear-gradient(135deg, #7d3c98 0%, #a569bd 100%)',
    'linear-gradient(135deg, #d68910 0%, #f39c12 100%)',
    'linear-gradient(to bottom, #000000 0%, #434343 100%)',
    'linear-gradient(135deg, #1a5276 0%, #2e86c1 50%, #85c1e9 100%)',
  ]

  return (
    <div className="space-y-5">
      {/* Type selector */}
      <div>
        <label className="text-xs font-semibold text-on-surface-variant block mb-2">{t('نوع الخلفية', 'Background Type')}</label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { key: 'color', icon: '🎨', label: t('لون صلب', 'Solid Color') },
            { key: 'gradient', icon: '🌈', label: t('تدرج', 'Gradient') },
            { key: 'image', icon: '🖼️', label: t('صورة', 'Image') },
          ].map(({ key, icon, label }) => (
            <button key={key} onClick={() => set('background_type', key)}
              className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 text-xs font-semibold transition-all ${
                form.background_type === key
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-outline-variant text-on-surface-variant hover:border-primary/40'
              }`}>
              <span className="text-2xl">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Solid color */}
      {form.background_type === 'color' && (
        <div className="space-y-3">
          <label className="text-xs font-semibold text-on-surface-variant block">{t('اختر اللون', 'Choose Color')}</label>
          <div className="flex items-center gap-3">
            <input type="color" value={form.bg_color}
              onChange={e => set('bg_color', e.target.value)}
              className="w-12 h-12 rounded-lg border border-outline-variant cursor-pointer p-1 bg-white" />
            <input type="text" value={form.bg_color}
              onChange={e => set('bg_color', e.target.value)}
              className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm font-mono focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
              placeholder="#0A2240" maxLength={20} />
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS_COLOR.map(c => (
              <button key={c} onClick={() => set('bg_color', c)}
                className="w-9 h-9 rounded-lg border-2 transition-transform hover:scale-110 active:scale-95"
                style={{ backgroundColor: c, borderColor: form.bg_color === c ? '#fff' : 'transparent',
                  outline: form.bg_color === c ? `2px solid ${c}` : 'none' }} />
            ))}
          </div>
        </div>
      )}

      {/* Gradient */}
      {form.background_type === 'gradient' && (
        <div className="space-y-3">
          <label className="text-xs font-semibold text-on-surface-variant block">{t('تدرجات جاهزة', 'Preset Gradients')}</label>
          <div className="grid grid-cols-4 gap-2">
            {PRESETS_GRADIENT.map(g => (
              <button key={g} onClick={() => set('bg_gradient', g)}
                className="h-14 rounded-xl border-2 transition-transform hover:scale-105"
                style={{ background: g, borderColor: form.bg_gradient === g ? '#fff' : 'transparent',
                  outline: form.bg_gradient === g ? '2px solid #2563eb' : 'none' }} />
            ))}
          </div>
          <div>
            <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('أو أدخل CSS مخصص', 'Or enter custom CSS')}</label>
            <input
              className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-xs font-mono focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
              value={form.bg_gradient} onChange={e => set('bg_gradient', e.target.value)}
              placeholder="linear-gradient(135deg, #0A2240 0%, #1a5276 100%)" dir="ltr" />
          </div>
        </div>
      )}

      {/* Image background */}
      {form.background_type === 'image' && (
        <div className="space-y-3">
          <label className="text-xs font-semibold text-on-surface-variant block">{t('صورة الخلفية', 'Background Image')}</label>
          {form.bg_image ? (
            <div className="flex items-start gap-4">
              <div className="relative rounded-xl overflow-hidden border border-outline-variant flex-shrink-0"
                style={{ width: 120, height: 80 }}>
                <Image src={form.bg_image} alt="bg" fill className="object-cover" unoptimized />
              </div>
              <div className="pt-1 space-y-2">
                <p className="text-xs text-green-600 font-semibold">✓ {t('تم تحديد الخلفية', 'Background set')}</p>
                <button onClick={() => set('bg_image', '')} className="text-xs text-red-500 underline">{t('حذف', 'Remove')}</button>
              </div>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-outline-variant rounded-xl hover:border-primary cursor-pointer transition-colors py-8">
              <input type="file" accept="image/*" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) uploadBg(f) }} />
              {bgImgUploading
                ? <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                : <>
                    <PhotoIcon className="w-8 h-8 text-outline-variant" />
                    <p className="text-xs text-on-surface-variant">{t('اضغط لرفع صورة الخلفية', 'Click to upload background')}</p>
                  </>
              }
            </label>
          )}
        </div>
      )}

      {/* Text color */}
      <div className="border-t border-outline-variant pt-4">
        <label className="text-xs font-semibold text-on-surface-variant block mb-2">{t('لون النصوص', 'Text Color')}</label>
        <div className="flex items-center gap-3">
          <input type="color" value={form.text_color}
            onChange={e => set('text_color', e.target.value)}
            className="w-12 h-12 rounded-lg border border-outline-variant cursor-pointer p-1 bg-white" />
          <input type="text" value={form.text_color}
            onChange={e => set('text_color', e.target.value)}
            className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm font-mono focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
            maxLength={20} />
          <div className="flex gap-2">
            {['#ffffff', '#f0f0f0', '#000000', '#1a1a1a'].map(c => (
              <button key={c} onClick={() => set('text_color', c)}
                className="w-9 h-9 rounded-full border-2 border-outline-variant hover:scale-110 transition-transform"
                style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Tab: Timer ───────────────────────────────────────────────────────────────
function TimerTab({ form, set }: { form: PopupFormData; set: FieldSetter }) {
  const { t } = useLanguage()
  const toLocalInput = (iso: string | null) => {
    if (!iso) return ''
    const d = new Date(iso)
    return d.toISOString().slice(0, 16)
  }
  const fromLocalInput = (val: string) => val ? new Date(val).toISOString() : null

  return (
    <div className="space-y-5">
      {/* Toggle */}
      <button type="button" onClick={() => set('show_timer', !form.show_timer)}
        className={`w-full flex items-center justify-between px-4 py-4 rounded-xl border-2 transition-colors ${
          form.show_timer ? 'border-amber-400 bg-amber-50' : 'border-outline-variant bg-white'
        }`}>
        <div className="flex items-center gap-3">
          <ClockIcon className={`w-6 h-6 ${form.show_timer ? 'text-amber-600' : 'text-outline'}`} />
          <div className="text-start">
            <p className={`text-sm font-semibold ${form.show_timer ? 'text-amber-700' : 'text-on-surface-variant'}`}>
              {t('العداد التنازلي', 'Countdown Timer')}
            </p>
            <p className="text-xs text-on-surface-variant">
              {t('يظهر وقت متبقٍّ للعرض', 'Shows remaining time for the offer')}
            </p>
          </div>
        </div>
        <div className={`relative w-12 h-6 rounded-full transition-colors ${form.show_timer ? 'bg-amber-500' : 'bg-gray-300'}`}>
          <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all"
            style={{ insetInlineStart: form.show_timer ? '26px' : '2px' }} />
        </div>
      </button>

      {form.show_timer && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div>
            <label className="text-xs font-semibold text-on-surface-variant block mb-1.5">
              ⏰ {t('تاريخ ووقت نهاية العداد', 'Timer End Date & Time')} <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              className="w-full border border-outline-variant rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none bg-white text-on-surface"
              value={toLocalInput(form.timer_ends_at)}
              onChange={e => set('timer_ends_at', fromLocalInput(e.target.value))}
            />
            <p className="text-xs text-on-surface-variant mt-1">
              {t('بعد هذا الوقت سيظهر العداد صفرًا أو يختفي', 'After this time the timer shows zero or hides')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="bg-surface-low border border-outline-variant rounded-xl p-3 space-y-2">
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">🇸🇦 نص العداد</p>
              <input className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
                value={form.timer_label_ar} onChange={e => set('timer_label_ar', e.target.value)}
                placeholder="ينتهي العرض في" dir="rtl" />
            </div>
            <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-3 space-y-2">
              <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">🇬🇧 Timer Label</p>
              <input className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
                value={form.timer_label_en} onChange={e => set('timer_label_en', e.target.value)}
                placeholder="Offer ends in" dir="ltr" />
            </div>
          </div>

          {/* Preview calculation */}
          {form.timer_ends_at && (() => {
            const diff = new Date(form.timer_ends_at).getTime() - Date.now()
            if (diff <= 0) return (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600 font-medium">
                ⚠️ {t('التاريخ في الماضي — سيظهر العداد صفرًا', 'Date is in the past — timer will show zero')}
              </div>
            )
            const days = Math.floor(diff / 86400000)
            const hrs = Math.floor((diff % 86400000) / 3600000)
            const mins = Math.floor((diff % 3600000) / 60000)
            return (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-xs text-amber-700 font-medium mb-2">{t('متبقي الآن:', 'Remaining now:')}</p>
                <div className="flex gap-3">
                  {[
                    { v: days, l: t('يوم', 'Days') },
                    { v: hrs, l: t('ساعة', 'Hrs') },
                    { v: mins, l: t('دقيقة', 'Min') },
                  ].map(({ v, l }) => (
                    <div key={l} className="text-center">
                      <div className="text-2xl font-bold font-mono text-amber-800">{String(v).padStart(2, '0')}</div>
                      <div className="text-xs text-amber-600">{l}</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}

// ─── Tab: Buttons ─────────────────────────────────────────────────────────────
function ButtonsTab({ form, set }: { form: PopupFormData; set: FieldSetter }) {
  const { t } = useLanguage()
  const buttons: PopupButton[] = form.buttons || []

  const addBtn = () => set('buttons', [...buttons, { ...EMPTY_BUTTON }])
  const removeBtn = (i: number) => set('buttons', buttons.filter((_, idx) => idx !== i))
  const updateBtn = (i: number, key: keyof PopupButton, val: string) => {
    const updated = buttons.map((b, idx) => idx === i ? { ...b, [key]: val } : b)
    set('buttons', updated)
  }
  const moveBtn = (i: number, dir: 'up' | 'down') => {
    const arr = [...buttons]
    const j = dir === 'up' ? i - 1 : i + 1
    if (j < 0 || j >= arr.length) return
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    set('buttons', arr)
  }

  const STYLES = [
    { key: 'primary', label: t('رئيسي', 'Primary'), preview: 'bg-white text-gray-900' },
    { key: 'secondary', label: t('ثانوي', 'Secondary'), preview: 'bg-blue-800 text-white' },
    { key: 'outline', label: t('حدود', 'Outline'), preview: 'border-2 border-white text-white bg-transparent' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-on-surface">{t('الأزرار', 'Buttons')} ({buttons.length})</p>
        {buttons.length < 4 && (
          <button onClick={addBtn}
            className="flex items-center gap-1.5 text-xs bg-primary text-white px-3 py-2 rounded-lg font-semibold hover:bg-primary/90 transition-colors">
            <PlusIcon className="w-4 h-4" />
            {t('زر جديد', 'Add Button')}
          </button>
        )}
      </div>

      {buttons.length === 0 && (
        <div className="text-center py-10 border-2 border-dashed border-outline-variant rounded-xl">
          <p className="text-sm text-on-surface-variant">{t('لا توجد أزرار بعد', 'No buttons yet')}</p>
          <button onClick={addBtn} className="mt-2 text-sm text-primary hover:underline font-semibold">
            + {t('أضف أول زر', 'Add first button')}
          </button>
        </div>
      )}

      <div className="space-y-4">
        {buttons.map((btn, i) => (
          <div key={i} className="border border-outline-variant rounded-xl p-4 space-y-3 bg-white">
            {/* Header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">
                {t('زر', 'Button')} #{i + 1}
              </span>
              <div className="flex gap-1.5">
                <button onClick={() => moveBtn(i, 'up')} disabled={i === 0}
                  className="w-7 h-7 flex items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-low disabled:opacity-30 transition-colors">
                  <ArrowUpIcon className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => moveBtn(i, 'down')} disabled={i === buttons.length - 1}
                  className="w-7 h-7 flex items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-low disabled:opacity-30 transition-colors">
                  <ArrowDownIcon className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => removeBtn(i)}
                  className="w-7 h-7 flex items-center justify-center rounded border border-red-200 text-red-500 hover:bg-red-50 transition-colors">
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Style selector */}
            <div>
              <label className="text-xs font-medium text-on-surface-variant block mb-2">{t('نمط الزر', 'Button Style')}</label>
              <div className="flex gap-2">
                {STYLES.map(s => (
                  <button key={s.key} onClick={() => updateBtn(i, 'style', s.key as PopupButton['style'])}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border-2 transition-all ${
                      btn.style === s.key ? 'border-primary bg-primary/5 text-primary' : 'border-outline-variant text-on-surface-variant hover:border-primary/30'
                    }`}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Texts */}
            <div className="grid grid-cols-1 gap-2">
              <input className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
                value={btn.text_ar} onChange={e => updateBtn(i, 'text_ar', e.target.value)}
                placeholder="مثال: اشترِ الآن" dir="rtl" />
              <input className="border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
                value={btn.text_en} onChange={e => updateBtn(i, 'text_en', e.target.value)}
                placeholder="e.g. Buy Now" dir="ltr" />
            </div>

            {/* URL */}
            <div>
              <label className="text-xs font-medium text-on-surface-variant block mb-1">🔗 {t('الرابط', 'URL / Link')}</label>
              <input className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface font-mono"
                value={btn.url} onChange={e => updateBtn(i, 'url', e.target.value)}
                placeholder="/products/machine-slug" dir="ltr" />
              <p className="text-[10px] text-on-surface-variant mt-1">
                {t('مثال: /products/singer-machine أو https://...', 'e.g. /products/singer-machine or https://...')}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Tab: Trigger ─────────────────────────────────────────────────────────────
function TriggerTab({ form, set }: { form: PopupFormData; set: FieldSetter }) {
  const { t } = useLanguage()
  const pages: string[] = form.show_on_pages || []

  const togglePage = (path: string) => {
    if (pages.includes(path)) {
      set('show_on_pages', pages.filter(p => p !== path))
    } else {
      set('show_on_pages', [...pages, path])
    }
  }

  return (
    <div className="space-y-5">
      {/* Trigger type */}
      <div>
        <label className="text-xs font-semibold text-on-surface-variant block mb-2">
          ⚡ {t('وقت الإطلاق', 'Trigger Timing')}
        </label>
        <div className="grid grid-cols-2 gap-3">
          {[
            { key: 'immediate', icon: '⚡', title: t('فوري', 'Immediate'), desc: t('يظهر عند تحميل الصفحة', 'Shows on page load') },
            { key: 'delay', icon: '⏳', title: t('بعد تأخير', 'After Delay'), desc: t('ينتظر عدد من الثواني', 'Waits X seconds') },
          ].map(({ key, icon, title, desc }) => (
            <button key={key} onClick={() => set('trigger_type', key)}
              className={`flex flex-col items-start gap-1 p-4 rounded-xl border-2 text-start transition-all ${
                form.trigger_type === key
                  ? 'border-primary bg-primary/5'
                  : 'border-outline-variant hover:border-primary/30'
              }`}>
              <span className="text-2xl">{icon}</span>
              <span className={`text-sm font-semibold ${form.trigger_type === key ? 'text-primary' : 'text-on-surface'}`}>{title}</span>
              <span className="text-xs text-on-surface-variant">{desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Delay seconds */}
      {form.trigger_type === 'delay' && (
        <div>
          <label className="text-xs font-semibold text-on-surface-variant block mb-2">
            🕐 {t('مدة التأخير (ثواني)', 'Delay (seconds)')}
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range" min={1} max={30} step={1}
              value={form.trigger_delay}
              onChange={e => set('trigger_delay', parseInt(e.target.value))}
              className="flex-1 accent-primary"
            />
            <div className="w-16 text-center bg-primary text-white rounded-xl py-2 font-bold text-lg">
              {form.trigger_delay}s
            </div>
          </div>
          <div className="flex justify-between text-[10px] text-on-surface-variant mt-1">
            <span>1s</span><span>15s</span><span>30s</span>
          </div>
        </div>
      )}

      {/* Session behavior */}
      <div>
        <button type="button" onClick={() => set('show_once_per_session', !form.show_once_per_session)}
          className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl border-2 transition-colors ${
            form.show_once_per_session ? 'border-green-400 bg-green-50' : 'border-outline-variant bg-white'
          }`}>
          <div className="flex items-center gap-3 text-start">
            <span className="text-xl">🔁</span>
            <div>
              <p className={`text-sm font-semibold ${form.show_once_per_session ? 'text-green-700' : 'text-on-surface'}`}>
                {t('مرة واحدة لكل جلسة', 'Once per session')}
              </p>
              <p className="text-xs text-on-surface-variant">
                {form.show_once_per_session
                  ? t('تظهر مرة واحدة فقط لكل زيارة', 'Shows once per browser session')
                  : t('تظهر في كل صفحة مؤهلة', 'Shows on every eligible page visit')}
              </p>
            </div>
          </div>
          <div className={`relative w-12 h-6 rounded-full transition-colors ${form.show_once_per_session ? 'bg-green-500' : 'bg-gray-300'}`}>
            <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all"
              style={{ insetInlineStart: form.show_once_per_session ? '26px' : '2px' }} />
          </div>
        </button>
      </div>

      {/* Page targeting */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-on-surface-variant">
            📍 {t('استهداف الصفحات', 'Page Targeting')}
          </label>
          {pages.length > 0 && (
            <button onClick={() => set('show_on_pages', [])}
              className="text-xs text-primary hover:underline">{t('إزالة الكل (= كل الصفحات)', 'Clear all (= all pages)')}</button>
          )}
        </div>
        <p className="text-xs text-on-surface-variant mb-3">
          {pages.length === 0
            ? t('✅ تظهر في جميع الصفحات', '✅ Shown on all pages')
            : t(`تظهر في ${pages.length} صفحة محددة فقط`, `Shown on ${pages.length} selected pages only`)}
        </p>
        <div className="grid grid-cols-1 gap-2">
          {PAGE_OPTIONS.map(p => {
            const active = pages.includes(p.path)
            return (
              <button key={p.path} onClick={() => togglePage(p.path)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border-2 text-start transition-all ${
                  active ? 'border-primary bg-primary/5' : 'border-outline-variant hover:border-primary/30'
                }`}>
                <div>
                  <span className={`text-sm font-medium ${active ? 'text-primary' : 'text-on-surface'}`}>{p.label_ar}</span>
                  <span className="text-xs text-on-surface-variant ms-2">{p.label_en}</span>
                </div>
                <div className="flex items-center gap-2">
                  <code className="text-[10px] text-on-surface-variant/60 font-mono">{p.path}</code>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    active ? 'bg-primary border-primary' : 'border-outline-variant'
                  }`}>
                    {active && <span className="text-white text-[10px] font-bold">✓</span>}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Tab: Schedule ────────────────────────────────────────────────────────────
function ScheduleTab({ form, set }: { form: PopupFormData; set: FieldSetter }) {
  const { t } = useLanguage()

  const toLocalInput = (iso: string | null) => {
    if (!iso) return ''
    return new Date(iso).toISOString().slice(0, 16)
  }
  const fromLocalInput = (val: string) => val ? new Date(val).toISOString() : null

  return (
    <div className="space-y-5">
      {/* Active toggle */}
      <button type="button" onClick={() => set('is_active', !form.is_active)}
        className={`w-full flex items-center justify-between px-4 py-4 rounded-xl border-2 transition-colors ${
          form.is_active ? 'border-green-400 bg-green-50' : 'border-outline-variant bg-white'
        }`}>
        <div className="flex items-center gap-3">
          <span className="text-2xl">{form.is_active ? '✅' : '⭕'}</span>
          <div className="text-start">
            <p className={`text-sm font-semibold ${form.is_active ? 'text-green-700' : 'text-on-surface-variant'}`}>
              {form.is_active ? t('مفعّلة — تظهر للزوار', 'Active — Visible to visitors') : t('معطّلة — مخفية من الموقع', 'Inactive — Hidden from site')}
            </p>
          </div>
        </div>
        <div className={`relative w-12 h-6 rounded-full transition-colors ${form.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
          <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all"
            style={{ insetInlineStart: form.is_active ? '26px' : '2px' }} />
        </div>
      </button>

      {/* Priority */}
      <div>
        <label className="text-xs font-semibold text-on-surface-variant block mb-2">
          🏆 {t('الأولوية (الأعلى يظهر أولاً)', 'Priority (Higher = shown first)')}
        </label>
        <div className="flex items-center gap-3">
          <input type="range" min={0} max={100} value={form.priority}
            onChange={e => set('priority', parseInt(e.target.value))}
            className="flex-1 accent-primary" />
          <div className="w-14 text-center bg-primary text-white rounded-xl py-2 font-bold text-lg">
            {form.priority}
          </div>
        </div>
      </div>

      {/* Schedule window */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-on-surface-variant">📅 {t('نافذة الجدولة (اختياري)', 'Schedule Window (optional)')}</p>
        <div>
          <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('يبدأ من', 'Starts at')}</label>
          <input type="datetime-local"
            className="w-full border border-outline-variant rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
            value={toLocalInput(form.starts_at)}
            onChange={e => set('starts_at', fromLocalInput(e.target.value))} />
        </div>
        <div>
          <label className="text-xs font-medium text-on-surface-variant block mb-1">{t('ينتهي في', 'Ends at')}</label>
          <input type="datetime-local"
            className="w-full border border-outline-variant rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none bg-white text-on-surface"
            value={toLocalInput(form.ends_at)}
            onChange={e => set('ends_at', fromLocalInput(e.target.value))} />
        </div>
        {form.starts_at && form.ends_at && new Date(form.starts_at) >= new Date(form.ends_at) && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600">
            ⚠️ {t('تاريخ البداية يجب أن يكون قبل النهاية', 'Start must be before end')}
          </div>
        )}
        <p className="text-xs text-on-surface-variant">
          {t('اتركها فارغة لتظهر دائمًا (طالما مفعّلة)', 'Leave empty to always show (while active)')}
        </p>
      </div>
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fileToBase64(file: File, maxWidth = 1080, quality = 0.88): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img')
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      let w = img.naturalWidth, h = img.naturalHeight
      if (w > maxWidth) { h = Math.round(h * maxWidth / w); w = maxWidth }
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        blob => {
          if (!blob) { reject(new Error('toBlob failed')); return }
          const reader = new FileReader()
          reader.onloadend = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(blob)
        },
        'image/jpeg', quality
      )
    }
    img.onerror = reject
    img.src = url
  })
}
