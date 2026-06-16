from django.urls import path
from .views import (
    CategoryListView, CategoryProductsView, BrandListView, BrandDetailView, BrandProductsView,
    ProductListView, ProductDetailView, FeaturedProductsView,
    NewArrivalsView, SpecialOffersView, BestSellersView, ProductRelatedView, SearchView,
    AdminProductListView, AdminProductDetailView,
    AdminProductImageView, AdminProductImageDeleteView,
    AdminCategoryView, AdminCategoryDetailView,
    AdminBrandView, AdminBrandDetailView,
    AdminProductBulkDeleteView, AdminProductBulkUpdateView, AdminProductImportView,
)

urlpatterns = [
    path('products/', ProductListView.as_view(), name='product-list'),
    path('products/featured/', FeaturedProductsView.as_view(), name='product-featured'),
    path('products/new-arrivals/', NewArrivalsView.as_view(), name='product-new-arrivals'),
    path('products/special-offers/', SpecialOffersView.as_view(), name='product-special-offers'),
    path('products/best-sellers/', BestSellersView.as_view(), name='product-best-sellers'),
    path('products/<slug:slug>/', ProductDetailView.as_view(), name='product-detail'),
    path('products/<slug:slug>/related/', ProductRelatedView.as_view(), name='product-related'),
    path('categories/', CategoryListView.as_view(), name='category-list'),
    path('categories/<slug:slug>/products/', CategoryProductsView.as_view(), name='category-products'),
    path('brands/', BrandListView.as_view(), name='brand-list'),
    path('brands/<slug:slug>/', BrandDetailView.as_view(), name='brand-detail'),
    path('brands/<slug:slug>/products/', BrandProductsView.as_view(), name='brand-products'),
    path('search/', SearchView.as_view(), name='search'),
    # Admin – products
    path('admin/products/', AdminProductListView.as_view(), name='admin-product-list'),
    path('admin/products/bulk-delete/', AdminProductBulkDeleteView.as_view(), name='admin-product-bulk-delete'),
    path('admin/products/bulk-update/', AdminProductBulkUpdateView.as_view(), name='admin-product-bulk-update'),
    path('admin/products/import/', AdminProductImportView.as_view(), name='admin-product-import'),
    path('admin/products/<int:pk>/', AdminProductDetailView.as_view(), name='admin-product-detail'),
    # Admin – gallery images
    path('admin/products/<int:product_pk>/images/', AdminProductImageView.as_view(), name='admin-product-image-create'),
    path('admin/product-images/<int:pk>/', AdminProductImageDeleteView.as_view(), name='admin-product-image-delete'),
    # Admin – categories & brands
    path('admin/categories/', AdminCategoryView.as_view(), name='admin-category-list'),
    path('admin/categories/<int:pk>/', AdminCategoryDetailView.as_view(), name='admin-category-detail'),
    path('admin/brands/', AdminBrandView.as_view(), name='admin-brand-list'),
    path('admin/brands/<int:pk>/', AdminBrandDetailView.as_view(), name='admin-brand-detail'),
]
