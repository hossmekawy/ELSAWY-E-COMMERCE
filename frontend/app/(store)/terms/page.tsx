'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import api from '@/lib/api'
import LoadingSpinner from '@/components/shared/LoadingSpinner'

const DEFAULT_CONTENT_AR = `
<h2>القبول بالشروط</h2>
<p>باستخدامك لموقع مجموعة محمد الصاوي وخدماتنا، فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق على أي من هذه الشروط، يرجى عدم استخدام خدماتنا.</p>

<h2>الاستخدام المقبول</h2>
<p>يُسمح باستخدام موقعنا الإلكتروني للأغراض التالية:</p>
<ul>
  <li>تصفح المنتجات والخدمات المعروضة وشرائها.</li>
  <li>التواصل مع فريق خدمة العملاء.</li>
  <li>الاطلاع على المعلومات التقنية والكتالوجات.</li>
</ul>
<p>يُحظر استخدام الموقع لأغراض غير قانونية أو ضارة أو مضللة.</p>

<h2>المنتجات والأسعار</h2>
<p>نحرص على عرض معلومات دقيقة حول منتجاتنا وأسعارها. ومع ذلك، نحتفظ بالحق في:</p>
<ul>
  <li>تعديل الأسعار في أي وقت دون إشعار مسبق.</li>
  <li>إيقاف أي منتج من الكتالوج عند نفاد المخزون.</li>
  <li>تصحيح أي أخطاء في المعلومات المعروضة.</li>
</ul>

<h2>الطلبات والشحن</h2>
<p>عند تقديم طلبك، أنت توافق على:</p>
<ul>
  <li>تقديم معلومات صحيحة ودقيقة لإتمام عملية الشراء.</li>
  <li>سداد قيمة الطلب كاملاً بما فيها رسوم الشحن.</li>
  <li>استلام الشحنة في العنوان المحدد خلال المدة المتفق عليها.</li>
</ul>
<p>نوفر خدمات الشحن والتوصيل في جميع أنحاء جمهورية مصر العربية. تتفاوت مواعيد التسليم بحسب الموقع الجغرافي ونوع المنتج.</p>

<h2>الضمان وخدمة ما بعد البيع</h2>
<p>تغطي خدمة الضمان لدينا العيوب في التصنيع والمواد خلال فترة الضمان المحددة لكل منتج. لا يشمل الضمان:</p>
<ul>
  <li>الأضرار الناتجة عن الاستخدام غير الصحيح.</li>
  <li>التلف الناتج عن حوادث خارجية.</li>
  <li>الأجزاء القابلة للاستهلاك مثل الإبر والخيوط.</li>
</ul>

<h2>سياسة الإرجاع والاستبدال</h2>
<p>نقبل إرجاع أو استبدال المنتجات وفق الشروط التالية:</p>
<ul>
  <li>خلال ٧ أيام من تاريخ الاستلام.</li>
  <li>المنتج في حالته الأصلية دون استخدام.</li>
  <li>بعد التواصل مع فريق خدمة العملاء والحصول على موافقة كتابية.</li>
</ul>

<h2>حقوق الملكية الفكرية</h2>
<p>جميع المحتويات الموجودة على موقعنا، بما في ذلك النصوص، والصور، والشعارات، والتصاميم، محمية بموجب قوانين حقوق الملكية الفكرية. يُحظر نسخ أو توزيع أي محتوى دون إذن كتابي مسبق.</p>

<h2>تحديد المسؤولية</h2>
<p>لا تتحمل مجموعة محمد الصاوي المسؤولية عن أي خسائر غير مباشرة أو عرضية ناتجة عن استخدام منتجاتنا أو خدماتنا بصورة غير صحيحة. مسؤوليتنا القصوى لا تتجاوز قيمة المنتج أو الخدمة المقدمة.</p>

<h2>القانون المعمول به</h2>
<p>تخضع هذه الشروط والأحكام لقوانين جمهورية مصر العربية. وفي حال نشوء أي نزاع، تختص محاكم القاهرة بالنظر فيه.</p>

<h2>التعديلات</h2>
<p>نحتفظ بالحق في تعديل هذه الشروط والأحكام في أي وقت. تصبح التعديلات سارية فور نشرها على الموقع.</p>

<h2>التواصل معنا</h2>
<p>لأي استفسار حول هذه الشروط، يرجى <a href="/contact">التواصل معنا</a> وسيسعدنا الإجابة على تساؤلاتك.</p>
`

