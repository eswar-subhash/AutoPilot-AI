import { BellIcon, LogoutIcon, UserCircleIcon } from './Icons'

export default function Navbar({ user, notificationsCount, onLogout }) {
  const initials =
    user?.name
      ?.split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'AI'

  return (
    <header className="topbar">
      <div className="topbar-copy">
        <p>Premium workflow command center</p>
        <h2>AutoPilot AI</h2>
      </div>

      <div className="topbar-actions">
        <button className="icon-button" aria-label="Notifications">
          <BellIcon />
          {notificationsCount > 0 && <span className="notification-pill">{notificationsCount}</span>}
        </button>

        <div className="profile-chip">
          <div className="profile-chip-avatar">{initials}</div>
          <div>
            <strong>{user?.name || 'Operator'}</strong>
            <span>{user?.email || 'team@autopilot.ai'}</span>
          </div>
          <UserCircleIcon />
        </div>

        <button className="icon-button" aria-label="Logout" onClick={onLogout}>
          <LogoutIcon />
        </button>
      </div>
    </header>
  )
}
