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
        return Response(QuoteRequestSerializer(quote).data)
