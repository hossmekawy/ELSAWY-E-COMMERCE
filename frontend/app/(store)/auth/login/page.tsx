'use client'
import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useAuth } from '@/lib/auth/AuthContext'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import LoadingSpinner from '@/components/shared/LoadingSpinner'
import toast from 'react-hot-toast'

const schema = z.object({
  username: z.string().min(1, 'اسم المستخدم مطلوب'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
})
type FormData = z.infer<typeof schema>

const inputCls = 'w-full bg-white border border-outline-variant text-on-surface placeholder:text-on-surface-variant rounded px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors'
const labelCls = 'block text-xs font-semibold text-on-surface-variant mb-1.5'

function LoginForm() {
  const { login } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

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
    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">

        {/* Logo / brand */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl font-bold text-primary">م</span>
          </div>
          <h1 className="text-3xl font-bold text-on-surface mb-1">
            {t('تسجيل الدخول', 'Sign In')}
          </h1>
          <p className="text-on-surface-variant text-sm">
            {t('محمد الصاوي للماكينات الصناعية', 'Elsawy Industrial Machines')}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white border border-outline-variant rounded-lg p-6 sm:p-8 shadow-card">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

            {/* Username */}
            <div>
              <label className={labelCls}>{t('اسم المستخدم', 'Username')}</label>
              <input
                {...register('username')}
                autoComplete="username"
                placeholder={t('أدخل اسم المستخدم', 'Enter your username')}
                className={`${inputCls} ${errors.username ? 'border-secondary/50 focus:ring-secondary' : ''}`}
              />
              {errors.username && (
                <p className="mt-1 text-xs text-secondary">{errors.username.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className={labelCls}>{t('كلمة المرور', 'Password')}</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`${inputCls} pe-11 ${errors.password ? 'border-secondary/50 focus:ring-secondary' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute inset-y-0 end-3 flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  {showPass ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-secondary">{errors.password.message}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-semibold py-3 rounded transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : t('دخول', 'Sign In')}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-outline-variant" />
            <span className="text-xs text-on-surface-variant">
              {t('أو', 'or')}
            </span>
            <div className="flex-1 h-px bg-outline-variant" />
          </div>

          {/* Register link */}
          <Link href="/auth/register"
            className="w-full flex items-center justify-center font-medium text-sm border-2 border-secondary text-secondary py-3 rounded hover:bg-secondary hover:text-white transition-colors">
            {t('إنشاء حساب جديد', 'Create an Account')}
          </Link>
        </div>

        {/* Back to store */}
        <div className="text-center mt-6">
          <Link href="/"
            className="text-sm text-on-surface-variant hover:text-on-surface transition-colors inline-flex items-center gap-2">
            <svg className="w-3.5 h-3.5 rtl:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {t('العودة للموقع', 'Back to store')}
          </Link>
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
