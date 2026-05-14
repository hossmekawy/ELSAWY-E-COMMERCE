from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.products.models import Category, Brand, Product, ProductSpec
from apps.cms.models import StaticPage

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed database with initial data'

    def handle(self, *args, **options):
        self.stdout.write('جاري تحميل البيانات الأولية...')
        self._create_superuser()
        categories = self._create_categories()
        brands = self._create_brands()
        self._create_products(categories, brands)
        self._create_static_pages()
        self.stdout.write(self.style.SUCCESS('تم تحميل البيانات بنجاح!'))

    def _create_superuser(self):
        if not User.objects.filter(username='admin').exists():
            User.objects.create_superuser(
                username='admin',
                email='admin@elsawy.com',
                password='admin1234',
                first_name='مدير',
                last_name='النظام',
            )
            self.stdout.write('  ✓ تم إنشاء مستخدم المدير: admin / admin1234')
        else:
            self.stdout.write('  - مستخدم المدير موجود بالفعل')

    def _create_categories(self):
        cats_data = [
            {'name_ar': 'ماكينات الخياطة', 'name_en': 'Sewing Machines', 'slug': 'sewing-machines', 'order': 1},
            {'name_ar': 'ماكينات التطريز', 'name_en': 'Embroidery Machines', 'slug': 'embroidery-machines', 'order': 2},
            {'name_ar': 'ماكينات القص', 'name_en': 'Cutting Machines', 'slug': 'cutting-machines', 'order': 3},
        ]
        cats = {}
        for data in cats_data:
            cat, created = Category.objects.get_or_create(slug=data['slug'], defaults=data)
            cats[data['slug']] = cat
            status = 'تم إنشاء' if created else 'موجود'
            self.stdout.write(f'  ✓ {status}: {data["name_ar"]}')
        return cats

    def _create_brands(self):
        brands_data = [
            {'name': 'Juki', 'slug': 'juki', 'description': 'علامة تجارية يابانية رائدة في ماكينات الخياطة الصناعية'},
            {'name': 'Brother', 'slug': 'brother', 'description': 'علامة تجارية عالمية متعددة الاستخدامات'},
        ]
        brands = {}
        for data in brands_data:
            brand, created = Brand.objects.get_or_create(slug=data['slug'], defaults=data)
            brands[data['slug']] = brand
            status = 'تم إنشاء' if created else 'موجود'
            self.stdout.write(f'  ✓ {status}: {data["name"]}')
        return brands

    def _create_products(self, categories, brands):
        products_data = [
            {
                'name_ar': 'ماكينة خياطة جوكي صناعية DDL-8700',
                'name_en': 'Juki DDL-8700 Industrial Sewing Machine',
                'slug': 'juki-ddl-8700',
                'sku': 'JK-DDL8700',
                'price': 8500,
                'stock': 15,
                'category': 'sewing-machines',
                'brand': 'juki',
                'is_featured': True,
                'is_new_arrival': False,
                'description_ar': 'ماكينة خياطة صناعية عالية الأداء للخياطة المهنية',
                'specs': [
                    {'key_ar': 'نوع الخيط', 'key_en': 'Thread Type', 'value_ar': 'خيط مزدوج', 'value_en': 'Double Thread'},
                    {'key_ar': 'سرعة الخياطة', 'key_en': 'Sewing Speed', 'value_ar': '5500 غرزة/دقيقة', 'value_en': '5500 SPM'},
                ],
            },
            {
                'name_ar': 'ماكينة خياطة برذر CS6000i',
                'name_en': 'Brother CS6000i Sewing Machine',
                'slug': 'brother-cs6000i',
                'sku': 'BR-CS6000I',
                'price': 3200,
                'sale_price': 2800,
                'stock': 25,
                'category': 'sewing-machines',
                'brand': 'brother',
                'is_featured': True,
                'is_new_arrival': True,
                'description_ar': 'ماكينة خياطة منزلية متعددة الوظائف بـ 60 نمط خياطة',
                'specs': [
                    {'key_ar': 'عدد الأنماط', 'key_en': 'Patterns', 'value_ar': '60 نمط', 'value_en': '60 Patterns'},
                    {'key_ar': 'الوزن', 'key_en': 'Weight', 'value_ar': '5.5 كجم', 'value_en': '5.5 kg'},
                ],
            },
            {
                'name_ar': 'ماكينة تطريز برذر PE800',
                'name_en': 'Brother PE800 Embroidery Machine',
                'slug': 'brother-pe800',
                'sku': 'BR-PE800',
                'price': 6800,
                'stock': 10,
                'category': 'embroidery-machines',
                'brand': 'brother',
                'is_featured': True,
                'is_new_arrival': True,
                'description_ar': 'ماكينة تطريز احترافية بشاشة لمس 5 بوصة',
                'specs': [
                    {'key_ar': 'حقل التطريز', 'key_en': 'Embroidery Field', 'value_ar': '130×180 مم', 'value_en': '130×180 mm'},
                ],
            },
            {
                'name_ar': 'ماكينة تطريز جوكي LB6900PRW',
                'name_en': 'Juki LB6900PRW Embroidery Machine',
                'slug': 'juki-lb6900prw',
                'sku': 'JK-LB6900',
                'price': 9200,
                'stock': 8,
                'category': 'embroidery-machines',
                'brand': 'juki',
                'is_featured': False,
                'is_new_arrival': True,
                'description_ar': 'ماكينة تطريز صناعية بتقنية متطورة',
                'specs': [],
            },
            {
                'name_ar': 'ماكينة قص يدوية KM-EBF',
                'name_en': 'KM-EBF Manual Cutting Machine',
                'slug': 'km-ebf-cutting',
                'sku': 'KM-EBF01',
                'price': 4500,
                'stock': 20,
                'category': 'cutting-machines',
                'brand': 'juki',
                'is_featured': False,
                'is_new_arrival': False,
                'description_ar': 'ماكينة قص يدوية للأقمشة بشفرة 8 بوصة',
                'specs': [
                    {'key_ar': 'طول الشفرة', 'key_en': 'Blade Length', 'value_ar': '8 بوصة', 'value_en': '8 inch'},
                ],
            },
            {
                'name_ar': 'ماكينة قص أوتوماتيك برذر BAS-342G',
                'name_en': 'Brother BAS-342G Auto Cutting Machine',
                'slug': 'brother-bas-342g',
                'sku': 'BR-BAS342G',
                'price': 15000,
                'stock': 5,
                'category': 'cutting-machines',
                'brand': 'brother',
                'is_featured': True,
                'is_new_arrival': False,
                'description_ar': 'ماكينة قص أوتوماتيك صناعية عالية الدقة',
                'specs': [],
            },
            {
                'name_ar': 'ماكينة خياطة جوكي MO-6714S',
                'name_en': 'Juki MO-6714S Overlock Machine',
                'slug': 'juki-mo-6714s',
                'sku': 'JK-MO6714S',
                'price': 7200,
                'stock': 12,
                'category': 'sewing-machines',
                'brand': 'juki',
                'is_featured': False,
                'is_new_arrival': False,
                'description_ar': 'ماكينة أوفرلوك صناعية عالية السرعة',
                'specs': [
                    {'key_ar': 'عدد الخيوط', 'key_en': 'Threads', 'value_ar': '5 خيوط', 'value_en': '5 Threads'},
                ],
            },
            {
                'name_ar': 'ماكينة خياطة برذر XR9550',
                'name_en': 'Brother XR9550 Computerized Machine',
                'slug': 'brother-xr9550',
                'sku': 'BR-XR9550',
                'price': 4100,
                'sale_price': 3600,
                'stock': 18,
                'category': 'sewing-machines',
                'brand': 'brother',
                'is_featured': False,
                'is_new_arrival': True,
                'description_ar': 'ماكينة خياطة مبرمجة بـ 165 نمط مدمج',
                'specs': [],
            },
            {
                'name_ar': 'ماكينة تطريز جوكي HW-1',
                'name_en': 'Juki HW-1 Multi-Head Embroidery',
                'slug': 'juki-hw-1',
                'sku': 'JK-HW1',
                'price': 35000,
                'stock': 3,
                'category': 'embroidery-machines',
                'brand': 'juki',
                'is_featured': True,
                'is_new_arrival': False,
                'description_ar': 'ماكينة تطريز صناعية متعددة الرؤوس للإنتاج الضخم',
                'specs': [],
            },
            {
                'name_ar': 'ماكينة قص برذر KE-430F',
                'name_en': 'Brother KE-430F Fabric Cutter',
                'slug': 'brother-ke-430f',
                'sku': 'BR-KE430F',
                'price': 5500,
                'stock': 15,
                'category': 'cutting-machines',
                'brand': 'brother',
                'is_featured': False,
                'is_new_arrival': True,
                'description_ar': 'ماكينة قص أقمشة احترافية بتقنية الشفرة الدوارة',
                'specs': [],
            },
        ]

        for data in products_data:
            specs = data.pop('specs', [])
            cat_slug = data.pop('category')
            brand_slug = data.pop('brand')
            data['category'] = categories[cat_slug]
            data['brand'] = brands[brand_slug]

            product, created = Product.objects.get_or_create(
                slug=data['slug'], defaults=data
            )
            if created:
                for spec in specs:
                    ProductSpec.objects.create(product=product, **spec)
                self.stdout.write(f'  ✓ تم إنشاء المنتج: {product.name_ar}')
            else:
                self.stdout.write(f'  - المنتج موجود: {product.name_ar}')

    def _create_static_pages(self):
        pages = [
            {'slug': 'about', 'title_ar': 'من نحن', 'title_en': 'About Us',
             'content_ar': 'مجموعة الصاوي — متخصصون في بيع وصيانة ماكينات الخياطة والتطريز والقص الصناعية منذ عام 1990.'},
            {'slug': 'contact', 'title_ar': 'تواصل معنا', 'title_en': 'Contact Us',
             'content_ar': 'للتواصل معنا: info@elsawy.com | 01234567890'},
            {'slug': 'terms', 'title_ar': 'الشروط والأحكام', 'title_en': 'Terms & Conditions',
             'content_ar': 'تخضع جميع المبيعات لشروط وأحكام مجموعة الصاوي.'},
            {'slug': 'privacy', 'title_ar': 'سياسة الخصوصية', 'title_en': 'Privacy Policy',
             'content_ar': 'نحن نحترم خصوصيتك ونحمي بياناتك الشخصية.'},
        ]
        for data in pages:
            page, created = StaticPage.objects.get_or_create(slug=data['slug'], defaults=data)
            if created:
                self.stdout.write(f'  ✓ تم إنشاء الصفحة: {data["title_ar"]}')
