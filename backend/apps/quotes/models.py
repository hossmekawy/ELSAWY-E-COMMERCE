from django.db import models
from apps.products.models import Product


class QuoteRequest(models.Model):
    STATUS_CHOICES = [
        ('new', 'جديد'),
        ('reviewed', 'تمت المراجعة'),
        ('responded', 'تم الرد'),
        ('converted', 'تحول لطلب'),
        ('rejected', 'مرفوض'),
    ]

    full_name = models.CharField(max_length=300, verbose_name='الاسم الكامل')
    company_name = models.CharField(max_length=300, blank=True, verbose_name='اسم الشركة')
    phone = models.CharField(max_length=20, verbose_name='رقم الهاتف')
    email = models.EmailField(verbose_name='البريد الإلكتروني')
    product = models.ForeignKey(
        Product, on_delete=models.SET_NULL, null=True, blank=True, verbose_name='المنتج'
    )
    product_description = models.TextField(blank=True, verbose_name='وصف المنتج المطلوب')
    quantity = models.PositiveIntegerField(default=1, verbose_name='الكمية')
    notes = models.TextField(blank=True, verbose_name='ملاحظات')
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='new', verbose_name='الحالة'
    )
    admin_response = models.TextField(blank=True, verbose_name='رد الإدارة')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الطلب')

    def __str__(self):
        return f'عرض سعر - {self.full_name} ({self.get_status_display()})'

    class Meta:
        verbose_name = 'طلب عرض سعر'
        verbose_name_plural = 'طلبات عروض الأسعار'
        ordering = ['-created_at']
