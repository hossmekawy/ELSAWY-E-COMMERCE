import { clsx } from 'clsx'
import { ReactNode } from 'react'

interface StatCardProps {
  title: string
  value: string | number
  icon: ReactNode
  trend?: { value: number; label: string }
  color?: 'primary' | 'blue' | 'green' | 'yellow' | 'accent' | 'success' | 'warning'
}

const colorMap: Record<string, { bg: string; text: string; icon: string }> = {
  primary: { bg: 'bg-red-50', text: 'text-primary', icon: 'text-primary' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-600', icon: 'text-blue-600' },
  green: { bg: 'bg-green-50', text: 'text-green-600', icon: 'text-green-600' },
  yellow: { bg: 'bg-yellow-50', text: 'text-yellow-600', icon: 'text-yellow-600' },
  accent: { bg: 'bg-blue-50', text: 'text-accent', icon: 'text-accent' },
  success: { bg: 'bg-green-50', text: 'text-success', icon: 'text-success' },
  warning: { bg: 'bg-yellow-50', text: 'text-yellow-700', icon: 'text-yellow-600' },
}

export default function StatCard({ title, value, icon, trend, color = 'primary' }: StatCardProps) {
  const colors = colorMap[color] || colorMap.primary

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <p className={clsx('text-2xl font-bold', colors.text)}>{value}</p>
          {trend && (
            <p className={clsx('text-xs mt-1', trend.value >= 0 ? 'text-green-600' : 'text-red-600')}>
              {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
            </p>
          )}
        </div>
        <div className={clsx('p-3 rounded-xl', colors.icon, colors.bg)}>
          {icon}
        </div>
      </div>
    </div>
  )
}
