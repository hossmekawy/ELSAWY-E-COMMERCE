from django.urls import path
from .views import AdminInventoryView, AdminInventoryAdjustView

urlpatterns = [
    path('admin/inventory/', AdminInventoryView.as_view(), name='admin-inventory'),
    path('admin/inventory/adjust/', AdminInventoryAdjustView.as_view(), name='admin-inventory-adjust'),
]
