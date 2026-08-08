import { useTrace } from '../context/TraceContext'
import '../styles/VariablesPanel.css'

export function VariablesPanel() {
  const { hasTrace, runResult, currentStepIndex } = useTrace()

  if (!hasTrace || !runResult) {
    return (
      <div className="variables-panel">
        <h3>Variables</h3>
        <p className="placeholder">No trace yet. Run code to see variables.</p>
      </div>
    )
  }

  const step = runResult.steps[currentStepIndex]
  if (!step) {
    return <div className="variables-panel" />
  }

  const globals = step.globals
  const variables = globals.variables || []

  return (
    <div className="variables-panel">
      <h3>Variables</h3>
      {variables.length === 0 ? (
        <p className="placeholder">No variables declared yet</p>
      ) : (
        <table className="variables-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {variables.map((v: any, i: number) => (
              <tr key={i} className={v.justChanged ? 'changed' : ''}>
                <td className="var-name">{v.name}</td>
                <td className="var-type">{v.type}</td>
                <td className="var-value">
                  {Array.isArray(v.value) ? `[${v.value.join(', ')}]` : String(v.value)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
