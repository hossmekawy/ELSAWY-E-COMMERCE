'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import Input from '@/components/shared/Input'
import Modal from '@/components/shared/Modal'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import CloudinaryUploadZone from '@/components/admin/CloudinaryUploadZone'
import toast from 'react-hot-toast'

interface ProductionLine {
  id: number
  name_ar: string
  name_en: string
  slug: string
  description_ar: string
  description_en: string
  cover_image: string
  is_published: boolean
  order: number
  machine_count: number
}

interface Product {
  id: number
  name_ar: string
  name_en: string
  slug: string
  main_image: string
}

interface Machine {
  id: number
  order: number
  stage: string
  role_ar: string
  role_en: string
  product: Product
}

const STAGE_OPTIONS = [
  { value: 'cutting',   label: 'قص - Cutting' },
  { value: 'sewing',    label: 'خياطة - Sewing' },
  { value: 'finishing', label: 'تشطيب - Finishing' },
  { value: 'ironing',   label: 'كي - Ironing' },
  { value: 'packing',   label: 'تعبئة - Packing' },
  { value: 'other',     label: 'أخرى - Other' },
]

const emptyLineForm = { name_ar: '', name_en: '', description_ar: '', description_en: '', cover_image: '', is_published: true, order: 0 }
const emptyMachineForm = { product_id: '', role_ar: '', role_en: '', stage: 'sewing', order: 0 }

