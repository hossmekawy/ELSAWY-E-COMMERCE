from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

PAYMENT_MAP = {
    'cash_on_delivery': 'الدفع عند الاستلام',
    'instapay': 'InstaPay',
    'vodafone_cash': 'Vodafone Cash',
    'bank_transfer': 'تحويل بنكي',
    'other': 'أخرى',
}


def _render(key, context):
    from .models import MessageTemplate
    tmpl = MessageTemplate.get(key)
    if tmpl:
        return tmpl.render(context)
    return '', ''


@receiver(post_save, sender='orders.Order')
def on_order_saved(sender, instance, created, **kwargs):
    from django.db import transaction
    from .models import NotificationConfig
    from .service import notify_admins, notify_customer, build_new_order_customer_msg, build_status_update_customer_msg

    config = NotificationConfig.get()

    if created:
        # Delay until after transaction commits so OrderItems are already saved
        order_id = instance.pk
        notify_new_order = config.notify_new_order
        notify_customer_flag = config.notify_customer_on_order
        phone = instance.phone

        def _send_new_order_notifications():
            from apps.orders.models import Order as OModel
            try:
                order = OModel.objects.prefetch_related('items__product').get(pk=order_id)
            except OModel.DoesNotExist:
                return

            if notify_new_order:
                try:
                    items_text = '\n'.join(
                        f'  • {item.product.name_ar if item.product else "منتج"} × {item.quantity} = {item.total_price} ج.م'
                        for item in order.items.all()
                    )
                except Exception:
                    items_text = '  —'

                ctx = {
                    'order_id': order.pk,
                    'customer_name': order.full_name,
                    'phone': order.phone,
                    'email': order.email or '—',
                    'governorate': order.governorate,
                    'city': order.city,
                    'address': order.address,
                    'payment_method': PAYMENT_MAP.get(order.payment_method, order.payment_method),
                    'items_text': items_text,
                    'subtotal': order.subtotal,
                    'shipping_fee': order.shipping_fee,
                    'discount': order.discount_amount,
                    'total': order.total,
                    'order_link': f'https://mohamedelsawy.com/admin/orders/{order.pk}',
                }
                email_subject, email_body = _render('admin_new_order_email', ctx)
                _, tg = _render('admin_new_order_telegram', ctx)
                _, wa = _render('admin_new_order_wa', ctx)
                notify_admins(email_subject, email_body, telegram_text=tg, whatsapp_text=wa)

            if notify_customer_flag and phone:
                notify_customer(phone, build_new_order_customer_msg(order))

        transaction.on_commit(_send_new_order_notifications)

    else:
        update_fields = kwargs.get('update_fields')

        if config.notify_order_status:
            if update_fields is not None and 'status' not in update_fields:
                return

            ctx = {
                'order_id': instance.pk,
                'customer_name': instance.full_name,
                'phone': instance.phone,
                'status_display': instance.get_status_display(),
            }
            email_subject, email_body = _render('admin_status_email', ctx)
            _, tg = _render('admin_status_telegram', ctx)
            _, wa = _render('admin_status_wa', ctx)
            notify_admins(email_subject, email_body, telegram_text=tg, whatsapp_text=wa)

        if config.notify_customer_on_status and instance.phone:
            if update_fields is None or 'status' in update_fields:
                notify_customer(instance.phone, build_status_update_customer_msg(instance))


@receiver(post_save, sender='quotes.QuoteRequest')
def on_quote_request(sender, instance, created, **kwargs):
    if not created:
        return
    from .models import NotificationConfig
    from .service import notify_admins

    config = NotificationConfig.get()
    if not config.notify_new_quote:
        return

    ctx = {
        'full_name': instance.full_name,
        'company_name': instance.company_name or '—',
        'phone': instance.phone,
        'email': instance.email,
        'product': instance.product or instance.product_description or '—',
        'quantity': instance.quantity,
        'notes': instance.notes or '—',
    }
    email_subject, email_body = _render('admin_new_quote_email', ctx)
    _, tg = _render('admin_new_quote_telegram', ctx)
    _, wa = _render('admin_new_quote_wa', ctx)
    notify_admins(email_subject, email_body, telegram_text=tg, whatsapp_text=wa)


