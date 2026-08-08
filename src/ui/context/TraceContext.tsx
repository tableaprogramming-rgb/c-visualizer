import React, { createContext, useContext, useState, useCallback } from 'react'
import type { RunResult } from '../../interpreter'

interface TraceContextType {
  source: string
  setSource: (source: string) => void
  runResult: RunResult | null
  setRunResult: (result: RunResult) => void
  currentStepIndex: number
  setCurrentStepIndex: (index: number) => void
  isPlaying: boolean
  setIsPlaying: (playing: boolean) => void
  hasTrace: boolean
  reset: () => void
}

const TraceContext = createContext<TraceContextType | undefined>(undefined)

export function TraceProvider({ children }: { children: React.ReactNode }) {
  const [source, setSource] = useState('')
  const [runResult, setRunResult] = useState<RunResult | null>(null)
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const reset = useCallback(() => {
    setRunResult(null)
    setCurrentStepIndex(0)
    setIsPlaying(false)
  }, [])

  const value: TraceContextType = {
    source,
    setSource,
    runResult,
    setRunResult,
    currentStepIndex,
    setCurrentStepIndex,
    isPlaying,
    setIsPlaying,
    hasTrace: runResult !== null && runResult.steps.length > 0,
    reset,
  }

  return <TraceContext.Provider value={value}>{children}</TraceContext.Provider>
}

export function useTrace() {
  const context = useContext(TraceContext)
  if (!context) {
    throw new Error('useTrace must be used within TraceProvider')
  }
  return context
}
