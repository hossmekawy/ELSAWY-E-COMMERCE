from django.urls import path
from .views import (
    ServiceRequestCreateView, MyServiceRequestsView,
    AdminServiceListView, AdminServiceDetailView, AdminServiceAssignView
)

urlpatterns = [
    path('services/request/', ServiceRequestCreateView.as_view(), name='service-request'),
    path('services/my-requests/', MyServiceRequestsView.as_view(), name='my-service-requests'),
    path('admin/service-requests/', AdminServiceListView.as_view(), name='admin-service-list'),
    path('admin/service-requests/<int:pk>/', AdminServiceDetailView.as_view(), name='admin-service-detail'),
    path('admin/service-requests/<int:pk>/assign/', AdminServiceAssignView.as_view(), name='admin-service-assign'),
]
