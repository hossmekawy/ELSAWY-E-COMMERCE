'use client'
import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import Input from '@/components/shared/Input'
import Button from '@/components/shared/Button'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

const schema = z.object({
  username: z.string().min(1, 'اسم المستخدم مطلوب'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
})

type FormData = z.infer<typeof schema>

function LoginForm() {
  const { login } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      await login(data.username, data.password)
      const next = searchParams.get('next') || '/'
      router.push(next)
      toast.success(t('مرحباً بك!', 'Welcome back!'))
    } catch {
      toast.error(t('بيانات الدخول غير صحيحة', 'Invalid credentials'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">م</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{t('تسجيل الدخول', 'Sign In')}</h1>
            <p className="text-gray-500 text-sm mt-1">{t('مرحباً بك في مجموعة الصاوي', 'Welcome to Elsawy Group')}</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label={t('اسم المستخدم', 'Username')}
              placeholder={t('أدخل اسم المستخدم', 'Enter username')}
              error={errors.username?.message}
              {...register('username')}
            />
            <Input
              label={t('كلمة المرور', 'Password')}
              type="password"
              placeholder={t('أدخل كلمة المرور', 'Enter password')}
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" variant="primary" fullWidth size="lg" loading={loading}>
              {t('دخول', 'Sign In')}
            </Button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            {t('ليس لديك حساب؟', "Don't have an account?")}{' '}
            <Link href="/auth/register" className="text-primary font-semibold hover:underline">
              {t('إنشاء حساب', 'Register')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>}>
      <LoginForm />
    </Suspense>
  )
}
