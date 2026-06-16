"""
Notification service — email, Telegram, and WhatsApp (via OpenWA).
All senders are fire-and-forget: exceptions are logged, never raised.
"""
import hashlib
import hmac
import logging
import threading

import requests
from django.core.mail import EmailMultiAlternatives, get_connection

logger = logging.getLogger(__name__)


def _get_config():
    from .models import NotificationConfig
    return NotificationConfig.get()


# ── Phone number normalisation ────────────────────────────────────────────────

def normalize_phone_to_wa(phone: str) -> str:
    """
    Convert any phone format to a WhatsApp chat ID.
    Handles Egyptian (+20 / 01x) and international numbers.
    Returns '' if the number cannot be normalised.
    """
    if not phone:
        return ''
    digits = ''.join(c for c in phone if c.isdigit())
    if not digits:
        return ''
    # Egyptian local: 01xxxxxxxxx (11 digits) → prepend 2
    if len(digits) == 11 and digits.startswith('0'):
        digits = '2' + digits
    # 00-prefixed international
    elif digits.startswith('00') and len(digits) > 10:
        digits = digits[2:]
    return f'{digits}@c.us'


def wa_to_display_phone(wa_id: str) -> str:
    """Extract a human-readable phone from a WhatsApp chat ID."""
    return wa_id.replace('@c.us', '').replace('@g.us', '')


# ── Low-level senders ─────────────────────────────────────────────────────────

def _send_emails(subject: str, text_body: str, html_body: str | None = None, config=None, raise_on_error: bool = False):
    if config is None:
        config = _get_config()
    if not config.email_enabled:
        if raise_on_error:
            raise ValueError('البريد الإلكتروني غير مفعّل')
        return
    recipients = [e.strip() for e in config.recipient_emails if e and '@' in str(e)][:10]
    if not recipients:
        if raise_on_error:
            raise ValueError('لا يوجد بريد مستلمين مضبوط')
        return
    if not config.smtp_host or not config.smtp_username:
        if raise_on_error:
            raise ValueError('إعدادات SMTP غير مكتملة (Host / Username)')
        return
    try:
        conn = get_connection(
            backend='django.core.mail.backends.smtp.EmailBackend',
            host=config.smtp_host,
            port=config.smtp_port,
            username=config.smtp_username,
            password=config.smtp_password,
            use_tls=config.smtp_use_tls,
            fail_silently=False,
        )
        from_addr = f'{config.from_name} <{config.from_email or config.smtp_username}>'
        msg = EmailMultiAlternatives(subject, text_body, from_addr, recipients, connection=conn)
        if html_body:
            msg.attach_alternative(html_body, 'text/html')
        msg.send()
        logger.info('Notification email sent to %s', recipients)
    except Exception as exc:
        logger.error('Failed to send notification email: %s', exc)
        if raise_on_error:
            raise


def _send_telegram(text: str, config=None):
    if config is None:
        config = _get_config()
    if not config.telegram_enabled:
        return
    token = config.telegram_bot_token.strip()
    chat_ids = [str(c).strip() for c in config.telegram_chat_ids if str(c).strip()][:5]
    if not token or not chat_ids:
        return
    url = f'https://api.telegram.org/bot{token}/sendMessage'
    for chat_id in chat_ids:
        try:
            resp = requests.post(
                url,
                json={'chat_id': chat_id, 'text': text, 'parse_mode': 'HTML'},
                timeout=10,
            )
            if not resp.ok:
                logger.warning('Telegram error for chat %s: %s', chat_id, resp.text)
        except Exception as exc:
            logger.error('Telegram send error for %s: %s', chat_id, exc)


def _openwa_send(chat_id: str, text: str, config) -> bool:
    """Send a WhatsApp message via OpenWA to a specific chat ID."""
    base = config.openwa_base_url.rstrip('/')
    session = config.openwa_session_id.strip()
    api_key = config.openwa_api_key.strip()
    if not base or not session or not api_key:
        return False
    url = f'{base}/api/sessions/{session}/messages/send-text'
    try:
        resp = requests.post(
            url,
            json={'chatId': chat_id, 'text': text},
            headers={'X-API-Key': api_key, 'Content-Type': 'application/json'},
            timeout=15,
        )
        if resp.ok:
            return True
        logger.warning('OpenWA send failed to %s: %s', chat_id, resp.text[:200])
        return False
    except Exception as exc:
        logger.error('OpenWA send error to %s: %s', chat_id, exc)
        return False


def _openwa_send_document(chat_id: str, pdf_bytes: bytes, filename: str, caption: str, config) -> bool:
    """Send a PDF document via OpenWA send-document endpoint."""
    import base64
    base = config.openwa_base_url.rstrip('/')
    session = config.openwa_session_id.strip()
    api_key = config.openwa_api_key.strip()
    if not base or not session or not api_key:
        return False
    url = f'{base}/api/sessions/{session}/messages/send-document'
    try:
        b64 = base64.b64encode(pdf_bytes).decode('utf-8')
        resp = requests.post(
            url,
            json={
                'chatId': chat_id,
                'base64': b64,
                'mimetype': 'application/pdf',
                'filename': filename,
                'caption': caption,
            },
            headers={'X-API-Key': api_key, 'Content-Type': 'application/json'},
            timeout=30,
        )
        if resp.ok:
            return True
        logger.warning('OpenWA send-document failed to %s: %s', chat_id, resp.text[:200])
        return False
    except Exception as exc:
        logger.error('OpenWA send-document error to %s: %s', chat_id, exc)
        return False


