from django.core.management.base import BaseCommand
from apps.orders.models import ShippingZone


DELTA_AND_CAIRO = [
    'الجيزة',
    'القليوبية',
    'الدقهلية',
    'الغربية',
    'كفر الشيخ',
    'المنوفية',
    'البحيرة',
    'دمياط',
    'الشرقية',
    'بورسعيد',
    'الإسماعيلية',
    'السويس',
]

OTHER_GOVS = [
    'أسيوط',
    'سوهاج',
    'قنا',
    'الأقصر',
    'أسوان',
    'المنيا',
    'بني سويف',
    'الفيوم',
    'شمال سيناء',
    'جنوب سيناء',
    'البحر الأحمر',
    'مطروح',
    'الوادي الجديد',
]


class Command(BaseCommand):
    help = 'Seed all Egyptian governorate shipping zones'

    def handle(self, *args, **options):
        created = updated = 0

        for state in DELTA_AND_CAIRO:
            obj, was_created = ShippingZone.objects.update_or_create(
                country='Egypt',
                state=state,
                defaults={
                    'price': 300,
                    'estimated_days': 'خلال 48 ساعة',
                    'is_active': True,
                },
            )
            if was_created:
                created += 1
                self.stdout.write(self.style.SUCCESS(f'  ✓ أضفت: {state} — 300 جنيه / 48 ساعة'))
            else:
                updated += 1
                self.stdout.write(f'  ~ موجود: {state}')

        for state in OTHER_GOVS:
            obj, was_created = ShippingZone.objects.update_or_create(
                country='Egypt',
                state=state,
                defaults={
                    'price': 450,
                    'estimated_days': 'خلال 72 ساعة',
                    'is_active': True,
                },
            )
            if was_created:
                created += 1
                self.stdout.write(self.style.SUCCESS(f'  ✓ أضفت: {state} — 450 جنيه / 72 ساعة'))
            else:
                updated += 1
                self.stdout.write(f'  ~ موجود: {state}')

        self.stdout.write(self.style.SUCCESS(
            f'\nتم: {created} محافظة جديدة، {updated} موجودة مسبقاً'
        ))
