'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { useSiteSettings, useLocations, useSocialMedia } from '@/lib/hooks/useProducts'
import { toWhatsAppLink } from '@/lib/utils/whatsapp'
import { cld } from '@/lib/utils/cloudinary'
import GuaranteeBadge from '@/components/GuaranteeBadge'

const QUICK_LINKS = [
  { href: '/products',    ar: 'المنتجات',      en: 'Products' },
  { href: '/categories',  ar: 'الفئات',        en: 'Categories' },
  { href: '/spare-parts', ar: 'قطع الغيار',    en: 'Spare Parts' },
  { href: '/services',    ar: 'الصيانة',       en: 'Maintenance' },
  { href: '/quote',       ar: 'طلب عرض سعر',  en: 'Request Quote' },
]

const SUPPORT_LINKS = [
  { href: '/about',   ar: 'من نحن',           en: 'About Us' },
  { href: '/contact', ar: 'تواصل معنا',       en: 'Contact Us' },
  { href: '/terms',   ar: 'الشروط والأحكام',  en: 'Terms & Conditions' },
  { href: '/privacy', ar: 'سياسة الخصوصية',  en: 'Privacy Policy' },
]

const SOCIAL_ICONS: Record<string, React.ReactNode> = {
  facebook: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>,
  instagram: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>,
  youtube: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.495 6.205a3.007 3.007 0 00-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 00.527 6.205a31.247 31.247 0 00-.522 5.805 31.247 31.247 0 00.522 5.783 3.007 3.007 0 002.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 002.088-2.088 31.247 31.247 0 00.5-5.783 31.247 31.247 0 00-.5-5.805zM9.609 15.601V8.408l6.264 3.602z"/></svg>,
  tiktok: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.87a8.18 8.18 0 004.78 1.52V7a4.85 4.85 0 01-1.01-.31z"/></svg>,
  twitter: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
  linkedin: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>,
  whatsapp: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>,
  telegram: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>,
  snapchat: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.318.957-.09.304.015.599.314.973l.003.005c.063.083 1.258 1.468 3.532 1.987.135.030.247.149.247.33 0 .015 0 .015-.015.03-.015.271-.787.524-1.874.75-.12.03-.18.135-.21.24-.075.329-.135.72-.179 1.064-.03.194-.149.33-.403.33h-.045c-.135 0-.254-.045-.449-.09-.255-.059-.6-.135-1.093-.135-.45 0-.673.03-.882.09-.388.12-.748.479-1.258.912-1.004.863-2.519 1.9-5.048 1.9h-.12c-2.529 0-4.044-1.037-5.053-1.9-.51-.433-.869-.792-1.258-.912-.209-.06-.435-.09-.882-.09-.495 0-.838.076-1.094.135-.194.045-.314.09-.449.09h-.044c-.254 0-.373-.136-.404-.33-.044-.344-.103-.735-.18-1.064-.029-.105-.09-.21-.209-.24-1.087-.226-1.858-.479-1.873-.75 0-.015-.015-.015-.015-.03 0-.18.112-.3.248-.33 2.272-.519 3.466-1.904 3.53-1.987l.004-.005c.3-.374.404-.669.314-.973-.18-.598-.868-.822-1.318-.957-.136-.044-.255-.09-.345-.119-1.35-.54-1.348-1.049-.976-1.383.15-.135.36-.21.585-.21.12 0 .24.015.345.045.42.195.787.3 1.08.3.256 0 .406-.08.481-.105l-.031-.51c-.103-1.628-.229-3.654.3-4.847C7.447 1.069 10.804.793 11.794.793h.412z"/></svg>,
  threads: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.skateboard-.5-1.02-.743-1.82-.788-1.07-.06-2.087.286-2.563.883a1.563 1.563 0 0 1-1.188.558c-.456 0-.886-.19-1.18-.527-.569-.648-.498-1.658.16-2.27 1.09-1.017 2.735-1.556 4.626-1.556.09 0 .183.002.274.006 1.657.074 2.97.545 3.906 1.4 1.023.933 1.553 2.245 1.662 4.025.094.036.185.073.274.112a6.638 6.638 0 0 1 2.98 2.753c.883 1.813.903 4.293-.706 5.876C17.527 23.165 15.213 24 12.186 24zm-.962-8.558c-.08 0-.162.004-.24.008-1.463.083-2.141.726-2.108 1.372.027.525.405.967 1.053 1.384.592.384 1.358.553 2.143.51 1.051-.057 1.869-.432 2.432-1.116.42-.524.678-1.254.768-2.175a11.484 11.484 0 0 0-2.521-.017 6.35 6.35 0 0 0-1.527.034z"/></svg>,
  pinterest: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z"/></svg>,
}

