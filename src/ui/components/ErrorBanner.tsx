import { useTrace } from '../context/TraceContext'
import '../styles/ErrorBanner.css'

export function ErrorBanner() {
  const { runResult } = useTrace()

  if (!runResult || !runResult.error) {
    return null
  }

  const error = runResult.error
  const isCompileError = error.kind === 'CompileError'

  return (
    <div className={`error-banner ${isCompileError ? 'compile-error' : 'runtime-error'}`}>
      <div className="error-content">
        <h4 className="error-title">
          {isCompileError ? 'Compile Error' : 'Runtime Error'}
        </h4>
        <p className="error-message">{error.message}</p>
        {(error as any).hint && <p className="error-hint">💡 {(error as any).hint}</p>}
        <p className="error-location">Line {error.line}</p>
      </div>
      {runResult.truncated && (
        <div className="truncation-warning">
          ⚠️ Execution truncated (step limit exceeded)
        </div>
      )}
    </div>
  )
}
