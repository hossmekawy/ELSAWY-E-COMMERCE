from django.db import models


class Popup(models.Model):
    """
    نافذة منبثقة ذكية — Smart Popup Modal
    يمكن للأدمن تصميمها بالكامل: خلفية، عداد، أزرار، استهداف صفحات، جدولة.
    """
    BACKGROUND_CHOICES = [
        ('color',    'لون صلب'),
        ('gradient', 'تدرج لوني'),
        ('image',    'صورة خلفية'),
    ]
    TRIGGER_CHOICES = [
        ('immediate', 'فوري عند تحميل الصفحة'),
        ('delay',     'بعد تأخير زمني'),
    ]

    # ── Internal ──────────────────────────────────────────────────────────────
    name = models.CharField(max_length=200, verbose_name='اسم داخلي')
    is_active = models.BooleanField(default=True, verbose_name='مفعّل')
    priority = models.PositiveIntegerField(default=0, verbose_name='الأولوية (الأعلى أولاً)')
    starts_at = models.DateTimeField(null=True, blank=True, verbose_name='يبدأ من')
    ends_at = models.DateTimeField(null=True, blank=True, verbose_name='ينتهي في')
    created_at = models.DateTimeField(auto_now_add=True)

    # ── Content (bilingual) ───────────────────────────────────────────────────
    title_ar = models.CharField(max_length=300, blank=True, default='', verbose_name='العنوان بالعربية')
    title_en = models.CharField(max_length=300, blank=True, default='', verbose_name='العنوان بالإنجليزية')
    subtitle_ar = models.TextField(blank=True, default='', verbose_name='النص بالعربية')
    subtitle_en = models.TextField(blank=True, default='', verbose_name='النص بالإنجليزية')

    # ── Image (optional overlay above content) ────────────────────────────────
    image = models.TextField(blank=True, default='', verbose_name='صورة العرض')

    # ── Background ────────────────────────────────────────────────────────────
    background_type = models.CharField(
        max_length=20, choices=BACKGROUND_CHOICES, default='color',
        verbose_name='نوع الخلفية'
    )
    bg_color = models.CharField(max_length=100, blank=True, default='#0A2240',
        verbose_name='لون الخلفية (hex)')
    bg_gradient = models.CharField(max_length=500, blank=True, default='',
        verbose_name='تدرج الخلفية (CSS)')
    bg_image = models.TextField(blank=True, default='', verbose_name='صورة الخلفية')
    text_color = models.CharField(max_length=20, blank=True, default='#ffffff',
        verbose_name='لون النص')

    # ── Countdown Timer ───────────────────────────────────────────────────────
    show_timer = models.BooleanField(default=False, verbose_name='عداد تنازلي')
    timer_ends_at = models.DateTimeField(null=True, blank=True, verbose_name='نهاية العداد')
    timer_label_ar = models.CharField(max_length=100, blank=True, default='ينتهي العرض في',
        verbose_name='نص العداد بالعربية')
    timer_label_en = models.CharField(max_length=100, blank=True, default='Offer ends in',
        verbose_name='نص العداد بالإنجليزية')

    # ── Buttons (JSON) ────────────────────────────────────────────────────────
    # Format: [{"text_ar": "...", "text_en": "...", "url": "...", "style": "primary|secondary|outline"}]
    buttons = models.JSONField(default=list, blank=True, verbose_name='الأزرار')

    # ── Linked Coupon (optional) ──────────────────────────────────────────────
    # Store just the code string — avoids FK dependency; admin can link any coupon code
    coupon_code = models.CharField(
        max_length=50, blank=True, default='',
        verbose_name='كود كوبون الخصم المرتبط',
        help_text='اتركه فارغاً إذا لم يكن هناك كوبون. سيظهر في النافذة المنبثقة مع زر نسخ.'
    )

    # ── Trigger & Targeting ───────────────────────────────────────────────────
    trigger_type = models.CharField(
        max_length=20, choices=TRIGGER_CHOICES, default='delay',
        verbose_name='نوع الإطلاق'
    )
    trigger_delay = models.PositiveIntegerField(default=3,
        verbose_name='تأخير الظهور (ثواني)')
    # Empty list = show on all pages; otherwise list of path patterns e.g. ["/", "/products/"]
    show_on_pages = models.JSONField(default=list, blank=True,
        verbose_name='يظهر في صفحات (فارغ = كل الصفحات)')
    show_once_per_session = models.BooleanField(default=True,
        verbose_name='مرة واحدة لكل جلسة')

    class Meta:
        verbose_name = 'نافذة منبثقة'
        verbose_name_plural = 'النوافذ المنبثقة'
        ordering = ['-priority', '-id']

    def __str__(self):
        return self.name


