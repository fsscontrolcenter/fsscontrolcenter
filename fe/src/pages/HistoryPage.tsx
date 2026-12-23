import { useSyncExternalStore } from 'react'
import { Clock3, FolderOpen } from 'lucide-react'
import ElapsedDuration from '../components/ElapsedDuration'
import ProcessBadge from '../components/ProcessBadge'
import TableRegion from '../components/TableRegion'
import {
  formatTaskTime,
  getTaskHistorySnapshot,
  getTaskStatusSnapshot,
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

export default function HistoryPage() {
  const history = useSyncExternalStore(
    subscribeTaskStatus,
    getTaskHistorySnapshot,
    getTaskHistorySnapshot,
  )
  const tasks = useSyncExternalStore(subscribeTaskStatus, getTaskStatusSnapshot, getTaskStatusSnapshot)
  const runningTasks = tasks.filter((task) => task.status === 'running')
  const rows = [...runningTasks, ...history]

  return (
    <main className="page-content">
      <header className="page-intro">
        <div>
          <p className="eyebrow">WELDING DEPARTMENT</p>
          <h1>Riwayat Proses</h1>
          <p className="page-description">Pantau pekerjaan aktif dan hasil proses sebelumnya.</p>
        </div>
      </header>

      <section className="history-panel card-effect-overlay" data-card-effect>
        <div className="history-panel-heading">
          <h2>Riwayat proses lokal</h2>
          <p>
            Proses aktif muncul di atas. Browser ini menyimpan maksimal 100 hasil terakhir.
          </p>
        </div>
        {rows.length === 0 ? (
          <div className="history-empty">
            <FolderOpen size={28} />
            <strong>Belum ada riwayat proses</strong>
            <span>Aktivitas muncul setelah proses Build FSS, Update Schedule, atau Tanpa Rumus selesai.</span>
          </div>
        ) : (
          <TableRegion className="history-table-wrap" label="Riwayat proses lokal">
            <table className="history-table">
              <thead>
                <tr>
                  <th scope="col">Waktu mulai</th>
                  <th scope="col">Proses</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="numeric-cell">Durasi</th>
                  <th scope="col">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((task) => (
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
                    <td><ProcessBadge status={task.status} /></td>
                    <td className="numeric-cell">
                      {task.status === 'running' ? <ElapsedDuration startedAt={task.startedAt} active /> : formatDuration(task)}
                    </td>
                    <td>{task.message || task.stage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableRegion>
        )}
      </section>
    </main>
  )
}
