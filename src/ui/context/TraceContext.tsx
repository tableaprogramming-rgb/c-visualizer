import React, { createContext, useContext, useState, useCallback } from 'react'
import type { RunResult } from '../../interpreter'

const HELLO_WORLD_TEMPLATE = `void main() {
  printf("Hello, World!\\n");

  // TODO: Write your code here!
  // Try modifying the string, adding variables, or using loops.
  // Click "Run" to execute, then use the scrubber to step through.
}`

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
  const [source, setSource] = useState(HELLO_WORLD_TEMPLATE)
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
