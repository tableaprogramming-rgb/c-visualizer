import { useTrace } from '../context/TraceContext'
import '../styles/OutputConsole.css'

export function OutputConsole() {
  const { hasTrace, runResult, currentStepIndex } = useTrace()

  if (!hasTrace || !runResult) {
    return (
      <div className="output-console">
        <h3>Output</h3>
        <div className="console-content placeholder">No output yet</div>
      </div>
    )
  }

  const step = runResult.steps[currentStepIndex]
  const output = step?.stdout || ''

  return (
    <div className="output-console">
      <h3>Output</h3>
      <div className="console-content">
        {output.length === 0 ? <span className="placeholder">No output</span> : <pre>{output}</pre>}
      </div>
    </div>
  )
}
