import { useSyncExternalStore } from 'react'
import { Clock3, FolderOpen } from 'lucide-react'
import {
  formatTaskTime,
  getTaskHistorySnapshot,
  subscribeTaskStatus,
  type AppTask,
} from '../services/taskStatus'

function formatDuration(task: AppTask): string {
  const seconds = Math.max(
    0,
    Math.floor(((task.endedAt ?? task.startedAt) - task.startedAt) / 1000),
  )
  if (seconds < 60) return `${seconds} detik`
  const minutes = Math.floor(seconds / 60)
  return `${minutes} menit ${seconds % 60} detik`
}

function statusLabel(status: AppTask['status']): string {
  return status === 'completed' ? 'Berhasil' : 'Gagal'
}

function statusClass(status: AppTask['status']): string {
  return status === 'completed' ? 'history-status-berhasil' : 'history-status-gagal'
}

export default function HistoryPage() {
  const history = useSyncExternalStore(
    subscribeTaskStatus,
    getTaskHistorySnapshot,
    getTaskHistorySnapshot,
  )

  return (
    <main className="page-content">
      <section className="page-intro">
        <div>
          <p className="eyebrow">WELDING DEPARTMENT</p>
          <h1>Riwayat Proses</h1>
          <p className="page-description">Catatan aktivitas proses yang telah dijalankan.</p>
        </div>
      </section>

      <section className="history-panel card-effect-overlay" data-card-effect>
        <div className="history-panel-heading">
          <h2>Riwayat proses lokal</h2>
          <p>
            Proses yang sudah selesai disimpan di browser ini.
            Maksimal 100 catatan terakhir yang disimpan.
          </p>
        </div>
        {history.length === 0 ? (
          <div className="history-empty">
            <FolderOpen size={28} />
            <strong>Belum ada riwayat proses</strong>
            <span>Aktivitas muncul setelah proses Build FSS, Update Schedule, atau Tanpa Rumus selesai.</span>
          </div>
        ) : (
          <div className="history-table-wrap">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Waktu mulai</th>
                  <th>Proses</th>
                  <th>Status</th>
                  <th>Durasi</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {history.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <div className="history-date">
                        <strong>{formatTaskTime(task.startedAt)}</strong>
                        <span>#{task.id}</span>
                      </div>
                    </td>
                    <td>
                      <div className="history-process-type">
                        <Clock3 size={15} />
                        <span>{task.feature}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`history-status ${statusClass(task.status)}`}>
                        {statusLabel(task.status)}
                      </span>
                    </td>
                    <td>{formatDuration(task)}</td>
                    <td>{task.message || task.stage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
