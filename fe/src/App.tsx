import { useEffect, useState, useSyncExternalStore } from 'react'

import {
  ArrowRight,
  Clock3,
  FileSpreadsheet,
  Files,
  FolderOpen,
  RefreshCw,
  Server,
} from 'lucide-react'

import Sidebar, { type PageKey } from './components/Sidebar'
import Topbar from './components/Topbar'
import GlobalTaskList from './components/GlobalTaskList'
import CardEffects from './components/CardEffects'
import BuildFSSPage from './pages/BuildFSSPage'
import SummaryCard, {
  type SummaryCardProps,
} from './components/SummaryCard'
import UpdateSCHDataPage from './pages/UpdateSCHDataPage'
import HistoryPage from './pages/HistoryPage'
import SettingsPage from './pages/SettingsPage'
import AboutPage from './pages/AboutPage'
import TanpaRumusPage from './pages/TanpaRumusPage'
import { getBackendHealth } from './services/api'
import {
  formatTaskTime,
  getLastSuccessfulFssBuild,
  getTaskHistorySnapshot,
  subscribeTaskStatus,
} from './services/taskStatus'


import './App.css'

// Informasi judul dan deskripsi setiap halaman.
const pageDetails: Record<
  PageKey,
  { title: string; description: string }
> = {
  dashboard: {
    title: 'Dashboard',
    description: 'Ringkasan aktivitas FSS Control Center.',
  },
  build: {
    title: 'Build Data FSS',
    description: 'Gabungkan file FSS menjadi satu master Excel.',
  },
  update: {
    title: 'Update Schedule DATA',
    description: 'Perbarui data FSS pada workbook schedule.',
  },
  'tanpa-rumus': {
    title: 'Tanpa Rumus',
    description: 'Finalisasi workbook delivery dan kelompok receiving.',
  },
  history: {
    title: 'Riwayat Proses',
    description: 'Lihat catatan proses yang sudah dijalankan.',
  },
  settings: {
    title: 'Pengaturan',
    description: 'Atur preferensi aplikasi lokal.',
  },
  about: {
    title: 'Tentang',
    description: 'Informasi tentang aplikasi dan pengembang.',
  },
}

