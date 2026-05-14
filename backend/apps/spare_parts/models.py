from django.db import models
from apps.products.models import Product, Brand


class SparePart(models.Model):
    name_ar = models.CharField(max_length=500, verbose_name='الاسم بالعربية')
    name_en = models.CharField(max_length=500, verbose_name='الاسم بالإنجليزية')
    sku = models.CharField(max_length=100, unique=True, verbose_name='رمز القطعة')
    price = models.DecimalField(max_digits=12, decimal_places=2, verbose_name='السعر')
    stock = models.PositiveIntegerField(default=0, verbose_name='المخزون')
    compatible_products = models.ManyToManyField(
        Product, blank=True, related_name='spare_parts', verbose_name='المنتجات المتوافقة'
    )
    brand = models.ForeignKey(
        Brand, on_delete=models.SET_NULL, null=True, blank=True, verbose_name='العلامة التجارية'
    )
    image = models.ImageField(upload_to='spare_parts/', blank=True, null=True, verbose_name='الصورة')
    description_ar = models.TextField(blank=True, verbose_name='الوصف بالعربية')
    description_en = models.TextField(blank=True, verbose_name='الوصف بالإنجليزية')
    is_active = models.BooleanField(default=True, verbose_name='مفعل')

    def __str__(self):
        return self.name_ar

    class Meta:
        verbose_name = 'قطعة غيار'
        verbose_name_plural = 'قطع الغيار'
