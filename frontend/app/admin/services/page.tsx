'use client'
import { Fragment, useState } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import Pagination from '@/components/shared/Pagination'
import { toWhatsAppLink } from '@/lib/utils/whatsapp'
import toast from 'react-hot-toast'

// ─── Types ────────────────────────────────────────────────────────────────────
interface ServiceRequest {
  id: number
  full_name: string
  phone: string
  machine_model: string
  issue_description: string
  status: string
  status_display: string
  assigned_technician: string
  scheduled_date: string | null
  resolution_notes: string
  service_cost: string | null
  warranty_valid: boolean
  created_at: string
}

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUS_OPTIONS = [
  { value: 'new',         label: 'جديد',        color: 'bg-amber-50 text-amber-700 border border-amber-200' },
  { value: 'assigned',    label: 'تم التعيين',   color: 'bg-blue-50 text-blue-700 border border-blue-200' },
  { value: 'in_progress', label: 'قيد التنفيذ',  color: 'bg-indigo-50 text-indigo-700 border border-indigo-200' },
  { value: 'resolved',    label: 'تم الحل',      color: 'bg-green-50 text-green-700 border border-green-200' },
  { value: 'closed',      label: 'مغلق',         color: 'bg-gray-50 text-gray-500 border border-gray-200' },
]
const STATUS_MAP = Object.fromEntries(STATUS_OPTIONS.map(s => [s.value, s]))

const FILTER_TABS = [
  { value: '',            label: 'الكل' },
  { value: 'new',         label: 'جديد' },
  { value: 'assigned',    label: 'تم التعيين' },
  { value: 'in_progress', label: 'قيد التنفيذ' },
  { value: 'resolved',    label: 'تم الحل' },
  { value: 'closed',      label: 'مغلق' },
]

const toWhatsApp = toWhatsAppLink

const WA_ICON = (
  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.553 4.116 1.522 5.846L.057 23.882a.5.5 0 00.611.625l6.247-1.637A11.94 11.94 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.891 0-3.659-.52-5.168-1.427l-.37-.22-3.826 1.003 1.02-3.717-.242-.383A9.953 9.953 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
  </svg>
)

