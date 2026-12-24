import { useEffect, useState, useSyncExternalStore } from 'react'

import {
  ArrowRight,
  Clock3,
  FileSpreadsheet,
  Files,
  FolderOpen,
  Layers,
  RefreshCw,
  Server,
} from 'lucide-react'

import Sidebar, { type PageKey } from './components/Sidebar'
import Topbar from './components/Topbar'
import GlobalTaskList from './components/GlobalTaskList'
import CardEffects from './components/CardEffects'
import FSSOrderChart from './components/FSSOrderChart'
import ProcessBadge from './components/ProcessBadge'
import TableRegion from './components/TableRegion'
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

const workflows = [
  { page: 'build', icon: Files, description: 'Gabungkan file Firm dan Forecast menjadi satu master Excel.' },
  { page: 'update', icon: RefreshCw, description: 'Tinjau rekonsiliasi dan perbarui workbook schedule.' },
  { page: 'tanpa-rumus', icon: Layers, description: 'Finalisasi workbook MMKI dan CKD berdasarkan pilihan output.' },
] as const

// Halaman Dashboard.
function DashboardPage({
  onNavigate,
  isBackendOnline,
  isActive,
}: {
  onNavigate: (page: PageKey) => void
  isBackendOnline: boolean
  isActive: boolean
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
      value: lastBuild ? 'Build master berhasil' : 'Belum ada build master',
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
    <main className="page-content dashboard-page">
      <header className="page-intro">
        <div>
          <p className="eyebrow">WELDING DEPARTMENT</p>

          <h1>Dashboard</h1>

          <p className="page-description">
            Pantau status operasi, tinjau aktivitas terbaru, dan mulai pengolahan workbook.
          </p>
        </div>
      </header>

      <FSSOrderChart active={isActive} />

      {/* Kartu dibuat otomatis berdasarkan data dashboardStats. */}
      <section aria-labelledby="dashboard-status-title">
        <div className="section-heading">
          <h2 id="dashboard-status-title">Status operasi</h2>
        </div>
        <div className="status-grid">
          <SummaryCard
            tag="SISTEM"
            label="Backend lokal"
            value={isBackendOnline ? 'Backend aktif' : 'Backend belum terhubung'}
            note={isBackendOnline ? 'API merespons dengan baik.' : 'Periksa apakah server backend berjalan.'}
            icon={Server}
            variant={isBackendOnline ? 'orange' : 'gray'}
          />
          {stats.map((stat) => (
            <SummaryCard key={stat.tag} {...stat} />
          ))}
        </div>
      </section>

      <section className="work-section">
        <div className="section-heading">
          <div>
            <h2>Mulai pekerjaan</h2>

            <p>Pilih proses yang ingin kamu kerjakan.</p>
          </div>
        </div>

        <div className="action-grid">
          {workflows.map(({ page, icon: Icon, description }, index) => (
            <button key={page} type="button" className="action-card card-effect" data-card-effect onClick={() => onNavigate(page)}>
              <span className="action-card-surface card-effect-face">
                <span className="card-effect-visual" aria-hidden="true" />
                <span className={`action-icon ${page === 'build' ? 'icon-orange' : page === 'update' ? 'icon-purple' : 'icon-gray'}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="action-copy">
                  <span className="action-kicker">PROSES 0{index + 1}</span>
                  <strong>{pageDetails[page].title}</strong>
                  <span>{description}</span>
                  <span className="action-link">Buka fitur <ArrowRight size={16} aria-hidden="true" /></span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="activity-panel card-effect-overlay" data-card-effect>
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
            <TableRegion className="history-table-wrap" label="Aktivitas terbaru">
              <table className="history-table">
                <thead>
                  <tr>
                    <th scope="col">Waktu</th>
                    <th scope="col">Proses</th>
                    <th scope="col">Status</th>
                    <th scope="col">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 5).map((task) => (
                    <tr key={task.id}>
                      <td>{formatTaskTime(task.startedAt)}</td>
                      <td>{task.feature}</td>
                      <td><ProcessBadge status={task.status} /></td>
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

        {visitedPages.has('dashboard') && <div hidden={activePage !== 'dashboard'}><DashboardPage onNavigate={navigateToPage} isBackendOnline={isBackendOnline} isActive={activePage === 'dashboard'} /></div>}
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
