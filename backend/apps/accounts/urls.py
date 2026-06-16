from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, LoginView, LogoutView, MeView,
    CustomerListView, CustomerDetailView, CustomerWhatsAppBroadcastView,
)

urlpatterns = [
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),
    path('auth/me/', MeView.as_view(), name='me'),
    path('auth/me/update/', MeView.as_view(), name='me-update'),
    path('admin/customers/', CustomerListView.as_view(), name='admin-customers'),
    path('admin/customers/broadcast-whatsapp/', CustomerWhatsAppBroadcastView.as_view(), name='admin-customers-broadcast-whatsapp'),
    path('admin/customers/<int:pk>/', CustomerDetailView.as_view(), name='admin-customer-detail'),
]
