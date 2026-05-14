from django.urls import path
from .views import SparePartListView, SparePartDetailView, AdminSparePartView, AdminSparePartDetailView

urlpatterns = [
    path('spare-parts/', SparePartListView.as_view(), name='spare-part-list'),
    path('spare-parts/<int:pk>/', SparePartDetailView.as_view(), name='spare-part-detail'),
    path('admin/spare-parts/', AdminSparePartView.as_view(), name='admin-spare-part-list'),
    path('admin/spare-parts/<int:pk>/', AdminSparePartDetailView.as_view(), name='admin-spare-part-detail'),
]
