const agents = [
  {
    name: 'Extraction Agent',
    description: 'Turns raw transcript into structured tasks.',
  },
  {
    name: 'Reasoning Agent',
    description: 'Explains why each task matters and what was inferred.',
  },
  {
    name: 'Priority Agent',
    description: 'Ranks urgency so managers can prioritize work with confidence.',
  },
  {
    name: 'Workflow Agent',
    description: 'Builds the execution layer and handoff actions.',
  },
]

export default function AgentFlow({ statuses = [] }) {
  return (
    <section className="glass-panel agent-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-eyebrow">Multi-agent architecture</p>
          <h2>How AutoPilot AI thinks</h2>
        </div>
      </div>

      <div className="agent-flow">
        {agents.map((agent, index) => (
          <article key={agent.name} className="agent-card">
            <span className="agent-step">0{index + 1}</span>
            <div className="agent-copy">
              <strong>{agent.name}</strong>
              <p>{agent.description}</p>
            </div>
            <span className={`agent-status agent-status-${statuses[index] || 'idle'}`}>
              {statuses[index] === 'completed' ? 'Completed' : statuses[index] === 'running' ? 'Running' : 'Waiting'}
            </span>
          </article>
        ))}
      </div>
    </section>
  )
}
