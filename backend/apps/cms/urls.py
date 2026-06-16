from django.urls import path
from .views import (
    BannerListView, StaticPageDetailView,
    AdminBannerView, AdminBannerDetailView,
    SiteSettingsView, SystemRefreshView,
    PopupListView, AdminPopupView, AdminPopupDetailView,
    LocationListView, AdminLocationView, AdminLocationDetailView,
    SocialMediaListView, AdminSocialMediaView, AdminSocialMediaDetailView,
    ContactMessageView, AdminContactMessageListView, AdminContactMessageDetailView,
    AdminStaticPageView,
    AboutPagePhotoListView, AdminAboutPagePhotoView, AdminAboutPagePhotoDetailView,
)

urlpatterns = [
    # ── Public ──────────────────────────────────────────────────────────────
    path('cms/banners/', BannerListView.as_view(), name='banner-list'),
    path('cms/popups/', PopupListView.as_view(), name='popup-list'),
    path('cms/pages/<str:slug>/', StaticPageDetailView.as_view(), name='static-page'),
    path('cms/settings/', SiteSettingsView.as_view(), name='site-settings'),
    path('cms/system/refresh/', SystemRefreshView.as_view(), name='system-refresh'),
    path('cms/locations/', LocationListView.as_view(), name='location-list'),
    path('cms/socials/', SocialMediaListView.as_view(), name='social-list'),
    path('cms/contact/', ContactMessageView.as_view(), name='contact-submit'),

    # ── Admin ────────────────────────────────────────────────────────────────
    path('admin/banners/', AdminBannerView.as_view(), name='admin-banner-list'),
    path('admin/banners/<int:pk>/', AdminBannerDetailView.as_view(), name='admin-banner-detail'),
    path('admin/popups/', AdminPopupView.as_view(), name='admin-popup-list'),
    path('admin/popups/<int:pk>/', AdminPopupDetailView.as_view(), name='admin-popup-detail'),
    path('admin/locations/', AdminLocationView.as_view(), name='admin-location-list'),
    path('admin/locations/<int:pk>/', AdminLocationDetailView.as_view(), name='admin-location-detail'),
    path('admin/socials/', AdminSocialMediaView.as_view(), name='admin-social-list'),
    path('admin/socials/<int:pk>/', AdminSocialMediaDetailView.as_view(), name='admin-social-detail'),
    path('admin/contacts/', AdminContactMessageListView.as_view(), name='admin-contact-list'),
    path('admin/contacts/<int:pk>/', AdminContactMessageDetailView.as_view(), name='admin-contact-detail'),
    path('admin/pages/<str:slug>/', AdminStaticPageView.as_view(), name='admin-static-page'),
    path('cms/about-photos/', AboutPagePhotoListView.as_view(), name='about-photos'),
    path('admin/about-photos/', AdminAboutPagePhotoView.as_view(), name='admin-about-photos'),
    path('admin/about-photos/<int:pk>/', AdminAboutPagePhotoDetailView.as_view(), name='admin-about-photo-detail'),
]
