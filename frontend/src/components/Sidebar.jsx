import {
  DashboardIcon,
  PlugIcon,
  SettingsIcon,
  TasksIcon,
  WorkflowIcon,
} from './Icons'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'tasks', label: 'Tasks', icon: TasksIcon },
  { id: 'workflows', label: 'Workflows', icon: WorkflowIcon },
  { id: 'integrations', label: 'Integrations', icon: PlugIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

export default function Sidebar({ activeNav, onNavChange }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark">A</div>
        <div>
          <p>AI Operating System</p>
          <h1>AutoPilot AI</h1>
        </div>
      </div>

      <div className="sidebar-section-label">Workspace</div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={`sidebar-nav-item ${activeNav === item.id ? 'sidebar-nav-item-active' : ''}`}
              onClick={() => onNavChange(item.id)}
            >
              <Icon />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-footer-card">
        <strong>Quick Start Guide</strong>
        <p>Preview the sample workspace, review assignments, and dispatch work across connected tools.</p>
      </div>
    </aside>
  )
}
