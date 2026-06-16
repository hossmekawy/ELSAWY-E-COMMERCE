from django.db import models
from django.utils.text import slugify


class Category(models.Model):
    name_ar = models.CharField(max_length=200, verbose_name='الاسم بالعربية')
    name_en = models.CharField(max_length=200, verbose_name='الاسم بالإنجليزية')
    slug = models.SlugField(max_length=200, unique=True, allow_unicode=False)
    parent = models.ForeignKey(
        'self', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='children', verbose_name='الفئة الرئيسية'
    )
    image = models.URLField(max_length=1000, blank=True, default='', verbose_name='الصورة')
    is_active = models.BooleanField(default=True, verbose_name='مفعل')
    order = models.PositiveIntegerField(default=0, verbose_name='الترتيب')

    def __str__(self):
        return self.name_ar

    class Meta:
        verbose_name = 'فئة'
        verbose_name_plural = 'الفئات'
        ordering = ['order', 'name_ar']


class Brand(models.Model):
    name = models.CharField(max_length=200, verbose_name='الاسم')
    slug = models.SlugField(max_length=200, unique=True)
    logo = models.URLField(max_length=1000, blank=True, default='', verbose_name='الشعار')
    description = models.TextField(blank=True, verbose_name='الوصف')
    is_active = models.BooleanField(default=True, verbose_name='مفعل')

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = 'علامة تجارية'
        verbose_name_plural = 'العلامات التجارية'


class Product(models.Model):
    name_ar = models.CharField(max_length=500, verbose_name='الاسم بالعربية')
    name_en = models.CharField(max_length=500, verbose_name='الاسم بالإنجليزية')
    slug = models.SlugField(max_length=500, unique=True, allow_unicode=False)
    description_ar = models.TextField(blank=True, verbose_name='الوصف بالعربية')
    description_en = models.TextField(blank=True, verbose_name='الوصف بالإنجليزية')
    category = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='products', verbose_name='الفئة'
    )
    brand = models.ForeignKey(
        Brand, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='products', verbose_name='العلامة التجارية'
    )
    sku = models.CharField(max_length=100, unique=True, verbose_name='رمز المنتج')
    price = models.DecimalField(max_digits=12, decimal_places=2, verbose_name='السعر')
    sale_price = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True, verbose_name='سعر الخصم'
    )
    stock = models.PositiveIntegerField(default=0, verbose_name='المخزون')
    is_active = models.BooleanField(default=True, verbose_name='مفعل')
    is_featured = models.BooleanField(default=False, verbose_name='مميز')
    is_new_arrival = models.BooleanField(default=False, verbose_name='وصل حديثاً')
    is_special_offer = models.BooleanField(default=False, verbose_name='عرض خاص')
    main_image = models.URLField(max_length=1000, blank=True, default='', verbose_name='الصورة الرئيسية')
    video_url = models.URLField(max_length=1000, blank=True, default='', verbose_name='رابط الفيديو')
    search_keywords = models.TextField(blank=True, default='', verbose_name='كلمات البحث')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الإضافة')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='تاريخ التحديث')

    def __str__(self):
        return self.name_ar

    @property
    def effective_price(self):
        return self.sale_price if self.sale_price else self.price

    class Meta:
        verbose_name = 'منتج'
        verbose_name_plural = 'المنتجات'
        ordering = ['-created_at']


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name='images', verbose_name='المنتج'
    )
    image = models.URLField(max_length=1000, blank=True, default='', verbose_name='الصورة')
    alt_text = models.CharField(max_length=300, blank=True, verbose_name='النص البديل')
    order = models.PositiveIntegerField(default=0, verbose_name='الترتيب')

    def __str__(self):
        return f'{self.product.name_ar} - صورة {self.order}'

    class Meta:
        verbose_name = 'صورة منتج'
        verbose_name_plural = 'صور المنتجات'
        ordering = ['order']


class ProductSpec(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name='specs', verbose_name='المنتج'
    )
    key_ar = models.CharField(max_length=200, verbose_name='المواصفة بالعربية')
    key_en = models.CharField(max_length=200, blank=True, verbose_name='المواصفة بالإنجليزية')
    value_ar = models.CharField(max_length=500, verbose_name='القيمة بالعربية')
    value_en = models.CharField(max_length=500, blank=True, verbose_name='القيمة بالإنجليزية')
    order = models.PositiveIntegerField(default=0, verbose_name='الترتيب')

    def __str__(self):
        return f'{self.product.name_ar} - {self.key_ar}'

    class Meta:
        verbose_name = 'مواصفة منتج'
        verbose_name_plural = 'مواصفات المنتجات'
        ordering = ['order']
