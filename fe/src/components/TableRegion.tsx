import type { ReactNode } from 'react'

export default function TableRegion({
  children,
  className,
  label,
}: {
  children: ReactNode
  className: string
  label: string
}) {
  return (
    <div className={`table-region ${className}`} role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  )
}
