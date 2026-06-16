# ELSAWY E-COMMERCE — دليل التشغيل الكامل

> منصة تجارة إلكترونية متكاملة لمجموعة محمد الصاوي — وكيل ماكينات JACK الصناعية  
> **Backend:** Django 5 + Django REST Framework | **Frontend:** Next.js 14 | **Database:** PostgreSQL

---

## جدول المحتويات

1. [متطلبات النظام](#1-متطلبات-النظام)
2. [هيكل المشروع](#2-هيكل-المشروع)
3. [إعداد قاعدة البيانات PostgreSQL](#3-إعداد-قاعدة-البيانات-postgresql)
4. [إعداد الـ Backend (Django)](#4-إعداد-الـ-backend-django)
5. [إعداد الـ Frontend (Next.js)](#5-إعداد-الـ-frontend-nextjs)
6. [إعداد Cloudinary للصور](#6-إعداد-cloudinary-للصور)
7. [تشغيل للتطوير (Development)](#7-تشغيل-للتطوير-development)
8. [النشر على سيرفر Linux (Production)](#8-النشر-على-سيرفر-linux-production)
9. [النشر على Windows](#9-النشر-على-windows)
10. [إعداد Nginx](#10-إعداد-nginx)
11. [إعداد SSL مجاناً](#11-إعداد-ssl-مجاناً)
12. [الـ Admin Panel](#12-الـ-admin-panel)
13. [أوامر مفيدة](#13-أوامر-مفيدة)
14. [المنافذ الافتراضية](#14-المنافذ-الافتراضية)
15. [حل المشاكل الشائعة](#15-حل-المشاكل-الشائعة)

---

## 1. متطلبات النظام

| الأداة | الإصدار المطلوب | ملاحظة |
|--------|----------------|--------|
| Python | 3.10 أو أحدث | |
| Node.js | 18 أو أحدث | يُنصح بـ 20+ |
| npm | 9 أو أحدث | يأتي مع Node.js |
| PostgreSQL | 13 أو أحدث | |
| Git | أي إصدار | |
| Nginx | أي إصدار | للـ Production فقط |

---

## 2. هيكل المشروع

```
ELSAWY-E-COMMERCE/
├── backend/                    # Django REST API
│   ├── apps/
│   │   ├── accounts/          # المستخدمون والمصادقة
│   │   ├── products/          # المنتجات والفئات
│   │   ├── orders/            # الطلبات
│   │   ├── quotes/            # عروض الأسعار
│   │   ├── spare_parts/       # قطع الغيار
│   │   ├── services/          # الخدمات
│   │   ├── promotions/        # العروض الخاصة
│   │   ├── cms/               # إدارة المحتوى
│   │   ├── inventory/         # المخزون
│   │   ├── reports/           # التقارير
│   │   ├── notifications/     # الإشعارات
│   │   ├── production_lines/  # خطوط الإنتاج
│   │   └── analytics/         # الإحصائيات
│   ├── config/
│   │   ├── settings/
│   │   │   ├── base.py        # الإعدادات الأساسية
│   │   │   ├── dev.py         # إعدادات التطوير
│   │   │   └── prod.py        # إعدادات الإنتاج
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── requirements.txt
│   └── .env                   # متغيرات البيئة (أنشئه يدوياً)
├── frontend/                  # Next.js 14
│   ├── app/
│   │   ├── (store)/           # صفحات المتجر
│   │   └── admin/             # لوحة الإدارة
│   ├── components/
│   ├── lib/
│   ├── package.json
│   └── .env.local             # متغيرات البيئة (أنشئه يدوياً)
└── venv/                      # البيئة الافتراضية Python
```

---

## 3. إعداد قاعدة البيانات PostgreSQL

### على Linux (Ubuntu/Debian)

```bash
# تثبيت PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib -y

# تشغيل الخدمة
sudo systemctl start postgresql
sudo systemctl enable postgresql

# إنشاء المستخدم وقاعدة البيانات
sudo -u postgres psql <<EOF
CREATE DATABASE elsawy_db;
CREATE USER elsawy_user WITH PASSWORD 'Elsawy2024';
ALTER ROLE elsawy_user SET client_encoding TO 'utf8';
ALTER ROLE elsawy_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE elsawy_user SET timezone TO 'Africa/Cairo';
GRANT ALL PRIVILEGES ON DATABASE elsawy_db TO elsawy_user;
\q
EOF
```

### على Windows

1. حمّل PostgreSQL من: https://www.postgresql.org/download/windows/
2. ثبّته واختر كلمة مرور لـ `postgres`
3. افتح **pgAdmin** أو **SQL Shell (psql)** وشغّل:

```sql
CREATE DATABASE elsawy_db;
CREATE USER elsawy_user WITH PASSWORD 'Elsawy2024';
GRANT ALL PRIVILEGES ON DATABASE elsawy_db TO elsawy_user;
```

---

## 4. إعداد الـ Backend (Django)

### الخطوة 1 — استنساخ المشروع

```bash
git clone https://github.com/hossmekawy/ELSAWY-E-COMMERCE.git
cd ELSAWY-E-COMMERCE
```

### الخطوة 2 — إنشاء البيئة الافتراضية

**Linux/Mac:**
```bash
python3 -m venv venv
source venv/bin/activate
```

**Windows (CMD):**
```cmd
python -m venv venv
venv\Scripts\activate
```

**Windows (PowerShell):**
```powershell
python -m venv venv
venv\Scripts\Activate.ps1
```

### الخطوة 3 — تثبيت المتطلبات

```bash
pip install -r backend/requirements.txt
```

### الخطوة 4 — إنشاء ملف `.env`

أنشئ ملف `backend/.env` بالمحتوى التالي:

```env
# ============================================================
# Django
# ============================================================
SECRET_KEY=your-very-long-random-secret-key-change-this-now
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1,0.0.0.0

# ============================================================
# قاعدة البيانات
# ============================================================
DB_NAME=elsawy_db
DB_USER=elsawy_user
DB_PASSWORD=YOUR_DB_PASSWORD_HERE
DB_HOST=localhost
DB_PORT=5432

# ============================================================
# Cloudinary (للصور والميديا)
# ============================================================
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# ============================================================
# CORS
# ============================================================
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3008
```

> **تلميح لـ Production:** غيّر `DEBUG=False` وأضف الدومين في `ALLOWED_HOSTS`

### الخطوة 5 — تهيئة قاعدة البيانات

```bash
cd backend

# إنشاء الجداول
python manage.py migrate --settings=config.settings.dev

# إنشاء حساب الأدمن
python manage.py createsuperuser --settings=config.settings.dev

# (اختياري) تعبئة بيانات تجريبية
python manage.py seed_data --settings=config.settings.dev

# جمع الملفات الثابتة
python manage.py collectstatic --settings=config.settings.dev --noinput
```

---

## 5. إعداد الـ Frontend (Next.js)

### الخطوة 1 — تثبيت المكتبات

```bash
cd frontend
npm install
```

### الخطوة 2 — إنشاء ملف `.env.local`

أنشئ ملف `frontend/.env.local`:

```env
# عنوان الـ API — للتطوير المحلي
NEXT_PUBLIC_API_URL=http://localhost:8088/api/v1
INTERNAL_API_URL=http://localhost:8088/api/v1

# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=your_upload_preset

# Cookie Secret (32 حرف على الأقل)
COOKIE_SECRET=your-32-character-secret-key-here!
```

> **للـ Production:** استبدل `localhost:8088` بدومينك مثل `https://yourdomain.com`

---

## 6. إعداد Cloudinary للصور

الصور في هذا المشروع تُرفع على **Cloudinary** (مجاناً حتى 25GB).

1. سجّل على [cloudinary.com](https://cloudinary.com) مجاناً
2. من الـ Dashboard انسخ:
   - `Cloud Name`
   - `API Key`
   - `API Secret`
3. أنشئ **Upload Preset** غير موقّع (Unsigned):
   - روح إلى: Settings → Upload → Add upload preset
   - اختر `Signing Mode: Unsigned`
   - انسخ اسم الـ Preset
4. أضفهم في ملفات `.env` كما في الخطوتين 4 و5 أعلاه

---

## 7. تشغيل للتطوير (Development)

افتح **نافذتين** في الطرفية:

**نافذة 1 — Backend:**
```bash
cd ELSAWY-E-COMMERCE/backend
source ../venv/bin/activate        # Linux
# أو: ..\venv\Scripts\activate    # Windows
python manage.py runserver 0.0.0.0:8088 --settings=config.settings.dev
```

**نافذة 2 — Frontend:**
```bash
cd ELSAWY-E-COMMERCE/frontend
npm run dev
```

افتح المتصفح:
- **المتجر:** http://localhost:3000
- **الإدارة:** http://localhost:3000/admin
- **Django Admin:** http://localhost:8088/cp-mg-secure/
- **API Docs:** http://localhost:8088/api/docs/

---

## 8. النشر على سيرفر Linux (Production)

### الخطوة 1 — تثبيت المتطلبات على السيرفر

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install python3.10 python3.10-venv python3-pip nodejs npm nginx postgresql postgresql-contrib git -y

# تثبيت Node.js 20 (إذا النسخة قديمة)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

### الخطوة 2 — رفع الكود

```bash
cd /root   # أو /var/www
git clone https://github.com/hossmekawy/ELSAWY-E-COMMERCE.git
cd ELSAWY-E-COMMERCE
```

### الخطوة 3 — إعداد Backend

```bash
python3.10 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt

# أنشئ ملف .env في backend/
nano backend/.env
# (أضف المتغيرات كما في القسم 4 لكن بـ DEBUG=False ودومينك الحقيقي)

cd backend
python manage.py migrate --settings=config.settings.prod
python manage.py createsuperuser --settings=config.settings.prod
python manage.py collectstatic --settings=config.settings.prod --noinput
```

### الخطوة 4 — إعداد Frontend

```bash
cd /root/ELSAWY-E-COMMERCE/frontend

# أنشئ ملف .env.local
nano .env.local
# (أضف دومينك الحقيقي في NEXT_PUBLIC_API_URL)

npm install
npm run build
```

### الخطوة 5 — إنشاء Systemd Services

**Backend Service:**
```bash
sudo nano /etc/systemd/system/elsawy-backend.service
```
```ini
[Unit]
Description=Elsawy E-Commerce Django Backend
After=network.target postgresql.service

[Service]
User=root
Group=www-data
WorkingDirectory=/root/ELSAWY-E-COMMERCE/backend
Environment="DJANGO_SETTINGS_MODULE=config.settings.prod"
ExecStart=/root/ELSAWY-E-COMMERCE/venv/bin/gunicorn \
    --workers 3 \
    --timeout 120 \
    --bind 127.0.0.1:8088 \
    config.wsgi:application
Restart=on-failure
RestartSec=5s

[Install]
WantedBy=multi-user.target
```

**Frontend Service:**
```bash
sudo nano /etc/systemd/system/elsawy-frontend.service
```
```ini
[Unit]
Description=Elsawy E-Commerce Next.js Frontend
After=network.target

[Service]
User=root
Group=www-data
WorkingDirectory=/root/ELSAWY-E-COMMERCE/frontend
Environment=PORT=3008
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm start -- -p 3008
Restart=on-failure
RestartSec=5s

[Install]
WantedBy=multi-user.target
```

**تفعيل وتشغيل الخدمات:**
```bash
sudo systemctl daemon-reload
sudo systemctl enable elsawy-backend elsawy-frontend
sudo systemctl start elsawy-backend elsawy-frontend

# التحقق من الحالة
sudo systemctl status elsawy-backend
sudo systemctl status elsawy-frontend
```

---

## 9. النشر على Windows

### الخطوة 1 — تشغيل Backend بـ Waitress

```cmd
pip install waitress
```

أنشئ ملف `backend\run_server.bat`:
```bat
@echo off
cd /d C:\ELSAWY-E-COMMERCE\backend
call ..\venv\Scripts\activate
set DJANGO_SETTINGS_MODULE=config.settings.prod
waitress-serve --host=127.0.0.1 --port=8088 config.wsgi:application
```

### الخطوة 2 — تشغيل Frontend

أنشئ ملف `frontend\run_frontend.bat`:
```bat
@echo off
cd /d C:\ELSAWY-E-COMMERCE\frontend
npm start -- -p 3008
```

### الخطوة 3 — تشغيل كـ Windows Service (اختياري)

استخدم [NSSM](https://nssm.cc/download) لتشغيل الـ bat files كـ Windows Services:

```cmd
nssm install ElsawyBackend C:\ELSAWY-E-COMMERCE\backend\run_server.bat
nssm install ElsawyFrontend C:\ELSAWY-E-COMMERCE\frontend\run_frontend.bat
nssm start ElsawyBackend
nssm start ElsawyFrontend
```

---

## 10. إعداد Nginx

```bash
sudo nano /etc/nginx/sites-available/elsawy
```

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    client_max_body_size 20M;

    # ضغط الملفات
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml;

    # Django API
    location /api/v1/ {
        proxy_pass http://127.0.0.1:8088;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Django Admin
    location /cp-mg-secure/ {
        proxy_pass http://127.0.0.1:8088;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API Docs
    location /api/docs/ {
        proxy_pass http://127.0.0.1:8088;
        proxy_set_header Host $host;
    }

    # الملفات الثابتة Django
    location /static/ {
        alias /root/ELSAWY-E-COMMERCE/backend/staticfiles/;
        expires 1y;
        add_header Cache-Control "public, max-age=31536000";
    }

    # Next.js Frontend
    location / {
        proxy_pass http://127.0.0.1:3008;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

```bash
# تفعيل الإعداد
sudo ln -s /etc/nginx/sites-available/elsawy /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 11. إعداد SSL مجاناً

```bash
# تثبيت Certbot
sudo apt install certbot python3-certbot-nginx -y

# الحصول على شهادة SSL
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# التجديد التلقائي
sudo certbot renew --dry-run
```

---

## 12. الـ Admin Panel

| الرابط | الوصف |
|--------|-------|
| `/admin` | لوحة تحكم Next.js (المتجر) |
| `/cp-mg-secure/` | Django Admin |
| `/api/docs/` | توثيق الـ API (Swagger) |

**إنشاء مدير جديد:**
```bash
cd backend
python manage.py createsuperuser --settings=config.settings.prod
```

---

## 13. أوامر مفيدة

### Backend

```bash
# تفعيل البيئة الافتراضية
source venv/bin/activate   # Linux
venv\Scripts\activate      # Windows

# تشغيل الـ migrations بعد أي تعديل على الـ models
python manage.py makemigrations --settings=config.settings.dev
python manage.py migrate --settings=config.settings.dev

# تعبئة بيانات تجريبية
python manage.py seed_data --settings=config.settings.dev

# جمع الملفات الثابتة (للـ Production)
python manage.py collectstatic --settings=config.settings.prod --noinput

# إعادة تشغيل الـ Backend
sudo systemctl restart elsawy-backend

# مشاهدة الـ logs
sudo journalctl -u elsawy-backend -f
```

### Frontend

```bash
# تطوير
npm run dev

# بناء للـ Production
npm run build

# تشغيل الـ Production build
npm start -- -p 3008

# إعادة تشغيل الـ Frontend
sudo systemctl restart elsawy-frontend

# مشاهدة الـ logs
sudo journalctl -u elsawy-frontend -f
```

### قاعدة البيانات

```bash
# نسخ احتياطي
pg_dump -U elsawy_user elsawy_db > backup_$(date +%Y%m%d).sql

# استعادة نسخة احتياطية
psql -U elsawy_user elsawy_db < backup.sql

# الدخول على قاعدة البيانات
sudo -u postgres psql elsawy_db
```

---

## 14. المنافذ الافتراضية

| الخدمة | المنفذ | الوصف |
|--------|--------|-------|
| Django (Gunicorn) | `8088` | داخلي — لا يُكشف للإنترنت |
| Next.js | `3008` | داخلي — لا يُكشف للإنترنت |
| PostgreSQL | `5432` | داخلي فقط |
| Nginx HTTP | `80` | يُحوَّل لـ HTTPS |
| Nginx HTTPS | `443` | المنفذ العام |

---

## 15. حل المشاكل الشائعة

### ❌ خطأ: `could not connect to server: Connection refused` (PostgreSQL)
```bash
sudo systemctl start postgresql
sudo systemctl status postgresql
```

### ❌ خطأ: `ModuleNotFoundError`
```bash
source venv/bin/activate
pip install -r backend/requirements.txt
```

### ❌ خطأ: `CORS policy blocked`
تأكد من إضافة عنوان الـ Frontend في `backend/.env`:
```env
CORS_ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
```

### ❌ خطأ: `Error: Invalid src prop on next/image` (Cloudinary)
أضف في `frontend/next.config.js`:
```js
images: {
  domains: ['res.cloudinary.com']
}
```

### ❌ الصفحة تظهر 502 Bad Gateway على Nginx
```bash
# تحقق من أن الخدمات تعمل
sudo systemctl status elsawy-backend
sudo systemctl status elsawy-frontend

# إعادة تشغيل
sudo systemctl restart elsawy-backend elsawy-frontend
sudo systemctl reload nginx
```

### ❌ خطأ: `django.db.utils.OperationalError: FATAL: password authentication failed`
```bash
sudo -u postgres psql
ALTER USER elsawy_user WITH PASSWORD 'Elsawy2024';
\q
```

### ❌ الصور لا تظهر
- تأكد أن بيانات Cloudinary صحيحة في `.env` و `.env.local`
- تأكد أن الـ Upload Preset موجود وغير موقّع (Unsigned)

---

## معلومات المشروع

| | |
|--|--|
| **المطوّر** | مجموعة محمد الصاوي |
| **الإصدار** | v1.0.0.0 |
| **الدومين** | https://mohamedelsawy.com |
| **الـ Repository** | https://github.com/hossmekawy/ELSAWY-E-COMMERCE |
| **Django Admin** | `/cp-mg-secure/` |
| **API Docs** | `/api/docs/` |
