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

interface Category { id: number; name_ar: string; name_en: string; slug: string; image?: string; parent?: number | null; is_active: boolean }

export default function AdminCategoriesPage() {
  const { accessToken } = useAuth()
  const { t } = useLanguage()
  const qc = useQueryClient()
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState({ name_ar: '', name_en: '', image: null as string | null })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => api.get('/admin/categories/', { headers }).then((r) => r.data?.results || r.data || []),
    enabled: !!accessToken,
  })

  const save = useMutation({
    mutationFn: () => editing
      ? api.patch(`/admin/categories/${editing.id}/`, form, { headers })
      : api.post('/admin/categories/', form, { headers }),
    onSuccess: () => {
      toast.success(t('تم الحفظ', 'Saved'))
      qc.invalidateQueries({ queryKey: ['admin-categories'] })
      setOpen(false)
      setEditing(null)
      setForm({ name_ar: '', name_en: '', image: null })
    },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/categories/${id}/`, { headers }),
    onSuccess: () => { toast.success(t('تم الحذف', 'Deleted')); qc.invalidateQueries({ queryKey: ['admin-categories'] }) },
    onError: () => toast.error(t('حدث خطأ', 'Error')),
  })

  const openEdit = (cat: Category) => {
    setEditing(cat)
    setForm({ name_ar: cat.name_ar, name_en: cat.name_en, image: cat.image || null })
    setOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('الفئات', 'Categories')}</h1>
        <Button variant="primary" size="sm" onClick={() => { setEditing(null); setForm({ name_ar: '', name_en: '', image: null }); setOpen(true) }}>
          + {t('فئة جديدة', 'New Category')}
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">{t('الاسم', 'Name')}</th>
                <th className="text-start px-5 py-3 text-gray-500 font-medium">Slug</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(data || []).map((cat: Category) => (
                <tr key={cat.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-900">{cat.name_ar} / {cat.name_en}</td>
                  <td className="px-5 py-3 font-mono text-gray-500">{cat.slug}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-3">
                      <button onClick={() => openEdit(cat)} className="text-primary text-sm hover:underline">{t('تعديل', 'Edit')}</button>
                      <button onClick={() => { if (confirm(t('تأكيد الحذف؟', 'Confirm delete?'))) del.mutate(cat.id) }} className="text-red-500 text-sm hover:underline">{t('حذف', 'Delete')}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title={editing ? t('تعديل الفئة', 'Edit Category') : t('فئة جديدة', 'New Category')}>
        <div className="space-y-4">
          <Input label={t('الاسم بالعربية', 'Name (Arabic)')} value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
          <Input label={t('الاسم بالإنجليزية', 'Name (English)')} value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
          <CloudinaryUploadZone label={t('الصورة', 'Image')} value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
          <Button variant="primary" fullWidth onClick={() => save.mutate()} loading={save.isPending}>
            {t('حفظ', 'Save')}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
