from django.contrib import admin
from .models import ServiceRequest, Warranty


@admin.register(ServiceRequest)
class ServiceRequestAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'phone', 'machine_model', 'status', 'assigned_technician', 'scheduled_date', 'created_at']
    list_filter = ['status', 'warranty_valid', 'created_at']
    search_fields = ['full_name', 'phone', 'machine_model']
    list_editable = ['status']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(Warranty)
class WarrantyAdmin(admin.ModelAdmin):
    list_display = ['serial_number', 'product', 'customer', 'purchase_date', 'expiry_date']
    list_filter = ['purchase_date', 'expiry_date']
    search_fields = ['serial_number', 'product__name_ar', 'customer__username']
