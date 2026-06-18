import re
from functools import reduce
from operator import or_

from rest_framework import generics, filters, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q, Case, When, Value, IntegerField, Sum
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_page
from .models import Category, Brand, Product, ProductImage
from .serializers import (
    CategorySerializer, CategoryListSerializer, BrandSerializer,
    ProductListSerializer, ProductDetailSerializer, ProductWriteSerializer,
    ProductImageSerializer,
)
from .filters import ProductFilter


def smart_search_queryset(queryset, q):
    """
    Smart OR-based token search with relevance ranking.
    - Splits query into tokens
    - A product matches if ANY token is found in ANY searchable field
    - Scores by relevance: exact phrase > starts-with > all-tokens > some-tokens
    - Searches: name_ar, name_en, description_ar, description_en,
                sku, brand name, category name ar/en
    """
    if not q or not q.strip():
        return queryset.none()

    q = q.strip()
    # Tokenise on whitespace / punctuation but keep Arabic intact
    tokens = [t for t in re.split(r'[\s\-_,،]+', q) if len(t) >= 1]
    if not tokens:
        return queryset.none()

    FIELDS = [
        'name_ar', 'name_en',
        'description_ar', 'description_en',
        'sku',
        'brand__name',
        'category__name_ar', 'category__name_en',
        'search_keywords',
    ]

    # Build one Q per token (OR across all fields)
    token_queries = [
        reduce(or_, [Q(**{f'{f}__icontains': tok}) for f in FIELDS])
        for tok in tokens
    ]

    # Match: ANY token (very inclusive)
    any_token_q = reduce(or_, token_queries)

    # Full phrase q for ranking
    phrase_q = reduce(or_, [Q(**{f'{f}__icontains': q}) for f in ['name_ar', 'name_en', 'sku']])

    matched = queryset.filter(any_token_q).distinct()

    # ── Relevance annotation ──────────────────────────────────────
    whens = [
        # 1. Exact name match
        When(Q(name_ar__iexact=q) | Q(name_en__iexact=q),           then=Value(100)),
        # 2. Name starts with full phrase
        When(Q(name_ar__istartswith=q) | Q(name_en__istartswith=q), then=Value(80)),
        # 3. Full phrase anywhere in name
        When(Q(name_ar__icontains=q) | Q(name_en__icontains=q),     then=Value(60)),
        # 4. Exact SKU match
        When(Q(sku__iexact=q),                                        then=Value(55)),
    ]

    # 5. All tokens present in name_ar or name_en (any order)
    if len(tokens) > 1:
        all_in_ar = reduce(lambda a, b: a & b, [Q(name_ar__icontains=t) for t in tokens])
        all_in_en = reduce(lambda a, b: a & b, [Q(name_en__icontains=t) for t in tokens])
        whens.append(When(all_in_ar | all_in_en, then=Value(50)))

    # 6. SKU partial
    whens.append(When(Q(sku__icontains=q), then=Value(45)))

    return (
        matched
        .annotate(relevance=Case(*whens, default=Value(10), output_field=IntegerField()))
        .order_by('-relevance', '-created_at')
    )


@method_decorator(cache_page(60 * 5), name='dispatch')
class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.filter(is_active=True, parent=None).prefetch_related('children')
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]


class CategoryProductsView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        slug = self.kwargs['slug']
        category = Category.objects.get(slug=slug)
        child_ids = list(category.children.values_list('id', flat=True))
        ids = [category.id] + child_ids
        return Product.objects.filter(category__in=ids, is_active=True).prefetch_related('images')


@method_decorator(cache_page(60 * 5), name='dispatch')
class BrandListView(generics.ListAPIView):
    queryset = Brand.objects.filter(is_active=True)
    serializer_class = BrandSerializer
    permission_classes = [AllowAny]


class BrandDetailView(generics.RetrieveAPIView):
    queryset = Brand.objects.filter(is_active=True)
    serializer_class = BrandSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'


class BrandProductsView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        slug = self.kwargs['slug']
        return Product.objects.filter(brand__slug=slug, is_active=True).prefetch_related('images')


class ProductListView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]
    filterset_class = ProductFilter
    filter_backends = [DjangoFilterBackend]

    _ORDER_MAP = {
        'price_asc': 'price',
        'price_desc': '-price',
        'newest': '-created_at',
        'name': 'name_ar',
    }

    def get_queryset(self):
        qs = (Product.objects.filter(is_active=True)
              .select_related('category', 'brand')
              .prefetch_related('images'))
        search = self.request.query_params.get('search', '').strip()
        if search:
            return smart_search_queryset(qs, search)
        ordering = self.request.query_params.get('ordering', '')
        return qs.order_by(self._ORDER_MAP.get(ordering, '-created_at'))


class ProductDetailView(generics.RetrieveAPIView):
    queryset = (Product.objects.filter(is_active=True)
                .select_related('category', 'brand')
                .prefetch_related('images', 'specs'))
    serializer_class = ProductDetailSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'


class FeaturedProductsView(generics.ListAPIView):
    queryset = (Product.objects.filter(is_active=True, is_featured=True)
                .select_related('category', 'brand')
                .prefetch_related('images'))
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]


class NewArrivalsView(generics.ListAPIView):
    queryset = (Product.objects.filter(is_active=True, is_new_arrival=True)
                .order_by('-created_at')
                .select_related('category', 'brand')
                .prefetch_related('images'))
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]


