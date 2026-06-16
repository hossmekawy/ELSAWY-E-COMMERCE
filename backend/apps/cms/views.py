from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from django.db import models
import subprocess, threading, logging
from .models import Banner, StaticPage, SiteSettings, Popup, Location, SocialMedia, ContactMessage, AboutPagePhoto
from .serializers import (
    BannerSerializer, StaticPageSerializer, SiteSettingsSerializer, PopupSerializer,
    LocationSerializer, SocialMediaSerializer, ContactMessageSerializer, ContactMessageCreateSerializer,
    AboutPagePhotoSerializer,
)

logger = logging.getLogger(__name__)


class PopupListView(generics.ListAPIView):
    """Public endpoint — returns active popups that are within their schedule window."""
    serializer_class = PopupSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        now = timezone.now()
        qs = Popup.objects.filter(is_active=True)
        # Filter by schedule: starts_at <= now (or null) AND ends_at >= now (or null)
        qs = qs.filter(
            models.Q(starts_at__isnull=True) | models.Q(starts_at__lte=now)
        ).filter(
            models.Q(ends_at__isnull=True) | models.Q(ends_at__gte=now)
        )
        return qs


class AdminPopupView(generics.ListCreateAPIView):
    queryset = Popup.objects.all()
    serializer_class = PopupSerializer
    permission_classes = [IsAdminUser]


class AdminPopupDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Popup.objects.all()
    serializer_class = PopupSerializer
    permission_classes = [IsAdminUser]


class BannerListView(generics.ListAPIView):
    serializer_class = BannerSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        now = timezone.now()
        from django.db import models
        qs = Banner.objects.filter(is_active=True)
        position = self.request.query_params.get('position')
        if position:
            qs = qs.filter(position=position)
        return qs


class StaticPageDetailView(generics.RetrieveAPIView):
    queryset = StaticPage.objects.all()
    serializer_class = StaticPageSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'


class AdminBannerView(generics.ListCreateAPIView):
    queryset = Banner.objects.all()
    serializer_class = BannerSerializer
    permission_classes = [IsAdminUser]


class AdminBannerDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Banner.objects.all()
    serializer_class = BannerSerializer
    permission_classes = [IsAdminUser]


class SiteSettingsView(generics.RetrieveUpdateAPIView):
    serializer_class = SiteSettingsSerializer
    permission_classes = [AllowAny]  # GET is public

    def get_object(self):
        return SiteSettings.get()

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH']:
            return [IsAdminUser()]
        return [AllowAny()]


class LocationListView(generics.ListAPIView):
    serializer_class = LocationSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return Location.objects.filter(is_active=True)[:4]


class AdminLocationView(generics.ListCreateAPIView):
    queryset = Location.objects.all()
    serializer_class = LocationSerializer
    permission_classes = [IsAdminUser]

    def perform_create(self, serializer):
        if Location.objects.count() >= 4:
            from rest_framework.exceptions import ValidationError
            raise ValidationError('الحد الأقصى 4 فروع فقط.')
        serializer.save()


class AdminLocationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Location.objects.all()
    serializer_class = LocationSerializer
    permission_classes = [IsAdminUser]


class SocialMediaListView(generics.ListAPIView):
    serializer_class = SocialMediaSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return SocialMedia.objects.filter(is_active=True)


class AdminSocialMediaView(generics.ListCreateAPIView):
    queryset = SocialMedia.objects.all()
    serializer_class = SocialMediaSerializer
    permission_classes = [IsAdminUser]


class AdminSocialMediaDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = SocialMedia.objects.all()
    serializer_class = SocialMediaSerializer
    permission_classes = [IsAdminUser]


class ContactMessageView(generics.CreateAPIView):
    serializer_class = ContactMessageCreateSerializer
    permission_classes = [AllowAny]

    def perform_create(self, serializer):
        x_forwarded_for = self.request.META.get('HTTP_X_FORWARDED_FOR')
        ip = x_forwarded_for.split(',')[0] if x_forwarded_for else self.request.META.get('REMOTE_ADDR')
        serializer.save(ip_address=ip)


