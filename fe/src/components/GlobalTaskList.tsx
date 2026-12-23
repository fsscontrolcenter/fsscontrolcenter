import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import ProcessingIndicator from './ProcessingIndicator'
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
  const listRef = useRef<HTMLDivElement>(null)
  const hasTasks = tasks.length > 0

  useEffect(() => {
    if (!hasRunningTasks) return
    const interval = window.setInterval(() => setClockNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [hasRunningTasks])

  useEffect(() => {
    const list = listRef.current
    if (hasTasks && typeof list?.showPopover === 'function' && !list.matches(':popover-open')) {
      list.showPopover()
    }
  }, [hasTasks])

  if (!hasTasks) return null

  const visibleTasks = [
    ...tasks.filter((task) => task.status === 'running'),
    ...tasks.filter((task) => task.status !== 'running'),
  ]

  return (
    <div
      ref={listRef}
      className="global-task-list"
      popover="manual"
      role="region"
      aria-label="Notifikasi proses"
      tabIndex={0}
    >
      {visibleTasks.map((task) => (
        <section
          key={task.id}
          className={`global-task-banner ${task.status}`}
        >
          <div className="global-task-indicator" aria-hidden="true">
            {task.status === 'running' ? (
              <ProcessingIndicator size={18} />
            ) : task.status === 'completed' ? (
              <CheckCircle2 size={17} />
            ) : (
              <CircleAlert size={17} />
            )}
          </div>
          <div className="global-task-copy">
            <strong role="status">{task.feature}: {task.status === 'running' ? task.stage : task.message}</strong>
            <span>
              {task.status === 'running'
                ? `Sedang berjalan · ${formatTaskDuration(((clockNow || task.startedAt) - task.startedAt) / 1000)}`
                : `${task.status === 'completed' ? 'Selesai' : 'Gagal'} · ${formatTaskDuration(((task.endedAt ?? clockNow) - task.startedAt) / 1000)}`}
            </span>
          </div>
          {task.status !== 'running' && (
            <button
              type="button"
              aria-label={`Tutup status ${task.feature}`}
              onClick={(event) => {
                if (event.currentTarget.matches(':focus-visible')) {
                  const focusTarget = tasks.length > 1
                    ? listRef.current
                    : document.querySelector<HTMLElement>('#primary-sidebar [aria-current="page"]')
                  focusTarget?.focus({ preventScroll: true })
                }
                dismissAppTask(task.id)
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </section>
      ))}
    </div>
  )
}
