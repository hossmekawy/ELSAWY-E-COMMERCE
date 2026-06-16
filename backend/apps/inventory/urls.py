from django.urls import path
from .views import AdminInventoryView, AdminInventoryAdjustView, AdminInventoryBulkAdjustView, AdminStockLevelsView

urlpatterns = [
    path('admin/inventory/', AdminInventoryView.as_view(), name='admin-inventory'),
    path('admin/inventory/adjust/', AdminInventoryAdjustView.as_view(), name='admin-inventory-adjust'),
    path('admin/inventory/bulk-adjust/', AdminInventoryBulkAdjustView.as_view(), name='admin-inventory-bulk-adjust'),
    path('admin/inventory/stock-levels/', AdminStockLevelsView.as_view(), name='admin-stock-levels'),
]