class Banner(models.Model):
    POSITION_CHOICES = [
        ('hero', 'بانر رئيسي'),
        ('secondary', 'بانر ثانوي'),
        ('popup', 'نافذة منبثقة'),
    ]

    title_ar = models.CharField(max_length=300, blank=True, default='', verbose_name='العنوان بالعربية')
    title_en = models.CharField(max_length=300, blank=True, default='')
    subtitle_ar = models.CharField(max_length=500, blank=True, default='')
    subtitle_en = models.CharField(max_length=500, blank=True, default='')
    cta_text_ar = models.CharField(max_length=100, blank=True, default='تصفح المنتجات')
    cta_text_en = models.CharField(max_length=100, blank=True, default='Browse Products')
    image = models.TextField(verbose_name='صورة الكمبيوتر (Desktop)')
    mobile_image = models.TextField(blank=True, default='', verbose_name='صورة الموبايل (Mobile)')
    link_url = models.CharField(max_length=500, blank=True, verbose_name='رابط التوجيه')
    position = models.CharField(
        max_length=20, choices=POSITION_CHOICES, default='hero', verbose_name='الموضع'
    )
    is_active = models.BooleanField(default=True, verbose_name='مفعل')
    order = models.PositiveIntegerField(default=0, verbose_name='الترتيب')
    starts_at = models.DateTimeField(null=True, blank=True, verbose_name='يبدأ من')
    ends_at = models.DateTimeField(null=True, blank=True, verbose_name='ينتهي في')

    def __str__(self):
        return self.title_ar or self.title_en or f'Banner #{self.id}'

    class Meta:
        verbose_name = 'بانر'
        verbose_name_plural = 'البانرات'
        ordering = ['order']


class StaticPage(models.Model):
    SLUG_CHOICES = [
        ('about', 'من نحن'),
        ('contact', 'تواصل معنا'),
        ('terms', 'الشروط والأحكام'),
        ('privacy', 'سياسة الخصوصية'),
    ]

    slug = models.CharField(max_length=50, choices=SLUG_CHOICES, unique=True, verbose_name='المعرف')
    title_ar = models.CharField(max_length=300, verbose_name='العنوان بالعربية')
    title_en = models.CharField(max_length=300, verbose_name='العنوان بالإنجليزية')
    content_ar = models.TextField(verbose_name='المحتوى بالعربية')
    content_en = models.TextField(blank=True, verbose_name='المحتوى بالإنجليزية')
    hero_image = models.TextField(blank=True, default='', verbose_name='صورة الغلاف')
    images = models.JSONField(default=list, blank=True, verbose_name='الصور')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='تاريخ التحديث')

    def __str__(self):
        return self.title_ar

    class Meta:
        verbose_name = 'صفحة ثابتة'
        verbose_name_plural = 'الصفحات الثابتة'


