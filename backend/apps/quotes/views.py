from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import QuoteRequest
from .serializers import QuoteRequestSerializer, QuoteRespondSerializer


class QuoteRequestCreateView(generics.CreateAPIView):
    queryset = QuoteRequest.objects.all()
    serializer_class = QuoteRequestSerializer
    permission_classes = [AllowAny]


class AdminQuoteListView(generics.ListAPIView):
    queryset = QuoteRequest.objects.all().order_by('-created_at')
    serializer_class = QuoteRequestSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ['status']
    search_fields = ['full_name', 'phone', 'email', 'company_name']


class AdminQuoteDetailView(generics.RetrieveAPIView):
    queryset = QuoteRequest.objects.all()
    serializer_class = QuoteRequestSerializer
    permission_classes = [IsAdminUser]


class AdminQuoteRespondView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        try:
            quote = QuoteRequest.objects.get(pk=pk)
        except QuoteRequest.DoesNotExist:
            return Response({'detail': 'طلب العرض غير موجود'}, status=status.HTTP_404_NOT_FOUND)
        serializer = QuoteRespondSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quote.admin_response = serializer.validated_data['admin_response']
        quote.status = serializer.validated_data['status']
        quote.save()

        if quote.phone and quote.admin_response:
            try:
                from apps.notifications.service import notify_customer
                product_name = ''
                if quote.product:
                    product_name = quote.product.name_ar
                elif quote.product_description:
                    product_name = quote.product_description
                msg = (
                    f"مرحباً {quote.full_name} 👋\n"
                    f"بخصوص طلب عرض السعر رقم *#{quote.pk}*"
                    + (f"\nالمنتج: {product_name}" if product_name else "") + "\n"
                    f"──────────────────\n"
                    f"{quote.admin_response}\n"
                    f"──────────────────\n"
                    f"فريق محمد الصاوي 🏭"
                )
                notify_customer(quote.phone, msg)
            except Exception:
                pass

        return Response(QuoteRequestSerializer(quote).data)
