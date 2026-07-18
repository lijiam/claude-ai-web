import * as React from 'react'
import { cn } from '@/lib/utils'

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          'flex h-11 w-full min-w-0 rounded-xl border border-input bg-black/20 px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 transition-[border-color,box-shadow] duration-200 outline-none',
          'focus-visible:border-ring/70 focus-visible:ring-2 focus-visible:ring-ring/25',
          'disabled:pointer-events-none disabled:opacity-50',
          'aria-invalid:border-destructive/70 aria-invalid:ring-destructive/20',
          className,
        )}
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'

export { Input }
