export default function ProcessingOverlay({ steps, activeStep, title }) {
  return (
    <div className="processing-overlay">
      <div className="processing-card">
        <div className="processing-spinner" />
        <p className="panel-eyebrow">AI orchestration</p>
        <h2>{title}</h2>
        <div className="processing-steps">
          {steps.map((step, index) => (
            <div key={step} className={`processing-step ${index <= activeStep ? 'processing-step-active' : ''}`}>
              <span>{index + 1}</span>
              <div>
                <strong>{step}</strong>
                <small>{index < activeStep ? 'Completed' : index === activeStep ? 'In progress' : 'Queued'}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
