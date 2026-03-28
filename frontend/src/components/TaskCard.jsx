import {
  CalendarIcon,
  CheckCircleIcon,
  SlackIcon,
  TicketIcon,
  UserCircleIcon,
} from './Icons'

const priorityClassMap = {
  High: 'badge-high',
  Medium: 'badge-medium',
  Low: 'badge-low',
}

const statusClassMap = {
  Pending: 'status-pending',
  Assigned: 'status-assigned',
  'In Progress': 'status-progress',
  Completed: 'status-completed',
}

const ownerOptions = ['Priya', 'Arjun', 'Nina', 'Rahul', 'Alex', 'Jordan']

export default function TaskCard({
  task,
  expanded,
  onToggle,
  onAssign,
  onOwnerChange,
  onSlack,
  onJira,
  onCalendar,
  onDelete,
  isAssigning = false,
  isBusy = false,
}) {
  const ownerName = task.owner || 'Unassigned'
  const problemClass = task.is_overdue || task.is_unassigned ? 'task-card-problem' : ''
  const ownerInitials = ownerName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <article className={`task-card ${problemClass}`}>
      <div className="task-card-main" onClick={onToggle}>
        <div className="task-title-block">
          <div className="task-icon-badge">
            <CheckCircleIcon />
          </div>
          <div>
            <h3>{task.task}</h3>
            <div className="task-meta">
              <span className="task-owner-pill">
                <span className="task-owner-avatar">{ownerInitials}</span>
                {ownerName}
              </span>
              <span>
                <UserCircleIcon />
                {task.deadline || 'TBD'}
              </span>
              <span>
                <CalendarIcon />
                {task.is_overdue ? 'Overdue attention needed' : 'Assigned for execution'}
              </span>
              {task.is_unassigned && <span className="task-issue-pill">Unassigned</span>}
              {task.is_overdue && <span className="task-issue-pill task-issue-danger">Overdue</span>}
            </div>
          </div>
        </div>

        <div className="task-status-block">
          <span className={`priority-badge ${priorityClassMap[task.priority] || 'badge-medium'}`}>
            {task.priority || 'Medium'}
          </span>
          <span className={`status-badge ${statusClassMap[task.status] || 'status-pending'}`}>
            {task.status || 'Pending'}
          </span>
        </div>
      </div>

      <div className="execution-actions">
        <div className="owner-select-wrap">
          <label htmlFor={`owner-${task.id}`}>Owner</label>
          <select
            id={`owner-${task.id}`}
            className="owner-select"
            value={task.owner || ''}
            onChange={(event) => onOwnerChange?.(task.id, event.target.value)}
            onClick={(event) => event.stopPropagation()}
            disabled={isBusy}
          >
            <option value="">Select owner</option>
            {ownerOptions.map((owner) => (
              <option key={owner} value={owner}>
                {owner}
              </option>
            ))}
          </select>
        </div>
        <button
          className="action-primary"
          onClick={onAssign}
          disabled={isBusy || !task.owner}
        >
          <CheckCircleIcon />
          {isAssigning ? 'Assigning...' : 'Assign Task'}
        </button>
        <button className="action-secondary" onClick={onSlack} disabled={isBusy || !task.owner}>
          Notify via Slack
        </button>
        <button className="action-secondary" onClick={onJira} disabled={isBusy || !task.owner}>
          Create Jira Ticket
        </button>
        <button className="action-secondary" onClick={onCalendar} disabled={isBusy || !task.owner}>
          Schedule in Calendar
        </button>
      </div>

      {expanded && (
        <div className="task-expanded">
          <div className="task-reasoning">
            <p className="task-pattern">Pattern: {task.pattern || 'Auto-detected'}</p>
            <ul>
              {(task.reasoning || []).map((reason, index) => (
                <li key={`${task.id}-${index}`}>{reason}</li>
              ))}
            </ul>
          </div>

          <div className="task-expanded-footer">
            <button className="ghost-button" onClick={onDelete} disabled={isBusy}>
              Delete task
            </button>
          </div>
        </div>
      )}
    </article>
  )
}
