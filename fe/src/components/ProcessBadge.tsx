import type { AppTask } from '../services/taskStatus'

const labels: Record<AppTask['status'], string> = {
  running: 'Berjalan',
  completed: 'Berhasil',
  failed: 'Gagal',
}

export default function ProcessBadge({ status }: { status: AppTask['status'] }) {
  return <span className={`process-badge ${status}`}>{labels[status]}</span>
}
