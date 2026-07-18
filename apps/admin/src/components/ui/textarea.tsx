import * as React from 'react'
import { cn } from '@/lib/utils'

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-20 w-full rounded-xl border border-input bg-black/20 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-[border-color,box-shadow] outline-none',
        'focus-visible:border-ring/70 focus-visible:ring-2 focus-visible:ring-ring/25',
        'disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
)
Textarea.displayName = 'Textarea'

export { Textarea }
