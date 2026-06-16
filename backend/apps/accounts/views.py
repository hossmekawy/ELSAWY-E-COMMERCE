import threading
import time
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Count, Sum, Max, Q
from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.exceptions import TokenError
from .serializers import UserSerializer, RegisterSerializer, LoginSerializer, UserUpdateSerializer

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'user': UserSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        from django.contrib.auth import authenticate
        user = authenticate(
            username=serializer.validated_data['username'],
            password=serializer.validated_data['password']
        )
        if not user:
            return Response({'detail': 'بيانات الدخول غير صحيحة'}, status=status.HTTP_401_UNAUTHORIZED)
        refresh = RefreshToken.for_user(user)
        return Response({
            'user': UserSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response(
                {'detail': 'رمز التحديث مطلوب'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'detail': 'تم تسجيل الخروج بنجاح'})
        except TokenError:
            return Response({'detail': 'رمز غير صالح'}, status=status.HTTP_400_BAD_REQUEST)


class MeView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return UserUpdateSerializer
        return UserSerializer

    def get_object(self):
        return self.request.user


class CustomerListView(APIView):
    """
    Unified customer list: registered users + guest checkouts (orders placed
    without an account), so guests show up alongside registered customers.
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        from apps.orders.models import Order

        search = (request.query_params.get('search') or '').strip()

        users_qs = User.objects.all()
        if search:
            users_qs = users_qs.filter(
                Q(username__icontains=search) | Q(email__icontains=search) |
                Q(first_name__icontains=search) | Q(last_name__icontains=search) |
                Q(phone__icontains=search)
            )
        users_qs = users_qs.annotate(
            order_count=Count('orders', distinct=True),
            total_spent=Sum('orders__total'),
            last_order_at=Max('orders__created_at'),
        )

        registered_phones = set()
        combined = []
        for u in users_qs:
            if u.phone:
                registered_phones.add(u.phone)
            full_name = f'{u.first_name} {u.last_name}'.strip() or u.username
            combined.append({
                'id': u.id,
                'type': 'registered',
                'first_name': u.first_name,
                'last_name': u.last_name,
                'full_name': full_name,
                'email': u.email,
                'phone': u.phone,
                'date_joined': u.date_joined,
                'last_order_at': u.last_order_at,
                'is_staff': u.is_staff,
                'is_business_customer': u.is_business_customer,
                'order_count': u.order_count or 0,
                'total_spent': u.total_spent or Decimal('0'),
            })

        # Guest checkouts — group orders without a linked user by phone number
        guests = {}
        guest_orders = (
            Order.objects.filter(user__isnull=True)
            .exclude(phone='')
            .order_by('-created_at')
            .values('phone', 'full_name', 'email', 'created_at', 'total')
        )
        for o in guest_orders:
            phone = o['phone']
            if phone in registered_phones:
                continue
            entry = guests.get(phone)
            if entry is None:
                entry = {
                    'id': None,
                    'type': 'guest',
                    'first_name': o['full_name'],
                    'last_name': '',
                    'full_name': o['full_name'],
                    'email': o['email'],
                    'phone': phone,
                    'date_joined': o['created_at'],
                    'last_order_at': o['created_at'],
                    'is_staff': False,
                    'is_business_customer': False,
                    'order_count': 0,
                    'total_spent': Decimal('0'),
                }
                guests[phone] = entry
            entry['order_count'] += 1
            entry['total_spent'] += o['total'] or Decimal('0')

        guest_list = list(guests.values())
        if search:
            s = search.lower()
            guest_list = [
                g for g in guest_list
                if s in (g['full_name'] or '').lower()
                or s in (g['phone'] or '').lower()
                or s in (g['email'] or '').lower()
            ]

        combined.extend(guest_list)
        combined.sort(key=lambda c: c['last_order_at'] or c['date_joined'], reverse=True)

        paginator = PageNumberPagination()
        paginator.page_size = 20
        page = paginator.paginate_queryset(combined, request)
        return paginator.get_paginated_response(page)


class CustomerDetailView(generics.RetrieveUpdateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]


class CustomerWhatsAppBroadcastView(APIView):
    """Send a WhatsApp message to a list of customer phone numbers (registered + guests)."""
    permission_classes = [IsAdminUser]

    def post(self, request):
        from apps.notifications.models import NotificationConfig
        from apps.notifications.service import normalize_phone_to_wa, _openwa_send

        message = (request.data.get('message') or '').strip()
        phones = request.data.get('phones') or []

        if not message:
            return Response({'detail': 'نص الرسالة مطلوب'}, status=status.HTTP_400_BAD_REQUEST)
        if not isinstance(phones, list) or not phones:
            return Response({'detail': 'يجب اختيار عميل واحد على الأقل'}, status=status.HTTP_400_BAD_REQUEST)

        config = NotificationConfig.get()
        if not config.whatsapp_enabled:
            return Response({'detail': 'واتساب غير مفعّل'}, status=status.HTTP_400_BAD_REQUEST)

        seen = set()
        targets = []
        for p in phones[:200]:
            chat_id = normalize_phone_to_wa(str(p))
            if chat_id and chat_id not in seen:
                seen.add(chat_id)
                targets.append(chat_id)

        if not targets:
            return Response({'detail': 'لا توجد أرقام هواتف صالحة'}, status=status.HTTP_400_BAD_REQUEST)

        def _run():
            for chat_id in targets:
                _openwa_send(chat_id, message, config)
                time.sleep(1.5)

        threading.Thread(target=_run, daemon=True).start()
        return Response({'success': True, 'queued': len(targets)})
