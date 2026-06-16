from django.db import models
from django.conf import settings


def detect_device(user_agent: str) -> str:
    if not user_agent:
        return 'desktop'
    ua = user_agent.lower()
    if any(m in ua for m in ['iphone', 'android', 'mobile', 'blackberry', 'opera mini', 'windows phone']):
        return 'mobile'
    if any(t in ua for t in ['ipad', 'tablet', 'kindle', 'playbook', 'silk']):
        return 'tablet'
    return 'desktop'


def classify_source(referrer: str) -> str:
    if not referrer:
        return 'مباشر'
    r = referrer.lower()
    if 'google' in r:
        return 'Google'
    if 'facebook' in r or 'fb.com' in r or 'fb.me' in r:
        return 'Facebook'
    if 'instagram' in r:
        return 'Instagram'
    if 'youtube' in r or 'youtu.be' in r:
        return 'YouTube'
    if 'tiktok' in r:
        return 'TikTok'
    if 'twitter' in r or 'x.com' in r:
        return 'Twitter/X'
    if 'whatsapp' in r or 'wa.me' in r:
        return 'WhatsApp'
    if 'bing' in r:
        return 'Bing'
    if 'yahoo' in r:
        return 'Yahoo'
    from urllib.parse import urlparse
    try:
        domain = urlparse(referrer).netloc.replace('www.', '')
        return domain or 'أخرى'
    except Exception:
        return 'أخرى'


def classify_page(page_url: str) -> str:
    url = page_url.lower().split('?')[0].rstrip('/')
    if url == '' or url == '/':
        return 'home'
    if '/products/' in url and url != '/products':
        return 'product'
    if url == '/products':
        return 'products_list'
    if '/categories/' in url and url != '/categories':
        return 'category'
    if url == '/categories':
        return 'categories_list'
    if '/cart' in url:
        return 'cart'
    if '/checkout' in url:
        return 'checkout'
    if '/search' in url:
        return 'search'
    if '/auth/' in url:
        return 'auth'
    if '/account' in url:
        return 'account'
    if '/services' in url:
        return 'services'
    if '/spare-parts' in url:
        return 'spare_parts'
    if '/quote' in url:
        return 'quote'
    if '/about' in url:
        return 'about'
    if '/contact' in url:
        return 'contact'
    return 'other'


class PageView(models.Model):
    session_id = models.CharField(max_length=64, db_index=True, verbose_name='معرف الجلسة')
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='page_views', verbose_name='المستخدم'
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True, verbose_name='عنوان IP')
    page_url = models.CharField(max_length=500, verbose_name='رابط الصفحة')
    page_type = models.CharField(max_length=50, db_index=True, verbose_name='نوع الصفحة')
    referrer = models.CharField(max_length=500, blank=True, default='', verbose_name='المصدر')
    source = models.CharField(max_length=100, blank=True, default='', db_index=True, verbose_name='مصدر الزيارة')
    user_agent = models.TextField(blank=True, default='', verbose_name='معلومات المتصفح')
    device_type = models.CharField(max_length=20, db_index=True, verbose_name='نوع الجهاز')
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='وقت الزيارة')

    class Meta:
        verbose_name = 'مشاهدة صفحة'
        verbose_name_plural = 'مشاهدات الصفحات'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['timestamp', 'page_type']),
            models.Index(fields=['session_id', 'timestamp']),
        ]

    def __str__(self):
        return f'{self.page_url} — {self.timestamp:%Y-%m-%d %H:%M}'


class ProductView(models.Model):
    session_id = models.CharField(max_length=64, db_index=True, verbose_name='معرف الجلسة')
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='product_views', verbose_name='المستخدم'
    )
    product = models.ForeignKey(
        'products.Product', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='views', verbose_name='المنتج'
    )
    product_name = models.CharField(max_length=500, blank=True, default='', verbose_name='اسم المنتج')
    ip_address = models.GenericIPAddressField(null=True, blank=True, verbose_name='عنوان IP')
    device_type = models.CharField(max_length=20, blank=True, default='', verbose_name='نوع الجهاز')
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='وقت المشاهدة')

    class Meta:
        verbose_name = 'مشاهدة منتج'
        verbose_name_plural = 'مشاهدات المنتجات'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['product', 'timestamp']),
        ]

    def __str__(self):
        return f'{self.product_name} — {self.timestamp:%Y-%m-%d %H:%M}'


class CartEvent(models.Model):
    EVENT_CHOICES = [
        ('add', 'أُضيف للسلة'),
        ('remove', 'أُزيل من السلة'),
        ('checkout_start', 'بدأ الدفع'),
        ('checkout_complete', 'أكمل الطلب'),
    ]

    session_id = models.CharField(max_length=64, db_index=True, verbose_name='معرف الجلسة')
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='cart_events', verbose_name='المستخدم'
    )
    event_type = models.CharField(max_length=20, choices=EVENT_CHOICES, db_index=True, verbose_name='نوع الحدث')
    product = models.ForeignKey(
        'products.Product', on_delete=models.SET_NULL,
        null=True, blank=True, verbose_name='المنتج'
    )
    product_name = models.CharField(max_length=500, blank=True, default='', verbose_name='اسم المنتج')
    cart_value = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True, verbose_name='قيمة السلة')
    ip_address = models.GenericIPAddressField(null=True, blank=True, verbose_name='عنوان IP')
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='وقت الحدث')

    class Meta:
        verbose_name = 'حدث سلة'
        verbose_name_plural = 'أحداث السلة'
        ordering = ['-timestamp']

    def __str__(self):
        return f'{self.get_event_type_display()} — {self.session_id[:8]} — {self.timestamp:%Y-%m-%d %H:%M}'
