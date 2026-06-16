'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

const DEFAULT_CONTENT_AR = `
<h2>مقدمة</h2>
<p>في مجموعة محمد الصاوي، نحرص على حماية خصوصيتك وأمان بياناتك الشخصية. تصف سياسة الخصوصية هذه كيفية جمعنا واستخدامنا وحماية معلوماتك عند استخدام موقعنا الإلكتروني أو خدماتنا.</p>

<h2>المعلومات التي نجمعها</h2>
<p>نجمع أنواعاً مختلفة من المعلومات لتقديم خدمات أفضل لعملائنا:</p>
<ul>
  <li><strong>البيانات الشخصية:</strong> الاسم، البريد الإلكتروني، رقم الهاتف، والعنوان عند إنشاء حساب أو تقديم طلب.</li>
  <li><strong>بيانات الاستخدام:</strong> معلومات حول كيفية تصفحك لموقعنا وتفاعلك مع محتواه.</li>
  <li><strong>بيانات الجهاز:</strong> نوع المتصفح، نظام التشغيل، وعنوان IP.</li>
</ul>

<h2>كيف نستخدم معلوماتك</h2>
<p>نستخدم المعلومات التي نجمعها للأغراض التالية:</p>
<ul>
  <li>معالجة طلباتك وتقديم خدمات ما بعد البيع.</li>
  <li>التواصل معك بشأن طلباتك وعروضنا الخاصة.</li>
  <li>تحسين موقعنا وخدماتنا باستمرار.</li>
  <li>الامتثال للالتزامات القانونية.</li>
</ul>

<h2>حماية بياناتك</h2>
<p>نطبق إجراءات أمنية صارمة لحماية بياناتك من الوصول غير المصرح به أو الكشف أو التعديل أو الحذف. تشمل هذه الإجراءات التشفير، وبروتوكولات الأمان المتقدمة، والوصول المقيد للموظفين المخولين فقط.</p>

<h2>مشاركة المعلومات مع أطراف ثالثة</h2>
<p>لا نبيع أو نؤجر أو نتاجر بمعلوماتك الشخصية مع أطراف ثالثة. قد نشارك بياناتك فقط في الحالات التالية:</p>
<ul>
  <li>مع مزودي خدمات الشحن والتوصيل لإتمام طلباتك.</li>
  <li>عند الضرورة القانونية بموجب أوامر قضائية.</li>
  <li>لحماية حقوقنا القانونية أو سلامة العملاء.</li>
</ul>

<h2>ملفات تعريف الارتباط (Cookies)</h2>
<p>يستخدم موقعنا ملفات تعريف الارتباط لتحسين تجربتك. يمكنك ضبط متصفحك لرفض هذه الملفات، غير أن ذلك قد يؤثر على بعض وظائف الموقع.</p>

<h2>حقوقك</h2>
<p>لديك الحق في:</p>
<ul>
  <li>الاطلاع على بياناتك الشخصية المحفوظة لدينا.</li>
  <li>طلب تصحيح أي بيانات غير دقيقة.</li>
  <li>طلب حذف بياناتك وفقاً للقوانين المعمول بها.</li>
  <li>الاعتراض على معالجة بياناتك لأغراض تسويقية.</li>
</ul>

<h2>التغييرات على هذه السياسة</h2>
<p>نحتفظ بالحق في تحديث سياسة الخصوصية هذه في أي وقت. سنخطرك بأي تغييرات جوهرية عبر البريد الإلكتروني أو من خلال إشعار بارز على موقعنا.</p>

<h2>التواصل معنا</h2>
<p>إذا كان لديك أي استفسار حول سياسة الخصوصية هذه، يرجى <a href="/contact">التواصل معنا</a> وسيسعدنا الرد على استفساراتك.</p>
`