// ─── Detail Modal ─────────────────────────────────────────────────────────────
function ServiceModal({
  req,
  onClose,
  onSaved,
  headers,
}: {
  req: ServiceRequest | null
  onClose: () => void
  onSaved: () => void
  headers: Record<string, string>
}) {
  const [status, setStatus] = useState(req?.status ?? 'new')
  const [technician, setTechnician] = useState(req?.assigned_technician ?? '')
  const [scheduledDate, setScheduledDate] = useState(req?.scheduled_date ?? '')
  const [notes, setNotes] = useState(req?.resolution_notes ?? '')
  const [cost, setCost] = useState(req?.service_cost ?? '')
  const [saving, setSaving] = useState(false)

  async function save() {
    if (!req) return
    setSaving(true)
    try {
      await api.patch(`/admin/service-requests/${req.id}/`, {
        status,
        assigned_technician: technician,
        scheduled_date: scheduledDate || null,
        resolution_notes: notes,
        service_cost: cost || null,
      }, { headers })
      toast.success('تم حفظ التغييرات')
      onSaved()
      onClose()
    } catch {
      toast.error('حدث خطأ أثناء الحفظ')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Transition appear show={!!req} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        {/* Backdrop */}
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200" enterFrom="opacity-0" enterTo="opacity-100"
          leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-start justify-center p-4 pt-10">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200" enterFrom="opacity-0 scale-95 -translate-y-2" enterTo="opacity-100 scale-100 translate-y-0"
              leave="ease-in duration-150" leaveFrom="opacity-100 scale-100 translate-y-0" leaveTo="opacity-0 scale-95 -translate-y-2"
            >
              <Dialog.Panel className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
                  <div>
                    <Dialog.Title className="text-base font-bold text-on-surface">
                      طلب صيانة #{req?.id}
                    </Dialog.Title>
                    <p className="text-sm text-on-surface-variant mt-0.5">{req?.full_name}</p>
                  </div>
                  <button onClick={onClose}
                    className="w-8 h-8 rounded-lg hover:bg-gray-200 flex items-center justify-center transition-colors">
                    <XMarkIcon className="h-5 w-5 text-gray-500" />
                  </button>
                </div>

                <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                  {/* Two columns: client info + issue */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                    {/* Client info */}
                    <div className="bg-surface-low border border-outline-variant rounded-xl p-4 space-y-3">
                      <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-widest">بيانات العميل</p>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between gap-2">
                          <span className="text-on-surface-variant shrink-0">الاسم</span>
                          <span className="font-medium text-on-surface text-end">{req?.full_name}</span>
                        </div>
                        <div className="flex justify-between gap-2 items-center">
                          <span className="text-on-surface-variant shrink-0">الهاتف</span>
                          <a href={req ? toWhatsApp(req.phone) : '#'} target="_blank" rel="noreferrer"
                            className="flex items-center gap-1.5 font-medium text-green-600 hover:text-green-700 transition-colors">
                            {WA_ICON}
                            {req?.phone}
                          </a>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-on-surface-variant shrink-0">الماكينة</span>
                          <span className="font-medium text-on-surface text-end">{req?.machine_model || '—'}</span>
                        </div>
                        <div className="flex justify-between gap-2 items-center">
                          <span className="text-on-surface-variant shrink-0">الضمان</span>
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${req?.warranty_valid ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {req?.warranty_valid ? '✓ ساري' : '✗ منتهي'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-on-surface-variant shrink-0">تاريخ الطلب</span>
                          <span className="text-on-surface-variant text-xs text-end">
                            {req && new Date(req.created_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Issue description */}
                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                      <p className="text-xs font-semibold text-amber-700 uppercase tracking-widest mb-2">وصف المشكلة</p>
                      <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">{req?.issue_description || '—'}</p>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-outline-variant" />

                  {/* Edit section */}
                  <div>
                    <p className="text-xs font-semibold text-on-surface-variant uppercase tracking-widest mb-4">تحديث الطلب</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                      {/* Status */}
                      <div>
                        <label className="block text-xs font-medium text-on-surface-variant mb-1.5">الحالة</label>
                        <select value={status} onChange={e => setStatus(e.target.value)}
                          className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary bg-white">
                          {STATUS_OPTIONS.map(s => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                      </div>

                      {/* Scheduled date */}
                      <div>
                        <label className="block text-xs font-medium text-on-surface-variant mb-1.5">تاريخ الزيارة</label>
                        <input type="date" value={scheduledDate} onChange={e => setScheduledDate(e.target.value)}
                          className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary bg-white" />
                      </div>

                      {/* Technician — full width */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-on-surface-variant mb-1.5">الفني المعين</label>
                        <input value={technician} onChange={e => setTechnician(e.target.value)}
                          placeholder="اسم الفني المسؤول..."
                          className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary bg-white" />
                      </div>

                      {/* Service cost */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                          تكلفة الصيانة (جنيه)
                          {status === 'resolved' && (
                            <span className="ms-2 text-green-600 font-semibold">
                              ← ستُرسَل للعميل تلقائياً عبر واتساب ✅
                            </span>
                          )}
                        </label>
                        <div className="relative">
                          <input
                            type="number" min="0" step="0.01"
                            value={cost} onChange={e => setCost(e.target.value)}
                            placeholder="مثال: 350"
                            className={`w-full border rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary bg-white ${
                              status === 'resolved' ? 'border-green-400 bg-green-50/30' : 'border-outline-variant'
                            }`}
                          />
                          <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs text-on-surface-variant pointer-events-none">EGP</span>
                        </div>
                      </div>

                      {/* Resolved auto-message preview */}
                      {status === 'resolved' && (
                        <div className="sm:col-span-2 bg-green-50 border border-green-200 rounded-xl p-3.5">
                          <p className="text-xs font-semibold text-green-700 mb-2 flex items-center gap-1.5">
                            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.553 4.116 1.522 5.846L.057 23.882a.5.5 0 00.611.625l6.247-1.637A11.94 11.94 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.891 0-3.659-.52-5.168-1.427l-.37-.22-3.826 1.003 1.02-3.717-.242-.383A9.953 9.953 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
                            </svg>
                            معاينة الرسالة التي ستُرسَل للعميل
                          </p>
                          <div className="bg-white rounded-lg p-3 text-xs text-on-surface leading-relaxed font-mono whitespace-pre-line border border-green-100">
{`مرحباً ${req?.full_name} 👋

نبشّرك بأن صيانة *${req?.machine_model || 'الماكينة'}* اكتملت بنجاح ✅
──────────────────
🔢 رقم الطلب: #${req?.id}
💰 تكلفة الصيانة: ${cost ? `*${cost} جنيه*` : '_سيتم إخطارك بالتكلفة_'}
──────────────────
الماكينة جاهزة وتقدر تستلمها في أي وقت 🙏

شكراً لثقتك في *محمد الصاوي* ❤️`}
                          </div>
                        </div>
                      )}

                      {/* Resolution notes — full width */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-on-surface-variant mb-1.5">ملاحظات الحل</label>
                        <textarea value={notes} onChange={e => setNotes(e.target.value)}
                          rows={3} placeholder="سجّل ملاحظات الإصلاح هنا..."
                          className="w-full border border-outline-variant rounded-lg px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary bg-white resize-none" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50">
                  <button onClick={save} disabled={saving}
                    className="flex-1 bg-primary text-white font-semibold py-2.5 rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-60 text-sm">
                    {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                  </button>
                  <button onClick={onClose}
                    className="px-6 border border-outline-variant text-on-surface-variant rounded-xl hover:bg-gray-100 transition-colors text-sm font-medium">
                    إلغاء
                  </button>
                </div>

              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminServicesPage() {
  const { accessToken } = useAuth()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [page, setPage] = useState(1)
  const [filterStatus, setFilterStatus] = useState('')
  const [selected, setSelected] = useState<ServiceRequest | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-services', page, filterStatus],
    queryFn: () => api.get('/admin/service-requests/', {
      headers,
      params: { page, ...(filterStatus ? { status: filterStatus } : {}) },
    }).then(r => r.data),
    enabled: !!accessToken,
  })

  const quickStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch(`/admin/service-requests/${id}/`, { status }, { headers }),
    onSuccess: () => {
      toast.success('تم تحديث الحالة')
      qc.invalidateQueries({ queryKey: ['admin-services'] })
    },
    onError: () => toast.error('حدث خطأ'),
  })

  const requests: ServiceRequest[] = data?.results || []
  const totalPages = data ? Math.ceil(data.count / 20) : 1

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-on-surface">طلبات الصيانة</h1>
          {data && <p className="text-sm text-on-surface-variant mt-0.5">{data.count} طلب إجمالاً</p>}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {FILTER_TABS.map(tab => (
          <button key={tab.value}
            onClick={() => { setFilterStatus(tab.value); setPage(1) }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filterStatus === tab.value
                ? 'bg-primary text-white shadow-sm'
                : 'bg-white border border-outline-variant text-on-surface-variant hover:border-primary/40 hover:text-primary'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-outline-variant rounded-xl shadow-card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-low border-b border-outline-variant">
                <tr>
                  <th className="text-start px-5 py-3.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">#</th>
                  <th className="text-start px-5 py-3.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">العميل</th>
                  <th className="text-start px-5 py-3.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">الماكينة</th>
                  <th className="text-start px-5 py-3.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">المشكلة</th>
                  <th className="text-start px-5 py-3.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">الفني</th>
                  <th className="text-start px-5 py-3.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">الحالة</th>
                  <th className="text-start px-5 py-3.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">التاريخ</th>
                  <th className="px-5 py-3.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {requests.map(r => {
                  const st = STATUS_MAP[r.status] ?? STATUS_OPTIONS[0]
                  return (
                    <tr key={r.id} className="hover:bg-surface-low/60 transition-colors group">
                      <td className="px-5 py-4 font-mono text-xs text-on-surface-variant">#{r.id}</td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-on-surface">{r.full_name}</p>
                        <a href={toWhatsApp(r.phone)} target="_blank" rel="noreferrer"
                          className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 mt-0.5 w-fit">
                          {WA_ICON} {r.phone}
                        </a>
                      </td>

                      <td className="px-5 py-4 text-on-surface-variant text-xs max-w-[110px]">
                        <span className="line-clamp-2">{r.machine_model || '—'}</span>
                      </td>

                      <td className="px-5 py-4 max-w-[200px]">
                        <p className="text-on-surface-variant text-xs line-clamp-2 leading-relaxed">{r.issue_description}</p>
                      </td>

                      <td className="px-5 py-4 text-xs text-on-surface-variant">
                        {r.assigned_technician || <span className="text-outline-variant">—</span>}
                      </td>

                      <td className="px-5 py-4">
                        <select
                          value={r.status}
                          onChange={e => quickStatus.mutate({ id: r.id, status: e.target.value })}
                          className={`text-xs rounded-full px-3 py-1.5 font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer appearance-none ${st.color}`}
                        >
                          {STATUS_OPTIONS.map(s => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                      </td>

                      <td className="px-5 py-4 text-xs text-on-surface-variant whitespace-nowrap">
                        {new Date(r.created_at).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>

                      <td className="px-5 py-4">
                        <button onClick={() => setSelected(r)}
                          className="text-xs text-primary font-semibold hover:underline opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          تفاصيل ←
                        </button>
                      </td>
                    </tr>
                  )
                })}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-on-surface-variant">
                        <svg className="w-12 h-12 text-outline-variant" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <p className="text-sm font-medium">لا توجد طلبات صيانة</p>
                        {filterStatus && <p className="text-xs">جرّب فلتر مختلف</p>}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      {/* Detail Modal */}
      <ServiceModal
        key={selected?.id ?? 0}
        req={selected}
        onClose={() => setSelected(null)}
        onSaved={() => qc.invalidateQueries({ queryKey: ['admin-services'] })}
        headers={headers}
      />
    </div>
  )
}
