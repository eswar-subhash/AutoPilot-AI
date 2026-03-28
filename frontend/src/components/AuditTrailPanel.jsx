import {
  CalendarIcon,
  CheckCircleIcon,
  DatabaseIcon,
  SlackIcon,
  SparklesIcon,
  TicketIcon,
} from './Icons'

const resolveLogMeta = (action) => {
  const value = String(action || '').toLowerCase()
  if (value.includes('jira')) return { icon: TicketIcon, tone: 'info' }
  if (value.includes('slack')) return { icon: SlackIcon, tone: 'info' }
  if (value.includes('calendar')) return { icon: CalendarIcon, tone: 'info' }
  if (value.includes('assigned') || value.includes('completed')) {
    return { icon: CheckCircleIcon, tone: 'success' }
  }
  if (value.includes('extract') || value.includes('agent')) {
    return { icon: SparklesIcon, tone: 'success' }
  }
  return { icon: DatabaseIcon, tone: 'neutral' }
}

export default function AuditTrailPanel({ logs = [] }) {
  return (
    <section className="glass-panel audit-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-eyebrow">Audit trail</p>
          <h2>Every orchestration action is logged</h2>
        </div>
      </div>

      {logs.length > 0 ? (
        <div className="audit-list">
          {logs.map((log) => {
            const meta = resolveLogMeta(log.action)
            const Icon = meta.icon
            return (
              <article key={log.id} className={`audit-item audit-${meta.tone}`}>
                <div className="audit-icon">
                  <Icon />
                </div>
                <div className="audit-copy">
                  <strong>{log.action}</strong>
                  <span>
                    {new Date(log.timestamp).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty-state">
          <h3>No audit activity yet</h3>
          <p>Extraction, assignment, and dispatch events will appear here in reverse chronological order.</p>
        </div>
      )}
    </section>
  )
}
