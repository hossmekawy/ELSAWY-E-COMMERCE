import json
import logging

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import NotificationConfig, MessageTemplate
from .serializers import NotificationConfigSerializer, MessageTemplateSerializer
from .service import (
    notify_admins, test_email, test_telegram, test_whatsapp,
    register_openwa_webhook, verify_openwa_signature,
    normalize_phone_to_wa, wa_to_display_phone,
)

logger = logging.getLogger(__name__)


class NotificationConfigView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        config = NotificationConfig.get()
        return Response(NotificationConfigSerializer(config).data)

    def put(self, request):
        config = NotificationConfig.get()
        serializer = NotificationConfigSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def patch(self, request):
        return self.put(request)


class TestEmailView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        config = NotificationConfig.get()
        success, message = test_email(config)
        code = status.HTTP_200_OK if success else status.HTTP_400_BAD_REQUEST
        return Response({'success': success, 'message': message}, status=code)


class TestTelegramView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        config = NotificationConfig.get()
        success, message = test_telegram(config)
        code = status.HTTP_200_OK if success else status.HTTP_400_BAD_REQUEST
        return Response({'success': success, 'message': message}, status=code)


class TestWhatsAppView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        phone = request.data.get('phone', '').strip()
        if not phone:
            return Response({'success': False, 'message': 'رقم الهاتف مطلوب'}, status=status.HTTP_400_BAD_REQUEST)
        config = NotificationConfig.get()
        success, message = test_whatsapp(phone, config)
        code = status.HTTP_200_OK if success else status.HTTP_400_BAD_REQUEST
        return Response({'success': success, 'message': message}, status=code)


class RegisterWhatsAppWebhookView(APIView):
    """
    Admin calls this to auto-register the webhook URL with OpenWA.
    The webhook URL is derived from the request's host.
    """
    permission_classes = [IsAdminUser]

    def post(self, request):
        # Allow override from body, otherwise auto-build from request (always HTTPS)
        webhook_url = request.data.get('webhook_url', '').strip()
        if not webhook_url:
            webhook_url = f'https://{request.get_host()}/api/v1/notifications/whatsapp-webhook/'

        config = NotificationConfig.get()
        success, message = register_openwa_webhook(webhook_url, config)
        code = status.HTTP_200_OK if success else status.HTTP_400_BAD_REQUEST
        return Response({'success': success, 'message': message, 'webhook_url': webhook_url}, status=code)


# ── Keyword sets for order confirmation flow ──────────────────────────────────

CONFIRM_KEYWORDS = {
    'تأكيد', 'تاكيد', 'تأكيد الطلب', 'تاكيد الطلب',
    'نعم', 'اه', 'أيوه', 'ايوه', 'اوك', 'اوكي', 'تمام', 'موافق', 'صح', 'صحيح',
    'ok', 'okay', 'yes', 'confirm', '1',
}

CANCEL_KEYWORDS = {
    'إلغاء', 'الغاء', 'إلغائه', 'الغائه', 'إلغاء الطلب', 'الغاء الطلب',
    'لا', 'لأ', 'لا شكرا', 'لا شكراً',
    'no', 'cancel', '2',
}


import re

# Invisible/formatting Unicode characters that some WhatsApp clients inject
# into Arabic replies (RTL/LTR marks, zero-width chars, BOM, embedding marks).
_INVISIBLE_CHARS_RE = re.compile(
    '[​-‏‪-‮⁦-⁩﻿]'
)
# Anything that's not a "word" character (letters incl. Arabic, digits, underscore) or whitespace
# — strips emoji, punctuation, symbols.
_NON_WORD_RE = re.compile(r'[^\w\s]', re.UNICODE)


