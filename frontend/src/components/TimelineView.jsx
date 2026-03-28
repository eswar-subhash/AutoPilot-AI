const groupTasksByDeadline = (tasks) => {
  const groups = new Map()

  tasks.forEach((task) => {
    const key = task.deadline || 'Unscheduled'
    const existing = groups.get(key) || []
    groups.set(key, [...existing, task])
  })

  return Array.from(groups.entries())
}

export default function TimelineView({ tasks }) {
  const groups = groupTasksByDeadline(tasks)

  if (groups.length === 0) {
    return (
      <div className="empty-state">
        <h3>No timeline yet</h3>
        <p>Run AI extraction or load the sample workflow to visualize scheduling across owners and deadlines.</p>
      </div>
    )
  }

  return (
    <div className="timeline-grid">
      {groups.map(([deadline, items]) => (
        <div key={deadline} className="timeline-column">
          <div className="timeline-column-header">
            <span>{deadline}</span>
            <strong>{items.length} task{items.length === 1 ? '' : 's'}</strong>
          </div>

          <div className="timeline-stack">
            {items.map((task) => (
              <article key={task.id} className="timeline-card">
                <p>{task.task}</p>
                <div>
                  <span>{task.owner}</span>
                  <strong>{task.status}</strong>
                </div>
              </article>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
