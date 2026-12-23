import type { LucideIcon } from 'lucide-react'

export type SummaryCardProps = {
  tag: string
  label: string
  value: string
  note: string
  icon: LucideIcon
  variant: 'orange' | 'purple' | 'gray'
}

export default function SummaryCard({
  tag,
  label,
  value,
  note,
  icon: Icon,
  variant,
}: SummaryCardProps) {
  return (
    <article className="card-effect" data-card-effect>
      <div className="stat-card card-effect-face">
        <span className="card-effect-visual" aria-hidden="true" />
        <div className="stat-card-top">
          <div className={`stat-icon icon-${variant}`}>
            <Icon size={20} aria-hidden="true" />
          </div>

          <span className="stat-tag">{tag}</span>
        </div>

        <p className="stat-label">{label}</p>

        <h3>{value}</h3>

        <p className="stat-note">{note}</p>
      </div>
    </article>
  )
}
