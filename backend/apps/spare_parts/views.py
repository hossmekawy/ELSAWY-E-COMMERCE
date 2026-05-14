from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAdminUser
from django_filters.rest_framework import DjangoFilterBackend
from .models import SparePart
from .serializers import SparePartSerializer
import django_filters


class SparePartFilter(django_filters.FilterSet):
    compatible_with = django_filters.CharFilter(
        field_name='compatible_products__slug', lookup_expr='exact'
    )

    class Meta:
        model = SparePart
        fields = ['brand', 'is_active', 'compatible_with']


class SparePartListView(generics.ListAPIView):
    queryset = SparePart.objects.filter(is_active=True)
    serializer_class = SparePartSerializer
    permission_classes = [AllowAny]
    filterset_class = SparePartFilter
    search_fields = ['name_ar', 'name_en', 'sku']


class SparePartDetailView(generics.RetrieveAPIView):
    queryset = SparePart.objects.filter(is_active=True)
    serializer_class = SparePartSerializer
    permission_classes = [AllowAny]


class AdminSparePartView(generics.ListCreateAPIView):
    queryset = SparePart.objects.all()
    serializer_class = SparePartSerializer
    permission_classes = [IsAdminUser]


class AdminSparePartDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = SparePart.objects.all()
    serializer_class = SparePartSerializer
    permission_classes = [IsAdminUser]