def _send_whatsapp_to_phone(phone: str, text: str, config=None):
    """Send WhatsApp message to a single phone number."""
    if config is None:
        config = _get_config()
    if not config.whatsapp_enabled:
        return
    chat_id = normalize_phone_to_wa(phone)
    if not chat_id:
        logger.warning('Could not normalise phone: %s', phone)
        return
    _openwa_send(chat_id, text, config)


def _send_whatsapp_admins(text: str, config=None):
    """Send WhatsApp to all configured admin numbers."""
    if config is None:
        config = _get_config()
    if not config.whatsapp_enabled:
        return
    for number in (config.whatsapp_admin_numbers or [])[:5]:
        chat_id = normalize_phone_to_wa(str(number))
        if chat_id:
            _openwa_send(chat_id, text, config)


# ── Message templates ─────────────────────────────────────────────────────────

PAYMENT_MAP = {
    'cash_on_delivery': 'الدفع عند الاستلام',
    'instapay': 'InstaPay',
    'vodafone_cash': 'Vodafone Cash',
    'bank_transfer': 'تحويل بنكي',
    'other': 'أخرى',
}

STATUS_TEMPLATE_KEYS = {
    'confirmed':  'customer_status_confirmed_wa',
    'processing': 'customer_status_processing_wa',
    'shipped':    'customer_status_shipped_wa',
    'delivered':  'customer_status_delivered_wa',
    'cancelled':  'customer_status_cancelled_wa',
    'pending':    'customer_status_pending_wa',
}


def _render(key: str, context: dict) -> tuple[str, str]:
    """Render a template by key. Returns (subject, body). Falls back gracefully."""
    from .models import MessageTemplate
    tmpl = MessageTemplate.get(key)
    if tmpl:
        return tmpl.render(context)
    # Fallback: return empty so callers can handle
    return '', ''


def build_new_order_customer_msg(order) -> str:
    try:
        items_lines = '\n'.join(
            f'  • {item.product.name_ar if item.product else "منتج"} × {item.quantity} — {item.total_price} ج.م'
            for item in order.items.select_related('product').all()
        )
    except Exception:
        items_lines = '  (تفاصيل المنتجات غير متاحة)'

    date_str = order.created_at.strftime('%Y-%m-%d %H:%M') if order.created_at else ''
    payment = PAYMENT_MAP.get(order.payment_method, order.payment_method)
    estimated_days = ''
    try:
        if order.shipping_zone and order.shipping_zone.estimated_days:
            estimated_days = order.shipping_zone.estimated_days
    except Exception:
        pass

    ctx = {
        'order_id': order.pk,
        'customer_name': order.full_name,
        'date': date_str,
        'items_text': items_lines,
        'subtotal': order.subtotal,
        'shipping_fee': order.shipping_fee,
        'discount': order.discount_amount,
        'total': order.total,
        'payment_method': payment,
        'city': order.city,
        'governorate': order.governorate,
        'address': order.address,
        'estimated_days': estimated_days,
        'status_display': order.get_status_display(),
    }
    _, body = _render('customer_new_order_wa', ctx)
    if body:
        return body

    # Fallback: plain notification — no confirmation/cancellation prompts
    discount_line = f'\n🏷️ خصم: -{order.discount_amount} ج.م' if order.discount_amount else ''
    delivery_line = f'\n⏱️ مدة التوصيل: {estimated_days}' if estimated_days else ''
    return (
        f"مرحباً {order.full_name} 👋\n\n"
        f"تم استلام طلبك بنجاح ✅\n"
        f"──────────────────\n"
        f"📦 *المنتجات:*\n{items_lines}\n"
        f"──────────────────\n"
        f"💵 المجموع الفرعي: {order.subtotal} ج.م\n"
        f"🚚 الشحن: {order.shipping_fee} ج.م"
        f"{discount_line}\n"
        f"💰 *الإجمالي: {order.total} ج.م*\n"
        f"💳 طريقة الدفع: {payment}\n"
        f"📍 العنوان: {order.address}، {order.city} - {order.governorate}"
        f"{delivery_line}\n"
        f"🔖 الحالة: {order.get_status_display()}\n"
        f"──────────────────\n"
        f"شكراً لثقتك في *محمد الصاوي* ❤️"
    )


def build_status_update_customer_msg(order) -> str:
    tmpl_key = STATUS_TEMPLATE_KEYS.get(order.status, 'customer_status_pending_wa')
    ctx = {
        'order_id': order.pk,
        'customer_name': order.full_name,
        'status_display': order.get_status_display(),
    }
    _, body = _render(tmpl_key, ctx)
    return body


# ── Public API ────────────────────────────────────────────────────────────────

