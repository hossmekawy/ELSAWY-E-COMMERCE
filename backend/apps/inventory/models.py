from django.db import models
from django.conf import settings
from apps.products.models import Product


class StockMovement(models.Model):
    MOVEMENT_TYPE_CHOICES = [
        ('in', 'وارد'),
        ('out', 'صادر'),
        ('adjustment', 'تعديل'),
    ]

    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name='stock_movements', verbose_name='المنتج'
    )
    movement_type = models.CharField(
        max_length=20, choices=MOVEMENT_TYPE_CHOICES, verbose_name='نوع الحركة'
    )
    quantity = models.IntegerField(verbose_name='الكمية')
    reference_note = models.CharField(max_length=500, blank=True, verbose_name='ملاحظة المرجع')
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        verbose_name='بواسطة'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الحركة')

    def __str__(self):
        return f'{self.get_movement_type_display()} - {self.product.name_ar} ({self.quantity})'

    class Meta:
        verbose_name = 'حركة مخزون'
        verbose_name_plural = 'حركات المخزون'
        ordering = ['-created_at']
