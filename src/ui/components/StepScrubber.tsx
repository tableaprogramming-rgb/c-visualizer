import { useCallback } from 'react'
import { useTrace } from '../context/TraceContext'
import '../styles/StepScrubber.css'

export function StepScrubber() {
  const { hasTrace, runResult, currentStepIndex, setCurrentStepIndex } = useTrace()

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setCurrentStepIndex(parseInt(e.target.value, 10))
    },
    [setCurrentStepIndex]
  )

  const handlePrevStep = useCallback(() => {
    setCurrentStepIndex(Math.max(0, currentStepIndex - 1))
  }, [currentStepIndex, setCurrentStepIndex])

  const maxStep = runResult?.steps?.length ? runResult.steps.length - 1 : 0

  const handleNextStep = useCallback(() => {
    setCurrentStepIndex(Math.min(maxStep, currentStepIndex + 1))
  }, [currentStepIndex, maxStep, setCurrentStepIndex])

  if (!hasTrace || !runResult) {
    return null
  }

  return (
    <div className="step-scrubber">
      <button onClick={handlePrevStep} className="btn btn-sm" disabled={currentStepIndex === 0}>
        ← Prev
      </button>
      <div className="scrubber-slider">
        <input
          type="range"
          min="0"
          max={maxStep}
          value={currentStepIndex}
          onChange={handleChange}
          className="slider"
        />
        <span className="step-counter">
          Step {currentStepIndex} / {maxStep}
        </span>
      </div>
      <button onClick={handleNextStep} className="btn btn-sm" disabled={currentStepIndex === maxStep}>
        Next →
      </button>
    </div>
  )
}
