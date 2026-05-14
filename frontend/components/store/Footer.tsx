import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">م</span>
              </div>
              <div>
                <div className="font-bold text-white text-base">مجموعة الصاوي</div>
                <div className="text-xs text-gray-400">للماكينات الصناعية</div>
              </div>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">
              متخصصون في بيع وصيانة ماكينات الخياطة والتطريز والقص الصناعية منذ 1990.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-white font-bold mb-4">روابط سريعة</h3>
            <ul className="space-y-2">
              {[
                { href: '/products', label: 'المنتجات' },
                { href: '/spare-parts', label: 'قطع الغيار' },
                { href: '/services', label: 'الصيانة' },
                { href: '/quote', label: 'طلب عرض سعر' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-white font-bold mb-4">الدعم</h3>
            <ul className="space-y-2">
              {[
                { href: '/about', label: 'من نحن' },
                { href: '/contact', label: 'تواصل معنا' },
                { href: '/terms', label: 'الشروط والأحكام' },
                { href: '/privacy', label: 'سياسة الخصوصية' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-bold mb-4">تواصل معنا</h3>
            <div className="space-y-2 text-sm">
              <p>📞 01234567890</p>
              <p>📧 info@elsawy.com</p>
              <p>📍 القاهرة، مصر</p>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-gray-700 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} مجموعة الصاوي. جميع الحقوق محفوظة.
        </div>
      </div>
    </footer>
  )
}
