export default function WorkflowHealthPanel({ stats }) {
  const items = [
    { label: 'Total tasks', value: stats.total },
    { label: 'Assigned', value: stats.assigned },
    { label: 'Pending', value: stats.pending },
    { label: 'Overdue', value: stats.overdue },
  ]

  return (
    <section className="glass-panel health-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-eyebrow">Workflow health</p>
          <h2>Operational readiness at a glance</h2>
        </div>
      </div>

      <div className="health-grid">
        {items.map((item) => (
          <article key={item.label} className="health-card">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </div>

      <div className="health-readiness">
        <span>Execution readiness</span>
        <strong>{stats.readiness}%</strong>
      </div>
    </section>
  )
}
