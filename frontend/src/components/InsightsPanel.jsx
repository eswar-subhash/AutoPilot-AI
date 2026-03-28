export default function InsightsPanel({ insights }) {
  return (
    <section className="glass-panel insights-panel">
      <div className="panel-heading">
        <div>
          <p className="panel-eyebrow">AI insights</p>
          <h2>Operational signal, not just extracted text</h2>
        </div>
      </div>

      <div className="insight-grid">
        {insights.map((insight) => (
          <article key={insight.title} className={`insight-card insight-${insight.tone}`}>
            <span>{insight.title}</span>
            <strong>{insight.value}</strong>
            <p>{insight.detail}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
