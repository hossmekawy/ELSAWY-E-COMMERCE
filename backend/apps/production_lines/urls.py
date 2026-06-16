from django.urls import path
from .views import (
    ProductionLineListView, ProductionLineDetailView,
    AdminProductionLineListView, AdminProductionLineDetailView,
    AdminProductionLineMachineView, AdminProductionLineMachineDetailView,
)

urlpatterns = [
    # Public
    path('production-lines/', ProductionLineListView.as_view(), name='production-line-list'),
    path('production-lines/<slug:slug>/', ProductionLineDetailView.as_view(), name='production-line-detail'),
    # Admin – lines
    path('admin/production-lines/', AdminProductionLineListView.as_view(), name='admin-production-line-list'),
    path('admin/production-lines/<int:pk>/', AdminProductionLineDetailView.as_view(), name='admin-production-line-detail'),
    # Admin – machines within a line
    path('admin/production-lines/<int:pk>/machines/', AdminProductionLineMachineView.as_view(), name='admin-production-line-machines'),
    path('admin/production-lines/<int:pk>/machines/<int:mid>/', AdminProductionLineMachineDetailView.as_view(), name='admin-production-line-machine-detail'),
]
