from django.urls import path
from .views import (
    CategoryListView, CategoryProductsView, BrandListView,
    ProductListView, ProductDetailView, FeaturedProductsView,
    NewArrivalsView, SearchView,
    AdminProductListView, AdminProductDetailView,
    AdminCategoryView, AdminCategoryDetailView,
    AdminBrandView, AdminBrandDetailView,
)

urlpatterns = [
    path('products/', ProductListView.as_view(), name='product-list'),
    path('products/featured/', FeaturedProductsView.as_view(), name='product-featured'),
    path('products/new-arrivals/', NewArrivalsView.as_view(), name='product-new-arrivals'),
    path('products/<slug:slug>/', ProductDetailView.as_view(), name='product-detail'),
    path('categories/', CategoryListView.as_view(), name='category-list'),
    path('categories/<slug:slug>/products/', CategoryProductsView.as_view(), name='category-products'),
    path('brands/', BrandListView.as_view(), name='brand-list'),
    path('search/', SearchView.as_view(), name='search'),
    # Admin
    path('admin/products/', AdminProductListView.as_view(), name='admin-product-list'),
    path('admin/products/<int:pk>/', AdminProductDetailView.as_view(), name='admin-product-detail'),
    path('admin/categories/', AdminCategoryView.as_view(), name='admin-category-list'),
    path('admin/categories/<int:pk>/', AdminCategoryDetailView.as_view(), name='admin-category-detail'),
    path('admin/brands/', AdminBrandView.as_view(), name='admin-brand-list'),
    path('admin/brands/<int:pk>/', AdminBrandDetailView.as_view(), name='admin-brand-detail'),
]
