import { useEffect } from 'react'
import { useTrace } from '../context/TraceContext'

const PLAYBACK_SPEED_MS = 500

export function usePlayback() {
  const { isPlaying, hasTrace, runResult, currentStepIndex, setCurrentStepIndex } = useTrace()

  useEffect(() => {
    if (!isPlaying || !hasTrace || !runResult) {
      return
    }

    const maxStep = runResult.steps.length - 1

    if (currentStepIndex >= maxStep) {
      // Stop at end
      return
    }

    const interval = setInterval(() => {
      setCurrentStepIndex(Math.min(currentStepIndex + 1, maxStep))
    }, PLAYBACK_SPEED_MS)

    return () => clearInterval(interval)
  }, [isPlaying, hasTrace, runResult, currentStepIndex, setCurrentStepIndex])
}