@receiver(post_save, sender='services.ServiceRequest')
def on_service_request(sender, instance, created, **kwargs):
    if not created:
        return
    from .models import NotificationConfig
    from .service import notify_admins, notify_customer

    config = NotificationConfig.get()
    if not config.notify_new_service:
        return

    ctx = {
        'full_name': instance.full_name,
        'phone': instance.phone,
        'machine_model': instance.machine_model or '—',
        'issue_description': instance.issue_description,
        'id': instance.pk,
    }
    email_subject, email_body = _render('admin_new_service_email', ctx)
    _, tg = _render('admin_new_service_telegram', ctx)
    _, wa = _render('admin_new_service_wa', ctx)

    # Fallback messages if templates not configured
    if not wa:
        wa = (
            f"🔧 *طلب صيانة جديد #{instance.pk}*\n"
            f"──────────────────\n"
            f"👤 الاسم: {instance.full_name}\n"
            f"📞 الهاتف: {instance.phone}\n"
            f"⚙️ الماكينة: {instance.machine_model or '—'}\n"
            f"📝 المشكلة: {instance.issue_description}\n"
        )
    if not tg:
        tg = wa
    if not email_subject:
        email_subject = f'طلب صيانة جديد #{instance.pk} — {instance.full_name}'
    if not email_body:
        email_body = wa

    notify_admins(email_subject, email_body, telegram_text=tg, whatsapp_text=wa)

    # Notify client their request was received and ask for more details
    if instance.phone:
        client_msg = (
            f"مرحباً {instance.full_name} 👋\n"
            f"طلب الصيانة رقم *#{instance.pk}* وصل للقسم ✅\n"
            f"──────────────────\n"
            f"ممكن من فضلك تكمّل لنا:\n"
            f"📍 عنوانك التفصيلي\n"
            f"📞 رقم هاتف إضافي\n"
            f"📸 صورة للماكينة لو ممكن\n\n"
            f"سيتواصل معك فني متخصص قريباً 🛠️"
        )
        notify_customer(instance.phone, client_msg)


@receiver(post_save, sender='cms.ContactMessage')
def on_contact_message(sender, instance, created, **kwargs):
    if not created:
        return
    from .models import NotificationConfig
    from .service import notify_admins

    config = NotificationConfig.get()
    if not config.notify_new_contact:
        return

    ctx = {
        'name': instance.name,
        'email': instance.email,
        'phone': instance.phone or '—',
        'message': instance.message,
    }
    email_subject, email_body = _render('admin_new_contact_email', ctx)
    _, tg = _render('admin_new_contact_telegram', ctx)
    _, wa = _render('admin_new_contact_wa', ctx)
    notify_admins(email_subject, email_body, telegram_text=tg, whatsapp_text=wa)


# ─── Service Request: track previous status ───────────────────────────────────
@receiver(pre_save, sender='services.ServiceRequest')
def track_service_prev_status(sender, instance, **kwargs):
    if not instance.pk:
        instance._prev_status = None
        return
    try:
        from apps.services.models import ServiceRequest
        instance._prev_status = ServiceRequest.objects.get(pk=instance.pk).status
    except Exception:
        instance._prev_status = None


# ─── Service Request: notify client when resolved ─────────────────────────────
@receiver(post_save, sender='services.ServiceRequest')
def on_service_resolved(sender, instance, created, **kwargs):
    if created:
        return
    prev = getattr(instance, '_prev_status', None)
    if prev == 'resolved' or instance.status != 'resolved':
        return
    if not instance.phone:
        return

    from .service import notify_customer

    machine = instance.machine_model or 'الماكينة'
    cost = instance.service_cost
    cost_text = f'*{int(cost) if cost == int(cost) else cost} جنيه*' if cost else '_سيتم إخطارك بالتكلفة_'

    msg = (
        f"مرحباً {instance.full_name} 👋\n\n"
        f"نبشّرك بأن صيانة *{machine}* اكتملت بنجاح ✅\n"
        f"──────────────────\n"
        f"🔢 رقم الطلب: #{instance.pk}\n"
        f"💰 تكلفة الصيانة: {cost_text}\n"
        f"──────────────────\n"
        f"الماكينة جاهزة وتقدر تستلمها في أي وقت خلال ساعات العمل 🙏\n\n"
        f"شكراً لثقتك في *محمد الصاوي* ❤️"
    )
    notify_customer(instance.phone, msg)
