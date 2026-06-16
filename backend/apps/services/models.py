from django.db import models
from django.conf import settings
from apps.products.models import Product


class ServiceRequest(models.Model):
    STATUS_CHOICES = [
        ('new', 'جديد'),
        ('assigned', 'تم التعيين'),
        ('in_progress', 'قيد التنفيذ'),
        ('resolved', 'تم الحل'),
        ('closed', 'مغلق'),
    ]

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='service_requests', verbose_name='العميل'
    )
    full_name = models.CharField(max_length=300, verbose_name='الاسم الكامل')
    phone = models.CharField(max_length=20, verbose_name='رقم الهاتف')
    product = models.ForeignKey(
        Product, on_delete=models.SET_NULL, null=True, blank=True, verbose_name='المنتج'
    )
    machine_model = models.CharField(max_length=300, blank=True, verbose_name='موديل الماكينة')
    issue_description = models.TextField(verbose_name='وصف المشكلة')
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='new', verbose_name='الحالة'
    )
    assigned_technician = models.CharField(max_length=300, blank=True, verbose_name='الفني المعين')
    scheduled_date = models.DateField(null=True, blank=True, verbose_name='تاريخ الزيارة المجدولة')
    resolution_notes = models.TextField(blank=True, verbose_name='ملاحظات الحل')
    service_cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, verbose_name='تكلفة الصيانة (EGP)')
    warranty_valid = models.BooleanField(default=False, verbose_name='الضمان ساري')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الطلب')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='تاريخ التحديث')

    def __str__(self):
        return f'خدمة - {self.full_name} ({self.get_status_display()})'

    class Meta:
        verbose_name = 'طلب صيانة'
        verbose_name_plural = 'طلبات الصيانة'
        ordering = ['-created_at']


class Warranty(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name='warranties', verbose_name='المنتج'
    )
    order = models.ForeignKey(
        'orders.Order', on_delete=models.SET_NULL, null=True, blank=True, verbose_name='الطلب'
    )
    serial_number = models.CharField(max_length=200, verbose_name='الرقم التسلسلي')
    purchase_date = models.DateField(verbose_name='تاريخ الشراء')
    expiry_date = models.DateField(verbose_name='تاريخ انتهاء الضمان')
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='warranties', verbose_name='العميل'
    )

    def __str__(self):
        return f'ضمان {self.serial_number} - {self.product.name_ar}'

    class Meta:
        verbose_name = 'ضمان'
        verbose_name_plural = 'الضمانات'
