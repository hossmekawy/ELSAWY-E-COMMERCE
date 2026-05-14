from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    phone = models.CharField(max_length=20, blank=True, verbose_name='رقم الهاتف')
    address = models.TextField(blank=True, verbose_name='العنوان')
    is_business_customer = models.BooleanField(default=False, verbose_name='عميل شركة')
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True, verbose_name='الصورة الشخصية')

    def __str__(self):
        return self.get_full_name() or self.username

    class Meta:
        verbose_name = 'مستخدم'
        verbose_name_plural = 'المستخدمون'
