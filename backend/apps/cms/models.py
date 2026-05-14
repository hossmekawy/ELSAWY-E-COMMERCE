from django.db import models


class Banner(models.Model):
    POSITION_CHOICES = [
        ('hero', 'بانر رئيسي'),
        ('secondary', 'بانر ثانوي'),
        ('popup', 'نافذة منبثقة'),
    ]

    title = models.CharField(max_length=300, verbose_name='العنوان')
    image = models.ImageField(upload_to='banners/', verbose_name='الصورة')
    link_url = models.CharField(max_length=500, blank=True, verbose_name='رابط التوجيه')
    position = models.CharField(
        max_length=20, choices=POSITION_CHOICES, default='hero', verbose_name='الموضع'
    )
    is_active = models.BooleanField(default=True, verbose_name='مفعل')
    order = models.PositiveIntegerField(default=0, verbose_name='الترتيب')
    starts_at = models.DateTimeField(null=True, blank=True, verbose_name='يبدأ من')
    ends_at = models.DateTimeField(null=True, blank=True, verbose_name='ينتهي في')

    def __str__(self):
        return self.title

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

    slug = models.CharField(
        max_length=50, choices=SLUG_CHOICES, unique=True, verbose_name='المعرف'
    )
    title_ar = models.CharField(max_length=300, verbose_name='العنوان بالعربية')
    title_en = models.CharField(max_length=300, verbose_name='العنوان بالإنجليزية')
    content_ar = models.TextField(verbose_name='المحتوى بالعربية')
    content_en = models.TextField(blank=True, verbose_name='المحتوى بالإنجليزية')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='تاريخ التحديث')

    def __str__(self):
        return self.title_ar

    class Meta:
        verbose_name = 'صفحة ثابتة'
        verbose_name_plural = 'الصفحات الثابتة'
