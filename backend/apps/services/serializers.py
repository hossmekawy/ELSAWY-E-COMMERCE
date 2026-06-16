from rest_framework import serializers
from .models import ServiceRequest, Warranty


class ServiceRequestSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = ServiceRequest
        fields = ['id', 'customer', 'full_name', 'phone', 'product', 'machine_model',
                  'issue_description', 'status', 'status_display', 'assigned_technician',
                  'scheduled_date', 'resolution_notes', 'service_cost', 'warranty_valid', 'created_at']
        read_only_fields = ['id', 'status', 'assigned_technician', 'resolution_notes', 'service_cost', 'created_at']


class AdminServiceUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceRequest
        fields = ['status', 'assigned_technician', 'scheduled_date', 'resolution_notes', 'service_cost', 'warranty_valid']


class ServiceAssignSerializer(serializers.Serializer):
    assigned_technician = serializers.CharField()
    scheduled_date = serializers.DateField(required=False, allow_null=True)
    status = serializers.ChoiceField(choices=ServiceRequest.STATUS_CHOICES)


class WarrantySerializer(serializers.ModelSerializer):
    class Meta:
        model = Warranty
        fields = ['id', 'product', 'order', 'serial_number',
                  'purchase_date', 'expiry_date', 'customer']
