from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import ServiceRequest
from .serializers import ServiceRequestSerializer, ServiceAssignSerializer, AdminServiceUpdateSerializer


class ServiceRequestCreateView(generics.CreateAPIView):
    queryset = ServiceRequest.objects.all()
    serializer_class = ServiceRequestSerializer
    permission_classes = [AllowAny]

    def perform_create(self, serializer):
        if self.request.user.is_authenticated:
            serializer.save(customer=self.request.user)
        else:
            serializer.save()


class MyServiceRequestsView(generics.ListAPIView):
    serializer_class = ServiceRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ServiceRequest.objects.filter(customer=self.request.user)


class AdminServiceListView(generics.ListAPIView):
    queryset = ServiceRequest.objects.all().select_related('customer', 'product')
    serializer_class = ServiceRequestSerializer
    permission_classes = [IsAdminUser]
    filterset_fields = ['status']
    search_fields = ['full_name', 'phone', 'machine_model']
    ordering_fields = ['created_at']


class AdminServiceDetailView(generics.RetrieveUpdateAPIView):
    queryset = ServiceRequest.objects.all()
    permission_classes = [IsAdminUser]

    def get_serializer_class(self):
        if self.request.method in ('PATCH', 'PUT'):
            return AdminServiceUpdateSerializer
        return ServiceRequestSerializer


class AdminServiceAssignView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        try:
            service = ServiceRequest.objects.get(pk=pk)
        except ServiceRequest.DoesNotExist:
            return Response({'detail': 'الطلب غير موجود'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ServiceAssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        service.assigned_technician = data['assigned_technician']
        service.status = data['status']
        if data.get('scheduled_date'):
            service.scheduled_date = data['scheduled_date']
        service.save()
        return Response(ServiceRequestSerializer(service).data)
