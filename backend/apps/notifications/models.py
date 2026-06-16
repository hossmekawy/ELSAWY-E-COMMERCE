from django.db import models


# ── Message Template Keys ─────────────────────────────────────────────────────

TEMPLATE_DEFS = [
    # key, Arabic name, channel, available_vars, default_subject, default_body
    (
        'customer_new_order_wa',
        'تأكيد الطلب للعميل (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'date', 'items_text', 'subtotal', 'shipping_fee', 'discount', 'total', 'payment_method', 'city', 'governorate', 'address', 'status_display'],
        '',
        'مرحباً {customer_name} 👋\n\nتم استلام طلبك بنجاح ✅\n──────────────────\n📦 *المنتجات:*\n{items_text}\n──────────────────\n💵 المجموع الفرعي: {subtotal} ج.م\n🚚 الشحن: {shipping_fee} ج.م\n💰 *الإجمالي: {total} ج.م*\n💳 طريقة الدفع: {payment_method}\n📍 العنوان: {address}، {city} - {governorate}\n🔖 الحالة: {status_display}\n──────────────────\nلتأكيد طلبك رد بـ *تأكيد*\nلإلغاء طلبك رد بـ *إلغاء*\n\nشكراً لثقتك في *محمد الصاوي* ❤️',
    ),
    (
        'customer_status_confirmed_wa',
        'تحديث الطلب للعميل — تم تأكيده (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'status_display'],
        '',
        'السلام عليكم {customer_name} 👋\n\n🎉 *تحديث طلبك #{order_id}*\n\nالحالة الجديدة: *{status_display}*\n\nتم تأكيد طلبك وسيبدأ التجهيز قريباً!\n\nللاستفسار يمكنك الرد على هذه الرسالة.\nشكراً — *محمد الصاوي* 🙏',
    ),
    (
        'customer_status_processing_wa',
        'تحديث الطلب للعميل — قيد التجهيز (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'status_display'],
        '',
        'السلام عليكم {customer_name} 👋\n\n⚙️ *تحديث طلبك #{order_id}*\n\nالحالة الجديدة: *{status_display}*\n\nطلبك قيد التجهيز والتعبئة الآن.\n\nللاستفسار يمكنك الرد على هذه الرسالة.\nشكراً — *محمد الصاوي* 🙏',
    ),
    (
        'customer_status_shipped_wa',
        'تحديث الطلب للعميل — تم الشحن (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'status_display'],
        '',
        'السلام عليكم {customer_name} 👋\n\n🚚 *تحديث طلبك #{order_id}*\n\nالحالة الجديدة: *{status_display}*\n\nتم شحن طلبك وهو في طريقه إليك!\n\nللاستفسار يمكنك الرد على هذه الرسالة.\nشكراً — *محمد الصاوي* 🙏',
    ),
    (
        'customer_status_delivered_wa',
        'تحديث الطلب للعميل — تم التسليم (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'status_display'],
        '',
        'السلام عليكم {customer_name} 👋\n\n😊 *تحديث طلبك #{order_id}*\n\nالحالة الجديدة: *{status_display}*\n\nتم تسليم طلبك بنجاح. نتمنى أن ينال إعجابك!\n\nللاستفسار يمكنك الرد على هذه الرسالة.\nشكراً — *محمد الصاوي* 🙏',
    ),
    (
        'customer_status_cancelled_wa',
        'تحديث الطلب للعميل — ملغي (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'status_display'],
        '',
        'السلام عليكم {customer_name} 👋\n\n❌ *تحديث طلبك #{order_id}*\n\nالحالة الجديدة: *{status_display}*\n\nتم إلغاء طلبك. للاستفسار يرجى التواصل معنا.\n\nللاستفسار يمكنك الرد على هذه الرسالة.\nشكراً — *محمد الصاوي* 🙏',
    ),
    (
        'customer_status_pending_wa',
        'تحديث الطلب للعميل — قيد المراجعة (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'status_display'],
        '',
        'السلام عليكم {customer_name} 👋\n\n⏳ *تحديث طلبك #{order_id}*\n\nالحالة الجديدة: *{status_display}*\n\nطلبك قيد المراجعة.\n\nللاستفسار يمكنك الرد على هذه الرسالة.\nشكراً — *محمد الصاوي* 🙏',
    ),
    (
        'admin_new_order_email',
        'طلب جديد للإدارة (إيميل)',
        'email',
        ['order_id', 'customer_name', 'phone', 'email', 'governorate', 'city', 'address', 'payment_method', 'items_text', 'subtotal', 'shipping_fee', 'discount', 'total'],
        '🛒 طلب جديد #{order_id} — {customer_name}',
        'طلب جديد تم استلامه\n\nرقم الطلب: #{order_id}\nالعميل: {customer_name}\nالهاتف: {phone}\nالبريد: {email}\nالمحافظة: {governorate} — {city}\nالعنوان: {address}\nطريقة الدفع: {payment_method}\n\nالمنتجات:\n{items_text}\n\nالإجمالي الفرعي: {subtotal} ج.م\nالشحن: {shipping_fee} ج.م\nالخصم: {discount} ج.م\nالإجمالي: {total} ج.م',
    ),
    (
        'admin_new_order_telegram',
        'طلب جديد للإدارة (تيليجرام)',
        'telegram',
        ['order_id', 'customer_name', 'phone', 'governorate', 'city', 'payment_method', 'total'],
        '',
        '🛒 <b>طلب جديد #{order_id}</b>\n👤 {customer_name} | 📞 {phone}\n📍 {governorate} — {city}\n💳 {payment_method}\n💰 الإجمالي: <b>{total} ج.م</b>',
    ),
    (
        'admin_new_order_wa',
        'طلب جديد للإدارة (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'phone', 'governorate', 'city', 'payment_method', 'total'],
        '',
        '🛒 *طلب جديد #{order_id}*\n👤 {customer_name}\n📞 {phone}\n📍 {governorate} — {city}\n💳 {payment_method}\n💰 الإجمالي: *{total} ج.م*',
    ),
    (
        'admin_status_email',
        'تحديث حالة الطلب للإدارة (إيميل)',
        'email',
        ['order_id', 'customer_name', 'phone', 'status_display'],
        '📦 تحديث طلب #{order_id} — {status_display}',
        'تم تحديث حالة الطلب\n\nرقم الطلب: #{order_id}\nالعميل: {customer_name}\nالهاتف: {phone}\nالحالة الجديدة: {status_display}',
    ),
    (
        'admin_status_telegram',
        'تحديث حالة الطلب للإدارة (تيليجرام)',
        'telegram',
        ['order_id', 'customer_name', 'phone', 'status_display'],
        '',
        '📦 <b>تحديث طلب #{order_id}</b>\n👤 {customer_name} | 📞 {phone}\nالحالة: <b>{status_display}</b>',
    ),
    (
        'admin_status_wa',
        'تحديث حالة الطلب للإدارة (واتساب)',
        'whatsapp',
        ['order_id', 'customer_name', 'phone', 'status_display'],
        '',
        '📦 *تحديث طلب #{order_id}*\n👤 {customer_name}\n📞 {phone}\nالحالة: *{status_display}*',
    ),
    (
        'admin_new_quote_email',
        'طلب عرض سعر للإدارة (إيميل)',
        'email',
        ['full_name', 'company_name', 'phone', 'email', 'product', 'quantity', 'notes'],
        '📋 طلب عرض سعر جديد — {full_name}',
        'طلب عرض سعر جديد\n\nالاسم: {full_name}\nالشركة: {company_name}\nالهاتف: {phone}\nالبريد: {email}\nالمنتج: {product}\nالكمية: {quantity}\nملاحظات: {notes}',
    ),
    (
        'admin_new_quote_telegram',
        'طلب عرض سعر للإدارة (تيليجرام)',
        'telegram',
        ['full_name', 'company_name', 'phone', 'email', 'quantity'],
        '',
        '📋 <b>طلب عرض سعر جديد</b>\n👤 {full_name} ({company_name})\n📞 {phone} | ✉️ {email}\n📦 الكمية: {quantity}',
    ),
    (
        'admin_new_quote_wa',
        'طلب عرض سعر للإدارة (واتساب)',
        'whatsapp',
        ['full_name', 'company_name', 'phone', 'quantity'],
        '',
        '📋 *طلب عرض سعر جديد*\n👤 {full_name}\n📞 {phone}\n📦 الكمية: {quantity}',
    ),
    (
        'admin_new_contact_email',
        'رسالة تواصل للإدارة (إيميل)',
        'email',
        ['name', 'email', 'phone', 'message'],
        '✉️ رسالة تواصل جديدة من {name}',
        'رسالة تواصل جديدة\n\nالاسم: {name}\nالبريد: {email}\nالهاتف: {phone}\n\nالرسالة:\n{message}',
    ),
    (
        'admin_new_contact_telegram',
        'رسالة تواصل للإدارة (تيليجرام)',
        'telegram',
        ['name', 'email', 'phone', 'message'],
        '',
        '✉️ <b>رسالة تواصل جديدة</b>\n👤 {name} | ✉️ {email}\n💬 {message}',
    ),
    (
        'admin_new_contact_wa',
        'رسالة تواصل للإدارة (واتساب)',
        'whatsapp',
        ['name', 'email', 'phone', 'message'],
        '',
        '✉️ *رسالة تواصل جديدة*\n👤 {name}\n📞 {phone}\n💬 {message}',
    ),
]


