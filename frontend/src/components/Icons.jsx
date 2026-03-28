const baseProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

const Icon = ({ children }) => <svg {...baseProps}>{children}</svg>

export const DashboardIcon = () => (
  <Icon>
    <rect x="3" y="3" width="8" height="8" rx="2" />
    <rect x="13" y="3" width="8" height="5" rx="2" />
    <rect x="13" y="10" width="8" height="11" rx="2" />
    <rect x="3" y="13" width="8" height="8" rx="2" />
  </Icon>
)

export const TasksIcon = () => (
  <Icon>
    <path d="M9 6h11" />
    <path d="M9 12h11" />
    <path d="M9 18h11" />
    <path d="M4 6h.01" />
    <path d="M4 12h.01" />
    <path d="M4 18h.01" />
  </Icon>
)

export const WorkflowIcon = () => (
  <Icon>
    <rect x="3" y="4" width="7" height="6" rx="2" />
    <rect x="14" y="14" width="7" height="6" rx="2" />
    <path d="M10 7h4a2 2 0 0 1 2 2v5" />
    <path d="m13 14 3 3 3-3" />
  </Icon>
)

export const PlugIcon = () => (
  <Icon>
    <path d="M8 7V4" />
    <path d="M16 7V4" />
    <path d="M6 10h12" />
    <path d="M12 10v11" />
    <path d="M8 10a4 4 0 0 0 8 0" />
  </Icon>
)

export const SettingsIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.6 1.6 0 0 0 .32 1.76l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.6 1.6 0 0 0-1.76-.32 1.6 1.6 0 0 0-1 1.46V21a2 2 0 1 1-4 0v-.09a1.6 1.6 0 0 0-1-1.46 1.6 1.6 0 0 0-1.76.32l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.6 1.6 0 0 0 4.6 15a1.6 1.6 0 0 0-1.46-1H3a2 2 0 1 1 0-4h.14A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.32-1.76l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.6 1.6 0 0 0 8.87 4.6h.13A1.6 1.6 0 0 0 10 3.14V3a2 2 0 1 1 4 0v.14A1.6 1.6 0 0 0 15 4.6h.13a1.6 1.6 0 0 0 1.76-.32l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.6 1.6 0 0 0 19.4 9c.17.36.54.6.94.6H21a2 2 0 1 1 0 4h-.66c-.4 0-.77.24-.94.6Z" />
  </Icon>
)

export const BellIcon = () => (
  <Icon>
    <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </Icon>
)

export const LogoutIcon = () => (
  <Icon>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </Icon>
)

export const SparklesIcon = () => (
  <Icon>
    <path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5Z" />
    <path d="m5 16 .8 2.2L8 19l-2.2.8L5 22l-.8-2.2L2 19l2.2-.8Z" />
    <path d="m19 2 .8 2.2L22 5l-2.2.8L19 8l-.8-2.2L16 5l2.2-.8Z" />
  </Icon>
)

export const PlayIcon = () => (
  <Icon>
    <polygon points="8 5 19 12 8 19 8 5" />
  </Icon>
)

export const UploadIcon = () => (
  <Icon>
    <path d="M12 16V4" />
    <path d="m7 9 5-5 5 5" />
    <path d="M20 16.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5" />
  </Icon>
)

export const CheckCircleIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 12 2 2 4-4" />
  </Icon>
)

export const UserCircleIcon = () => (
  <Icon>
    <circle cx="12" cy="8" r="4" />
    <path d="M5 20a7 7 0 0 1 14 0" />
  </Icon>
)

export const CalendarIcon = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M16 3v4" />
    <path d="M8 3v4" />
    <path d="M3 11h18" />
  </Icon>
)

export const SlackIcon = () => (
  <Icon>
    <path d="M8.5 4A2.5 2.5 0 1 0 6 6.5V10a2.5 2.5 0 1 0 2.5 2.5V4Z" />
    <path d="M20 8.5A2.5 2.5 0 1 0 17.5 6H14a2.5 2.5 0 1 0-2.5 2.5H20Z" />
    <path d="M15.5 20A2.5 2.5 0 1 0 18 17.5V14a2.5 2.5 0 1 0-2.5-2.5V20Z" />
    <path d="M4 15.5A2.5 2.5 0 1 0 6.5 18H10a2.5 2.5 0 1 0 2.5-2.5H4Z" />
  </Icon>
)

export const TicketIcon = () => (
  <Icon>
    <path d="M4 9a2 2 0 0 0 0 6v3h16v-3a2 2 0 0 0 0-6V6H4Z" />
    <path d="M9 6v12" />
  </Icon>
)

export const DatabaseIcon = () => (
  <Icon>
    <ellipse cx="12" cy="5" rx="8" ry="3" />
    <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
    <path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
  </Icon>
)
