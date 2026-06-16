import { clsx } from 'clsx'
import { ReactNode } from 'react'

interface StatCardProps {
  title: string
  value: string | number
  icon: ReactNode
  trend?: { value: number; label: string }
  color?: 'primary' | 'blue' | 'green' | 'yellow' | 'accent' | 'success' | 'warning' | 'red'
}

const colorMap: Record<string, { border: string; iconBg: string; iconText: string; valueText: string }> = {
  primary: { border: 'border-s-primary',           iconBg: 'bg-primary/10',           iconText: 'text-primary',           valueText: 'text-primary' },
  blue:    { border: 'border-s-primary-container',  iconBg: 'bg-primary-container/10', iconText: 'text-primary-container', valueText: 'text-primary' },
  green:   { border: 'border-s-green-500',          iconBg: 'bg-green-50',             iconText: 'text-green-600',         valueText: 'text-green-700' },
  yellow:  { border: 'border-s-amber-400',          iconBg: 'bg-amber-50',             iconText: 'text-amber-600',         valueText: 'text-amber-700' },
  accent:  { border: 'border-s-primary-container',  iconBg: 'bg-primary-container/10', iconText: 'text-primary-container', valueText: 'text-primary' },
  success: { border: 'border-s-green-500',          iconBg: 'bg-green-50',             iconText: 'text-green-600',         valueText: 'text-green-700' },
  warning: { border: 'border-s-amber-400',          iconBg: 'bg-amber-50',             iconText: 'text-amber-600',         valueText: 'text-amber-700' },
  red:     { border: 'border-s-secondary',          iconBg: 'bg-secondary/10',         iconText: 'text-secondary',         valueText: 'text-secondary' },
}

export default function StatCard({ title, value, icon, trend, color = 'primary' }: StatCardProps) {
  const c = colorMap[color] || colorMap.primary

  return (
    <div className={clsx(
      'bg-white rounded-lg p-5 shadow-card border border-outline-variant border-s-4 flex items-center gap-4 hover:shadow-card-hover transition-shadow',
      c.border
    )}>
      <div className={clsx('w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0', c.iconBg, c.iconText)}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-on-surface-variant font-medium truncate mb-0.5">{title}</p>
        <p className={clsx('text-2xl font-bold leading-tight', c.valueText)}>{value}</p>
        {trend && (
          <p className={clsx('text-xs mt-1 font-medium', trend.value >= 0 ? 'text-green-600' : 'text-error')}>
            {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
          </p>
        )}
      </div>
    </div>
  )
}