class MessageTemplate(models.Model):
    CHANNEL_CHOICES = [
        ('email', 'إيميل'),
        ('telegram', 'تيليجرام'),
        ('whatsapp', 'واتساب'),
    ]

    key = models.CharField(max_length=100, unique=True, verbose_name='المفتاح')
    name = models.CharField(max_length=200, verbose_name='الاسم')
    channel = models.CharField(max_length=20, choices=CHANNEL_CHOICES, verbose_name='القناة')
    available_vars = models.JSONField(default=list, verbose_name='المتغيرات المتاحة')
    subject = models.CharField(max_length=500, blank=True, default='', verbose_name='موضوع الإيميل')
    body = models.TextField(verbose_name='نص الرسالة')
    default_subject = models.CharField(max_length=500, blank=True, default='', verbose_name='الموضوع الافتراضي')
    default_body = models.TextField(verbose_name='النص الافتراضي')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'قالب رسالة'
        verbose_name_plural = 'قوالب الرسائل'
        ordering = ['key']

    def __str__(self):
        return self.name

    def reset_to_default(self):
        self.subject = self.default_subject
        self.body = self.default_body
        self.save()

    def render(self, context: dict) -> tuple[str, str]:
        """Returns (subject, body) with {var} placeholders replaced."""
        body = self.body
        subject = self.subject
        for k, v in context.items():
            placeholder = '{' + k + '}'
            val = str(v) if v is not None else ''
            body = body.replace(placeholder, val)
            subject = subject.replace(placeholder, val)
        return subject, body

    @classmethod
    def get(cls, key: str) -> 'MessageTemplate | None':
        try:
            return cls.objects.get(key=key)
        except cls.DoesNotExist:
            return None


