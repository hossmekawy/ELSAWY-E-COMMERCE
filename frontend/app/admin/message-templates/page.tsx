'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import api from '@/lib/api'

// ── Types ─────────────────────────────────────────────────────────────────────

interface MessageTemplate {
  key: string
  name: string
  channel: 'email' | 'telegram' | 'whatsapp'
  available_vars: string[]
  subject: string
  body: string
  default_subject: string
  default_body: string
  updated_at: string
}

// ── API ───────────────────────────────────────────────────────────────────────

const fetchTemplates = async (headers: Record<string, string>): Promise<MessageTemplate[]> => {
  const res = await api.get('/admin/notifications/templates/', { headers })
  return res.data
}

const updateTemplate = async ({ key, subject, body, headers }: { key: string; subject: string; body: string; headers: Record<string, string> }) => {
  const res = await api.patch(`/admin/notifications/templates/${key}/`, { subject, body }, { headers })
  return res.data
}

const resetTemplate = async ({ key, headers }: { key: string; headers: Record<string, string> }) => {
  const res = await api.post(`/admin/notifications/templates/${key}/reset/`, {}, { headers })
  return res.data
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const CHANNEL_META: Record<string, { label: string; color: string; icon: string }> = {
  email:    { label: 'إيميل',    color: 'bg-blue-100 text-blue-700',   icon: '📧' },
  telegram: { label: 'تيليجرام', color: 'bg-sky-100 text-sky-700',     icon: '💬' },
  whatsapp: { label: 'واتساب',   color: 'bg-green-100 text-green-700', icon: '📱' },
}

const GROUP_LABELS: Record<string, string> = {
  customer: '👤 رسائل العملاء',
  admin:    '🔔 إشعارات الإدارة',
}

function groupTemplates(templates: MessageTemplate[]) {
  const groups: Record<string, MessageTemplate[]> = {
    customer: [],
    admin: [],
  }
  for (const t of templates) {
    if (t.key.startsWith('customer_')) groups.customer.push(t)
    else groups.admin.push(t)
  }
  return groups
}

// ── Edit Modal ─────────────────────────────────────────────────────────────────

function EditModal({
  template,
  headers,
  onClose,
}: {
  template: MessageTemplate
  headers: Record<string, string>
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [subject, setSubject] = useState(template.subject)
  const [body, setBody] = useState(template.body)
  const [showPreview, setShowPreview] = useState(false)

  const saveMutation = useMutation({
    mutationFn: () => updateTemplate({ key: template.key, subject, body, headers }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['msg-templates'] }); onClose() },
  })

  const resetMutation = useMutation({
    mutationFn: () => resetTemplate({ key: template.key, headers }),
    onSuccess: (data: MessageTemplate) => {
      setSubject(data.subject)
      setBody(data.body)
      qc.invalidateQueries({ queryKey: ['msg-templates'] })
    },
  })

  const insertVar = (v: string) => {
    setBody(prev => prev + `{${v}}`)
  }

  const previewBody = () => {
    const sampleValues: Record<string, string> = {
      order_id: '1042',
      customer_name: 'أحمد محمد',
      date: '2024-06-08 14:30',
      items_text: '  • كابل كهربائي × 2 — 150 ج.م\n  • قاطع كهربائي × 1 — 200 ج.م',
      subtotal: '350',
      shipping_fee: '30',
      discount: '0',
      total: '380',
      payment_method: 'الدفع عند الاستلام',
      city: 'القاهرة',
      governorate: 'القاهرة',
      address: '15 شارع النيل، المعادي',
      status_display: 'تم الشحن',
      phone: '01012345678',
      email: 'ahmed@example.com',
      full_name: 'أحمد محمد',
      company_name: 'شركة الأمل',
      product: 'كابل 10 مم',
      quantity: '500',
      notes: 'توصيل سريع مطلوب',
      name: 'أحمد',
      message: 'أريد الاستفسار عن أسعار الكابلات',
    }
    let preview = body
    for (const [k, v] of Object.entries(sampleValues)) {
      preview = preview.replaceAll(`{${k}}`, v)
    }
    return preview
  }

  const ch = CHANNEL_META[template.channel]

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">{template.name}</h2>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ch.color}`}>{ch.icon} {ch.label}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPreview(p => !p)}
              className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors"
            >
              {showPreview ? '✏️ تحرير' : '👁️ معاينة'}
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
          {/* Variables */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-2">المتغيرات المتاحة (انقر للإدراج):</p>
            <div className="flex flex-wrap gap-1.5">
              {template.available_vars.map(v => (
                <button
                  key={v}
                  onClick={() => insertVar(v)}
                  className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 font-mono transition-colors"
                >
                  {'{' + v + '}'}
                </button>
              ))}
            </div>
          </div>

          {/* Subject (email only) */}
          {template.channel === 'email' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">موضوع الإيميل</label>
              {showPreview ? (
                <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-800 border border-gray-200 min-h-[36px]">
                  {(() => {
                    const sampleValues: Record<string, string> = { order_id: '1042', customer_name: 'أحمد محمد', status_display: 'تم الشحن', full_name: 'أحمد محمد', name: 'أحمد' }
                    let s = subject
                    for (const [k, v] of Object.entries(sampleValues)) s = s.replaceAll(`{${k}}`, v)
                    return s || '(فارغ)'
                  })()}
                </div>
              ) : (
                <input
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  placeholder="موضوع الإيميل..."
                />
              )}
            </div>
          )}

          {/* Body */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">نص الرسالة</label>
            {showPreview ? (
              <pre className="bg-gray-900 text-green-400 rounded-xl p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap min-h-[120px]">
                {previewBody() || '(فارغ)'}
              </pre>
            ) : (
              <textarea
                value={body}
                onChange={e => setBody(e.target.value)}
                rows={10}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-y"
                placeholder="نص الرسالة..."
                dir="auto"
              />
            )}
          </div>

          {/* Format hints */}
          {template.channel === 'whatsapp' && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-xs text-green-700">
              <strong>تنسيق واتساب:</strong> استخدم *نص* للخط العريض، _نص_ للخط المائل، ~نص~ للخط المشطوب.
            </div>
          )}
          {template.channel === 'telegram' && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-xs text-sky-700">
              <strong>تنسيق تيليجرام (HTML):</strong> استخدم &lt;b&gt;نص&lt;/b&gt; للخط العريض، &lt;i&gt;نص&lt;/i&gt; للخط المائل.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
          <button
            onClick={() => { if (confirm('إعادة تعيين القالب للنص الافتراضي؟')) resetMutation.mutate() }}
            disabled={resetMutation.isPending}
            className="text-sm px-4 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            {resetMutation.isPending ? '...' : '↺ إعادة تعيين'}
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="text-sm px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
              إلغاء
            </button>
            <button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              className="text-sm px-5 py-2 rounded-xl bg-primary text-white hover:bg-primary/90 transition-colors disabled:opacity-50 font-medium"
            >
              {saveMutation.isPending ? 'جارٍ الحفظ...' : 'حفظ'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Template Card ─────────────────────────────────────────────────────────────

function TemplateCard({ template, onEdit }: { template: MessageTemplate; onEdit: () => void }) {
  const ch = CHANNEL_META[template.channel]
  const isModified = template.body !== template.default_body || template.subject !== template.default_subject

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ch.color}`}>{ch.icon} {ch.label}</span>
            {isModified && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">معدّل</span>
            )}
          </div>
          <p className="text-sm font-semibold text-gray-900 truncate">{template.name}</p>
          <p className="text-xs text-gray-400 mt-1 line-clamp-2 font-mono leading-relaxed">
            {template.body.slice(0, 80).replace(/\n/g, ' ')}…
          </p>
        </div>
        <button
          onClick={onEdit}
          className="flex-shrink-0 text-xs px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 font-medium transition-colors"
        >
          تعديل
        </button>
      </div>
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function MessageTemplatesPage() {
  const { accessToken } = useAuth()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [editing, setEditing] = useState<MessageTemplate | null>(null)
  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState<string>('all')

  const { data: templates = [], isLoading, error } = useQuery<MessageTemplate[]>({
    queryKey: ['msg-templates'],
    queryFn: () => fetchTemplates(headers),
  })

  const filtered = templates.filter(t => {
    const matchSearch = !search || t.name.includes(search) || t.key.includes(search)
    const matchChannel = channelFilter === 'all' || t.channel === channelFilter
    return matchSearch && matchChannel
  })

  const groups = groupTemplates(filtered)

  return (
    <div className="p-6 max-w-5xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">قوالب الرسائل</h1>
        <p className="text-sm text-gray-500 mt-1">تخصيص نصوص جميع الإشعارات المرسلة للعملاء والإدارة</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="بحث عن قالب..."
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary flex-1 min-w-[200px]"
        />
        <div className="flex gap-2">
          {(['all', 'whatsapp', 'telegram', 'email'] as const).map(ch => (
            <button
              key={ch}
              onClick={() => setChannelFilter(ch)}
              className={`text-xs px-3 py-2 rounded-xl border transition-colors font-medium ${
                channelFilter === ch
                  ? 'bg-primary text-white border-primary'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {ch === 'all' ? 'الكل' : CHANNEL_META[ch].icon + ' ' + CHANNEL_META[ch].label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'إجمالي القوالب', value: templates.length, color: 'text-gray-900' },
          { label: 'واتساب', value: templates.filter(t => t.channel === 'whatsapp').length, color: 'text-green-700' },
          { label: 'تيليجرام', value: templates.filter(t => t.channel === 'telegram').length, color: 'text-sky-700' },
          { label: 'إيميل', value: templates.filter(t => t.channel === 'email').length, color: 'text-blue-700' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-3 text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center h-40 text-gray-400">جارٍ التحميل...</div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">فشل تحميل القوالب</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400 text-sm">لا توجد نتائج</div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groups).map(([groupKey, items]) => {
            if (!items.length) return null
            return (
              <div key={groupKey}>
                <h2 className="text-sm font-bold text-gray-700 mb-3">{GROUP_LABELS[groupKey]}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {items.map(t => (
                    <TemplateCard key={t.key} template={t} onEdit={() => setEditing(t)} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <EditModal
          template={editing}
          headers={headers}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
