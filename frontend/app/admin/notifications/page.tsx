'use client'
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { AxiosError } from 'axios'
import { useAuth } from '@/lib/auth/AuthContext'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import {
  EnvelopeIcon,
  PaperAirplaneIcon,
  BellIcon,
  PlusIcon,
  TrashIcon,
  ChatBubbleLeftRightIcon,
  BookOpenIcon,
  ClipboardDocumentIcon,
  LinkIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline'

interface NotificationConfig {
  id: number
  // Email
  email_enabled: boolean
  smtp_host: string
  smtp_port: number
  smtp_use_tls: boolean
  smtp_username: string
  smtp_password: string
  from_email: string
  from_name: string
  recipient_emails: string[]
  // Telegram
  telegram_enabled: boolean
  telegram_bot_token: string
  telegram_chat_ids: string[]
  // WhatsApp
  whatsapp_enabled: boolean
  openwa_base_url: string
  openwa_api_key: string
  openwa_session_id: string
  whatsapp_admin_numbers: string[]
  whatsapp_webhook_secret: string
  notify_customer_on_order: boolean
  notify_customer_on_status: boolean
  // Events
  notify_new_order: boolean
  notify_order_status: boolean
  notify_new_quote: boolean
  notify_new_contact: boolean
}

const TABS = [
  { id: 'email',    label: 'الإيميل',     icon: EnvelopeIcon },
  { id: 'telegram', label: 'تيليجرام',    icon: PaperAirplaneIcon },
  { id: 'whatsapp', label: 'واتساب',      icon: ChatBubbleLeftRightIcon },
  { id: 'events',   label: 'الأحداث',     icon: BellIcon },
  { id: 'guide',    label: 'دليل الإعداد', icon: BookOpenIcon },
]

const INPUT = 'w-full rounded-lg border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors'
const INPUT_MONO = INPUT + ' font-mono text-xs'

export default function NotificationsPage() {
  const { accessToken } = useAuth()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [tab, setTab] = useState('email')
  const [form, setForm] = useState<Partial<NotificationConfig>>({})
  const [newEmail, setNewEmail]   = useState('')
  const [newChatId, setNewChatId] = useState('')
  const [newAdminNum, setNewAdminNum] = useState('')
  const [testWaPhone, setTestWaPhone] = useState('')
  const [testConfirmPhone, setTestConfirmPhone] = useState('')
  const [copied, setCopied] = useState(false)

  const { data: config, isLoading } = useQuery<NotificationConfig>({
    queryKey: ['notification-config'],
    queryFn: () => api.get('/admin/notifications/config/', { headers }).then(r => r.data),
    enabled: !!accessToken,
  })

  useEffect(() => { if (config) setForm(config) }, [config])

  const saveMutation = useMutation({
    mutationFn: (data: Partial<NotificationConfig>) =>
      api.patch('/admin/notifications/config/', data, { headers }).then(r => r.data),
    onSuccess: () => { toast.success('تم حفظ الإعدادات'); qc.invalidateQueries({ queryKey: ['notification-config'] }) },
    onError: () => toast.error('فشل الحفظ'),
  })

  const testEmailMutation = useMutation({
    mutationFn: () => api.post('/admin/notifications/test-email/', {}, { headers }).then(r => r.data),
    onSuccess: d => d.success ? toast.success(d.message) : toast.error(d.message),
    onError: (e: AxiosError<{ message?: string }>) => toast.error(e?.response?.data?.message || 'فشل إرسال الاختبار'),
  })

  const testTelegramMutation = useMutation({
    mutationFn: () => api.post('/admin/notifications/test-telegram/', {}, { headers }).then(r => r.data),
    onSuccess: d => d.success ? toast.success(d.message) : toast.error(d.message),
    onError: (e: AxiosError<{ message?: string }>) => toast.error(e?.response?.data?.message || 'فشل إرسال الاختبار'),
  })

  const testWaMutation = useMutation({
    mutationFn: (phone: string) => api.post('/admin/notifications/test-whatsapp/', { phone }, { headers }).then(r => r.data),
    onSuccess: d => d.success ? toast.success(d.message) : toast.error(d.message),
    onError: (e: AxiosError<{ message?: string }>) => toast.error(e?.response?.data?.message || 'فشل إرسال الاختبار'),
  })

  const testConfirmMutation = useMutation({
    mutationFn: (phone: string) => api.post('/admin/notifications/test-order-confirmation/', { phone }, { headers }).then(r => r.data),
    onSuccess: d => d.success ? toast.success(d.message) : toast.error(d.message),
    onError: (e: AxiosError<{ message?: string }>) => toast.error(e?.response?.data?.message || 'فشل إرسال الاختبار'),
  })

  const registerWebhookMutation = useMutation({
    mutationFn: () => api.post('/admin/notifications/register-webhook/', {}, { headers }).then(r => r.data),
    onSuccess: d => {
      if (d.success) toast.success(d.message)
      else toast.error(d.message)
    },
    onError: () => toast.error('فشل تسجيل الـ Webhook'),
  })

  const set = (key: keyof NotificationConfig, value: unknown) =>
    setForm(prev => ({ ...prev, [key]: value }))

  // Email recipients
  const addEmail = () => {
    const e = newEmail.trim()
    if (!e || !e.includes('@')) return toast.error('بريد إلكتروني غير صالح')
    const list = form.recipient_emails || []
    if (list.length >= 10) return toast.error('الحد الأقصى 10 عناوين')
    if (list.includes(e)) return toast.error('مضاف بالفعل')
    set('recipient_emails', [...list, e]); setNewEmail('')
  }
  const removeEmail = (e: string) => set('recipient_emails', (form.recipient_emails || []).filter(x => x !== e))

  // Telegram chat IDs
  const addChatId = () => {
    const id = newChatId.trim()
    if (!id) return
    const list = form.telegram_chat_ids || []
    if (list.length >= 5) return toast.error('الحد الأقصى 5')
    if (list.includes(id)) return toast.error('مضاف بالفعل')
    set('telegram_chat_ids', [...list, id]); setNewChatId('')
  }
  const removeChatId = (id: string) => set('telegram_chat_ids', (form.telegram_chat_ids || []).filter(x => x !== id))

  // WhatsApp admin numbers
  const addAdminNum = () => {
    const n = newAdminNum.trim()
    if (!n) return
    const list = form.whatsapp_admin_numbers || []
    if (list.length >= 5) return toast.error('الحد الأقصى 5')
    if (list.includes(n)) return toast.error('مضاف بالفعل')
    set('whatsapp_admin_numbers', [...list, n]); setNewAdminNum('')
  }
  const removeAdminNum = (n: string) => set('whatsapp_admin_numbers', (form.whatsapp_admin_numbers || []).filter(x => x !== n))

  const handleSave = () => saveMutation.mutate(form)

  const webhookUrl = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}/api/v1/notifications/whatsapp-webhook/`
    : '/api/v1/notifications/whatsapp-webhook/'

  const copyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    })
  }

  if (isLoading) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">إعدادات الإشعارات</h1>
          <p className="text-sm text-on-surface-variant mt-0.5">بريد إلكتروني · تيليجرام · واتساب</p>
        </div>
        <button onClick={handleSave} disabled={saveMutation.isPending}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-60">
          {saveMutation.isPending && <LoadingSpinner size="sm" />}
          حفظ الإعدادات
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-low rounded-xl p-1 overflow-x-auto">
        {TABS.map(t => {
          const Icon = t.icon
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 min-w-max flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                tab === t.id ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
              }`}>
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* ══════════════════════════════════════════════════════ EMAIL TAB */}
      {tab === 'email' && (
        <div className="space-y-4">
          <Card>
            <Row>
              <Label title="تفعيل البريد الإلكتروني" sub="إرسال إشعارات الإدارة بالإيميل" />
              <Toggle checked={!!form.email_enabled} onChange={v => set('email_enabled', v)} />
            </Row>
          </Card>

          <Card title="إعدادات SMTP">
            <div className="grid grid-cols-2 gap-3">
              <Field label="SMTP Host">
                <input value={form.smtp_host || ''} onChange={e => set('smtp_host', e.target.value)} placeholder="smtp.gmail.com" className={INPUT} />
              </Field>
              <Field label="SMTP Port">
                <input type="number" value={form.smtp_port || 587} onChange={e => set('smtp_port', Number(e.target.value))} className={INPUT} />
              </Field>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <Toggle checked={!!form.smtp_use_tls} onChange={v => set('smtp_use_tls', v)} />
              <span className="text-sm text-on-surface">استخدام TLS (مُوصى به)</span>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-1">
              <Field label="اسم المستخدم / الإيميل">
                <input value={form.smtp_username || ''} onChange={e => set('smtp_username', e.target.value)} placeholder="user@gmail.com" className={INPUT} />
              </Field>
              <Field label="App Password">
                <input type="password" value={form.smtp_password || ''} onChange={e => set('smtp_password', e.target.value)} placeholder="••••••••••••" className={INPUT} />
              </Field>
              <Field label="From Email">
                <input value={form.from_email || ''} onChange={e => set('from_email', e.target.value)} placeholder="noreply@example.com" className={INPUT} />
              </Field>
              <Field label="اسم المُرسِل">
                <input value={form.from_name || ''} onChange={e => set('from_name', e.target.value)} placeholder="محمد الصاوي" className={INPUT} />
              </Field>
            </div>
          </Card>

          <Card title={`المستلمون (${form.recipient_emails?.length || 0} / 10)`}>
            <AddRow value={newEmail} onChange={setNewEmail} onAdd={addEmail} placeholder="أضف إيميل..." onEnter={addEmail} />
            <ChipList items={form.recipient_emails || []} onRemove={removeEmail} />
          </Card>

          <TestButton
            label="إرسال إيميل اختبار"
            icon={<EnvelopeIcon className="w-4 h-4" />}
            disabled={!form.email_enabled}
            loading={testEmailMutation.isPending}
            onClick={() => testEmailMutation.mutate()}
          />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════ TELEGRAM TAB */}
      {tab === 'telegram' && (
        <div className="space-y-4">
          <Card>
            <Row>
              <Label title="تفعيل تيليجرام" sub="إرسال إشعارات الإدارة عبر بوت تيليجرام" />
              <Toggle checked={!!form.telegram_enabled} onChange={v => set('telegram_enabled', v)} />
            </Row>
          </Card>

          <Card title="Bot Token">
            <Field label="Telegram Bot Token">
              <input value={form.telegram_bot_token || ''} onChange={e => set('telegram_bot_token', e.target.value)} placeholder="123456789:ABCdefGhIJKlmNoPQRsTUV..." className={INPUT_MONO} />
            </Field>
          </Card>

          <Card title={`Chat IDs المستلمين (${form.telegram_chat_ids?.length || 0} / 5)`}>
            <AddRow value={newChatId} onChange={setNewChatId} onAdd={addChatId} placeholder="أضف Chat ID..." onEnter={addChatId} mono />
            <ChipList items={form.telegram_chat_ids || []} onRemove={removeChatId} mono />
          </Card>

          <TestButton
            label="إرسال رسالة اختبار على تيليجرام"
            icon={<PaperAirplaneIcon className="w-4 h-4" />}
            disabled={!form.telegram_enabled}
            loading={testTelegramMutation.isPending}
            onClick={() => testTelegramMutation.mutate()}
            color="blue"
          />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════ WHATSAPP TAB */}
      {tab === 'whatsapp' && (
        <div className="space-y-4">
          <Card>
            <Row>
              <Label title="تفعيل واتساب (OpenWA)" sub="إرسال رسائل واتساب للعملاء والإدارة" />
              <Toggle checked={!!form.whatsapp_enabled} onChange={v => set('whatsapp_enabled', v)} />
            </Row>
          </Card>

          {/* OpenWA Connection */}
          <Card title="إعدادات OpenWA">
            <div className="grid grid-cols-1 gap-3">
              <Field label="OpenWA Base URL" hint="عنوان خادم OpenWA">
                <input value={form.openwa_base_url || ''} onChange={e => set('openwa_base_url', e.target.value)} placeholder="http://localhost:2785" className={INPUT_MONO} />
              </Field>
              <Field label="API Key" hint="مفتاح الـ API من لوحة OpenWA">
                <input value={form.openwa_api_key || ''} onChange={e => set('openwa_api_key', e.target.value)} placeholder="ow_xxxxxxxxxxxx" className={INPUT_MONO} />
              </Field>
              <Field label="Session ID" hint="اسم الجلسة التي أنشأتها في OpenWA">
                <input value={form.openwa_session_id || ''} onChange={e => set('openwa_session_id', e.target.value)} placeholder="my-session" className={INPUT_MONO} />
              </Field>
              <Field label="Webhook Secret (اختياري)" hint="للتحقق من صحة طلبات OpenWA بـ HMAC">
                <input type="password" value={form.whatsapp_webhook_secret || ''} onChange={e => set('whatsapp_webhook_secret', e.target.value)} placeholder="سر الـ Webhook" className={INPUT} />
              </Field>
            </div>
          </Card>

          {/* Webhook URL */}
          <Card title="Webhook URL">
            <p className="text-xs text-on-surface-variant mb-2">
              انسخ هذا الرابط وسجّله في OpenWA لاستقبال ردود العملاء.
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-surface-low rounded-lg px-3 py-2 text-xs font-mono text-on-surface border border-outline-variant overflow-x-auto whitespace-nowrap">
                {webhookUrl}
              </code>
              <button onClick={copyWebhookUrl}
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-xs text-on-surface-variant hover:bg-surface-low transition-colors">
                {copied ? <CheckCircleIcon className="w-4 h-4 text-green-500" /> : <ClipboardDocumentIcon className="w-4 h-4" />}
                {copied ? 'تم' : 'نسخ'}
              </button>
            </div>
            <button onClick={() => registerWebhookMutation.mutate()} disabled={registerWebhookMutation.isPending || !form.whatsapp_enabled}
              className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed border-green-300 text-sm text-green-700 hover:bg-green-50 transition-all disabled:opacity-50">
              {registerWebhookMutation.isPending ? <LoadingSpinner size="sm" /> : <LinkIcon className="w-4 h-4" />}
              تسجيل الـ Webhook تلقائياً في OpenWA
            </button>
          </Card>

          {/* Admin numbers */}
          <Card title={`أرقام الإدارة (${form.whatsapp_admin_numbers?.length || 0} / 5)`}>
            <p className="text-xs text-on-surface-variant mb-2">أرقام واتساب لاستلام إشعارات الإدارة (طلبات، ردود العملاء، إلخ)</p>
            <AddRow value={newAdminNum} onChange={setNewAdminNum} onAdd={addAdminNum} placeholder="أضف رقم مثال: 201012345678" onEnter={addAdminNum} mono />
            <ChipList items={form.whatsapp_admin_numbers || []} onRemove={removeAdminNum} mono />
          </Card>

          {/* Customer notifications */}
          <Card title="إشعارات العملاء تلقائياً">
            <div className="space-y-0 divide-y divide-outline-variant">
              <div className="flex items-center justify-between py-3">
                <Label title="تأكيد الطلب للعميل" sub="رسالة واتساب للعميل فور استلام طلبه" />
                <Toggle checked={!!form.notify_customer_on_order} onChange={v => set('notify_customer_on_order', v)} />
              </div>
              <div className="flex items-center justify-between py-3">
                <Label title="تحديث حالة الطلب للعميل" sub="رسالة واتساب للعميل عند تغيير حالة طلبه" />
                <Toggle checked={!!form.notify_customer_on_status} onChange={v => set('notify_customer_on_status', v)} />
              </div>
            </div>
          </Card>

          {/* Test simple */}
          <Card title="اختبار الإرسال">
            <div className="flex gap-2">
              <input value={testWaPhone} onChange={e => setTestWaPhone(e.target.value)}
                placeholder="رقم للاختبار مثال: 201012345678"
                className={INPUT + ' flex-1'} />
              <button onClick={() => testWaMutation.mutate(testWaPhone)}
                disabled={testWaMutation.isPending || !form.whatsapp_enabled || !testWaPhone}
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50 whitespace-nowrap flex items-center gap-2">
                {testWaMutation.isPending && <LoadingSpinner size="sm" />}
                إرسال اختبار
              </button>
            </div>
          </Card>

          {/* Test order confirmation flow */}
          <Card title="🧪 اختبار تأكيد الطلب">
            <p className="text-xs text-on-surface-variant mb-3">
              أدخل رقم هاتف وسيصله رسالة طلب تجريبية تحتوي على خيار <strong>تأكيد</strong> أو <strong>إلغاء</strong>.
              رد من الهاتف وشوف الحالة تتحدث أوتوماتيك على السيستم.
            </p>
            <div className="flex gap-2">
              <input
                value={testConfirmPhone}
                onChange={e => setTestConfirmPhone(e.target.value)}
                placeholder="رقم الهاتف مثال: 01012345678"
                className={INPUT + ' flex-1'}
              />
              <button
                onClick={() => testConfirmMutation.mutate(testConfirmPhone)}
                disabled={testConfirmMutation.isPending || !form.whatsapp_enabled || !testConfirmPhone}
                className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 whitespace-nowrap flex items-center gap-2"
              >
                {testConfirmMutation.isPending && <LoadingSpinner size="sm" />}
                إرسال رسالة الاختبار
              </button>
            </div>
            <div className="mt-3 bg-surface-low rounded-xl p-3 text-xs text-on-surface-variant space-y-1">
              <p>📌 بعد وصول الرسالة، رد من الهاتف بـ:</p>
              <p className="font-mono"><span className="text-green-700 font-bold">تأكيد</span> — لتأكيد الطلب التجريبي أوتوماتيك</p>
              <p className="font-mono"><span className="text-red-600 font-bold">إلغاء</span> — لإلغاء الطلب التجريبي أوتوماتيك</p>
              <p className="text-amber-700 mt-2">⚠️ الاختبار يستخدم طلباً وهمياً (رقم #999) — لن يؤثر على أي طلب حقيقي.</p>
            </div>
          </Card>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════ EVENTS TAB */}
      {tab === 'events' && (
        <Card>
          {[
            { key: 'notify_new_order',    title: 'طلب شراء جديد (للإدارة)',      sub: 'إشعار الإدارة فور استلام طلب جديد' },
            { key: 'notify_order_status', title: 'تغيير حالة الطلب (للإدارة)',   sub: 'إشعار الإدارة عند تحديث حالة أي طلب' },
            { key: 'notify_new_quote',    title: 'طلب عرض سعر جديد',             sub: 'إشعار عند استلام طلب تسعير جديد' },
            { key: 'notify_new_contact',  title: 'رسالة تواصل جديدة',            sub: 'إشعار عند وصول رسالة من نموذج التواصل' },
          ].map(ev => (
            <div key={ev.key} className="flex items-center justify-between py-3 border-b border-outline-variant last:border-0">
              <Label title={ev.title} sub={ev.sub} />
              <Toggle
                checked={!!form[ev.key as keyof NotificationConfig]}
                onChange={v => set(ev.key as keyof NotificationConfig, v)}
              />
            </div>
          ))}
        </Card>
      )}

      {/* ══════════════════════════════════════════════════════ GUIDE TAB */}
      {tab === 'guide' && <GuideTab webhookUrl={webhookUrl} />}

      {/* Save bar */}
      {tab !== 'guide' && (
        <div className="flex justify-end pt-1">
          <button onClick={handleSave} disabled={saveMutation.isPending}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-60">
            {saveMutation.isPending && <LoadingSpinner size="sm" />}
            حفظ الإعدادات
          </button>
        </div>
      )}
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-outline-variant p-5 space-y-3">
      {title && <h3 className="font-semibold text-on-surface text-sm border-b border-outline-variant pb-2">{title}</h3>}
      {children}
    </div>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center justify-between">{children}</div>
}

function Label({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-on-surface">{title}</p>
      {sub && <p className="text-xs text-on-surface-variant mt-0.5">{sub}</p>}
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-on-surface-variant">
        {label}{hint && <span className="text-[10px] text-outline ms-1">({hint})</span>}
      </label>
      {children}
    </div>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      dir="ltr"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-200 ${checked ? 'bg-primary' : 'bg-gray-300'}`}
    >
      <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  )
}

function AddRow({ value, onChange, onAdd, placeholder, onEnter, mono = false }: {
  value: string; onChange: (v: string) => void; onAdd: () => void
  placeholder: string; onEnter: () => void; mono?: boolean
}) {
  return (
    <div className="flex gap-2">
      <input value={value} onChange={e => onChange(e.target.value)} onKeyDown={e => e.key === 'Enter' && onEnter()}
        placeholder={placeholder}
        className={`flex-1 rounded-lg border border-outline-variant bg-surface-low px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors${mono ? ' font-mono' : ''}`} />
      <button onClick={onAdd}
        className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-lg border border-outline-variant bg-surface-low text-on-surface-variant hover:bg-primary/10 hover:text-primary hover:border-primary transition-colors">
        <PlusIcon className="w-4 h-4" />
      </button>
    </div>
  )
}

function ChipList({ items, onRemove, mono = false }: { items: string[]; onRemove: (i: string) => void; mono?: boolean }) {
  if (!items.length) return <p className="text-xs text-on-surface-variant text-center py-2">لا يوجد عناصر بعد</p>
  return (
    <div className="space-y-1.5 mt-1">
      {items.map(item => (
        <div key={item} className="flex items-center justify-between bg-surface-low rounded-lg px-3 py-2">
          <span className={`text-sm text-on-surface${mono ? ' font-mono' : ''}`}>{item}</span>
          <button onClick={() => onRemove(item)} className="text-error hover:text-error/80 transition-colors ms-2">
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

function TestButton({ label, icon, disabled, loading, onClick, color = 'primary' }: {
  label: string; icon: React.ReactNode; disabled: boolean
  loading: boolean; onClick: () => void; color?: 'primary' | 'blue'
}) {
  const cls = color === 'blue'
    ? 'border-blue-300 text-blue-600 hover:border-blue-500 hover:bg-blue-50'
    : 'border-primary/30 text-primary hover:border-primary/60 hover:bg-primary/5'
  return (
    <button onClick={onClick} disabled={disabled || loading}
      className={`w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed rounded-xl text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${cls}`}>
      {loading ? <LoadingSpinner size="sm" /> : icon}
      {label}
    </button>
  )
}

// ── Guide Tab ─────────────────────────────────────────────────────────────────

function GuideTab({ webhookUrl }: { webhookUrl: string }) {
  const [open, setOpen] = useState<string | null>('email')
  const toggle = (id: string) => setOpen(p => p === id ? null : id)

  return (
    <div className="space-y-3">
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-sm text-primary">
        <p className="font-semibold mb-1">دليل الإعداد الكامل</p>
        <p className="text-xs text-primary/80">اتبع الخطوات أدناه لإعداد كل قناة إشعارات. انقر على أي قسم لتوسيعه.</p>
      </div>

      {/* EMAIL GUIDE */}
      <GuideSection id="email" title="📧 إعداد البريد الإلكتروني (Gmail)" open={open} toggle={toggle}>
        <Step n={1} title="الحصول على App Password من Gmail">
          <ol className="list-decimal list-inside space-y-1 text-xs text-on-surface-variant">
            <li>افتح حساب Google الخاص بك ثم اذهب إلى <strong>myaccount.google.com</strong></li>
            <li>اختر <strong>الأمان</strong> ← <strong>التحقق بخطوتين</strong> وفعّله إن لم يكن مفعّلاً</li>
            <li>ارجع إلى الأمان واختر <strong>كلمات مرور التطبيقات</strong></li>
            <li>اختر &quot;بريد إلكتروني&quot; و&quot;جهاز الكمبيوتر&quot; ثم انقر <strong>إنشاء</strong></li>
            <li>ستظهر كلمة مرور مكوّنة من 16 حرفاً — احتفظ بها</li>
          </ol>
        </Step>
        <Step n={2} title="إعداد الحقول في لوحة التحكم">
          <ConfigTable rows={[
            ['SMTP Host', 'smtp.gmail.com'],
            ['SMTP Port', '587'],
            ['TLS', 'مفعّل ✅'],
            ['اسم المستخدم', 'your@gmail.com'],
            ['App Password', 'كلمة المرور المكوّنة من 16 حرفاً'],
            ['From Email', 'your@gmail.com'],
          ]} />
        </Step>
        <Step n={3} title="إضافة عناوين المستلمين">
          <p className="text-xs text-on-surface-variant">أضف حتى 10 عناوين إيميل ستستقبل إشعارات الطلبات والرسائل.</p>
        </Step>
        <Tip>بالنسبة لـ Outlook/Office365 استخدم <code>smtp.office365.com</code> منفذ 587. بالنسبة لـ Yahoo استخدم <code>smtp.mail.yahoo.com</code> منفذ 465 مع SSL.</Tip>
      </GuideSection>

      {/* TELEGRAM GUIDE */}
      <GuideSection id="telegram" title="💬 إعداد بوت تيليجرام" open={open} toggle={toggle}>
        <Step n={1} title="إنشاء بوت جديد عبر BotFather">
          <ol className="list-decimal list-inside space-y-1 text-xs text-on-surface-variant">
            <li>افتح تيليجرام وابحث عن <strong>@BotFather</strong></li>
            <li>أرسل الأمر <Code>/newbot</Code></li>
            <li>أدخل اسماً للبوت (مثال: <em>Elsawy Notifications</em>)</li>
            <li>أدخل اسم المستخدم للبوت وينتهي بـ <em>bot</em> (مثال: <em>ElsawyNotifBot</em>)</li>
            <li>ستصلك رسالة تحتوي على <strong>Bot Token</strong> — احتفظ به</li>
          </ol>
        </Step>
        <Step n={2} title="الحصول على Chat ID">
          <ol className="list-decimal list-inside space-y-1 text-xs text-on-surface-variant">
            <li>ابحث عن بوتك في تيليجرام وأرسل له أي رسالة</li>
            <li>افتح المتصفح وانتقل إلى:</li>
          </ol>
          <Code block>{`https://api.telegram.org/bot<TOKEN>/getUpdates`}</Code>
          <p className="text-xs text-on-surface-variant mt-1">ستجد <strong>chat.id</strong> في النتيجة — هذا هو Chat ID الخاص بك.</p>
        </Step>
        <Step n={3} title="للمجموعات (Groups)">
          <p className="text-xs text-on-surface-variant">أضف البوت للمجموعة كـ Admin، ثم أرسل رسالة في المجموعة، وافتح <Code>/getUpdates</Code> — ستجد Chat ID بعلامة سالبة مثل <Code>-1001234567890</Code>.</p>
        </Step>
        <Tip>يمكنك إضافة حتى 5 Chat IDs — شخصية أو مجموعات أو قنوات. البوت يجب أن يكون Admin في القنوات.</Tip>
      </GuideSection>

      {/* WHATSAPP GUIDE */}
      <GuideSection id="whatsapp" title="📱 إعداد واتساب عبر OpenWA" open={open} toggle={toggle}>
        <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-xs text-green-800 mb-2">
          <span className="font-semibold">✅ OpenWA مثبّت ويعمل بالفعل على الخادم.</span>
          {' '}لا تحتاج لأي تثبيت إضافي — اتبع الخطوات التالية فقط.
        </div>
        <Step n={1} title="افتح لوحة تحكم OpenWA">
          <p className="text-xs text-on-surface-variant mb-2">
            لوحة تحكم OpenWA متاحة مباشرة على:
          </p>
          <Code block>{`https://mohamedelsawy.com/openwa-panel/`}</Code>
          <p className="text-xs text-on-surface-variant mt-2">
            افتح هذا الرابط في المتصفح لإدارة الجلسات والـ API Keys.
          </p>
        </Step>
        <Step n={2} title="إنشاء API Key">
          <ol className="list-decimal list-inside space-y-1 text-xs text-on-surface-variant">
            <li>بعد تسجيل الدخول في لوحة التحكم، اذهب إلى قسم <strong>API Keys</strong></li>
            <li>انقر <strong>Create API Key</strong> وأعطه اسماً مثل <em>elsawy-shop</em></li>
            <li>انسخ الـ Key الناتج</li>
            <li>ضعه في حقل <strong>OpenWA API Key</strong> في تبويب واتساب بالأعلى</li>
          </ol>
        </Step>
        <Step n={3} title="إنشاء Session وربط رقم واتساب">
          <ol className="list-decimal list-inside space-y-1 text-xs text-on-surface-variant">
            <li>في لوحة التحكم، اذهب إلى <strong>Sessions</strong> ← <strong>Create Session</strong></li>
            <li>أدخل اسم الجلسة: <strong>elsawy</strong> (مستحسن) ← سيكون هذا هو Session ID</li>
            <li>انقر <strong>Start Session</strong> ثم افتح <strong>View QR Code</strong></li>
            <li>افتح واتساب على هاتفك ← <strong>الأجهزة المرتبطة</strong> ← <strong>ربط جهاز</strong></li>
            <li>امسح QR Code — ستظهر الجلسة كـ <em>Connected</em></li>
          </ol>
        </Step>
        <Step n={4} title="إعداد القيم في لوحة تحكم الموقع">
          <p className="text-xs text-on-surface-variant mb-2">في تبويب <strong>واتساب</strong> بالأعلى، أدخل القيم التالية:</p>
          <ConfigTable rows={[
            ['OpenWA Base URL', 'http://127.0.0.1:2785'],
            ['Session ID', 'elsawy'],
            ['API Key', 'المفتاح الذي نسخته من لوحة OpenWA'],
          ]} />
        </Step>
        <Step n={5} title="تسجيل Webhook لاستلام ردود العملاء">
          <p className="text-xs text-on-surface-variant mb-2">
            الـ Webhook يتيح للنظام استلام ردود العملاء وإعادة توجيهها للإدارة تلقائياً.
          </p>
          <p className="text-xs text-on-surface-variant mb-1">رابط الـ Webhook الخاص بالنظام:</p>
          <Code block>{webhookUrl}</Code>
          <p className="text-xs text-on-surface-variant mt-2">
            اضغط على زر <strong>&quot;تسجيل الـ Webhook تلقائياً في OpenWA&quot;</strong> في تبويب واتساب — سيتم التسجيل فوراً.
          </p>
        </Step>
        <Step n={6} title="إضافة أرقام الإدارة">
          <p className="text-xs text-on-surface-variant">
            في قسم <strong>أرقام واتساب للإدارة</strong>، أضف أرقام الهواتف التي ستستقبل إشعارات الطلبات.
            أدخل الرقم بصيغة مصرية مثل <Code>01012345678</Code> أو بالصيغة الدولية <Code>+201012345678</Code>.
          </p>
        </Step>
        <Tip>
          واتساب يراقب السلوك غير الطبيعي. لا ترسل رسائل جماعية. الاستخدام المقبول هو إشعارات الطلبات للعملاء الذين تعاملوا معك فعلاً.
        </Tip>
      </GuideSection>

      {/* FLOW DIAGRAM */}
      <GuideSection id="flow" title="🔄 كيف يعمل النظام؟" open={open} toggle={toggle}>
        <div className="space-y-3 text-xs text-on-surface-variant">
          <FlowItem emoji="🛒" title="عميل يضع طلباً" desc="النظام يرسل تلقائياً:" items={[
            'رسالة واتساب للعميل بتأكيد الطلب وتفاصيله كاملة',
            'إشعار للإدارة عبر الإيميل + تيليجرام + واتساب الإدارة',
          ]} />
          <FlowItem emoji="📦" title="تحديث حالة الطلب" desc="عند تغيير الحالة (تأكيد/شحن/تسليم):" items={[
            'رسالة واتساب للعميل بالحالة الجديدة',
            'إشعار للإدارة عبر الإيميل + تيليجرام + واتساب الإدارة',
          ]} />
          <FlowItem emoji="💬" title="العميل يرد على واتساب" desc="الرد يصل للنظام ويُعاد توجيهه:" items={[
            'إشعار للإدارة عبر الإيميل + تيليجرام + واتساب الإدارة',
            'يتضمن اسم العميل ورقمه وآخر طلب له',
          ]} />
          <FlowItem emoji="📋" title="طلب عرض سعر / رسالة تواصل" desc="إشعار للإدارة عبر جميع القنوات المفعّلة" items={[]} />
        </div>
      </GuideSection>
    </div>
  )
}

function GuideSection({ id, title, open, toggle, children }: {
  id: string; title: string; open: string | null
  toggle: (id: string) => void; children: React.ReactNode
}) {
  const isOpen = open === id
  return (
    <div className="bg-white rounded-xl border border-outline-variant overflow-hidden">
      <button onClick={() => toggle(id)}
        className="w-full flex items-center justify-between px-5 py-4 text-sm font-semibold text-on-surface hover:bg-surface-low transition-colors">
        <span>{title}</span>
        <span className={`text-outline transition-transform ${isOpen ? 'rotate-90' : ''}`}>▶</span>
      </button>
      {isOpen && <div className="px-5 pb-5 space-y-4 border-t border-outline-variant pt-4">{children}</div>}
    </div>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="w-5 h-5 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold flex-shrink-0">{n}</span>
        <p className="text-sm font-medium text-on-surface">{title}</p>
      </div>
      <div className="ms-7">{children}</div>
    </div>
  )
}

function Code({ children, block = false }: { children: React.ReactNode; block?: boolean }) {
  if (block) {
    return (
      <pre className="bg-gray-900 text-green-400 rounded-lg p-3 text-xs font-mono overflow-x-auto whitespace-pre-wrap mt-1">
        {children}
      </pre>
    )
  }
  return <code className="bg-surface-low text-primary px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-800">
      <span className="font-semibold">💡 تنبيه: </span>{children}
    </div>
  )
}

function ConfigTable({ rows }: { rows: [string, string][] }) {
  return (
    <table className="w-full text-xs border-collapse mt-1">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="border-b border-outline-variant/50 last:border-0">
            <td className="py-1.5 pe-4 font-medium text-on-surface w-1/3">{k}</td>
            <td className="py-1.5 font-mono text-on-surface-variant">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function FlowItem({ emoji, title, desc, items }: { emoji: string; title: string; desc: string; items: string[] }) {
  return (
    <div className="bg-surface-low rounded-lg p-3">
      <p className="font-medium text-on-surface text-sm">{emoji} {title}</p>
      <p className="text-xs text-on-surface-variant mt-0.5">{desc}</p>
      {items.length > 0 && (
        <ul className="mt-1 space-y-0.5">
          {items.map((item, i) => <li key={i} className="text-xs text-on-surface-variant before:content-['→'] before:me-1">{item}</li>)}
        </ul>
      )}
    </div>
  )
}