class SiteSettings(models.Model):
    announcement_ar = models.CharField(max_length=300, blank=True,
        default='محمد الصاوي — متخصصون في ماكينات الخياطة والتطريز والقص الصناعية')
    announcement_en = models.CharField(max_length=300, blank=True,
        default='Elsawy Group — Industrial Sewing, Embroidery & Cutting Machines')
    phone = models.CharField(max_length=30, blank=True, default='')
    whatsapp = models.CharField(max_length=30, blank=True, default='')
    email = models.CharField(max_length=100, blank=True, default='')
    address_ar = models.CharField(max_length=300, blank=True, default='')
    address_en = models.CharField(max_length=300, blank=True, default='')
    facebook_url = models.URLField(blank=True, default='')
    instagram_url = models.URLField(blank=True, default='')
    youtube_url = models.URLField(blank=True, default='')
    tiktok_url = models.URLField(blank=True, default='')
    footer_desc_ar = models.TextField(blank=True, default='')
    footer_desc_en = models.TextField(blank=True, default='')
    working_hours_ar = models.CharField(max_length=300, blank=True, default='السبت – الخميس: 9ص – 6م | الجمعة: مغلق')
    working_hours_en = models.CharField(max_length=300, blank=True, default='Sat – Thu: 9AM – 6PM | Friday: Closed')
    stat_years = models.PositiveIntegerField(default=30)
    stat_clients = models.PositiveIntegerField(default=1000)
    stat_products = models.PositiveIntegerField(default=5000)
    stat_branches = models.PositiveIntegerField(default=4)

    # SEO & Open Graph
    site_name_ar = models.CharField(max_length=200, blank=True, default='محمد الصاوي')
    site_name_en = models.CharField(max_length=200, blank=True, default='Elsawy Group')
    seo_title_ar = models.CharField(max_length=200, blank=True,
        default='محمد الصاوي - ماكينات الخياطة والتطريز والقص')
    seo_title_en = models.CharField(max_length=200, blank=True,
        default='Elsawy Group - Industrial Sewing, Embroidery & Cutting Machines')
    seo_description_ar = models.CharField(max_length=500, blank=True,
        default='متخصصون في بيع وصيانة ماكينات الخياطة الصناعية والتطريز والقص وقطع الغيار')
    seo_description_en = models.CharField(max_length=500, blank=True,
        default='Specialists in industrial sewing, embroidery, and cutting machines and spare parts')
    seo_keywords_ar = models.CharField(max_length=500, blank=True,
        default='ماكينات خياطة، ماكينات تطريز، ماكينات قص، قطع غيار، محمد الصاوي')
    seo_keywords_en = models.CharField(max_length=500, blank=True,
        default='sewing machines, embroidery machines, cutting machines, spare parts, Elsawy Group')
    og_image = models.URLField(max_length=1000, blank=True, default='')
    logo = models.TextField(blank=True, default='', verbose_name='شعار الموقع')
    favicon = models.TextField(blank=True, default='', verbose_name='أيقونة الموقع (Favicon)')

    # Marketing / Tracking — Meta Pixel
    meta_pixel_id = models.CharField(max_length=50, blank=True, default='', verbose_name='Meta Pixel ID')
    meta_pixel_enabled = models.BooleanField(default=False, verbose_name='تفعيل Meta Pixel')
    meta_pixel_track_leads = models.BooleanField(default=True, verbose_name='تتبع أحداث Lead (نموذج التواصل وطلب عرض السعر)')
    meta_pixel_track_purchases = models.BooleanField(default=True, verbose_name='تتبع أحداث Purchase (إتمام الطلبات)')

    # Marketing / Tracking — Google Analytics 4
    google_analytics_id = models.CharField(max_length=30, blank=True, default='', verbose_name='Google Analytics Measurement ID (G-XXXXXXXX)')
    google_analytics_enabled = models.BooleanField(default=False, verbose_name='تفعيل Google Analytics')

    # ── Invoice Settings ─────────────────────────────────────────────────────
    invoice_company_name_ar = models.CharField(max_length=200, blank=True, default='محمد الصاوي لماكينات الخياطة', verbose_name='اسم الشركة في الفاتورة (عربي)')
    invoice_company_name_en = models.CharField(max_length=200, blank=True, default='Mohamed Elsawy Sewing Machines', verbose_name='اسم الشركة في الفاتورة (إنجليزي)')
    invoice_commercial_reg = models.CharField(max_length=50, blank=True, default='0.1.961175', verbose_name='السجل التجاري (س.ت)')
    invoice_tax_number = models.CharField(max_length=50, blank=True, default='63-.234-686', verbose_name='الرقم الضريبي (ب.ض)')
    invoice_phone1 = models.CharField(max_length=30, blank=True, default='01019177121', verbose_name='هاتف الفاتورة 1')
    invoice_phone2 = models.CharField(max_length=30, blank=True, default='01040725730', verbose_name='هاتف الفاتورة 2')
    invoice_email = models.CharField(max_length=150, blank=True, default='mohamedelsawyco@gmail.com', verbose_name='بريد الفاتورة')
    invoice_address_ar = models.CharField(max_length=300, blank=True, default='المنصورة: شارع العباسي امام عوض سراج', verbose_name='عنوان الفاتورة (عربي)')
    invoice_address_en = models.CharField(max_length=300, blank=True, default='Mansoura: Al-Abbasi St., opp. Awad Serag', verbose_name='عنوان الفاتورة (إنجليزي)')
    invoice_facebook_name = models.CharField(max_length=150, blank=True, default='محمد الصاوي لماكينات الخياطة', verbose_name='اسم صفحة الفيسبوك')
    invoice_return_policy_ar = models.TextField(blank=True, default='١٤ يوم للمنتج على حالته الأصلية.\n٣٠ يوم في حالة وجود عيب صناعة.\nللتواصل بحماية المستهلك 19588', verbose_name='سياسة الاسترجاع (عربي)')
    invoice_return_policy_en = models.TextField(blank=True, default='14 days if product is in original condition.\n30 days in case of manufacturing defect.\nContact Consumer Protection: 19588', verbose_name='سياسة الاسترجاع (إنجليزي)')
    invoice_footer_note_ar = models.CharField(max_length=300, blank=True, default='شكراً لتعاملكم مع مجموعة الصاوي', verbose_name='ملاحظة سفلية الفاتورة (عربي)')
    invoice_footer_note_en = models.CharField(max_length=300, blank=True, default='Thank you for shopping with Elsawy Group!', verbose_name='ملاحظة سفلية الفاتورة (إنجليزي)')

    class Meta:
        verbose_name = 'إعدادات الموقع'
        verbose_name_plural = 'إعدادات الموقع'

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def get(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class Location(models.Model):
    name_ar = models.CharField(max_length=200, verbose_name='الاسم بالعربية')
    name_en = models.CharField(max_length=200, blank=True, default='', verbose_name='Name (EN)')
    address_ar = models.CharField(max_length=500, verbose_name='العنوان بالعربية')
    address_en = models.CharField(max_length=500, blank=True, default='', verbose_name='Address (EN)')
    phone = models.CharField(max_length=30, blank=True, default='', verbose_name='رقم الهاتف')
    working_hours_ar = models.CharField(max_length=300, blank=True, default='', verbose_name='ساعات العمل (عربي)')
    working_hours_en = models.CharField(max_length=300, blank=True, default='', verbose_name='Working Hours (EN)')
    map_url = models.URLField(max_length=1000, blank=True, default='', verbose_name='رابط الخريطة')
    is_active = models.BooleanField(default=True, verbose_name='مفعّل')
    order = models.PositiveIntegerField(default=0, verbose_name='الترتيب')

    class Meta:
        verbose_name = 'فرع'
        verbose_name_plural = 'الفروع'
        ordering = ['order', 'id']

    def __str__(self):
        return self.name_ar


class SocialMedia(models.Model):
    PLATFORM_CHOICES = [
        ('facebook',  'Facebook'),
        ('instagram', 'Instagram'),
        ('youtube',   'YouTube'),
        ('tiktok',    'TikTok'),
        ('twitter',   'X / Twitter'),
        ('linkedin',  'LinkedIn'),
        ('whatsapp',  'WhatsApp'),
        ('telegram',  'Telegram'),
        ('snapchat',  'Snapchat'),
        ('threads',   'Threads'),
        ('pinterest', 'Pinterest'),
    ]
    platform = models.CharField(max_length=30, choices=PLATFORM_CHOICES, unique=True, verbose_name='المنصة')
    url = models.URLField(max_length=500, verbose_name='الرابط')
    is_active = models.BooleanField(default=True, verbose_name='مفعّل')
    order = models.PositiveIntegerField(default=0, verbose_name='الترتيب')

    class Meta:
        verbose_name = 'رابط تواصل اجتماعي'
        verbose_name_plural = 'روابط التواصل الاجتماعي'
        ordering = ['order', 'id']

    def __str__(self):
        return f'{self.get_platform_display()} — {self.url}'


class AboutPagePhoto(models.Model):
    image = models.TextField(verbose_name='الصورة')
    caption_ar = models.CharField(max_length=300, blank=True, default='', verbose_name='التعليق بالعربية')
    caption_en = models.CharField(max_length=300, blank=True, default='', verbose_name='Caption (EN)')
    order = models.PositiveIntegerField(default=0, verbose_name='الترتيب')
    is_active = models.BooleanField(default=True, verbose_name='مفعّل')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'صورة من نحن'
        verbose_name_plural = 'صور من نحن'
        ordering = ['order', 'id']

    def __str__(self):
        return self.caption_ar or f'Photo #{self.id}'


class ContactMessage(models.Model):
    STATUS_CHOICES = [
        ('new',     'جديد'),
        ('read',    'مقروء'),
        ('replied', 'تم الرد'),
    ]
    name = models.CharField(max_length=200, verbose_name='الاسم')
    email = models.EmailField(verbose_name='البريد الإلكتروني')
    phone = models.CharField(max_length=30, blank=True, default='', verbose_name='رقم الهاتف')
    message = models.TextField(verbose_name='الرسالة')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new', verbose_name='الحالة')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الإرسال')
    ip_address = models.GenericIPAddressField(null=True, blank=True, verbose_name='عنوان IP')

    class Meta:
        verbose_name = 'رسالة تواصل'
        verbose_name_plural = 'رسائل التواصل'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.name} — {self.created_at.strftime("%Y-%m-%d")}'
