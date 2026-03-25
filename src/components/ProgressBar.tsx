interface ProgressBarProps {
  value: number
  size?: 'sm' | 'md'
  showLabel?: boolean
}

export default function ProgressBar({ value, size = 'md', showLabel = true }: ProgressBarProps) {
  const color = value >= 70 ? 'bg-green-500' : value >= 40 ? 'bg-amber-500' : 'bg-red-400'
  const height = size === 'sm' ? 'h-1.5' : 'h-2.5'
  return (
    <div className="flex items-center gap-3">
      <div className={`flex-1 bg-gray-100 rounded-full ${height} overflow-hidden`}>
        <div className={`${color} ${height} rounded-full transition-all duration-500`} style={{ width: `${value}%` }} />
      </div>
      {showLabel && <span className="text-sm font-medium text-gray-600 w-10 text-right">{value}%</span>}
    </div>
  )
}
