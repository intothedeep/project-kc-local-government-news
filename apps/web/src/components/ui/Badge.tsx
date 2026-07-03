// Purpose: compact label chip for tags, state indicators, and review status.
import { cn } from '@/lib/utils'

type Variant = 'default' | 'outline' | 'success' | 'warning' | 'danger' | 'state'

interface BadgeProps {
  children: React.ReactNode
  variant?: Variant
  className?: string
}

const variantClasses: Record<Variant, string> = {
  default:
    'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
  outline:
    'border border-neutral-300 text-neutral-600 dark:border-neutral-600 dark:text-neutral-400',
  success:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400',
  warning:
    'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
  danger:
    'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400',
  state:
    'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400',
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
