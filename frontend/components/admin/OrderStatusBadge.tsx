import Badge from '@/components/shared/Badge'

const statusConfig: Record<string, { label: string; variant: 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'gray' }> = {
  pending:    { label: 'في الانتظار', variant: 'warning' },
  confirmed:  { label: 'مؤكد', variant: 'accent' },
  processing: { label: 'قيد المعالجة', variant: 'primary' },
  shipped:    { label: 'تم الشحن', variant: 'accent' },
  delivered:  { label: 'تم التسليم', variant: 'success' },
  cancelled:  { label: 'ملغي', variant: 'danger' },
  new:        { label: 'جديد', variant: 'warning' },
  reviewed:   { label: 'تمت المراجعة', variant: 'accent' },
  responded:  { label: 'تم الرد', variant: 'success' },
  converted:  { label: 'تحول لطلب', variant: 'primary' },
  rejected:   { label: 'مرفوض', variant: 'danger' },
  assigned:   { label: 'تم التعيين', variant: 'accent' },
  in_progress:{ label: 'قيد التنفيذ', variant: 'primary' },
  resolved:   { label: 'تم الحل', variant: 'success' },
  closed:     { label: 'مغلق', variant: 'gray' },
}

export default function OrderStatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { label: status, variant: 'gray' as const }
  return <Badge variant={config.variant}>{config.label}</Badge>
}
