import { useTrace } from '../context/TraceContext'
import '../styles/CallStackPanel.css'

export function CallStackPanel() {
  const { hasTrace, runResult, currentStepIndex } = useTrace()

  if (!hasTrace || !runResult) {
    return (
      <div className="call-stack-panel">
        <h3>Call Stack</h3>
        <p className="placeholder">No trace yet. Run code to see call stack.</p>
      </div>
    )
  }

  const step = runResult.steps[currentStepIndex]
  if (!step) {
    return <div className="call-stack-panel" />
  }

  const callStack = step.callStack || []

  return (
    <div className="call-stack-panel">
      <h3>Call Stack</h3>
      {callStack.length === 0 ? (
        <p className="placeholder">In global scope</p>
      ) : (
        <div className="call-stack-list">
          {callStack.map((frame: any, i: number) => (
            <div key={i} className="call-frame">
              <div className="frame-name">{frame.functionName}()</div>
              {frame.args && frame.args.length > 0 && (
                <div className="frame-args">
                  {frame.args.map((arg: any, j: number) => (
                    <div key={j} className="arg">
                      <span className="arg-name">{arg.name}</span>: {String(arg.value)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
