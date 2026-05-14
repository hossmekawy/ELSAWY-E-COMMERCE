from rest_framework import serializers
from .models import QuoteRequest


class QuoteRequestSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = QuoteRequest
        fields = ['id', 'full_name', 'company_name', 'phone', 'email',
                  'product', 'product_description', 'quantity', 'notes',
                  'status', 'status_display', 'admin_response', 'created_at']
        read_only_fields = ['id', 'status', 'admin_response', 'created_at']


class QuoteRespondSerializer(serializers.Serializer):
    admin_response = serializers.CharField()
    status = serializers.ChoiceField(choices=QuoteRequest.STATUS_CHOICES)
