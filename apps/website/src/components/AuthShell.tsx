import type { ReactNode } from 'react'
import { GlowBackdrop } from '@/components/GlowBackdrop'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface AuthShellProps {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative flex min-h-[60vh] items-center justify-center px-4 py-16">
      <GlowBackdrop />
      <div className="relative w-full max-w-[420px]">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="font-display text-2xl font-bold">{title}</CardTitle>
            <CardDescription>{subtitle}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
        {footer && <div className="mt-6 text-center">{footer}</div>}
      </div>
    </div>
  )
}
