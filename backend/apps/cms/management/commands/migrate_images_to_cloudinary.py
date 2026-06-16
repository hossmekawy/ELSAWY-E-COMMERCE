import cloudinary
import cloudinary.uploader
from django.conf import settings
from django.core.management.base import BaseCommand

from apps.cms.models import Banner, SiteSettings


class Command(BaseCommand):
    help = 'Migrate base64 data-URI images (logo, favicon, banners) to Cloudinary'

    def handle(self, *args, **options):
        cloudinary.config(
            cloud_name=settings.CLOUDINARY_STORAGE.get('CLOUD_NAME'),
            api_key=settings.CLOUDINARY_STORAGE.get('API_KEY'),
            api_secret=settings.CLOUDINARY_STORAGE.get('API_SECRET'),
        )

        migrated = 0

        site_settings = SiteSettings.objects.first()
        if site_settings:
            for field, folder in (('logo', 'elsawy/logo'), ('favicon', 'elsawy/logo')):
                value = getattr(site_settings, field, '')
                if value.startswith('data:image'):
                    old_size = len(value)
                    url = self._upload(value, folder)
                    if url:
                        setattr(site_settings, field, url)
                        migrated += 1
                        self.stdout.write(self.style.SUCCESS(
                            f'SiteSettings.{field}: {old_size} bytes -> {url}'
                        ))
            site_settings.save()

        for banner in Banner.objects.all():
            changed = False
            for field in ('image', 'mobile_image'):
                value = getattr(banner, field, '')
                if value.startswith('data:image'):
                    old_size = len(value)
                    url = self._upload(value, 'elsawy/banners')
                    if url:
                        setattr(banner, field, url)
                        changed = True
                        migrated += 1
                        self.stdout.write(self.style.SUCCESS(
                            f'Banner #{banner.id}.{field}: {old_size} bytes -> {url}'
                        ))
            if changed:
                banner.save()

        self.stdout.write(self.style.SUCCESS(f'Done. Migrated {migrated} image(s) to Cloudinary.'))

    def _upload(self, data_uri, folder):
        try:
            result = cloudinary.uploader.upload(data_uri, folder=folder)
            return result['secure_url']
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Upload failed: {e}'))
            return None
