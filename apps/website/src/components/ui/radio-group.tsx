import * as React from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { Circle } from 'lucide-react'
import { cn } from '@/lib/utils'

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Root ref={ref} className={cn('grid gap-3', className)} {...props} />
))
RadioGroup.displayName = 'RadioGroup'

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Item
    ref={ref}
    className={cn(
      'aspect-square size-4 shrink-0 cursor-pointer rounded-full border border-input text-primary outline-none transition-colors',
      'focus-visible:ring-2 focus-visible:ring-ring/50 data-[state=checked]:border-primary',
      'disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  >
    <RadioGroupPrimitive.Indicator className="relative flex items-center justify-center">
      <Circle className="size-2 fill-primary stroke-none" />
    </RadioGroupPrimitive.Indicator>
  </RadioGroupPrimitive.Item>
))
RadioGroupItem.displayName = 'RadioGroupItem'

/**
 * Card-style selectable option (mainstream checkout pattern): the whole card is
 * the radio item, with a check ring on the left.
 */
const RadioCardItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <RadioGroupPrimitive.Item
    ref={ref}
    className={cn(
      'group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-black/15 p-4 text-left outline-none transition-[border-color,background,box-shadow] duration-200',
      'hover:border-white/20 focus-visible:ring-2 focus-visible:ring-ring/50',
      'data-[state=checked]:border-primary/60 data-[state=checked]:bg-primary/[0.06] data-[state=checked]:shadow-[0_0_0_1px_rgba(255,148,180,0.35)]',
      'disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  >
    <span
      aria-hidden
      className="flex size-4 shrink-0 items-center justify-center rounded-full border border-input transition-colors group-data-[state=checked]:border-primary"
    >
      <RadioGroupPrimitive.Indicator asChild>
        <span className="size-2 rounded-full bg-primary" />
      </RadioGroupPrimitive.Indicator>
    </span>
    {children}
  </RadioGroupPrimitive.Item>
))
RadioCardItem.displayName = 'RadioCardItem'

export { RadioGroup, RadioGroupItem, RadioCardItem }
