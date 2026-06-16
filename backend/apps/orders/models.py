from django.db import models
from django.conf import settings
from apps.products.models import Product
from apps.promotions.models import Coupon


class ShippingZone(models.Model):
    country = models.CharField(max_length=100, verbose_name='الدولة')
    state = models.CharField(max_length=100, verbose_name='المحافظة / الولاية')
    price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='سعر الشحن (EGP)')
    estimated_days = models.CharField(max_length=50, blank=True, default='', verbose_name='مدة التوصيل')
    is_active = models.BooleanField(default=True, verbose_name='مفعل')

    class Meta:
        unique_together = ['country', 'state']
        ordering = ['country', 'state']
        verbose_name = 'منطقة شحن'
        verbose_name_plural = 'مناطق الشحن'

    def __str__(self):
        return f'{self.country} — {self.state}'


class Cart(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        null=True, blank=True, related_name='carts', verbose_name='المستخدم'
    )
    session_key = models.CharField(max_length=100, blank=True, verbose_name='مفتاح الجلسة')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الإنشاء')

    def __str__(self):
        return f'سلة {self.user or self.session_key}'

    class Meta:
        verbose_name = 'سلة التسوق'
        verbose_name_plural = 'سلال التسوق'


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items', verbose_name='السلة')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, verbose_name='المنتج')
    quantity = models.PositiveIntegerField(default=1, verbose_name='الكمية')

    def __str__(self):
        return f'{self.product.name_ar} × {self.quantity}'

    @property
    def subtotal(self):
        return self.product.effective_price * self.quantity

    class Meta:
        verbose_name = 'عنصر السلة'
        verbose_name_plural = 'عناصر السلة'
        unique_together = ['cart', 'product']


class Order(models.Model):
    STATUS_CHOICES = [
        ('pending', 'في الانتظار'),
        ('confirmed', 'مؤكد'),
        ('processing', 'قيد المعالجة'),
        ('shipped', 'تم الشحن'),
        ('delivered', 'تم التسليم'),
        ('cancelled', 'ملغي'),
    ]
    PAYMENT_CHOICES = [
        ('cash_on_delivery', 'الدفع عند الاستلام'),
        ('instapay', 'InstaPay'),
        ('vodafone_cash', 'Vodafone Cash'),
        ('bank_transfer', 'تحويل بنكي'),
        ('other', 'أخرى'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='orders', verbose_name='المستخدم'
    )
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='pending', verbose_name='الحالة'
    )
    payment_method = models.CharField(
        max_length=30, choices=PAYMENT_CHOICES, default='cash_on_delivery', verbose_name='طريقة الدفع'
    )
    shipping_zone = models.ForeignKey(
        ShippingZone, on_delete=models.SET_NULL, null=True, blank=True, verbose_name='منطقة الشحن'
    )
    full_name = models.CharField(max_length=300, verbose_name='الاسم الكامل')
    phone = models.CharField(max_length=20, verbose_name='رقم الهاتف')
    email = models.EmailField(blank=True, default='', verbose_name='البريد الإلكتروني')
    country = models.CharField(max_length=100, default='Egypt', verbose_name='الدولة')
    address = models.TextField(verbose_name='العنوان')
    city = models.CharField(max_length=100, verbose_name='المدينة')
    governorate = models.CharField(max_length=100, verbose_name='المحافظة')
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0, verbose_name='الإجمالي الفرعي')
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name='رسوم الشحن')
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name='مبلغ الخصم')
    total = models.DecimalField(max_digits=12, decimal_places=2, default=0, verbose_name='الإجمالي')
    coupon = models.ForeignKey(
        Coupon, on_delete=models.SET_NULL, null=True, blank=True, verbose_name='كوبون الخصم'
    )
    notes = models.TextField(blank=True, verbose_name='ملاحظات')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='تاريخ الطلب')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='تاريخ التحديث')

    def __str__(self):
        return f'طلب #{self.pk} - {self.full_name}'

    class Meta:
        verbose_name = 'طلب'
        verbose_name_plural = 'الطلبات'
        ordering = ['-created_at']


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items', verbose_name='الطلب')
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, verbose_name='المنتج')
    quantity = models.PositiveIntegerField(verbose_name='الكمية')
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, verbose_name='سعر الوحدة')
    total_price = models.DecimalField(max_digits=12, decimal_places=2, verbose_name='السعر الإجمالي')

    def __str__(self):
        return f'{self.product} × {self.quantity}'

    class Meta:
        verbose_name = 'عنصر الطلب'
        verbose_name_plural = 'عناصر الطلب'