class SpecialOffersView(generics.ListAPIView):
    queryset = (Product.objects.filter(is_active=True, is_special_offer=True)
                .select_related('category', 'brand')
                .prefetch_related('images'))
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]


class BestSellersView(generics.ListAPIView):
    """Top N products by total quantity sold across all orders. Falls back to featured→newest."""
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self):
        limit = min(int(self.request.query_params.get('limit', 6)), 20)
        return (
            Product.objects.filter(is_active=True)
            .select_related('category', 'brand')
            .prefetch_related('images')
            .annotate(total_sold=Coalesce(Sum('orderitem__quantity'), Value(0)))
            .order_by('-total_sold', '-is_featured', '-created_at')[:limit]
        )


class ProductRelatedView(generics.ListAPIView):
    """
    Returns related products for a given slug, ordered by relevance:
    1. Same brand + same category
    2. Same brand only
    3. Same category only
    4. Other active products
    Total: up to 8 results.
    """
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        slug = self.kwargs.get('slug')
        try:
            product = Product.objects.get(slug=slug, is_active=True)
        except Product.DoesNotExist:
            return Product.objects.none()

        base = (Product.objects.filter(is_active=True)
                .exclude(pk=product.pk)
                .select_related('category', 'brand')
                .prefetch_related('images'))

        brand_id = product.brand_id
        cat_id = product.category_id

        if brand_id and cat_id:
            priority = Case(
                When(brand_id=brand_id, category_id=cat_id, then=Value(0)),
                When(brand_id=brand_id, then=Value(1)),
                When(category_id=cat_id, then=Value(2)),
                default=Value(3),
                output_field=IntegerField(),
            )
        elif brand_id:
            priority = Case(
                When(brand_id=brand_id, then=Value(0)),
                default=Value(1),
                output_field=IntegerField(),
            )
        elif cat_id:
            priority = Case(
                When(category_id=cat_id, then=Value(0)),
                default=Value(1),
                output_field=IntegerField(),
            )
        else:
            return base.order_by('-created_at')[:8]

        return base.annotate(priority=priority).order_by('priority', '-created_at')[:8]


class SearchView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]
    # No DRF filter_backends — we handle search ourselves

    def get_queryset(self):
        q = self.request.query_params.get('q', '').strip()
        base = (Product.objects.filter(is_active=True)
                .select_related('category', 'brand')
                .prefetch_related('images'))
        return smart_search_queryset(base, q)


# Admin views
class AdminProductListView(generics.ListCreateAPIView):
    permission_classes = [IsAdminUser]
    filterset_class = ProductFilter

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ProductWriteSerializer
        return ProductListSerializer

    def get_queryset(self):
        qs = (Product.objects.all()
              .select_related('category', 'brand')
              .prefetch_related('images'))
        search = self.request.query_params.get('search', '').strip()
        if search:
            return smart_search_queryset(qs, search)
        return qs


class AdminProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        return (Product.objects.all()
                .select_related('category', 'brand')
                .prefetch_related('images', 'specs'))

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return ProductWriteSerializer
        return ProductDetailSerializer


class AdminProductImageView(generics.CreateAPIView):
    """Add one gallery image to a product: POST /admin/products/<product_pk>/images/"""
    serializer_class = ProductImageSerializer
    permission_classes = [IsAdminUser]

    def perform_create(self, serializer):
        product = get_object_or_404(Product, pk=self.kwargs['product_pk'])
        serializer.save(product=product)


class AdminProductImageDeleteView(generics.DestroyAPIView):
    """Remove one gallery image by its own PK: DELETE /admin/product-images/<pk>/"""
    queryset = ProductImage.objects.all()
    serializer_class = ProductImageSerializer
    permission_classes = [IsAdminUser]


class AdminCategoryView(generics.ListCreateAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminUser]


class AdminCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminUser]


class AdminBrandView(generics.ListCreateAPIView):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    permission_classes = [IsAdminUser]


class AdminBrandDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    permission_classes = [IsAdminUser]


class AdminProductBulkDeleteView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        ids = request.data.get('ids', [])
        if not ids:
            return Response({'detail': 'No ids provided'}, status=status.HTTP_400_BAD_REQUEST)
        deleted, _ = Product.objects.filter(id__in=ids).delete()
        return Response({'deleted': deleted})


class AdminProductBulkUpdateView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request):
        ids = request.data.get('ids', [])
        fields = request.data.get('fields', {})
        if not ids or not fields:
            return Response({'detail': 'ids and fields required'}, status=status.HTTP_400_BAD_REQUEST)
        allowed = {'price', 'sale_price', 'stock', 'is_active', 'is_featured', 'is_new_arrival', 'is_special_offer'}
        safe_fields = {k: v for k, v in fields.items() if k in allowed}
        if not safe_fields:
            return Response({'detail': 'No valid fields'}, status=status.HTTP_400_BAD_REQUEST)
        updated = Product.objects.filter(id__in=ids).update(**safe_fields)
        return Response({'updated': updated})


class AdminProductImportView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        rows = request.data.get('rows', [])
        if not rows:
            return Response({'detail': 'No rows'}, status=status.HTTP_400_BAD_REQUEST)
        created, errors = [], []
        for i, row in enumerate(rows):
            serializer = ProductWriteSerializer(data=row)
            if serializer.is_valid():
                obj = serializer.save()
                created.append(obj.id)
            else:
                errors.append({'row': i + 1, 'errors': serializer.errors})
        return Response({'created': len(created), 'errors': errors},
                        status=status.HTTP_201_CREATED if created else status.HTTP_400_BAD_REQUEST)
