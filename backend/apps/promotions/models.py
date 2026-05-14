from django.db import models
from django.utils import timezone


class Coupon(models.Model):
    DISCOUNT_TYPE_CHOICES = [
        ('percentage', 'نسبة مئوية'),
        ('fixed', 'مبلغ ثابت'),
    ]

    code = models.CharField(max_length=50, unique=True, verbose_name='كود الخصم')
    discount_type = models.CharField(
        max_length=10, choices=DISCOUNT_TYPE_CHOICES, default='percentage', verbose_name='نوع الخصم'
    )
    discount_value = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='قيمة الخصم')
    min_order_value = models.DecimalField(
        max_digits=12, decimal_places=2, default=0, verbose_name='الحد الأدنى للطلب'
    )
    max_uses = models.PositiveIntegerField(default=0, verbose_name='الحد الأقصى للاستخدام (0 = غير محدود)')
    used_count = models.PositiveIntegerField(default=0, verbose_name='عدد مرات الاستخدام')
    is_active = models.BooleanField(default=True, verbose_name='مفعل')
    valid_from = models.DateTimeField(default=timezone.now, verbose_name='صالح من')
    valid_until = models.DateTimeField(null=True, blank=True, verbose_name='صالح حتى')

    def __str__(self):
        return self.code

    def is_valid(self, order_value=0):
        now = timezone.now()
        if not self.is_active:
            return False
        if self.valid_until and now > self.valid_until:
            return False
        if now < self.valid_from:
            return False
        if self.max_uses > 0 and self.used_count >= self.max_uses:
            return False
        if order_value < self.min_order_value:
            return False
        return True

    class Meta:
        verbose_name = 'كوبون خصم'
        verbose_name_plural = 'كوبونات الخصم'