class WhatsAppInboundLog(models.Model):
    ACTION_CHOICES = [
        ('confirm', 'تأكيد طلب'),
        ('cancel', 'إلغاء طلب'),
        ('none', 'رسالة عادية'),
    ]

    from_id = models.CharField(max_length=100, verbose_name='معرّف المُرسِل')
    display_phone = models.CharField(max_length=30, blank=True, default='', verbose_name='رقم الهاتف')
    notify_name = models.CharField(max_length=200, blank=True, default='', verbose_name='اسم المُرسِل')
    body = models.TextField(blank=True, default='', verbose_name='نص الرسالة')
    matched_action = models.CharField(max_length=10, choices=ACTION_CHOICES, default='none', verbose_name='الإجراء')
    matched_order = models.ForeignKey(
        'orders.Order', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='whatsapp_inbound_logs', verbose_name='الطلب المرتبط',
    )
    note = models.CharField(max_length=300, blank=True, default='', verbose_name='ملاحظة')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='التاريخ')

    class Meta:
        verbose_name = 'رسالة واتساب واردة'
        verbose_name_plural = 'رسائل واتساب واردة'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.display_phone or self.from_id} — {self.get_matched_action_display()}'


class NotificationConfig(models.Model):
    # ── Email ──────────────────────────────────────────────────────────────────
    email_enabled = models.BooleanField(default=False, verbose_name='تفعيل البريد الإلكتروني')
    smtp_host = models.CharField(max_length=200, blank=True, default='smtp.gmail.com', verbose_name='SMTP Host')
    smtp_port = models.PositiveIntegerField(default=587, verbose_name='SMTP Port')
    smtp_use_tls = models.BooleanField(default=True, verbose_name='استخدام TLS')
    smtp_username = models.CharField(max_length=200, blank=True, default='', verbose_name='اسم المستخدم (SMTP)')
    smtp_password = models.CharField(max_length=500, blank=True, default='', verbose_name='كلمة المرور (SMTP)')
    from_email = models.CharField(max_length=200, blank=True, default='', verbose_name='البريد المُرسِل')
    from_name = models.CharField(max_length=200, blank=True, default='محمد الصاوي', verbose_name='اسم المُرسِل')
    recipient_emails = models.JSONField(
        default=list, blank=True,
        verbose_name='بريد المستلمين (حتى 10)',
        help_text='قائمة بعناوين البريد الإلكتروني للمستلمين — بحد أقصى 10 عناوين',
    )

    # ── Telegram ───────────────────────────────────────────────────────────────
    telegram_enabled = models.BooleanField(default=False, verbose_name='تفعيل تيليجرام')
    telegram_bot_token = models.CharField(max_length=500, blank=True, default='', verbose_name='Bot Token')
    telegram_chat_ids = models.JSONField(
        default=list, blank=True,
        verbose_name='Chat IDs (حتى 5)',
        help_text='قائمة بـ Chat IDs الخاصة بالمستلمين — بحد أقصى 5',
    )

    # ── WhatsApp via OpenWA ────────────────────────────────────────────────────
    whatsapp_enabled = models.BooleanField(default=False, verbose_name='تفعيل واتساب (OpenWA)')
    openwa_base_url = models.CharField(
        max_length=300, blank=True, default='http://localhost:2785',
        verbose_name='OpenWA Base URL',
        help_text='مثال: http://localhost:2785 أو https://wa.yourserver.com',
    )
    openwa_api_key = models.CharField(max_length=500, blank=True, default='', verbose_name='OpenWA API Key')
    openwa_session_id = models.CharField(
        max_length=100, blank=True, default='my-session',
        verbose_name='Session ID',
        help_text='اسم الجلسة الذي أنشأته في OpenWA',
    )
    # Admin WhatsApp numbers to receive notifications (up to 5)
    whatsapp_admin_numbers = models.JSONField(
        default=list, blank=True,
        verbose_name='أرقام الإدارة على واتساب (حتى 5)',
        help_text='أرقام واتساب للإدارة لاستلام الإشعارات — بحد أقصى 5',
    )
    whatsapp_webhook_secret = models.CharField(
        max_length=200, blank=True, default='',
        verbose_name='Webhook Secret',
        help_text='سر الـ HMAC للتحقق من صحة طلبات OpenWA — اتركه فارغاً لتعطيل التحقق',
    )
    # Send confirmations to customers
    notify_customer_on_order = models.BooleanField(
        default=True, verbose_name='تأكيد الطلب للعميل',
        help_text='إرسال رسالة واتساب للعميل فور استلام طلبه',
    )
    notify_customer_on_status = models.BooleanField(
        default=True, verbose_name='تحديث حالة الطلب للعميل',
        help_text='إرسال رسالة واتساب للعميل عند تغيير حالة طلبه',
    )

    # ── Admin Event Toggles ────────────────────────────────────────────────────
    notify_new_order = models.BooleanField(default=True, verbose_name='طلب جديد (للإدارة)')
    notify_order_status = models.BooleanField(default=True, verbose_name='تغيير حالة الطلب (للإدارة)')
    notify_new_quote = models.BooleanField(default=True, verbose_name='طلب عرض سعر جديد')
    notify_new_contact = models.BooleanField(default=True, verbose_name='رسالة تواصل جديدة')
    notify_new_service = models.BooleanField(default=True, verbose_name='طلب صيانة جديد')

    class Meta:
        verbose_name = 'إعدادات الإشعارات'
        verbose_name_plural = 'إعدادات الإشعارات'

    def save(self, *args, **kwargs):
        self.pk = 1
        if isinstance(self.recipient_emails, list):
            self.recipient_emails = self.recipient_emails[:10]
        if isinstance(self.telegram_chat_ids, list):
            self.telegram_chat_ids = self.telegram_chat_ids[:5]
        if isinstance(self.whatsapp_admin_numbers, list):
            self.whatsapp_admin_numbers = self.whatsapp_admin_numbers[:5]
        super().save(*args, **kwargs)

    @classmethod
    def get(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return 'إعدادات الإشعارات'
