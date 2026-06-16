from django.db import models
from django.utils.text import slugify
import uuid


class ProductionLine(models.Model):
    name_ar = models.CharField(max_length=200)
    name_en = models.CharField(max_length=200)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    description_ar = models.TextField(blank=True)
    description_en = models.TextField(blank=True)
    cover_image = models.URLField(blank=True)
    is_published = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order', 'name_ar']

    def __str__(self):
        return self.name_ar

    def _unique_slug(self, base):
        slug = slugify(base, allow_unicode=False) or 'line'
        if not ProductionLine.objects.filter(slug=slug).exclude(pk=self.pk).exists():
            return slug
        return f'{slug}-{uuid.uuid4().hex[:6]}'

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self._unique_slug(self.name_en or self.name_ar)
        super().save(*args, **kwargs)


STAGE_CHOICES = [
    ('cutting', 'قص'),
    ('sewing', 'خياطة'),
    ('finishing', 'تشطيب'),
    ('ironing', 'كي'),
    ('packing', 'تعبئة'),
    ('other', 'أخرى'),
]


class ProductionLineMachine(models.Model):
    production_line = models.ForeignKey(
        ProductionLine, on_delete=models.CASCADE, related_name='machines'
    )
    product = models.ForeignKey(
        'products.Product', on_delete=models.CASCADE, related_name='production_line_roles'
    )
    role_ar = models.CharField(max_length=300, blank=True)
    role_en = models.CharField(max_length=300, blank=True)
    stage = models.CharField(max_length=20, choices=STAGE_CHOICES, default='sewing')
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']
        unique_together = [('production_line', 'product')]

    def __str__(self):
        return f'{self.production_line.name_ar} — {self.product.name_ar}'
