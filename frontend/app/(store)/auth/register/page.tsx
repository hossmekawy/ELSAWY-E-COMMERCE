'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import Input from '@/components/shared/Input'
import Button from '@/components/shared/Button'
import toast from 'react-hot-toast'

const schema = z.object({
  username: z.string().min(3, 'اسم المستخدم 3 أحرف على الأقل'),
  email: z.string().email('بريد إلكتروني غير صحيح'),
  first_name: z.string().min(1, 'الاسم الأول مطلوب'),
  last_name: z.string().min(1, 'اسم العائلة مطلوب'),
  phone: z.string().min(10, 'رقم هاتف غير صحيح'),
  password: z.string().min(8, 'كلمة المرور 8 أحرف على الأقل'),
  password2: z.string(),
}).refine((d) => d.password === d.password2, {
  message: 'كلمتا المرور غير متطابقتين',
  path: ['password2'],
})

type FormData = z.infer<typeof schema>

export default function RegisterPage() {
  const { login } = useAuth()
  const router = useRouter()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      await api.post('/auth/register/', data)
      await login(data.username, data.password)
      router.push('/')
      toast.success(t('تم إنشاء الحساب بنجاح!', 'Account created successfully!'))
    } catch (err: unknown) {
      const error = err as { response?: { data?: Record<string, string[]> } }
      const msg = error.response?.data ? Object.values(error.response.data).flat().join(', ') : t('حدث خطأ', 'An error occurred')
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-lg">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">م</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{t('إنشاء حساب جديد', 'Create Account')}</h1>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label={t('الاسم الأول', 'First Name')} error={errors.first_name?.message} {...register('first_name')} />
              <Input label={t('اسم العائلة', 'Last Name')} error={errors.last_name?.message} {...register('last_name')} />
            </div>
            <Input label={t('اسم المستخدم', 'Username')} error={errors.username?.message} {...register('username')} />
            <Input label={t('البريد الإلكتروني', 'Email')} type="email" error={errors.email?.message} {...register('email')} />
            <Input label={t('رقم الهاتف', 'Phone')} type="tel" error={errors.phone?.message} {...register('phone')} />
            <Input label={t('كلمة المرور', 'Password')} type="password" error={errors.password?.message} {...register('password')} />
            <Input label={t('تأكيد كلمة المرور', 'Confirm Password')} type="password" error={errors.password2?.message} {...register('password2')} />

            <Button type="submit" variant="primary" fullWidth size="lg" loading={loading}>
              {t('إنشاء الحساب', 'Create Account')}
            </Button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            {t('لديك حساب بالفعل؟', 'Already have an account?')}{' '}
            <Link href="/auth/login" className="text-primary font-semibold hover:underline">
              {t('تسجيل الدخول', 'Sign In')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