class AdminContactMessageListView(generics.ListAPIView):
    serializer_class = ContactMessageSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        qs = ContactMessage.objects.all()
        status = self.request.query_params.get('status')
        if status:
            qs = qs.filter(status=status)
        return qs


class AdminContactMessageDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [IsAdminUser]


class AdminStaticPageView(generics.RetrieveUpdateAPIView):
    serializer_class = StaticPageSerializer
    permission_classes = [IsAdminUser]
    lookup_field = 'slug'

    def get_object(self):
        slug = self.kwargs['slug']
        defaults = {
            'title_ar': {'about': 'من نحن', 'contact': 'تواصل معنا', 'terms': 'الشروط والأحكام', 'privacy': 'سياسة الخصوصية'}.get(slug, slug),
            'title_en': {'about': 'About Us', 'contact': 'Contact Us', 'terms': 'Terms & Conditions', 'privacy': 'Privacy Policy'}.get(slug, slug),
            'content_ar': '',
            'content_en': '',
        }
        obj, _ = StaticPage.objects.get_or_create(slug=slug, defaults=defaults)
        return obj


class AboutPagePhotoListView(generics.ListAPIView):
    serializer_class = AboutPagePhotoSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return AboutPagePhoto.objects.filter(is_active=True)


class AdminAboutPagePhotoView(generics.ListCreateAPIView):
    queryset = AboutPagePhoto.objects.all()
    serializer_class = AboutPagePhotoSerializer
    permission_classes = [IsAdminUser]


class AdminAboutPagePhotoDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = AboutPagePhoto.objects.all()
    serializer_class = AboutPagePhotoSerializer
    permission_classes = [IsAdminUser]


class SystemRefreshView(APIView):
    """
    Admin-only endpoint to rebuild the Next.js frontend and/or restart services.
    POST /cms/system/refresh/  body: { "action": "build_frontend" | "restart_backend" | "restart_frontend" }
    """
    permission_classes = [IsAdminUser]

    FRONTEND_DIR = '/root/ELSAWY-E-COMMERCE/frontend'
    FRONTEND_SERVICE = 'elsawy-frontend.service'
    BACKEND_SERVICE = 'elsawy-backend.service'

    def _run(self, cmds):
        """Run a list of shell commands sequentially, log output."""
        for cmd in cmds:
            logger.info("SystemRefresh running: %s", cmd)
            try:
                result = subprocess.run(
                    cmd, shell=True, capture_output=True, text=True, timeout=600
                )
                logger.info("stdout: %s", result.stdout[-2000:])
                if result.returncode != 0:
                    logger.error("stderr: %s", result.stderr[-2000:])
            except subprocess.TimeoutExpired:
                logger.error("Command timed out: %s", cmd)
            except Exception as e:
                logger.error("Command error: %s", e)

    def post(self, request):
        action = request.data.get('action', '')

        if action == 'build_frontend':
            # Build then restart frontend — run in background thread so response returns immediately
            def task():
                self._run([
                    f'cd {self.FRONTEND_DIR} && /usr/bin/npm run build',
                    f'systemctl restart {self.FRONTEND_SERVICE}',
                ])
            threading.Thread(target=task, daemon=True).start()
            return Response({'status': 'started', 'message': 'Frontend build started. This will take 1-2 minutes.'})

        elif action == 'restart_frontend':
            def task():
                self._run([f'systemctl restart {self.FRONTEND_SERVICE}'])
            threading.Thread(target=task, daemon=True).start()
            return Response({'status': 'started', 'message': 'Frontend service restarting...'})

        elif action == 'restart_backend':
            # Schedule restart slightly after response is sent
            def task():
                import time; time.sleep(1)
                self._run([f'systemctl restart {self.BACKEND_SERVICE}'])
            threading.Thread(target=task, daemon=True).start()
            return Response({'status': 'started', 'message': 'Backend service restarting...'})

        return Response({'error': 'Unknown action'}, status=400)
