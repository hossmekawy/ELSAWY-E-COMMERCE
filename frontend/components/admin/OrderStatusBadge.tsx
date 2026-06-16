const statusConfig: Record<string, { label: string; bg: string; text: string; border: string }> = {
  pending:     { label: 'في الانتظار', bg: 'bg-amber-50',   text: 'text-amber-700',  border: 'border-amber-200' },
  confirmed:   { label: 'مؤكد',        bg: 'bg-blue-50',    text: 'text-blue-700',   border: 'border-blue-200' },
  processing:  { label: 'قيد المعالجة', bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-200' },
  shipped:     { label: 'تم الشحن',    bg: 'bg-indigo-50',  text: 'text-indigo-700', border: 'border-indigo-200' },
  delivered:   { label: 'تم التسليم', bg: 'bg-green-50',   text: 'text-green-700',  border: 'border-green-200' },
  cancelled:   { label: 'ملغي',        bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200' },
  new:         { label: 'جديد',        bg: 'bg-amber-50',   text: 'text-amber-700',  border: 'border-amber-200' },
  reviewed:    { label: 'تمت المراجعة', bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-200' },
  responded:   { label: 'تم الرد',     bg: 'bg-green-50',   text: 'text-green-700',  border: 'border-green-200' },
  converted:   { label: 'تحول لطلب',  bg: 'bg-purple-50',  text: 'text-purple-700', border: 'border-purple-200' },
  rejected:    { label: 'مرفوض',       bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200' },
  assigned:    { label: 'تم التعيين', bg: 'bg-blue-50',    text: 'text-blue-700',   border: 'border-blue-200' },
  in_progress: { label: 'قيد التنفيذ', bg: 'bg-indigo-50',  text: 'text-indigo-700', border: 'border-indigo-200' },
  resolved:    { label: 'تم الحل',     bg: 'bg-green-50',   text: 'text-green-700',  border: 'border-green-200' },
  closed:      { label: 'مغلق',        bg: 'bg-gray-50',    text: 'text-gray-600',   border: 'border-gray-200' },
}

export default function OrderStatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || { label: status, bg: 'bg-gray-50', text: 'text-gray-600', border: 'border-gray-200' }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.bg} ${config.text} ${config.border}`}>
      {config.label}
    </span>
  )
}
