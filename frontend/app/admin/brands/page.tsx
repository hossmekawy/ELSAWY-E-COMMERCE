'use client'
import { useState } from 'react'
import Image from 'next/image'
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

interface Brand { id: number; name: string; slug: string; logo?: string; is_active: boolean }

export default function AdminBrandsPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Brand | null>(null)
  const [form, setForm] = useState({ name: '', logo: null as string | null, is_active: true })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-brands'],
    queryFn: () => api.get('/admin/brands/', { headers }).then((r) => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const save = useMutation({
    mutationFn: () => {
      const payload = { ...form, logo: form.logo ?? '' }
      return editing
        ? api.patch(`/admin/brands/${editing.id}/`, payload, { headers })
        : api.post('/admin/brands/', payload, { headers })
    },
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-brands'] })
      setOpen(false); setEditing(null)
      setForm({ name: '', logo: null, is_active: true })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/brands/${id}/`, { headers }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); qc.invalidateQueries({ queryKey: ['admin-brands'] }) },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const openEdit = (b: Brand) => {
    setEditing(b); setForm({ name: b.name, logo: b.logo || null, is_active: b.is_active }); setOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-on-surface">{t('العلامات التجارية', 'Brands')}</h1>
        <button
          onClick={() => { setEditing(null); setForm({ name: '', logo: null, is_active: true }); setOpen(true) }}
          className="bg-primary text-white px-4 py-2 rounded text-sm font-medium hover:bg-primary/90">
          + {t('براند جديد', 'New Brand')}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {isLoading ? (
          <div className="col-span-4 flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (data || []).map((b: Brand) => (
          <div key={b.id} className="bg-white border border-outline-variant rounded-lg shadow-card p-4">
            <div className="h-16 relative mb-3">
              {b.logo ? (
                <Image src={b.logo} alt={b.name} fill className="object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-surface-low rounded-lg">
                  <span className="text-on-surface-variant text-xl font-bold">{b.name[0]}</span>
                </div>
              )}
            </div>
            <p className="font-semibold text-on-surface mb-1">{b.name}</p>
            <p className="font-mono text-xs text-on-surface-variant mb-3">{b.slug}</p>
            <div className="flex gap-3">
              <button onClick={() => openEdit(b)} className="text-primary text-xs hover:underline font-medium">{t('تعديل', 'Edit')}</button>
              <button onClick={() => { if (confirm(t('تأكيد الحذف؟', 'Confirm?'))) del.mutate(b.id) }} className="text-red-500 text-xs hover:underline">{t('حذف', 'Delete')}</button>
            </div>
          </div>
        ))}
        {!isLoading && !(data || []).length && (
          <div className="col-span-4 text-center py-16 text-on-surface-variant">{t('لا توجد علامات تجارية', 'No brands')}</div>
        )}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title={editing ? t('تعديل البراند', 'Edit Brand') : t('براند جديد', 'New Brand')}>
        <div className="space-y-4">
          <Input label={t('الاسم', 'Name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <CloudinaryUploadZone label={t('الشعار', 'Logo')} value={form.logo} onChange={(url) => setForm({ ...form, logo: url })} />
          <Button variant="primary" fullWidth onClick={() => save.mutate()} loading={save.isPending}>
            {t('حفظ', 'Save')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
