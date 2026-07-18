import { cn } from '@/lib/utils'

/**
 * Ambient brand glow for focused pages (auth / checkout result).
 * Pure CSS radial gradients — cheap, static, respects reduced motion by design.
 */
export function GlowBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,148,180,0.16),transparent)] blur-2xl" />
      <div className="absolute top-1/3 -left-40 h-[360px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(58,41,255,0.14),transparent)] blur-2xl" />
      <div className="absolute -right-40 bottom-0 h-[320px] w-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(255,50,50,0.08),transparent)] blur-2xl" />
    </div>
  )
}