def notify_admins(
    subject: str,
    text_body: str,
    html_body: str | None = None,
    telegram_text: str | None = None,
    whatsapp_text: str | None = None,
):
    """Send email + Telegram + WhatsApp admin notifications in a background thread."""
    config = _get_config()
    tg_text = telegram_text or text_body
    wa_text = whatsapp_text or text_body

    def _run():
        _send_emails(subject, text_body, html_body, config)
        _send_telegram(tg_text, config)
        _send_whatsapp_admins(wa_text, config)

    threading.Thread(target=_run, daemon=True).start()


# Keep backward-compatible alias
def notify(subject: str, text_body: str, html_body: str | None = None, telegram_text: str | None = None):
    notify_admins(subject, text_body, html_body, telegram_text)


def notify_customer(phone: str, text: str):
    """Send WhatsApp to the customer's phone number in a background thread."""
    config = _get_config()
    if not config.whatsapp_enabled or not phone:
        return
    threading.Thread(
        target=_send_whatsapp_to_phone,
        args=(phone, text, config),
        daemon=True,
    ).start()


# ── Test helpers ──────────────────────────────────────────────────────────────

def test_email(config=None) -> tuple[bool, str]:
    if config is None:
        config = _get_config()
    try:
        _send_emails(
            subject='✅ اختبار إعدادات البريد — محمد الصاوي',
            text_body='تم إرسال هذه الرسالة للتحقق من صحة إعدادات البريد الإلكتروني.',
            config=config,
            raise_on_error=True,
        )
        return True, 'تم إرسال رسالة الاختبار بنجاح'
    except Exception as exc:
        return False, str(exc)


def test_telegram(config=None) -> tuple[bool, str]:
    if config is None:
        config = _get_config()
    token = config.telegram_bot_token.strip()
    chat_ids = [str(c).strip() for c in config.telegram_chat_ids if str(c).strip()][:5]
    if not token or not chat_ids:
        return False, 'Bot token أو Chat IDs غير مضبوطة'
    url = f'https://api.telegram.org/bot{token}/sendMessage'
    errors = []
    for chat_id in chat_ids:
        try:
            resp = requests.post(
                url,
                json={
                    'chat_id': chat_id,
                    'text': '✅ <b>اختبار إعدادات تيليجرام</b>\nتم الاتصال بنجاح من لوحة تحكم محمد الصاوي.',
                    'parse_mode': 'HTML',
                },
                timeout=10,
            )
            if not resp.ok:
                errors.append(f'Chat {chat_id}: {resp.json().get("description", resp.text)}')
        except Exception as exc:
            errors.append(f'Chat {chat_id}: {exc}')
    if errors:
        return False, ' | '.join(errors)
    return True, f'تم الإرسال بنجاح إلى {len(chat_ids)} محادثة'


def test_whatsapp(phone: str, config=None) -> tuple[bool, str]:
    if config is None:
        config = _get_config()
    if not config.whatsapp_enabled:
        return False, 'واتساب غير مفعّل'
    if not config.openwa_base_url or not config.openwa_api_key:
        return False, 'OpenWA URL أو API Key غير مضبوطة'
    chat_id = normalize_phone_to_wa(phone)
    if not chat_id:
        return False, 'رقم الهاتف غير صالح'
    success = _openwa_send(
        chat_id,
        '✅ *اختبار واتساب*\nتم الاتصال بنجاح من لوحة تحكم محمد الصاوي.',
        config,
    )
    if success:
        return True, f'تم الإرسال بنجاح إلى {phone}'
    return False, 'فشل الإرسال — تحقق من API Key والـ Session ID'


def register_openwa_webhook(webhook_url: str, config=None) -> tuple[bool, str]:
    """Register the webhook URL with OpenWA for message.received events."""
    if config is None:
        config = _get_config()
    if not config.openwa_base_url or not config.openwa_api_key:
        return False, 'OpenWA URL أو API Key غير مضبوطة'
    base = config.openwa_base_url.rstrip('/')
    session = config.openwa_session_id.strip()
    url = f'{base}/api/sessions/{session}/webhooks'
    payload = {
        'url': webhook_url,
        'events': ['message.received'],
    }
    if config.whatsapp_webhook_secret:
        payload['secret'] = config.whatsapp_webhook_secret
    try:
        resp = requests.post(
            url,
            json=payload,
            headers={'X-API-Key': config.openwa_api_key, 'Content-Type': 'application/json'},
            timeout=15,
        )
        if resp.ok:
            return True, 'تم تسجيل الـ Webhook بنجاح في OpenWA'
        return False, f'OpenWA error: {resp.text[:300]}'
    except Exception as exc:
        return False, str(exc)


def verify_openwa_signature(body: bytes, signature_header: str, secret: str) -> bool:
    """Verify HMAC-SHA256 signature from OpenWA webhook."""
    if not secret:
        return True  # no secret configured → skip verification
    if not signature_header:
        return False
    try:
        expected = 'sha256=' + hmac.new(
            secret.encode(), body, hashlib.sha256
        ).hexdigest()
        return hmac.compare_digest(expected, signature_header)
    except Exception:
        return False
