from django.urls import path
from .views import AdminCouponView, AdminCouponDetailView

urlpatterns = [
    path('admin/coupons/', AdminCouponView.as_view(), name='admin-coupon-list'),
    path('admin/coupons/<int:pk>/', AdminCouponDetailView.as_view(), name='admin-coupon-detail'),
]