function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  if (!href) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
      className="w-9 h-9 rounded bg-surface-container hover:bg-primary-container/20 border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-primary transition-all">
      {children}
    </a>
  )
}

export default function Footer() {
  const { data: settings } = useSiteSettings()
  const { data: locations = [] } = useLocations()
  const { data: socials = [] } = useSocialMedia()
  const { t, lang } = useLanguage()
  const logoUrl = settings?.logo || null

  const footerDesc = lang === 'ar' ? settings?.footer_desc_ar : (settings?.footer_desc_en || settings?.footer_desc_ar)

  const hasLocations = locations.length > 0
  const hasSocials = socials.length > 0

  const fallbackWhatsapp = !hasSocials && settings?.whatsapp
    ? toWhatsAppLink(settings.whatsapp)
    : null

  return (
    <footer className="bg-on-surface text-white/70 mt-0">
      <div className="h-1 bg-primary-container" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 items-start">

          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="inline-block mb-5">
              {logoUrl ? (
                <Image src={cld(logoUrl, 'f_auto,q_auto,w_280')} alt="Logo" width={140} height={50} className="object-contain max-h-12 w-auto brightness-200" unoptimized={logoUrl.startsWith('data:')} />
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary rounded flex items-center justify-center">
                    <span className="text-white font-bold text-lg">م</span>
                  </div>
                  <div>
                    <div className="font-bold text-white text-base leading-tight">محمد الصاوي</div>
                    <div className="text-[11px] text-white/40">للماكينات الصناعية</div>
                  </div>
                </div>
              )}
            </Link>
            <p className="text-sm text-white/50 leading-relaxed mb-6">
              {footerDesc || t(
                'متخصصون في بيع وصيانة ماكينات الخياطة والتطريز والقص الصناعية منذ ١٩٩٠.',
                'Specialized in selling and maintaining industrial sewing, embroidery and cutting machines since 1990.'
              )}
            </p>

            {/* Social media — dynamic or fallback */}
            <div className="flex flex-wrap gap-2">
              {hasSocials ? (
                socials.map((s: { id: number; platform: string; url: string }) => (
                  <SocialLink key={s.id} href={s.url} label={s.platform}>
                    {SOCIAL_ICONS[s.platform] ?? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>
                    )}
                  </SocialLink>
                ))
              ) : (
                <>
                  <SocialLink href={settings?.facebook_url || ''} label="Facebook">{SOCIAL_ICONS.facebook}</SocialLink>
                  <SocialLink href={settings?.instagram_url || ''} label="Instagram">{SOCIAL_ICONS.instagram}</SocialLink>
                  <SocialLink href={settings?.youtube_url || ''} label="YouTube">{SOCIAL_ICONS.youtube}</SocialLink>
                  {fallbackWhatsapp && (
                    <SocialLink href={fallbackWhatsapp} label="WhatsApp">{SOCIAL_ICONS.whatsapp}</SocialLink>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-white font-semibold mb-5 text-sm">{t('روابط سريعة', 'Quick Links')}</h3>
            <ul className="space-y-3">
              {QUICK_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-white/50 hover:text-white transition-colors flex items-center gap-2 group">
                    <span className="w-1 h-1 rounded-full bg-primary-container flex-shrink-0" />
                    {t(l.ar, l.en)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-white font-semibold mb-5 text-sm">{t('الدعم', 'Support')}</h3>
            <ul className="space-y-3">
              {SUPPORT_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-white/50 hover:text-white transition-colors flex items-center gap-2 group">
                    <span className="w-1 h-1 rounded-full bg-primary-container flex-shrink-0" />
                    {t(l.ar, l.en)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Locations or fallback contact */}
          <div>
            <h3 className="text-white font-semibold mb-5 text-sm">{t('تواصل معنا', 'Contact Us')}</h3>

            {hasLocations ? (
              <div className="space-y-5">
                {locations.map((loc: {
                  id: number; name_ar: string; name_en: string;
                  address_ar: string; address_en: string;
                  phone: string; working_hours_ar: string; working_hours_en: string;
                  map_url: string;
                }) => {
                  const locName = lang === 'ar' ? loc.name_ar : (loc.name_en || loc.name_ar)
                  const locAddr = lang === 'ar' ? loc.address_ar : (loc.address_en || loc.address_ar)
                  const locHours = lang === 'ar' ? loc.working_hours_ar : (loc.working_hours_en || loc.working_hours_ar)
                  return (
                    <div key={loc.id} className="border-s-2 border-primary-container/50 ps-3 space-y-1">
                      <p className="text-xs font-semibold text-white/80">{locName}</p>
                      {locAddr && <p className="text-xs text-white/50 leading-relaxed">{locAddr}</p>}
                      {loc.phone && (
                        <a href={`tel:${loc.phone}`} className="text-xs text-white/50 hover:text-white transition-colors block">
                          {loc.phone}
                        </a>
                      )}
                      {locHours && <p className="text-[11px] text-white/35">{locHours}</p>}
                      {loc.map_url && (
                        <a href={loc.map_url} target="_blank" rel="noopener noreferrer"
                          className="text-[11px] text-primary-container/70 hover:text-primary-container transition-colors">
                          {t('عرض على الخريطة', 'View on map')}
                        </a>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {(settings?.phone || settings?.whatsapp) && (
                  <a href={`tel:${settings?.phone || settings?.whatsapp}`} className="flex items-start gap-3 group">
                    <div className="w-8 h-8 rounded bg-white/5 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                      <svg className="w-4 h-4 text-primary-container" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                    </div>
                    <div>
                      <p className="text-xs text-white/30 mb-0.5">{t('هاتف', 'Phone')}</p>
                      <p className="text-sm text-white/70 group-hover:text-white transition-colors">{settings?.phone || settings?.whatsapp}</p>
                    </div>
                  </a>
                )}
                {settings?.email && (
                  <a href={`mailto:${settings.email}`} className="flex items-start gap-3 group">
                    <div className="w-8 h-8 rounded bg-white/5 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                      <svg className="w-4 h-4 text-primary-container" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    </div>
                    <div>
                      <p className="text-xs text-white/30 mb-0.5">{t('البريد', 'Email')}</p>
                      <p className="text-sm text-white/70 group-hover:text-white transition-colors">{settings.email}</p>
                    </div>
                  </a>
                )}
                {(settings?.address_ar || settings?.address_en) && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded bg-white/5 flex items-center justify-center flex-shrink-0">
                      <svg className="w-4 h-4 text-primary-container" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    </div>
                    <div>
                      <p className="text-xs text-white/30 mb-0.5">{t('العنوان', 'Address')}</p>
                      <p className="text-sm text-white/60 leading-relaxed">
                        {lang === 'ar' ? settings?.address_ar : (settings?.address_en || settings?.address_ar)}
                      </p>
                    </div>
                  </div>
                )}
                {!settings?.phone && !settings?.email && !settings?.address_ar && (
                  <div className="space-y-2 text-sm text-white/50">
                    <p>📞 01234567890</p>
                    <p>📧 info@elsawy.com</p>
                    <p>📍 {t('القاهرة، مصر', 'Cairo, Egypt')}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Copyright + links — below badge on mobile, left on desktop */}
            <div className="flex flex-col items-center sm:items-start gap-2 order-2 sm:order-1">
              <p className="text-xs text-white/30">
                © {new Date().getFullYear()} {t('محمد الصاوي. جميع الحقوق محفوظة.', 'Elsawy Group. All rights reserved.')}
              </p>
              <div className="flex items-center gap-4 text-xs">
                <Link href="/terms" className="text-white/30 hover:text-white/60 transition-colors">{t('الشروط', 'Terms')}</Link>
                <Link href="/privacy" className="text-white/30 hover:text-white/60 transition-colors">{t('الخصوصية', 'Privacy')}</Link>
              </div>
            </div>

            {/* Guarantee badge — centered on mobile (order-1), right on desktop (order-2) */}
            <div className="order-1 sm:order-2">
              <GuaranteeBadge size={80} />
            </div>
          </div>

          {/* Powered by attribution */}
          <div className="mt-4 text-center">
            <a
              href="https://qodix.tech"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-white/20 hover:text-white/40 transition-colors"
            >
              Powered by Qodix
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
