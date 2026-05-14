'use client'
import { useState } from 'react'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Button from '@/components/shared/Button'
import Input from '@/components/shared/Input'
import Badge from '@/components/shared/Badge'
import Modal from '@/components/shared/Modal'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import CloudinaryUploadZone from '@/components/admin/CloudinaryUploadZone'
import toast from 'react-hot-toast'

interface Banner { id: number; title: string; image: string; link_url?: string; position: string; is_active: boolean; order: number }

export default function AdminContentPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Banner | null>(null)
  const [form, setForm] = useState({ title: '', image: null as string | null, link_url: '', position: 'hero', is_active: true, order: 0 })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: () => api.get('/admin/banners/', { headers }).then((r) => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const save = useMutation({
    mutationFn: () => editing
      ? api.patch(`/admin/banners/${editing.id}/`, form, { headers })
      : api.post('/admin/banners/', form, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-banners'] })
      setOpen(false); setEditing(null)
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/banners/${id}/`, { headers }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); qc.invalidateQueries({ queryKey: ['admin-banners'] }) },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const openEdit = (b: Banner) => {
    setEditing(b)
    setForm({ title: b.title, image: b.image, link_url: b.link_url || '', position: b.position, is_active: b.is_active, order: b.order })
    setOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('إدارة المحتوى', 'Content Management')}</h1>
        <Button variant="primary" size="sm" onClick={() => { setEditing(null); setForm({ title: '', image: null, link_url: '', position: 'hero', is_active: true, order: 0 }); setOpen(true) }}>
          + {t('بانر جديد', 'New Banner')}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-3 flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (data || []).map((b: Banner) => (
          <div key={b.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="h-36 relative bg-gray-100">
              {b.image && <Image src={b.image} alt={b.title} fill className="object-cover" />}
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-gray-900 truncate">{b.title}</p>
                <Badge variant={b.is_active ? 'success' : 'gray'} size="sm">{b.position}</Badge>
              </div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => openEdit(b)} className="text-primary text-sm hover:underline">{t('تعديل', 'Edit')}</button>
                <button onClick={() => { if (confirm(t('تأكيد الحذف؟', 'Confirm?'))) del.mutate(b.id) }} className="text-red-500 text-sm hover:underline">{t('حذف', 'Delete')}</button>
              </div>
            </div>
          </div>
        ))}
        {!isLoading && !(data || []).length && (
          <div className="col-span-3 text-center py-16 text-gray-400">{t('لا توجد بانرات', 'No banners')}</div>
        )}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title={editing ? t('تعديل البانر', 'Edit Banner') : t('بانر جديد', 'New Banner')}>
        <div className="space-y-4">
          <Input label={t('العنوان', 'Title')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <CloudinaryUploadZone label={t('الصورة', 'Image')} value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
          <Input label={t('رابط الضغط', 'Link URL')} value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} />
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t('الموقع', 'Position')}</label>
            <select className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}>
              <option value="hero">Hero</option>
              <option value="secondary">Secondary</option>
              <option value="popup">Popup</option>
            </select>
          </div>
          <Input label={t('الترتيب', 'Order')} type="number" value={String(form.order)} onChange={(e) => setForm({ ...form, order: parseInt(e.target.value) || 0 })} />
          <Button variant="primary" fullWidth onClick={() => save.mutate()} loading={save.isPending}>
            {t('حفظ', 'Save')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