export default function AdminProductionLinesPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }

  const [lineModalOpen, setLineModalOpen] = useState(false)
  const [editingLine, setEditingLine] = useState<ProductionLine | null>(null)
  const [lineForm, setLineForm] = useState(emptyLineForm)

  const [machineModalOpen, setMachineModalOpen] = useState(false)
  const [selectedLineId, setSelectedLineId] = useState<number | null>(null)
  const [editingMachine, setEditingMachine] = useState<Machine | null>(null)
  const [machineForm, setMachineForm] = useState(emptyMachineForm)
  const [productSearch, setProductSearch] = useState('')

  // ── Data ──────────────────────────────────────────────────────────────────
  const { data: lines, isLoading } = useQuery<ProductionLine[]>({
    queryKey: ['admin-production-lines'],
    queryFn: () => api.get('/admin/production-lines/', { headers }).then(r => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const { data: machinesData } = useQuery<Machine[]>({
    queryKey: ['admin-production-line-machines', selectedLineId],
    queryFn: () => api.get(`/admin/production-lines/${selectedLineId}/machines/`, { headers }).then(r => r.data),
    enabled: !!selectedLineId,
  })

  const { data: productsData } = useQuery<{ results?: Product[]; count?: number } | Product[]>({
    queryKey: ['products-search', productSearch],
    queryFn: () => api.get(`/products/?search=${encodeURIComponent(productSearch)}`).then(r => r.data),
    enabled: productSearch.length >= 2,
    staleTime: 1000 * 30,
  })
  const products: Product[] = Array.isArray(productsData) ? productsData : (productsData?.results || [])

  // ── Line mutations ────────────────────────────────────────────────────────
  const saveLine = useMutation({
    mutationFn: () => editingLine
      ? api.patch(`/admin/production-lines/${editingLine.id}/`, lineForm, { headers })
      : api.post('/admin/production-lines/', lineForm, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-production-lines'] })
      setLineModalOpen(false)
      setEditingLine(null)
      setLineForm(emptyLineForm)
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const deleteLine = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/production-lines/${id}/`, { headers }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); qc.invalidateQueries({ queryKey: ['admin-production-lines'] }) },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const togglePublish = useMutation({
    mutationFn: ({ id, val }: { id: number; val: boolean }) =>
      api.patch(`/admin/production-lines/${id}/`, { is_published: val }, { headers }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-production-lines'] }),
  })

  // ── Machine mutations ─────────────────────────────────────────────────────
  const saveMachine = useMutation({
    mutationFn: () => {
      const payload = { product: Number(machineForm.product_id), role_ar: machineForm.role_ar, role_en: machineForm.role_en, stage: machineForm.stage, order: machineForm.order }
      if (editingMachine) {
        return api.patch(`/admin/production-lines/${selectedLineId}/machines/${editingMachine.id}/`, payload, { headers })
      }
      return api.post(`/admin/production-lines/${selectedLineId}/machines/`, payload, { headers })
    },
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-production-line-machines', selectedLineId] })
      qc.invalidateQueries({ queryKey: ['admin-production-lines'] })
      setMachineModalOpen(false)
      setEditingMachine(null)
      setMachineForm(emptyMachineForm)
      setProductSearch('')
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const deleteMachine = useMutation({
    mutationFn: (mid: number) => api.delete(`/admin/production-lines/${selectedLineId}/machines/${mid}/`, { headers }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-production-line-machines', selectedLineId] })
      qc.invalidateQueries({ queryKey: ['admin-production-lines'] })
      toast.success(t('تم الحذف', 'Deleted'))
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const openLineEdit = (line: ProductionLine) => {
    setEditingLine(line)
    setLineForm({ name_ar: line.name_ar, name_en: line.name_en, description_ar: line.description_ar, description_en: line.description_en, cover_image: line.cover_image || '', is_published: line.is_published, order: line.order })
    setLineModalOpen(true)
  }

  const openMachineEdit = (machine: Machine) => {
    setEditingMachine(machine)
    setMachineForm({ product_id: String(machine.product.id), role_ar: machine.role_ar, role_en: machine.role_en, stage: machine.stage, order: machine.order })
    setProductSearch(machine.product.name_ar || machine.product.name_en)
    setMachineModalOpen(true)
  }

  const selectedLine = lines?.find(l => l.id === selectedLineId)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-on-surface">{t('خطوط الإنتاج', 'Production Lines')}</h1>
          <p className="text-on-surface-variant text-sm mt-0.5">{t('إدارة دليل خطوط الإنتاج الصناعي', 'Manage industrial production line guide')}</p>
        </div>
        <button
          onClick={() => { setEditingLine(null); setLineForm(emptyLineForm); setLineModalOpen(true) }}
          className="bg-primary text-white px-4 py-2 rounded text-sm font-medium hover:bg-primary/90 transition-colors">
          + {t('خط جديد', 'New Line')}
        </button>
      </div>

      {/* Two-panel layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* Left — lines list */}
        <div className="lg:col-span-2 bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
          <div className="px-4 py-3 border-b border-outline-variant bg-surface-low">
            <h2 className="font-semibold text-sm text-on-surface">{t('قائمة الخطوط', 'Lines')}</h2>
          </div>
          {isLoading ? (
            <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
          ) : (
            <ul className="divide-y divide-outline-variant/50">
              {(lines || []).map((line) => (
                <li
                  key={line.id}
                  className={`flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-surface-low transition-colors ${selectedLineId === line.id ? 'bg-primary/5 border-s-2 border-primary' : ''}`}
                  onClick={() => setSelectedLineId(line.id)}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-on-surface text-sm truncate">{line.name_ar}</p>
                    <p className="text-on-surface-variant text-xs mt-0.5">{line.machine_count} {t('ماكينة', 'machines')} · {line.slug}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ms-3">
                    <button
                      onClick={(e) => { e.stopPropagation(); togglePublish.mutate({ id: line.id, val: !line.is_published }) }}
                      className={`text-xs px-2 py-0.5 rounded-full font-medium border transition-colors ${line.is_published ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' : 'bg-surface-container text-on-surface-variant border-outline-variant hover:bg-surface-low'}`}>
                      {line.is_published ? t('منشور', 'Live') : t('مخفي', 'Draft')}
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); openLineEdit(line) }} className="text-primary text-xs hover:underline font-medium">{t('تعديل', 'Edit')}</button>
                    <button onClick={(e) => { e.stopPropagation(); if (confirm(t('تأكيد الحذف؟', 'Confirm delete?'))) deleteLine.mutate(line.id) }} className="text-red-500 text-xs hover:underline">{t('حذف', 'Del')}</button>
                  </div>
                </li>
              ))}
              {!(lines || []).length && (
                <li className="px-4 py-10 text-center text-on-surface-variant text-sm">{t('لا توجد خطوط بعد', 'No lines yet')}</li>
              )}
            </ul>
          )}
        </div>

        {/* Right — machines for selected line */}
        <div className="lg:col-span-3 bg-white border border-outline-variant rounded-lg overflow-hidden shadow-card">
          {!selectedLineId ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-center px-6">
              <svg className="w-12 h-12 text-primary/20 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
              <p className="text-on-surface-variant font-medium">{t('اختر خط إنتاج من القائمة', 'Select a production line from the list')}</p>
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-outline-variant bg-surface-low flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-sm text-on-surface">{selectedLine?.name_ar}</h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">{t('ماكينات هذا الخط', 'Machines in this line')}</p>
                </div>
                <button
                  onClick={() => { setEditingMachine(null); setMachineForm(emptyMachineForm); setProductSearch(''); setMachineModalOpen(true) }}
                  className="bg-primary text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-primary/90 transition-colors">
                  + {t('إضافة ماكينة', 'Add Machine')}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-low">
                    <tr>
                      <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">#</th>
                      <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('الماكينة', 'Machine')}</th>
                      <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('المرحلة', 'Stage')}</th>
                      <th className="text-start px-4 py-2.5 text-xs font-semibold text-on-surface-variant border-b border-outline-variant">{t('الدور', 'Role')}</th>
                      <th className="px-4 py-2.5 border-b border-outline-variant"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(machinesData || []).map((m) => (
                      <tr key={m.id} className="border-b border-outline-variant/50 hover:bg-surface-low transition-colors">
                        <td className="px-4 py-3 text-on-surface-variant text-xs">{m.order}</td>
                        <td className="px-4 py-3 font-medium text-on-surface text-sm">{m.product.name_ar || m.product.name_en}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs bg-surface-container text-on-surface-variant px-2 py-0.5 rounded-full capitalize">{m.stage}</span>
                        </td>
                        <td className="px-4 py-3 text-on-surface-variant text-xs max-w-[140px] truncate">{m.role_ar || m.role_en || '—'}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => openMachineEdit(m)} className="text-primary text-xs hover:underline font-medium">{t('تعديل', 'Edit')}</button>
                            <button onClick={() => { if (confirm(t('إزالة الماكينة؟', 'Remove machine?'))) deleteMachine.mutate(m.id) }} className="text-red-500 text-xs hover:underline">{t('حذف', 'Del')}</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!(machinesData || []).length && (
                      <tr><td colSpan={5} className="px-4 py-10 text-center text-on-surface-variant text-sm">{t('لا توجد ماكينات', 'No machines added')}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Line CRUD Modal ─────────────────────────────────────────────────── */}
      <Modal isOpen={lineModalOpen} onClose={() => { setLineModalOpen(false); setEditingLine(null); setLineForm(emptyLineForm) }}
        title={editingLine ? t('تعديل خط الإنتاج', 'Edit Production Line') : t('خط إنتاج جديد', 'New Production Line')}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label={t('الاسم بالعربية', 'Name (Arabic)')} value={lineForm.name_ar} onChange={e => setLineForm({ ...lineForm, name_ar: e.target.value })} />
            <Input label={t('الاسم بالإنجليزية', 'Name (English)')} value={lineForm.name_en} onChange={e => setLineForm({ ...lineForm, name_en: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">{t('الوصف بالعربية', 'Description (Arabic)')}</label>
              <textarea rows={3} value={lineForm.description_ar} onChange={e => setLineForm({ ...lineForm, description_ar: e.target.value })}
                className="w-full border border-outline-variant rounded px-3 py-2 text-sm text-on-surface focus:border-primary outline-none resize-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">{t('الوصف بالإنجليزية', 'Description (English)')}</label>
              <textarea rows={3} value={lineForm.description_en} onChange={e => setLineForm({ ...lineForm, description_en: e.target.value })}
                className="w-full border border-outline-variant rounded px-3 py-2 text-sm text-on-surface focus:border-primary outline-none resize-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('ترتيب العرض', 'Display Order')} type="number" value={String(lineForm.order)} onChange={e => setLineForm({ ...lineForm, order: Number(e.target.value) })} />
            <div className="flex items-end pb-0.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={lineForm.is_published} onChange={e => setLineForm({ ...lineForm, is_published: e.target.checked })}
                  className="w-4 h-4 accent-primary" />
                <span className="text-sm text-on-surface font-medium">{t('منشور', 'Published')}</span>
              </label>
            </div>
          </div>
          <CloudinaryUploadZone label={t('صورة الغلاف', 'Cover Image')} value={lineForm.cover_image} onChange={(url) => setLineForm({ ...lineForm, cover_image: url || '' })} />
          <Button variant="primary" fullWidth onClick={() => saveLine.mutate()} loading={saveLine.isPending}>
            {t('حفظ', 'Save')}
          </Button>
        </div>
      </Modal>

      {/* ── Machine CRUD Modal ──────────────────────────────────────────────── */}
      <Modal isOpen={machineModalOpen} onClose={() => { setMachineModalOpen(false); setEditingMachine(null); setMachineForm(emptyMachineForm); setProductSearch('') }}
        title={editingMachine ? t('تعديل الماكينة', 'Edit Machine') : t('إضافة ماكينة', 'Add Machine')}>
        <div className="space-y-4">
          {/* Product search */}
          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1">{t('ابحث عن المنتج', 'Search Product')}</label>
            <input
              value={productSearch}
              onChange={e => setProductSearch(e.target.value)}
              placeholder={t('اكتب اسم الماكينة...', 'Type machine name...')}
              className="w-full border border-outline-variant rounded px-3 py-2 text-sm text-on-surface focus:border-primary outline-none"
            />
            {products.length > 0 && productSearch.length >= 2 && !machineForm.product_id && (
              <ul className="mt-1 border border-outline-variant rounded bg-white shadow-card max-h-40 overflow-y-auto divide-y divide-outline-variant/50">
                {products.slice(0, 10).map(p => (
                  <li key={p.id}
                    className="px-3 py-2 text-sm text-on-surface cursor-pointer hover:bg-surface-low transition-colors"
                    onClick={() => { setMachineForm({ ...machineForm, product_id: String(p.id) }); setProductSearch(p.name_ar || p.name_en) }}>
                    {p.name_ar || p.name_en}
                  </li>
                ))}
              </ul>
            )}
            {machineForm.product_id && (
              <p className="mt-1 text-xs text-green-600 font-medium">
                {t('تم اختيار المنتج', 'Product selected')} (ID: {machineForm.product_id})
                <button onClick={() => { setMachineForm({ ...machineForm, product_id: '' }); setProductSearch('') }} className="ms-2 text-red-500 hover:underline">{t('إلغاء', 'Clear')}</button>
              </p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label={t('الدور بالعربية', 'Role (Arabic)')} value={machineForm.role_ar} onChange={e => setMachineForm({ ...machineForm, role_ar: e.target.value })} placeholder="مثال: مكينة خياطة الجيوب" />
            <Input label={t('الدور بالإنجليزية', 'Role (English)')} value={machineForm.role_en} onChange={e => setMachineForm({ ...machineForm, role_en: e.target.value })} placeholder="e.g. Pocket Sewing Machine" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1">{t('المرحلة', 'Stage')}</label>
              <select value={machineForm.stage} onChange={e => setMachineForm({ ...machineForm, stage: e.target.value })}
                className="w-full border border-outline-variant rounded px-3 py-2 text-sm text-on-surface focus:border-primary outline-none bg-white">
                {STAGE_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <Input label={t('الترتيب', 'Order')} type="number" value={String(machineForm.order)} onChange={e => setMachineForm({ ...machineForm, order: Number(e.target.value) })} />
          </div>
          <Button variant="primary" fullWidth onClick={() => saveMachine.mutate()} loading={saveMachine.isPending} disabled={!machineForm.product_id}>
            {t('حفظ', 'Save')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