const DEFAULT_CONTENT_EN = `
<h2>Acceptance of Terms</h2>
<p>By using the Elsawy Group website and our services, you agree to comply with these Terms & Conditions. If you do not agree with any of these terms, please refrain from using our services.</p>

<h2>Acceptable Use</h2>
<p>You are permitted to use our website for the following purposes:</p>
<ul>
  <li>Browsing and purchasing the products and services listed.</li>
  <li>Communicating with our customer service team.</li>
  <li>Accessing technical information and catalogs.</li>
</ul>
<p>It is prohibited to use the site for illegal, harmful, or misleading purposes.</p>

<h2>Products and Pricing</h2>
<p>We strive to display accurate information about our products and prices. However, we reserve the right to:</p>
<ul>
  <li>Adjust prices at any time without prior notice.</li>
  <li>Remove any product from the catalog when out of stock.</li>
  <li>Correct any errors in the displayed information.</li>
</ul>

<h2>Orders and Shipping</h2>
<p>When placing an order, you agree to:</p>
<ul>
  <li>Provide accurate and complete information to complete the purchase.</li>
  <li>Pay the full order value including shipping fees.</li>
  <li>Receive the shipment at the specified address within the agreed timeframe.</li>
</ul>
<p>We provide shipping and delivery services throughout Egypt. Delivery times vary based on location and product type.</p>

<h2>Warranty and After-Sales Service</h2>
<p>Our warranty service covers manufacturing defects and material flaws during the warranty period specified for each product. The warranty does not cover:</p>
<ul>
  <li>Damage resulting from improper use.</li>
  <li>Damage caused by external accidents.</li>
  <li>Consumable parts such as needles and threads.</li>
</ul>

<h2>Return and Exchange Policy</h2>
<p>We accept product returns or exchanges under the following conditions:</p>
<ul>
  <li>Within 7 days from the date of receipt.</li>
  <li>The product must be in its original, unused condition.</li>
  <li>After contacting our customer service team and receiving written approval.</li>
</ul>

<h2>Intellectual Property Rights</h2>
<p>All content on our website, including text, images, logos, and designs, is protected under intellectual property laws. Copying or distributing any content without prior written permission is strictly prohibited.</p>

<h2>Limitation of Liability</h2>
<p>Elsawy Group shall not be liable for any indirect or incidental losses resulting from improper use of our products or services. Our maximum liability shall not exceed the value of the product or service provided.</p>

<h2>Governing Law</h2>
<p>These Terms & Conditions are governed by the laws of the Arab Republic of Egypt. In the event of any dispute, the courts of Cairo shall have exclusive jurisdiction.</p>

<h2>Amendments</h2>
<p>We reserve the right to amend these Terms & Conditions at any time. Amendments take effect immediately upon publication on the website.</p>

<h2>Contact Us</h2>
<p>For any inquiries regarding these terms, please <a href="/contact">contact us</a> and we will be happy to assist you.</p>
`

export default function TermsPage() {
  const { t, lang } = useLanguage()

  const { data: page, isLoading } = useQuery({
    queryKey: ['page', 'terms'],
    queryFn: () => api.get('/cms/pages/terms/').then(r => r.data),
  })

  const title = page
    ? (lang === 'ar' ? page.title_ar : (page.title_en || page.title_ar))
    : t('الشروط والأحكام', 'Terms & Conditions')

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

            {/* Back & related links */}
            <div className="pt-8 border-t border-outline-variant flex flex-wrap items-center gap-4">
              <Link href="/"
                className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                {t('الرئيسية', 'Home')}
              </Link>
              <Link href="/privacy"
                className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary transition-colors">
                {t('سياسة الخصوصية', 'Privacy Policy')}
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
