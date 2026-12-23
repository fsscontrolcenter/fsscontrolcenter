import {
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'

type TopbarProps = {
  title: string
  isSidebarExpanded: boolean
  isBackendOnline: boolean
  onToggleSidebar: () => void
}

export default function Topbar({
  title,
  isSidebarExpanded,
  isBackendOnline,
  onToggleSidebar,
}: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleSidebar}
          aria-label={isSidebarExpanded ? 'Perkecil sidebar' : 'Perluas sidebar'}
          aria-controls="primary-sidebar"
          aria-expanded={isSidebarExpanded}
          title={
            isSidebarExpanded ? 'Perkecil sidebar' : 'Perluas sidebar'
          }
        >
          {isSidebarExpanded ? (
            <PanelLeftClose size={19} />
          ) : (
            <PanelLeftOpen size={19} />
          )}
        </button>

        <div className="breadcrumb">
          <span className="breadcrumb-workspace">Workspace</span>

          <ChevronRight size={15} />

          <strong>{title}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <div className="status-indicator">
          <span 
            className={`status-dot ${isBackendOnline ? 'online' : 'offline'}`} 
            title={isBackendOnline ? 'Backend Terhubung' : 'Backend Terputus'}
          />
          <span className="status-text">
            {isBackendOnline ? 'Terhubung' : 'Terputus'}
          </span>
        </div>
      </div>
    </header>
  )
}