const DEFAULT_CONTENT_EN = `
<h2>Introduction</h2>
<p>At Elsawy Group, we are committed to protecting your privacy and the security of your personal data. This Privacy Policy describes how we collect, use, and protect your information when you use our website or services.</p>

<h2>Information We Collect</h2>
<p>We collect various types of information to provide better services to our customers:</p>
<ul>
  <li><strong>Personal Data:</strong> Name, email address, phone number, and address when you create an account or place an order.</li>
  <li><strong>Usage Data:</strong> Information about how you browse our website and interact with its content.</li>
  <li><strong>Device Data:</strong> Browser type, operating system, and IP address.</li>
</ul>

<h2>How We Use Your Information</h2>
<p>We use the information we collect for the following purposes:</p>
<ul>
  <li>Processing your orders and providing after-sales services.</li>
  <li>Communicating with you about your orders and special offers.</li>
  <li>Continuously improving our website and services.</li>
  <li>Complying with legal obligations.</li>
</ul>

<h2>Data Protection</h2>
<p>We implement strict security measures to protect your data from unauthorized access, disclosure, modification, or deletion. These measures include encryption, advanced security protocols, and restricted access limited to authorized personnel only.</p>

<h2>Sharing Information with Third Parties</h2>
<p>We do not sell, rent, or trade your personal information with third parties. We may share your data only in the following cases:</p>
<ul>
  <li>With shipping and delivery service providers to fulfill your orders.</li>
  <li>When legally required under court orders.</li>
  <li>To protect our legal rights or customer safety.</li>
</ul>

<h2>Cookies</h2>
<p>Our website uses cookies to enhance your experience. You can configure your browser to reject these files, though this may affect some website features.</p>

<h2>Your Rights</h2>
<p>You have the right to:</p>
<ul>
  <li>Access your personal data stored with us.</li>
  <li>Request correction of any inaccurate data.</li>
  <li>Request deletion of your data in accordance with applicable laws.</li>
  <li>Object to the processing of your data for marketing purposes.</li>
</ul>

<h2>Changes to This Policy</h2>
<p>We reserve the right to update this Privacy Policy at any time. We will notify you of any material changes via email or through a prominent notice on our website.</p>

<h2>Contact Us</h2>
<p>If you have any questions about this Privacy Policy, please <a href="/contact">contact us</a> and we will be happy to assist you.</p>
`

export default function PrivacyPage() {
  const { t, lang } = useLanguage()

  const { data: page, isLoading } = useQuery({
    queryKey: ['page', 'privacy'],
    queryFn: () => api.get('/cms/pages/privacy/').then(r => r.data),
  })

  const title = page
    ? (lang === 'ar' ? page.title_ar : (page.title_en || page.title_ar))
    : t('سياسة الخصوصية', 'Privacy Policy')

  const content = page
    ? (lang === 'ar' ? page.content_ar : (page.content_en || page.content_ar))
    : (lang === 'ar' ? DEFAULT_CONTENT_AR : DEFAULT_CONTENT_EN)

  const images: { url: string; caption_ar: string; caption_en: string; order: number }[] =
    page?.images || []

  const updatedAt = page?.updated_at
    ? new Date(page.updated_at).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    : null

  return (
    <div className="bg-surface min-h-screen">
      {/* Hero Image */}
      {page?.hero_image && (
        <div className="relative w-full h-48 sm:h-64 lg:h-80 overflow-hidden">
          <Image src={page.hero_image} alt={title} fill className="object-cover" unoptimized />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/60" />
          <div className="absolute inset-0 flex items-end pb-8 sm:pb-10">
            <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white drop-shadow-lg">{title}</h1>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        {isLoading ? (
          <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>
        ) : (
          <div className="space-y-8">
            {/* Header (only if no hero image) */}
            {!page?.hero_image && (
              <div className="border-b border-outline-variant pb-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-1 h-8 bg-primary rounded-full flex-shrink-0" />
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-on-surface leading-tight">{title}</h1>
                </div>
                {updatedAt && (
                  <p className="text-sm text-on-surface-variant ps-4">
                    {t('آخر تحديث:', 'Last updated:')} {updatedAt}
                  </p>
                )}
              </div>
            )}

            {/* Updated date below hero */}
            {page?.hero_image && updatedAt && (
              <p className="text-sm text-on-surface-variant">
                {t('آخر تحديث:', 'Last updated:')} {updatedAt}
              </p>
            )}

            {/* Content */}
            {content && (
              <div
                className="page-content"
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                dangerouslySetInnerHTML={{ __html: content }}
              />
            )}

            {/* Images gallery */}
            {images.length > 0 && (
              <div className="mt-10 pt-8 border-t border-outline-variant">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {images
                    .sort((a, b) => a.order - b.order)
                    .map((img, i) => {
                      const caption = lang === 'ar' ? img.caption_ar : (img.caption_en || img.caption_ar)
                      return (
                        <div key={i} className="rounded-xl overflow-hidden border border-outline-variant shadow-card bg-white">
                          <div className="relative aspect-video">
                            <Image src={img.url} alt={caption || ''} fill className="object-cover" unoptimized />
                          </div>
                          {caption && (
                            <p className="text-sm text-on-surface-variant text-center px-4 py-3">{caption}</p>
                          )}
                        </div>
                      )
                    })}
                </div>
              </div>
            )}

            {/* Back & contact links */}
            <div className="pt-8 border-t border-outline-variant flex flex-wrap items-center gap-4">
              <Link href="/"
                className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                {t('الرئيسية', 'Home')}
              </Link>
              <Link href="/terms"
                className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary transition-colors">
                {t('الشروط والأحكام', 'Terms & Conditions')}
              </Link>
              <Link href="/contact"
                className="inline-flex items-center gap-2 text-sm text-primary hover:underline transition-colors ms-auto">
                {t('تواصل معنا', 'Contact Us')} →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
