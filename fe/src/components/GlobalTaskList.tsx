import { useEffect, useState, useSyncExternalStore } from 'react'
import { CheckCircle2, RefreshCw, Server } from 'lucide-react'
import {
  dismissAppTask,
  getTaskStatusSnapshot,
  subscribeTaskStatus,
} from '../services/taskStatus'

function formatTaskDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  if (seconds < 60) return `${seconds} detik`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes} menit ${remainingSeconds} detik`
}

export default function GlobalTaskList() {
  const tasks = useSyncExternalStore(
    subscribeTaskStatus,
    getTaskStatusSnapshot,
    getTaskStatusSnapshot,
  )
  const hasRunningTasks = tasks.some(
    (item) => item.status === 'running',
  )
  const [clockNow, setClockNow] = useState(0)

  useEffect(() => {
    if (!hasRunningTasks) return
    const interval = window.setInterval(() => setClockNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [hasRunningTasks])

  if (tasks.length === 0) return null

  return (
    <div className="global-task-list">
      {tasks.map((task) => (
        <section
          key={task.id}
          className={`global-task-banner ${task.status}`}
          role="status"
          aria-live="polite"
        >
          <div className="global-task-indicator">
            {task.status === 'running' ? (
              <RefreshCw className="spin" size={18} />
            ) : task.status === 'completed' ? (
              <CheckCircle2 size={18} />
            ) : (
              <Server size={18} />
            )}
          </div>
          <div className="global-task-copy">
            <strong>{task.feature}: {task.status === 'running' ? task.stage : task.message}</strong>
            <span>
              {task.status === 'running'
                ? `Sedang berjalan · ${formatTaskDuration(((clockNow || task.startedAt) - task.startedAt) / 1000)}`
                : `Durasi ${formatTaskDuration(((task.endedAt ?? clockNow) - task.startedAt) / 1000)}`}
            </span>
          </div>
          {task.status !== 'running' && (
            <button type="button" aria-label="Tutup status proses" onClick={() => dismissAppTask(task.id)}>×</button>
          )}
        </section>
      ))}
    </div>
  )
}
