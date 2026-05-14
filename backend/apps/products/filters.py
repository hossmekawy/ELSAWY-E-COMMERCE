import django_filters
from .models import Product


class ProductFilter(django_filters.FilterSet):
    min_price = django_filters.NumberFilter(field_name='price', lookup_expr='gte')
    max_price = django_filters.NumberFilter(field_name='price', lookup_expr='lte')
    category_slug = django_filters.CharFilter(field_name='category__slug', lookup_expr='exact')
    brand_slug = django_filters.CharFilter(field_name='brand__slug', lookup_expr='exact')

    class Meta:
        model = Product
        fields = ['category', 'brand', 'is_featured', 'is_new_arrival', 'is_active',
                  'min_price', 'max_price', 'category_slug', 'brand_slug']
