import { useCallback } from 'react'
import { compileAndRun } from '../../interpreter'
import { useTrace } from '../context/TraceContext'
import { SampleProgramsMenu } from './SampleProgramsMenu'
import '../styles/ControlBar.css'

export function ControlBar() {
  const { source, setRunResult, reset, hasTrace, isPlaying, setIsPlaying } = useTrace()

  const handleRun = useCallback(() => {
    const result = compileAndRun(source)
    setRunResult(result)
    setIsPlaying(false)
  }, [source, setRunResult, setIsPlaying])

  const handlePlayPause = useCallback(() => {
    setIsPlaying(!isPlaying)
  }, [isPlaying, setIsPlaying])

  const handleReset = useCallback(() => {
    reset()
  }, [reset])

  return (
    <div className="control-bar">
      <button onClick={handleRun} className="btn btn-primary">
        ▶ Run
      </button>
      {hasTrace && (
        <>
          <button onClick={handlePlayPause} className="btn btn-secondary">
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
          <button onClick={handleReset} className="btn btn-secondary">
            ↺ Reset
          </button>
        </>
      )}
      <div className="control-bar-spacer" />
      <SampleProgramsMenu />
    </div>
  )
}