// Halaman Dashboard.
function DashboardPage({
  onNavigate,
  isBackendOnline,
}: {
  onNavigate: (page: PageKey) => void
  isBackendOnline: boolean
}) {
  const history = useSyncExternalStore(
    subscribeTaskStatus,
    getTaskHistorySnapshot,
    getTaskHistorySnapshot,
  )
  const lastBuild = getLastSuccessfulFssBuild(history)
  const lastTask = history[0]

  const stats: SummaryCardProps[] = [
    {
      tag: 'MASTER',
      label: 'Master FSS terakhir',
      value: lastBuild ? 'Master tersedia' : 'Master belum tersedia',
      note: lastBuild
        ? `${formatTaskTime(lastBuild.startedAt)} · ${lastBuild.message ?? ''}`
        : 'Jalankan Build Data FSS untuk membuat master.',
      icon: FileSpreadsheet,
      variant: 'orange',
    },
    {
      tag: 'AKTIVITAS',
      label: 'Proses terakhir',
      value: lastTask ? lastTask.feature : 'Belum ada riwayat',
      note: lastTask
        ? `${lastTask.status === 'completed' ? 'Berhasil' : 'Gagal'} · ${formatTaskTime(lastTask.startedAt)}`
        : 'Belum ada proses yang tercatat.',
      icon: Clock3,
      variant: lastTask?.status === 'failed' ? 'gray' : 'purple',
    },
  ]

  return (
    <main className="page-content">
      <section className="page-intro">
        <div>
          <p className="eyebrow">WELDING DEPARTMENT</p>

          <h1>Dashboard</h1>

          <p className="page-description">
            Pantau kesiapan aplikasi dan mulai pekerjaan FSS dari sini.
          </p>
        </div>
      </section>

      <section className="card-effect" data-card-effect>
        <div className="welcome-banner card-effect-face">
          <span className="card-effect-visual" aria-hidden="true" />
          <div className="welcome-content">
            <p className="banner-eyebrow">WORKSPACE OVERVIEW</p>

            <h2>Semua proses FSS, dalam satu tempat.</h2>

            <p>
              Gabungkan data customer dan perbarui schedule Excel
              tanpa copy-paste manual.
            </p>
          </div>

          <div className="banner-mark">
            <FileSpreadsheet size={44} strokeWidth={1.5} />
          </div>
        </div>
      </section>

      {/* Kartu dibuat otomatis berdasarkan data dashboardStats. */}
      <section
        className="status-grid"
        aria-label="Status aplikasi"
      >
        {stats.map((stat) => (
          <SummaryCard key={stat.tag} {...stat} />
        ))}

        <SummaryCard
          tag="SISTEM"
          label="Backend lokal"
            value={isBackendOnline ? 'Backend aktif' : 'Backend belum terhubung'}
            note={
            isBackendOnline
              ? 'API merespons dengan baik.'
              : 'Periksa apakah server backend berjalan.'
          }
          icon={Server}
          variant={isBackendOnline ? 'orange' : 'gray'}
        />        
      </section>

      <section className="work-section">
        <div className="section-heading">
          <div>
            <h2>Mulai pekerjaan</h2>

            <p>Pilih proses yang ingin kamu kerjakan.</p>
          </div>
        </div>

        <div className="action-grid">
          <button
            type="button"
            className="action-card card-effect"
            data-card-effect
            onClick={() => onNavigate('build')}
          >
            <div className="action-card-surface card-effect-face">
              <span className="card-effect-visual" aria-hidden="true" />
              <div className="action-icon icon-orange">
                <Files size={23} />
              </div>

              <div className="action-copy">
                <span className="action-kicker">PROSES 01</span>

                <h3>Build Data FSS</h3>

                <p>
                  Gabungkan file Firm dan Forecast menjadi
                  satu master Excel.
                </p>

                <span className="action-link">
                  Buka fitur <ArrowRight size={16} />
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            className="action-card card-effect"
            data-card-effect
            onClick={() => onNavigate('update')}
          >
            <div className="action-card-surface card-effect-face">
              <span className="card-effect-visual" aria-hidden="true" />
              <div className="action-icon icon-purple">
                <RefreshCw size={23} />
              </div>

              <div className="action-copy">
                <span className="action-kicker">PROSES 02</span>

                <h3>Update Schedule DATA</h3>

                <p>
                  Perbarui data FSS dan tinjau perubahan
                  pada workbook schedule.
                </p>

                <span className="action-link">
                  Buka fitur <ArrowRight size={16} />
                </span>
              </div>
            </div>
          </button>
        </div>
      </section>

      <section className="card-effect activity-panel-target" data-card-effect>
        <div className="activity-panel card-effect-face">
          <span className="card-effect-visual" aria-hidden="true" />
          <div className="section-heading">
            <div>
              <h2>Aktivitas terbaru</h2>

              <p>Ringkasan pekerjaan yang sudah dilakukan.</p>
            </div>

            <button
              type="button"
              className="text-button"
              onClick={() => onNavigate('history')}
            >
              Lihat riwayat <ArrowRight size={15} />
            </button>
          </div>

          {history.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <FolderOpen size={26} />
              </div>

              <h3>Belum ada riwayat proses</h3>

              <p>
                Aktivitas akan muncul di sini setelah
                proses dijalankan dan backend terhubung.
              </p>
            </div>
          ) : (
            <div className="history-table-wrap">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Proses</th>
                    <th>Status</th>
                    <th>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 5).map((task) => (
                    <tr key={task.id}>
                      <td>{formatTaskTime(task.startedAt)}</td>
                      <td>{task.feature}</td>
                      <td>{task.status === 'completed' ? 'Berhasil' : 'Gagal'}</td>
                      <td>{task.message || task.stage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

// Komponen utama
export default function App() {
  const [activePage, setActivePage] =
    useState<PageKey>('dashboard')

  // Halaman yang pernah dibuka tetap mounted ketika berpindah sidebar.
  // Dengan demikian state form, file terpilih, dan request fetch yang sedang
  // berjalan tidak hilang saat pengguna membuka fitur lain.
  const [visitedPages, setVisitedPages] = useState<Set<PageKey>>(() => new Set(['dashboard']))
  
  const [isSidebarExpanded, setIsSidebarExpanded] =
    useState(true)

  const [isBackendOnline, setIsBackendOnline] = useState(false)

  function navigateToPage(page: PageKey) {
    setActivePage(page)
    window.scrollTo({ top: 0, left: 0 })
    setVisitedPages((current) => {
      if (current.has(page)) return current
      const next = new Set(current)
      next.add(page)
      return next
    })
  }

  useEffect(() => {
    let isMounted = true
    let timer = 0

    const checkBackend = async () => {
      const health = await getBackendHealth(AbortSignal.timeout(3000))
      if (isMounted) {
        setIsBackendOnline(health?.status === 'ok')
        timer = window.setTimeout(() => { void checkBackend() }, 5000)
      }
    }

    void checkBackend()

    return () => {
      isMounted = false
      window.clearTimeout(timer)
    }
  }, [])

  const currentTitle = pageDetails[activePage].title

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={navigateToPage}
        isBackendOnline={isBackendOnline}
        isCollapsed={!isSidebarExpanded}
      />

      <div className="main-area">
        <CardEffects />
        <Topbar 
          title={currentTitle}
          isSidebarExpanded={isSidebarExpanded}
          isBackendOnline={isBackendOnline}
          onToggleSidebar={() =>
            setIsSidebarExpanded((expanded) => !expanded)
          }
        />

        <GlobalTaskList />

        {visitedPages.has('dashboard') && <div hidden={activePage !== 'dashboard'}><DashboardPage onNavigate={navigateToPage} isBackendOnline={isBackendOnline} /></div>}
        {visitedPages.has('build') && <div hidden={activePage !== 'build'}><BuildFSSPage /></div>}
        {visitedPages.has('update') && <div hidden={activePage !== 'update'}><UpdateSCHDataPage /></div>}
        {visitedPages.has('tanpa-rumus') && <div hidden={activePage !== 'tanpa-rumus'}><TanpaRumusPage /></div>}
        {visitedPages.has('history') && <div hidden={activePage !== 'history'}><HistoryPage /></div>}
        {visitedPages.has('settings') && <div hidden={activePage !== 'settings'}><SettingsPage isBackendOnline={isBackendOnline} /></div>}
        {visitedPages.has('about') && <div hidden={activePage !== 'about'}><AboutPage onNavigate={navigateToPage} /></div>}
      </div>
    </div>
  )
}