def _normalize_kw(text: str) -> str:
    text = _INVISIBLE_CHARS_RE.sub('', text)
    text = text.strip().lower()
    text = _NON_WORD_RE.sub(' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    # Normalize alef variants
    text = re.sub(r'[أإآا]', 'ا', text)
    return text


CONFIRM_KEYWORDS_NORM = {_normalize_kw(k) for k in CONFIRM_KEYWORDS}
CANCEL_KEYWORDS_NORM = {_normalize_kw(k) for k in CANCEL_KEYWORDS}


def _matches_keyword(normalized_text: str, keyword_set: set) -> bool:
    """True if the normalized text equals a keyword, or starts with one as its first word."""
    if not normalized_text:
        return False
    if normalized_text in keyword_set:
        return True
    first_word = normalized_text.split(' ', 1)[0]
    return first_word in keyword_set


class WhatsAppWebhookView(APIView):
    """
    Receives incoming messages from OpenWA.
    - Confirm/cancel keywords → auto-update order status.
    - Everything else → forward to admin channels.
    """
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        # OpenWA sends GET health-checks alongside POST events — return 200 OK
        return Response({'ok': True})

    def post(self, request):
        config = NotificationConfig.get()

        # HMAC verification
        if config.whatsapp_webhook_secret:
            sig = request.META.get('HTTP_X_HUB_SIGNATURE_256', '')
            if not verify_openwa_signature(request.body, sig, config.whatsapp_webhook_secret):
                logger.warning('OpenWA webhook: invalid signature')
                return Response({'error': 'invalid signature'}, status=status.HTTP_403_FORBIDDEN)

        try:
            payload = json.loads(request.body)
        except json.JSONDecodeError:
            return Response({'error': 'invalid JSON'}, status=status.HTTP_400_BAD_REQUEST)

        event = payload.get('event', '')
        if event != 'message.received':
            return Response({'ok': True})

        data = payload.get('data', {})
        from_id: str = data.get('from', '')
        body: str = data.get('body', '').strip()
        notify_name: str = data.get('notifyName', '') or data.get('pushName', '')
        msg_type: str = data.get('type', 'chat')

        # Ignore messages sent by the bot itself
        if data.get('fromMe', False):
            return Response({'ok': True})

        # Ignore group messages and non-text
        if from_id.endswith('@g.us') or msg_type not in ('chat', 'text'):
            return Response({'ok': True})

        if not body:
            return Response({'ok': True})

        is_lid = from_id.endswith('@lid')
        display_phone = wa_to_display_phone(from_id)
        sender_label = f'{notify_name} ({display_phone})' if notify_name else display_phone
        kw = _normalize_kw(body)
        is_confirm = _matches_keyword(kw, CONFIRM_KEYWORDS_NORM)
        is_cancel = _matches_keyword(kw, CANCEL_KEYWORDS_NORM)

        logger.info(
            'WhatsApp inbound from %s (lid=%s): body=%r normalized=%r confirm=%s cancel=%s',
            display_phone, is_lid, body, kw, is_confirm, is_cancel,
        )

        # ── Order confirmation / cancellation flow ────────────────────────────
        if is_confirm or is_cancel:
            return self._handle_order_reply(from_id, display_phone, sender_label, is_confirm, is_lid, config)

        # ── Regular message → forward to admins ───────────────────────────────
        order_info = ''
        try:
            from apps.orders.models import Order
            from .models import WhatsAppInboundLog
            orders = Order.objects.filter(phone__icontains=display_phone[-9:]).order_by('-created_at')[:1] if display_phone else []
            if orders:
                o = orders[0]
                order_info = f'\n📦 آخر طلب: #{o.pk} — {o.get_status_display()} — {o.total} ج.م'
            WhatsAppInboundLog.objects.create(
                from_id=from_id, display_phone=display_phone, notify_name=notify_name,
                body=body, matched_action='none',
                matched_order=orders[0] if orders else None,
                note='@lid sender — phone unverified' if is_lid else '',
            )
        except Exception:
            pass

        subject = f'💬 رد واتساب من {sender_label}'
        text = (
            f'رسالة واردة على واتساب\n\n'
            f'👤 المُرسِل: {sender_label}\n'
            f'📱 Chat ID: {from_id}\n'
            f'{order_info}\n\n'
            f'💬 الرسالة:\n{body}'
        )
        tg = (
            f'💬 <b>رد واتساب</b>\n'
            f'👤 {sender_label}{order_info}\n\n'
            f'<i>{body[:800]}</i>'
        )
        wa = (
            f'💬 *رد واتساب من {sender_label}*\n'
            f'{order_info}\n\n'
            f'{body[:800]}'
        )
        notify_admins(subject, text, telegram_text=tg, whatsapp_text=wa)
        logger.info('WhatsApp reply forwarded from %s', from_id)
        return Response({'ok': True})

    def _handle_order_reply(self, from_id, display_phone, sender_label, is_confirm, is_lid, config):
        from apps.orders.models import Order
        from .models import MessageTemplate, WhatsAppInboundLog
        from .service import _openwa_send

        action = 'تأكيد' if is_confirm else 'إلغاء'
        new_status = 'confirmed' if is_confirm else 'cancelled'
        matched_action = 'confirm' if is_confirm else 'cancel'
        phone_suffix = display_phone[-9:] if len(display_phone) >= 9 else display_phone

        order = None
        if phone_suffix:
            try:
                order = (
                    Order.objects
                    .filter(phone__icontains=phone_suffix, status='pending')
                    .order_by('-created_at')
                    .first()
                )
            except Exception as exc:
                logger.error('Webhook order lookup error: %s', exc)

        if order:
            # Update order status — signals fire automatically
            order.status = new_status
            order.save(update_fields=['status'])
            logger.info('Order #%s %s via WhatsApp by %s', order.pk, new_status, display_phone)

            # Send immediate response to customer
            tmpl_key = 'customer_confirm_success_wa' if is_confirm else 'customer_cancel_success_wa'
            tmpl = MessageTemplate.get(tmpl_key)
            ctx = {'order_id': order.pk, 'customer_name': order.full_name}
            if tmpl:
                _, msg = tmpl.render(ctx)
            else:
                msg = (
                    f'✅ تم تأكيد طلبك #{order.pk} بنجاح!' if is_confirm
                    else f'❌ تم إلغاء طلبك #{order.pk}.'
                )
            _openwa_send(from_id, msg, config)

            # Notify admins about the action
            admin_wa = (
                f'{"✅" if is_confirm else "❌"} *{action} طلب عبر واتساب*\n'
                f'👤 {sender_label}\n'
                f'📦 طلب #{order.pk} — الإجمالي: {order.total} ج.م\n'
                f'الحالة الجديدة: *{order.get_status_display()}*'
            )
            admin_tg = (
                f'{"✅" if is_confirm else "❌"} <b>{action} طلب عبر واتساب</b>\n'
                f'👤 {sender_label}\n'
                f'📦 طلب #{order.pk} — {order.total} ج.م\n'
                f'الحالة: <b>{order.get_status_display()}</b>'
            )
            admin_email = (
                f'{action} طلب عبر واتساب\n\n'
                f'العميل: {sender_label}\n'
                f'الطلب: #{order.pk}\n'
                f'الإجمالي: {order.total} ج.م\n'
                f'الحالة الجديدة: {order.get_status_display()}'
            )
            notify_admins(
                f'{"✅" if is_confirm else "❌"} {action} طلب #{order.pk} عبر واتساب',
                admin_email,
                telegram_text=admin_tg,
                whatsapp_text=admin_wa,
            )
            WhatsAppInboundLog.objects.create(
                from_id=from_id, display_phone=display_phone, notify_name=sender_label,
                body=action, matched_action=matched_action, matched_order=order,
            )
            return Response({'ok': True})

        # No pending order for this phone — check the most recent order of any status
        recent_order = None
        if phone_suffix:
            try:
                recent_order = Order.objects.filter(phone__icontains=phone_suffix).order_by('-created_at').first()
            except Exception:
                recent_order = None

        if recent_order:
            status_msgs = {
                'confirmed': f'✅ طلبك #{recent_order.pk} تم تأكيده بالفعل، شكراً لك!',
                'cancelled': f'❌ طلبك #{recent_order.pk} تم إلغاؤه بالفعل.',
                'processing': f'⚙️ طلبك #{recent_order.pk} قيد التجهيز حالياً.',
                'shipped': f'🚚 طلبك #{recent_order.pk} تم شحنه بالفعل وهو في طريقه إليك.',
                'delivered': f'😊 طلبك #{recent_order.pk} تم تسليمه بالفعل. شكراً لثقتك!',
            }
            msg = status_msgs.get(
                recent_order.status,
                f'طلبك #{recent_order.pk} — حالته الحالية: {recent_order.get_status_display()}.',
            )
            _openwa_send(from_id, msg, config)
            logger.info(
                'WhatsApp %s: order #%s for %s already in status %s',
                action, recent_order.pk, display_phone, recent_order.status,
            )
            WhatsAppInboundLog.objects.create(
                from_id=from_id, display_phone=display_phone, notify_name=sender_label,
                body=action, matched_action=matched_action, matched_order=recent_order,
                note=f'order already {recent_order.status}',
            )
            return Response({'ok': True})

        # Truly nothing found for this phone
        tmpl = MessageTemplate.get('customer_no_pending_order_wa')
        if tmpl:
            _, msg = tmpl.render({'customer_name': sender_label})
        else:
            msg = 'لم نجد طلباً معلقاً مرتبطاً برقمك. يمكنك التواصل معنا مباشرة.'
        _openwa_send(from_id, msg, config)
        logger.info('WhatsApp %s: no order at all for %s (lid=%s)', action, display_phone, is_lid)

        if is_lid:
            # @lid sender ids don't carry a real phone number — alert admins so a human can follow up.
            notify_admins(
                f'⚠️ رد {action} من حساب واتساب بمعرف مرتبط (@lid)',
                f'وصل رد "{action}" من {sender_label} لكن تعذّر التحقق من رقم الهاتف (معرف @lid).\nمعرف المحادثة: {from_id}',
                telegram_text=f'⚠️ رد {action} من {sender_label} (@lid) — تحقق يدوياً من الطلب',
                whatsapp_text=f'⚠️ *رد {action} من {sender_label}*\nمعرف @lid — تعذّر التحقق التلقائي، يرجى المتابعة يدوياً.',
            )

        WhatsAppInboundLog.objects.create(
            from_id=from_id, display_phone=display_phone, notify_name=sender_label,
            body=action, matched_action=matched_action, matched_order=None,
            note='@lid — phone unverified' if is_lid else 'no order found for phone',
        )
        return Response({'ok': True})


class TestOrderConfirmationView(APIView):
    """Send a fake order confirmation message (with تأكيد/إلغاء prompt) to a phone number."""
    permission_classes = [IsAdminUser]

    def post(self, request):
        phone = request.data.get('phone', '').strip()
        if not phone:
            return Response({'success': False, 'message': 'رقم الهاتف مطلوب'}, status=status.HTTP_400_BAD_REQUEST)

        config = NotificationConfig.get()
        if not config.whatsapp_enabled:
            return Response({'success': False, 'message': 'واتساب غير مفعّل'}, status=status.HTTP_400_BAD_REQUEST)
        if not config.openwa_base_url or not config.openwa_api_key:
            return Response({'success': False, 'message': 'OpenWA URL أو API Key غير مضبوطة'}, status=status.HTTP_400_BAD_REQUEST)

        chat_id = normalize_phone_to_wa(phone)
        if not chat_id:
            return Response({'success': False, 'message': 'رقم الهاتف غير صالح'}, status=status.HTTP_400_BAD_REQUEST)

        # Build fake order context
        from .models import MessageTemplate
        tmpl = MessageTemplate.get('customer_new_order_wa')
        ctx = {
            'order_id': '999',
            'customer_name': 'عميل تجريبي',
            'date': '2024-01-01 12:00',
            'items_text': '  • منتج تجريبي × 2 — 200 ج.م',
            'subtotal': '200',
            'shipping_fee': '30',
            'discount': '0',
            'total': '230',
            'payment_method': 'الدفع عند الاستلام',
            'city': 'القاهرة',
            'governorate': 'القاهرة',
            'address': '15 شارع النيل',
            'status_display': 'في الانتظار',
        }
        if tmpl:
            _, msg = tmpl.render(ctx)
        else:
            msg = 'رسالة اختبار تأكيد الطلب'

        from .service import _openwa_send
        success = _openwa_send(chat_id, msg, config)
        if success:
            return Response({'success': True, 'message': f'تم إرسال رسالة الاختبار إلى {phone}'})
        return Response({'success': False, 'message': 'فشل الإرسال — تحقق من API Key والـ Session'}, status=status.HTTP_400_BAD_REQUEST)


class MessageTemplateListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        templates = MessageTemplate.objects.all()
        return Response(MessageTemplateSerializer(templates, many=True).data)


class MessageTemplateDetailView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, key):
        try:
            tmpl = MessageTemplate.objects.get(key=key)
        except MessageTemplate.DoesNotExist:
            return Response({'detail': 'not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(MessageTemplateSerializer(tmpl).data)

    def patch(self, request, key):
        try:
            tmpl = MessageTemplate.objects.get(key=key)
        except MessageTemplate.DoesNotExist:
            return Response({'detail': 'not found'}, status=status.HTTP_404_NOT_FOUND)
        serializer = MessageTemplateSerializer(tmpl, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class MessageTemplateResetView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, key):
        try:
            tmpl = MessageTemplate.objects.get(key=key)
        except MessageTemplate.DoesNotExist:
            return Response({'detail': 'not found'}, status=status.HTTP_404_NOT_FOUND)
        tmpl.reset_to_default()
        return Response(MessageTemplateSerializer(tmpl).data)
