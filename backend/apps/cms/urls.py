from django.urls import path
from .views import BannerListView, StaticPageDetailView, AdminBannerView, AdminBannerDetailView

urlpatterns = [
    path('cms/banners/', BannerListView.as_view(), name='banner-list'),
    path('cms/pages/<str:slug>/', StaticPageDetailView.as_view(), name='static-page'),
    path('admin/banners/', AdminBannerView.as_view(), name='admin-banner-list'),
    path('admin/banners/<int:pk>/', AdminBannerDetailView.as_view(), name='admin-banner-detail'),
]
