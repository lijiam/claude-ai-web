import React from 'react'

type Variant = 'primary' | 'ghost'

interface PillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  block?: boolean
}

const PillButton: React.FC<PillButtonProps> = ({
  variant = 'primary',
  block = false,
  className = '',
  children,
  ...rest
}) => {
  const cls = [
    'pill-btn',
    variant === 'primary' ? 'pill-btn-primary' : 'pill-btn-ghost',
    block ? 'pill-btn-block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  )
}

export default PillButton
